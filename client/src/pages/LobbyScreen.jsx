import { useEffect, useRef } from 'react'
import { useNavigate, useOutlet } from 'react-router'
import { logout } from '../api/auth.js'
import LobbyList from '../components/lobby/LobbyList.jsx'
import { getLobbyScale } from '../components/lobby/lobbyUi.js'
import { usePixelScale } from '../lib/sprite.js'
import { stubPath } from '../utils/stubPath.js'
import './LobbyScreen.css'

/*
  The room list, where players land once signed in (/lobby).
  /lobby/new opens the New Room window over it (NewRoomDialog.jsx, the child route);
  meanwhile the list behind is inert.
*/
export default function LobbyScreen() {
  const navigate = useNavigate()
  const dialog = useOutlet()
  const open = Boolean(dialog)
  const scale = usePixelScale(getLobbyScale)
  const createRef = useRef(null)
  const wasOpen = useRef(open)

  // Closing the New Room window puts the focus back on CREATE ROOM, where it was
  useEffect(() => {
    if (wasOpen.current && !open) createRef.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  // A failed request throws: the list says why and the player stays signed in
  async function logOut() {
    await logout()
    navigate('/login')
  }

  // The screen is in English, so are the names screen readers hear
  return (
    <main className="lobby" aria-labelledby="lobby-title" lang="en" style={{ '--s': scale }}>
      <h1 id="lobby-title" className="visually-hidden">
        Room list
      </h1>
      <div className="lobby__page" inert={open}>
        <LobbyList
          createRef={createRef}
          onCreate={() => navigate('/lobby/new', { state: { fromList: true } })}
          onJoin={(code) => navigate(stubPath(`Вход по коду «${code}»: комнат на сервере пока нет`))}
          onProfile={() => navigate(stubPath('Список комнат: PROFILE'))}
          onLogOut={logOut}
        />
      </div>
      {dialog}
    </main>
  )
}
