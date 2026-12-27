import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getLobbyScale } from '../components/lobby/lobbyUi.js'
import { useLobbyRoom } from '../components/lobby/useLobbyRoom.js'
import RoomSettings from '../components/room/RoomSettings.jsx'
import RoomStatus, { StatusPanel } from '../components/room/RoomStatus.jsx'
import RoomView from '../components/room/RoomView.jsx'
import { useRoomImages } from '../components/room/useRoomImages.js'
import { usePixelScale } from '../lib/sprite.js'
import '../components/auth/DungeonPanel.css'
import '../components/lobby/LobbyKit.css'
import '../components/lobby/LobbyList.css'
import '../components/room/Room.css'
import './LobbyScreen.css'
import GameScreen, { GameResult } from './GameScreen.jsx'

// How long LINK COPIED and NEW LINK READY stay on screen
const NOTICE_MS = 3000

// Copies text; without the clipboard API (a page that is not https), the old way
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.append(field)
    field.select()
    const copied = document.execCommand('copy')
    field.remove()
    return copied
  }
}

/*
  A room (/room/:id), in sprites. The player picks a hero and gets Ready; the host can remove
  players, issue a new invite link, change the settings and start the fight once everyone is Ready.
  Keep the lobby connection open while the party plays in its arena.
  Leaving, being removed or being in another room leads back to the list, which says why.
*/
export default function RoomScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const scale = usePixelScale(getLobbyScale)
  const images = useRoomImages()
  const [arena, setArena] = useState(null)
  const [startFailed, setStartFailed] = useState(false)
  const [resumeFailed, setResumeFailed] = useState(false)
  const [notice, setNotice] = useState(null)
  const [kicking, setKicking] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsError, setSettingsError] = useState(null)
  const settingsRef = useRef(null)
  const noticeKey = useRef(0)
  const askedNewLink = useRef(false)

  const show = useCallback((message, kind = 'info') => {
    noticeKey.current += 1
    setNotice({ message, kind, key: noticeKey.current })
  }, [])

  const closeSettings = useCallback(() => {
    setSettingsOpen(false)
    setSettingsError(null)
    // Back to the button that opened it, once the room behind is no longer inert
    requestAnimationFrame(() => settingsRef.current?.focus())
  }, [])

  const { status, lobby, me, elsewhere, send, leave, reconnect } = useLobbyRoom(id, {
    start: (entry) => {
      setResumeFailed(false)
      setArena(entry)
    },
    resumeFailed: () => setResumeFailed(true),
    startFailed: () => setStartFailed(true),
    settings: (answer) => {
      if (answer.ok) closeSettings()
      else setSettingsError(answer.reason)
    },
  })

  // Pages the room hands over to
  useEffect(() => {
    if (status === 'signedOut') navigate(`/login?next=/room/${id}`, { replace: true })
    else if (status === 'left') navigate('/lobby', { replace: true })
    else if (status === 'kicked') navigate('/lobby', { replace: true, state: { notice: { message: 'msg_you_were_kicked', key: 1 } } })
    else if (status === 'notMember' && elsewhere) {
      navigate('/lobby', { replace: true, state: { notice: { message: 'msg_already_in_room', lobbyId: elsewhere, key: 1 } } })
    }
  }, [status, elsewhere, id, navigate])

  // News goes away by itself
  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  // NEW LINK READY once the server has issued it
  const code = lobby?.inviteCode
  useEffect(() => {
    if (code && askedNewLink.current) {
      askedNewLink.current = false
      show('msg_new_link')
    }
  }, [code, show])

  // Only the host asks KICK THIS PLAYER? or changes settings, and only while it applies:
  // the host's role may pass on, the player may leave meanwhile
  const live = status === 'live' && lobby
  const isHost = Boolean(lobby && lobby.hostId === me)
  const kickTarget = isHost && lobby.players.some((p) => p.id === kicking) ? kicking : null
  const showSettings = settingsOpen && isHost && live

  // Escape takes back KICK THIS PLAYER?
  useEffect(() => {
    if (!kickTarget) return undefined
    function onKey(e) {
      if (e.key === 'Escape') setKicking(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [kickTarget])

  if (live && lobby.status === 'fighting' && arena && arena.arenaId === lobby.arenaId) {
    return <GameScreen arena={arena} onLeave={() => setArena(null)} />
  }

  // The lobby closes the arena as soon as the fight ends. Keep its result until dismissed.
  if (live && arena && lobby.status === 'waiting' && ['victory', 'defeat'].includes(lobby.lastOutcome)) {
    return <GameResult outcome={lobby.lastOutcome} onLeave={() => setArena(null)} />
  }

  if (!images) return <main className="lobby" style={{ '--s': scale }} />

  const toList = { label: 'Room list', onClick: () => navigate('/lobby') }

  let screen
  if (live && resumeFailed && lobby.status === 'fighting') {
    screen = <RoomStatus images={images} text="YOUR PLACE IN THE FIGHT EXPIRED" actions={[{ label: 'Back', onClick: () => setResumeFailed(false) }]} />
  } else if (live && startFailed) {
    screen = <RoomStatus images={images} text="COULD NOT START THE FIGHT" actions={[{ label: 'Back', onClick: () => setStartFailed(false) }]} />
  } else if (live || (status === 'reconnecting' && lobby)) {
    screen = (
      <RoomView
        images={images}
        lobby={lobby}
        me={me}
        notice={notice}
        kicking={kickTarget}
        settingsRef={settingsRef}
        on={{
          hero: (hero) => send('hero', hero),
          ready: (ready) => send('ready', ready),
          start: () => send('start'),
          finish: () => send('finish'),
          resume: () => send('resume'),
          copy: async () => {
            if (await copyText(`${window.location.origin}/join/${lobby.inviteCode}`)) show('msg_link_copied')
          },
          newLink: () => {
            askedNewLink.current = true
            send('invite')
          },
          settings: () => setSettingsOpen(true),
          leave,
          kick: (playerId) => setKicking(playerId),
          confirmKick: () => {
            send('kick', kickTarget)
            setKicking(null)
          },
          cancelKick: () => setKicking(null),
        }}
      />
    )
  } else if (status === 'lost' || status === 'reconnecting') {
    screen = (
      <RoomStatus
        images={images}
        text={status === 'lost' ? 'COULD NOT GET BACK INTO THE ROOM' : 'RECONNECTING...'}
        actions={status === 'lost' ? [{ label: 'Try again', onClick: reconnect }, toList] : [toList]}
      />
    )
  } else if (status === 'accountChanged') {
    screen = (
      <RoomStatus
        images={images}
        text="ACCOUNT CHANGED IN ANOTHER TAB"
        actions={[{ label: 'Sign in', onClick: () => navigate(`/login?next=/room/${id}`) }]}
      />
    )
  } else if (status === 'replaced') {
    screen = (
      <RoomStatus
        images={images}
        text="THIS ROOM IS OPEN IN ANOTHER TAB"
        actions={[{ label: 'Use here', onClick: reconnect }, toList]}
      />
    )
  } else if (status === 'notMember' && !elsewhere) {
    screen = <RoomStatus images={images} text="YOU ARE NOT IN THIS ROOM" actions={[toList]} />
  } else {
    screen = <RoomStatus images={images} />
  }

  // Connection dropped: the room stays in view, frozen, under a panel saying so
  const frozen = status === 'reconnecting' && Boolean(lobby)

  return (
    <main className="lobby" lang="en" style={{ '--s': scale }}>
      <div className="lobby__page" inert={showSettings || frozen}>
        {screen}
      </div>
      {frozen && (
        <div className="room-dialog room-dialog--clear">
          <div className="room-dialog__scene" style={{ width: 'calc(var(--s) * 400px)', height: 'calc(var(--s) * 225px)' }}>
            <StatusPanel images={images} text="RECONNECTING..." />
          </div>
        </div>
      )}
      {showSettings && (
        <RoomSettings
          kit={images.kit}
          roomKit={images.roomKit}
          lobby={lobby}
          error={settingsError}
          onSave={(values) => {
            setSettingsError(null)
            send('settings', values)
          }}
          onClose={closeSettings}
        />
      )}
    </main>
  )
}
