import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useOutlet } from 'react-router'
import { logout } from '../api/auth.js'
import { createLobby, joinLobby, listLobbies, myLobby } from '../api/lobbies.js'
import LobbyList from '../components/lobby/LobbyList.jsx'
import { getLobbyScale, messageFor } from '../components/lobby/lobbyUi.js'
import { usePixelScale } from '../lib/sprite.js'
import { stubPath } from '../utils/stubPath.js'
import './LobbyScreen.css'

// The list asks again this often while it is on screen, so cards stay close to the truth
const REFRESH_MS = 10_000
const LOGIN = '/login?next=/lobby'

/*
  The room list, where players land once signed in (/lobby).
  /lobby/new opens the New Room window over it (NewRoomDialog.jsx, the child route);
  meanwhile the list behind is inert and does not refresh.
  Joining or creating a room leads to it (/room/:id). When that fails, a banner says why;
  if the player is in a room already, BACK TO MY ROOM leads there.
  location.state.notice: a banner to start with (an invite link that did not work, JoinScreen.jsx).
*/
export default function LobbyScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const scale = usePixelScale(getLobbyScale)
  const createRef = useRef(null)
  const [rooms, setRooms] = useState(null)
  const [username, setUsername] = useState(null)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(() => location.state?.notice ?? null)
  const noticeKey = useRef(0)
  const busy = useRef(false)

  // A banner; every new one has a new key, so the code field shakes again (LobbyList.jsx)
  const show = useCallback((message, extra = {}) => {
    noticeKey.current += 1
    setNotice({ message, key: noticeKey.current, ...extra })
  }, [])

  // A failed lobby request: back to the login if signed out, a banner otherwise
  const fail = useCallback(
    (err, extra = {}) => {
      if (err?.status === 401) return navigate(LOGIN, { replace: true })
      const message = messageFor(err)
      show(message, message === 'msg_already_in_room' ? { lobbyId: err.data?.lobbyId } : extra)
    },
    [navigate, show],
  )

  const load = useCallback(
    (wanted) =>
      listLobbies(wanted).then(
        (list) => {
          setRooms(list.rooms)
          setUsername(list.username)
          setPage(list.page)
          setPages(list.pages)
          setLoading(false)
        },
        (err) => {
          setLoading(false)
          setRooms((shown) => shown ?? [])
          fail(err)
        },
      ),
    [fail],
  )

  function refresh(wanted = page) {
    setLoading(true)
    load(wanted)
  }

  /*
    CREATE in the New Room window (NewRoomDialog.jsx, through the outlet context).
    Resolves with true once the room is made and open; with false when it failed:
    the window closes and the list says why.
  */
  async function createRoom(values) {
    try {
      const { id } = await createLobby(values)
      // In place of /lobby/new: Back from the room goes to the list, not to the window
      navigate(`/room/${id}`, { replace: true })
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }

  const dialog = useOutlet({ createRoom })
  const open = Boolean(dialog)
  const wasOpen = useRef(open)

  // The first page, and whether the player is in a room already (then BACK TO MY ROOM)
  useEffect(() => {
    load(1)
    myLobby().then(
      ({ id }) => setNotice((shown) => shown ?? { message: 'msg_already_in_room', lobbyId: id, key: 0 }),
      () => {}, // 404: in no room; anything else shows up with the list
    )
  }, [load])

  // The banner from an invite link is shown once: not again after a reload
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  // Ask again now and then, while the list is on screen and nothing is on its way
  const pageRef = useRef(page)
  useEffect(() => {
    pageRef.current = page
  })
  useEffect(() => {
    if (open) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !busy.current) load(pageRef.current)
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [open, load])

  // Closing the New Room window puts the focus back on CREATE ROOM, where it was
  useEffect(() => {
    if (wasOpen.current && !open) createRef.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  // Into a room: by code (the field turns red if it does not work) or from a card
  async function join(by) {
    if (busy.current) return
    busy.current = true
    setNotice(null)
    try {
      const { id } = await joinLobby(by)
      navigate(`/room/${id}`)
    } catch (err) {
      fail(err, by.code ? { field: 'code' } : {})
      if (by.id) refresh() // the card was out of date
    } finally {
      busy.current = false
    }
  }

  // A failed request: the player stays signed in and the list says why
  async function logOut() {
    setNotice(null)
    try {
      await logout()
      navigate('/login')
    } catch (err) {
      show(err?.status === 0 ? 'msg_cant_reach_server' : 'msg_server_error')
    }
  }

  // The screen is in English, so are the names screen readers hear
  return (
    <main className="lobby" aria-labelledby="lobby-title" lang="en" style={{ '--s': scale }}>
      <h1 id="lobby-title" className="visually-hidden">
        Room list
      </h1>
      <div className="lobby__page" inert={open}>
        <LobbyList
          rooms={rooms}
          username={username}
          page={page}
          pages={pages}
          loading={loading}
          notice={notice}
          createRef={createRef}
          onCreate={() => navigate('/lobby/new', { state: { fromList: true } })}
          onJoinCode={(code) => join({ code })}
          onJoinRoom={(id) => join({ id })}
          onBackToRoom={(id) => navigate(`/room/${id}`)}
          onRefresh={() => refresh()}
          onPage={(n) => refresh(n)}
          onProfile={() => navigate(stubPath('Список комнат: PROFILE'))}
          onLogOut={logOut}
          onDismiss={() => setNotice(null)}
        />
      </div>
      {dialog}
    </main>
  )
}
