import { Route, Routes } from 'react-router'
import TestPlayButton from './components/TestPlayButton.jsx'
import EntryScreens from './pages/EntryScreens.jsx'
import GameScreen from './pages/GameScreen.jsx'
import NewRoomScreen from './pages/NewRoomScreen.jsx'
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
        <Route path="/lobby/new" element={<NewRoomScreen />} />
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
