import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import { PROFILE, PROFILE_KIT, PROFILE_TEXT, centredOn, formatCount, formatTime, percent } from './profileUi.js'

const P = PROFILE
const NAMES = { archer: 'Archer', warrior: 'Warrior', druid: 'Druid' }
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('h') ? 'es' : 's'}`

// NO MATCHES YET and what to do about it, in the middle of the panel (also on the history tab)
export function NoMatches({ images }) {
  const E = P.empty
  return (
    <>
      <span className="kit-box" style={stripStyle(images.kit, ['card_full'], E.panel, LIST_KIT.sprites)} />
      {['txt_no_matches', 'txt_play_a_raid'].map((id, i) => (
        <KitSprite key={id} sheet={PROFILE_TEXT} id={id} at={[centredOn(E.centreX, PROFILE_TEXT.sprites[id].rect.w), E.lines[i]]} />
      ))}
      <p className="visually-hidden">No matches yet. Play a raid and your stats show up here.</p>
    </>
  )
}

// One of the four tiles: a label picture over a big number
function Tile({ images, x, label, word, value, empty }) {
  const T = P.tiles
  return (
    <>
      <span className="kit-box" style={stripStyle(images.profileKit, ['tile'], [x, T.y, ...T.size], PROFILE_KIT.sprites)} />
      <KitSprite sheet={PROFILE_TEXT} id={word} at={[x + T.label[0], T.y + T.label[1]]} />
      <p className={`kit-text profile-big${empty ? ' profile-empty' : ''}`} style={at([x + T.value[0], T.y + T.value[1], T.value[2], T.value[3]])}>
        <span className="visually-hidden">{label}: </span>
        {value}
      </p>
    </>
  )
}

/*
  STATS: matches, wins, losses and the best time in tiles; then deaths, a line for each hero
  and the best time for each party size with its place in that leaderboard.
  Without matches only the tiles stay, over NO MATCHES YET.
*/
export default function StatsTab({ images, profile }) {
  const { totals, heroes, bestTimes } = profile
  const T = P.tiles
  const H = P.heroes
  const B = P.bestTimes
  const tiles = [
    ['Matches', 'txt_matches', formatCount(totals.matches)],
    ['Wins', 'txt_wins', formatCount(totals.wins)],
    ['Losses', 'txt_losses', formatCount(totals.losses)],
  ]

  return (
    <div className="profile-group">
      {tiles.map(([label, word, value], i) => (
        <Tile key={word} images={images} x={T.x[i]} label={label} word={word} value={value} />
      ))}
      <Tile
        images={images}
        x={T.x[3]}
        label="Best time"
        word="txt_best_time"
        value={totals.bestTime === null ? '--:--' : formatTime(totals.bestTime)}
        empty={totals.bestTime === null}
      />

      {totals.matches === 0 ? (
        <NoMatches images={images} />
      ) : (
        <>
          <KitSprite sheet={PROFILE_KIT} id="icon_deaths" at={P.deaths.icon} />
          <KitSprite sheet={PROFILE_TEXT} id="txt_deaths" at={P.deaths.label} />
          <p className="kit-text" style={at(P.deaths.value)}>
            <span className="visually-hidden">Deaths: </span>
            {formatCount(totals.deaths)}
          </p>
          <span className="kit-box" style={stripStyle(images.kit, ['card_separator'], P.separator, LIST_KIT.sprites)} />

          <KitSprite sheet={PROFILE_TEXT} id="txt_heroes" at={H.title} />
          <h3 className="visually-hidden">Heroes</h3>
          <ul className="profile-group">
            {heroes.map((row, i) => {
              const y = H.firstY + i * H.step
              return (
                <li key={row.hero}>
                  <KitSprite sheet={ROOM_KIT} id={`slot_${row.hero}`} at={[H.slot, y]} />
                  <KitSprite sheet={ROOM_TEXT} id={`txt_${row.hero}`} at={[H.name, y + H.nameY]} />
                  <span className="visually-hidden">{NAMES[row.hero]}: </span>
                  <p className="kit-text profile-ink2" style={at([H.text, y + H.textY - 2, 100, 10])}>
                    {plural(row.matches, 'match')} · {plural(row.wins, 'win')}
                  </p>
                  {row.matches ? (
                    <p className="kit-text profile-right" style={at([H.percentRight - 40, y + H.nameY - 2, 40, 10])}>
                      <span className="visually-hidden">, won </span>
                      {percent(row.wins / row.matches)}%
                    </p>
                  ) : (
                    <p className="kit-text profile-right profile-dim" style={at([H.percentRight - 40, y + H.nameY - 2, 40, 10])} aria-hidden="true">
                      -
                    </p>
                  )}
                </li>
              )
            })}
          </ul>

          <KitSprite sheet={PROFILE_TEXT} id="txt_best_times" at={B.title} />
          <h3 className="visually-hidden">Best times</h3>
          <ul className="profile-group">
            {B.sizes.map(([size, word, label], i) => {
              const y = B.firstY + i * B.step
              const best = bestTimes.find((b) => b.partySize === size)
              const won = best?.duration != null
              return (
                <li key={size}>
                  <span className="kit-box" style={stripStyle(images.roomKit, ['party_row'], [B.row[0], y + B.row[1], B.row[2], B.row[3]], ROOM_KIT.sprites)} />
                  <KitSprite sheet={PROFILE_TEXT} id={word} at={[B.label, y + 1]} />
                  <span className="visually-hidden">{label}: </span>
                  <p className={`kit-text${won ? '' : ' profile-empty'}`} style={at([B.time, y - 1, 60, 10])}>
                    {won ? formatTime(best.duration) : 'no win yet'}
                  </p>
                  {won && best.place <= 3 && (
                    <>
                      <KitSprite sheet={PROFILE_KIT} id={`rank_${best.place}`} at={[B.medal[0], y + B.medal[1]]} />
                      <span className="visually-hidden">, place {best.place}</span>
                    </>
                  )}
                  {won && best.place > 3 && (
                    <p className="kit-text profile-right profile-ink2" style={at([B.rankRight - 40, y - 1, 40, 10])}>
                      <span className="visually-hidden">, place </span>#{best.place}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
