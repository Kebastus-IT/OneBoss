import { WARNINGS, at, sprite } from './panels.js'

// One message from warnings_sheet.png. place is from layout.json: { x, y } or { x, y, w, align: 'center' }
function Warning({ id, name, place }) {
  const { index, w, text } = WARNINGS.byKey[name]
  const { w: cellWidth, h } = WARNINGS.cell
  const x = place.align === 'center' ? place.x + Math.floor((place.w - w) / 2) : place.x
  return (
    <span
      id={id}
      className="dungeon__warning"
      style={{ ...at([x, place.y, w, h]), ...sprite(WARNINGS.src, [cellWidth, h * WARNINGS.rows], [0, index * h]) }}
    >
      {/* The picture is the text; screen readers get it as words */}
      <span className="visually-hidden">{text}</span>
    </span>
  )
}

/*
  All current warnings of a window: one under each field that has one,
  and a general one (no connection, server error...) above the main button.
  - sheet:   LOGIN or SIGNUP from panels.js
  - below:   { field: warning key }, from useAuthForm
  - general: warning key or null
  - idFor:   field => id, so the field can point to its warning (aria-describedby)
*/
export default function DungeonWarnings({ sheet, below, general, idFor }) {
  return (
    <div className="dungeon__warnings" role="alert">
      {Object.entries(below).map(([field, name]) => (
        <Warning key={field} id={idFor(field)} name={name} place={sheet.warnings[field]} />
      ))}
      {general && <Warning name={general} place={sheet.general} />}
    </div>
  )
}
