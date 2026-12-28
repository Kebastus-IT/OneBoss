import { LEADERBOARD_ORDER, placeOf } from '../game/matches.js';
import Match from '../models/Match.js';

// The places a leaderboard shows, 8 on a page
const PLACES = 50;
const PAGE_SIZE = 8;

// A victory as the leaderboard shows it
function entry(match, place, me) {
    return {
        place,
        matchId: match.id,
        duration: match.duration,
        endedAt: match.endedAt,
        lobbyName: match.lobbyName,
        players: match.players.map((p) => ({
            username: p.user?.username ?? null,
            hero: p.hero,
            you: Boolean(p.user) && p.user.id === me,
        })),
    };
}

/*
  GET /api/leaderboards/:size?page=2: the fastest victories of parties of 1-4 players
  (the spec's four leaderboards: solo, duo, trio, squad), the first 50 places, 8 a page.
  A page past the end gives the last one.
  { partySize, page, pages,
    entries: [{ place, matchId, duration, endedAt, lobbyName,
                players: [{ username (null: deleted account), hero, you }] }],
    mine: the signed-in player's fastest victory in this leaderboard, with its place
          (also past the first 50), or null: { place, matchId, duration, endedAt, lobbyName } }
*/
export async function getLeaderboard(req, res) {
    const partySize = Number(req.params.size);
    if (![1, 2, 3, 4].includes(partySize)) return res.status(400).json({ error: 'Party size is 1 to 4' });
    const me = req.user.id;
    const filter = { victory: true, partySize };

    const total = Math.min(await Match.countDocuments(filter), PLACES);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number.parseInt(req.query.page, 10) || 1), pages);
    const skip = (page - 1) * PAGE_SIZE;
    const [victories, [best]] = await Promise.all([
        Match.find(filter)
            .sort(LEADERBOARD_ORDER)
            .skip(skip)
            .limit(Math.min(PAGE_SIZE, PLACES - skip))
            .populate('players.user', 'username'),
        Match.find({ ...filter, 'players.user': me }).sort(LEADERBOARD_ORDER).limit(1),
    ]);

    res.json({
        partySize,
        page,
        pages,
        entries: victories.map((match, i) => entry(match, skip + i + 1, me)),
        mine: best
            ? {
                place: await placeOf(best),
                matchId: best.id,
                duration: best.duration,
                endedAt: best.endedAt,
                lobbyName: best.lobbyName,
            }
            : null,
    });
}
