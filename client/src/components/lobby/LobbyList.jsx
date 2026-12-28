import { useEffect, useId, useRef, useState } from 'react'
import { at } from '../auth/panels.js'
import { useImage } from '../../lib/sprite.js'
import { textWidth, useTiny5 } from '../../lib/textWidth.js'
import { LEADERBOARD_TEXT } from '../leaderboard/leaderboardUi.js'
import { PROFILE_KIT } from '../profile/profileUi.js'
import SpriteButton from '../room/SpriteButton.jsx'
import Banner from './Banner.jsx'
import KitSprite from './KitSprite.jsx'
import RoomCard from './RoomCard.jsx'
import {
  BUTTON_FRAMES,
  CODE_FIELD_FRAMES,
  CREATE_FRAMES,
  LIST,
  LIST_BG,
  LIST_KIT,
  LIST_TEXT,
  LOADING_FRAMES,
  MESSAGES,
  MESSAGE_TEXT,
  ROOM_KIT,
  ROOM_TEXT,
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

// LOADING with its dots coming one by one, where the cards go
function Loading() {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFrame((n) => (n + 1) % LOADING_FRAMES.length), 300)
    return () => clearInterval(timer)
  }, [])
  return <KitSprite sheet={MESSAGES} id={LOADING_FRAMES[frame]} at={LIST.loading} />
}

/*
  The room list screen, 400 × 225 art pixels (sizes come from --s on a parent).
  - rooms:   the cards of this page (api/lobbies.js), null until the first answer
  - page, pages, loading (a request is on its way: refresh and the arrows are off)
  - notice:  { message, kind, field, lobbyId, key } or null: a banner (msg_*, Banner.jsx).
             field 'code': the code field turns red too; lobbyId: BACK TO MY ROOM leads there.
             A new key shakes the field again.
  - onCreate(), onJoinCode(code), onJoinRoom(id), onBackToRoom(lobbyId), onRefresh(), onPage(n),
    onLeaderboard(), onProfile(), onLogOut(), onDismiss(): typing in the field clears the banner
  - username: on the profile button, which is as wide as it
  - createRef: the CREATE ROOM button, so the screen can put the focus back on it
  An empty code turns the field red, shakes it and says so in a banner, without asking the server.
*/
export default function LobbyList({
  rooms,
  username,
  page,
  pages,
  loading,
  notice,
  onCreate,
  onJoinCode,
  onJoinRoom,
  onBackToRoom,
  onRefresh,
  onPage,
  onLeaderboard,
  onProfile,
  onLogOut,
  onDismiss,
  createRef,
}) {
  const kit = useImage(LIST_KIT.src)
  const background = useImage(LIST_BG.src)
  const states = useImage(STATES.src)
  // Only waited for, so nothing appears after the rest
  const words = useImage(LIST_TEXT.src)
  const messages = useImage(MESSAGES.src)
  // Hero slots on the cards, and messages that come from the room (THE HOST REMOVED YOU...)
  const roomKit = useImage(ROOM_KIT.src)
  const roomText = useImage(ROOM_TEXT.src)
  // The trophy and LEADERBOARD on the top bar
  const profileKit = useImage(PROFILE_KIT.src)
  const boardText = useImage(LEADERBOARD_TEXT.src)
  // The profile button is as wide as the nickname in Tiny5
  const fontReady = useTiny5()
  const id = useId()
  const codeRef = useRef(null)
  const [code, setCode] = useState('')
  const [codeMissing, setCodeMissing] = useState(false)
  // Counts empty-code attempts: with notice.key, every new failure shakes the field again
  const [failures, setFailures] = useState(0)

  if (!kit || !background || !states || !words || !messages || !roomKit || !roomText || !profileKit || !boardText || !fontReady) return null

  function join(e) {
    e.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) {
      setCodeMissing(true)
      setFailures((n) => n + 1)
      codeRef.current?.focus()
      return
    }
    onJoinCode(trimmed)
  }

  const message = codeMissing ? 'msg_enter_room_code' : notice?.message
  const codeError = codeMissing || notice?.field === 'code'
  // Switching between two copies of the same animation restarts it (LobbyKit.css)
  const shake = codeError ? ((failures + (notice?.key ?? 0)) % 2 ? 'a' : 'b') : undefined
  const L = LIST
  const dots = pages <= L.maxDots ? pages : 0
  const nickWidth = username ? Math.min(textWidth(username), L.profile.nickMax) : 0
  const profileBox = [L.logout.box[0] - L.topGap - (L.profile.padding + nickWidth), L.topY, L.profile.padding + nickWidth, L.topHeight]
  const boardBox = [profileBox[0] - L.topGap - L.leaderboard.width, L.topY, L.leaderboard.width, L.topHeight]

  return (
    <div className="lobby-list" style={at([0, 0, LIST_BG.width, LIST_BG.height])}>
      <img className="lobby-list__bg" src={LIST_BG.src} alt="" />

      <span className="kit-box" style={stripStyle(kit, ['topbar'], L.topbar, LIST_KIT.sprites)} />
      <KitSprite sheet={LIST_KIT} id="logo" at={L.logo} />
      <SpriteButton
        kit={kit}
        box={boardBox}
        label="Leaderboard"
        onClick={onLeaderboard}
        icon={[PROFILE_KIT, 'icon_wins', ...L.leaderboard.icon]}
        word={[LEADERBOARD_TEXT, 'txt_leaderboard', ...L.leaderboard.word]}
      />
      <button
        type="button"
        className="kit-button"
        style={stripStyle(kit, BUTTON_FRAMES, profileBox, LIST_KIT.sprites)}
        onClick={onProfile}
        title={username ?? undefined}
      >
        <span className="visually-hidden">Profile{username ? ': ' : ''}</span>
        <KitSprite sheet={LIST_KIT} id="icon_user" at={L.profile.icon} />
        {username && (
          <span className="kit-text lobby-list__nick" style={at([...L.profile.nick, nickWidth, 10])}>
            {username}
          </span>
        )}
      </button>
      <ListButton kit={kit} spec={L.logout} label="Log out" onClick={onLogOut} />

      <ListButton kit={kit} frames={CREATE_FRAMES} spec={L.create} label="Create room" buttonRef={createRef} onClick={onCreate} />

      <form className="lobby-list__code" noValidate onSubmit={join}>
        <span
          className={codeError ? 'kit-field is-error' : 'kit-field'}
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
              onDismiss()
            }}
            aria-label="Room code"
            aria-invalid={codeError}
            aria-describedby={codeError ? `${id}-message` : undefined}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={16}
          />
        </span>
        <ListButton kit={kit} spec={L.join} label="Join" type="submit" />
      </form>

      <ListButton kit={kit} spec={L.refresh} label="Refresh" disabled={loading} onClick={onRefresh} />
      <ListButton kit={kit} spec={L.prev} label="Previous page" disabled={loading || page <= 1} onClick={() => onPage(page - 1)} />
      <span className="kit-text" style={at([...L.pageText, 24, 9])} aria-hidden="true">
        {page}/{pages}
      </span>
      <span className="visually-hidden">
        Page {page} of {pages}
      </span>
      {Array.from({ length: dots }, (_, i) => (
        <KitSprite
          key={i}
          sheet={LIST_KIT}
          id={i + 1 === page ? 'page_dot_on' : 'page_dot_off'}
          at={[L.pageDot[0] + i * L.dotStep, L.pageDot[1]]}
        />
      ))}
      <ListButton kit={kit} spec={L.next} label="Next page" disabled={loading || page >= pages} onClick={() => onPage(page + 1)} />

      {rooms === null && (
        <>
          <Loading />
          <p className="visually-hidden" role="status">
            Loading rooms
          </p>
        </>
      )}
      {rooms?.length === 0 && (
        <>
          <KitSprite sheet={MESSAGES} id={L.empty.title[0]} at={L.empty.title.slice(1)} />
          <KitSprite sheet={MESSAGES} id={L.empty.hint[0]} at={L.empty.hint.slice(1)} />
          <p className="visually-hidden">No rooms yet. Create one or join by code.</p>
        </>
      )}
      {rooms?.length > 0 && (
        <ul className="lobby-list__rooms" aria-label="Rooms">
          {rooms.map((room, i) => (
            <RoomCard key={room.id} kit={kit} room={room} at={L.cards[i]} onJoin={onJoinRoom} />
          ))}
        </ul>
      )}

      {message && (
        <Banner
          kit={kit}
          states={states}
          message={message}
          kind={codeMissing ? 'error' : (notice?.kind ?? 'error')}
          centre={[L.banner.centreX, L.banner.y]}
          action={
            !codeMissing && notice?.lobbyId
              ? { label: 'Back to my room', sheet: MESSAGES, word: 'txt_back_to_my_room', onClick: () => onBackToRoom(notice.lobbyId) }
              : undefined
          }
        />
      )}
      {/* The banner is a picture: this is what screen readers hear */}
      <p id={`${id}-message`} className="visually-hidden" role="alert">
        {message ? MESSAGE_TEXT[message] : ''}
      </p>
    </div>
  )
}
