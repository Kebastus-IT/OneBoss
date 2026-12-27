import type Phaser from 'phaser'
import type { Player } from '../network/MatchClient'

const images = import.meta.glob<string>('../assets/heroes/*.png', {
  eager: true, query: '?url', import: 'default',
})

// Each walk sheet has six 32px frames. The export manifests give each frame's hold time.
const walkTimings = {
  archer: [80, 70, 70, 80, 70, 70],
  warrior: [90, 80, 70, 90, 80, 70],
  druid: [80, 70, 70, 80, 70, 70],
}

export function preloadHeroes(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(images)) {
    const key = path.split('/').pop()!.replace('.png', '')
    if (key.includes('-walk-')) {
      scene.load.spritesheet(key, url, { frameWidth: 32, frameHeight: 32 })
    } else {
      scene.load.image(key, url)
    }
  }
}

export function createWalkAnimations(scene: Phaser.Scene) {
  for (const [hero, timings] of Object.entries(walkTimings)) {
    for (const side of ['left', 'right']) {
      const key = `${hero}-walk-${side}`
      if (scene.anims.exists(key)) continue
      scene.anims.create({
        key,
        frames: timings.map((duration, frame) => ({ key, frame, duration })),
        repeat: -1,
      })
    }
  }
}

export function updateHero(sprite: Phaser.GameObjects.Sprite, player: Player) {
  const { hero, facing, moving } = player
  const down = player.hp <= 0
  // Lay the idle pose on its side, keeping the fallen hero on the floor.
  sprite.setPosition(player.x, down ? player.y - 8 : player.y)
    .setOrigin(0.5, down ? 0.5 : 1)
    .setAngle(down ? (facing === 'left' ? -90 : 90) : 0)
    .setVisible(player.active)
    .setAlpha(down ? 0.55 : 1)

  // Three red flashes follow the server's hit window, even when a hero stands still.
  if (player.hit && Math.ceil(player.hit.remainingMs / 100) % 2 === 0) {
    sprite.setTint(0xff4545)
  } else if (player.heal) {
    sprite.setTint(0x99ffbe)
  } else {
    sprite.clearTint()
  }

  if (moving && !down) {
    // Keep the current animation running across server updates.
    sprite.setFlipX(false).play(`${hero}-walk-${facing}`, true)
  } else {
    // The warrior and druid each have one idle pose facing right.
    const idle = hero === 'archer' ? `archer-idle-${facing}` : `${hero}-idle`
    sprite.stop().setTexture(idle).setFlipX(hero !== 'archer' && facing === 'left')
  }
}