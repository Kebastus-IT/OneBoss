import type Phaser from 'phaser'
import manifest from '../assets/boss/effects/wall-slam-effects.json'
import left from '../assets/boss/panels-left.json'
import right from '../assets/boss/panels-right.json'
import { frameAt } from './animationFrame'

const sheets = import.meta.glob<string>('../assets/boss/effects/*.png', {
  eager: true, query: '?url', import: 'default',
})
export const layouts = { left, right }

export class SlamEffects {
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
    this.strips = manifest.assets.map(asset => {
      // Each anchor marks a point on the floor, independent of the falling brick.
      const { slot } = panels.find(panel => panel.id === asset.panel)!
      const sprite = scene.add.sprite(0, 0, asset.id, 0).setOrigin(0).setVisible(false)
      // Dust and flying chips cross the fist. Ground markings stay below the heroes.
      if (asset.id.startsWith('dust-') || asset.id === 'impact-stone-chips') sprite.setDepth(5)
      const durations = asset.durationMsPerFrame
      const end = asset.hideAtMs ?? asset.startMs + durations.reduce((sum, ms) => sum + ms, 0)
      return {
        sprite, durations, start: asset.startMs, end,
        x: slot.x - asset.anchor.x, y: slot.y - asset.anchor.y,
      }
    })
  }

  show(x: number, y: number, elapsed: number) {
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
    for (const strip of this.strips) strip.sprite.setVisible(false)
  }
}
