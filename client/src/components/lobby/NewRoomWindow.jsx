import { useEffect, useId, useRef, useState } from 'react'
import DungeonPanel from '../auth/DungeonPanel.jsx'
import { at, sprite } from '../auth/panels.js'
import { nineSliceStrip } from '../../lib/nineSlice.js'
import { useImage, usePixelScale } from '../../lib/sprite.js'
import { KIT, NEW_ROOM, TEXT, WINDOW, getNewRoomScale } from './lobbyUi.js'
import './NewRoomWindow.css'

// Frames of each widget's strip, in the order NewRoomWindow.css counts them
const FIELD_FRAMES = ['field_normal', 'field_focus', 'field_error']
const BUTTON_FRAMES = ['grey', 'red'].flatMap((tone) =>
  ['normal', 'hover', 'pressed', 'disabled'].map((state) => `btn_${tone}:${state}`),
)
const PLAYER_COUNTS = [1, 2, 3, 4]

// A word from oneboss_text_sprites.png with its top-left corner at (x, y)
function Word({ id, at: [x, y] }) {
  const r = TEXT.rects[id]
  return (
    <span className="kit-word" aria-hidden="true" style={{ ...at([x, y, r.w, r.h]), ...sprite(TEXT.src, TEXT.size, [r.x, r.y]) }} />
  )
}

// Style for a widget drawn from kit sprites stretched to its box (lib/nineSlice.js)
function stripStyle(kitImage, frames, [x, y, w, h]) {
  return {
    ...at([x, y, w, h]),
    '--w': w,
    '--h': h,
    '--frames': frames.length,
    backgroundImage: `url(${nineSliceStrip(kitImage, KIT.sprites, frames, w, h)})`,
  }
}

/*
  The New Room window: name, how many players (1-4), whether others see it in the room list.
  - onCreate({ name, maxPlayers, listed }): CREATE with a name filled in
  - onCancel(): CANCEL, or Escape anywhere on the page
  An empty name turns the field red and shakes it, like the login window does.
*/
export default function NewRoomWindow({ onCreate, onCancel }) {
  const scale = usePixelScale(getNewRoomScale)
  const kit = useImage(KIT.src)
  const words = useImage(TEXT.src) // only waited for, so no word appears after the rest
  const id = useId()
  const nameRef = useRef(null)
  const [name, setName] = useState('')
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [listed, setListed] = useState(true)
  const [nameMissing, setNameMissing] = useState(false)
  // Counts failed attempts: every new one shakes the field again
  const [failures, setFailures] = useState(0)
  const ready = Boolean(kit && words)
  const cancelRef = useRef(onCancel)

  useEffect(() => {
    cancelRef.current = onCancel
  })

  // Escape closes the window wherever the focus is
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') cancelRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // The cursor goes into the name field. Not on touch screens: there it would pop up the keyboard.
  useEffect(() => {
    if (ready && window.matchMedia('(pointer: fine)').matches) nameRef.current?.focus({ preventScroll: true })
  }, [ready])

  if (!ready) return null

  function submit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      setFailures((n) => n + 1)
      nameRef.current?.focus()
      return
    }
    onCreate({ name: trimmed, maxPlayers, listed })
  }

  // Switching between two copies of the same animation restarts it (NewRoomWindow.css)
  const shake = nameMissing ? (failures % 2 ? 'a' : 'b') : undefined
  const tick = KIT.sprites[listed ? 'checkbox_on' : 'checkbox_off'].rect
  const layout = NEW_ROOM

  return (
    <DungeonPanel sheet={WINDOW} scale={scale}>
      <form className="dungeon__form" noValidate onSubmit={submit}>
        {Object.entries(layout.words).map(([word, place]) => (
          <Word key={word} id={word} at={place} />
        ))}

        <span
          className={nameMissing ? 'kit-field is-error' : 'kit-field'}
          style={stripStyle(kit, FIELD_FRAMES, layout.name)}
          data-shake={shake}
        >
          <input
            ref={nameRef}
            className="dungeon__input"
            style={at(layout.nameInput)}
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameMissing(false)
            }}
            aria-label="Room name"
            aria-invalid={nameMissing}
            aria-describedby={nameMissing ? `${id}-name` : undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={30}
          />
        </span>

        <fieldset className="kit-choices">
          <legend className="visually-hidden">Players</legend>
          {PLAYER_COUNTS.map((count, i) => (
            <label key={count} className="kit-button kit-choice" style={stripStyle(kit, BUTTON_FRAMES, layout.players[i])}>
              <input
                type="radio"
                className="visually-hidden"
                name="players"
                value={count}
                checked={maxPlayers === count}
                onChange={() => setMaxPlayers(count)}
              />
              <span className="visually-hidden">{count}</span>
              <Word id={`digit_${count}`} at={layout.digit} />
            </label>
          ))}
        </fieldset>

        <span className="dungeon__tick" style={{ ...at(layout.tick), ...sprite(KIT.src, KIT.size, [tick.x, tick.y]) }} />
        <label className="dungeon__remember" style={at(layout.listed)}>
          <input
            type="checkbox"
            className="visually-hidden"
            checked={listed}
            onChange={(e) => setListed(e.target.checked)}
            aria-describedby={`${id}-listed`}
          />
          <span className="visually-hidden">Show in room list</span>
        </label>
        <span id={`${id}-listed`} className="visually-hidden">
          Off: join by link only
        </span>

        <button type="submit" className="kit-button kit-button--red" style={stripStyle(kit, BUTTON_FRAMES, layout.create)}>
          <span className="visually-hidden">Create</span>
          <Word id="btn_text_create" at={layout.createWord} />
        </button>
        <button type="button" className="kit-button" style={stripStyle(kit, BUTTON_FRAMES, layout.cancel)} onClick={onCancel}>
          <span className="visually-hidden">Cancel</span>
          <Word id="btn_text_cancel" at={layout.cancelWord} />
        </button>

        {/* No picture for this message yet: screen readers only */}
        <p id={`${id}-name`} className="visually-hidden" role="alert">
          {nameMissing ? 'Enter a room name' : ''}
        </p>
      </form>
    </DungeonPanel>
  )
}
