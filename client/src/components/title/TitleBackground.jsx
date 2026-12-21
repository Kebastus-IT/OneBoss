import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../lib/sprite.js'
import './TitleBackground.css'

/*
  Gameplay clip behind the title screen. While it is null, a placeholder is shown.
  When the clip is ready, put the files into client/public/video/ and fill this in:
    const GAMEPLAY_VIDEO = {
      webm: '/video/gameplay.webm',
      mp4: '/video/gameplay.mp4',
      poster: '/video/gameplay-poster.jpg', // first frame, shown if the video cannot play
    }
*/
const GAMEPLAY_VIDEO = null

// Black until `on` turns true, then a white flash and the clip starts behind it
export default function TitleBackground({ on }) {
  const reduced = useReducedMotion()
  const videoRef = useRef(null)

  useEffect(() => {
    if (on && !reduced) videoRef.current?.play().catch(() => {})
  }, [on, reduced])

  return (
    <>
      <div className="title-bg" aria-hidden="true">
        <div className={on ? 'title-bg__screen is-on' : 'title-bg__screen'}>
          {GAMEPLAY_VIDEO ? (
            <video
              ref={videoRef}
              className="title-bg__media"
              muted
              loop
              playsInline
              preload="auto"
              poster={GAMEPLAY_VIDEO.poster}
            >
              <source src={GAMEPLAY_VIDEO.webm} type="video/webm" />
              <source src={GAMEPLAY_VIDEO.mp4} type="video/mp4" />
            </video>
          ) : (
            <div className="title-bg__media title-bg__placeholder" />
          )}
          <div className="title-bg__tint" />
        </div>
      </div>

      {/* The flash covers everything, the logo included */}
      <div className={on ? 'title-flash is-on' : 'title-flash'} aria-hidden="true" />
    </>
  )
}
