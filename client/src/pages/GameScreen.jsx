import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import '../components/TestPlayButton.css'
import GameView from '../game/GameView.jsx'
import './GameScreen.css'

/*
  A party opens its arena inside the room page. The test PLAY button opens /play.
*/
export default function GameScreen({ arena, onLeave }) {
  const navigate = useNavigate()
  const { key } = useLocation()

  // Opened directly by its address: there is nothing to go back to inside the app
  const leave = useCallback(() => {
    if (onLeave) return onLeave()
    return key === 'default' ? navigate('/') : navigate(-1)
  }, [onLeave, key, navigate])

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
      <GameView arena={arena} />
      {/* A plain browser button, like PLAY: for testing only */}
      <button type="button" className="test-button" onClick={leave}>
        {arena ? 'Back to room' : 'Leave (test)'}
      </button>
    </main>
  )
}
