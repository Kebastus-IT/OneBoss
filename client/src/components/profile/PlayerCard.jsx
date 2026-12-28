import { at } from '../auth/panels.js'
import KitSprite from '../lobby/KitSprite.jsx'
import { LIST_KIT, ROOM_KIT, ROOM_TEXT, stripStyle } from '../lobby/lobbyUi.js'
import SpriteButton from '../room/SpriteButton.jsx'
import { centred } from '../room/roomUi.js'
import { BAR_FILL, BAR_TRACK, PROFILE, PROFILE_KIT, PROFILE_TEXT, formatDate, percent } from './profileUi.js'

const P = PROFILE
const NAMES = { archer: 'Archer', warrior: 'Warrior', druid: 'Druid' }

// A label drawn as a picture, with its words for screen readers
function Label({ id, at: place, children }) {
  return (
    <dt>
      <KitSprite sheet={PROFILE_TEXT} id={id} at={place} />
      <span className="visually-hidden">{children}</span>
    </dt>
  )
}

/*
  The player card on the left: the favourite hero's portrait (an empty one without matches),
  the name, when they joined, their email, favourite hero, win rate with its bar, DELETE ACCOUNT.
  profile: GET /api/profile (api/profile.js). onDelete() opens the window that asks the password.
*/
export default function PlayerCard({ images, profile, onDelete, deleteRef }) {
  const { user, totals, favouriteHero } = profile
  const rate = totals.winRate === null ? null : percent(totals.winRate)
  const fill = rate ? Math.round((P.winRate.fillWidth * rate) / 100) : 0
  const W = P.winRate

  return (
    <section className="profile-group" aria-label="Player">
      <span className="kit-box" style={stripStyle(images.roomKit, ['section'], P.card, ROOM_KIT.sprites)} />
      <KitSprite sheet={PROFILE_TEXT} id="txt_profile" at={P.title} />
      {P.separators.map((box) => (
        <span key={box[1]} className="kit-box" style={stripStyle(images.kit, ['card_separator'], box, LIST_KIT.sprites)} />
      ))}
      {favouriteHero ? (
        <KitSprite sheet={ROOM_KIT} id={`portrait_${favouriteHero}_l`} at={P.portrait} />
      ) : (
        <KitSprite sheet={PROFILE_KIT} id="portrait_empty_l" at={P.portrait} />
      )}
      <h2 className="kit-text profile-centre profile-cut" style={at(P.nick)} title={user.username}>
        {user.username}
      </h2>

      <dl className="profile-group">
        <Label id="txt_member_since" at={P.memberSince.label}>
          Member since
        </Label>
        <dd className="kit-text" style={at(P.memberSince.value)}>
          {formatDate(user.createdAt)}
        </dd>

        <Label id="txt_email" at={P.email.label}>
          Email
        </Label>
        <dd className="kit-text profile-cut" style={at(P.email.value)} title={user.email}>
          {user.email}
        </dd>

        <Label id="txt_favourite_hero" at={P.favourite.label}>
          Favourite hero
        </Label>
        {favouriteHero ? (
          <dd>
            <KitSprite sheet={ROOM_TEXT} id={`txt_${favouriteHero}`} at={P.favourite.value} />
            <span className="visually-hidden">{NAMES[favouriteHero]}</span>
          </dd>
        ) : (
          <dd className="kit-text profile-dim" style={at(P.favourite.none)}>
            <span aria-hidden="true">-</span>
            <span className="visually-hidden">None yet</span>
          </dd>
        )}

        <Label id="txt_win_rate" at={W.label}>
          Win rate
        </Label>
        <dd className={`kit-text profile-right${rate === null ? ' profile-dim' : ''}`} style={at(W.value)}>
          {rate === null ? (
            <>
              <span aria-hidden="true">-</span>
              <span className="visually-hidden">No matches yet</span>
            </>
          ) : (
            `${rate}%`
          )}
        </dd>
      </dl>
      <span className="kit-box" style={stripStyle(images.profileKit, [BAR_TRACK], W.track, PROFILE_KIT.sprites)} />
      {fill > 0 && (
        <span className="kit-box" style={stripStyle(images.profileKit, [BAR_FILL], [...W.fill, fill, W.fillHeight], PROFILE_KIT.sprites)} />
      )}

      <SpriteButton
        kit={images.kit}
        box={P.deleteAccount.box}
        label="Delete account"
        buttonRef={deleteRef}
        onClick={onDelete}
        word={[PROFILE_TEXT, 'txt_delete_account', centred(PROFILE_TEXT, 'txt_delete_account', P.deleteAccount.box[2]), P.deleteAccount.wordY]}
      />
    </section>
  )
}
