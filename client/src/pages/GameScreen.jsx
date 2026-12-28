import { useCallback, useEffect, useRef, useState } from 'react'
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

export function GameResult({ outcome, onLeave }) {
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
        <button type="button" className="pixel-btn" onClick={onLeave}>
          Back to room
        </button>
      </div>
    </section>
  )
}

export default function GameScreen({ arena, onLeave }) {
  const menu = useRef(null)
  const isMenuOpen = useCallback(() => Boolean(menu.current?.open), [])
  const [finished, setFinished] = useState(false)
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

  useEffect(() => {
    if (finished) {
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
  }, [finished])

  return (
    <main className="game-screen" aria-labelledby="game-title" lang="en">
      <h1 id="game-title" className="visually-hidden">
        Arena
      </h1>
      <GameView arena={arena} isMenuOpen={isMenuOpen} onFinish={setFinished} volume={volume} />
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
        <button type="button" className="pixel-btn pixel-btn--quiet" onClick={onLeave}>
          Back to room
        </button>
      </dialog>
    </main>
  )
}
