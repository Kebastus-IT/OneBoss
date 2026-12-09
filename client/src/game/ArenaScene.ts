import Phaser from 'phaser'
import roomUrl from './assets/arena/oneboss_room_art_v1_sheet.png'
import downUrl from './assets/archer/oneboss_archer_down_test_sheet.png'
import upUrl from './assets/archer/oneboss_archer_up_test_sheet.png'
import leftUrl from './assets/archer/oneboss_archer_left_test_sheet.png'
import rightUrl from './assets/archer/oneboss_archer_right_test_sheet.png'
import { GameInput } from './input'

const textures = {
  room: 'room',
  archer: { down: 'archer-down', up: 'archer-up', left: 'archer-left', right: 'archer-right' },
}

// The spawn position is the archer's foot point in the 400 × 225 world.
const ARCHER_SPAWN = { x: 200, y: 170 }
const SPEED = 80 // world pixels per second
// The small foot hitbox stays inside the floor rectangle.
const FLOOR = { left: 0, right: 400, top: 68, bottom: 225 }
const FOOT = { halfWidth: 5, height: 4 }

export class ArenaScene extends Phaser.Scene {
  // "!"" means promise it'll be assgined before I use it, but not in the constructor
  // : typescript uses it to tell what type it'll be.
  private controls!: GameInput // input reader
  private archer!: Phaser.GameObjects.Image // the image (texture) we use for phaser 
  private halo!: Phaser.GameObjects.Ellipse // the halo ring under the archer

  constructor() {
    super('arena') // The key identifies this scene to Phaser.
  }

  preload() {
    this.load.image(textures.room, roomUrl)
    this.load.image(textures.archer.down, downUrl)
    this.load.image(textures.archer.up, upUrl)
    this.load.image(textures.archer.left, leftUrl)
    this.load.image(textures.archer.right, rightUrl)
  }

  create() {
    this.add.image(0, 0, textures.room).setOrigin(0).setDisplaySize(400, 225)
    this.halo = this.add.ellipse(ARCHER_SPAWN.x, ARCHER_SPAWN.y - 2, 22, 8, 0xffef94, 0.5)
    this.archer = this.add.image(ARCHER_SPAWN.x, ARCHER_SPAWN.y, textures.archer.down)
      .setOrigin(0.5, 1)
      .setDisplaySize(32, 32)
    this.controls = new GameInput(this) // creates the GameInput instance so it can connect to the arena, and use the positions for it's calculations. the "this" is the current arena
  }

  update(_time: number, delta: number) {
    const movement = this.controls.movement()
    const distance = SPEED * delta / 1000
    this.archer.x = Phaser.Math.Clamp(this.archer.x + movement.x * distance, FLOOR.left + FOOT.halfWidth, FLOOR.right - FOOT.halfWidth)
    this.archer.y = Phaser.Math.Clamp(this.archer.y + movement.y * distance, FLOOR.top + FOOT.height, FLOOR.bottom)
    this.halo.setPosition(this.archer.x, this.archer.y - 2)

    // Aim from the archer's center; the larger axis selects one of four poses.
    const aim = this.controls.aimFrom(this.archer.x, this.archer.y - 16)
    if (aim.lengthSq() > 0) {
      const facing = Math.abs(aim.x) > Math.abs(aim.y)
        ? (aim.x > 0 ? 'right' : 'left')
        : (aim.y > 0 ? 'down' : 'up')
      this.archer.setTexture(textures.archer[facing])
    }
  }
}
