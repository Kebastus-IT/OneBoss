import kitSheet from '../../assets/Leaderboard/oneboss_leaderboard_kit.png'
import kitSpec from '../../assets/Leaderboard/oneboss_leaderboard_kit.9slice.json'
import textSheet from '../../assets/Leaderboard/oneboss_leaderboard_text.png'
import textSpec from '../../assets/Leaderboard/oneboss_leaderboard_text.9slice.json'
import { sheetFrom } from '../lobby/lobbyUi.js'

/*
  The leaderboard screen (pages/LeaderboardScreen.jsx), in art pixels of the same 400 × 225 scene
  as the room list. Places from the artist's oneboss_leaderboard_layout.json. Its own kit (the
  row stripe, the tooltip for cut nicknames, the big trophy) and words; tabs, medals and the
  rest come from the profile's, the room's and the list's sheets.
  Boxes are [x, y, width, height]. Tiny5 text: the layout gives the top of the capitals, 2 pixels
  below the top of a line box, so text boxes start 2 higher.
*/
export const LEADERBOARD_KIT = sheetFrom(kitSheet, kitSpec)
export const LEADERBOARD_TEXT = sheetFrom(textSheet, textSpec)

// The four leaderboards, by party size
export const BOARDS = [
  { id: 'solo', size: 1, label: 'Solo' },
  { id: 'duo', size: 2, label: 'Duo' },
  { id: 'trio', size: 3, label: 'Trio' },
  { id: 'squad', size: 4, label: 'Squad' },
]

// A line box for text whose capitals start at (x, y)
export const line = (x, y, w) => [x, y - 2, w, 10]

export const BOARD = {
  title: { icon: [8, 27], word: [26, 32] },
  panel: [7, 42, 386, 176],
  tabs: { x: [155, 215, 275, 335], y: 28, size: [58, 16], wordY: 6 },
  // LOADING in the middle of the panel; a failed request in a banner over the column heads
  loading: { centreX: 200, y: 128 },
  banner: [200, 47],

  columns: {
    y: 48,
    separator: [13, 55, 374, 1],
    rank: { x: 13, w: 22 },
    time: 38,
    room: 66,
    dateGap: 6,
    team: 158,
  },

  rows: {
    firstY: 57,
    step: 18,
    stripe: [13, 0, 374, 18],
    own: [12, 0, 376, 18],
    medal: [20, 4],
    rankCentre: 24,
    textY: 6,
    time: 38,
    room: { x: 66, y: 2, w: 88 },
    date: { x: 66, y: 10 },
    team: { x: 158, w: 228, slot: [0, 1], nick: [19, 6], nickRight: 3 },
    // Over the rows, under a nickname that was cut: its whole text
    tooltip: { dx: -3, dy: 17, height: 15, padding: 10, text: [2, 4] },
  },

  bottom: {
    separator: [13, 202, 374, 1],
    own: [12, 204, 318, 13],
    label: [18, 208],
    rank: 74,
    time: 96,
    room: { x: 124, w: 120 },
    date: 250,
    noWin: [74, 208],
    y: 208,
    prev: { box: [334, 204, 15, 13], icon: [5, 3] },
    next: { box: [372, 204, 15, 13], icon: [6, 3] },
    pageCentre: 360,
  },

  empty: { panel: [99, 106, 202, 48], icon: [193, 109], centreX: 200, lines: [128, 140] },
}
