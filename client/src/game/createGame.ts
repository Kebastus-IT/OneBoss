import Phaser from 'phaser'
import { ArenaScene } from './scenes/ArenaScene'

export function createGame(parent: HTMLElement) {
  return new Phaser.Game({
    type: Phaser.AUTO, // WebGL with fall back to canvas
    parent, // the div (class game-container)
    width: 400, // internal world original size in px
    height: 225,
    pixelArt: true,
    scale: { 
      mode: Phaser.Scale.FIT, // keep proporions, but streach it to the containers size, the parent aka div
      autoCenter: Phaser.Scale.CENTER_BOTH // just center in the parent in both directions
    },
    scene: ArenaScene,
  })
}

