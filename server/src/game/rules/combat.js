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

// Slam timing uses the same clock as the room simulation, in milliseconds.
export const SLAM_FIRST_MS = 2500;
export const SLAM_INTERVAL_MS = 5000;
export const SLAM_IMPACT_MS = 680;
export const SLAM_DURATION_MS = 1360;
export const SLAM_ORIGIN = { x: 260, y: 126 };
export const PULSE_SPEED = 65;
export const PULSE_DAMAGE = 20;
export const PLAYER_MAX_HP = 100;
export const PULSE_HIT_RADIUS = 9; // projectile radius plus the player's small foot area

export function hitsPlayer(x1, y1, x2, y2, playerX, playerY) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((playerX - x1) * dx + (playerY - y1) * dy) / lengthSquared));
  return Math.hypot(playerX - (x1 + t * dx), playerY - (y1 + t * dy)) <= PULSE_HIT_RADIUS;
}
