import { Client } from '@colyseus/sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, matchesTabUser } from '../../api/auth.js'
import { myLobby } from '../../api/lobbies.js'
import { GAME_SERVER_URL } from '../../lib/gameServer.js'

// Close codes, as in server/src/game/rooms/LobbyRoom.js
const CONSENTED = 4000
const KICKED = 4901
const REPLACED = 4902

const RETRY_MS = 2000
// As long as the server keeps the place of a player who dropped out
const GIVE_UP_MS = 30_000

/*
  The live room of lobby `lobbyId`: GET /api/lobbies/mine gives a ticket, the ticket opens the room.
  Returns:
  - status: 'connecting' | 'live' | 'reconnecting' | 'lost' (gave up) | 'left' (pressed Leave)
            | 'kicked' | 'replaced' (opened in another tab) | 'notMember' | 'signedOut' | 'accountChanged'
  - lobby:  the room's last 'state' message (server/src/game/rooms/LobbyRoom.js),
            with status 'waiting' | 'fighting'
  - me:     the player's id; elsewhere: the lobby they are in instead (with 'notMember')
  - send(type, payload), leave()
  - reconnect(): tries again after 'lost', or takes the room back from another tab ('replaced')
  handlers, all optional:
  - start({ arenaId, ticket }): the host started the fight
  - startFailed(): the arena could not be created
  - resumeFailed(): the player no longer has a place in the fight
  - settings({ ok, reason }): the server's answer to the host's 'settings'
*/
export function useLobbyRoom(lobbyId, handlers = {}) {
  const [status, setStatus] = useState('connecting')
  const [lobby, setLobby] = useState(null)
  const [me, setMe] = useState(null)
  const [elsewhere, setElsewhere] = useState(null)
  // A new attempt connects again from the start
  const [attempt, setAttempt] = useState(0)
  const roomRef = useRef(null)
  const handlersRef = useRef(handlers)

  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    let cancelled = false
    let retryTimer
    let droppedAt = null

    async function connect() {
      let pass
      try {
        pass = await myLobby()
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) setStatus('signedOut')
        else if (err instanceof ApiError && err.status === 404) setStatus('notMember')
        else retry()
        return
      }
      if (cancelled) return
      if (!matchesTabUser(pass.userId)) {
        setStatus('accountChanged')
        return
      }
      if (pass.id !== lobbyId) {
        setElsewhere(pass.id)
        setStatus('notMember')
        return
      }

      let room
      try {
        room = await new Client(GAME_SERVER_URL).joinById(pass.id, { ticket: pass.ticket })
      } catch {
        if (!cancelled) retry()
        return
      }
      if (cancelled) {
        room.leave(false)
        return
      }
      // Reconnecting happens here, with a new ticket: that also works after a page reload
      room.reconnection.enabled = false
      roomRef.current = room
      droppedAt = null
      setMe(pass.userId)
      setStatus('live')
      room.onMessage('state', setLobby)
      room.onMessage('start', (start) => handlersRef.current.start?.(start))
      room.onMessage('startFailed', () => handlersRef.current.startFailed?.())
      room.onMessage('resumeFailed', () => handlersRef.current.resumeFailed?.())
      room.onMessage('settings', (answer) => handlersRef.current.settings?.(answer))
      room.onLeave((code) => {
        roomRef.current = null
        if (cancelled) return
        if (code === KICKED) setStatus('kicked')
        else if (code === REPLACED) setStatus('replaced')
        else if (code === CONSENTED) setStatus('left')
        else retry()
      })
    }

    function retry() {
      droppedAt ??= Date.now()
      if (Date.now() - droppedAt > GIVE_UP_MS) {
        setStatus('lost')
        return
      }
      setStatus('reconnecting')
      retryTimer = setTimeout(connect, RETRY_MS)
    }

    connect()
    return () => {
      cancelled = true
      clearTimeout(retryTimer)
      // Leaving the page is not leaving the lobby: the server keeps the place for a while
      roomRef.current?.leave(false)
      roomRef.current = null
    }
  }, [lobbyId, attempt])

  const send = useCallback((type, payload) => roomRef.current?.send(type, payload), [])
  // Out of the lobby for good
  const leave = useCallback(() => roomRef.current?.leave(true), [])
  const reconnect = useCallback(() => {
    setStatus('connecting')
    setAttempt((n) => n + 1)
  }, [])

  return { status, lobby, me, elsewhere, send, leave, reconnect }
}
