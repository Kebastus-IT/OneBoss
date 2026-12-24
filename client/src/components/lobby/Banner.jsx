import KitSprite from './KitSprite.jsx'
import { BANNER, BANNER_BUTTON, BANNER_KINDS, BUTTON_FRAMES, LIST_KIT, STATES, messageSheet, stripStyle } from './lobbyUi.js'

/*
  A message in a banner: its icon and one message picture (msg_*, from the list's or the room's
  sheet), centred on centre = [x, y], the banner's top. kind: 'error' (red) or 'info' (grey).
  action = { label, sheet, word, onClick }: a grey button right after it, its word a picture
  (BACK TO MY ROOM). kit and states: the loaded list kit and states images.
*/
export default function Banner({ kit, states, message, kind = 'error', centre: [centreX, y], action }) {
  const sheet = messageSheet(message)
  const { frame, icon } = BANNER_KINDS[kind]
  const width = BANNER.text[0] + sheet.sprites[message].rect.w + BANNER.right
  const actionWidth = action ? action.sheet.sprites[action.word].rect.w + BANNER_BUTTON.padding * 2 : 0
  const whole = action ? width + BANNER_BUTTON.gap + actionWidth : width
  const left = centreX - Math.round(whole / 2)
  return (
    <>
      <span className="kit-box" style={stripStyle(states, [frame], [left, y, width, BANNER.height], STATES.sprites)}>
        <KitSprite sheet={STATES} id={icon} at={BANNER.icon} />
        <KitSprite sheet={sheet} id={message} at={BANNER.text} />
      </span>
      {action && (
        <button
          type="button"
          className="kit-button"
          style={stripStyle(kit, BUTTON_FRAMES, [left + width + BANNER_BUTTON.gap, y, actionWidth, BANNER.height], LIST_KIT.sprites)}
          onClick={action.onClick}
        >
          <span className="visually-hidden">{action.label}</span>
          <KitSprite sheet={action.sheet} id={action.word} at={[BANNER_BUTTON.padding, BANNER_BUTTON.word]} />
        </button>
      )}
    </>
  )
}
