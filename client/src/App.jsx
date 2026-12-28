import { Route, Routes } from 'react-router'
import EntryScreens from './pages/EntryScreens.jsx'
import JoinScreen from './pages/JoinScreen.jsx'
import LeaderboardScreen from './pages/LeaderboardScreen.jsx'
import LobbyScreen from './pages/LobbyScreen.jsx'
import NewRoomDialog from './pages/NewRoomDialog.jsx'
import ProfileScreen from './pages/ProfileScreen.jsx'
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
        {/* A room and an invite link that leads into one */}
        <Route path="/room/:id" element={<RoomScreen />} />
        <Route path="/join/:code" element={<JoinScreen />} />
        {/* The player's own profile: stats, history, deleting the account */}
        <Route path="/profile" element={<ProfileScreen />} />
        {/* The four leaderboards: fastest victories by party size */}
        <Route path="/leaderboard" element={<LeaderboardScreen />} />
        <Route path="/stub" element={<StubPage />} />
        {/* Any address that has no screen yet also lands on the stub */}
        <Route path="*" element={<StubPage />} />
      </Routes>
    </>
  )
}
