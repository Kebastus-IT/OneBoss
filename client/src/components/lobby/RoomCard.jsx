import { at } from '../auth/panels.js'
import KitSprite from './KitSprite.jsx'
import { BUTTON_FRAMES, CARD, CARD_FRAMES, HERO_SLOTS, LIST_KIT, LIST_TEXT, ROOM_KIT, stripStyle } from './lobbyUi.js'

// The gem in the corner and the frame, by the room's state
const GEMS = { open: 'gem_open', full: 'gem_full', fighting: 'gem_fight' }
const HERO_NAMES = { archer: 'archer', warrior: 'warrior', druid: 'druid' }

/*
  What a slot shows: the hero of the player in it, a free place, or a closed one
  (past the room's limit). A player who has not picked a hero yet shows as a free place
  for now: there is no sprite for "taken, no hero yet".
*/
function slotOf(room, i) {
  if (i >= room.maxPlayers) return [LIST_KIT, 'slot_closed']
  const hero = i < room.heroes.length && HERO_SLOTS[room.heroes[i]]
  return hero ? [ROOM_KIT, hero] : [LIST_KIT, 'slot_empty']
}

/*
  One card of the room list (124 × 83 art pixels at `at`): name, host, a slot for each place,
  how many are in, and JOIN, FULL or IN FIGHT. room as api/lobbies.js lists it.
  An open card lights up while it is pointed at or its JOIN has the focus (LobbyList.css).
*/
export default function RoomCard({ kit, room, at: [x, y], onJoin }) {
  const { name, host, maxPlayers, heroes, state } = room
  const players = heroes.length
  const picked = heroes.filter(Boolean).map((h) => HERO_NAMES[h] ?? h)

  return (
    <li
      className={`kit-box room-card room-card--${state}`}
      style={stripStyle(kit, CARD_FRAMES, [x, y, ...CARD.size], LIST_KIT.sprites)}
    >
      <KitSprite sheet={LIST_KIT} id={GEMS[state]} at={CARD.gem} />
      <h2 className="kit-text room-card__name" style={at(CARD.name)}>
        {name}
      </h2>
      <KitSprite sheet={LIST_KIT} id="icon_crown" at={CARD.crown} />
      <p className="kit-text room-card__host" style={at(CARD.host)}>
        <span className="visually-hidden">Host: </span>
        {host}
      </p>
      <span className="kit-box" style={stripStyle(kit, ['card_separator'], CARD.separator, LIST_KIT.sprites)} />

      {CARD.slots.map((slot, i) => {
        const [sheet, id] = slotOf(room, i)
        return <KitSprite key={i} sheet={sheet} id={id} at={slot} />
      })}
      <p className="kit-text room-card__count" style={at(CARD.count)}>
        <span aria-hidden="true">
          {players}/{maxPlayers}
        </span>
        <span className="visually-hidden">
          {players} of {maxPlayers} players{picked.length ? `, heroes: ${picked.join(', ')}` : ''}
        </span>
      </p>

      {state === 'fighting' ? (
        <>
          <KitSprite sheet={LIST_KIT} id="icon_swords" at={CARD.swords} />
          <KitSprite sheet={LIST_TEXT} id="txt_in_fight" at={CARD.inFight} />
          <p className="visually-hidden">In a fight</p>
        </>
      ) : (
        <button
          type="button"
          className={state === 'open' ? 'kit-button kit-button--red' : 'kit-button'}
          style={stripStyle(kit, BUTTON_FRAMES, CARD.button, LIST_KIT.sprites)}
          disabled={state !== 'open'}
          onClick={() => onJoin(room.id)}
        >
          <span className="visually-hidden">{state === 'open' ? `Join ${name}` : 'Full'}</span>
          <KitSprite sheet={LIST_TEXT} id={state === 'open' ? 'txt_join_red' : 'txt_full'} at={CARD.buttonWord} />
        </button>
      )}
    </li>
  )
}
