import { at, sprite } from '../auth/panels.js'
import { TEXT } from './lobbyUi.js'

/*
  One sprite as it is drawn (no stretching): a word or an icon, top-left corner at (x, y).
  sheet: where it comes from (TEXT, LIST_KIT, LIST_TEXT from lobbyUi.js), TEXT unless said otherwise.
*/
export default function KitSprite({ sheet = TEXT, id, at: [x, y] }) {
  const r = sheet.sprites[id].rect
  return (
    <span className="kit-word" aria-hidden="true" style={{ ...at([x, y, r.w, r.h]), ...sprite(sheet.src, sheet.size, [r.x, r.y]) }} />
  )
}
