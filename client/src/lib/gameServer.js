// Vite proxies /api in development. In production Express serves the game and Colyseus together.
const defaultServer = import.meta.env.DEV
  ? `${window.location.protocol}//${window.location.hostname}:3000`
  : window.location.origin

export const GAME_SERVER_URL = import.meta.env.VITE_GAME_SERVER_URL || defaultServer
