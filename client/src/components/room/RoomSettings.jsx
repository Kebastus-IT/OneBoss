import { useEffect, useId, useRef, useState } from 'react'
import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { BUTTON_FRAMES, CODE_FIELD_FRAMES, LIST_KIT, MESSAGES, ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import SpriteButton from './SpriteButton.jsx'
import { SETTINGS, centred } from './roomUi.js'

const S = SETTINGS
const SEATS = [1, 2, 3, 4]

/*
  ROOM SETTINGS, the host's panel over the room: name, seats, shown in the room list.
  Seats below the number of players are off. onSave({ name, maxPlayers, listed }) sends them;
  error: 'seats' when the server said no (someone joined meanwhile). Escape or CANCEL: onClose().
*/
export default function RoomSettings({ kit, roomKit, lobby, error, onSave, onClose }) {
  const id = useId()
  const nameRef = useRef(null)
  const [name, setName] = useState(lobby.name)
  const [maxPlayers, setMaxPlayers] = useState(lobby.maxPlayers)
  const [listed, setListed] = useState(lobby.listed)
  const [nameMissing, setNameMissing] = useState(false)
  const [failures, setFailures] = useState(0)
  const players = lobby.players.length
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  })

  // Escape closes the panel wherever the focus is; the cursor starts in the name
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    nameRef.current?.focus({ preventScroll: true })
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function submit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      setFailures((n) => n + 1)
      nameRef.current?.focus()
      return
    }
    onSave({ name: trimmed, maxPlayers: Math.max(maxPlayers, players), listed })
  }

  const shake = nameMissing ? (failures % 2 ? 'a' : 'b') : undefined
  const tick = listed ? 'checkbox_on' : 'checkbox_off'
  const message = nameMissing ? 'Enter a room name' : error === 'seats' ? 'More players than seats' : ''

  return (
    <div className="room-dialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
      <div className="room-dialog__scene" style={at([0, 0, 400, 225])}>
      <span className="kit-box" style={stripStyle(roomKit, ['section'], S.panel, ROOM_KIT.sprites)} />
      {/* The parts are placed against the scene, like the rest of the room */}
      <form className="room-dialog__form" noValidate onSubmit={submit}>
        <h2 id={`${id}-title`} className="visually-hidden">
          Room settings
        </h2>
        <KitSprite sheet={ROOM_TEXT} id="txt_room_settings" at={S.title} />

        {nameMissing ? (
          <KitSprite sheet={MESSAGES} id="nr_err_enter_room_name" at={S.nameLabel} />
        ) : (
          <KitSprite sheet={ROOM_TEXT} id="txt_room_name" at={S.nameLabel} />
        )}
        <span
          className={nameMissing ? 'kit-field is-error' : 'kit-field'}
          style={stripStyle(kit, CODE_FIELD_FRAMES, S.name, LIST_KIT.sprites)}
          data-shake={shake}
        >
          <input
            ref={nameRef}
            className="dungeon__input kit-input"
            style={at(S.nameInput)}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameMissing(false)
            }}
            aria-label="Room name"
            aria-invalid={nameMissing}
            aria-describedby={`${id}-message`}
            autoComplete="off"
            spellCheck={false}
            maxLength={30}
          />
        </span>

        <KitSprite sheet={ROOM_TEXT} id="txt_players" at={S.playersLabel} />
        <fieldset className="kit-choices">
          <legend className="visually-hidden">Seats</legend>
          {SEATS.map((count, i) => {
            const off = count < players
            const digit = off ? `txt_d${count}_dim` : count === maxPlayers ? `txt_d${count}_sel` : `txt_d${count}`
            const box = [S.seats[i], S.seatY, ...S.seatSize]
            return (
              <label key={count} className="kit-button kit-choice" style={stripStyle(kit, BUTTON_FRAMES, box, LIST_KIT.sprites)}>
                <input
                  type="radio"
                  className="visually-hidden"
                  name="seats"
                  value={count}
                  checked={count === maxPlayers}
                  disabled={off}
                  onChange={() => setMaxPlayers(count)}
                />
                <span className="visually-hidden">
                  {count}
                  {off ? ', fewer than the players in the room' : ''}
                </span>
                <KitSprite sheet={ROOM_TEXT} id={digit} at={[centred(ROOM_TEXT, digit, S.seatSize[0]), S.digitY]} />
              </label>
            )
          })}
        </fieldset>

        <KitSprite sheet={ROOM_KIT} id={tick} at={S.tick} />
        <label className="dungeon__remember" style={at(S.listed)}>
          <input
            type="checkbox"
            className="visually-hidden"
            checked={listed}
            onChange={(e) => setListed(e.target.checked)}
            aria-describedby={`${id}-listed`}
          />
          <span className="visually-hidden">Show in room list</span>
        </label>
        <KitSprite sheet={ROOM_TEXT} id="txt_show_in_list" at={S.listedWord} />
        <KitSprite sheet={ROOM_TEXT} id="txt_link_only_hint" at={S.hint} />
        <span id={`${id}-listed`} className="visually-hidden">
          Off: join by link only
        </span>

        {error === 'seats' && !nameMissing && <KitSprite sheet={ROOM_TEXT} id="msg_seats_too_few" at={S.error} />}

        <SpriteButton
          kit={kit}
          box={S.save}
          red
          type="submit"
          label="Save"
          word={[ROOM_TEXT, 'txt_save', centred(ROOM_TEXT, 'txt_save', S.save[2]), S.buttonWordY]}
        />
        <SpriteButton
          kit={kit}
          box={S.cancel}
          label="Cancel"
          word={[ROOM_TEXT, 'txt_cancel', centred(ROOM_TEXT, 'txt_cancel', S.cancel[2]), S.buttonWordY]}
          onClick={onClose}
        />

        <p id={`${id}-message`} className="visually-hidden" role="alert">
          {message}
        </p>
      </form>
      </div>
    </div>
  )
}
