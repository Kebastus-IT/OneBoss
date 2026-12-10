import Phaser from 'phaser'
import roomUrl from './assets/arena/oneboss_room_art_v1_sheet.png'
import arrowUrl from './assets/projectiles/oneboss_arrow_v1_sheet.png'
import pulse0Url from './assets/projectiles/pulse-0.png'
import pulse1Url from './assets/projectiles/pulse-1.png'
import downUrl from './assets/archer/oneboss_archer_down_test_sheet.png'
import upUrl from './assets/archer/oneboss_archer_up_test_sheet.png'
import leftUrl from './assets/archer/oneboss_archer_left_test_sheet.png'
import rightUrl from './assets/archer/oneboss_archer_right_test_sheet.png'
import { GameInput } from './input'
import { BossPreview } from './BossPreview'
import { MatchClient, type Player, type CombatState } from './matchClient'

const textures = {
  room: 'room',
  arrow: 'arrow',
  pulse: ['pulse-0', 'pulse-1'],
  archer: { down: 'archer-down', up: 'archer-up', left: 'archer-left', right: 'archer-right' },
}

export class ArenaScene extends Phaser.Scene {
  private controls!: GameInput
  private match!: MatchClient
  private players = new Map<string, Phaser.GameObjects.Image>() // like .map() but stores an {key: element}, the <> is for typescript types: <key is a string, and the element is the image> 
  private arrows = new Map<string, Phaser.GameObjects.Image>()
  private pulses = new Map<string, Phaser.GameObjects.Image>()
  private boss!: BossPreview
  private localHp = 100
  private bossHealth!: Phaser.GameObjects.Text
  private halo!: Phaser.GameObjects.Ellipse
  private status!: Phaser.GameObjects.Text
  private ownId?: string
  private lastSend = 0
  private lastPing = 0
  private pingMs?: number
  private stopped = false

  constructor() {
    super('arena')
  }

  preload() {
    BossPreview.preload(this)
    this.load.image(textures.room, roomUrl)
    this.load.image(textures.arrow, arrowUrl)
    this.load.image(textures.pulse[0], pulse0Url)
    this.load.image(textures.pulse[1], pulse1Url)
    this.load.image(textures.archer.down, downUrl)
    this.load.image(textures.archer.up, upUrl)
    this.load.image(textures.archer.left, leftUrl)
    this.load.image(textures.archer.right, rightUrl)
  }

  create() {
    this.players.clear()
    this.arrows.clear()
    this.pulses.clear()
    this.localHp = 100
    this.ownId = undefined
    this.stopped = false
    this.lastPing = 0
    this.pingMs = undefined
    this.add.image(0, 0, textures.room).setOrigin(0).setDisplaySize(400, 225)
    this.boss = new BossPreview(this)
    this.halo = this.add.ellipse(0, 0, 22, 8, 0xffef94, 0.5).setVisible(false)
    this.status = this.add.text(4, 215, 'Connecting...', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#202028',
    }).setDepth(100)
    this.bossHealth = this.add.text(300, 4, 'Boss HP: --', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#202028',
    }).setDepth(100)
    this.controls = new GameInput(this)
    this.match = new MatchClient()
    this.input.on('pointerdown', this.fire, this)
    this.events.once('shutdown', () => {
      this.stopped = true
      this.input.off('pointerdown', this.fire, this)
      this.match.close()
    })
    void this.match.connect(
      (players, ownId) => { if (!this.stopped) this.renderPlayers(players, ownId) },
      () => { if (!this.stopped) this.status.setText('Disconnected. Leave and rejoin to retry.') },
      (pingMs) => { this.pingMs = pingMs },
      (state) => { if (!this.stopped) this.renderCombat(state) },
    ).catch(() => {
      if (!this.stopped) this.status.setText('Connection failed. Start server, then rejoin.')
    })
  }

  private renderPlayers(players: Player[], ownId: string) {
    this.ownId = ownId
    const present = new Set(players.map(player => player.id))
    for (const [id, sprite] of this.players) {
      if (!present.has(id)) {
        sprite.destroy()
        this.players.delete(id)
      }
    }
    for (const player of players) {
      let sprite = this.players.get(player.id)
      if (!sprite) {
        sprite = this.add.image(player.x, player.y, textures.archer[player.facing])
          .setOrigin(0.5, 1).setDisplaySize(32, 32)
        this.players.set(player.id, sprite)
      }
      sprite.setPosition(player.x, player.y).setTexture(textures.archer[player.facing])
      if (player.id === ownId) {
        this.localHp = player.hp
        this.halo.setPosition(player.x, player.y - 2).setVisible(true)
      }
    }
    this.status.setText(`HP: ${this.localHp} | players: ${players.length} | ping: ${this.pingMs === undefined ? "--" : `${this.pingMs} ms`}`)
  }

  private fire(pointer: Phaser.Input.Pointer) {
    if (!pointer.leftButtonDown()) return
    const local = this.ownId && this.players.get(this.ownId)
    if (!local) return
    const aim = this.controls.aimFrom(local.x, local.y - 16).normalize()
    this.match.fire(aim.x, aim.y)
  }

  private renderCombat(state: CombatState) {
    const present = new Set(state.arrows.map(arrow => arrow.id))
    for (const [id, sprite] of this.arrows) {
      if (!present.has(id)) {
        sprite.destroy()
        this.arrows.delete(id)
      }
    }
    for (const arrow of state.arrows) {
      let sprite = this.arrows.get(arrow.id)
      if (!sprite) {
        sprite = this.add.image(arrow.x, arrow.y, textures.arrow).setDisplaySize(5, 16)
        this.arrows.set(arrow.id, sprite)
      }
      // The exported arrow points up, so add 90 degrees to the vector angle.
      sprite.setPosition(arrow.x, arrow.y).setRotation(Math.atan2(arrow.dy, arrow.dx) + Math.PI / 2)
    }
    const pulseIds = new Set(state.pulses.map(pulse => pulse.id))
    for (const [id, sprite] of this.pulses) {
      if (!pulseIds.has(id)) {
        sprite.destroy()
        this.pulses.delete(id)
      }
    }
    for (const pulse of state.pulses) {
      let sprite = this.pulses.get(pulse.id)
      if (!sprite) {
        sprite = this.add.image(pulse.x, pulse.y, textures.pulse[0]).setDisplaySize(8, 8).setDepth(5)
        this.pulses.set(pulse.id, sprite)
      }
      sprite.setPosition(pulse.x, pulse.y)
    }
    this.boss.showSlam(state.slamElapsed)
    this.bossHealth.setText(`Boss HP: ${state.bossHp}`)
  }
  update(time: number) {
    const pulseTexture = textures.pulse[Math.floor(time / 250) % 2]
    for (const pulse of this.pulses.values()) pulse.setTexture(pulseTexture)
    if (this.ownId && time - this.lastPing >= 2000) {
      this.lastPing = time
      this.match.ping()
    }
    if (time - this.lastSend < 50) return
    this.lastSend = time
    const local = this.ownId && this.players.get(this.ownId)
    if (!local) return
    const movement = document.hasFocus() ? this.controls.movement() : new Phaser.Math.Vector2()
    const aim = this.controls.aimFrom(local.x, local.y - 16).normalize()
    this.match.send({ x: movement.x, y: movement.y, aimX: aim.x, aimY: aim.y })
  }
}



