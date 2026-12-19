import { useEffect, useRef } from 'react'
import { createGame } from './createGame'

export default function GameView() {
  const containerRef = useRef(null)

  useEffect(() => {
    const game = createGame(containerRef.current)
    return () => game.destroy(true) // shuts down the Phaser game instance, stops the game loop, cleans up Phaser’s scenes and resources, if set to true: removes its canvas from the page.
  }, [])

  return <div className="game-container" ref={containerRef} aria-label="OneBoss arena" />
}
