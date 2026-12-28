import { useImage } from '../../lib/sprite.js'
import { LIST_BG, LIST_KIT, LIST_TEXT, MESSAGES, ROOM_KIT, STATES } from '../lobby/lobbyUi.js'
import { PROFILE_KIT, PROFILE_TEXT } from '../profile/profileUi.js'
import { LEADERBOARD_KIT, LEADERBOARD_TEXT } from './leaderboardUi.js'

/*
  Every sheet the leaderboard draws from, loaded once, so nothing appears after the rest.
  null until all are in. The images themselves are only needed for stretched frames (stripStyle).
*/
export function useLeaderboardImages() {
  const background = useImage(LIST_BG.src)
  const kit = useImage(LIST_KIT.src)
  const words = useImage(LIST_TEXT.src)
  const messages = useImage(MESSAGES.src)
  const states = useImage(STATES.src)
  const roomKit = useImage(ROOM_KIT.src)
  const profileKit = useImage(PROFILE_KIT.src)
  const profileText = useImage(PROFILE_TEXT.src)
  const boardKit = useImage(LEADERBOARD_KIT.src)
  const boardText = useImage(LEADERBOARD_TEXT.src)
  const all = [background, kit, words, messages, states, roomKit, profileKit, profileText, boardKit, boardText]
  return all.every(Boolean) ? { kit, states, roomKit, profileKit, boardKit } : null
}
