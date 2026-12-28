import { useEffect, useRef, useState } from 'react'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, LIST_TEXT, LOADING_FRAMES, MESSAGES, MESSAGE_TEXT, ROOM_KIT, stripStyle } from '../lobby/lobbyUi.js'
import RoomScene from '../room/RoomScene.jsx'
import SpriteButton from '../room/SpriteButton.jsx'
import { centred } from '../room/roomUi.js'
import HistoryTab from './HistoryTab.jsx'
import PlayerCard from './PlayerCard.jsx'
import StatsTab from './StatsTab.jsx'
import { PROFILE, PROFILE_KIT, PROFILE_TEXT, TAB_FRAMES, centredOn } from './profileUi.js'
// The kit's text first: the colours here override its own
import '../lobby/LobbyKit.css'
import './Profile.css'

const P = PROFILE

// A message picture (LOADING with its dots, or a failed request) in the middle of the panel
function Middle({ message }) {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (message) return
    const timer = setInterval(() => setFrame((n) => (n + 1) % LOADING_FRAMES.length), 300)
    return () => clearInterval(timer)
  }, [message])
  const id = message ?? LOADING_FRAMES[frame]
  return (
    <>
      <KitSprite sheet={MESSAGES} id={id} at={[centredOn(P.middle.centreX, MESSAGES.sprites[id].rect.w), P.middle.y]} />
      <p className="visually-hidden" role="status">
        {message ? MESSAGE_TEXT[message] : 'Loading'}
      </p>
    </>
  )
}

/*
  The profile screen, 400 × 225 art pixels: BACK and LOG OUT in the top bar, the player card on
  the left, STATS and HISTORY on the right.
  - profile: GET /api/profile, null while it loads; failed: a message picture (msg_*) instead
  - history: GET /api/profile/matches, null while it loads; historyFailed the same
  - tab: 'stats' | 'history', onTab(id); onPage(n): another page of the history
  - onBack(), onLogOut(), onDelete(): DELETE ACCOUNT; deleteRef: that button, for the focus
*/
export default function ProfileView({ images, profile, failed, history, historyFailed, tab, onTab, onPage, onBack, onLogOut, onDelete, deleteRef }) {
  const tabRefs = useRef([])

  // Arrow keys move between the tabs, as in any tab list
  function onTabKey(e, i) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : P.tabs.length - 1)) % P.tabs.length
    onTab(P.tabs[next].id)
    tabRefs.current[next]?.focus()
  }

  let content
  if (!profile) content = <Middle message={failed} />
  else if (tab === 'stats') content = <StatsTab images={images} profile={profile} />
  else if (!history) content = <Middle message={historyFailed} />
  else content = <HistoryTab images={images} history={history} onPage={onPage} />

  return (
    <RoomScene images={images}>
      <SpriteButton
        kit={images.kit}
        box={P.back.box}
        label="Back to the room list"
        onClick={onBack}
        icon={[LIST_KIT, 'icon_prev', ...P.back.icon]}
        word={[PROFILE_TEXT, 'txt_back', ...P.back.word]}
      />
      <SpriteButton
        kit={images.kit}
        box={P.logout.box}
        label="Log out"
        onClick={onLogOut}
        icon={[LIST_KIT, 'icon_logout', ...P.logout.icon]}
        word={[LIST_TEXT, 'txt_logout', ...P.logout.word]}
      />

      {profile ? (
        <PlayerCard images={images} profile={profile} onDelete={onDelete} deleteRef={deleteRef} />
      ) : (
        <span className="kit-box" style={stripStyle(images.roomKit, ['section'], P.card, ROOM_KIT.sprites)} />
      )}

      {/* The panel first: the picked tab covers its top edge */}
      <span className="kit-box" style={stripStyle(images.roomKit, ['section'], P.panel, ROOM_KIT.sprites)} />
      <div className="profile-group" role="tablist" aria-label="Profile">
        {P.tabs.map(({ id, label, box }, i) => {
          const lit = `txt_${id}`
          return (
            <button
              key={id}
              ref={(el) => (tabRefs.current[i] = el)}
              type="button"
              role="tab"
              id={`profile-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="profile-panel"
              tabIndex={tab === id ? 0 : -1}
              className="kit-box profile-tab"
              style={stripStyle(images.profileKit, TAB_FRAMES, box, PROFILE_KIT.sprites)}
              onClick={() => onTab(id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="visually-hidden">{label}</span>
              <span className="profile-tab__lit">
                <KitSprite sheet={PROFILE_TEXT} id={lit} at={[centred(PROFILE_TEXT, lit, box[2]), P.tabWordY]} />
              </span>
              <span className="profile-tab__dim">
                <KitSprite sheet={PROFILE_TEXT} id={`${lit}_dim`} at={[centred(PROFILE_TEXT, `${lit}_dim`, box[2]), P.tabWordY]} />
              </span>
            </button>
          )
        })}
      </div>
      <div id="profile-panel" className="profile-group" role="tabpanel" aria-labelledby={`profile-tab-${tab}`}>
        {content}
      </div>
    </RoomScene>
  )
}
