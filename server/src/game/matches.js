import { z } from 'zod';
import Match, { BOSS_PHASES } from '../models/Match.js';
import User from '../models/User.js';
import { HERO_KEYS } from './heroes.js';

/*
  How a fight ends up in the database. When the arena (rooms/ArenaRoom.js) hands the party
  back to its lobby (LobbyRoom.finishFight), the lobby reads the result from the arena here,
  before closing it, and records the match. Then it goes to the players' history and, if it
  was a victory, to the leaderboard for its party size.
*/

const SIX_HOURS = 6 * 60 * 60 * 1000;
const objectId = z.string().regex(/^[a-f\d]{24}$/i);

// A finished fight, as fightResult reads it from the arena
export const fightResultSchema = z.object({
    victory: z.boolean(),
    // The phase the party reached, 1 to 3 (the last one on a victory)
    bossPhase: z.number().int().min(1).max(BOSS_PHASES),
    // Fight time, in milliseconds
    durationMs: z.number().int().min(0).max(SIX_HOURS),
    // Everyone still in the fight at the end
    players: z.array(z.object({
        userId: objectId,
        hero: z.enum(HERO_KEYS),
        deaths: z.number().int().min(0).max(1e6),
    })).min(1).max(4),
}).refine((r) => new Set(r.players.map((p) => p.userId)).size === r.players.length, {
    message: 'A player is counted twice',
    path: ['players'],
});

// The spec's phases by the boss's health left: above 70%, above 30%, the rest
function phaseAt(hpShare) {
    if (hpShare > 0.7) return 1;
    if (hpShare > 0.3) return 2;
    return 3;
}

/*
  What the profile keeps of a fight, read from its arena when it ends. outcome: the arena's,
  'victory' or 'defeat'; a cancelled fight is not a match (null). Only players still in the
  arena at the end count: whoever left is not in the match at all. The arena has no revival,
  so a player has died once if their health is 0. Throws if the arena's numbers do not fit.
*/
export function fightResult(arena, outcome) {
    if (!arena || (outcome !== 'victory' && outcome !== 'defeat')) return null;
    const players = [...arena.players.values()]
        .filter((p) => p.active && arena.roster?.has(p.userId))
        .map((p) => ({ userId: p.userId, hero: p.hero, deaths: p.hp === 0 ? 1 : 0 }));
    if (!players.length) return null;
    const victory = outcome === 'victory';
    return fightResultSchema.parse({
        victory,
        bossPhase: victory ? BOSS_PHASES : phaseAt(arena.bossHp / arena.balance.maxHp),
        durationMs: Math.round(arena.elapsedMs),
        players,
    });
}

/*
  Writes the match. lobbyId and lobbyName: the lobby it was fought from; result: fightResult's
  answer. The party size is the number of players in it. An account deleted meanwhile is kept as null.
*/
export async function recordMatch({ lobbyId, lobbyName = '', result, endedAt = new Date() }) {
    const ids = result.players.map((p) => p.userId);
    const alive = new Set((await User.find({ _id: { $in: ids } }).select('_id')).map((u) => u.id));
    return Match.create({
        lobby: lobbyId,
        lobbyName,
        victory: result.victory,
        bossPhase: result.victory ? BOSS_PHASES : result.bossPhase,
        duration: result.durationMs,
        endedAt,
        partySize: ids.length,
        players: result.players.map((p) => ({
            user: alive.has(p.userId) ? p.userId : null,
            hero: p.hero,
            deaths: p.deaths,
        })),
    });
}

// Leaderboard order: the fastest victory first; on a tie the earlier one, then the older record
export const LEADERBOARD_ORDER = { duration: 1, endedAt: 1, _id: 1 };

// The place of a victory in the leaderboard for its party size (1 = the fastest)
export async function placeOf({ _id, partySize, duration, endedAt }) {
    const ahead = await Match.countDocuments({
        victory: true,
        partySize,
        $or: [
            { duration: { $lt: duration } },
            { duration, endedAt: { $lt: endedAt } },
            { duration, endedAt, _id: { $lt: _id } },
        ],
    });
    return ahead + 1;
}
