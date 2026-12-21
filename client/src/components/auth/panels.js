import layout from '../../assets/Login/OneBoss_auth_ui/layout.json'
import loginSheet from '../../assets/Login/OneBoss_auth_ui/window_login_sheet.png'
import signupSheet from '../../assets/Login/OneBoss_auth_ui/window_signup_sheet.png'
import fieldSheet from '../../assets/Login/OneBoss_auth_ui/field_sheet.png'
import checkboxSheet from '../../assets/Login/OneBoss_auth_ui/checkbox_sheet.png'
import warningsSheet from '../../assets/Login/OneBoss_auth_ui/warnings_sheet.png'

/*
  The login and sign-up windows from OneBoss_auth_ui. All positions come from its layout.json
  (art pixels on one frame), so a re-exported layout moves everything by itself.
  Boxes in this file are [x, y, width, height].
*/
const box = ({ x, y, w, h }) => [x, y, w, h]
const grow = ([x, y, w, h], by) => [x - by, y - by, w + by * 2, h + by * 2]

function windowFrom(src, spec) {
  const torches = spec.torch_frames
  return {
    src,
    frameWidth: torches.frame_w,
    frameHeight: torches.frame_h,
    columns: torches.cols,
    steps: Array.from({ length: torches.count }, (_, frame) => ({ frame, ms: torches.duration_ms })),
    fields: spec.fields, // { username: { x, y, w, h, sprite_x, sprite_y }, ... }
    warnings: spec.warnings, // { username: { x, y } }: where the warning under each field goes
    general: spec.general_message, // { x, y, w, align }: messages that are not about one field
    // layout.json gives the inside of the buttons; one pixel more takes in their dark outline
    submit: grow(box(spec.button_primary), 1),
    other: grow(box(spec.button_secondary), 1),
  }
}

export const LOGIN = {
  ...windowFrom(loginSheet, layout.login),
  tick: box(layout.login.checkbox_remember),
  remember: [45, 129, 77, 13], // the tick box with its REMEMBER ME caption (drawn in the window)
  forgot: grow(box(layout.login.link_forgot), 4), // the text is 5 px high: a bigger spot to hit
}

export const SIGNUP = windowFrom(signupSheet, layout.signup)

// field_sheet.png: frames side by side (normal, focus, error, then the shake)
const field = layout.field_sprite
export const FIELD = {
  ...field,
  src: fieldSheet,
  frameCount: Math.max(field.frames.error, ...field.frames.shake) + 1,
}

// checkbox_sheet.png: off, on
export const CHECKBOX = { ...layout.checkbox_sprite, src: checkboxSheet }

// warnings_sheet.png: one message per row; order, text and width of each are in layout.json
export const WARNINGS = {
  src: warningsSheet,
  cell: layout.warnings.sheet_cell,
  rows: layout.warnings.messages.length,
  byKey: Object.fromEntries(layout.warnings.messages.map((m) => [m.key, m])),
}

/*
  One scale for both windows, fitted to the taller sign-up one, so switching keeps the size.
  The scale is picked so one art pixel is a whole number of the screen's physical pixels:
  that keeps pixels square. On Retina (2 physical per CSS pixel) this allows 2.5, 3.5 too.
  If even 2 does not fit (phones), the window is simply shrunk to fit.
*/
export function getPanelScale() {
  const fit = Math.min(
    (window.innerWidth * 0.94) / SIGNUP.frameWidth,
    (window.innerHeight * 0.94) / SIGNUP.frameHeight,
  )
  const dpr = window.devicePixelRatio || 1
  const crisp = Math.floor(fit * dpr) / dpr
  return crisp >= 2 ? Math.min(4, crisp) : fit
}

// Style that puts an element over a box of the art. --s on the window is the current scale.
export function at([x, y, width, height]) {
  return {
    left: `calc(var(--s) * ${x}px)`,
    top: `calc(var(--s) * ${y}px)`,
    width: `calc(var(--s) * ${width}px)`,
    height: `calc(var(--s) * ${height}px)`,
  }
}

// Background that shows the part of a sheet starting at (x, y), scaled like the window
export function sprite(src, [sheetWidth, sheetHeight], [x, y]) {
  return {
    backgroundImage: `url(${src})`,
    backgroundSize: `calc(var(--s) * ${sheetWidth}px) calc(var(--s) * ${sheetHeight}px)`,
    backgroundPosition: `calc(var(--s) * ${-x}px) calc(var(--s) * ${-y}px)`,
  }
}
