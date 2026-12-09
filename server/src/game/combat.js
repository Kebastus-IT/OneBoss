export const BOSS_MAX_HP = 100;
export const SHOT_DAMAGE = 10;
export const SHOT_SPEED = 220;
export const SHOT_COOLDOWN_MS = 350;
export const BOSS = { left: 148, right: 252, top: 0, bottom: 64 };

// A segment check prevents a fast arrow from skipping over the boss between ticks.
// 1 is before server update, 2 is proposed position
export function hitsBoss(x1, y1, x2, y2) {
  let start = 0;
  let end = 1;
  for (const [origin, change, min, max] of [
    [x1, x2 - x1, BOSS.left, BOSS.right],
    [y1, y2 - y1, BOSS.top, BOSS.bottom],
  ]) {
    if (change === 0) {
      if (origin < min || origin > max) return false;
      continue;
    }
    const a = (min - origin) / change;
    const b = (max - origin) / change;
    start = Math.max(start, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
    if (start > end) return false;
  }
  return true;
}
