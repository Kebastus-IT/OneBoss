import { useId, useRef, useState } from 'react'
import { at } from '../auth/panels.js'
import { useImage } from '../../lib/sprite.js'
import KitSprite from './KitSprite.jsx'
import {
  BANNER,
  BUTTON_FRAMES,
  CODE_FIELD_FRAMES,
  CREATE_FRAMES,
  LIST,
  LIST_BG,
  LIST_KIT,
  LIST_TEXT,
  MESSAGES,
  MESSAGE_TEXT,
  STATES,
  stripStyle,
} from './lobbyUi.js'
import '../auth/DungeonPanel.css'
import './LobbyKit.css'
import './LobbyList.css'

/*
  A button of the room list: kit frames stretched to its box, an icon and a word on top.
  A button that is off shows the greyed-out version of its icon (icon_*_off), if there is one.
*/
function ListButton({ kit, frames = BUTTON_FRAMES, spec, label, buttonRef, disabled, ...props }) {
  const { box, icon, word } = spec
  const off = disabled && icon && STATES.sprites[`${icon[0]}_off`]
  return (
    <button
      ref={buttonRef}
      type="button"
      className="kit-button"
      style={stripStyle(kit, frames, box, LIST_KIT.sprites)}
      disabled={disabled}
      {...props}
    >
      <span className="visually-hidden">{label}</span>
      {icon && <KitSprite sheet={off ? STATES : LIST_KIT} id={off ? `${icon[0]}_off` : icon[0]} at={icon.slice(1)} />}
      {word && <KitSprite sheet={LIST_TEXT} id={word[0]} at={word.slice(1)} />}
    </button>
  )
}

// An error banner under the code field: the warning icon and one message (msg_* from MESSAGES)
function ErrorBanner({ states, message }) {
  const textWidth = MESSAGES.sprites[message].rect.w
  const width = BANNER.text[0] + textWidth + BANNER.right
  const box = [LIST.banner.centreX - Math.round(width / 2), LIST.banner.y, width, BANNER.height]
  return (
    <span className="kit-box" style={stripStyle(states, ['banner_error'], box, STATES.sprites)}>
      <KitSprite sheet={STATES} id="icon_warn" at={BANNER.icon} />
      <KitSprite sheet={MESSAGES} id={message} at={BANNER.text} />
    </span>
  )
}

/*
  The room list screen, 400 × 225 art pixels (sizes come from --s on a parent).
  The server has no rooms yet, so the list is always empty and there is one page.
  - onCreate():   CREATE ROOM
  - onJoin(code): JOIN with a code typed in
  - onProfile()
  - onLogOut():   resolves once logged out; if it fails with an ApiError, the screen says why
  - createRef:    the CREATE ROOM button, so the screen can put the focus back on it
  An empty code turns the field red, shakes it and says so in a banner.
*/
export default function LobbyList({ onCreate, onJoin, onProfile, onLogOut, createRef }) {
  const kit = useImage(LIST_KIT.src)
  const background = useImage(LIST_BG.src)
  const states = useImage(STATES.src)
  // Only waited for, so nothing appears after the rest
  const words = useImage(LIST_TEXT.src)
  const messages = useImage(MESSAGES.src)
  const id = useId()
  const codeRef = useRef(null)
  const [code, setCode] = useState('')
  const [codeMissing, setCodeMissing] = useState(false)
  // Counts failed attempts: every new one shakes the field again
  const [failures, setFailures] = useState(0)
  // The message in the banner (an id from MESSAGES), or null
  const [message, setMessage] = useState(null)

  if (!kit || !background || !states || !words || !messages) return null

  function join(e) {
    e.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) {
      setCodeMissing(true)
      setFailures((n) => n + 1)
      setMessage('msg_enter_room_code')
      codeRef.current?.focus()
      return
    }
    setMessage(null)
    onJoin(trimmed)
  }

  async function logOut() {
    setMessage(null)
    try {
      await onLogOut()
    } catch (err) {
      // status 0: no answer at all (api/auth.js)
      setMessage(err?.status === 0 ? 'msg_cant_reach_server' : 'msg_server_error')
    }
  }

  // Switching between two copies of the same animation restarts it (LobbyKit.css)
  const shake = codeMissing ? (failures % 2 ? 'a' : 'b') : undefined
  const L = LIST

  return (
    <div className="lobby-list" style={at([0, 0, LIST_BG.width, LIST_BG.height])}>
      <img className="lobby-list__bg" src={LIST_BG.src} alt="" />

      <span className="kit-box" style={stripStyle(kit, ['topbar'], L.topbar, LIST_KIT.sprites)} />
      <KitSprite sheet={LIST_KIT} id="logo" at={L.logo} />
      <ListButton kit={kit} spec={L.profile} label="Profile" onClick={onProfile} />
      <ListButton kit={kit} spec={L.logout} label="Log out" onClick={logOut} />

      <ListButton kit={kit} frames={CREATE_FRAMES} spec={L.create} label="Create room" buttonRef={createRef} onClick={onCreate} />

      <form className="lobby-list__code" noValidate onSubmit={join}>
        <span
          className={codeMissing ? 'kit-field is-error' : 'kit-field'}
          style={stripStyle(kit, CODE_FIELD_FRAMES, L.code, LIST_KIT.sprites)}
          data-shake={shake}
        >
          <KitSprite sheet={LIST_KIT} id="icon_hash" at={L.codeHash} />
          {!code && <KitSprite sheet={LIST_TEXT} id="txt_room_code_ph" at={L.codePlaceholder} />}
          <input
            ref={codeRef}
            className="dungeon__input kit-input"
            style={at(L.codeInput)}
            name="code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              setCodeMissing(false)
              setMessage(null)
            }}
            aria-label="Room code"
            aria-invalid={codeMissing}
            aria-describedby={codeMissing ? `${id}-message` : undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={32}
          />
        </span>
        <ListButton kit={kit} spec={L.join} label="Join" type="submit" />
      </form>

      {/* Nothing to reload and no other page until the server has rooms */}
      <ListButton kit={kit} spec={L.refresh} label="Refresh" />
      <ListButton kit={kit} spec={L.prev} label="Previous page" disabled />
      <span className="kit-text" style={at([...L.pageText, 20, 9])} aria-hidden="true">
        1/1
      </span>
      <span className="visually-hidden">Page 1 of 1</span>
      <KitSprite sheet={LIST_KIT} id="page_dot_on" at={L.pageDot} />
      <ListButton kit={kit} spec={L.next} label="Next page" disabled />

      <KitSprite sheet={MESSAGES} id={L.empty.title[0]} at={L.empty.title.slice(1)} />
      <KitSprite sheet={MESSAGES} id={L.empty.hint[0]} at={L.empty.hint.slice(1)} />
      <p className="visually-hidden">No rooms yet. Create one or join by code.</p>

      {message && <ErrorBanner states={states} message={message} />}
      {/* The banner is a picture: this is what screen readers hear */}
      <p id={`${id}-message`} className="visually-hidden" role="alert">
        {message ? MESSAGE_TEXT[message] : ''}
      </p>
    </div>
  )
}
