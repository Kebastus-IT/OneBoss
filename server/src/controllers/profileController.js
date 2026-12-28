import argon2 from 'argon2';
import mongoose from 'mongoose';
import { HERO_KEYS } from '../game/heroes.js';
import { leaveLobby } from '../game/lobbyRooms.js';
import { LEADERBOARD_ORDER, placeOf } from '../game/matches.js';
import Match from '../models/Match.js';
import User from '../models/User.js';
import { clearAuthCookie } from './authController.js';

// Matches on one page of the history
const PAGE_SIZE = 6;
const PARTY_SIZES = [1, 2, 3, 4];

/*
  GET /api/profile: the signed-in player and their stats, from every match they played.
  {
    user:      { id, username, email, createdAt },
    totals:    { matches, wins, losses, winRate (0-1, null without matches),
                 deaths, bestTime (ms of the fastest victory, or null) },
    favouriteHero: the hero played most (the latest on a tie), or null,
    heroes:    [{ hero, matches, wins, deaths }] for every hero,
    bestTimes: [{ partySize, duration, place, matchId }] for 1-4 players:
               the fastest victory and its place in that leaderboard, or nulls
  }
*/
export async function getProfile(req, res) {
    const me = new mongoose.Types.ObjectId(req.user.id);
    const [{ heroes: byHero, best }] = await Match.aggregate([
        { $match: { 'players.user': me } },
        { $unwind: '$players' },
        { $match: { 'players.user': me } },
        {
            $facet: {
                heroes: [{
                    $group: {
                        _id: '$players.hero',
                        matches: { $sum: 1 },
                        wins: { $sum: { $cond: ['$victory', 1, 0] } },
                        deaths: { $sum: '$players.deaths' },
                        lastPlayed: { $max: '$endedAt' },
                    },
                }],
                best: [
                    { $match: { victory: true } },
                    { $sort: LEADERBOARD_ORDER },
                    { $group: { _id: '$partySize', matchId: { $first: '$_id' }, duration: { $first: '$duration' }, endedAt: { $first: '$endedAt' } } },
                ],
            },
        },
    ]);

    const heroes = HERO_KEYS.map((hero) => {
        const row = byHero.find((r) => r._id === hero);
        return {
            hero,
            matches: row?.matches ?? 0,
            wins: row?.wins ?? 0,
            deaths: row?.deaths ?? 0,
        };
    });
    const sum = (field) => heroes.reduce((total, h) => total + h[field], 0);
    const matches = sum('matches');
    const wins = sum('wins');
    const favourite = [...byHero].sort((a, b) => b.matches - a.matches || b.lastPlayed - a.lastPlayed)[0];

    const bestTimes = await Promise.all(PARTY_SIZES.map(async (partySize) => {
        const row = best.find((r) => r._id === partySize);
        if (!row) return { partySize, duration: null, place: null, matchId: null };
        const place = await placeOf({ _id: row.matchId, partySize, duration: row.duration, endedAt: row.endedAt });
        return { partySize, duration: row.duration, place, matchId: String(row.matchId) };
    }));
    const times = bestTimes.map((b) => b.duration).filter((d) => d !== null);

    res.json({
        user: req.user,
        totals: {
            matches,
            wins,
            losses: matches - wins,
            winRate: matches ? wins / matches : null,
            deaths: sum('deaths'),
            bestTime: times.length ? Math.min(...times) : null,
        },
        favouriteHero: favourite?._id ?? null,
        heroes,
        bestTimes,
    });
}

/*
  GET /api/profile/matches?page=2: the player's matches, newest first, 6 a page.
  { matches: [item], page, pages }. A page past the end gives the last one.
  item: { id, endedAt, victory, duration, bossPhase, partySize, lobbyName,
          hero, deaths (the player's own),
          players: [{ username (null: deleted account), hero, deaths, you }] }
*/
export async function getMatches(req, res) {
    const me = req.user.id;
    const filter = { 'players.user': me };
    const total = await Match.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number.parseInt(req.query.page, 10) || 1), pages);
    const found = await Match.find(filter)
        .sort({ endedAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate('players.user', 'username');

    res.json({
        matches: found.map((match) => {
            const players = match.players.map((p) => ({
                username: p.user?.username ?? null,
                hero: p.hero,
                deaths: p.deaths,
                you: p.user?.id === me,
            }));
            const mine = players.find((p) => p.you);
            return {
                id: match.id,
                endedAt: match.endedAt,
                victory: match.victory,
                duration: match.duration,
                bossPhase: match.bossPhase,
                partySize: match.partySize,
                lobbyName: match.lobbyName,
                hero: mine?.hero ?? null,
                deaths: mine?.deaths ?? 0,
                players,
            };
        }),
        page,
        pages,
    });
}

/*
  DELETE /api/profile { password }: deletes the signed-in account, for good.
  The password is asked again, so an open page left behind is not enough.
  The player leaves their lobby; their matches stay for the other players and the
  leaderboards, without their name. 403 { field: 'password' } on a wrong password:
  not 401, which the pages take for "signed out".
*/
export async function deleteAccount(req, res) {
    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!(await argon2.verify(user.passwordHash, req.body.password))) {
        return res.status(403).json({ error: 'Wrong password', field: 'password' });
    }

    // Lobby first: if anything after fails, the account is still there and out of the lobby
    await leaveLobby(user.id);
    await User.deleteOne({ _id: user._id });
    await Match.updateMany(
        { 'players.user': user._id },
        { $set: { 'players.$[p].user': null } },
        { arrayFilters: [{ 'p.user': user._id }] },
    );

    clearAuthCookie(res);
    return res.json({ ok: true });
}
