import Phaser from 'phaser'

export class GameInput {
  private abilityKey: Phaser.Input.Keyboard.Key
  private previous: Phaser.Input.Keyboard.Key
  private next: Phaser.Input.Keyboard.Key
  private keys: { W: Phaser.Input.Keyboard.Key, A: Phaser.Input.Keyboard.Key, S: Phaser.Input.Keyboard.Key, D: Phaser.Input.Keyboard.Key }

  constructor(private scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D') as typeof this.keys
    this.abilityKey = scene.input.keyboard!.addKey('Q')
    this.previous = scene.input.keyboard!.addKey('LEFT')
    this.next = scene.input.keyboard!.addKey('RIGHT')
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

  abilityPressed() {
    return Phaser.Input.Keyboard.JustDown(this.abilityKey)
  }

  spectateDirection() {
    const previous = Phaser.Input.Keyboard.JustDown(this.previous)
    const next = Phaser.Input.Keyboard.JustDown(this.next)
    return Number(next) - Number(previous)
  }

  cursorWorld() {
    return this.scene.input.activePointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2
  }

  aimFrom(x: number, y: number) {
    const cursor = this.cursorWorld()
    return new Phaser.Math.Vector2(cursor.x - x, cursor.y - y)
  }
}
