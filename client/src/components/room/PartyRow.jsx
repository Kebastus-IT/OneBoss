import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import SpriteButton from './SpriteButton.jsx'
import { ROOM } from './roomUi.js'

const R = ROOM

/*
  One seat of the party, a row 170 × 34 at y:
  - seat 'player': player = { id, username, hero, ready, online }
  - seat 'empty' (a free place) or 'closed' (past the room's limit)
  Your own row is framed in gold. The host has a crown; for the host, every other row has a
  KICK button, and confirming happens in the row itself (confirming: KICK THIS PLAYER?).
*/
export default function PartyRow({ kit, roomKit, y, seat, player, isHost, isYou, isHostRow, confirming, onKick, onConfirm, onCancel }) {
  const box = [R.rows.x, y, R.rows.width, R.rows.height]
  const frame = seat !== 'player' ? 'party_row_empty' : isYou ? 'party_row_you' : 'party_row'
  const frameStyle = stripStyle(roomKit, [frame], box, ROOM_KIT.sprites)

  if (seat !== 'player') {
    return (
      <li className="kit-box room-row" style={frameStyle}>
        <KitSprite sheet={ROOM_KIT} id={seat === 'empty' ? 'portrait_empty_s' : 'portrait_closed_s'} at={R.portrait} />
        <KitSprite sheet={ROOM_TEXT} id={seat === 'empty' ? 'txt_empty_seat' : 'txt_closed'} at={R.seatWord} />
        <span className="visually-hidden">{seat === 'empty' ? 'Empty seat' : 'Closed'}</span>
      </li>
    )
  }

  const { username, hero, ready, online } = player
  const portrait = hero ? `portrait_${hero}_s` : 'portrait_empty_s'
  const state = !online ? 'away' : ready ? 'ready' : hero ? 'notReady' : 'noHero'
  const said = { away: 'away', ready: 'ready', notReady: 'not ready', noHero: 'no hero yet' }[state]
  const nameBox = isHostRow ? [R.nameAfterCrown, R.rowName[1], R.rowName[2] - (R.nameAfterCrown - R.rowName[0]), R.rowName[3]] : R.rowName

  return (
    <li className={online ? 'kit-box room-row' : 'kit-box room-row is-away'} style={frameStyle}>
      <span className="room-row__portrait">
        <KitSprite sheet={ROOM_KIT} id={portrait} at={R.portrait} />
      </span>

      {confirming ? (
        <>
          <KitSprite sheet={ROOM_TEXT} id="msg_kick_confirm" at={R.confirm.message} />
          <p className="visually-hidden" role="alert">
            Kick {username}?
          </p>
          <SpriteButton
            kit={kit}
            box={R.confirm.kick}
            red
            label={`Kick ${username}`}
            word={[ROOM_TEXT, 'txt_kick', ...R.confirm.word]}
            onClick={onConfirm}
          />
          <SpriteButton kit={kit} box={R.confirm.cancel} label="Cancel" word={[ROOM_TEXT, 'txt_cancel', ...R.confirm.word]} onClick={onCancel} />
        </>
      ) : (
        <>
          {isHostRow && <KitSprite sheet={LIST_KIT} id="icon_crown" at={R.crown} />}
          <p className="kit-text room-row__name" style={at(nameBox)}>
            {username}
            <span className="visually-hidden">
              {isHostRow ? ', host' : ''}
              {isYou ? ', you' : ''}
              {hero ? `, ${hero}` : ''}, {said}
            </span>
          </p>
          {state === 'ready' && (
            <>
              <KitSprite sheet={ROOM_KIT} id="icon_check_small" at={R.check} />
              <KitSprite sheet={ROOM_TEXT} id="txt_ready_badge" at={R.readyWord} />
            </>
          )}
          {state === 'notReady' && <KitSprite sheet={ROOM_TEXT} id="txt_not_ready_badge" at={R.badge} />}
          {state === 'noHero' && <KitSprite sheet={ROOM_TEXT} id="txt_no_hero" at={R.badge} />}
          {/* No picture for AWAY yet: the same letters in Tiny5 */}
          {state === 'away' && (
            <span className="kit-text room-dim" style={at([R.badge[0], R.badge[1] - 2, 40, 9])} aria-hidden="true">
              AWAY
            </span>
          )}
          {isYou && <KitSprite sheet={ROOM_TEXT} id="txt_you" at={R.you} />}
          {isHost && !isYou && (
            <button
              type="button"
              className="kit-box room-kick"
              style={stripStyle(roomKit, ['btn_kick_normal', 'btn_kick_hover'], R.kick, ROOM_KIT.sprites)}
              onClick={onKick}
            >
              <span className="visually-hidden">Kick {username}</span>
              <KitSprite sheet={ROOM_KIT} id="icon_x" at={R.kickIcon} />
            </button>
          )}
        </>
      )}
    </li>
  )
}
