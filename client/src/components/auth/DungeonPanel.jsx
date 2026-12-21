import { useCallback, useEffect, useMemo, useRef } from 'react'
import { frameOrigin, useImage, useReducedMotion, useTimeline } from '../../lib/sprite.js'
import { OLD_TORCHES, withTorchFlicker } from './torchFallback.js'
import './DungeonPanel.css'

/*
  The stone window with flickering torches, drawn at 1x and scaled up with crisp pixels.
  Fields, buttons and warnings go inside as children, placed with at() from panels.js.
  Nothing is shown until the picture has loaded, so the inputs never float over empty space.
*/
export default function DungeonPanel({ sheet, scale, children }) {
  const canvasRef = useRef(null)
  const frameRef = useRef(0)
  const image = useImage(sheet.src)
  const oldTorches = useImage(OLD_TORCHES.src)
  const reduced = useReducedMotion()
  // What the frames are drawn from (see torchFallback.js)
  const art = useMemo(
    () => (image && oldTorches ? withTorchFlicker(image, sheet, oldTorches) : null),
    [image, oldTorches, sheet],
  )

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx || !art) return
    const { frameWidth: w, frameHeight: h } = sheet
    const [sx, sy] = frameOrigin(sheet, frameRef.current)
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(art, sx, sy, w, h, 0, 0, w, h)
  }, [art, sheet])

  useTimeline(sheet.steps, {
    play: Boolean(art) && !reduced,
    loopFrom: 0,
    onStep: (i) => {
      frameRef.current = sheet.steps[i].frame
      draw()
    },
  })

  // First frame as soon as the picture is ready (and the only one without animations)
  useEffect(() => draw(), [draw])

  return (
    <div
      className={art ? 'dungeon is-ready' : 'dungeon'}
      style={{ '--s': scale, width: sheet.frameWidth * scale, height: sheet.frameHeight * scale }}
    >
      <canvas
        ref={canvasRef}
        className="dungeon__art"
        width={sheet.frameWidth}
        height={sheet.frameHeight}
        aria-hidden="true"
      />
      {children}
    </div>
  )
}
