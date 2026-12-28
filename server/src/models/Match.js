import mongoose from 'mongoose';
import { HERO_KEYS } from '../game/heroes.js';

const { ObjectId } = mongoose.Schema.Types;

// The boss has three phases (the spec: 100-70%, 70-30%, below 30%)
export const BOSS_PHASES = 3;

/*
  The "participates" relation of the spec: one player, in one match, as one hero.
  The arena does not count damage or healing per player, so only deaths are kept.
  user is null once the account is deleted: the match stays in the other players'
  history and in the leaderboards.
*/
const ParticipantSchema = new mongoose.Schema({
    user: { type: ObjectId, ref: 'User', default: null },
    hero: { type: String, enum: HERO_KEYS, required: true },
    deaths: { type: Number, min: 0, default: 0 },
}, { _id: false });

/*
  One fight against the boss that ended in a victory or a defeat (the Match entity).
  Written once, when the fight ends (game/matches.js), and never changed after.
*/
const MatchSchema = new mongoose.Schema({
    // The "holds" relation. The lobby may be gone later (empty lobbies are deleted),
    // so its name at the time is kept too.
    lobby: { type: ObjectId, ref: 'Lobby', required: true },
    lobbyName: { type: String, default: '' },
    victory: { type: Boolean, required: true },
    // The phase the party reached: the last one on a victory
    bossPhase: { type: Number, required: true, min: 1, max: BOSS_PHASES },
    // Fight time in milliseconds: what the leaderboards sort by
    duration: { type: Number, required: true, min: 0 },
    endedAt: { type: Date, required: true },
    // Which leaderboard a victory belongs to: solo, duo, trio or four.
    // Players who left the fight are not in it and do not count.
    partySize: { type: Number, required: true, min: 1, max: 4 },
    players: {
        type: [ParticipantSchema],
        validate: {
            validator(players) {
                return players.length >= 1 && players.length === this.partySize;
            },
            message: 'players must match partySize',
        },
    },
}, { timestamps: true });

// A player's history, newest first
MatchSchema.index({ 'players.user': 1, endedAt: -1 });
// The four leaderboards: victories by party size, fastest first
MatchSchema.index({ partySize: 1, duration: 1, endedAt: 1 }, { partialFilterExpression: { victory: true } });

export default mongoose.model('Match', MatchSchema);
