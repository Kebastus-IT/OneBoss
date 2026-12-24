import { useImage } from '../../lib/sprite.js'
import { LIST_BG, LIST_KIT, LIST_TEXT, MESSAGES, ROOM_KIT, ROOM_TEXT, STATES } from '../lobby/lobbyUi.js'

/*
  Every sheet the room screen draws from, loaded once for all its parts, so nothing appears
  after the rest when the screen switches between the room and a message. null until all are in.
  The images themselves are only needed for stretched frames (stripStyle); the rest is CSS.
*/
export function useRoomImages() {
  const background = useImage(LIST_BG.src)
  const kit = useImage(LIST_KIT.src)
  const words = useImage(LIST_TEXT.src)
  const messages = useImage(MESSAGES.src)
  const states = useImage(STATES.src)
  const roomKit = useImage(ROOM_KIT.src)
  const roomText = useImage(ROOM_TEXT.src)
  const all = [background, kit, words, messages, states, roomKit, roomText]
  return all.every(Boolean) ? { kit, states, roomKit } : null
}
