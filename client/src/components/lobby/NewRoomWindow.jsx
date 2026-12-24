import { useEffect, useId, useRef, useState } from 'react'
import DungeonPanel from '../auth/DungeonPanel.jsx'
import { at, sprite } from '../auth/panels.js'
import { useImage, usePixelScale } from '../../lib/sprite.js'
import KitSprite from './KitSprite.jsx'
import { BUTTON_FRAMES, FIELD_FRAMES, KIT, MESSAGES, NEW_ROOM, TEXT, WINDOW, getLobbyScale, stripStyle } from './lobbyUi.js'
import './LobbyKit.css'

const PLAYER_COUNTS = [1, 2, 3, 4]

/*
  The New Room window: name, how many players (1-4), whether others see it in the room list.
  - onCreate({ name, maxPlayers, listed }): CREATE with a name filled in
  - onCancel(): CANCEL, or Escape anywhere on the page
  An empty name turns the field red and shakes it, like the login window does.
*/
export default function NewRoomWindow({ onCreate, onCancel }) {
  const scale = usePixelScale(getLobbyScale)
  const kit = useImage(KIT.src)
  // Only waited for, so no word appears after the rest
  const words = useImage(TEXT.src)
  const messages = useImage(MESSAGES.src)
  const id = useId()
  const nameRef = useRef(null)
  const [name, setName] = useState('')
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [listed, setListed] = useState(true)
  const [nameMissing, setNameMissing] = useState(false)
  // Counts failed attempts: every new one shakes the field again
  const [failures, setFailures] = useState(0)
  const ready = Boolean(kit && words && messages)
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

  // Switching between two copies of the same animation restarts it (LobbyKit.css)
  const shake = nameMissing ? (failures % 2 ? 'a' : 'b') : undefined
  const tick = KIT.sprites[listed ? 'checkbox_on' : 'checkbox_off'].rect
  const layout = NEW_ROOM

  return (
    <DungeonPanel sheet={WINDOW} scale={scale}>
      <form className="dungeon__form" noValidate onSubmit={submit}>
        {Object.entries(layout.words).map(([word, place]) =>
          // An empty name: ENTER A ROOM NAME in red where the ROOM NAME caption was
          word === 'label_room_name' && nameMissing ? (
            <KitSprite key="name-error" sheet={MESSAGES} id="nr_err_enter_room_name" at={layout.nameError} />
          ) : (
            <KitSprite key={word} id={word} at={place} />
          ),
        )}

        <span
          className={nameMissing ? 'kit-field is-error' : 'kit-field'}
          style={stripStyle(kit, FIELD_FRAMES, layout.name)}
          data-shake={shake}
        >
          <input
            ref={nameRef}
            className="dungeon__input kit-input"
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
              <KitSprite id={`digit_${count}`} at={layout.digit} />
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
          <KitSprite id="btn_text_create" at={layout.createWord} />
        </button>
        <button type="button" className="kit-button" style={stripStyle(kit, BUTTON_FRAMES, layout.cancel)} onClick={onCancel}>
          <span className="visually-hidden">Cancel</span>
          <KitSprite id="btn_text_cancel" at={layout.cancelWord} />
        </button>

        {/* The message above is a picture: this is what screen readers hear */}
        <p id={`${id}-name`} className="visually-hidden" role="alert">
          {nameMissing ? 'Enter a room name' : ''}
        </p>
      </form>
    </DungeonPanel>
  )
}
