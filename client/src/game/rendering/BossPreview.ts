import Phaser from 'phaser'
import faceUrl from '../assets/boss/oneboss_masonry_face_v2.png'
import idleUrl from '../assets/boss/oneboss_masonry_fist_v2.png'
import attackUrl from '../assets/boss/oneboss_fist_attack_v2_attack.png'
import type { CombatState, Player } from '../network/MatchClient'

const FACE = 'boss-face'
const IDLE = 'boss-fist-idle'
const ATTACK = 'boss-fist-attack'
type BossAttack = NonNullable<CombatState['attack']>

// The server supplies phase progress. These fractions preserve the original pose holds.
function slamFrame({ phase, progress }: BossAttack) {
  if (phase === 'warning') return 0
  if (phase === 'windup') return progress < 280 / 820 ? 1 : progress < 620 / 820 ? 2 : 3
  if (phase === 'impact') return 4
  return progress < 160 / 460 ? 5 : progress < 300 / 460 ? 6 : 7
}

export class BossPreview {
  private face: Phaser.GameObjects.Image
  private idle: Phaser.GameObjects.Image
  private attack: Phaser.GameObjects.Sprite
  private warning: Phaser.GameObjects.Rectangle
  private bossMarker: Phaser.GameObjects.Text
  private slamMarker: Phaser.GameObjects.Text
  private pelletMarker: Phaser.GameObjects.Text
  private warningLane: BossAttack['target'] | null = null

  static preload(scene: Phaser.Scene) {
    scene.load.image(FACE, faceUrl)
    scene.load.image(IDLE, idleUrl)
    scene.load.spritesheet(ATTACK, attackUrl, { frameWidth: 64, frameHeight: 128 })
  }

  constructor(scene: Phaser.Scene, bounds: CombatState['boss']) {
    const center = (bounds.left + bounds.right) / 2
    this.face = scene.add.image(center, bounds.top, FACE).setOrigin(0.5, 0)
    this.idle = scene.add.image(bounds.right + 8, bounds.top + 32, IDLE).setOrigin(0.5, 0)
    this.warning = scene.add.rectangle(0, 0, 1, 1, 0xff5733, 0.32)
      .setOrigin(0.5, 0).setStrokeStyle(2, 0xff8b5b).setVisible(false)
    this.attack = scene.add.sprite(0, 0, ATTACK, 0).setOrigin(0.5, 0).setVisible(false)
    this.bossMarker = this.marker(scene, '#ffda83')
    this.slamMarker = this.marker(scene, '#ff9870')
    this.pelletMarker = this.marker(scene, '#ff9870')
  }

  private marker(scene: Phaser.Scene, color: string) {
    return scene.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '10px', color, backgroundColor: '#202028',
      padding: { x: 3, y: 2 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(90).setVisible(false)
  }

  showAttack(attack: CombatState['attack']) {
    const warning = attack?.phase === 'warning' || attack?.phase === 'windup'
    this.warningLane = warning ? attack.target : null
    this.idle.setVisible(!attack)
    this.attack.setVisible(!!attack)
    this.warning.setVisible(warning)
    if (!attack) return

    const { x, y, width, top, bottom } = attack.target
    if (this.warning.width !== width || this.warning.height !== bottom - top) {
      this.warning.setSize(width, bottom - top)
    }
    this.warning.setPosition(x, top)
    // The fist contacts the floor 118 pixels below the top of the attack frame.
    this.attack.setPosition(x, y - 118).setFrame(slamFrame(attack))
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
    const slam = this.warningLane
    this.slamMarker.setVisible(false)
    if (!slam) return
    const laneX = slam.x - camera.scrollX
    if (slam.y < camera.scrollY && laneX >= 0 && laneX <= camera.width) {
      this.slamMarker.setText('SLAM ↑').setPosition(Phaser.Math.Clamp(laneX, 32, camera.width - 32), 40).setVisible(true)
    }
  }
}