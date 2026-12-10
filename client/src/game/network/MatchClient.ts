import { Client, type Room } from '@colyseus/sdk'

export type Player = { id: string, x: number, y: number, facing: 'up' | 'down' | 'left' | 'right', hp: number, active: boolean }
export type Arrow = { id: string, x: number, y: number, dx: number, dy: number }
export type CombatState = { arrows: Arrow[], bossHp: number, pulses: Arrow[], slamElapsed: number | null, outcome: 'playing' | 'victory' | 'defeat', runId: number }
export type PlayerInput = { x: number, y: number, aimX: number, aimY: number }

export class MatchClient {
  private room?: Room
  private closed = false

  async connect(onPlayers: (players: Player[], ownId: string) => void, onDisconnect: () => void, onPing: (milliseconds: number) => void, onCombat: (state: CombatState) => void) {
    const address = import.meta.env.VITE_GAME_SERVER_URL || `${window.location.protocol}//${window.location.hostname}:3000`
    const room = await new Client(address).joinOrCreate('arena')
    if (this.closed) {
      await room.leave()
      return
    }
    this.room = room
    room.onMessage('players', (players: Player[]) => onPlayers(players, room.sessionId))
    room.onMessage('combat', (state: CombatState) => onCombat(state))
    room.onMessage('pong', (sentAt: number) => onPing(Math.max(0, Math.round(performance.now() - sentAt))))
    room.onLeave(() => { if (!this.closed) onDisconnect() })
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



