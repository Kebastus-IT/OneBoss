import Phaser from 'phaser';
import roomUrl from './assets/arena/oneboss_room_art_v1_sheet.png';
import archerUrl from './assets/archer/oneboss_archer_down_test_sheet.png';

const textures = { room: 'room', archer: 'archer' }

// The archer's position is its foot point in the 400 × 225 world.
const ARCHER_SPAWN = { x: 200, y: 170 }

// we used a class as phaser also provides Phaser.Scene as a class.
export class ArenaScene extends Phaser.Scene {
  constructor() {
    super('arena') // this is a part in Phaser.Scene, so we give it 'arena' as a key.
  }

  preload() {
    // load image using roomUrl and remember it as textures.room aka 'room'
    this.load.image(textures.room, roomUrl)
    this.load.image(textures.archer, archerUrl)
  }

  create() {
    // here we used the saved texture instead of using the path.
    this.add.image(0, 0, textures.room).setOrigin(0).setDisplaySize(400, 225)
    this.add.image(ARCHER_SPAWN.x, ARCHER_SPAWN.y, textures.archer)
      .setOrigin(0.5, 1)
      .setDisplaySize(32, 32)
  }
}
