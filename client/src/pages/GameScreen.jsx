import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import GameView from '../game/GameView.jsx'
import fall from '../game/assets/audio/player_fall.wav'
import './GameScreen.css'

const AUDIO_KEY = 'oneboss.sfx'

function readAudio() {
  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO_KEY))
    if (Number.isFinite(saved?.volume) && saved.volume >= 0 && saved.volume <= 100) {
      return { volume: saved.volume, muted: saved.muted === true }
    }
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return { volume: 60, muted: false }
}

export function GameResult({ outcome, onRetry, onLeave }) {
  const won = outcome === 'victory'
  useEffect(() => {
    if (won) return
    // Keep the last fall audible after the party arena closes.
    const { volume, muted } = readAudio()
    if (!volume || muted) return
    const sound = new Audio(fall)
    // React can mount and immediately clean up an effect in development.
    const frame = requestAnimationFrame(() => {
      sound.volume = volume / 100
      sound.play().catch(() => {}) // The browser may still require a user gesture.
    })
    return () => {
      cancelAnimationFrame(frame)
      sound.pause()
    }
  }, [won])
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
  const isMenuOpen = useCallback(() => Boolean(menu.current?.open), [])
  const [result, setResult] = useState(null)
  const [audio, setAudio] = useState(readAudio)
  const volume = audio.muted ? 0 : audio.volume / 100

  function changeAudio(settings) {
    setAudio(settings)
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(settings))
    } catch {
      // The current fight can still use the setting.
    }
  }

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
      <GameView arena={arena} isMenuOpen={isMenuOpen} onResult={setResult} volume={volume} />
      {result && !arena && <GameResult outcome={result.outcome} onRetry={result.retry} onLeave={leave} />}
      <button type="button" className="pixel-btn game-menu-button" onClick={() => menu.current.showModal()}>
        Menu <kbd>Esc</kbd>
      </button>
      <dialog ref={menu} className="game-menu" aria-labelledby="game-menu-title">
        <h2 id="game-menu-title">Arena menu</h2>
        <p>The fight continues while this menu is open.</p>
        <div className="game-audio">
          <label htmlFor="sfx-volume">Sound effects</label>
          <output htmlFor="sfx-volume">{audio.volume}%</output>
          <input id="sfx-volume" type="range" min="0" max="100" value={audio.volume}
            onChange={event => changeAudio({ volume: Number(event.target.value), muted: false })} />
          <label className="game-audio__mute">
            <input type="checkbox" checked={audio.muted}
              onChange={event => changeAudio({ ...audio, muted: event.target.checked })} />
            Mute
          </label>
        </div>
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
