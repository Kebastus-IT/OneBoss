import Lobby, { HAS_ROOM, isCodeTaken, isInAnotherLobby } from '../models/Lobby.js';
import { heroesIn, openLobbyRoom } from '../game/lobbyRooms.js';
import { issueTicket } from '../game/roomTicket.js';

// Cards on one page of the room list: three in a row, two rows
export const PAGE_SIZE = 6;

/*
  GET /api/lobbies?page=2: one page of the room list, newest first.
  { rooms: [card], page, pages, username }, card as Lobby.toListItem. A page past the end gives the last one.
  Full and fighting rooms are listed too, so players see them; rooms off the list are not.
*/
export async function listLobbies(req, res) {
    const filter = { listed: true };
    const total = await Lobby.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number.parseInt(req.query.page, 10) || 1), pages);
    const lobbies = await Lobby.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate('host', 'username');
    res.json({
        rooms: lobbies.map((lobby) => lobby.toListItem(heroesIn(lobby.id))),
        page, pages, username: req.user.username,
    });
}

// POST /api/lobbies: the player who creates a lobby hosts it and is its first player. 201 { id }
export async function createLobby(req, res) {
    const { name, maxPlayers, listed } = req.body;
    const userId = req.user.id;
    let lobby;
    for (let attempt = 0; !lobby; attempt++) {
        try {
            lobby = await Lobby.create({ name, maxPlayers, listed, host: userId, players: [{ user: userId }] });
        } catch (err) {
            if (isInAnotherLobby(err)) return alreadyInLobby(res, userId);
            if (!isCodeTaken(err) || attempt >= 4) throw err; // a new code next time round
        }
    }
    try {
        await openLobbyRoom(lobby.id);
    } catch (err) {
        await Lobby.deleteOne({ _id: lobby.id });
        throw err;
    }
    res.status(201).json({ id: lobby.id });
}

/*
  POST /api/lobbies/join with { code } (typed, or from an invite link) or { id } (a card
  of the room list). { id } of the lobby; already in it is fine too.
  404 { reason: 'notFound' }; 409 { reason: 'full' | 'fighting' | 'elsewhere', lobbyId }.
*/
export async function joinLobby(req, res) {
    const { code, id } = req.body;
    const userId = req.user.id;
    const which = code ? { inviteCode: code } : { _id: id, listed: true };
    let lobby;
    try {
        // One step, so two players cannot take the last place at once
        lobby = await Lobby.findOneAndUpdate(
            { ...which, status: 'waiting', ...HAS_ROOM, 'players.user': { $ne: userId } },
            { $push: { players: { user: userId, joinedAt: new Date() } } },
            { returnDocument: 'after' },
        );
    } catch (err) {
        if (isInAnotherLobby(err)) return alreadyInLobby(res, userId);
        throw err;
    }
    if (!lobby) {
        const found = await Lobby.findOne(which).select('players status');
        if (!found) return res.status(404).json({ error: 'Lobby not found', reason: 'notFound' });
        const inIt = found.players.some((p) => p.user.equals(userId));
        if (!inIt && found.status === 'fighting') return res.status(409).json({ error: 'Lobby is in a fight', reason: 'fighting' });
        if (!inIt) return res.status(409).json({ error: 'Lobby is full', reason: 'full' });
        lobby = found;
    }
    await openLobbyRoom(lobby.id);
    res.json({ id: lobby.id });
}

// GET /api/lobbies/mine: the player's lobby and a ticket into its room (game/roomTicket.js).
// { id, name, userId, ticket }; 404 when in no lobby
export async function myLobby(req, res) {
    const lobby = await Lobby.findOne({ 'players.user': req.user.id }).select('_id name');
    if (!lobby) return res.status(404).json({ error: 'Not in a lobby' });
    await openLobbyRoom(lobby.id);
    res.json({ id: lobby.id, name: lobby.name, userId: req.user.id, ticket: issueTicket(req.user.id, lobby.id) });
}

// 409 with the lobby the player is in, so the client can lead them back there
async function alreadyInLobby(res, userId) {
    const current = await Lobby.findOne({ 'players.user': userId }).select('_id');
    return res.status(409).json({ error: 'Already in a lobby', reason: 'elsewhere', lobbyId: current?.id ?? null });
}
