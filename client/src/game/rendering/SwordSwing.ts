import type Phaser from 'phaser'
import type { Player } from '../network/MatchClient'
import motion from '../assets/weapons/sword-motion-right.png'
import effect from '../assets/weapons/slash-effect-right.png'

// The 64x48 sheets contain six poses. The hand positions are in the 32x32 body frame.
const frames = [
  { ms: 100, x: 22, y: 23 },
  { ms: 110, x: 20, y: 22 },
  { ms: 40, x: 23, y: 21 },
  { ms: 60, x: 25, y: 22 },
  { ms: 80, x: 24, y: 24 },
  { ms: 100, x: 22, y: 23 },
]

export function swingFrame(elapsed: number) {
  for (let i = 0; i < frames.length; i++) {
    if (elapsed < frames[i].ms) return i
    elapsed -= frames[i].ms
  }
  return frames.length - 1
}

export class SwordSwing {
  private sword: Phaser.GameObjects.Sprite
  private slash: Phaser.GameObjects.Sprite
  private startedAt = 0

  static preload(scene: Phaser.Scene) {
    const cell = { frameWidth: 64, frameHeight: 48 }
    scene.load.spritesheet('sword-motion', motion, cell)
    scene.load.spritesheet('slash-effect', effect, cell)
  }

  constructor(scene: Phaser.Scene) {
    this.sword = scene.add.sprite(0, 0, 'sword-motion').setDepth(3).setVisible(false)
    this.slash = scene.add.sprite(0, 0, 'slash-effect').setDepth(4).setVisible(false)
  }

  sync(player: Player, now: number) {
    const swing = player.swing
    for (const sprite of [this.sword, this.slash]) {
      sprite.setVisible(!!swing && player.active)
      if (!swing) continue
      // The sheets face right. Rotate both together around the hand.
      // The contact frame extends 24 pixels from the grip to the outer edge of the slash.
      sprite.setPosition(player.grip.x, player.grip.y).setRotation(swing.angle).setScale(swing.reach / 24)
    }
    if (swing) this.startedAt = now - swing.elapsed
  }

  update(now: number) {
    if (!this.sword.visible) return
    const index = swingFrame(now - this.startedAt)
    const frame = frames[index]
    for (const sprite of [this.sword, this.slash]) {
      // The body frame is inset by eight pixels in the exported sheets.
      sprite.setFrame(index).setOrigin((frame.x + 8.5) / 64, (frame.y + 8.5) / 48)
    }
  }

  destroy() {
    this.sword.destroy()
    this.slash.destroy()
  }
}