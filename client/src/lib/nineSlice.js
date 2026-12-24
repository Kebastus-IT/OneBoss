/*
  9-slice sprites (*.9slice.json): the corners stay as drawn, the edges and the middle stretch.

  A widget is drawn once at its real size in art pixels, every state side by side in one strip,
  and the strip becomes a CSS background. Then :hover, :active and :focus only pick a frame
  (as field_sheet.png does on the login window), with no JavaScript per state.
*/

// A sprite without insets (an icon, the kick button) is drawn as it is
const NO_INSETS = { left: 0, top: 0, right: 0, bottom: 0 }

// Draws a sprite { rect, insets } stretched to width × height at (x, y)
export function drawNineSlice(ctx, image, { rect: r, insets: i = NO_INSETS }, x, y, width, height) {
  const sx = [r.x, r.x + i.left, r.x + r.w - i.right, r.x + r.w]
  const sy = [r.y, r.y + i.top, r.y + r.h - i.bottom, r.y + r.h]
  const dx = [x, x + i.left, x + width - i.right, x + width]
  const dy = [y, y + i.top, y + height - i.bottom, y + height]
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) {
      const sw = sx[col + 1] - sx[col]
      const sh = sy[row + 1] - sy[row]
      const dw = dx[col + 1] - dx[col]
      const dh = dy[row + 1] - dy[row]
      if (sw > 0 && sh > 0 && dw > 0 && dh > 0) {
        ctx.drawImage(image, sx[col], sy[row], sw, sh, dx[col], dy[row], dw, dh)
      }
    }
  }
}

const strips = new WeakMap() // sheet image → Map(key → picture)

/*
  A picture of the named sprites, each stretched to width × height, side by side in that order.
  - image:   the loaded sheet (useImage)
  - sprites: { name: { rect, insets } }
  The same sizes and names give the same picture, made only once.
*/
export function nineSliceStrip(image, sprites, names, width, height) {
  let cache = strips.get(image)
  if (!cache) strips.set(image, (cache = new Map()))
  const key = `${width}x${height}:${names.join()}`
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = width * names.length
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    names.forEach((name, k) => drawNineSlice(ctx, image, sprites[name], k * width, 0, width, height))
    cache.set(key, canvas.toDataURL())
  }
  return cache.get(key)
}
