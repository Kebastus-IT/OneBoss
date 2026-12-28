import { matchMaker } from '@colyseus/core';
import Lobby from '../models/Lobby.js';

/*
  Every lobby in MongoDB has a live Colyseus room 'lobby' (rooms/LobbyRoom.js) with the
  lobby's id as its roomId. Rooms live in memory, so they are opened again when needed:
  for a player who comes in, and for all lobbies after the server restarts.
*/

// Rooms being opened right now: two players coming in at once get the same room
const opening = new Map();

// Opens the lobby's room if it is not open yet
export function openLobbyRoom(lobbyId) {
    if (matchMaker.getLocalRoomById(lobbyId)) return Promise.resolve();
    if (!opening.has(lobbyId)) {
        const created = matchMaker.createRoom('lobby', { lobbyId }).finally(() => opening.delete(lobbyId));
        opening.set(lobbyId, created);
    }
    return opening.get(lobbyId);
}

// heroOf(userId) for the room list: the hero a player picked, or null
export function heroesIn(lobbyId) {
    const room = matchMaker.getLocalRoomById(lobbyId);
    return (userId) => room?.heroOf?.(userId) ?? null;
}

// After a restart. A fight did not survive it, so every lobby is back to waiting.
// Players who do not come back within a minute are taken out, so lobbies nobody
// returns to are deleted (LobbyRoom.js).
export async function reopenLobbyRooms() {
    await Lobby.updateMany({ status: 'fighting' }, { status: 'waiting' });
    const lobbies = await Lobby.find().select('_id');
    for (const { id } of lobbies) await openLobbyRoom(id);
    return lobbies.length;
}

// Takes a player out of whatever lobby they are in: for a deleted account
export async function leaveLobby(userId) {
    const lobby = await Lobby.findOne({ 'players.user': userId }).select('_id');
    if (!lobby) return;
    const room = matchMaker.getLocalRoomById(lobby.id);
    if (room) await room.removeAccount(userId);
    else await Lobby.removePlayer(lobby.id, userId);
}
