import { useEffect, useRef, useState } from 'react'
import { at } from '../auth/panels.js'
import Banner from '../lobby/Banner.jsx'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, LIST_TEXT, LOADING_FRAMES, MESSAGES, MESSAGE_TEXT, ROOM_KIT, STATES, stripStyle } from '../lobby/lobbyUi.js'
import { PROFILE_KIT, PROFILE_TEXT, TAB_FRAMES, centredOn, formatDate, formatTime } from '../profile/profileUi.js'
import RoomScene from '../room/RoomScene.jsx'
import SpriteButton from '../room/SpriteButton.jsx'
import { centred } from '../room/roomUi.js'
import { textWidth } from '../../lib/textWidth.js'
import { BOARD, BOARDS, LEADERBOARD_KIT, LEADERBOARD_TEXT, line } from './leaderboardUi.js'
// The kit's text first: the colours here override its own
import '../lobby/LobbyKit.css'
import '../profile/Profile.css'
import './Leaderboard.css'

const B = BOARD
const R = B.rows
const HEROES = { archer: 'Archer', warrior: 'Warrior', druid: 'Druid' }

// LOADING with its dots coming one by one, in the middle of the panel
function Loading() {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFrame((n) => (n + 1) % LOADING_FRAMES.length), 300)
    return () => clearInterval(timer)
  }, [])
  const id = LOADING_FRAMES[frame]
  return (
    <>
      <KitSprite sheet={MESSAGES} id={id} at={[centredOn(B.loading.centreX, MESSAGES.sprites[id].rect.w), B.loading.y]} />
      <p className="visually-hidden" role="status">
        Loading
      </p>
    </>
  )
}

// What screen readers hear for a place: the whole row in one sentence
function describe(entry) {
  const team = entry.players
    .map((p) => `${p.username ?? 'a deleted player'}${p.you ? ' (you)' : ''} as ${HEROES[p.hero]}`)
    .join(', ')
  return `Place ${entry.place}: ${formatTime(entry.duration)}, ${entry.lobbyName || 'a room'}, ${formatDate(entry.endedAt)}. ${team}.`
}

/*
  One place: medal or #N, time, room and date, then the team, each member in an equal share of
  the row: hero slot and nickname, cut with … to fit. onNick(tip | null): pointing at a cut
  nickname, so the board can show it whole under the row.
*/
function Row({ images, entry, y, striped, own, onNick }) {
  const T = R.team
  const share = Math.floor(T.w / entry.players.length)
  const nickWidth = share - T.nick[0] - T.nickRight
  return (
    <li>
      {own ? (
        <span className="kit-box" style={stripStyle(images.roomKit, ['party_row_you'], [R.own[0], y, R.own[2], R.own[3]], ROOM_KIT.sprites)} />
      ) : (
        striped && <span className="kit-box" style={stripStyle(images.boardKit, ['row_stripe'], [R.stripe[0], y, R.stripe[2], R.stripe[3]], LEADERBOARD_KIT.sprites)} />
      )}
      <span className="visually-hidden">{describe(entry)}</span>
      <span aria-hidden="true">
        {entry.place <= 3 ? (
          <KitSprite sheet={PROFILE_KIT} id={`rank_${entry.place}`} at={[R.medal[0], y + R.medal[1]]} />
        ) : (
          <p className="kit-text profile-ink2 profile-centre" style={at(line(centredOn(R.rankCentre, 30), y + R.textY, 30))}>
            #{entry.place}
          </p>
        )}
        <p className="kit-text" style={at(line(R.time, y + R.textY, 28))}>
          {formatTime(entry.duration)}
        </p>
        <p className="kit-text profile-cut" style={at(line(R.room.x, y + R.room.y, R.room.w))}>
          {entry.lobbyName}
        </p>
        <p className="kit-text profile-dim" style={at(line(R.date.x, y + R.date.y, R.room.w))}>
          {formatDate(entry.endedAt)}
        </p>
        {entry.players.map((player, i) => {
          const x = T.x + i * share
          const nickX = x + T.nick[0]
          const nick = player.username ?? 'deleted'
          const cut = player.username !== null && textWidth(nick) > nickWidth
          return (
            <span key={i}>
              <KitSprite sheet={ROOM_KIT} id={`slot_${player.hero}`} at={[x + T.slot[0], y + T.slot[1]]} />
              <p
                className={`kit-text profile-cut lb-nick${player.username === null ? ' profile-empty' : player.you ? ' lb-you' : ''}`}
                style={at(line(nickX, y + T.nick[1], nickWidth))}
                onMouseEnter={cut ? () => onNick({ text: nick, x: nickX, y, you: player.you, matchId: entry.matchId }) : undefined}
                onMouseLeave={cut ? () => onNick(null) : undefined}
              >
                {nick}
              </p>
            </span>
          )
        })}
      </span>
    </li>
  )
}

// A cut nickname in whole, in a tooltip under its row, kept inside the panel
function Tooltip({ images, tip }) {
  const t = R.tooltip
  const w = textWidth(tip.text) + t.padding
  const [px, , pw] = B.panel
  const x = Math.min(tip.x + t.dx, px + pw - w)
  const y = tip.y + t.dy
  return (
    <span aria-hidden="true">
      <span className="kit-box" style={stripStyle(images.boardKit, ['tooltip'], [x, y, w, t.height], LEADERBOARD_KIT.sprites)} />
      <p className={`kit-text${tip.you ? ' lb-you' : ''}`} style={at(line(x - t.dx + t.text[0], y + t.text[1], w))}>
        {tip.text}
      </p>
    </span>
  )
}

/*
  YOUR BEST and the arrows, under the rows. mine: the player's fastest victory in this board
  (GET /api/leaderboards), pinned here only when it is not among the rows on the page.
*/
function Bottom({ images, board, onPage }) {
  const D = B.bottom
  const { page, pages, entries, mine } = board
  const onPageNow = mine && entries.some((e) => e.matchId === mine.matchId)
  const first = page <= 1
  const last = page >= pages
  return (
    <>
      <span className="kit-box" style={stripStyle(images.kit, ['card_separator'], D.separator, LIST_KIT.sprites)} />
      {mine && !onPageNow && (
        <>
          <span className="kit-box" style={stripStyle(images.roomKit, ['party_row_you'], D.own, ROOM_KIT.sprites)} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_your_best" at={D.label} />
          <p className="kit-text lb-you" style={at(line(D.rank, D.y, 22))}>
            <span className="visually-hidden">Your best: place </span>#{mine.place}
          </p>
          <p className="kit-text" style={at(line(D.time, D.y, 28))}>
            {formatTime(mine.duration)}
          </p>
          <p className="kit-text profile-cut" style={at(line(D.room.x, D.y, D.room.w))}>
            {mine.lobbyName}
          </p>
          <p className="kit-text profile-dim" style={at(line(D.date, D.y, 70))}>
            {formatDate(mine.endedAt)}
          </p>
        </>
      )}
      {!mine && (
        <>
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_your_best" at={D.label} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_no_win_yet" at={D.noWin} />
          <p className="visually-hidden">Your best: no win yet</p>
        </>
      )}
      <nav className="profile-group" aria-label="Pages">
        <SpriteButton
          kit={images.kit}
          box={D.prev.box}
          label="Faster places"
          disabled={first}
          onClick={() => onPage(page - 1)}
          icon={first ? [STATES, 'icon_prev_off', ...D.prev.icon] : [LIST_KIT, 'icon_prev', ...D.prev.icon]}
        />
        <p className={`kit-text profile-centre${pages === 1 ? ' profile-dim' : ''}`} style={at(line(centredOn(D.pageCentre, 30), D.y, 30))}>
          <span className="visually-hidden">Page </span>
          {page}/{pages}
        </p>
        <SpriteButton
          kit={images.kit}
          box={D.next.box}
          label="Slower places"
          disabled={last}
          onClick={() => onPage(page + 1)}
          icon={last ? [STATES, 'icon_next_off', ...D.next.icon] : [LIST_KIT, 'icon_next', ...D.next.icon]}
        />
      </nav>
    </>
  )
}

/*
  The leaderboard screen, 400 × 225 art pixels: BACK and LOG OUT in the top bar, the trophy and
  LEADERBOARD, tabs SOLO, DUO, TRIO, SQUAD, and 8 places a page of the one picked.
  - board: GET /api/leaderboards/:size for the tab picked, null while it loads;
    failed: a message picture (msg_*) instead, in a banner
  - tab: 'solo' | 'duo' | 'trio' | 'squad', onTab(id); onPage(n); onBack(), onLogOut()
*/
export default function LeaderboardView({ images, board, failed, tab, onTab, onPage, onBack, onLogOut }) {
  const [tip, setTip] = useState(null)
  const tabRefs = useRef([])

  // Arrow keys move between the tabs, as in any tab list
  function onTabKey(e, i) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : BOARDS.length - 1)) % BOARDS.length
    onTab(BOARDS[next].id)
    tabRefs.current[next]?.focus()
  }

  const C = B.columns
  const roomHeadW = LEADERBOARD_TEXT.sprites.txt_col_room.rect.w
  const rankHeadW = LEADERBOARD_TEXT.sprites.txt_col_rank.rect.w
  const empty = board && !board.entries.length
  // A tooltip from a row that is no longer on screen (another tab or page) is not shown
  const shownTip = tip && board?.entries.some((e) => e.matchId === tip.matchId) ? tip : null

  return (
    <RoomScene images={images}>
      <SpriteButton
        kit={images.kit}
        box={[293, 3, 41, 15]}
        label="Back to the room list"
        onClick={onBack}
        icon={[LIST_KIT, 'icon_prev', 6, 4]}
        word={[PROFILE_TEXT, 'txt_back', 13, 4]}
      />
      <SpriteButton
        kit={images.kit}
        box={[340, 3, 54, 15]}
        label="Log out"
        onClick={onLogOut}
        icon={[LIST_KIT, 'icon_logout', 5, 4]}
        word={[LIST_TEXT, 'txt_logout', 15, 4]}
      />

      <KitSprite sheet={LEADERBOARD_KIT} id="icon_trophy_l" at={B.title.icon} />
      <KitSprite sheet={LEADERBOARD_TEXT} id="txt_leaderboard" at={B.title.word} />

      {/* The panel first: the picked tab covers its top edge */}
      <span className="kit-box" style={stripStyle(images.roomKit, ['section'], B.panel, ROOM_KIT.sprites)} />
      <div className="profile-group" role="tablist" aria-label="Party size">
        {BOARDS.map(({ id, label }, i) => {
          const lit = `txt_tab_${id}`
          const box = [B.tabs.x[i], B.tabs.y, ...B.tabs.size]
          return (
            <button
              key={id}
              ref={(el) => (tabRefs.current[i] = el)}
              type="button"
              role="tab"
              id={`board-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="board-panel"
              tabIndex={tab === id ? 0 : -1}
              className="kit-box profile-tab"
              style={stripStyle(images.profileKit, TAB_FRAMES, box, PROFILE_KIT.sprites)}
              onClick={() => onTab(id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="visually-hidden">{label}</span>
              <span className="profile-tab__lit">
                <KitSprite sheet={LEADERBOARD_TEXT} id={lit} at={[centred(LEADERBOARD_TEXT, lit, box[2]), B.tabs.wordY]} />
              </span>
              <span className="profile-tab__dim">
                <KitSprite sheet={LEADERBOARD_TEXT} id={`${lit}_dim`} at={[centred(LEADERBOARD_TEXT, `${lit}_dim`, box[2]), B.tabs.wordY]} />
              </span>
            </button>
          )
        })}
      </div>

      <div id="board-panel" className="profile-group" role="tabpanel" aria-labelledby={`board-tab-${tab}`}>
        <span aria-hidden="true">
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_col_rank" at={[C.rank.x + Math.floor((C.rank.w - rankHeadW) / 2), C.y]} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_col_time" at={[C.time, C.y]} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_col_room" at={[C.room, C.y]} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_col_date" at={[C.room + roomHeadW + C.dateGap, C.y]} />
          <KitSprite sheet={LEADERBOARD_TEXT} id="txt_col_team" at={[C.team, C.y]} />
        </span>
        <span className="kit-box" style={stripStyle(images.kit, ['card_separator'], C.separator, LIST_KIT.sprites)} />

        {failed && <Banner kit={images.kit} states={images.states} message={failed} centre={B.banner} />}
        {failed && (
          <p className="visually-hidden" role="alert">
            {MESSAGE_TEXT[failed]}
          </p>
        )}
        {!board && !failed && <Loading />}

        {board && (
          <>
            {empty ? (
              <>
                <span className="kit-box" style={stripStyle(images.kit, ['card_full'], B.empty.panel, LIST_KIT.sprites)} />
                <KitSprite sheet={LEADERBOARD_KIT} id="icon_trophy_l" at={B.empty.icon} />
                {['txt_no_wins', 'txt_be_first'].map((id, i) => (
                  <KitSprite key={id} sheet={LEADERBOARD_TEXT} id={id} at={[centredOn(B.empty.centreX, LEADERBOARD_TEXT.sprites[id].rect.w), B.empty.lines[i]]} />
                ))}
                <p className="visually-hidden">No wins yet. Be the first to win.</p>
              </>
            ) : (
              <ol className="profile-group" aria-label="Places">
                {board.entries.map((entry, i) => (
                  <Row
                    key={entry.matchId}
                    images={images}
                    entry={entry}
                    y={R.firstY + i * R.step}
                    striped={i % 2 === 0}
                    own={entry.matchId === board.mine?.matchId}
                    onNick={setTip}
                  />
                ))}
              </ol>
            )}
            <Bottom images={images} board={board} onPage={onPage} />
            {shownTip && <Tooltip images={images} tip={shownTip} />}
          </>
        )}
      </div>
    </RoomScene>
  )
}
