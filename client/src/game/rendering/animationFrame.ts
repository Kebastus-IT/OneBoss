// A single clock drives the whole strip, including the longer holds on the eyes.
export function frameAt(durations: number[], elapsed: number, loop = false) {
  if (loop) elapsed %= durations.reduce((sum, ms) => sum + ms, 0)
  for (let frame = 0; frame < durations.length; frame++) {
    if (elapsed < durations[frame]) return frame
    elapsed -= durations[frame]
  }
  return durations.length - 1
}
