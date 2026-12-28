import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { logout } from '../api/auth.js'
import { deleteAccount, getMatches, getProfile } from '../api/profile.js'
import { getLobbyScale } from '../components/lobby/lobbyUi.js'
import DeleteAccount from '../components/profile/DeleteAccount.jsx'
import ProfileView from '../components/profile/ProfileView.jsx'
import { useProfileImages } from '../components/profile/useProfileImages.js'
import { usePixelScale } from '../lib/sprite.js'
import '../components/lobby/LobbyKit.css'
import '../components/lobby/LobbyList.css'
import '../components/room/Room.css'
import './LobbyScreen.css'

const LOGIN = '/login?next=/profile'

// What a failed request shows: a message picture of the lobby screens
const failure = (err) => (err?.status === 0 ? 'msg_cant_reach_server' : 'msg_server_error')

/*
  The player's own profile (/profile), from the room list's PROFILE: stats, the history of
  matches, and DELETE ACCOUNT. Signed out: to the login, and back here after it.
*/
export default function ProfileScreen() {
  const navigate = useNavigate()
  const scale = usePixelScale(getLobbyScale)
  const images = useProfileImages()
  const deleteRef = useRef(null)
  const [profile, setProfile] = useState(null)
  const [failed, setFailed] = useState(null)
  const [tab, setTab] = useState('stats')
  const [history, setHistory] = useState(null)
  const [historyFailed, setHistoryFailed] = useState(null)
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState(false)

  // Signed out (401): to the login. true if so.
  const signedOut = useCallback(
    (err) => {
      if (err?.status !== 401) return false
      navigate(LOGIN, { replace: true })
      return true
    },
    [navigate],
  )

  useEffect(() => {
    getProfile().then(setProfile, (err) => signedOut(err) || setFailed(failure(err)))
  }, [signedOut])

  // The history is asked for when its tab opens, and again for every page
  useEffect(() => {
    if (tab !== 'history') return
    let current = true
    getMatches(page).then(
      (answer) => current && setHistory(answer),
      (err) => current && (signedOut(err) || setHistoryFailed(failure(err))),
    )
    return () => {
      current = false
    }
  }, [tab, page, signedOut])

  function showPage(n) {
    setHistory(null)
    setHistoryFailed(null)
    setPage(n)
  }

  async function logOut() {
    try {
      await logout()
    } catch {
      // Signed out or not, the login is where to go
    }
    navigate('/login')
  }

  // null once the account is gone (then to the login), or what DeleteAccount should say
  async function remove(password) {
    try {
      await deleteAccount(password)
    } catch (err) {
      if (err?.status === 403) return 'password'
      if (signedOut(err)) return null
      return failure(err)
    }
    navigate('/login', { replace: true })
    return null
  }

  function closeDelete() {
    setDeleting(false)
    // After the window is gone, the focus goes back to DELETE ACCOUNT
    requestAnimationFrame(() => deleteRef.current?.focus({ preventScroll: true }))
  }

  if (!images) return <main className="lobby" style={{ '--s': scale }} />

  return (
    <main className="lobby" aria-labelledby="profile-title" lang="en" style={{ '--s': scale }}>
      <h1 id="profile-title" className="visually-hidden">
        Profile
      </h1>
      <div className="lobby__page" inert={deleting}>
        <ProfileView
          images={images}
          profile={profile}
          failed={failed}
          history={history}
          historyFailed={historyFailed}
          tab={tab}
          onTab={setTab}
          onPage={showPage}
          onBack={() => navigate('/lobby')}
          onLogOut={logOut}
          onDelete={() => setDeleting(true)}
          deleteRef={deleteRef}
        />
      </div>
      {deleting && <DeleteAccount images={images} onDelete={remove} onClose={closeDelete} />}
    </main>
  )
}
