import { useEffect, useId, useRef, useState } from 'react'
import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { CODE_FIELD_FRAMES, LIST_KIT, MESSAGES, MESSAGE_TEXT, ROOM_KIT, STATES, stripStyle } from '../lobby/lobbyUi.js'
import SpriteButton from '../room/SpriteButton.jsx'
import { centred } from '../room/roomUi.js'
import { PROFILE, PROFILE_KIT, PROFILE_TEXT } from './profileUi.js'

const M = PROFILE.modal

/*
  DELETE ACCOUNT, over the profile: THIS CANNOT BE UNDONE, the password, CANCEL and DELETE
  (off while the field is empty). onDelete(password) resolves with null once the account is gone,
  or with what went wrong: 'password' (WRONG PASSWORD) or a message picture (msg_*).
  Escape or CANCEL: onClose().
*/
export default function DeleteAccount({ images, onDelete, onClose }) {
  const id = useId()
  const fieldRef = useRef(null)
  const closeRef = useRef(onClose)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    closeRef.current = onClose
  })

  // Escape closes the window wherever the focus is; the cursor starts in the field
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    fieldRef.current?.focus({ preventScroll: true })
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (!password || busy) return
    setBusy(true)
    const failed = await onDelete(password)
    // Gone: the screen leaves for the login, nothing more to do here
    if (!failed) return
    setBusy(false)
    setError(failed)
    fieldRef.current?.focus()
  }

  const titleW = PROFILE_TEXT.sprites.txt_delete_account_title.rect.w
  const iconW = STATES.sprites.icon_warn.rect.w
  const [px, , pw] = M.panel
  const left = px + Math.floor((pw - (iconW + M.gap + titleW)) / 2)
  const warningX = 200 - Math.floor(PROFILE_TEXT.sprites.txt_cannot_undo.rect.w / 2)
  const shown = Math.min(password.length, M.dots.max)
  const [fx, fy] = M.field
  const message = error === 'password' ? 'Wrong password' : error ? MESSAGE_TEXT[error] : ''
  const off = !password || busy

  return (
    <div className="profile-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-warning`}>
      <div className="profile-modal__scene" style={at([0, 0, 400, 225])}>
        <span className="kit-box" style={stripStyle(images.roomKit, ['section'], M.panel, ROOM_KIT.sprites)} />
        <form className="profile-modal__form" noValidate onSubmit={submit}>
          <KitSprite sheet={STATES} id="icon_warn" at={[left, M.iconY]} />
          <KitSprite sheet={PROFILE_TEXT} id="txt_delete_account_title" at={[left + iconW + M.gap, M.titleY]} />
          <h2 id={`${id}-title`} className="visually-hidden">
            Delete account
          </h2>
          <span className="kit-box" style={stripStyle(images.kit, ['card_separator'], M.separator, LIST_KIT.sprites)} />
          <KitSprite sheet={PROFILE_TEXT} id="txt_cannot_undo" at={[warningX, M.warningY]} />
          <p id={`${id}-warning`} className="visually-hidden">
            This cannot be undone. Your matches stay in the other players&apos; history without your name.
          </p>

          <KitSprite sheet={PROFILE_TEXT} id="txt_enter_password" at={M.label} />
          <span
            className={error === 'password' ? 'kit-field is-error' : 'kit-field'}
            style={stripStyle(images.kit, CODE_FIELD_FRAMES, M.field, LIST_KIT.sprites)}
          >
            <input
              ref={fieldRef}
              type="password"
              className="profile-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              aria-label="Enter your password"
              aria-invalid={error === 'password'}
              aria-describedby={`${id}-message`}
              autoComplete="current-password"
              maxLength={100}
            />
            {Array.from({ length: shown }, (_, i) => (
              <KitSprite key={i} sheet={PROFILE_KIT} id="pw_dot" at={[M.dots.x - fx + i * M.dots.step, M.dots.y - fy]} />
            ))}
            <span className="profile-caret" style={at([M.dots.x - fx + shown * M.dots.step, M.caret.y - fy, 1, M.caret.height])} />
          </span>
          {error === 'password' && <KitSprite sheet={PROFILE_TEXT} id="txt_wrong_password" at={M.error} />}
          {error && error !== 'password' && <KitSprite sheet={MESSAGES} id={error} at={M.error} />}

          <SpriteButton
            kit={images.kit}
            box={M.cancel.box}
            label="Cancel"
            onClick={onClose}
            word={[PROFILE_TEXT, 'txt_cancel', centred(PROFILE_TEXT, 'txt_cancel', M.cancel.box[2]), M.cancel.wordY]}
          />
          <SpriteButton
            kit={images.kit}
            red
            box={M.delete.box}
            type="submit"
            label="Delete"
            disabled={off}
            word={[
              PROFILE_TEXT,
              off ? 'txt_delete_dim' : 'txt_delete',
              centred(PROFILE_TEXT, 'txt_delete', M.delete.box[2]),
              M.delete.wordY,
            ]}
          />

          <p id={`${id}-message`} className="visually-hidden" role="alert">
            {message}
          </p>
        </form>
      </div>
    </div>
  )
}
