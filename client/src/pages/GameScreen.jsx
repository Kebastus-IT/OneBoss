import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import '../components/TestPlayButton.css'
import GameView from '../game/GameView.jsx'
import './GameScreen.css'

/*
  The arena, opened by the test PLAY button in the corner of any screen.
  Leave or Escape go back to where PLAY was pressed.
*/
export default function GameScreen() {
  const navigate = useNavigate()
  const { key } = useLocation()

  // Opened directly by its address: there is nothing to go back to inside the app
  const leave = useCallback(() => (key === 'default' ? navigate('/') : navigate(-1)), [key, navigate])

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && leave()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [leave])

  return (
    <main className="game-screen" aria-labelledby="game-title" lang="en">
      <h1 id="game-title" className="visually-hidden">
        Arena
      </h1>
      <GameView />
      {/* A plain browser button, like PLAY: for testing only */}
      <button type="button" className="test-button" onClick={leave}>
        Leave (test)
      </button>
    </main>
  )
}
