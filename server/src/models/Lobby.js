import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';

const { ObjectId } = mongoose.Schema.Types;

/*
  The lasting record of a lobby (the Lobby entity of the spec's data model): who hosts it,
  who joined it and when, how to get in, whether it is fighting.
  What changes by the second (who is online, heroes, Ready) lives in its Colyseus room,
  game/rooms/LobbyRoom.js, whose roomId is this document's id.
*/

// The "joins" relation: a player and when they came in
const PlayerSchema = new mongoose.Schema({
    user: { type: ObjectId, ref: 'User', required: true },
    joinedAt: { type: Date, default: Date.now },
}, { _id: false });

export const STATUSES = ['waiting', 'fighting'];

const LobbySchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 30 },
    // waiting: players pick heroes and get Ready; fighting: the host started, nobody can join
    status: { type: String, enum: STATUSES, default: 'waiting' },
    maxPlayers: { type: Number, required: true, min: 1, max: 4 },
    // false: not in the room list, only the room code (or the invite link) leads in
    listed: { type: Boolean, default: true },
    // The "creates" relation: the player who made it, or the one who took over
    host: { type: ObjectId, ref: 'User', required: true },
    // In the order they came in: if the host leaves, the first one takes over
    players: [PlayerSchema],
    // The room code: typed on the room list, or the end of the invite link /join/<code>.
    // The host can swap it for a new one if it leaked.
    inviteCode: { type: String, required: true, unique: true, default: newInviteCode },
}, { timestamps: true });

// A player can be in only one lobby at a time: no two lobbies may share a player.
// Empty lobbies are left out, or two of them would clash over "no players".
LobbySchema.index(
    { 'players.user': 1 },
    { unique: true, partialFilterExpression: { 'players.0': { $exists: true } } },
);
// The room list: listed lobbies, newest first
LobbySchema.index({ listed: 1, createdAt: -1 });

// What the host chooses, in the New Room window or later in the room's settings
export const settingsSchema = z.object({
    name: z.string().trim().min(1).max(30),
    maxPlayers: z.number().int().min(1).max(4),
    listed: z.boolean(),
});

// Letters and digits that cannot be taken for one another: no 0/O, no 1/I/L
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

// 6 characters out of 31: easy to read out and type, about 887 million codes
export function newInviteCode() {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    return code;
}

// How players type it: any case, maybe with spaces or the # from the field's icon
export function normalizeCode(text) {
    return text.replace(/[\s#]/g, '').toUpperCase();
}

// True if this error is the "already in another lobby" rule above
export function isInAnotherLobby(err) {
    return err?.code === 11000 && Boolean(err.keyPattern?.['players.user']);
}

// True if a new room code happened to be taken already
export function isCodeTaken(err) {
    return err?.code === 11000 && Boolean(err.keyPattern?.inviteCode);
}

// Fewer players than places
export const HAS_ROOM = { $expr: { $lt: [{ $size: '$players' }, '$maxPlayers'] } };

/*
  Takes a player out. If it was the host, the next player becomes host;
  if nobody is left, the lobby is deleted. Returns the lobby, or null once it is gone.
*/
LobbySchema.statics.removePlayer = async function (lobbyId, userId) {
    const lobby = await this.findOneAndUpdate(
        { _id: lobbyId },
        { $pull: { players: { user: userId } } },
        { returnDocument: 'after' },
    );
    if (!lobby) return null;
    if (lobby.players.length === 0) {
        // Only if still empty: someone may have joined in the meantime
        await this.deleteOne({ _id: lobbyId, players: { $size: 0 } });
        return null;
    }
    if (lobby.host.equals(userId)) {
        await this.updateOne({ _id: lobbyId, host: userId }, { host: lobby.players[0].user });
    }
    return lobby;
};

// Swaps the room code for a new one: the old code and link stop working
LobbySchema.statics.renewCode = async function (lobbyId) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await this.updateOne({ _id: lobbyId }, { inviteCode: newInviteCode() });
        } catch (err) {
            if (!isCodeTaken(err) || attempt >= 4) throw err;
        }
    }
};

/*
  A card of the room list (host populated with its username).
  heroOf(userId): the hero that player picked in the lobby's live room, or null.
  heroes: one per player, in the order they came in.
  state: 'open' (JOIN), 'full' or 'fighting' (IN FIGHT).
*/
LobbySchema.methods.toListItem = function (heroOf = () => null) {
    let state = 'open';
    if (this.status === 'fighting') state = 'fighting';
    else if (this.players.length >= this.maxPlayers) state = 'full';
    return {
        id: this.id,
        name: this.name,
        host: this.host?.username ?? null,
        maxPlayers: this.maxPlayers,
        heroes: this.players.map((p) => heroOf(String(p.user)) ?? null),
        state,
    };
};

export default mongoose.model('Lobby', LobbySchema);
