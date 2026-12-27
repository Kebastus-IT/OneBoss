import type Phaser from 'phaser'
import { drawDebris } from './ImpactDebris'

export const DEFEAT_MS = 1350

export class BossDefeat {
  private pieces: { image: Phaser.GameObjects.Image, x: number, y: number, delay: number, drift: number }[] = []
  private dust: Phaser.GameObjects.Graphics
  private centerX: number
  private floorY: number

  constructor(scene: Phaser.Scene, face: Phaser.GameObjects.Sprite, private readonly startedAt: number) {
    this.dust = scene.add.graphics().setDepth(1)
    this.centerX = face.x
    this.floorY = face.y + face.height + 13
    const left = face.x - face.width / 2
    // Crop the first idle frame into masonry blocks. Each turns around its own center.
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 10; column++) {
        const x = column * 24
        const y = row * 18
        const image = scene.add.image(left + x + 12, face.y + y + 9, 'boss-idle', 0)
          .setCrop(x, y, 24, 18).setOrigin((x + 12) / face.width, (y + 9) / face.height)
        const drift = column - 4.5
        const delay = 220 + Math.abs(drift) * 40 + (3 - row) * 65
        this.pieces.push({ image, x: image.x, y: image.y, delay, drift })
      }
    }
    face.setVisible(false)
  }

  update(now: number) {
    const elapsed = now - this.startedAt
    for (const { image, x, y, delay, drift } of this.pieces) {
      const t = Math.max(0, Math.min(1, (elapsed - delay) / 650))
      const fall = (this.floorY + 24 - y) * t * t
      image.setPosition(Math.round(x + drift * 6 * t), Math.round(y + fall))
        .setAngle(drift * 8 * t).setAlpha(Math.min(1, (1 - t) * 3))
    }
    drawDebris(this.dust, this.centerX, this.floorY, elapsed - 760)
  }

  destroy() {
    for (const { image } of this.pieces) image.destroy()
    this.dust.destroy()
  }
}
