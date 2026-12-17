import logoSheet from '../../assets/Open_Screen/OneBoss_blood_intro_sheet.png'
import tapSheet from '../../assets/Open_Screen/tap_all_grid.png'

// Frames are numbered left to right, top to bottom, starting from 0.

// OneBoss_blood_intro_sheet.png: 35 frames, 7 per row. How long each frame stays (ms).
// The sheet has no timings, so these follow the old Open_logo.gif; change them freely.
// The last frame stays on screen; when it appears, the flash fires.
const LOGO_TIMINGS = [
  100, 100, 100, 100, //               0–3   the logo on its own, before the strike
  40, 40, 40, 40, 40, 40, 40, 40, 40, 40, // 4–13  the glint runs over the letters, the sword goes in
  70, 70, 70, //                       14–16 the blood splashes
  60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, // 17–28 blood drips, sparks fly
  80, 80, 80, 80, //                   29–32 the sparks fade out
  100, 0, //                           33–34 hold on the clean final frame
]

export const LOGO = {
  src: logoSheet,
  frameWidth: 229,
  frameHeight: 72,
  columns: 7,
  steps: LOGO_TIMINGS.map((ms, frame) => ({ frame, ms })),
}

// tap_all_grid.png: [frame, ms]. Order and timings are taken from tap_intro_preview_x4.gif.
// Intro: the line is drawn, the band opens, the text appears. Plays once.
const TAP_INTRO = [
  [0, 40], [1, 40], [2, 40], [3, 40], [4, 40], [5, 40], [6, 40], [7, 40], [8, 40], [9, 120],
  [11, 40], [12, 40], [13, 40], [14, 40], [15, 90],
  [17, 50], [18, 50], [19, 50], [20, 50], [21, 50], [22, 50], [23, 50], [24, 230],
]

// Loop: the arrow bounces. Repeats forever after the intro.
const TAP_LOOP = [
  [27, 90], [28, 270], [31, 90], [32, 270], [35, 90], [36, 270], [39, 90], [24, 270],
]

export const TAP = {
  src: tapSheet,
  frameWidth: 236,
  frameHeight: 35,
  columns: 8,
  delay: 2000, // pause after the sword strikes (and the TV flashes on), before the line starts
  steps: [...TAP_INTRO, ...TAP_LOOP].map(([frame, ms]) => ({ frame, ms })),
  loopFrom: TAP_INTRO.length,
  // While the line is still growing, the whole frame is stretched so the line crosses the full screen
  sweepFrames: new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]),
  // Shown without animation when motion is turned off in the system
  staticFrame: 24,
}
