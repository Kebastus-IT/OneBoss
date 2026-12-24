import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_BG, LIST_KIT, stripStyle } from '../lobby/lobbyUi.js'
import { ROOM } from './roomUi.js'

// The 400 × 225 scene of the room: the list's background and top bar with the logo, then children
export default function RoomScene({ images, children }) {
  return (
    <div className="lobby-list room" style={at([0, 0, LIST_BG.width, LIST_BG.height])}>
      <img className="lobby-list__bg" src={LIST_BG.src} alt="" />
      <span className="kit-box" style={stripStyle(images.kit, ['topbar'], ROOM.topbar, LIST_KIT.sprites)} />
      <KitSprite sheet={LIST_KIT} id="logo" at={ROOM.logo} />
      {children}
    </div>
  )
}
