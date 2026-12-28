import kitSheet from '../../assets/Profile/oneboss_profile_kit.png'
import kitSpec from '../../assets/Profile/oneboss_profile_kit.9slice.json'
import textSheet from '../../assets/Profile/oneboss_profile_text.png'
import textSpec from '../../assets/Profile/oneboss_profile_text.9slice.json'
import { sheetFrom } from '../lobby/lobbyUi.js'

/*
  The profile screen (pages/ProfileScreen.jsx), in art pixels of the same 400 × 225 scene as the
  room list. Places from the artist's oneboss_profile_layout.json. Its own kit (tabs, tiles, the
  win-rate bar, badges, icons, medals, the empty portrait) and words; the rest comes from the
  list's and the room's sheets (lobbyUi.js).
  Boxes are [x, y, width, height]. Tiny5 text: the layout gives the top of the capitals, which is
  2 pixels below the top of a line box (4 for the 16-pixel numbers), so boxes start that much higher.
  The arena does not count damage or healing per player, so the layout's DAMAGE and HEALING
  (totals and history columns) are left out.
*/

// The win-rate bar is two sprites named win_rate: the track, and the fill as win_rate:default
export const PROFILE_KIT = sheetFrom(kitSheet, kitSpec)
export const PROFILE_TEXT = sheetFrom(textSheet, textSpec)

export const BAR_TRACK = 'win_rate'
export const BAR_FILL = 'win_rate:default'

// The tab frames in the order Profile.css counts them
export const TAB_FRAMES = ['tab_normal', 'tab_hover', 'tab_selected']

export const HERO_ORDER = ['archer', 'warrior', 'druid']

// Text of a line starting at (x, top of capitals), w wide
const line = (x, y, w) => [x, y - 2, w, 10]

export const PROFILE = {
  back: { box: [293, 3, 41, 15], icon: [6, 4], word: [13, 4] },
  logout: { box: [340, 3, 54, 15], icon: [5, 4], word: [15, 4] },

  // The player card on the left
  card: [7, 28, 130, 190],
  title: [15, 35],
  separators: [
    [15, 44, 114, 1],
    [15, 112, 114, 1],
  ],
  portrait: [48, 50],
  nick: line(15, 102, 114),
  memberSince: { label: [15, 117], value: line(15, 125, 114) },
  email: { label: [15, 136], value: line(15, 144, 114) },
  favourite: { label: [15, 155], value: [15, 163], none: line(15, 163, 114) },
  winRate: { label: [15, 174], value: line(15, 174, 114), track: [15, 183, 114, 7], fill: [17, 184], fillWidth: 110, fillHeight: 5 },
  deleteAccount: { box: [15, 197, 114, 15], wordY: 4 },

  // The tabs and the panel under them
  panel: [143, 42, 250, 176],
  tabs: [
    { id: 'stats', label: 'Stats', box: [143, 28, 60, 16] },
    { id: 'history', label: 'History', box: [205, 28, 60, 16] },
  ],
  tabWordY: 6,
  // LOADING or a failed request, in the middle of the panel
  middle: { centreX: 268, y: 127 },

  // STATS
  tiles: { x: [151, 210, 269, 328], y: 51, size: [55, 30], label: [5, 5], value: [5, 10, 48, 18] },
  // No matches yet: in place of the totals, heroes and best times (and of the history rows)
  empty: { panel: [167, 115, 202, 48], centreX: 268, lines: [129, 141] },
  // DEATHS: the only total left of the layout's three, in the first place
  deaths: { icon: [151, 88], label: [161, 89], value: line(161, 97, 60) },
  separator: [151, 108, 234, 1],
  heroes: { title: [151, 114], firstY: 126, step: 27, slot: 151, name: 171, nameY: 1, text: 171, textY: 10, percentRight: 268 },
  bestTimes: {
    title: [280, 114],
    firstY: 128,
    step: 20,
    row: [279, -4, 106, 16],
    label: 284,
    time: 320,
    medal: [372, -1],
    rankRight: 381,
    sizes: [
      [1, 'txt_solo', 'Solo'],
      [2, 'txt_duo', 'Duo'],
      [3, 'txt_trio', 'Trio'],
      [4, 'txt_squad', 'Squad'],
    ],
  },

  // HISTORY: a header of icons, then 6 matches a page
  history: {
    headerY: 50,
    header: [
      ['icon_players', 253, 'Players'],
      ['icon_time', 272, 'Time'],
      ['txt_phase', 296, 'Phase'],
      ['icon_deaths', 375, 'Deaths'],
    ],
    firstY: 60,
    step: 22,
    row: [150, 0, 236, 20],
    textY: 7,
    date: 154,
    badge: [180, 4, 46, 11],
    badgeWordY: 7,
    hero: [229, 2],
    players: 253,
    time: 272,
    phase: 296,
    deaths: 375,
  },
  pager: {
    prev: { box: [300, 197, 15, 15], icon: [5, 4] },
    next: { box: [345, 197, 15, 15], icon: [6, 4] },
    label: { centreX: 330, y: 201 },
  },

  // DELETE ACCOUNT, over the whole screen
  modal: {
    panel: [100, 56, 200, 112],
    titleY: 65,
    iconY: 64,
    gap: 4,
    separator: [108, 75, 184, 1],
    warningY: 81,
    label: [110, 94],
    field: [110, 102, 180, 16],
    dots: { x: 116, y: 108, step: 6, max: 28 },
    caret: { y: 106, height: 8 },
    error: [110, 122],
    cancel: { box: [110, 142, 70, 17], wordY: 6 },
    delete: { box: [194, 142, 96, 17], wordY: 6 },
  },
}

// A box w wide centred on x
export function centredOn(x, w) {
  return x - Math.floor(w / 2)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// 12 Mar 2026, or 12 Mar without the year
export function formatDate(value, withYear = true) {
  const date = new Date(value)
  const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`
  return withYear ? `${day} ${date.getFullYear()}` : day
}

// Milliseconds as mm:ss
export function formatTime(ms) {
  const seconds = Math.floor(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

// Thousands with commas: 1,240
export function formatCount(n) {
  return n.toLocaleString('en-US')
}

// A share 0-1 as a whole percent
export function percent(share) {
  return Math.round(share * 100)
}
