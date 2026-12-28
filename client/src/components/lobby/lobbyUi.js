import windowSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_window_bg.png'
import windowAtlas from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_window_bg.atlas.json'
import kitSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_ui_kit.png'
import kitSpec from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_ui_kit.9slice.json'
import textSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_text_sprites.png'
import textSpec from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_text_sprites.9slice.json'
import listBgSheet from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_bg.png'
import listBgAtlas from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_bg.atlas.json'
import listKitSheet from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_kit.png'
import listKitSpec from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_kit.9slice.json'
import listTextSheet from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_text.png'
import listTextSpec from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_text.9slice.json'
import messagesSheet from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_messages.png'
import messagesSpec from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_messages.9slice.json'
import statesSheet from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_states.png'
import statesSpec from '../../assets/Lobby/OneBoss_lobby_list/oneboss_lobby_states.9slice.json'
import roomKitSheet from '../../assets/Lobby/OneBoss_room/oneboss_room_kit.png'
import roomKitSpec from '../../assets/Lobby/OneBoss_room/oneboss_room_kit.9slice.json'
import roomTextSheet from '../../assets/Lobby/OneBoss_room/oneboss_room_text.png'
import roomTextSpec from '../../assets/Lobby/OneBoss_room/oneboss_room_text.9slice.json'
import { at } from '../auth/panels.js'
import { nineSliceStrip } from '../../lib/nineSlice.js'
import { fitPixelScale } from '../../lib/sprite.js'

/*
  The lobby: the room list (OneBoss_lobby_list) and the New Room window (OneBoss_lobby_ui).
  Unlike the login windows, they are put together from parts: a background or an empty window,
  a kit of fields, buttons and icons, and words drawn as pictures.
  Boxes are [x, y, width, height] in art pixels, as in auth/panels.js.
*/

// The empty stone window with flickering torches, for DungeonPanel
export const WINDOW = {
  src: windowSheet,
  frameWidth: windowAtlas.frameWidth,
  frameHeight: windowAtlas.frameHeight,
  columns: windowAtlas.columns,
  steps: windowAtlas.frames.map((f) => ({ frame: f.index, ms: f.durationMs })),
}

// Sprites by name, with the state after a colon: 'field_focus', 'btn_red:hover', 'title_new_room'
export function sheetFrom(src, spec) {
  return {
    src,
    size: [spec.size.w, spec.size.h],
    sprites: Object.fromEntries(spec.sprites.map((s) => [s.state ? `${s.id}:${s.state}` : s.id, s])),
  }
}

// New Room window: fields, buttons and the checkbox; its words drawn as pictures
export const KIT = sheetFrom(kitSheet, kitSpec)
export const TEXT = sheetFrom(textSheet, textSpec)

// Room list screen (OneBoss_lobby_list): its background, its own kit (cards, top bar, icons,
// hero slots) and its words
export const LIST_BG = { src: listBgSheet, width: listBgAtlas.frameWidth, height: listBgAtlas.frameHeight }
export const LIST_KIT = sheetFrom(listKitSheet, listKitSpec)
export const LIST_TEXT = sheetFrom(listTextSheet, listTextSpec)

// Messages of both lobby screens as pictures (msg_*, nr_err_*), and what shows them:
// the error and info banners, their icons, greyed-out icons for buttons that are off (*_off)
export const MESSAGES = sheetFrom(messagesSheet, messagesSpec)
export const STATES = sheetFrom(statesSheet, statesSpec)

// Room screen (OneBoss_room): party rows, panels, hero portraits and slots, keys, pips;
// its words and messages. The room list takes its hero slots from here too.
export const ROOM_KIT = sheetFrom(roomKitSheet, roomKitSpec)
export const ROOM_TEXT = sheetFrom(roomTextSheet, roomTextSpec)

// The sheet a message picture is on: messages of the list, or of the room
export function messageSheet(id) {
  return MESSAGES.sprites[id] ? MESSAGES : ROOM_TEXT
}

// What screen readers say for each message picture
export const MESSAGE_TEXT = {
  msg_enter_room_code: 'Enter a room code',
  msg_cant_reach_server: "Can't reach the server",
  msg_server_error: 'Server error, try again later',
  msg_room_not_found: 'Room not found',
  msg_room_full: 'This room is full',
  msg_room_in_fight: 'This room is in a fight',
  msg_already_in_room: 'You are already in a room',
  nr_err_enter_room_name: 'Enter a room name',
  msg_you_were_kicked: 'The host removed you from the room',
  msg_link_copied: 'Link copied',
  msg_new_link: 'New link ready, the old one no longer works',
  msg_seats_too_few: 'More players than seats',
  msg_kick_confirm: 'Kick this player?',
}

// The message for a failed lobby request (api/lobbies.js): ApiError status and data.reason
export function messageFor(err) {
  if (err?.status === 0) return 'msg_cant_reach_server'
  const reason = err?.data?.reason
  if (reason === 'notFound') return 'msg_room_not_found'
  if (reason === 'full') return 'msg_room_full'
  if (reason === 'fighting') return 'msg_room_in_fight'
  if (reason === 'elsewhere') return 'msg_already_in_room'
  return 'msg_server_error'
}

// LOADING with 0 to 3 dots, frame after frame
export const LOADING_FRAMES = ['msg_loading_0', 'msg_loading_1', 'msg_loading_2', 'msg_loading_3']

// A hero in a card's slot (16 × 16, from ROOM_KIT: the heroes as the room shows them)
export const HERO_SLOTS = { archer: 'slot_archer', warrior: 'slot_warrior', druid: 'slot_druid' }

// Frames of each widget's strip, in the order LobbyKit.css counts them
export const FIELD_FRAMES = ['field_normal', 'field_focus', 'field_error']
export const CODE_FIELD_FRAMES = ['field_code_normal', 'field_code_focus', 'field_code_error']
const BUTTON_STATES = ['normal', 'hover', 'pressed', 'disabled']
export const BUTTON_FRAMES = ['grey', 'red'].flatMap((tone) => BUTTON_STATES.map((state) => `btn_${tone}:${state}`))
export const CREATE_FRAMES = BUTTON_STATES.map((state) => `btn_create:${state}`)

/*
  Style for a widget of w × h art pixels drawn from kit sprites: the sprites named in frames,
  each stretched to that size, side by side (lib/nineSlice.js). LobbyKit.css picks the frame.
  sprites: the kit they come from, KIT.sprites unless said otherwise.
*/
export function kitStrip(kitImage, frames, [w, h], sprites = KIT.sprites) {
  return {
    width: `calc(var(--s) * ${w}px)`,
    height: `calc(var(--s) * ${h}px)`,
    '--w': w,
    '--h': h,
    '--frames': frames.length,
    backgroundImage: `url(${nineSliceStrip(kitImage, sprites, frames, w, h)})`,
  }
}

// The same, placed over a box [x, y, w, h] of a window or of the room list
export function stripStyle(kitImage, frames, [x, y, w, h], sprites = KIT.sprites) {
  return { ...kitStrip(kitImage, frames, [w, h], sprites), ...at([x, y, w, h]) }
}

// The room list fills the screen at the largest crisp scale; New Room opens over it at the same one
export function getLobbyScale() {
  return fitPixelScale(LIST_BG.width, LIST_BG.height)
}

/*
  The room list, in art pixels of its 400 × 225 background. Positions measured on the artist's
  mockup of the screen (4× this size): every sprite was found there at exactly these places.
  Inside a button, icon and word are [sprite id, x, y] from the button's corner.
*/
export const LIST = {
  topbar: [0, 0, 400, 23],
  logo: [6, 0],
  // The top bar, from the right: LOG OUT; the profile button with the player's nickname
  // (cut at 60), as wide as it; LEADERBOARD before it. 6 apart (oneboss_lobby_layout.json).
  logout: { box: [340, 3, 54, 15], icon: ['icon_logout', 5, 4], word: ['txt_logout', 15, 4] },
  topGap: 6,
  topY: 3,
  topHeight: 15,
  profile: { icon: [6, 4], nick: [15, 2], nickMax: 60, padding: 21 },
  leaderboard: { width: 83, icon: [6, 4], word: [16, 4] },
  create: { box: [8, 27, 100, 21], icon: ['icon_plus', 9, 7], word: ['txt_create_room', 26, 7] },
  code: [114, 29, 92, 16],
  codeHash: [6, 5],
  codePlaceholder: [15, 6], // the ROOM CODE picture, while the field is empty
  codeInput: [12, 4, 77, 9], // what is typed (Tiny5) starts where the placeholder picture does
  join: { box: [210, 29, 40, 17], word: ['txt_join_grey', 10, 6] },
  refresh: { box: [314, 30, 15, 15], icon: ['icon_refresh', 4, 3] },
  prev: { box: [334, 30, 15, 15], icon: ['icon_prev', 5, 3] },
  next: { box: [378, 30, 15, 15], icon: ['icon_next', 6, 3] },
  // The page counter (Tiny5, its box 2 pixels above the capitals) and a dot for each page under
  // it, both from x 358 as on the mockup; the dots are 6 apart
  pageText: [358, 31],
  pageDot: [358, 41],
  // Room cards go here: 3 × 2 of them, card_* 124 × 83 each, 131 apart across and 87 down
  rooms: [7, 51, 386, 170],
  cards: [
    [7, 51],
    [138, 51],
    [269, 51],
    [7, 138],
    [138, 138],
    [269, 138],
  ],
  // Dots under the counter: only while they fit before the next-page button
  maxDots: 3,
  dotStep: 6,
  // LOADING where the no-rooms title goes, centred
  loading: [176, 133],
  // No rooms: the two lines in the middle of where the cards go
  empty: { title: ['msg_no_rooms_yet', 166, 128], hint: ['msg_create_or_join', 130, 137] },
  // A message: a banner under the code field and JOIN, centred on them (x 114 to 250).
  // It may cover the top of the first cards for as long as it shows.
  banner: { centreX: 182, y: 48 },
}

/*
  Inside a banner (banner_error 15 high: a 2-pixel frame, 10 rows inside, a shadow under it):
  the icon, then the message, then as much room as on the left
*/
export const BANNER = { height: 15, icon: [4, 3], text: [14, 4], right: 4 }

// A button next to a banner (BACK TO MY ROOM): btn_grey as high as the banner, 2 pixels after it
export const BANNER_BUTTON = { gap: 2, padding: 6, word: 4 }

// Banner frames and icons: red for errors, grey for news (LINK COPIED and the like)
export const BANNER_KINDS = {
  error: { frame: 'banner_error', icon: 'icon_warn' },
  info: { frame: 'banner_info', icon: 'icon_info' },
}

/*
  A room card, from its corner. Positions measured on the artist's mockup of the list.
  Text boxes are Tiny5 lines 9 high: capitals start 2 pixels below the top. Name and host
  cut long text short with an ellipsis, so their boxes are one row higher: the shadow under
  letters that go below the line would be cut off too.
*/
export const CARD = {
  size: [124, 83],
  gem: [109, 10],
  name: [10, 9, 96, 10], // up to the gem
  crown: [10, 21],
  host: [20, 19, 94, 10],
  separator: [9, 29, 106, 1],
  slots: [
    [10, 33],
    [29, 33],
    [48, 33],
    [67, 33],
  ],
  count: [97, 36, 20, 9],
  // JOIN, or FULL on the same button turned off
  button: [10, 57, 104, 15],
  buttonWord: [42, 4],
  swords: [37, 60],
  inFight: [51, 62],
}

// Card frames in the order LobbyList.css counts them
export const CARD_FRAMES = ['card_open', 'card_hover', 'card_full', 'card_fight']

/*
  The New Room window. Positions measured on oneboss_new_room_window.gif, the window as the
  artist put it together: built from the parts above at these places, it matches the GIF
  pixel for pixel.
*/
export const NEW_ROOM = {
  words: {
    title_new_room: [58, 31],
    label_room_name: [48, 54],
    label_players: [48, 84],
    label_show_in_room_list: [60, 112],
    hint_join_by_link: [60, 121],
  },
  name: [47, 62, 130, 17],
  nameInput: [3, 4, 124, 9], // inside the field, within its 3-pixel frame (Tiny5, as kit-input)
  players: [
    [47, 91, 31, 16],
    [80, 91, 31, 16],
    [113, 91, 31, 16],
    [146, 91, 31, 16],
  ],
  digit: [13, 4], // the number inside each players button
  tick: [47, 110, 9, 9],
  listed: [45, 108, 103, 13], // what can be clicked: the tick with its SHOW IN ROOM LIST caption
  create: [47, 130, 130, 21],
  createWord: [33, 6],
  cancel: [61, 154, 102, 18],
  cancelWord: [31, 6],
  nameError: [48, 54], // ENTER A ROOM NAME, in place of the ROOM NAME caption
}
