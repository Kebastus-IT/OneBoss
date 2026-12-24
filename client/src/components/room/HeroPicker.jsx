import { useState } from 'react'
import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import { HEROES, PIPS, ROOM } from './roomUi.js'

const R = ROOM

// HP or SPEED with its pips: filled ones in its colour, the rest off
function Pips({ word, place, pip, count }) {
  return (
    <>
      <KitSprite sheet={ROOM_TEXT} id={word} at={place.word} />
      {Array.from({ length: PIPS }, (_, i) => (
        <KitSprite key={i} sheet={ROOM_KIT} id={i < count ? pip : 'pip_off'} at={[place.pips[0] + i * R.pipStep, place.pips[1]]} />
      ))}
    </>
  )
}

/*
  CHOOSE YOUR HERO: three portraits to pick from (radio buttons), and what the hero does:
  the one pointed at or focused, else the one picked, else the first.
  locked: Ready or in a fight, so the hero cannot change; the others fade.
*/
export default function HeroPicker({ roomKit, picked, locked, onPick }) {
  const [looking, setLooking] = useState(null)
  const shown = HEROES.find((h) => h.id === (looking ?? picked)) ?? HEROES[0]
  const size = R.heroFrameSize

  return (
    <>
      <KitSprite sheet={ROOM_TEXT} id="txt_choose_hero" at={R.heroesTitle} />
      <div className="room-heroes" role="radiogroup" aria-label="Choose your hero" aria-disabled={locked || undefined}>
        {HEROES.map((hero, i) => {
          const x = R.heroFrames[i]
          const isPicked = picked === hero.id
          const name = ROOM_TEXT.sprites[hero.word].rect
          return (
            <button
              key={hero.id}
              type="button"
              role="radio"
              aria-checked={isPicked}
              aria-disabled={locked || undefined}
              className={`kit-box room-hero${isPicked ? ' is-picked' : ''}${locked && !isPicked ? ' is-faded' : ''}`}
              style={stripStyle(roomKit, ['party_row', 'party_row_you'], [x, R.heroFrameY, size, size], ROOM_KIT.sprites)}
              onClick={() => !locked && onPick(hero.id)}
              onMouseEnter={() => setLooking(hero.id)}
              onMouseLeave={() => setLooking(null)}
              onFocus={() => setLooking(hero.id)}
              onBlur={() => setLooking(null)}
            >
              <span className="visually-hidden">
                {hero.id}: {hero.role}
              </span>
              <KitSprite sheet={ROOM_KIT} id={`portrait_${hero.id}_l`} at={[2, 2]} />
              <KitSprite sheet={ROOM_TEXT} id={hero.word} at={[Math.floor((size - name.w) / 2), R.heroNameY - R.heroFrameY]} />
            </button>
          )
        })}
      </div>

      <div className="room-hero-info" aria-live="polite">
        <p className="kit-text room-caps room-muted" style={at(R.role)}>
          <span className="visually-hidden">{shown.id}: </span>
          {shown.role}
        </p>
        <Pips word="txt_hp" place={R.hp} pip="pip_hp" count={shown.hp} />
        <Pips word="txt_speed" place={R.speed} pip="pip_speed" count={shown.speed} />
        <span className="visually-hidden">
          Health {shown.hp} of {PIPS}, speed {shown.speed} of {PIPS}.
        </span>
        <KitSprite sheet={ROOM_KIT} id="icon_mouse" at={R.weapon.icon} />
        <p className="kit-text room-caps" style={at(R.weapon.text)}>
          <span className="visually-hidden">Left click: </span>
          {shown.weapon}
        </p>
        <KitSprite sheet={ROOM_KIT} id="key_q" at={R.q.icon} />
        <p className="kit-text room-caps" style={at(R.q.text)}>
          <span className="visually-hidden">Q: </span>
          {shown.q}
        </p>
        <KitSprite sheet={ROOM_KIT} id="key_e" at={R.e.icon} />
        <p className="kit-text room-caps" style={at(R.e.text)}>
          <span className="visually-hidden">E: </span>
          {shown.e}
        </p>
      </div>
    </>
  )
}
