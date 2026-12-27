// Durations use the arena's simulation clock. Each attack supplies its own timing.
export const SLAM_TIMING = { warning: 300, windup: 820, impact: 220, recovery: 460 };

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