import { useEffect, useState } from 'react'
import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LOADING_FRAMES, MESSAGES, ROOM_KIT, stripStyle } from '../lobby/lobbyUi.js'
import RoomScene from './RoomScene.jsx'
import SpriteButton from './SpriteButton.jsx'
import { ROOM } from './roomUi.js'

const R = ROOM

// LOADING with its dots coming one by one
function Loading() {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFrame((n) => (n + 1) % LOADING_FRAMES.length), 300)
    return () => clearInterval(timer)
  }, [])
  return <KitSprite sheet={MESSAGES} id={LOADING_FRAMES[frame]} at={R.loading} />
}

/*
  A panel in the middle of the scene, over whatever is behind it: one line (Tiny5: there are no
  pictures of these messages yet) and up to two buttons, actions = [{ label, onClick }].
*/
export function StatusPanel({ images, text, actions = [] }) {
  const { y, width, height, gap, textY } = R.statusButtons
  const whole = actions.length * width + (actions.length - 1) * gap
  const left = 200 - Math.round(whole / 2)
  return (
    <div className="room-status">
      <span className="kit-box" style={stripStyle(images.roomKit, ['section'], actions.length ? R.status : R.statusAlone, ROOM_KIT.sprites)} />
      <p className="kit-text room-status__text" style={at(actions.length ? R.statusText : R.statusAloneText)} role="status">
        {text}
      </p>
      {actions.map((action, i) => (
        <SpriteButton
          key={action.label}
          kit={images.kit}
          box={[left + i * (width + gap), y, width, height]}
          label={action.label}
          textY={textY}
          onClick={action.onClick}
        />
      ))}
    </div>
  )
}

// The scene with LOADING (connecting), or with a message instead of the room
export default function RoomStatus({ images, text, actions }) {
  return (
    <RoomScene images={images}>
      {text ? (
        <StatusPanel images={images} text={text} actions={actions} />
      ) : (
        <>
          <Loading />
          <p className="visually-hidden" role="status">
            Connecting to the room
          </p>
        </>
      )}
    </RoomScene>
  )
}
