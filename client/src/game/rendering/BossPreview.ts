import Phaser from 'phaser'
import faceUrl from '../assets/boss/oneboss_masonry_face_v2.png'
import idleUrl from '../assets/boss/oneboss_masonry_fist_v2.png'
import attackUrl from '../assets/boss/oneboss_fist_attack_v2_attack.png'

const FACE = 'boss-face'
const IDLE = 'boss-fist-idle'
const ATTACK = 'boss-fist-attack'
// Frame 5 (index 4) is the provisional impact at 680 ms.
const FRAME_HOLDS = [160, 160, 260, 100, 220, 160, 140, 160]
const IMPACT_MS = 680
const FIST = { x: 260, stripTop: 8 }

export class BossPreview {
  private idle: Phaser.GameObjects.Image
  private attack: Phaser.GameObjects.Sprite
  private warning: Phaser.GameObjects.Ellipse

  static preload(scene: Phaser.Scene) {
    scene.load.image(FACE, faceUrl)
    scene.load.image(IDLE, idleUrl)
    scene.load.spritesheet(ATTACK, attackUrl, { frameWidth: 64, frameHeight: 128 })
  }

  constructor(scene: Phaser.Scene) {
    scene.add.image(200, 0, FACE).setOrigin(0.5, 0)
    this.warning = scene.add.ellipse(FIST.x, 126, 42, 16, 0xff5733, 0.45).setVisible(false)
    this.idle = scene.add.image(FIST.x, FIST.stripTop + 24, IDLE).setOrigin(0.5, 0)
    this.attack = scene.add.sprite(FIST.x, FIST.stripTop, ATTACK, 0)
      .setOrigin(0.5, 0).setVisible(false)
  }

  // The room sends the current attack time, so joining mid-slam shows the right pose.
  showSlam(elapsed: number | null) {
    this.idle.setVisible(elapsed === null)
    this.attack.setVisible(elapsed !== null)
    this.warning.setVisible(elapsed !== null && elapsed < IMPACT_MS)
    if (elapsed === null) return
    let remaining = elapsed
    let frame = 0
    while (frame < FRAME_HOLDS.length - 1 && remaining >= FRAME_HOLDS[frame]) {
      remaining -= FRAME_HOLDS[frame]
      frame++
    }
    this.attack.setFrame(frame)
  }
}

