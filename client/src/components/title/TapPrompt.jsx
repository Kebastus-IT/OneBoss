import { useCallback, useEffect, useRef, useState } from 'react'
import { frameOrigin, useImage, useReducedMotion, useTimeline } from '../../lib/sprite.js'
import { TAP } from './animations.js'

// Draws one frame of the band across the whole canvas width (in art pixels).
// The frame sits in the middle; to the left and right its outermost columns are
// stretched, so the band reaches the screen edges. Those columns hold only the band
// (no text), so stretching them keeps the band exactly in sync with the frame.
function drawBand(ctx, image, frame, width) {
  const { frameWidth: w, frameHeight: h } = TAP
  const [sx, sy] = frameOrigin(TAP, frame)
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, width, h)

  if (TAP.sweepFrames.has(frame)) {
    ctx.drawImage(image, sx, sy, w, h, 0, 0, width, h)
    return
  }

  const x = Math.floor((width - w) / 2)
  ctx.drawImage(image, sx, sy, 1, h, 0, 0, x, h)
  ctx.drawImage(image, sx + w - 1, sy, 1, h, x + w, 0, width - x - w, h)
  ctx.drawImage(image, sx, sy, w, h, x, 0, w, h)
}

function useElementWidth(ref) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return width
}

// "TAP THE SCREEN TO CONTINUE": the intro plays once (after `play` turns true), then the arrow loops
// delay: pause before it starts once `play` turns true (TAP.delay by default)
export default function TapPrompt({ scale, play, delay = TAP.delay }) {
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const frameRef = useRef(undefined) // frame on screen; undefined = nothing yet
  const image = useImage(TAP.src)
  const reduced = useReducedMotion()
  const boxWidth = useElementWidth(boxRef)

  // Canvas width in art pixels: enough to cover the screen, at least one frame
  const width = Math.max(TAP.frameWidth, Math.ceil(boxWidth / scale))

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, width, TAP.frameHeight)
    if (image && frameRef.current !== undefined) drawBand(ctx, image, frameRef.current, width)
  }, [image, width])

  useTimeline(TAP.steps, {
    play: play && Boolean(image) && !reduced,
    delay,
    loopFrom: TAP.loopFrom,
    onStep: (i) => {
      frameRef.current = TAP.steps[i].frame
      draw()
    },
  })

  // Redraw when the image loads or the width changes (resizing the canvas clears it);
  // without animations show the full prompt straight away
  useEffect(() => {
    if (reduced) frameRef.current = TAP.staticFrame
    draw()
  }, [reduced, draw])

  return (
    <span ref={boxRef} className="title__tap" style={{ height: TAP.frameHeight * scale }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={TAP.frameHeight}
        style={{
          width: width * scale,
          height: TAP.frameHeight * scale,
          left: Math.floor((boxWidth - width * scale) / 2),
        }}
      />
    </span>
  )
}
