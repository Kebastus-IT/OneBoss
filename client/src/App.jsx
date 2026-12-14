import { useState } from 'react'
import GameView from './game/GameView.jsx'
import './App.css'

function App() {
  const [playing, setPlaying] = useState(false)

  return (
    <main>
      <h1>OneBoss</h1>
      {playing ? (
        <>
          <button type="button" onClick={() => setPlaying(false)}>Leave game</button>
          <GameView />
        </>
      ) : (
        <button type="button" onClick={() => setPlaying(true)}>Play</button>
      )}
    </main>
  )
}

export default App
