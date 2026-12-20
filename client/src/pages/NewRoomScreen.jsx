import { useNavigate } from 'react-router'
import NewRoomWindow from '../components/lobby/NewRoomWindow.jsx'
import { stubPath } from '../utils/stubPath.js'
import './NewRoomScreen.css'

/*
  The New Room window on a page of its own, for now. Once the room list exists,
  the list opens this window on top of itself. Neither button has a screen to go to yet.
*/
export default function NewRoomScreen() {
  const navigate = useNavigate()

  function create({ name, maxPlayers, listed }) {
    const shown = listed ? 'видна в списке' : 'только по ссылке'
    navigate(stubPath(`Новая комната «${name}»: до ${maxPlayers} игроков, ${shown}`))
  }

  // The window is in English, so are the names screen readers hear
  return (
    <main className="new-room-screen" aria-labelledby="new-room-title" lang="en">
      <h1 id="new-room-title" className="visually-hidden">
        New room
      </h1>
      <NewRoomWindow onCreate={create} onCancel={() => navigate(stubPath('Новая комната: CANCEL (к списку комнат)'))} />
    </main>
  )
}
