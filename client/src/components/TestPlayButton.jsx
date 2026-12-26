import { useLocation, useNavigate } from 'react-router'
import './TestPlayButton.css'

const GAME_PATH = '/play' // the arena's route in App.jsx

/*
  For testing: a plain browser button on every screen that skips straight into the arena.
  Left unstyled on purpose, so it is plain that it is not part of the game.
*/
export default function TestPlayButton() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  if (pathname === GAME_PATH || pathname.startsWith('/room/')) return null

  return (
    <button type="button" className="test-button" lang="en" onClick={() => navigate(GAME_PATH)}>
      Play (test)
    </button>
  )
}
