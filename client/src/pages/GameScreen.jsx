import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import GameView from '../game/GameView.jsx'
import './GameScreen.css'

export function GameResult({ outcome, onRetry, onLeave }) {
  const won = outcome === 'victory'
  return (
    <section className="game-result" aria-labelledby="result-title" lang="en">
      <div className="game-result__panel">
        <h2 id="result-title" className={won ? 'game-result__win' : 'game-result__loss'}>
          {won ? 'Victory!' : 'Party defeated'}
        </h2>
        {onRetry && <button type="button" className="pixel-btn" onClick={onRetry}>Retry</button>}
        <button type="button" className={onRetry ? 'pixel-btn pixel-btn--quiet' : 'pixel-btn'} onClick={onLeave}>
          {onRetry ? 'Leave arena' : 'Back to room'}
        </button>
      </div>
    </section>
  )
}

/*
  A party opens its arena inside the room page. The test PLAY button opens /play.
*/
export default function GameScreen({ arena, onLeave }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  const menu = useRef(null)
  const [result, setResult] = useState(null)
  const isMenuOpen = useCallback(() => Boolean(menu.current?.open), [])

  // Opened directly by its address: there is nothing to go back to inside the app
  const leave = useCallback(() => {
    if (onLeave) return onLeave()
    return key === 'default' ? navigate('/') : navigate(-1)
  }, [onLeave, key, navigate])

  useEffect(() => {
    if (result) {
      menu.current?.close()
      return
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (event.repeat) return
      if (menu.current.open) menu.current.close()
      else menu.current.showModal()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [result])

  return (
    <main className="game-screen" aria-labelledby="game-title" lang="en">
      <h1 id="game-title" className="visually-hidden">
        Arena
      </h1>
      <GameView arena={arena} isMenuOpen={isMenuOpen} onResult={setResult} />
      {result && <GameResult outcome={result.outcome} onRetry={arena ? undefined : result.retry} onLeave={leave} />}
      <button type="button" className="pixel-btn game-menu-button" onClick={() => menu.current.showModal()}>
        Menu <kbd>Esc</kbd>
      </button>
      <dialog ref={menu} className="game-menu" aria-labelledby="game-menu-title">
        <h2 id="game-menu-title">Arena menu</h2>
        <p>The fight continues while this menu is open.</p>
        <button type="button" className="pixel-btn" onClick={() => menu.current.close()}>
          Resume
        </button>
        <button type="button" className="pixel-btn pixel-btn--quiet" onClick={leave}>
          {arena ? 'Back to room' : 'Leave arena'}
        </button>
      </dialog>
    </main>
  )
}
