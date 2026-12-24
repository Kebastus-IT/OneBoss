import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useLobbyRoom } from '../components/lobby/useLobbyRoom.js'
import './TempScreen.css'

const HEROES = ['archer', 'warrior', 'druid'] // as in server/src/game/rooms/LobbyRoom.js

// What to tell the player when the room is not (or no longer) on screen
const NOTICES = {
  connecting: 'Connecting…',
  reconnecting: 'Connection lost. Reconnecting…',
  lost: 'Could not get back into the room.',
  kicked: 'The host removed you from the room.',
  replaced: 'This room is open in another tab.',
  notMember: 'You are not in this room.',
}

/*
  A room (/room/:id), for now without sprites: who is in it, their heroes and Ready, the room
  code and invite link. The host can remove players, make a new code and start the fight once
  everyone is Ready. The arena is not tied to lobbies yet: in a fight the room says so, and the
  host ends the test fight by hand.
*/
export default function RoomScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { status, lobby, me, elsewhere, send, leave } = useLobbyRoom(id)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (status === 'signedOut') navigate(`/login?next=/room/${id}`, { replace: true })
    if (status === 'left') navigate('/lobby')
  }, [status, id, navigate])

  const live = status === 'live' && lobby
  const isHost = live && lobby.hostId === me
  const fighting = live && lobby.status === 'fighting'
  const self = live ? lobby.players.find((p) => p.id === me) : null
  const everyoneReady = live && lobby.players.every((p) => p.online && p.hero && p.ready)
  const link = live ? `${window.location.origin}/join/${lobby.inviteCode}` : ''

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // No clipboard (an insecure page, or refused): the link stays there to copy by hand
    }
  }

  return (
    <main className="temp" aria-labelledby="room-title" lang="en">
      <section className="temp__panel">
        <p className="temp__tag" lang="ru">
          Временный экран · без спрайтов
        </p>

        {!live && (
          <>
            <h1 id="room-title" className="temp__title">
              Room
            </h1>
            <p className="temp__muted" role="status">
              {NOTICES[status] ?? ''}
            </p>
            {elsewhere && (
              <p>
                <Link to={`/room/${elsewhere}`}>Go to your room</Link>
              </p>
            )}
            {['lost', 'kicked', 'notMember', 'replaced'].includes(status) && (
              <Link className="pixel-btn" to="/lobby">
                To the room list
              </Link>
            )}
          </>
        )}

        {live && (
          <>
            <h1 id="room-title" className="temp__title">
              {lobby.name}
            </h1>
            <p className="temp__muted">
              {lobby.players.length}/{lobby.maxPlayers} players · {lobby.listed ? 'in the room list' : 'by code only'}
            </p>

            {fighting && (
              <p className="temp__problem" role="status">
                In a fight. The arena is not tied to lobbies yet, so nothing happens here
                {isHost ? ': end the test fight when you are done.' : ' until the host ends the test fight.'}
              </p>
            )}

            <div className="temp__section">
              <span className="temp__label" id="code-label">
                Room code
              </span>
              <p className="temp__code" aria-labelledby="code-label">
                {lobby.inviteCode}
              </p>
            </div>

            <div className="temp__section">
              <label className="temp__label" htmlFor="invite-link">
                Invite link
              </label>
              <div className="temp__row">
                <input id="invite-link" className="temp__input" value={link} readOnly onFocus={(e) => e.target.select()} />
                <button type="button" className="pixel-btn pixel-btn--small" onClick={copy}>
                  {copied ? 'Copied' : 'Copy'}
                </button>
                {isHost && (
                  <button type="button" className="pixel-btn pixel-btn--quiet pixel-btn--small" onClick={() => send('invite')}>
                    New code
                  </button>
                )}
              </div>
            </div>

            <h2 className="temp__label">Players</h2>
            <ul className="temp__list temp__section">
              {lobby.players.map((p) => (
                <li key={p.id} className="temp__item">
                  <span className="temp__grow">
                    <strong>{p.username}</strong>
                    {p.id === lobby.hostId && ' · host'}
                    {p.id === me && ' (you)'}
                    {!p.online && <span className="temp__muted"> · away</span>}
                  </span>
                  <span>{p.hero ?? 'no hero'}</span>
                  <span>{p.ready ? '✓ Ready' : 'Not ready'}</span>
                  {isHost && p.id !== me && (
                    <button type="button" className="pixel-btn pixel-btn--quiet pixel-btn--small" onClick={() => send('kick', p.id)}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <div className="temp__section" role="group" aria-labelledby="hero-label">
              <span id="hero-label" className="temp__label">
                Your hero
              </span>
              <div className="temp__row">
                {HEROES.map((hero) => (
                  <button
                    key={hero}
                    type="button"
                    className="pixel-btn pixel-btn--small"
                    aria-pressed={self?.hero === hero}
                    disabled={self?.ready || fighting}
                    onClick={() => send('hero', hero)}
                  >
                    {hero}
                  </button>
                ))}
              </div>
            </div>

            <div className="temp__row">
              {!fighting && (
                <button
                  type="button"
                  className="pixel-btn"
                  aria-pressed={Boolean(self?.ready)}
                  disabled={!self?.hero}
                  onClick={() => send('ready', !self.ready)}
                >
                  {self?.ready ? 'Ready ✓' : 'Ready'}
                </button>
              )}
              {isHost && !fighting && (
                <button type="button" className="pixel-btn" disabled={!everyoneReady} onClick={() => send('start')}>
                  Start
                </button>
              )}
              {isHost && fighting && (
                <button type="button" className="pixel-btn" onClick={() => send('finish')}>
                  End fight (test)
                </button>
              )}
              <button type="button" className="pixel-btn pixel-btn--quiet" onClick={leave}>
                Leave
              </button>
            </div>
            {isHost && !fighting && !everyoneReady && (
              <p className="temp__muted">Start opens when everyone is here, has a hero and is Ready.</p>
            )}
          </>
        )}
      </section>
    </main>
  )
}
