import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Client } from '@colyseus/sdk'

const server = 'http://localhost:3000'

// Keep the first arrow even after the server removes it on impact.
function watchArena(room) {
  const view = { players: [], firstArrow: null, bossHp: null }
  room.onMessage('players', players => {
    view.players = players
  })
  room.onMessage('combat', combat => {
    view.firstArrow ??= combat.projectiles.find(shot => shot.kind === 'arrow')
    if (combat.projectiles.some(arrow => arrow.x > 400)) view.crossedOldBoundary = true
    view.boss = combat.boss
    view.bossHp = combat.bossHp
    view.bossMaxHp = combat.bossMaxHp
  })
  return view
}

async function waitFor(condition, description) {
  const deadline = Date.now() + 3000
  while (!condition()) {
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${description}`)
    await new Promise(resolve => setTimeout(resolve, 20))
  }
}

test('one archer shot reaches both players and deals 10 damage', async t => {
  const shooter = await new Client(server).create('arena')
  t.after(() => shooter.leave())
  const shooterView = watchArena(shooter)

  const teammate = await new Client(server).joinById(shooter.roomId)
  t.after(() => teammate.leave())
  const teammateView = watchArena(teammate)

  const views = [shooterView, teammateView]
  await waitFor(() => views.every(view => view.players.length === 2 && view.bossHp === view.bossMaxHp && view.bossMaxHp > 0),
    'both players to see the full-health boss')

  // Aim from the bow toward the center of the boss in arena coordinates.
  const player = shooterView.players.find(p => p.id === shooter.sessionId)
  const { left, right, top, bottom } = shooterView.boss
  const dx = (left + right) / 2 - player.grip.x
  const dy = (top + bottom) / 2 - player.grip.y
  const distance = Math.hypot(dx, dy)
  shooter.send('fire', { x: dx / distance, y: dy / distance })

  await waitFor(() => views.every(view => view.firstArrow && view.bossHp === view.bossMaxHp - 10),
    'both players to see the arrow and 10 damage')
  assert.equal(shooterView.firstArrow.id, teammateView.firstArrow.id)
  assert.ok(views.every(view => view.crossedOldBoundary))
})