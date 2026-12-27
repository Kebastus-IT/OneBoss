import { useEffect, useRef } from 'react'
import { createGame } from './createGame'

export default function GameView({ arena, isMenuOpen, onResult }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const game = createGame(containerRef.current, arena, isMenuOpen, onResult)
    return () => game.destroy(true) // shuts down the Phaser game instance, stops the game loop, cleans up Phaser’s scenes and resources, if set to true: removes its canvas from the page.
  }, [arena, isMenuOpen, onResult])

  return <div className="game-container" ref={containerRef} aria-label="OneBoss arena" />
}
