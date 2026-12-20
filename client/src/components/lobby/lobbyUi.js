import windowSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_window_bg.png'
import windowAtlas from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_window_bg.atlas.json'
import kitSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_ui_kit.png'
import kitSpec from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_ui_kit.9slice.json'
import textSheet from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_text_sprites.png'
import textSpec from '../../assets/Lobby/OneBoss_lobby_ui/oneboss_text_sprites.9slice.json'
import { fitPixelScale } from '../../lib/sprite.js'

/*
  The lobby windows from OneBoss_lobby_ui. Unlike the login windows, they are put together
  from parts: an empty window, a kit of fields and buttons, and words drawn as pictures.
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

// Fields, buttons and the checkbox. Sprites by name: 'field_focus', 'checkbox_on', 'btn_red:hover'
export const KIT = {
  src: kitSheet,
  size: [kitSpec.size.w, kitSpec.size.h],
  sprites: Object.fromEntries(kitSpec.sprites.map((s) => [s.state ? `${s.id}:${s.state}` : s.id, s])),
}

// Words drawn as pictures, by id: 'title_new_room', 'digit_3', ...
export const TEXT = {
  src: textSheet,
  size: [textSpec.size.w, textSpec.size.h],
  rects: Object.fromEntries(textSpec.sprites.map((s) => [s.id, s.rect])),
}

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
  nameInput: [3, 3, 124, 11], // inside the field, within its 3-pixel frame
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
}

export function getNewRoomScale() {
  return fitPixelScale(WINDOW.frameWidth, WINDOW.frameHeight)
}
