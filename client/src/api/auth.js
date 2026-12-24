// Requests to /api/auth. In development Vite passes /api on to the Express server (vite.config.js).

// Thrown when a request fails. status 0 = no answer at all (offline, server down).
export class ApiError extends Error {
  constructor(status, data = {}) {
    super(data.error || `Request failed with status ${status}`)
    this.status = status
    this.data = data
  }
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
