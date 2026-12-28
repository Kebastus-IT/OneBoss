import { useImage } from '../../lib/sprite.js'
import { LIST_BG, LIST_KIT, LIST_TEXT, MESSAGES, ROOM_KIT, ROOM_TEXT, STATES } from '../lobby/lobbyUi.js'
import { PROFILE_KIT, PROFILE_TEXT } from './profileUi.js'

/*
  Every sheet the profile draws from, loaded once, so nothing appears after the rest.
  null until all are in. The images themselves are only needed for stretched frames (stripStyle).
*/
export function useProfileImages() {
  const background = useImage(LIST_BG.src)
  const kit = useImage(LIST_KIT.src)
  const words = useImage(LIST_TEXT.src)
  const messages = useImage(MESSAGES.src)
  const states = useImage(STATES.src)
  const roomKit = useImage(ROOM_KIT.src)
  const roomText = useImage(ROOM_TEXT.src)
  const profileKit = useImage(PROFILE_KIT.src)
  const profileText = useImage(PROFILE_TEXT.src)
  const all = [background, kit, words, messages, states, roomKit, roomText, profileKit, profileText]
  return all.every(Boolean) ? { kit, roomKit, profileKit } : null
}
