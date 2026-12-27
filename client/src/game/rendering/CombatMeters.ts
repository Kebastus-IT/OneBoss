import type Phaser from 'phaser'
import type { CombatState, Player } from '../network/MatchClient'

function drawHealth(
  graphics: Phaser.GameObjects.Graphics,
  centerX: number, top: number, width: number, hp: number, maxHp: number, color: number,
) {
  const x = Math.round(centerX - width / 2)
  const y = Math.round(top)
  const fraction = Math.max(0, Math.min(1, hp / maxHp))
  const fill = Math.round((width - 2) * fraction)

  graphics.fillStyle(0x15151e).fillRect(x, y, width, 5)
  graphics.fillStyle(0x49333b).fillRect(x + 1, y + 1, width - 2, 3)
  if (fill > 0) graphics.fillStyle(color).fillRect(x + 1, y + 1, fill, 3)
}

export class CombatMeters {
  private playerBars: Phaser.GameObjects.Graphics
  private bossBar: Phaser.GameObjects.Graphics
  private ring: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene) {
    // The boss bar sits behind the jaw. Player bars stay readable over a falling fist.
    this.bossBar = scene.add.graphics()
    this.playerBars = scene.add.graphics().setDepth(8)

    this.ring = scene.add.graphics().setDepth(8).setVisible(false)
  }

  showPlayers(players: Player[], ownId: string) {
    this.playerBars.clear()
    for (const player of players) {
      if (!player.active) continue
      const color = player.id === ownId ? 0x85e792 : 0x6fdbd4
      drawHealth(this.playerBars, player.x, player.y + 3, 32, player.hp, player.maxHp, color)
    }
  }

  showBoss(state: CombatState) {
    this.bossBar.clear()
    if (state.outcome === 'victory') return
    const { left, right, bottom } = state.boss
    drawHealth(this.bossBar, (left + right) / 2, bottom + 3, 116, state.bossHp, state.bossMaxHp, 0xff6664)
  }

  showAbility(player?: Player) {
    const visible = !!player?.active && player.hp > 0
    this.ring.setVisible(visible)
    if (!visible) return

    // The 32px hero sprite is anchored at the center of its feet.
    this.ring.setPosition(Math.round(player.x) + 16, Math.round(player.y) - 32)
    const ready = player.abilityCooldownMs === 0
    const charge = Math.max(0, Math.min(1, 1 - player.abilityCooldownMs / player.abilityCooldownTotalMs))
    const start = -Math.PI / 2
    this.ring.clear()
    this.ring.fillStyle(0x15151e, 0.94).fillCircle(0, 0, 6)
    if (player.shieldMs > 0) this.ring.fillStyle(0x2d6090).fillCircle(0, 0, 3)
    this.ring.lineStyle(2, 0x4b4b58).strokeCircle(0, 0, 4)
    if (ready) {
      this.ring.lineStyle(2, 0xffdc7c).strokeCircle(0, 0, 4)
    } else if (charge > 0) {
      this.ring.lineStyle(2, 0x76d8ff).beginPath()
        .arc(0, 0, 4, start, start + charge * 2 * Math.PI).strokePath()
    }
  }
}