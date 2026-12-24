import { Client } from '@colyseus/sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/auth.js'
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
            | 'kicked' | 'replaced' (opened in another tab) | 'notMember' | 'signedOut'
  - lobby:  the room's last 'state' message (server/src/game/rooms/LobbyRoom.js),
            with status 'waiting' | 'fighting'
  - me:     the player's id; elsewhere: the lobby they are in instead (with 'notMember')
  - send(type, payload), leave()
  onStart({ name, heroes }) runs when the host starts the fight.
*/
export function useLobbyRoom(lobbyId, onStart) {
  const [status, setStatus] = useState('connecting')
  const [lobby, setLobby] = useState(null)
  const [me, setMe] = useState(null)
  const [elsewhere, setElsewhere] = useState(null)
  const roomRef = useRef(null)
  const onStartRef = useRef(onStart)

  useEffect(() => {
    onStartRef.current = onStart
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
      room.onMessage('start', (start) => onStartRef.current?.(start))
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
  }, [lobbyId])

  const send = useCallback((type, payload) => roomRef.current?.send(type, payload), [])
  // Out of the lobby for good
  const leave = useCallback(() => roomRef.current?.leave(true), [])

  return { status, lobby, me, elsewhere, send, leave }
}
