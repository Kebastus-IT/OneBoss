import { Client, type Room } from '@colyseus/sdk'
import { GAME_SERVER_URL } from '../../lib/gameServer.js'

export type ArenaEntry = { arenaId: string, ticket: string }
export type Player = {
  id: string
  username?: string
  hero: 'archer' | 'warrior' | 'druid'
  x: number
  y: number
  facing: 'left' | 'right'
  moving: boolean
  hp: number
  maxHp: number
  abilityCooldownMs: number
  abilityCooldownTotalMs: number
  shieldMs: number
  heal: { amount: number, remainingMs: number } | null
  hit: { damage: number, remainingMs: number } | null
  active: boolean
  grip: { x: number, y: number }
  swing: { angle: number, reach: number, elapsed: number } | null
  aimX: number
  aimY: number
}
type MovingObject = { id: string, x: number, y: number, dx: number, dy: number }
export type Projectile = MovingObject & { kind: 'arrow' | 'pollen' }
type AttackZone = { x: number, width: number, top: number, bottom: number }
export type SlamLane = AttackZone & { hand: 'left' | 'right', y: number }
type BossAttack = {
  phase: 'warning' | 'windup' | 'impact' | 'recovery'
  progress: number
  elapsedMs: number
  leadMs: number
} & (
  | { kind: 'slam', target: SlamLane[] }
  | { kind: 'bite', target: AttackZone }
)

export type SoundEvent = {
  id: number
  key: 'bow_loose' | 'arrow_hit' | 'sword_cut' | 'sword_hit' | 'player_hurt' | 'player_fall' | 'bloom_heal' | 'pellet_fire'
  x: number
}

export type CombatState = {
  sounds: SoundEvent[]
  countdown: number | null
  projectiles: Projectile[]
  pulses: MovingObject[]
  groves: { x: number, y: number, radius: number, remainingMs: number }[]
  bossHp: number
  bossMaxHp: number
  boss: { left: number, right: number, top: number, bottom: number }
  attack: BossAttack | null
  outcome: 'playing' | 'victory' | 'defeat'
  runId: number
}
export type ArenaResult = { outcome: 'victory' | 'defeat', retry: () => void }
export type PlayerInput = { x: number, y: number, aimX: number, aimY: number, lookX: number }

export class MatchClient {
  private room?: Room
  private closed = false

  constructor(private readonly arena?: ArenaEntry) {}

  async connect(onPlayers: (players: Player[], ownId: string) => void, onDisconnect: () => void, onPing: (milliseconds: number) => void, onCombat: (state: CombatState) => void) {
    const client = new Client(GAME_SERVER_URL)
    const room = this.arena
      ? await client.joinById(this.arena.arenaId, { ticket: this.arena.ticket })
      : await client.joinOrCreate('arena')
    if (this.closed) {
      await room.leave()
      return
    }
    // Party reconnects use a fresh ticket from the lobby.
    if (this.arena) room.reconnection.enabled = false
    this.room = room
    room.onMessage('players', (players: Player[]) => onPlayers(players, room.sessionId))
    room.onMessage('combat', (state: CombatState) => onCombat(state))
    room.onMessage('pong', (sentAt: number) => onPing(Math.max(0, Math.round(performance.now() - sentAt))))
    room.onLeave(() => { if (!this.closed) onDisconnect() })
  }

  grove(x: number, y: number) {
    this.room?.send('grove', { x, y })
  }

  shield() {
    this.room?.send('shield')
  }

  arrowVolley(x: number, y: number) {
    this.room?.send('arrowVolley', { x, y })
  }

  fire(x: number, y: number) {
    this.room?.send('fire', { x, y })
  }

  retry(runId: number) {
    this.room?.send('retry', runId)
  }

  ping() {
    this.room?.send('ping', performance.now())
  }

  send(input: PlayerInput) {
    this.room?.send('input', input)
  }

  close() {
    this.closed = true
    void this.room?.leave()
  }
}



