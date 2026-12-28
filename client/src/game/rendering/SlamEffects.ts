import type Phaser from 'phaser'
import manifest from '../assets/boss/effects/wall-slam-effects.json'
import left from '../assets/boss/panels-left.json'
import right from '../assets/boss/panels-right.json'
import { frameAt } from './animationFrame'
import { drawDebris } from './ImpactDebris'

const sheets = import.meta.glob<string>('../assets/boss/effects/*.png', {
  eager: true, query: '?url', import: 'default',
})
export const layouts = { left, right }

export class SlamEffects {
  private debris: Phaser.GameObjects.Graphics
  private impact: { x: number, y: number, start: number }
  private strips: {
    sprite: Phaser.GameObjects.Sprite
    x: number
    y: number
    start: number
    end: number
    durations: number[]
  }[]

  static preload(scene: Phaser.Scene) {
    for (const asset of manifest.assets) {
      scene.load.spritesheet(asset.id, sheets[`../assets/boss/effects/${asset.file}`], {
        frameWidth: asset.frameWidth, frameHeight: asset.frameHeight,
      })
    }
  }

  constructor(scene: Phaser.Scene, hand: keyof typeof layouts) {
    const { panels } = layouts[hand]
    const { slot } = panels.find(panel => panel.id === 'impact-cap')!
    this.impact = {
      x: slot.x + slot.width / 2,
      y: slot.y + slot.depth / 2,
      start: manifest.timingPerHand.find(panel => panel.panel === 'impact-cap')!.landAtMs,
    }
    // The small fragments cross the fist, below the pellets and health bars.
    this.debris = scene.add.graphics().setDepth(5)
    this.strips = manifest.assets.map(asset => {
      // Each anchor marks a point on the floor, independent of the falling brick.
      const { slot } = panels.find(panel => panel.id === asset.panel)!
      const sprite = scene.add.sprite(0, 0, asset.id, 0).setOrigin(0).setVisible(false)
      // Keep the dust behind heroes and the escape lanes clear of opaque clouds.
      if (asset.id.startsWith('dust-')) sprite.setDepth(1).setAlpha(0.6)
      if (asset.id === 'impact-stone-chips') sprite.setDepth(5)
      const durations = asset.durationMsPerFrame
      const end = asset.hideAtMs ?? asset.startMs + durations.reduce((sum, ms) => sum + ms, 0)
      return {
        sprite, durations, start: asset.startMs, end,
        x: slot.x - asset.anchor.x, y: slot.y - asset.anchor.y,
      }
    })
  }

  show(x: number, y: number, elapsed: number) {
    drawDebris(this.debris, x + this.impact.x, y + this.impact.y, elapsed - this.impact.start)
    for (const strip of this.strips) {
      const visible = elapsed >= strip.start && elapsed < strip.end
      strip.sprite.setVisible(visible)
      if (visible) {
        strip.sprite.setPosition(x + strip.x, y + strip.y)
        strip.sprite.setFrame(frameAt(strip.durations, elapsed - strip.start))
      }
    }
  }

  hide() {
    this.debris.clear()
    for (const strip of this.strips) strip.sprite.setVisible(false)
  }
}
