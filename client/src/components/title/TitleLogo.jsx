import { useCallback, useEffect, useRef } from 'react'
import { frameOrigin, useImage, useReducedMotion, useTimeline } from '../../lib/sprite.js'
import { LOGO } from './animations.js'

// The OneBoss logo: the sword strikes once, then the last frame stays.
// onDone is called when the animation reaches that last frame.
// skip: show the last frame straight away (the intro was already seen)
export default function TitleLogo({ scale, skip = false, onDone }) {
  const canvasRef = useRef(null)
  const frameRef = useRef(undefined) // frame on screen; undefined = nothing yet
  const image = useImage(LOGO.src)
  const still = useReducedMotion() || skip

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, LOGO.frameWidth, LOGO.frameHeight)
    if (!image || frameRef.current === undefined) return
    const [sx, sy] = frameOrigin(LOGO, frameRef.current)
    ctx.drawImage(image, sx, sy, LOGO.frameWidth, LOGO.frameHeight, 0, 0, LOGO.frameWidth, LOGO.frameHeight)
  }, [image])

  useTimeline(LOGO.steps, {
    play: Boolean(image) && !still,
    onStep: (i) => {
      frameRef.current = LOGO.steps[i].frame
      draw()
    },
    onEnd: onDone,
  })

  // Redraw once the image is loaded; without animations show the final frame straight away
  useEffect(() => {
    if (still) frameRef.current = LOGO.steps.at(-1).frame
    draw()
  }, [still, draw])

  // The canvas holds the art at 1x; CSS scales it up with crisp pixels
  return (
    <canvas
      ref={canvasRef}
      className="title__logo"
      width={LOGO.frameWidth}
      height={LOGO.frameHeight}
      style={{ width: LOGO.frameWidth * scale, height: LOGO.frameHeight * scale }}
    />
  )
}
