import { useEffect, useState } from 'react'

/*
  Widths of Tiny5 text at 8 px, in art pixels (one font pixel is one art pixel), for parts that
  are sized by their text: a button as wide as a nickname, a tooltip only when a nickname is cut.
  The font is declared in LobbyKit.css; widths are only right once it has loaded (useTiny5).
*/
const FONT = "8px 'Tiny5'"
let context = null

export function textWidth(text) {
  context ??= document.createElement('canvas').getContext('2d')
  context.font = FONT
  return Math.ceil(context.measureText(text).width)
}

// true once Tiny5 can be measured
export function useTiny5() {
  const [ready, setReady] = useState(() => document.fonts.check(FONT))
  useEffect(() => {
    if (ready) return
    let alive = true
    document.fonts.load(FONT).then(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [ready])
  return ready
}
