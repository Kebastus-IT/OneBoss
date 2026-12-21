import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import TitleLogo from '../components/title/TitleLogo.jsx'
import TapPrompt from '../components/title/TapPrompt.jsx'
import { usePixelScale } from '../lib/sprite.js'
import './TitleScreen.css'

// Where a tap leads
const NEXT = '/login'

// Coming back from login: the screen slides in (EntryScreens.css), then the prompt starts
const BACK_PROMPT_DELAY = 1100 // --arrive-delay + --arrive

/*
  How many screen pixels one art pixel takes: 2 on phones, 3 on laptops, 4 on large screens.
  Whole numbers keep pixels square. If even 2 does not fit (narrow phones),
  the art is shrunk to 94% of the screen width.
*/
const ART_WIDTH = 236 // the widest piece of art: the tap prompt

function getPixelScale() {
  const w = window.innerWidth
  const h = window.innerHeight
  const px = w >= 1280 && h >= 820 ? 4 : w >= 760 && h >= 560 ? 3 : 2
  return Math.min(px, (w * 0.94) / ART_WIDTH)
}

// The tap prompt is drawn one step smaller than the logo
function getTapScale(scale) {
  return scale >= 3 ? scale - 1 : scale * 0.8
}

/*
  Logo and "tap the screen". Lives inside EntryScreens, which owns the background.
  - active:     false while the screen slides away (keys are ignored then)
  - tvOn:       the background is on; the prompt starts after that
  - onLogoDone: the sword has struck
*/
export default function TitleScreen({ active, tvOn, onLogoDone }) {
  const navigate = useNavigate()
  const scale = usePixelScale(getPixelScale)
  // Opened again after the intro (back from login): no intro, the final logo at once
  const [introSeen] = useState(tvOn)

  // Enter or Space also continue, as long as nothing else has focus
  // (a focused button handles those keys by itself)
  useEffect(() => {
    if (!active) return
    function onKeyDown(e) {
      if (e.target !== document.body || e.repeat) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        navigate(NEXT)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, navigate])

  return (
    <div className="title" style={{ '--px': scale }}>
      <h1 className="visually-hidden">OneBoss</h1>
      {/* The whole screen is one button: a tap anywhere continues */}
      <button
        type="button"
        className="title__hit"
        onClick={() => navigate(NEXT)}
        aria-label="Нажмите, чтобы продолжить"
      >
        <TitleLogo scale={scale} skip={introSeen} onDone={onLogoDone} />
        <TapPrompt
          scale={getTapScale(scale)}
          play={tvOn}
          delay={introSeen ? BACK_PROMPT_DELAY : undefined}
        />
      </button>
    </div>
  )
}
