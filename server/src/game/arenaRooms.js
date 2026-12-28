import { matchMaker } from '@colyseus/core';

// Each fight gets a new arena, even when the same lobby plays again.
export async function createPartyArena(lobbyId, heroes) {
    if (!lobbyId) throw new Error('A party arena needs a lobby ID');

    if (!Array.isArray(heroes) || heroes.length < 1 || heroes.length > 4) {
        throw new Error('A party needs 1 to 4 players');
    }

    const arena = await matchMaker.createRoom('arena', { lobbyId, heroes });
    return arena.roomId;
}