import type Phaser from 'phaser'

// Small, deterministic particles stay close to the point of impact.
export function drawDebris(graphics: Phaser.GameObjects.Graphics, x: number, y: number, elapsed: number) {
  graphics.clear()
  if (elapsed < 0 || elapsed >= 420) return

  const t = elapsed / 420
  const fade = 1 - t
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const spread = 16 + (i * 13) % 32
    const height = 8 + (i * 7) % 20
    const px = Math.round(x + side * (6 + spread * t))
    const py = Math.round(y - height * 4 * t * fade)
    graphics.fillStyle(i % 3 === 0 ? 0xc0b6a0 : 0x76777a, fade)
      .fillRect(px, py, 2 + i % 2, 2)
    graphics.fillStyle(0xc9bca6, fade * 0.24)
      .fillRect(px - 3, Math.round(y - 8 * t), 6, 3)
  }
}
