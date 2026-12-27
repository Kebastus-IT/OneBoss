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
import { DEFEAT_MS } from '../rendering/BossDefeat'
import { CombatMeters } from '../rendering/CombatMeters'
import { ArenaAudio } from '../audio/ArenaAudio'
import { MatchClient, type ArenaEntry, type ArenaResult, type Player, type CombatState } from '../network/MatchClient'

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
    damage: Phaser.GameObjects.Text
    heal: Phaser.GameObjects.Text
    label: Phaser.GameObjects.Text
    alive: boolean
    player: Player
    swing?: SwordSwing
  }>()
  private projectiles = new Map<string, Phaser.GameObjects.Image | Phaser.GameObjects.Graphics>()
  private pulses = new Map<string, Phaser.GameObjects.Image>()
  private localPlayer?: Player
  private shields!: Phaser.GameObjects.Graphics
  private groves!: Phaser.GameObjects.Graphics
  private boss?: BossPreview
  private localHp = 100
  private localActive = true
  private meters!: CombatMeters
  private audio!: ArenaAudio
  private result!: Phaser.GameObjects.Text
  private retryButton!: Phaser.GameObjects.Text
  private outcome: CombatState['outcome'] = 'playing'
  private countdown: number | null = null
  private runId = 0
  private halo!: Phaser.GameObjects.Ellipse
  private status!: Phaser.GameObjects.Text
  private spectating!: Phaser.GameObjects.Text
  private followedId?: string
  private ownId?: string
  private lastSend = 0
  private lastPing = 0
  private pingMs?: number
  private stopped = false
  private stoppedForMenu = false

  constructor(
    private readonly arena: ArenaEntry | undefined,
    private readonly isMenuOpen: () => boolean,
    private readonly onResult: (result: ArenaResult | null) => void,
  ) {
    super('arena')
  }

  preload() {
    BossPreview.preload(this)
    ArenaAudio.preload(this)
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
    this.localPlayer = undefined
    this.shields = this.add.graphics().setDepth(4)
    this.groves = this.add.graphics().setDepth(1)
    this.localHp = 100
    this.localActive = true
    this.outcome = 'playing'
    this.countdown = null
    this.runId = 0
    this.ownId = undefined
    this.followedId = undefined
    this.stopped = false
    this.stoppedForMenu = false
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
    this.spectating = this.add.text(200, 6, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffdc7c', backgroundColor: '#202028',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100).setVisible(false)
    this.meters = new CombatMeters(this)
    this.audio = new ArenaAudio(this.sound)
    this.result = this.add.text(200, 95, '', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff', backgroundColor: '#202028',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100).setVisible(false)
    this.retryButton = this.add.text(200, 125, 'Retry', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffffff', backgroundColor: '#74452d', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100).setVisible(false).setInteractive({ useHandCursor: true })
    this.retryButton.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation()
      if (!this.isMenuOpen() && !this.localActive && this.outcome === 'playing') this.match.retry(this.runId)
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
      this.audio.stop()
      this.match.close()
    }
    this.events.once('shutdown', disconnect)
    this.events.once('destroy', disconnect)
    void this.match.connect(
      (players, ownId) => { if (!this.stopped) this.renderPlayers(players, ownId) },
      () => {
        if (this.stopped) return
        this.audio.stop()
        this.meters.showAbility()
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
    this.localPlayer = localPlayer
    if (localPlayer) {
      this.localHp = localPlayer.hp
      this.localActive = localPlayer.active
    }
    this.updateMenu()
    // Keep the waiting player's last view still until they choose to join.
    if (!this.localActive) {
      this.spectating.setVisible(false)
      this.halo.setVisible(false)
      return
    }
    const present = new Set(players.map(player => player.id))
    for (const [id, hero] of this.players) {
      if (!present.has(id)) {
        hero.body.destroy()
        hero.weapon.destroy()
        hero.damage.destroy()
        hero.heal.destroy()
        hero.label.destroy()
        hero.swing?.destroy()
        this.players.delete(id)
      }
    }
    this.meters.showPlayers(players, ownId)
    this.shields.clear()
    for (const [index, player] of players.entries()) {
      let hero = this.players.get(player.id)
      if (!hero) {
        // The exports anchor every pose at the bottom center of the 32px frame.
        const body = this.add.sprite(player.x, player.y, 'archer-idle-right').setOrigin(0.5, 1).setDepth(2)
        const damage = this.add.text(0, 0, '', {
          fontFamily: 'monospace', fontSize: '12px', color: '#ff6565', stroke: '#24151c', strokeThickness: 3,
        }).setOrigin(0.5, 1).setDepth(7).setVisible(false)
        const heal = this.add.text(0, 0, '', {
          fontFamily: 'monospace', fontSize: '11px', color: '#9effbd', stroke: '#24151c', strokeThickness: 3,
        }).setOrigin(0.5, 1).setDepth(7).setVisible(false)
        const label = this.add.text(0, 0, player.username || `${player.hero} ${index + 1}`, {
          fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', stroke: '#24151c', strokeThickness: 2,
        }).setOrigin(0.5, 0).setDepth(8)
        hero = { body, damage, heal, label, player, alive: false, weapon: createWeapon(this, player.hero) }
        if (player.hero === 'warrior') hero.swing = new SwordSwing(this)
        this.players.set(player.id, hero)
      }
      hero.player = player
      hero.alive = player.active && player.hp > 0
      hero.label.setPosition(Math.round(player.x), Math.round(player.y) + 9)
        .setVisible(player.active).setAlpha(hero.alive ? 1 : 0.55)
      updateHero(hero.body, player)
      // Keep the amount readable even when the fist covers the hero.
      hero.damage.setVisible(player.active && !!player.hit)
      if (player.hit) {
        hero.damage.setText(`-${player.hit.damage}`)
          .setPosition(player.x, player.y - 54 + player.hit.remainingMs / 40)
      }
      hero.heal.setVisible(hero.alive && !!player.heal)
      if (hero.alive && player.heal) {
        hero.heal.setText(`+${player.heal.amount}`)
          .setPosition(player.x + (player.hit ? 18 : 0), player.y - 52 + player.heal.remainingMs / 40)
        this.shields.fillStyle(0x9effd5).fillRect(player.x - 4, player.y - 38, 9, 3)
        this.shields.fillRect(player.x - 1, player.y - 41, 3, 9)
      }
      if (player.active && player.shieldMs > 0) {
        this.shields.fillStyle(0x79cfff, 0.12).fillCircle(player.x, player.y - 16, 21)
        this.shields.lineStyle(2, 0x9deaff, 0.9).strokeCircle(player.x, player.y - 16, 21)
      }
      hero.swing?.sync(player, this.time.now)
      hero.weapon.setPosition(player.grip.x, player.grip.y).setVisible(hero.alive && !player.swing)
      if (player.id !== ownId) aimWeapon(hero.weapon, player.aimX, player.aimY)
    }
    if (this.outcome !== 'victory') this.followPlayer()
    const name = localPlayer?.username ? `${localPlayer.username} | ` : ''
    const ping = this.pingMs === undefined ? '--' : `${this.pingMs} ms`
    this.status.setText(`${name}players: ${players.length} | ping: ${ping}`)
  }

  private followPlayer(direction = 0) {
    const living = [...this.players].filter(([, hero]) => hero.alive)
    const watching = this.localHp <= 0 && living.length > 0
    let id = this.ownId
    if (watching) {
      const current = living.findIndex(([id]) => id === this.followedId)
      const index = current < 0 ? 0 : (current + direction + living.length) % living.length
      id = living[index][0]
    }
    const hero = id && this.players.get(id)
    if (!hero) return
    if (id !== this.followedId) {
      this.cameras.main.startFollow(hero.body, true, 1, 1, 0, 40)
      this.followedId = id
    }
    this.halo.setPosition(hero.body.x, hero.body.y - 2).setVisible(hero.alive)
    this.spectating.setVisible(watching)
    if (watching) {
      const keys = living.length > 1 ? '  ← →' : ''
      this.spectating.setText(`Watching ${hero.label.text}${keys}`)
    }
  }

  private fire(pointer: Phaser.Input.Pointer) {
    if (this.isMenuOpen() || !pointer.leftButtonDown()) return
    if (this.countdown !== 0 || this.outcome !== 'playing' || !this.localActive || this.localHp <= 0) return
    const local = this.ownId && this.players.get(this.ownId)
    if (!local) return
    const aim = this.controls.aimFrom(local.weapon.x, local.weapon.y).normalize()
    this.match.fire(aim.x, aim.y)
  }

  private changeOutcome(state: CombatState) {
    if (state.outcome === 'playing') {
      // The new player snapshot arrives before the new run's combat snapshot.
      if (this.localActive) this.followPlayer()
      this.onResult(null)
      return
    }

    const result = { outcome: state.outcome, retry: () => this.match.retry(state.runId) }
    if (state.outcome === 'defeat' || !this.localActive) {
      this.onResult(result)
      return
    }

    // The fight has ended. Let everyone see the wall collapse, even from the far end.
    this.boss?.startDefeat(this.time.now)
    this.spectating.setVisible(false)
    this.followedId = undefined
    const camera = this.cameras.main
    camera.stopFollow()
    camera.pan((state.boss.left + state.boss.right) / 2, state.boss.bottom, 300, 'Sine.easeInOut')
    this.time.delayedCall(DEFEAT_MS, () => {
      if (this.outcome === 'victory' && this.runId === state.runId) this.onResult(result)
    })
  }

  private renderCombat(state: CombatState) {
    this.countdown = state.countdown
    if (this.localActive) {
      this.boss ??= new BossPreview(this, state.boss, !this.arena && import.meta.env.DEV)
    }
    const listener = this.followedId && this.players.get(this.followedId)
    if (this.outcome !== state.outcome) this.changeOutcome(state)
    this.outcome = state.outcome
    this.runId = state.runId
    this.updateMenu()
    const playing = this.countdown === 0 && this.outcome === 'playing'
    this.meters.showAbility(playing ? this.localPlayer : undefined)
    if (!this.localActive) return
    if (listener) this.audio.sync(state, listener.player, this.time.now)
    this.renderGroves(state.groves)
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
        sprite = this.add.image(pulse.x, pulse.y, textures.pulse[0]).setDisplaySize(8, 8).setDepth(6)
        this.pulses.set(pulse.id, sprite)
      }
      sprite.setPosition(pulse.x, pulse.y)
    }
    if (state.outcome !== 'victory') {
      this.boss?.showAttack(state.attack, this.time.now)
      if (listener) this.boss?.warnAboutPellets(this.cameras.main, listener.body, state.pulses)
    }
    this.meters.showBoss(state)
  }

  private renderGroves(groves: CombatState['groves']) {
    this.groves.clear()
    for (const { x, y, radius, remainingMs } of groves) {
      const fade = Math.min(1, remainingMs / 500)
      this.groves.fillStyle(0x36db97, 0.18 * fade).fillCircle(x, y, radius)
      this.groves.lineStyle(2, 0x83ffce, 0.9 * fade).strokeCircle(x, y, radius)
      this.groves.fillStyle(0x83ffce, 0.8 * fade).fillRect(x - 6, y - 2, 12, 4)
      this.groves.fillRect(x - 2, y - 6, 4, 12)
    }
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
    const waiting = this.outcome === 'playing' && !this.localActive
    this.result.setText('Ready to join?').setVisible(waiting)
    this.retryButton.setText('Play').setVisible(!this.arena && waiting)
  }

  update(time: number) {
    this.boss?.updateDefeat(this.time.now)
    this.boss?.updateMarkers(this.cameras.main)
    const abilityPressed = this.controls.abilityPressed()
    const direction = this.controls.spectateDirection()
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
    if (!local || !this.localActive || this.outcome !== 'playing') return
    if (this.localHp <= 0) {
      if (direction && !this.isMenuOpen()) this.followPlayer(direction)
      return
    }
    // Release held movement once, then keep rendering the fight without sending actions.
    if (this.isMenuOpen()) {
      if (!this.stoppedForMenu && this.countdown === 0 && this.outcome === 'playing') {
        this.match.send({ x: 0, y: 0, aimX: 0, aimY: 0, lookX: 0 })
        this.stoppedForMenu = true
      }
      return
    }
    this.stoppedForMenu = false

    // Aim locally every frame. Other players receive the direction at the input rate.
    const aim = this.controls.aimFrom(local.weapon.x, local.weapon.y).normalize()
    if (abilityPressed && this.countdown === 0 && this.outcome === 'playing' && document.hasFocus()) {
      const player = this.localPlayer
      if (player?.abilityCooldownMs === 0) {
        if (player.hero === 'warrior') this.match.shield()
        if (player.hero === 'archer') this.match.arrowVolley(aim.x, aim.y)
        if (player.hero === 'druid') {
          const target = this.controls.cursorWorld()
          this.match.grove(target.x, target.y)
        }
      }
    }
    aimWeapon(local.weapon, aim.x, aim.y)
    if (this.countdown !== 0 || time - this.lastSend < 50) return
    this.lastSend = time
    const movement = document.hasFocus() ? this.controls.movement() : new Phaser.Math.Vector2()
    const lookX = this.controls.aimFrom(local.body.x, local.body.y).x
    this.match.send({ x: movement.x, y: movement.y, aimX: aim.x, aimY: aim.y, lookX })
  }
}




