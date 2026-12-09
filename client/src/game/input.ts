import Phaser from 'phaser'

export class GameInput {
  private keys: { W: Phaser.Input.Keyboard.Key, A: Phaser.Input.Keyboard.Key, S: Phaser.Input.Keyboard.Key, D: Phaser.Input.Keyboard.Key }

  constructor(private scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D') as typeof this.keys
  }

  movement() {
    // this is smart ass shit, this.keys.[].isDown returns either true or false
    // Number(true) = 1, Number(false) = 0. so if we press D its positive 1,
    // A is negative (as in the calc), but if we press both or none it's
    // 0 - 0 = 0 or 1 - 1 = 0.
    const x = Number(this.keys.D.isDown) - Number(this.keys.A.isDown)
    const y = Number(this.keys.S.isDown) - Number(this.keys.W.isDown)
    return new Phaser.Math.Vector2(x, y).normalize() // vector to return x and y values together
    // normalize so the diagonal speed won't overlap.
  }

  aimFrom(x: number, y: number) {
    const pointer = this.scene.input.activePointer
    const worldPoint = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2
    // camera is the the whole world, we use it to decide where the pointer(cursor) is on.
    return new Phaser.Math.Vector2(worldPoint.x - x, worldPoint.y - y)
    // worldPoint.[] is where the cursor, [] by itself is where the archer.
    // using that we can get the points from the archer towards the pointer.
  }
}
