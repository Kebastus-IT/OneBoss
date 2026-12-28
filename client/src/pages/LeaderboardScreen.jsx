import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { logout } from '../api/auth.js'
import { getLeaderboard } from '../api/profile.js'
import LeaderboardView from '../components/leaderboard/LeaderboardView.jsx'
import { BOARDS } from '../components/leaderboard/leaderboardUi.js'
import { useLeaderboardImages } from '../components/leaderboard/useLeaderboardImages.js'
import { getLobbyScale } from '../components/lobby/lobbyUi.js'
import { usePixelScale } from '../lib/sprite.js'
import { useTiny5 } from '../lib/textWidth.js'
import '../components/lobby/LobbyKit.css'
import '../components/lobby/LobbyList.css'
import '../components/room/Room.css'
import './LobbyScreen.css'

const LOGIN = '/login?next=/leaderboard'

/*
  The four leaderboards (/leaderboard), from LEADERBOARD on the room list: the fastest victories
  by party size, 8 places a page, and the player's own best. Signed out: to the login and back.
*/
export default function LeaderboardScreen() {
  const navigate = useNavigate()
  const scale = usePixelScale(getLobbyScale)
  const images = useLeaderboardImages()
  // Nicknames are cut to fit by their width in Tiny5
  const fontReady = useTiny5()
  const [tab, setTab] = useState('solo')
  const [page, setPage] = useState(1)
  // The answer and what it was for, so a slow answer for another tab or page is not shown
  const [answer, setAnswer] = useState(null)

  const size = BOARDS.find((b) => b.id === tab).size
  useEffect(() => {
    let current = true
    getLeaderboard(size, page).then(
      (board) => current && setAnswer({ size, page, board }),
      (err) => {
        if (!current) return
        if (err?.status === 401) navigate(LOGIN, { replace: true })
        else setAnswer({ size, page, failed: err?.status === 0 ? 'msg_cant_reach_server' : 'msg_server_error' })
      },
    )
    return () => {
      current = false
    }
  }, [size, page, navigate])

  const fresh = answer?.size === size && answer.page === page
  const board = fresh ? (answer.board ?? null) : null
  const failed = fresh ? (answer.failed ?? null) : null

  function pickTab(id) {
    if (id === tab) return
    setTab(id)
    setPage(1)
  }

  async function logOut() {
    try {
      await logout()
    } catch {
      // Signed out or not, the login is where to go
    }
    navigate('/login')
  }

  if (!images || !fontReady) return <main className="lobby" style={{ '--s': scale }} />

  return (
    <main className="lobby" aria-labelledby="leaderboard-title" lang="en" style={{ '--s': scale }}>
      <h1 id="leaderboard-title" className="visually-hidden">
        Leaderboard
      </h1>
      <div className="lobby__page">
        <LeaderboardView
          images={images}
          board={board}
          failed={failed}
          tab={tab}
          onTab={pickTab}
          onPage={setPage}
          onBack={() => navigate('/lobby')}
          onLogOut={logOut}
        />
      </div>
    </main>
  )
}
