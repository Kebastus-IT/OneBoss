import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';

/*
  A ticket into one lobby's Colyseus room, for one player, valid for a minute.
  The REST API (which knows the player from the login cookie and the lobby from
  MongoDB) hands it out; the room only checks it. That way the game server, on its own
  port, does not need the cookie at all.

  Signed with a key of its own, made from JWT_SECRET: a ticket is not a login token,
  and a login token is not a ticket.
*/
const TTL = '60s';

function key(purpose) {
    return createHmac('sha256', process.env.JWT_SECRET).update(purpose).digest();
}

export function issueTicket(userId, lobbyId) {
    return jwt.sign({ userId, lobbyId }, key('lobby room ticket'), { expiresIn: TTL });
}

// { userId, lobbyId }; throws if the ticket is forged or out of date
export function readTicket(ticket) {
    return jwt.verify(String(ticket), key('lobby room ticket'));
}

// The lobby issues a separate ticket for each player and each fight.
export function issueArenaTicket(userId, arenaId) {
    return jwt.sign({ userId, arenaId }, key('arena room ticket'), { expiresIn: TTL });
}

export function readArenaTicket(ticket) {
    return jwt.verify(String(ticket), key('arena room ticket'));
}
