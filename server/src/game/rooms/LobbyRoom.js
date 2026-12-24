import { CloseCode, Room } from '@colyseus/core';
import Lobby, { settingsSchema } from '../../models/Lobby.js';
import { readTicket } from '../roomTicket.js';

export const HEROES = ['archer', 'warrior', 'druid'];

// A dropped player (page reload, lost connection) keeps their place this long
const GRACE_MS = 30_000;
// A player who is in the lobby but never connected (joined through the API, or
// the server restarted) gets this long to show up
const FIRST_CALL_MS = 60_000;

// Close codes the client tells apart (4000-4999 are free for applications)
export const KICKED = 4901; // removed by the host
export const REPLACED = 4902; // the same player connected again, from another tab

/*
  The live part of one lobby. MongoDB (models/Lobby.js) says who is in it and whether it
  is fighting; this room says who is online, which hero they picked and whether they are Ready.

  Players get in with a ticket from GET /api/lobbies/mine (roomTicket.js) and see
  everything in one 'state' message, sent again on every change:
    { id, name, status, maxPlayers, listed, inviteCode, hostId,
      players: [{ id, username, hero, ready, online }] }

  Messages from players:
    'hero'    'archer' | 'warrior' | 'druid'   (not once Ready, not in a fight)
    'ready'   true | false                     (needs a hero; not in a fight)
    'kick'    userId    (host only)
    'invite'            (host only) a new room code, the old code and link stop working
    'start'             (host only) when everyone is online, with a hero, and Ready
    'finish'            (host only) ends the fight: a stand-in until the arena does it
    'settings' { name, maxPlayers, listed }   (host only) as in the New Room window;
               not fewer seats than players
  The room answers 'start' with a 'start' message to everyone: { name, heroes },
  and 'settings' with a 'settings' message to the host: { ok: true } or
  { ok: false, reason: 'invalid' | 'seats' }.
*/
export class LobbyRoom extends Room {
    // The lobby's own limit (1-4) is kept by MongoDB. Spare seats let a reloaded tab in
    // before its old connection is gone.
    maxClients = 8;
    // Stays open while players are away: it closes when the lobby is empty
    autoDispose = false;

    members = new Map(); // userId -> { sessionId, hero, ready, timer }
    lobby = null; // the MongoDB document, with usernames
    closing = false;

    async onCreate({ lobbyId }) {
        this.roomId = lobbyId;
        // Never matched by join() or joinOrCreate(): only joinById with a ticket
        await this.setPrivate(true);

        this.onMessage('hero', (client, hero) => {
            const member = this.memberOf(client);
            if (!member || member.ready || this.fighting() || !HEROES.includes(hero)) return;
            member.hero = hero;
            this.sendState();
        });
        this.onMessage('ready', (client, ready) => {
            const member = this.memberOf(client);
            if (!member || this.fighting() || typeof ready !== 'boolean' || (ready && !member.hero)) return;
            member.ready = ready;
            this.sendState();
        });
        this.onMessage('kick', async (client, userId) => {
            if (!this.isHost(client) || userId === client.auth.userId || !this.members.has(userId)) return;
            const { sessionId } = this.members.get(userId);
            await this.drop(userId);
            if (sessionId) this.clients.getById(sessionId)?.leave(KICKED);
        });
        this.onMessage('invite', async (client) => {
            if (!this.isHost(client)) return;
            await Lobby.renewCode(this.roomId);
            await this.sync();
        });
        this.onMessage('start', async (client) => {
            if (!this.isHost(client) || this.fighting() || !this.everyoneReady()) return;
            // Only one start, even if the host presses twice
            const { modifiedCount } = await Lobby.updateOne({ _id: this.roomId, status: 'waiting' }, { status: 'fighting' });
            if (!modifiedCount) return;
            const heroes = this.players().map((u) => ({ id: u.id, username: u.username, hero: this.members.get(u.id)?.hero }));
            // After the fight everyone is back here and gets Ready again
            for (const member of this.members.values()) member.ready = false;
            await this.sync();
            this.broadcast('start', { name: this.lobby.name, heroes });
        });
        this.onMessage('settings', async (client, wanted) => {
            if (!this.isHost(client)) return;
            const parsed = settingsSchema.safeParse(wanted);
            if (!parsed.success) return client.send('settings', { ok: false, reason: 'invalid' });
            const { name, maxPlayers, listed } = parsed.data;
            // In one step: someone may join while the host picks fewer seats
            const { matchedCount } = await Lobby.updateOne(
                { _id: this.roomId, $expr: { $lte: [{ $size: '$players' }, maxPlayers] } },
                { name, maxPlayers, listed },
            );
            if (!matchedCount) return client.send('settings', { ok: false, reason: 'seats' });
            await this.sync();
            client.send('settings', { ok: true });
        });
        this.onMessage('finish', async (client) => {
            if (!this.isHost(client) || !this.fighting()) return;
            await this.finishFight();
        });

        await this.sync();
    }

    // Lets in only players of this lobby, with a fresh ticket for it
    async onAuth(client, { ticket } = {}) {
        let pass;
        try {
            pass = readTicket(ticket);
        } catch {
            throw new Error('Invalid ticket');
        }
        if (pass.lobbyId !== this.roomId) throw new Error('Ticket for another lobby');
        if (!(await Lobby.exists({ _id: this.roomId, 'players.user': pass.userId }))) throw new Error('Not in this lobby');
        return { userId: pass.userId };
    }

    async onJoin(client) {
        await this.sync(); // they may have joined through the API since the last look
        const member = this.members.get(client.auth.userId);
        if (!member) return client.leave(KICKED);
        // The same player again (a reloaded page, a second tab): the newest connection wins
        const previous = member.sessionId && this.clients.getById(member.sessionId);
        member.sessionId = client.sessionId;
        member.timer?.clear();
        member.timer = null;
        if (previous) previous.leave(REPLACED);
        this.sendState();
    }

    async onLeave(client, code) {
        if (this.closing) return;
        const userId = client.auth?.userId;
        const member = this.members.get(userId);
        // Kicked or replaced: already dealt with
        if (!member || member.sessionId !== client.sessionId) return;
        member.sessionId = null;
        member.ready = false;
        if (code === CloseCode.CONSENTED) {
            await this.drop(userId); // pressed Leave
        } else {
            member.timer = this.clock.setTimeout(() => this.drop(userId), GRACE_MS);
            this.sendState();
        }
    }

    // The fight is over: the lobby takes players again. The arena will call this when
    // it is tied to lobbies; until then the host's 'finish' does.
    async finishFight() {
        await Lobby.updateOne({ _id: this.roomId }, { status: 'waiting' });
        await this.sync();
    }

    // Takes a player out of the lobby for good
    async drop(userId) {
        this.members.get(userId)?.timer?.clear();
        this.members.delete(userId);
        const lobby = await Lobby.removePlayer(this.roomId, userId);
        if (lobby) await this.sync();
        else this.close();
    }

    // Reloads the lobby from MongoDB and lines the players up with it
    async sync() {
        const lobby = await Lobby.findById(this.roomId).populate('host players.user', 'username');
        if (!lobby) return this.close();
        this.lobby = lobby;
        const ids = new Set(this.players().map((u) => u.id));
        for (const [userId, member] of this.members) {
            if (ids.has(userId)) continue;
            member.timer?.clear();
            this.members.delete(userId);
            if (member.sessionId) this.clients.getById(member.sessionId)?.leave(KICKED);
        }
        for (const userId of ids) {
            if (this.members.has(userId)) continue;
            const timer = this.clock.setTimeout(() => this.drop(userId), FIRST_CALL_MS);
            this.members.set(userId, { sessionId: null, hero: null, ready: false, timer });
        }
        this.sendState();
    }

    sendState() {
        const { lobby } = this;
        if (!lobby || this.closing) return;
        this.broadcast('state', {
            id: lobby.id,
            name: lobby.name,
            status: lobby.status,
            maxPlayers: lobby.maxPlayers,
            listed: lobby.listed,
            inviteCode: lobby.inviteCode,
            hostId: lobby.host?.id ?? null,
            players: this.players().map((u) => {
                const member = this.members.get(u.id);
                return { id: u.id, username: u.username, hero: member?.hero ?? null, ready: Boolean(member?.ready), online: Boolean(member?.sessionId) };
            }),
        });
    }

    // The players' user documents, in the order they came in (a deleted account is skipped)
    players() {
        return (this.lobby?.players ?? []).map((p) => p.user).filter(Boolean);
    }

    // For the room list (game/lobbyRooms.js)
    heroOf(userId) {
        return this.members.get(userId)?.hero ?? null;
    }

    fighting() {
        return this.lobby?.status === 'fighting';
    }

    memberOf(client) {
        const member = this.members.get(client.auth?.userId);
        return member?.sessionId === client.sessionId ? member : null;
    }

    isHost(client) {
        return Boolean(this.memberOf(client)) && this.lobby?.host?.id === client.auth.userId;
    }

    everyoneReady() {
        return [...this.members.values()].every((m) => m.sessionId && m.hero && m.ready);
    }

    close() {
        if (this.closing) return;
        this.closing = true;
        this.disconnect();
    }
}
