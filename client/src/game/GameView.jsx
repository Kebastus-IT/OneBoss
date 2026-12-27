import { useEffect, useRef } from 'react'
import { createGame } from './createGame'

export default function GameView({ arena, isMenuOpen, onResult, volume }) {
  const gameRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    const game = createGame(containerRef.current, arena, isMenuOpen, onResult)
    gameRef.current = game
    return () => {
      gameRef.current = null
      game.destroy(true)
    }
  }, [arena, isMenuOpen, onResult])

  // Change the master gain without restarting the game or reconnecting to the room.
  useEffect(() => {
    gameRef.current.sound.setVolume(volume)
  }, [volume, arena, isMenuOpen, onResult])

  return <div className="game-container" ref={containerRef} aria-label="OneBoss arena" />
}
