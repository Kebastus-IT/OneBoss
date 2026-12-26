import { at } from '../auth/panels.js'
import Banner from '../lobby/Banner.jsx'
import KitSprite from '../lobby/KitSprite.jsx'
import { CODE_FIELD_FRAMES, CREATE_FRAMES, LIST_KIT, LIST_TEXT, MESSAGE_TEXT, ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import HeroPicker from './HeroPicker.jsx'
import PartyRow from './PartyRow.jsx'
import RoomScene from './RoomScene.jsx'
import SpriteButton from './SpriteButton.jsx'
import { ROOM, centred } from './roomUi.js'

const R = ROOM
const SEATS = 4
const RESULTS = { victory: 'VICTORY!', defeat: 'PARTY DEFEATED', cancelled: 'FIGHT CANCELLED' }
const GEMS = { open: 'gem_open', full: 'gem_full', fighting: 'gem_fight' }

// A button of the top bar or the invite: [sheet, id, x, y] for its icon and word
function partsOf(spec, iconSheet, wordSheet) {
  return {
    icon: [iconSheet, spec.icon[0], ...spec.icon.slice(1)],
    word: [wordSheet, spec.word[0], ...spec.word.slice(1)],
  }
}

// The line over the buttons: what happens next, or IN FIGHT with crossed swords
function Hint({ id, fighting }) {
  if (fighting) {
    const swords = LIST_KIT.sprites.icon_swords.rect
    const word = LIST_TEXT.sprites.txt_in_fight.rect
    const left = R.hintCentre - Math.round((swords.w + R.swordsGap + word.w) / 2)
    return (
      <>
        <KitSprite sheet={LIST_KIT} id="icon_swords" at={[left, R.hintY - 1]} />
        <KitSprite sheet={LIST_TEXT} id="txt_in_fight" at={[left + swords.w + R.swordsGap, R.hintY]} />
      </>
    )
  }
  const w = ROOM_TEXT.sprites[id].rect.w
  return <KitSprite sheet={ROOM_TEXT} id={id} at={[R.hintCentre - Math.round(w / 2), R.hintY]} />
}

const HINT_TEXT = {
  txt_pick_first: 'Pick a hero first',
  txt_all_ready: 'Everyone is ready',
  txt_host_starts: 'The host starts the fight',
  txt_waiting: 'Waiting for everyone to be ready',
}

/*
  The room (/room/:id), 400 × 225 art pixels: the room's name and code, the party, choosing a hero,
  READY and, for the host, START FIGHT.
  - lobby: the room's state (useLobbyRoom.js); me: the player's id
  - notice: { message, kind, key } or null, a banner (Banner.jsx)
  - kicking: the id of the player whose row asks KICK THIS PLAYER?
  - on: { hero(id), ready(bool), start(), resume(), finish(), copy(), newLink(), settings(), leave(),
          kick(id), confirmKick(), cancelKick() }
  - settingsRef: the SETTINGS button, so the focus can come back to it
*/
export default function RoomView({ images, lobby, me, notice, kicking, on, settingsRef }) {
  const { kit, states, roomKit } = images
  const isHost = lobby.hostId === me
  const fighting = lobby.status === 'fighting'
  const self = lobby.players.find((p) => p.id === me)
  const everyoneReady = lobby.players.every((p) => p.online && p.hero && p.ready)
  const state = fighting ? 'fighting' : lobby.players.length >= lobby.maxPlayers ? 'full' : 'open'

  // The invite, laid out from the right edge: NEW LINK (the host), COPY, the room code
  let right = R.right
  const newLinkBox = isHost ? [right - R.newLink.size[0], R.newLink.y, ...R.newLink.size] : null
  if (newLinkBox) right = newLinkBox[0] - R.gap
  const copyBox = [right - R.copy.size[0], R.copy.y, ...R.copy.size]
  const codeBox = [copyBox[0] - R.gap - R.code.size[0], R.code.y, ...R.code.size]
  const nameBox = [R.name[0], R.name[1], codeBox[0] - R.gap - R.name[0], R.name[3]]

  const hint = fighting
    ? null
    : !self?.hero
      ? 'txt_pick_first'
      : everyoneReady
        ? isHost
          ? 'txt_all_ready'
          : 'txt_host_starts'
        : 'txt_waiting'

  // READY: off without a hero or in a fight; once Ready it turns into CANCEL READY
  const readyBox = isHost ? R.ready : R.readyWide
  const readyOff = !self?.hero
  const readyWord = readyOff ? 'txt_ready_disabled' : self.ready ? 'txt_cancel_ready' : 'txt_ready_btn'

  return (
    <RoomScene images={images}>
      {lobby.lastOutcome && (
        <p className="kit-text room__result" style={at(R.result)} role="status">
          {RESULTS[lobby.lastOutcome]}
        </p>
      )}
      {isHost && (
        <SpriteButton
          kit={kit}
          box={R.settings.box}
          label="Room settings"
          buttonRef={settingsRef}
          onClick={on.settings}
          {...partsOf(R.settings, ROOM_KIT, ROOM_TEXT)}
        />
      )}
      <SpriteButton
        kit={kit}
        box={R.leave.box}
        label="Leave the room"
        onClick={on.leave}
        icon={[LIST_KIT, ...R.leave.icon]}
        word={[ROOM_TEXT, ...R.leave.word]}
      />

      <KitSprite sheet={LIST_KIT} id={GEMS[state]} at={R.gem} />
      <h1 className="kit-text room__name" style={at(nameBox)}>
        {lobby.name}
        <span className="visually-hidden">
          {fighting ? ', in a fight' : state === 'full' ? ', full' : ''}
          {lobby.listed ? '' : ', not in the room list'}
        </span>
      </h1>

      <div className="kit-box" style={stripStyle(kit, CODE_FIELD_FRAMES, codeBox, LIST_KIT.sprites)}>
        <KitSprite sheet={LIST_KIT} id="icon_hash" at={R.code.hash} />
        <p className="kit-text room__code" style={at(R.code.text)}>
          <span className="visually-hidden">Room code: </span>
          {lobby.inviteCode}
        </p>
      </div>
      <SpriteButton
        kit={kit}
        box={copyBox}
        label="Copy the invite link"
        onClick={on.copy}
        {...partsOf(R.copy, ROOM_KIT, ROOM_TEXT)}
      />
      {isHost && (
        <SpriteButton
          kit={kit}
          box={newLinkBox}
          label="New link: the old one stops working"
          onClick={on.newLink}
          {...partsOf(R.newLink, ROOM_KIT, ROOM_TEXT)}
        />
      )}

      <section aria-labelledby="room-party">
        <span className="kit-box" style={stripStyle(roomKit, ['section'], R.party, ROOM_KIT.sprites)} />
        <h2 id="room-party" className="visually-hidden">
          Party, {lobby.players.length} of {lobby.maxPlayers}
        </h2>
        <KitSprite sheet={ROOM_TEXT} id="txt_party" at={R.partyTitle} />
        <p className="kit-text room-muted" style={at(R.partyCount)} aria-hidden="true">
          {lobby.players.length}/{lobby.maxPlayers}
        </p>
        <ul className="room__rows">
          {Array.from({ length: SEATS }, (_, i) => {
            const y = R.rows.y + i * R.rows.step
            const player = lobby.players[i]
            if (!player) {
              return <PartyRow key={`seat-${i}`} roomKit={roomKit} y={y} seat={i < lobby.maxPlayers ? 'empty' : 'closed'} />
            }
            return (
              <PartyRow
                key={player.id}
                kit={kit}
                roomKit={roomKit}
                y={y}
                seat="player"
                player={player}
                isHost={isHost}
                isYou={player.id === me}
                isHostRow={player.id === lobby.hostId}
                confirming={kicking === player.id}
                onKick={() => on.kick(player.id)}
                onConfirm={on.confirmKick}
                onCancel={on.cancelKick}
              />
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="room-heroes">
        <span className="kit-box" style={stripStyle(roomKit, ['section'], R.heroes, ROOM_KIT.sprites)} />
        <h2 id="room-heroes" className="visually-hidden">
          Your hero
        </h2>
        <HeroPicker roomKit={roomKit} picked={self?.hero ?? null} locked={fighting || Boolean(self?.ready)} onPick={on.hero} />
      </section>

      <Hint id={hint} fighting={fighting} />
      <p className="visually-hidden" role="status">
        {fighting ? 'In a fight' : HINT_TEXT[hint]}
      </p>

      {fighting ? (
        <SpriteButton kit={kit} box={readyBox} label="Rejoin fight" onClick={on.resume} textY={R.bigWordY - 2} />
      ) : (
        <SpriteButton
          kit={kit}
          box={readyBox}
          red={!readyOff && !self.ready}
          label={self?.ready ? 'Cancel ready' : 'Ready'}
          aria-pressed={Boolean(self?.ready)}
          disabled={readyOff}
          onClick={() => on.ready(!self.ready)}
          word={[ROOM_TEXT, readyWord, centred(ROOM_TEXT, readyWord, readyBox[2]), R.bigWordY]}
        />
      )}
      {isHost && !fighting && (
        <SpriteButton
          kit={kit}
          frames={CREATE_FRAMES}
          box={R.start}
          label="Start fight"
          disabled={!everyoneReady}
          onClick={on.start}
          word={[
            ROOM_TEXT,
            everyoneReady ? 'txt_start_fight' : 'txt_start_fight_disabled',
            centred(ROOM_TEXT, 'txt_start_fight', R.start[2]),
            R.bigWordY,
          ]}
        />
      )}
      {/* The host can cancel a fight from the room. */}
      {isHost && fighting && (
        <SpriteButton
          kit={kit}
          box={R.start}
          label="End fight"
          onClick={on.finish}
          textY={R.bigWordY - 2}
        />
      )}

      {notice && <Banner kit={kit} states={states} message={notice.message} kind={notice.kind} centre={R.banner} key={notice.key} />}
      {/* The banner is a picture: this is what screen readers hear */}
      <p className="visually-hidden" role="alert">
        {notice ? MESSAGE_TEXT[notice.message] : ''}
      </p>
    </RoomScene>
  )
}
