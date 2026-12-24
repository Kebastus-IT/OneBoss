import { useId, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../../api/auth.js'

// Where players go once they are signed in: the room list
const AFTER_AUTH = '/lobby'

// ?next=/join/K7QM2X: a page that sent the player here to sign in first (an invite link).
// Only a path on this site: never another address.
function nextPage(params) {
  const next = params.get('next')
  return next && /^\/(?![/\\])/.test(next) ? next : AFTER_AUTH
}

/*
  What is wrong right now. Warning names are the keys in layout.json (warnings.messages):
  - red:     fields drawn red, in the order they are on screen
  - below:   { field: warning } shown under that field
  - general: a warning not about one field (shown above the main button), or null
*/
const NONE = { red: [], below: {}, general: null }
const onlyGeneral = (general) => ({ ...NONE, general })

// Turns a failed request (ApiError from api/auth.js) into what the player sees
function explain(err, hints) {
  if (!(err instanceof ApiError)) {
    console.error(err) // a bug in the client, not an answer from the server
    return onlyGeneral('server_error')
  }
  const { status, data } = err
  if (status === 401) {
    return { red: ['username', 'password'], below: { password: 'wrong_credentials' }, general: null }
  }
  if (status === 409) {
    const field = data.field === 'email' ? 'email' : 'username'
    return { red: [field], below: { [field]: field === 'email' ? 'email_taken' : 'name_taken' }, general: null }
  }
  // The server refused a field the form let through: show that field's own warning
  if (status === 400 && data.fields) {
    const red = Object.keys(data.fields).filter((name) => name in hints)
    if (red.length) return { red, below: Object.fromEntries(red.map((name) => [name, hints[name]])), general: null }
  }
  if (status === 429) return onlyGeneral('too_many_attempts')
  // 0: no answer; 5xx without our JSON: the dev proxy (or hosting) could not reach the server
  if (status === 0 || (status >= 500 && !data.error)) return onlyGeneral('no_connection')
  return onlyGeneral('server_error')
}

/*
  State of the login and sign-up forms.
  - initial:       starting values, e.g. { username: '', password: '' }
  - check(values): { field: warning } for every wrong field, in screen order ({} = all good)
  - hints:         { field: warning } to show when the server refuses that field
  - send(values):  the request; throws ApiError when the server says no
*/
export function useAuthForm({ initial, check, hints = {}, send }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const id = useId()
  const [values, setValues] = useState(initial)
  const [problem, setProblem] = useState(NONE)
  const [pending, setPending] = useState(false)
  // Counts failed attempts: every new one shakes the red fields again
  const [failures, setFailures] = useState(0)

  // Show the problem and put the cursor into the first red field
  function fail(next, formElement) {
    setProblem(next)
    setFailures((n) => n + 1)
    if (next.red.length) formElement.elements.namedItem(next.red[0])?.focus()
  }

  async function submit(e) {
    e.preventDefault()
    const formElement = e.currentTarget
    if (pending) return
    const below = check(values)
    const red = Object.keys(below)
    if (red.length) {
      fail({ red, below, general: null }, formElement)
      return
    }
    setPending(true)
    setProblem(NONE)
    try {
      await send(values)
      navigate(nextPage(params))
    } catch (err) {
      setPending(false)
      fail(explain(err, hints), formElement)
    }
  }

  const warningId = (name) => `${id}-${name}`

  // Props for one <DungeonField>: <DungeonField {...field('username')} />
  function field(name) {
    return {
      name,
      value: values[name],
      onChange(e) {
        const { value } = e.target
        setValues((v) => ({ ...v, [name]: value }))
        // Typing into a red field clears it and its warning.
        // Red fields left without any warning at all clear too (after "wrong username or password").
        setProblem((p) => {
          if (!p.red.includes(name)) return p
          const below = { ...p.below }
          delete below[name]
          const anyLeft = Object.keys(below).length > 0 || p.general
          return { ...p, below, red: anyLeft ? p.red.filter((f) => f !== name) : [] }
        })
      },
      error: problem.red.includes(name),
      shake: failures,
      'aria-describedby': problem.below[name] ? warningId(name) : undefined,
    }
  }

  return { pending, submit, field, below: problem.below, general: problem.general, warningId }
}
