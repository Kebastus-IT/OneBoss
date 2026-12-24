import { Route, Routes } from 'react-router'
import TestPlayButton from './components/TestPlayButton.jsx'
import EntryScreens from './pages/EntryScreens.jsx'
import GameScreen from './pages/GameScreen.jsx'
import JoinScreen from './pages/JoinScreen.jsx'
import LobbyScreen from './pages/LobbyScreen.jsx'
import NewRoomDialog from './pages/NewRoomDialog.jsx'
import RoomScreen from './pages/RoomScreen.jsx'
import StubPage from './pages/StubPage.jsx'

export default function App() {
  return (
    <>
      <Routes>
        {/* Title, login and sign-up share one background and slide between each other.
            EntryScreens picks the screen by the address, so these child routes have no element. */}
        <Route element={<EntryScreens />}>
          <Route index />
          <Route path="login" />
          <Route path="signup" />
        </Route>
        {/* The room list; /lobby/new opens the New Room window over it */}
        <Route path="/lobby" element={<LobbyScreen />}>
          <Route path="new" element={<NewRoomDialog />} />
        </Route>
        {/* A room (no sprites yet), and an invite link that leads into one */}
        <Route path="/room/:id" element={<RoomScreen />} />
        <Route path="/join/:code" element={<JoinScreen />} />
        <Route path="/play" element={<GameScreen />} />
        <Route path="/stub" element={<StubPage />} />
        {/* Any address that has no screen yet also lands on the stub */}
        <Route path="*" element={<StubPage />} />
      </Routes>
      {/* For testing: on every screen, straight into the arena */}
      <TestPlayButton />
    </>
  )
}
