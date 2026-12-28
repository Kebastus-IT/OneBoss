/*
  The room screen (pages/RoomScreen.jsx), in art pixels of the same 400 × 225 scene as the room
  list, built from the list's kit and the room's (OneBoss_room). There is no mockup of it yet:
  the places below are a layout of those parts, to be measured again once there is one.
  Boxes are [x, y, width, height]; inside a button, icon and word are [sprite id, x, y].
  Text in Tiny5 sits in boxes 9 high (10 where it may be cut short), capitals 2 pixels below the top.
*/

// The three heroes as the arena plays them: maxHp and speed are its HERO_STATS
// (server/src/game/rules/combat.js), weapon damage too. Only abilities the game has are listed.
export const HEROES = [
  {
    id: 'archer',
    word: 'txt_archer',
    role: 'Ranged damage',
    maxHp: 80,
    speed: 100,
    weapon: 'Bow: 10 damage, fast shots',
    q: 'Arrow volley: 3 bursts of 5 arrows',
  },
  {
    id: 'warrior',
    word: 'txt_warrior',
    role: 'Melee, slow, the most health',
    maxHp: 200,
    speed: 50,
    weapon: 'Sword: 25 damage, arc in front',
    q: 'Shield: half damage for 3 seconds',
  },
  {
    id: 'druid',
    word: 'txt_druid',
    role: 'Support and healing',
    maxHp: 120,
    speed: 75,
    weapon: 'Scepter: 8 damage, slow pollen',
    q: 'Grove: heal allies for 3 seconds',
  },
]
// HP and SPEED as pips out of PIPS, as the arena counts them: a health pip is 40 HP,
// a speed pip 25 pixels a second
export const PIPS = 5
export const pips = {
  hp: (hero) => Math.round(hero.maxHp / 40),
  speed: (hero) => Math.round(hero.speed / 25),
}

// x that puts sprite id of sheet in the middle of a box boxWidth wide
export function centred(sheet, id, boxWidth) {
  return Math.floor((boxWidth - sheet.sprites[id].rect.w) / 2)
}

export const ROOM = {
  topbar: [0, 0, 400, 23],
  logo: [6, 0],
  result: [127, 6, 149, 10],
  // Top right, where the list has PROFILE and LOG OUT; SETTINGS is the host's
  settings: { box: [282, 3, 61, 15], icon: ['icon_gear', 5, 4], word: ['txt_settings', 15, 4] },
  leave: { box: [348, 3, 46, 15], icon: ['icon_logout', 5, 4], word: ['txt_leave', 15, 4] },

  // The room's line: its state and name, level with the room code
  gem: [8, 34],
  name: [17, 33, 0, 10], // up to the room code: the width comes from there

  // The invite, from the right edge: the room code, COPY (the invite link), NEW LINK (the host)
  right: 394,
  gap: 4,
  code: { size: [56, 16], y: 29, hash: [6, 5], text: [15, 4, 38, 9] },
  copy: { size: [42, 15], y: 30, icon: ['icon_copy', 5, 4], word: ['txt_copy', 14, 4] },
  newLink: { size: [62, 15], y: 30, icon: ['icon_link', 5, 4], word: ['txt_new_link', 15, 4] },

  // Left: the party, a row for each seat (section: a 3-pixel frame, 4 on top, 6 under)
  party: [7, 51, 180, 170],
  partyTitle: [13, 58],
  partyCount: [45, 56, 30, 9], // 2/4 after PARTY
  rows: { x: 12, y: 68, width: 170, height: 34, step: 36 },
  // Inside a row
  portrait: [5, 5],
  crown: [34, 8],
  rowName: [34, 6, 110, 10],
  nameAfterCrown: 44, // where the name starts on the host's row
  badge: [34, 20], // NOT READY, NO HERO, AWAY
  check: [34, 20], // the tick before READY
  readyWord: [42, 20],
  you: [148, 8],
  kick: [152, 10, 13, 14],
  kickIcon: [4, 3],
  seatWord: [34, 15], // EMPTY SEAT, CLOSED
  // KICK THIS PLAYER? in place of the name, with KICK and CANCEL under it
  confirm: { message: [34, 5], kick: [34, 15, 31, 15], cancel: [68, 15, 45, 15], word: [6, 4] },

  // Right: choosing a hero, and what the one in view does
  heroes: [191, 51, 202, 138],
  heroesTitle: [197, 58],
  heroFrames: [204, 266, 328], // x of each, 52 × 52 around a 48 × 48 portrait
  heroFrameY: 67,
  heroFrameSize: 52,
  heroNameY: 121,
  role: [197, 129, 190, 9],
  hp: { word: [197, 141], pips: [210, 141] },
  speed: { word: [240, 141], pips: [269, 141] },
  pipStep: 4,
  weapon: { icon: [199, 150], text: [209, 149, 181, 9] },
  q: { icon: [197, 160], text: [209, 160, 181, 9] },

  // Under it: a line saying what happens next, then READY and START FIGHT (the host)
  hintY: 192,
  hintCentre: 292,
  swordsGap: 3, // IN FIGHT has crossed swords before it
  ready: [191, 200, 99, 21],
  readyWide: [191, 200, 202, 21], // without START FIGHT beside it
  start: [294, 200, 99, 21],
  bigWordY: 7,

  // A message: a banner over the tops of the panels, as on the list
  banner: [200, 47],

  // Instead of the room (connecting, lost...): a panel in the middle with a line and buttons;
  // a lower one when there are no buttons (RECONNECTING...)
  status: [100, 82, 200, 56],
  statusText: [103, 96, 194, 9],
  statusAlone: [100, 86, 200, 36],
  statusAloneText: [103, 98, 194, 9],
  statusButtons: { y: 112, width: 84, height: 15, gap: 4, textY: 2 },
  loading: [176, 106],
}

/*
  The host's room settings, a panel over the room: the same choices as the New Room window.
  Fewer seats than players are off.
*/
export const SETTINGS = {
  panel: [100, 34, 200, 142],
  title: [165, 42],
  nameLabel: [110, 54],
  name: [109, 62, 182, 16],
  nameInput: [3, 4, 176, 9], // as in the New Room window: the input's own 3-pixel padding, then text
  playersLabel: [110, 84],
  seats: [109, 155, 201, 247], // x of each, seatSize, at seatY
  seatY: 92,
  seatSize: [42, 15],
  digitY: 4,
  tick: [110, 113],
  listed: [108, 111, 106, 13], // what can be clicked: the tick with its caption
  listedWord: [123, 114],
  hint: [123, 124],
  error: [110, 137],
  save: [109, 152, 89, 17],
  cancel: [202, 152, 89, 17],
  buttonWordY: 5,
}
