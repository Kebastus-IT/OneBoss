import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, ROOM_KIT, STATES, stripStyle } from '../lobby/lobbyUi.js'
import SpriteButton from '../room/SpriteButton.jsx'
import { centred } from '../room/roomUi.js'
import { NoMatches } from './StatsTab.jsx'
import { PROFILE, PROFILE_KIT, PROFILE_TEXT, centredOn, formatDate, formatTime } from './profileUi.js'

const P = PROFILE
const H = P.history
const NAMES = { archer: 'Archer', warrior: 'Warrior', druid: 'Druid' }

// A line of Tiny5 centred on x, its capitals at row y
function Centred({ x, y, className = '', children }) {
  return (
    <p className={`kit-text profile-centre ${className}`} style={at([centredOn(x, 30), y - 2, 30, 10])} aria-hidden="true">
      {children}
    </p>
  )
}

// One match: date, VICTORY or DEFEAT, the hero played, players, time, phase reached, deaths
function Match({ images, match, y }) {
  const word = match.victory ? 'txt_victory' : 'txt_defeat'
  const [bx, by, bw, bh] = H.badge
  const top = y + H.textY
  return (
    <li>
      <span className="kit-box" style={stripStyle(images.roomKit, ['party_row'], [H.row[0], y, H.row[2], H.row[3]], ROOM_KIT.sprites)} />
      <p className="kit-text profile-ink2" style={at([H.date, top - 2, 26, 10])} aria-hidden="true">
        {formatDate(match.endedAt, false)}
      </p>
      <span
        className="kit-box"
        style={stripStyle(images.profileKit, [match.victory ? 'badge_victory' : 'badge_defeat'], [bx, y + by, bw, bh], PROFILE_KIT.sprites)}
      />
      <KitSprite sheet={PROFILE_TEXT} id={word} at={[bx + centred(PROFILE_TEXT, word, bw), y + H.badgeWordY]} />
      {match.hero && <KitSprite sheet={ROOM_KIT} id={`slot_${match.hero}`} at={[H.hero[0], y + H.hero[1]]} />}
      <Centred x={H.players} y={top}>
        {match.partySize}
      </Centred>
      <Centred x={H.time} y={top}>
        {formatTime(match.duration)}
      </Centred>
      <Centred x={H.phase} y={top} className={match.bossPhase === 3 ? '' : 'profile-ink2'}>
        {match.bossPhase}/3
      </Centred>
      <Centred x={H.deaths} y={top}>
        {match.deaths}
      </Centred>
      <span className="visually-hidden">
        {formatDate(match.endedAt)}: {match.victory ? 'victory' : 'defeat'}
        {match.hero ? ` as ${NAMES[match.hero]}` : ''}, {match.partySize} {match.partySize === 1 ? 'player' : 'players'},{' '}
        {formatTime(match.duration)}, boss phase {match.bossPhase} of 3, {match.deaths} {match.deaths === 1 ? 'death' : 'deaths'}
      </span>
    </li>
  )
}

/*
  HISTORY: the player's matches, newest first, 6 a page, with arrows to the older ones.
  history: GET /api/profile/matches (api/profile.js), null while it loads (the screen shows LOADING).
  onPage(n) asks for another page.
*/
export default function HistoryTab({ images, history, onPage }) {
  if (!history.matches.length) {
    return (
      <div className="profile-group">
        <NoMatches images={images} />
      </div>
    )
  }

  const { page, pages } = history
  const { prev, next, label } = P.pager
  const first = page <= 1
  const last = page >= pages

  return (
    <div className="profile-group">
      {H.header.map(([id, x]) => {
        const sheet = id.startsWith('txt_') ? PROFILE_TEXT : PROFILE_KIT
        return <KitSprite key={id} sheet={sheet} id={id} at={[centredOn(x, sheet.sprites[id].rect.w), H.headerY]} />
      })}
      <ol className="profile-group" aria-label="Matches">
        {history.matches.map((match, i) => (
          <Match key={match.id} images={images} match={match} y={H.firstY + i * H.step} />
        ))}
      </ol>

      <nav className="profile-group" aria-label="Pages">
        <SpriteButton
          kit={images.kit}
          box={prev.box}
          label="Newer matches"
          disabled={first}
          onClick={() => onPage(page - 1)}
          icon={first ? [STATES, 'icon_prev_off', ...prev.icon] : [LIST_KIT, 'icon_prev', ...prev.icon]}
        />
        <p className="kit-text profile-centre" style={at([centredOn(label.centreX, 30), label.y - 2, 30, 10])}>
          <span className="visually-hidden">Page </span>
          {page}/{pages}
        </p>
        <SpriteButton
          kit={images.kit}
          box={next.box}
          label="Older matches"
          disabled={last}
          onClick={() => onPage(page + 1)}
          icon={last ? [STATES, 'icon_next_off', ...next.icon] : [LIST_KIT, 'icon_next', ...next.icon]}
        />
      </nav>
    </div>
  )
}
