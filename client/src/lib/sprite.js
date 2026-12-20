import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

// Top-left corner of a frame in a sprite sheet laid out left to right, top to bottom
export function frameOrigin(sheet, frame) {
  return [
    (frame % sheet.columns) * sheet.frameWidth,
    Math.floor(frame / sheet.columns) * sheet.frameHeight,
  ]
}

// Loads an image and returns it once it can be drawn (null until then)
export function useImage(src) {
  const [image, setImage] = useState(null)
  useEffect(() => {
    let alive = true
    const img = new Image()
    img.src = src
    img.decode().then(
      () => alive && setImage(img),
      () => console.error(`Could not load ${src}`),
    )
    return () => {
      alive = false
    }
  }, [src])
  return image
}

/*
  Screen pixels per art pixel for a picture of width × height art pixels to fit the browser window.
  The scale is picked so one art pixel is a whole number of the screen's physical pixels:
  that keeps pixels square. On Retina (2 physical per CSS pixel) this allows 2.5, 3.5 too.
  Never above 4. If even 2 does not fit (phones), the picture is simply shrunk to fit.
*/
export function fitPixelScale(width, height) {
  const fit = Math.min((window.innerWidth * 0.94) / width, (window.innerHeight * 0.94) / height)
  const dpr = window.devicePixelRatio || 1
  const crisp = Math.floor(fit * dpr) / dpr
  return crisp >= 2 ? Math.min(4, crisp) : fit
}

function subscribeResize(onChange) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

// Screen pixels per art pixel, recomputed with getScale() whenever the window is resized
export function usePixelScale(getScale) {
  return useSyncExternalStore(subscribeResize, getScale)
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// true when the person turned animations off in their system settings
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches)
}

/*
  Plays a list of steps { frame, ms }.
  - onStep(i): called with the index of each step as it comes; draw the frame right there.
               Drawing straight from the timer (not through React state) keeps every frame
               on time, even when React is slow to re-render (as in development mode).
  - delay:     wait before the first step
  - loopFrom:  after the last step jump back to this index; without it the last step stays on screen
  - onEnd:     called when the last step appears (only without loopFrom)
*/
export function useTimeline(steps, { play = true, delay = 0, loopFrom = null, onStep, onEnd } = {}) {
  const handlers = useRef({ onStep, onEnd })

  useEffect(() => {
    handlers.current = { onStep, onEnd }
  })

  useEffect(() => {
    if (!play) return
    let i = -1
    let timer
    // When the next frame is due. Counting from this instead of "now" keeps
    // timer delays from adding up, so the timings match the GIF.
    let due = performance.now() + delay

    function advance() {
      i = i + 1 < steps.length ? i + 1 : loopFrom
      handlers.current.onStep?.(i)
      if (loopFrom == null && i === steps.length - 1) {
        handlers.current.onEnd?.()
        return
      }
      // A timer that fires a little late is caught up on the next frames, so the total stays right.
      // If we are over a second behind (the tab was in the background), start counting from now
      // instead of racing through all the missed frames.
      const now = performance.now()
      due = now - due > 1000 ? now + steps[i].ms : due + steps[i].ms
      timer = setTimeout(advance, Math.max(0, due - now))
    }

    timer = setTimeout(advance, delay)
    return () => clearTimeout(timer)
  }, [steps, play, delay, loopFrom])
}
