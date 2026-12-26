// Requests to /api/lobbies (server/src/routes/lobbies.js). All need the login cookie: 401 without it.
import { ApiError } from './auth.js'

async function request(method, path = '', body) {
  let res
  try {
    res = await fetch(`/api/lobbies${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

/*
  One page of the room list (6 cards), newest first: { rooms, page, pages, username }.
  A room: { id, name, host, maxPlayers, heroes: ['archer' | 'warrior' | 'druid' | null],
            state: 'open' | 'full' | 'fighting' }
*/
export function listLobbies(page = 1) {
  return request('GET', `?page=${page}`)
}

// { id }. 409 with data.reason 'elsewhere' and data.lobbyId: the player is in a lobby already
export function createLobby({ name, maxPlayers, listed }) {
  return request('POST', '', { name, maxPlayers, listed })
}

/*
  by: { code } (typed, or from an invite link) or { id } (a card of the list). Resolves with { id }.
  Fails with data.reason: 'notFound' (404), 'full', 'fighting' or 'elsewhere' with data.lobbyId (409)
*/
export function joinLobby(by) {
  return request('POST', '/join', by)
}

// { id, name, userId, ticket }: the player's lobby and a ticket into its room. 404: in no lobby
export function myLobby() {
  return request('GET', '/mine')
}
