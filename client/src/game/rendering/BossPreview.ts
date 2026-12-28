import Phaser from 'phaser'
import expressions from '../assets/boss/boss-expressions-timing.json'
import left from '../assets/boss/slam-boss-left.json'
import right from '../assets/boss/slam-boss-right.json'
import type { CombatState, Player, SlamLane } from '../network/MatchClient'
import { frameAt } from './animationFrame'
import { layouts, SlamEffects } from './SlamEffects'
import { BossDefeat } from './BossDefeat'

const sheets = import.meta.glob<string>('../assets/boss/{boss-*,tell-*,slam-boss-*}.png', {
  eager: true, query: '?url', import: 'default',
})
const fists = { left, right }
const slot = layouts.left.panels.find(panel => panel.id === 'impact-cap')!.slot
const impactOffsetY = slot.y + slot.depth / 2
type Hand = keyof typeof fists

export class BossPreview {
  private face: Phaser.GameObjects.Sprite
  private previousX: number
  private targetX: number
  private movedAt = 0
  private fists: Record<Hand, Phaser.GameObjects.Sprite>
  private effects: Record<Hand, SlamEffects>
  private warnings: Phaser.GameObjects.Graphics[]
  private bossMarker: Phaser.GameObjects.Text
  private slamMarkers: Phaser.GameObjects.Text[]
  private pelletMarker: Phaser.GameObjects.Text
  private warningLanes: SlamLane[] = []
  private defeat?: BossDefeat
  private impactShown = false

  static preload(scene: Phaser.Scene) {
    SlamEffects.preload(scene)
    const { width, height } = expressions.canvas
    for (const clip of expressions.clips) {
      scene.load.spritesheet(clip.id, sheets[`../assets/boss/${clip.sheet}`], {
        frameWidth: width, frameHeight: height,
      })
    }
    for (const [hand, sheet] of Object.entries(fists)) {
      const key = `slam-boss-${hand}`
      scene.load.spritesheet(key, sheets[`../assets/boss/${key}.png`], {
        frameWidth: sheet.frameWidth, frameHeight: sheet.frameHeight, endFrame: sheet.frameCount - 1,
      })
    }
  }

  constructor(private readonly scene: Phaser.Scene, bounds: CombatState['boss']) {
    const center = (bounds.left + bounds.right) / 2
    this.previousX = this.targetX = center
    this.face = scene.add.sprite(center, bounds.top, 'boss-idle', 0).setOrigin(0.5, 0)
    this.warnings = [scene.add.graphics(), scene.add.graphics()]
    this.fists = { left: this.createFist(scene, 'left'), right: this.createFist(scene, 'right') }
    this.effects = { left: new SlamEffects(scene, 'left'), right: new SlamEffects(scene, 'right') }
    this.bossMarker = this.marker(scene, '#ffda83')
    this.slamMarkers = this.warnings.map(() => this.marker(scene, '#ff9870'))
    this.pelletMarker = this.marker(scene, '#ff9870')
  }

  syncPosition(bounds: CombatState['boss'], now: number) {
    this.previousX = this.targetX
    this.targetX = (bounds.left + bounds.right) / 2
    this.movedAt = now
  }

  updatePosition(now: number) {
    // Interpolate between server snapshots without predicting the next turn.
    const t = Phaser.Math.Clamp((now - this.movedAt) / 50, 0, 1)
    this.face.x = Math.round(this.previousX + (this.targetX - this.previousX) * t)
    return this.face.x
  }

  private marker(scene: Phaser.Scene, color: string) {
    return scene.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '10px', color, backgroundColor: '#202028',
      padding: { x: 3, y: 2 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(90).setVisible(false)
  }

  private createFist(scene: Phaser.Scene, hand: Hand) {
    const { anchor, frameWidth, frameHeight } = fists[hand]
    return scene.add.sprite(0, 0, `slam-boss-${hand}`, 0)
      // Cover the hero and weapon where the falling fist overlaps them.
      .setOrigin(anchor.x / frameWidth, anchor.y / frameHeight).setDepth(5).setVisible(false)
  }

  private showFace(id: string, elapsed: number, loop = false) {
    const clip = expressions.clips.find(clip => clip.id === id)!
    const frame = frameAt(clip.durationsMs, elapsed, loop || clip.loop)
    if (this.face.texture.key !== id) this.face.setTexture(id, frame)
    else this.face.setFrame(frame)
  }

  private showFist(hand: Hand, x: number, y: number, elapsed: number, contact: boolean) {
    if (elapsed < 0) return
    this.effects[hand].show(x, y, elapsed)
    const frame = frameAt(fists[hand].frameDurationsMs, elapsed)
    // The impact pose starts at 1150ms in the sheet. Match it to the server's 1120ms contact.
    const pose = contact ? Math.max(23, frame) : Math.min(22, frame)
    this.fists[hand].setPosition(x, y).setFrame(pose).setVisible(true)
  }

  private showWarning(index: number, x: number, sections: SlamLane['sections']) {
    const floor = this.warnings[index]
    floor.fillStyle(0xff5733, 0.32).lineStyle(1, 0xff8b5b)
    for (const { width, top, bottom } of sections) {
      floor.fillRect(x - width / 2, top, width, bottom - top)
      floor.strokeRect(x - width / 2, top, width, bottom - top)
    }
  }

  startDefeat(now: number) {
    this.face.x = Math.round(this.targetX)
    this.showAttack(null, now)
    this.bossMarker.setVisible(false)
    this.pelletMarker.setVisible(false)
    for (const marker of this.slamMarkers) marker.setVisible(false)
    this.defeat = new BossDefeat(this.scene, this.face, now)
  }

  updateDefeat(now: number) {
    this.defeat?.update(now)
  }

  showAttack(attack: CombatState['attack'], now: number) {
    if (this.defeat) {
      this.defeat.destroy()
      this.defeat = undefined
      this.face.setVisible(true)
    }
    const warning = attack?.phase === 'warning' || attack?.phase === 'windup'
    if (warning || !attack) this.impactShown = false
    this.warningLanes = warning && attack.kind === 'slam' ? attack.target : []
    for (const floor of this.warnings) floor.clear()
    this.fists.left.setVisible(false)
    this.fists.right.setVisible(false)
    this.effects.left.hide()
    this.effects.right.hide()

    if (!attack) {
      this.showFace('boss-idle', now)
      return
    }

    // The floor warning appears before the exported animation begins.
    const elapsed = attack.elapsedMs - attack.leadMs
    if (attack.kind === 'bite') {
      if (warning) this.showWarning(0, attack.target.x, [attack.target])
      this.showFace('boss-bite', Math.max(0, elapsed))
      return
    }

    const lanes = attack.target
    if (attack.phase === 'impact' && !this.impactShown) {
      this.impactShown = true
      const camera = this.scene.cameras.main
      const nearby = lanes.some(lane => Math.abs(lane.x - camera.midPoint.x) <= camera.width / 2)
      if (nearby && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        camera.shake(140, 0.006)
      }
    }
    const tell = lanes.length === 2 ? 'tell-both-fists' : `tell-boss-${lanes[0].hand}`
    if (warning && elapsed >= 0) this.showFace(tell, elapsed)
    else this.showFace('boss-idle', now)
    lanes.forEach((lane, index) => {
      if (warning) this.showWarning(index, lane.x, lane.sections)
      this.showFist(lane.hand, lane.x, lane.y - impactOffsetY, elapsed, !warning)
    })
  }

  // Show the closest offscreen pellet on course to hit the player's feet.
  warnAboutPellets(camera: Phaser.Cameras.Scene2D.Camera, player: Pick<Player, 'x' | 'y'>, pulses: CombatState['pulses']) {
    this.pelletMarker.setVisible(false)
    let nearest = Infinity
    for (const pulse of pulses) {
      if (camera.worldView.contains(pulse.x, pulse.y)) continue
      const dx = player.x - pulse.x
      const dy = player.y - 2 - pulse.y
      const distance = dx * pulse.dx + dy * pulse.dy
      const miss = Math.abs(dx * pulse.dy - dy * pulse.dx)
      if (distance <= 0 || distance >= nearest || miss > 9) continue
      nearest = distance
      const x = pulse.x - camera.scrollX
      const y = pulse.y - camera.scrollY
      const side = x < 0 ? '←' : x > camera.width ? '→' : ''
      const height = y < 0 ? '↑' : y > camera.height ? '↓' : ''
      this.pelletMarker.setText(`PELLET ${side}${height}`)
        .setPosition(Phaser.Math.Clamp(x, 38, camera.width - 38), Phaser.Math.Clamp(y, 56, camera.height - 24))
        .setVisible(true)
    }
  }

  updateMarkers(camera: Phaser.Cameras.Scene2D.Camera) {
    if (this.defeat) return
    const x = this.face.x - camera.scrollX
    const y = this.face.y + this.face.height / 2 - camera.scrollY
    const horizontal = x < 0 ? '←' : x > camera.width ? '→' : ''
    const vertical = y < 0 ? '↑' : y > camera.height ? '↓' : ''
    this.bossMarker.setVisible(!!(horizontal || vertical))
    if (horizontal || vertical) {
      this.bossMarker.setText(`BOSS ${horizontal}${vertical}`)
        .setPosition(Phaser.Math.Clamp(x, 32, camera.width - 32), Phaser.Math.Clamp(y, 23, camera.height - 24))
    }

    // The floor warning remains visible even when the fist is above the camera.
    for (const marker of this.slamMarkers) marker.setVisible(false)
    this.warningLanes.forEach((lane, index) => {
      const laneX = lane.x - camera.scrollX
      if (lane.y < camera.scrollY && laneX >= 0 && laneX <= camera.width) {
        this.slamMarkers[index].setText('SLAM ↑')
          .setPosition(Phaser.Math.Clamp(laneX, 32, camera.width - 32), 40).setVisible(true)
      }
    })
  }
}