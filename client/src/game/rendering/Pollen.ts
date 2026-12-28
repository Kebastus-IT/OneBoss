import type Phaser from 'phaser'

// Three grains share a single projectile. Each pose gives their offsets from its center.
const poses = [
  [[-5, -5], [5, 0], [-5, 5]],
  [[-5, -6], [5, 0], [-5, 6]],
  [[-4, -6], [5, 1], [-6, 5]],
  [[-3, -5], [4, 2], [-6, 4]],
  [[-2, -5], [4, 3], [-6, 3]],
  [[-2, -6], [5, 3], [-6, 2]],
  [[-1, -6], [5, 3], [-5, 2]],
  [[0, -6], [5, 3], [-5, 1]],
  [[1, -5], [5, 4], [-5, 0]],
  [[2, -4], [4, 5], [-5, -1]],
  [[3, -3], [3, 6], [-5, -2]],
  [[4, -2], [2, 6], [-5, -3]],
]

export function drawPollen(graphics: Phaser.GameObjects.Graphics, time: number) {
  const pose = poses[Math.floor(time / 80) % poses.length]
  graphics.clear()
  for (const [x, y] of pose) {
    graphics.fillStyle(0xd77b22).fillRect(x - 2, y - 1, 5, 3).fillRect(x - 1, y - 2, 3, 5)
    graphics.fillStyle(0xffc74a).fillRect(x - 1, y - 1, 3, 3)
    graphics.fillStyle(0xfff6bf).fillRect(x - 1, y - 1, 2, 2)
  }
}