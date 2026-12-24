import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import { joinLobby } from '../api/lobbies.js'
import { messageFor } from '../components/lobby/lobbyUi.js'
import './TempScreen.css'

/*
  An invite link, /join/<code>: joins the room and opens it.
  Not signed in: to the login, which comes back here afterwards.
  If it does not work (no such room, full, in a fight, already in another room), the room list
  opens with a banner that says why.
*/
export default function JoinScreen() {
  const { code } = useParams()
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false
    joinLobby({ code }).then(
      ({ id }) => {
        if (!cancelled) navigate(`/room/${id}`, { replace: true })
      },
      (err) => {
        if (cancelled) return
        if (err?.status === 401) {
          navigate(`/login?next=${encodeURIComponent(`/join/${code}`)}`, { replace: true })
          return
        }
        const message = messageFor(err)
        const notice = { message, key: 1, ...(message === 'msg_already_in_room' ? { lobbyId: err.data?.lobbyId } : {}) }
        navigate('/lobby', { replace: true, state: { notice } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [code, navigate])

  return (
    <main className="temp" aria-labelledby="join-title" lang="en">
      <section className="temp__panel">
        <h1 id="join-title" className="temp__title">
          Joining the room
        </h1>
        <p className="temp__muted" role="status">
          One moment…
        </p>
      </section>
    </main>
  )
}
