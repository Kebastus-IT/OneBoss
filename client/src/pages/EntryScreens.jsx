import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import TitleBackground from '../components/title/TitleBackground.jsx'
import { CHECKBOX, FIELD, LOGIN, SIGNUP, WARNINGS } from '../components/auth/panels.js'
import { OLD_TORCHES } from '../components/auth/torchFallback.js'
import { useReducedMotion } from '../lib/sprite.js'
import TitleScreen from './TitleScreen.jsx'
import LoginScreen from './LoginScreen.jsx'
import SignupScreen from './SignupScreen.jsx'
import './EntryScreens.css'

/*
  The title, login and sign-up screens share one background (the TV with the gameplay clip),
  so it keeps playing while they change. They are stacked in this order, top to bottom:
  going further down the list everything slides up, going back it slides down.
*/
const ORDER = ['/', '/login', '/signup']

// Put the cursor into the first field once a window has arrived.
// Not on touch screens: there it would pop up the keyboard straight away.
function focusFirstField(layer) {
  if (!layer || !window.matchMedia('(pointer: fine)').matches) return
  layer.querySelector('[data-autofocus]')?.focus({ preventScroll: true })
}

export default function EntryScreens() {
  const path = useLocation().pathname.toLowerCase().replace(/(.)\/+$/, '$1')
  const reduced = useReducedMotion()
  // The TV is off until the logo has struck; opened straight on login or sign-up, it is on at once
  const [tvOn, setTvOn] = useState(path !== '/')
  const [shown, setShown] = useState({ path, from: null }) // from: 'below' | 'above' | null
  const [leaving, setLeaving] = useState(null) // { path, to: 'up' | 'down' }
  const shownRef = useRef(null)

  // The address changed: the old screen slides out, the new one comes in from the other side.
  // (Updating state during render, so the first frame of the change already has both screens.)
  if (path !== shown.path) {
    const forward = ORDER.indexOf(path) > ORDER.indexOf(shown.path)
    setShown({ path, from: reduced ? null : forward ? 'below' : 'above' })
    setLeaving(reduced ? null : { path: shown.path, to: forward ? 'up' : 'down' })
    setTvOn(true) // tapped before the logo finished: the TV comes on anyway
  }

  // Without a slide there is no animation end to wait for
  useEffect(() => {
    if (!shown.from) focusFirstField(shownRef.current)
  }, [shown])

  // Load the windows and their pieces in advance, so they are ready by the time they slide in
  useEffect(() => {
    for (const { src } of [LOGIN, SIGNUP, FIELD, CHECKBOX, WARNINGS, OLD_TORCHES]) new Image().src = src
  }, [])

  function screen(screenPath, active) {
    if (screenPath === '/login') return <LoginScreen />
    if (screenPath === '/signup') return <SignupScreen />
    return <TitleScreen active={active} tvOn={tvOn || reduced} onLogoDone={() => setTvOn(true)} />
  }

  return (
    <main className="entry">
      <TitleBackground on={tvOn || reduced} />

      {/* The screen on its way out: can't be clicked or focused, removed when it is off screen */}
      {leaving && (
        <div
          key={leaving.path}
          className={`entry__layer is-leaving-${leaving.to}`}
          inert
          onAnimationEnd={(e) => e.target === e.currentTarget && setLeaving(null)}
        >
          {screen(leaving.path, false)}
        </div>
      )}

      <div
        key={shown.path}
        ref={shownRef}
        className={shown.from ? `entry__layer is-from-${shown.from}` : 'entry__layer'}
        onAnimationEnd={(e) => e.target === e.currentTarget && focusFirstField(e.currentTarget)}
      >
        {screen(shown.path, true)}
      </div>
    </main>
  )
}
