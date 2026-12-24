import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { login } from '../api/auth.js'
import DungeonField from '../components/auth/DungeonField.jsx'
import DungeonPanel from '../components/auth/DungeonPanel.jsx'
import DungeonWarnings from '../components/auth/DungeonWarnings.jsx'
import { CHECKBOX, LOGIN, at, getPanelScale, sprite } from '../components/auth/panels.js'
import { useAuthForm } from '../components/auth/useAuthForm.js'
import { usePixelScale } from '../lib/sprite.js'
import { stubPath } from '../utils/stubPath.js'

// Which warning (layout.json) goes under which empty field
function check(v) {
  const wrong = {}
  if (!v.username.trim()) wrong.username = 'enter_name'
  if (!v.password) wrong.password = 'enter_password'
  return wrong
}

export default function LoginScreen() {
  const { search } = useLocation()
  const scale = usePixelScale(getPanelScale)
  const [remember, setRemember] = useState(true)
  const form = useAuthForm({
    initial: { username: '', password: '' },
    check,
    send: (v) => login({ ...v, remember }),
  })
  const tick = remember ? CHECKBOX.frames.on : CHECKBOX.frames.off

  // The window is in English, so are the names screen readers hear
  return (
    <section className="entry__center" aria-labelledby="login-title" lang="en">
      <h1 id="login-title" className="visually-hidden">
        Log in
      </h1>
      <DungeonPanel sheet={LOGIN} scale={scale}>
        <form className="dungeon__form" noValidate onSubmit={form.submit} aria-busy={form.pending}>
          <DungeonField
            spot={LOGIN.fields.username}
            {...form.field('username')}
            aria-label="Username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            data-autofocus
          />
          <DungeonField
            spot={LOGIN.fields.password}
            {...form.field('password')}
            type="password"
            aria-label="Password"
            autoComplete="current-password"
            maxLength={30}
          />

          <span
            className="dungeon__tick"
            style={{ ...at(LOGIN.tick), ...sprite(CHECKBOX.src, [CHECKBOX.w * 2, CHECKBOX.h], [CHECKBOX.w * tick, 0]) }}
          />
          <label className="dungeon__remember" style={at(LOGIN.remember)}>
            <input
              type="checkbox"
              className="visually-hidden"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span className="visually-hidden">Remember me</span>
          </label>
          <Link to={stubPath('Окно входа: FORGOT?')} className="dungeon__button" style={at(LOGIN.forgot)}>
            <span className="visually-hidden">Forgot password?</span>
          </Link>

          <button type="submit" className="dungeon__button" style={at(LOGIN.submit)} disabled={form.pending}>
            <span className="visually-hidden">Log in</span>
          </button>
          {/* ?next= goes along: after signing up, the player still ends up where they were headed */}
          <Link to={{ pathname: '/signup', search }} className="dungeon__button" style={at(LOGIN.other)}>
            <span className="visually-hidden">Sign up</span>
          </Link>

          <DungeonWarnings sheet={LOGIN} below={form.below} general={form.general} idFor={form.warningId} />
        </form>
      </DungeonPanel>
    </section>
  )
}
