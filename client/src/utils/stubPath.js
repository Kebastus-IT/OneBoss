// Every button whose screen is not built yet leads to the stub.
// `from` says which button it was, so it is clear what to build next:
//   navigate(stubPath('Меню: настройки'))   or   <Link to={stubPath('Меню: настройки')}>
export function stubPath(from) {
  return `/stub?${new URLSearchParams({ from })}`
}
