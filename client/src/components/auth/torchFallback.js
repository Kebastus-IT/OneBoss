import oldLoginSheet from '../../assets/Login/dungeon_login_sheet.png'
import { frameOrigin } from '../../lib/sprite.js'

/*
  Stopgap. window_login_sheet.png and window_signup_sheet.png came out of the export with
  8 identical frames, so their torches stand still. The torches in them are, pixel for pixel,
  the ones of the older dungeon_login_sheet.png, whose frames do flicker. So when a window
  sheet has identical frames, the changes of the old flame are copied onto its frames.
  Once the sheets are re-exported with real frames, this leaves them alone
  (and this file and dungeon_login_sheet.png can go).
*/
export const OLD_TORCHES = {
  src: oldLoginSheet,
  columns: 4,
  frameWidth: 224,
  frameHeight: 195,
  frameCount: 8,
  areas: [
    [13, 25, 36, 49], // [x, y, width, height] around the left torch and its glow
    [175, 25, 36, 49], // ...and the right one
  ],
}

function readable(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  return { canvas, ctx }
}

// Returns what to draw the window frames from: the sheet itself, or a copy with flickering torches
export function withTorchFlicker(image, sheet, oldImage) {
  const { frameWidth: w, frameHeight: h } = sheet
  const count = sheet.steps.length
  const { canvas, ctx } = readable(image)

  const frame = (k) => ctx.getImageData(...frameOrigin(sheet, k), w, h).data
  const first = frame(0)
  for (let k = 1; k < count; k++) {
    const other = frame(k)
    if (other.some((value, i) => value !== first[i])) return image // real frames: use as they are
  }

  const old = readable(oldImage).ctx
  for (let k = 1; k < count; k++) {
    const [fx, fy] = frameOrigin(sheet, k)
    const [ox, oy] = frameOrigin(OLD_TORCHES, k % OLD_TORCHES.frameCount)
    for (const [ax, ay, aw, ah] of OLD_TORCHES.areas) {
      const calm = old.getImageData(ax, ay, aw, ah).data // old frame 0: the same as the new window
      const lit = old.getImageData(ox + ax, oy + ay, aw, ah).data
      const out = ctx.getImageData(fx + ax, fy + ay, aw, ah)
      for (let i = 0; i < calm.length; i += 4) {
        const changed =
          calm[i] !== lit[i] || calm[i + 1] !== lit[i + 1] || calm[i + 2] !== lit[i + 2] || calm[i + 3] !== lit[i + 3]
        if (changed) out.data.set(lit.subarray(i, i + 4), i)
      }
      ctx.putImageData(out, fx + ax, fy + ay)
    }
  }
  return canvas
}
