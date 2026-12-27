// Durations use the arena's simulation clock. Each attack supplies its own timing.
// Give the slowest hero time to react before the exported windup starts.
const SLAM_LEAD_MS = 400;
export const SLAM_TIMING = {
  leadMs: SLAM_LEAD_MS, warning: SLAM_LEAD_MS + 380, windup: 740, impact: 740, recovery: 380,
};

// The jaw closes on frame 5 at 575ms, then holds for 65ms before recovering.
const BITE_LEAD_MS = 300;
export const BITE_TIMING = {
  leadMs: BITE_LEAD_MS, warning: BITE_LEAD_MS + 235, windup: 340, impact: 65, recovery: 505,
};

export function startAttack(kind, target, timing, startedAt) {
  return { kind, target, timing, startedAt, phase: 'warning', progress: 0, impacted: false };
}

export function advanceAttack(attack, now, onImpact) {
  if (!attack) return null;

  let elapsed = now - attack.startedAt;
  for (const phase of ['warning', 'windup', 'impact', 'recovery']) {
    const duration = attack.timing[phase];
    // Resolve contact even if a tick crosses the entire impact phase.
    if (phase === 'impact' && !attack.impacted) {
      attack.impacted = true;
      onImpact(attack);
    }
    if (elapsed < duration) {
      attack.phase = phase;
      attack.progress = elapsed / duration;
      return attack;
    }
    elapsed -= duration;
  }
  return null;
}