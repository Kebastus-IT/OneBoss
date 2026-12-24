import { useRef } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router'
import NewRoomWindow from '../components/lobby/NewRoomWindow.jsx'

/*
  The New Room window over the room list (/lobby/new, a child route of LobbyScreen.jsx).
  CREATE makes the room and opens it (createRoom from LobbyScreen); if that fails, the window
  closes and the list says why. CANCEL and Escape close the window and leave the list.
*/
export default function NewRoomDialog() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { createRoom } = useOutletContext()
  const pending = useRef(false)

  async function create(values) {
    if (pending.current) return // a second click while the first is on its way
    pending.current = true
    const created = await createRoom(values)
    pending.current = false
    if (!created) close()
  }

  // Opened from the list: going back is the same as closing. Opened by its address: replace it,
  // so Back does not open the window again.
  function close() {
    if (state?.fromList) navigate(-1)
    else navigate('/lobby', { replace: true })
  }

  return (
    <div className="lobby__dialog" role="dialog" aria-modal="true" aria-labelledby="new-room-title">
      <h2 id="new-room-title" className="visually-hidden">
        New room
      </h2>
      <NewRoomWindow onCreate={create} onCancel={close} />
    </div>
  )
}
