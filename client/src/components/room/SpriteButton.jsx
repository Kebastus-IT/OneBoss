import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { BUTTON_FRAMES, LIST_KIT, stripStyle } from '../lobby/lobbyUi.js'

/*
  A kit button over box [x, y, w, h], frames stretched to it (LobbyKit.css picks hover, pressed
  and off). icon and word: [sheet, sprite id, x, y] from the button's corner. textY: no picture
  of the word yet, so the label itself shows in Tiny5 capitals, centred, its box at that y.
  red: the red frames.
*/
export default function SpriteButton({ kit, frames = BUTTON_FRAMES, box, red, label, icon, word, textY, buttonRef, ...props }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={red ? 'kit-button kit-button--red' : 'kit-button'}
      style={stripStyle(kit, frames, box, LIST_KIT.sprites)}
      {...props}
    >
      {textY === undefined ? (
        <span className="visually-hidden">{label}</span>
      ) : (
        <span className="kit-text room-caps room-button-text" style={at([0, textY, box[2], 9])}>
          {label}
        </span>
      )}
      {icon && <KitSprite sheet={icon[0]} id={icon[1]} at={icon.slice(2)} />}
      {word && <KitSprite sheet={word[0]} id={word[1]} at={word.slice(2)} />}
    </button>
  )
}
