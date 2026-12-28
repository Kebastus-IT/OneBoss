import { LEADERBOARD_ORDER } from '../game/matches.js';
import Match from '../models/Match.js';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

/*
  GET /api/leaderboards/:size?limit=10: the fastest victories of parties of 1-4 players
  (the spec's four leaderboards: solo, duo, trio, four).
  { partySize, entries: [{ place, matchId, duration, endedAt, lobbyName,
                           players: [{ username (null: deleted account), hero }] }] }
*/
export async function getLeaderboard(req, res) {
    const partySize = Number(req.params.size);
    if (![1, 2, 3, 4].includes(partySize)) return res.status(400).json({ error: 'Party size is 1 to 4' });
    const limit = Math.min(Math.max(1, Number.parseInt(req.query.limit, 10) || DEFAULT_LIMIT), MAX_LIMIT);
    const victories = await Match.find({ victory: true, partySize })
        .sort(LEADERBOARD_ORDER)
        .limit(limit)
        .populate('players.user', 'username');

    res.json({
        partySize,
        entries: victories.map((match, i) => ({
            place: i + 1,
            matchId: match.id,
            duration: match.duration,
            endedAt: match.endedAt,
            lobbyName: match.lobbyName,
            players: match.players.map((p) => ({ username: p.user?.username ?? null, hero: p.hero })),
        })),
    });
}
