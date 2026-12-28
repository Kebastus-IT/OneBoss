// Requests to /api/auth. In development Vite passes /api on to the Express server (vite.config.js).

// Thrown when a request fails. status 0 = no answer at all (offline, server down).
export class ApiError extends Error {
  constructor(status, data = {}) {
    super(data.error || `Request failed with status ${status}`)
    this.status = status
    this.data = data
  }
}

// Remember only the expected account ID. The server still authenticates every request.
const tabUserKey = 'oneboss:tabUserId'
let tabUserId = null
try {
  tabUserId = sessionStorage.getItem(tabUserKey)
} catch {
  // Storage can be disabled. The in-memory check still covers reconnects.
}

function rememberTabUser(userId) {
  tabUserId = userId
  try {
    if (userId) sessionStorage.setItem(tabUserKey, userId)
    else sessionStorage.removeItem(tabUserKey)
  } catch {
    // Keep the in-memory ID until the page reloads.
  }
}

export function matchesTabUser(userId) {
  if (!tabUserId) rememberTabUser(userId)
  return tabUserId === userId
}

async function post(path, body) {
  let res
  try {
    res = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data)
  rememberTabUser(path === 'logout' ? null : data.id)
  return data
}

// Both resolve with the user { id, username, email, createdAt }; the server also sets the login cookie
export function login({ username, password, remember }) {
  return post('login', { username, password, remember })
}

export function register({ username, email, password }) {
  return post('register', { username, email, password })
}

// Drops the login cookie
export function logout() {
  return post('logout', {})
}
