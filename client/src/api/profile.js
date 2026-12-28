// Requests for the profile and the leaderboards (server/src/routes/profile.js, leaderboards.js).
// All but getHeroes need the login cookie: 401 without it.
import { ApiError } from './auth.js'

async function request(method, path, body) {
  let res
  try {
    res = await fetch(`/api${path}`, {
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
  The signed-in player and their stats:
  { user: { id, username, email, createdAt },
    totals: { matches, wins, losses, winRate (0-1 or null), deaths, bestTime (ms or null) },
    favouriteHero: 'archer' | 'warrior' | 'druid' | null,
    heroes: [{ hero, matches, wins, deaths }],
    bestTimes: [{ partySize: 1-4, duration (ms), place, matchId }, nulls when there is no victory] }
*/
export function getProfile() {
  return request('GET', '/profile')
}

/*
  One page of the player's matches (6), newest first: { matches, page, pages }.
  A match: { id, endedAt, victory, duration (ms), bossPhase (1-3), partySize, lobbyName,
             hero, deaths (the player's own),
             players: [{ username (null: deleted account), hero, deaths, you }] }
*/
export function getMatches(page = 1) {
  return request('GET', `/profile/matches?page=${page}`)
}

// Deletes the account for good and signs out: { ok }. 403 with data.field 'password': wrong password
export function deleteAccount(password) {
  return request('DELETE', '/profile', { password })
}

/*
  One page (8) of the fastest victories of parties of partySize (1-4) players, the first 50 places:
  { partySize, page, pages,
    entries: [{ place, matchId, duration (ms), endedAt, lobbyName,
                players: [{ username (null: deleted account), hero, you }] }],
    mine: the player's own fastest victory there, or null: { place, matchId, duration, endedAt, lobbyName } }
*/
export function getLeaderboard(partySize, page = 1) {
  return request('GET', `/leaderboards/${partySize}?page=${page}`)
}

// { heroes: [{ key, name, maxHp, speed }] }
export function getHeroes() {
  return request('GET', '/heroes')
}
