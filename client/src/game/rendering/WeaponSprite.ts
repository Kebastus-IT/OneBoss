import type Phaser from 'phaser'
import type { Player } from '../network/MatchClient'
import shortbow from '../assets/weapons/shortbow.png'
import sword from '../assets/weapons/sword.png'
import scepter from '../assets/weapons/bloom-scepter.png'

// The exports point up. Each pivot is the center of the grip pixel in the image.
const weapons = {
  archer: { url: shortbow, gripX: 10.5, gripY: 4.5 },
  warrior: { url: sword, gripX: 5.5, gripY: 22.5 },
  druid: { url: scepter, gripX: 8.5, gripY: 20.5 },
}

export function preloadWeapons(scene: Phaser.Scene) {
  for (const [hero, weapon] of Object.entries(weapons)) {
    scene.load.image(`${hero}-weapon`, weapon.url)
  }
}

export function createWeapon(scene: Phaser.Scene, hero: Player['hero']) {
  const { gripX, gripY } = weapons[hero]
  const image = scene.add.image(0, 0, `${hero}-weapon`)
  return image.setOrigin(gripX / image.width, gripY / image.height)
}

export function aimWeapon(image: Phaser.GameObjects.Image, x: number, y: number) {
  if (x === 0 && y === 0) return
  image.setRotation(Math.atan2(y, x) + Math.PI / 2)
  // Draw upward-pointing weapons behind the head.
  image.setDepth(y < 0 ? 1 : 3)
}