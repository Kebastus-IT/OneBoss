import { Link, useLocation } from 'react-router'
import { register } from '../api/auth.js'
import DungeonField from '../components/auth/DungeonField.jsx'
import DungeonPanel from '../components/auth/DungeonPanel.jsx'
import DungeonWarnings from '../components/auth/DungeonWarnings.jsx'
import { SIGNUP, at, getPanelScale } from '../components/auth/panels.js'
import { useAuthForm } from '../components/auth/useAuthForm.js'
import { usePixelScale } from '../lib/sprite.js'

// Warning (layout.json) for each field when it breaks the rules; the same rules as registerSchema
// on the server (server/src/routes/auth.js), which also uses these when it refuses a field
const HINTS = {
  username: 'name_length',
  email: 'check_email',
  password: 'password_length',
  repeat: 'passwords_mismatch',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const lengthBetween = (text, min, max) => text.length >= min && text.length <= max

function check(v) {
  const wrong = {}
  if (!lengthBetween(v.username.trim(), 3, 30)) wrong.username = HINTS.username
  if (!EMAIL.test(v.email.trim())) wrong.email = HINTS.email
  if (!lengthBetween(v.password, 6, 30)) wrong.password = HINTS.password
  if (v.repeat !== v.password) wrong.repeat = HINTS.repeat
  return wrong
}

export default function SignupScreen() {
  const { search } = useLocation()
  const scale = usePixelScale(getPanelScale)
  const form = useAuthForm({
    initial: { username: '', email: '', password: '', repeat: '' },
    check,
    hints: HINTS,
    send: register,
  })

  // The window is in English, so are the names screen readers hear
  return (
    <section className="entry__center" aria-labelledby="signup-title" lang="en">
      <h1 id="signup-title" className="visually-hidden">
        Sign up
      </h1>
      <DungeonPanel sheet={SIGNUP} scale={scale}>
        <form className="dungeon__form" noValidate onSubmit={form.submit} aria-busy={form.pending}>
          <DungeonField
            spot={SIGNUP.fields.username}
            {...form.field('username')}
            aria-label="Username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            data-autofocus
          />
          <DungeonField
            spot={SIGNUP.fields.email}
            {...form.field('email')}
            type="email"
            aria-label="Email"
            autoComplete="email"
            spellCheck={false}
            maxLength={254}
          />
          <DungeonField
            spot={SIGNUP.fields.password}
            {...form.field('password')}
            type="password"
            aria-label="Password"
            autoComplete="new-password"
            maxLength={30}
          />
          <DungeonField
            spot={SIGNUP.fields.repeat}
            {...form.field('repeat')}
            type="password"
            aria-label="Repeat password"
            autoComplete="new-password"
            maxLength={30}
          />

          <button type="submit" className="dungeon__button" style={at(SIGNUP.submit)} disabled={form.pending}>
            <span className="visually-hidden">Sign up</span>
          </button>
          <Link to={{ pathname: '/login', search }} className="dungeon__button" style={at(SIGNUP.other)}>
            <span className="visually-hidden">Already have an account? Log in</span>
          </Link>

          <DungeonWarnings sheet={SIGNUP} below={form.below} general={form.general} idFor={form.warningId} />
        </form>
      </DungeonPanel>
    </section>
  )
}
