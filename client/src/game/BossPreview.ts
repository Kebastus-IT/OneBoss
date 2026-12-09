import Phaser from 'phaser'
import faceUrl from './assets/boss/oneboss_masonry_face_v2.png'
import idleUrl from './assets/boss/oneboss_masonry_fist_v2.png'
import attackUrl from './assets/boss/oneboss_fist_attack_v2_attack.png'

const FACE = 'boss-face'
const IDLE = 'boss-fist-idle'
const ATTACK = 'boss-fist-attack'
// Milliseconds for each frame, left to right. Frames 1 and 2 are the wind-up.
const FRAME_HOLDS = [160, 160, 260, 100, 220, 160, 140, 160]
const FIST = { x: 260, stripTop: 8 }

export class BossPreview {
  private idle: Phaser.GameObjects.Image
  private attack: Phaser.GameObjects.Sprite
  private label: Phaser.GameObjects.Text
  private timer?: Phaser.Time.TimerEvent
  private frame = 0

  static preload(scene: Phaser.Scene) {
    scene.load.image(FACE, faceUrl)
    scene.load.image(IDLE, idleUrl)
    scene.load.spritesheet(ATTACK, attackUrl, { frameWidth: 64, frameHeight: 128 })
  }

  constructor(private scene: Phaser.Scene) {
    scene.add.image(200, 0, FACE).setOrigin(0.5, 0)
    // Frame 0's visible fist starts 24 pixels below the strip's top.
    this.idle = scene.add.image(FIST.x, FIST.stripTop + 24, IDLE).setOrigin(0.5, 0)
    this.attack = scene.add.sprite(FIST.x, FIST.stripTop, ATTACK, 0)
      .setOrigin(0.5, 0).setVisible(false)
    this.label = scene.add.text(4, 4, 'SPACE: slam  [ / ]: frame  I: idle', {
      fontFamily: 'monospace', fontSize: '7px', color: '#ffffff', backgroundColor: '#202028',
    }).setScrollFactor(0).setDepth(100)
    scene.input.keyboard!.on('keydown-SPACE', this.play, this)
    scene.input.keyboard!.on('keydown-OPEN_BRACKET', this.previousFrame, this)
    scene.input.keyboard!.on('keydown-CLOSED_BRACKET', this.nextFrame, this)
    scene.input.keyboard!.on('keydown-I', this.showIdle, this)
    scene.events.once('shutdown', this.cleanup, this)
  }

  private showFrame(frame: number) {
    this.frame = frame
    this.idle.setVisible(false)
    this.attack.setVisible(true).setFrame(frame)
    this.label.setText(`SPACE: slam  [ / ]: frame  I: idle  |  frame ${frame + 1}/8`)
  }

  private play() {
    this.timer?.remove(false)
    this.playFrame(0)
  }

  private playFrame(frame: number) {
    this.showFrame(frame)
    this.timer = this.scene.time.delayedCall(FRAME_HOLDS[frame], () => {
      if (frame === FRAME_HOLDS.length - 1) this.showIdle()
      else this.playFrame(frame + 1)
    })
  }

  private previousFrame() {
    this.timer?.remove(false)
    this.showFrame((this.frame + FRAME_HOLDS.length - 1) % FRAME_HOLDS.length)
  }

  private nextFrame() {
    this.timer?.remove(false)
    this.showFrame((this.frame + 1) % FRAME_HOLDS.length)
  }

  private showIdle() {
    this.timer?.remove(false)
    this.attack.setVisible(false)
    this.idle.setVisible(true)
    this.label.setText('SPACE: slam  [ / ]: frame  I: idle')
  }

  private cleanup() {
    this.timer?.remove(false)
    const keyboard = this.scene.input.keyboard!
    keyboard.off('keydown-SPACE', this.play, this)
    keyboard.off('keydown-OPEN_BRACKET', this.previousFrame, this)
    keyboard.off('keydown-CLOSED_BRACKET', this.nextFrame, this)
    keyboard.off('keydown-I', this.showIdle, this)
  }
}
