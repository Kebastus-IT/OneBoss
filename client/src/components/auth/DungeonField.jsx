import { FIELD, at } from './panels.js'

// Numbers from layout.json for DungeonPanel.css: frame size, which frame is which, the shake
const FIELD_VARS = {
  '--fw': FIELD.w,
  '--fh': FIELD.h,
  '--frames': FIELD.frameCount,
  '--f-normal': FIELD.frames.normal,
  '--f-focus': FIELD.frames.focus,
  '--f-error': FIELD.frames.error,
  '--shake-from': FIELD.frames.shake[0],
  '--shake-to': FIELD.frames.shake.at(-1),
  '--shake-count': FIELD.frames.shake.length,
  '--shake-time': `${FIELD.frames.shake.length * FIELD.shake_frame_ms}ms`,
  backgroundImage: `url(${FIELD.src})`,
}

/*
  One text field drawn from field_sheet.png: normal, orange while typing, red with an error.
  A new error shakes it (the typed text shakes along), then it stays red.
  - spot:  the field's entry in layout.json: { x, y, w, h, sprite_x, sprite_y }
  - error: the field is red
  - shake: how many attempts have failed; a new number replays the shake (only when red)
  Everything else goes to the <input>.
*/
export default function DungeonField({ spot, error, shake, ...inputProps }) {
  // Switching between two copies of the same animation restarts it without re-creating the input
  const replay = error && shake ? (shake % 2 ? 'a' : 'b') : undefined
  return (
    <span
      className={error ? 'dungeon__field is-error' : 'dungeon__field'}
      style={{ ...FIELD_VARS, ...at([spot.sprite_x, spot.sprite_y, FIELD.w, FIELD.h]) }}
      data-shake={replay}
    >
      <input
        {...inputProps}
        className="dungeon__input"
        style={at([FIELD.field_offset.x, FIELD.field_offset.y, spot.w, spot.h])}
        aria-invalid={error}
        data-shake={replay}
      />
    </span>
  )
}
