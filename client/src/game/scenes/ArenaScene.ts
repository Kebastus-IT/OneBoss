import Phaser from 'phaser'
import roomUrl from '../assets/arena/sealed-arena.png'
import arrowUrl from '../assets/projectiles/oneboss_arrow_v1_sheet.png'
import pulse0Url from '../assets/projectiles/pulse-0.png'
import pulse1Url from '../assets/projectiles/pulse-1.png'
import { preloadHeroes, createWalkAnimations, updateHero } from '../rendering/HeroSprite'
import { aimWeapon, createWeapon, preloadWeapons } from '../rendering/WeaponSprite'
import { SwordSwing } from '../rendering/SwordSwing'
import { drawPollen } from '../rendering/Pollen'
import { GameInput } from '../input/GameInput'
import { BossPreview } from '../rendering/BossPreview'
import { MatchClient, type ArenaEntry, type Player, type CombatState } from '../network/MatchClient'

const textures = {
  room: 'room',
  arrow: 'arrow',
  pulse: ['pulse-0', 'pulse-1'],
}

export class ArenaScene extends Phaser.Scene {
  private controls!: GameInput
  private match!: MatchClient
  private players = new Map<string, {
    body: Phaser.GameObjects.Sprite
    weapon: Phaser.GameObjects.Image
    swing?: SwordSwing
  }>()
  private projectiles = new Map<string, Phaser.GameObjects.Image | Phaser.GameObjects.Graphics>()
  private pulses = new Map<string, Phaser.GameObjects.Image>()
  private boss?: BossPreview
  private localHp = 100
  private localActive = true
  private bossHealth!: Phaser.GameObjects.Text
  private result!: Phaser.GameObjects.Text
  private retryButton!: Phaser.GameObjects.Text
  private outcome: CombatState['outcome'] = 'playing'
  private countdown: number | null = null
  private runId = 0
  private halo!: Phaser.GameObjects.Ellipse
  private status!: Phaser.GameObjects.Text
  private ownId?: string
  private lastSend = 0
  private lastPing = 0
  private pingMs?: number
  private stopped = false

  constructor(private readonly arena?: ArenaEntry) {
    super('arena')
  }

  preload() {
    BossPreview.preload(this)
    this.load.image(textures.room, roomUrl)
    this.load.image(textures.arrow, arrowUrl)
    this.load.image(textures.pulse[0], pulse0Url)
    this.load.image(textures.pulse[1], pulse1Url)
    preloadHeroes(this)
    preloadWeapons(this)
    SwordSwing.preload(this)
  }

  create() {
    this.players.clear()
    this.projectiles.clear()
    this.pulses.clear()
    this.localHp = 100
    this.localActive = true
    this.outcome = 'playing'
    this.countdown = null
    this.runId = 0
    this.ownId = undefined
    this.stopped = false
    this.lastPing = 0
    this.pingMs = undefined
    createWalkAnimations(this)
    this.boss = undefined
    const room = this.add.image(0, 0, textures.room).setOrigin(0)
    this.cameras.main.setBounds(0, 0, room.width, room.height)
    this.halo = this.add.ellipse(0, 0, 22, 8, 0xffef94, 0.5).setVisible(false)
    this.status = this.add.text(4, 215, 'Connecting...', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#202028',
    }).setScrollFactor(0).setDepth(100)
    this.bossHealth = this.add.text(300, 4, 'Boss HP: --', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#202028',
    }).setScrollFactor(0).setDepth(100)
    this.result = this.add.text(200, 95, '', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff', backgroundColor: '#202028',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100).setVisible(false)
    this.retryButton = this.add.text(200, 125, 'Retry', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffffff', backgroundColor: '#74452d', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100).setVisible(false).setInteractive({ useHandCursor: true })
    this.retryButton.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation()
      if (this.outcome !== 'playing' || !this.localActive) this.match.retry(this.runId)
    })
    this.controls = new GameInput(this)
    this.match = new MatchClient(this.arena)
    this.input.on('pointerdown', this.fire, this)
    const disconnect = () => {
      if (this.stopped) return
      this.stopped = true
      this.input.off('pointerdown', this.fire, this)
      this.events.off('shutdown', disconnect)
      this.events.off('destroy', disconnect)
      this.match.close()
    }
    this.events.once('shutdown', disconnect)
    this.events.once('destroy', disconnect)
    void this.match.connect(
      (players, ownId) => { if (!this.stopped) this.renderPlayers(players, ownId) },
      () => {
        if (this.stopped) return
        this.status.setText(this.arena ? 'Disconnected. Return to the room to rejoin.' : 'Disconnected. Leave and rejoin to retry.')
      },
      (pingMs) => { this.pingMs = pingMs },
      (state) => { if (!this.stopped) this.renderCombat(state) },
    ).catch((error) => {
      if (this.stopped) return
      console.error('Arena connection failed:', error.message)
      this.status.setText('Could not join the arena. Return to the room.')
    })
  }

  private renderPlayers(players: Player[], ownId: string) {
    this.ownId = ownId
    const localPlayer = players.find(player => player.id === ownId)
    if (localPlayer) {
      this.localHp = localPlayer.hp
      this.localActive = localPlayer.active
    }
    this.updateMenu()
    // Keep the waiting player's last view still until they choose to join.
    if (!this.localActive) return
    const present = new Set(players.map(player => player.id))
    for (const [id, hero] of this.players) {
      if (!present.has(id)) {
        hero.body.destroy()
        hero.weapon.destroy()
        hero.swing?.destroy()
        this.players.delete(id)
      }
    }
    for (const player of players) {
      let hero = this.players.get(player.id)
      if (!hero) {
        // The exports anchor every pose at the bottom center of the 32px frame.
        const body = this.add.sprite(player.x, player.y, 'archer-idle-right').setOrigin(0.5, 1).setDepth(2)
        hero = { body, weapon: createWeapon(this, player.hero) }
        if (player.hero === 'warrior') hero.swing = new SwordSwing(this)
        this.players.set(player.id, hero)
        // Keep extra room above the hero for attacks coming from the wall.
        if (player.id === ownId) this.cameras.main.startFollow(body, true, 1, 1, 0, 40)
      }
      updateHero(hero.body, player)
      hero.swing?.sync(player, this.time.now)
      hero.weapon.setPosition(player.grip.x, player.grip.y).setVisible(player.active && !player.swing).setAlpha(hero.body.alpha)
      if (player.id !== ownId) aimWeapon(hero.weapon, player.aimX, player.aimY)
      if (player.id === ownId) {
        this.localHp = player.hp
        this.localActive = player.active
        this.halo.setPosition(player.x, player.y - 2).setVisible(player.active)
      }
    }
    const name = localPlayer?.username ? `${localPlayer.username} | ` : ''
    this.status.setText(`${name}HP: ${this.localHp}/${localPlayer?.maxHp ?? "--"} | players: ${players.length} | ping: ${this.pingMs === undefined ? "--" : `${this.pingMs} ms`}`)
  }

  private fire(pointer: Phaser.Input.Pointer) {
    if (this.countdown !== 0 || this.outcome !== 'playing' || !this.localActive || this.localHp <= 0 || !pointer.leftButtonDown()) return
    const local = this.ownId && this.players.get(this.ownId)
    if (!local) return
    const aim = this.controls.aimFrom(local.weapon.x, local.weapon.y).normalize()
    this.match.fire(aim.x, aim.y)
  }

  private renderCombat(state: CombatState) {
    this.countdown = state.countdown
    this.outcome = state.outcome
    this.runId = state.runId
    this.updateMenu()
    if (!this.localActive) return
    this.renderAttacks(state)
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
    this.boss ??= new BossPreview(this, state.boss)
    this.boss.showSlam(state.slam)
    const local = this.ownId && this.players.get(this.ownId)
    if (local) this.boss.warnAboutPellets(this.cameras.main, local.body, state.pulses)
    this.bossHealth.setText(`Boss HP: ${state.bossHp}`)
  }

  private renderAttacks(state: CombatState) {
    const present = new Set(state.projectiles.map(shot => shot.id))
    for (const [id, sprite] of this.projectiles) {
      if (!present.has(id)) {
        sprite.destroy()
        this.projectiles.delete(id)
      }
    }
    for (const shot of state.projectiles) {
      let sprite = this.projectiles.get(shot.id)
      if (!sprite) {
        sprite = shot.kind === 'arrow'
          ? this.add.image(shot.x, shot.y, textures.arrow).setDisplaySize(5, 16)
          : this.add.graphics()
        this.projectiles.set(shot.id, sprite.setDepth(4))
      }
      sprite.setPosition(shot.x, shot.y)
      if (shot.kind === 'arrow') sprite.setRotation(Math.atan2(shot.dy, shot.dx) + Math.PI / 2)
    }
  }

  private updateMenu() {
    if (this.countdown !== 0) {
      const message = this.countdown === null ? 'Waiting for party...' : String(this.countdown)
      this.result.setText(message).setVisible(true)
      this.retryButton.setVisible(false)
      return
    }
    const ended = this.outcome !== 'playing'
    const waiting = !ended && !this.localActive
    this.result.setText(waiting ? 'Ready to join?' : this.outcome === 'victory' ? 'Victory!' : 'Party defeated')
      .setVisible(ended || waiting)
    this.retryButton.setText(waiting ? 'Play' : 'Retry').setVisible(!this.arena && (ended || waiting))
  }

  update(time: number) {
    this.boss?.updateMarkers(this.cameras.main)
    for (const hero of this.players.values()) hero.swing?.update(this.time.now)
    for (const shot of this.projectiles.values()) {
      if (shot instanceof Phaser.GameObjects.Graphics) drawPollen(shot, time)
    }
    if (this.localActive) {
      const pulseTexture = textures.pulse[Math.floor(time / 250) % 2]
      for (const pulse of this.pulses.values()) pulse.setTexture(pulseTexture)
    }
    if (this.ownId && time - this.lastPing >= 2000) {
      this.lastPing = time
      this.match.ping()
    }
    const local = this.ownId && this.players.get(this.ownId)
    if (!local || !this.localActive || this.localHp <= 0) return
    // Aim locally every frame. Other players receive the direction at the input rate.
    const aim = this.controls.aimFrom(local.weapon.x, local.weapon.y).normalize()
    aimWeapon(local.weapon, aim.x, aim.y)
    if (this.countdown !== 0 || time - this.lastSend < 50) return
    this.lastSend = time
    const movement = document.hasFocus() ? this.controls.movement() : new Phaser.Math.Vector2()
    const lookX = this.controls.aimFrom(local.body.x, local.body.y).x
    this.match.send({ x: movement.x, y: movement.y, aimX: aim.x, aimY: aim.y, lookX })
  }
}




