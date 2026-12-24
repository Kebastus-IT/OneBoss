import { useLocation, useNavigate } from 'react-router'
import NewRoomWindow from '../components/lobby/NewRoomWindow.jsx'
import { stubPath } from '../utils/stubPath.js'

/*
  The New Room window over the room list (/lobby/new, a child route of LobbyScreen.jsx).
  CREATE leads to the stub for now: the server has no rooms yet.
  CANCEL and Escape close the window and leave the list.
*/
export default function NewRoomDialog() {
  const navigate = useNavigate()
  const { state } = useLocation()

  function create({ name, maxPlayers, listed }) {
    const shown = listed ? 'видна в списке' : 'только по ссылке'
    navigate(stubPath(`Новая комната «${name}»: до ${maxPlayers} игроков, ${shown}`))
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
