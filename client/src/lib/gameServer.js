// The Colyseus server (arena and lobby rooms). Not through the Vite proxy like /api:
// straight to port 3000, the same address game/network/MatchClient.ts uses.
export const GAME_SERVER_URL =
  import.meta.env.VITE_GAME_SERVER_URL || `${window.location.protocol}//${window.location.hostname}:3000`
