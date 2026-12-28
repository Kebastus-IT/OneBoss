// Each health pip is 40 HP and each speed pip is 25 world pixels per second.
export const HERO_STATS = {
  archer: { maxHp: 80, speed: 100, attack: 'arrow', damage: 10, cooldownMs: 350, projectileSpeed: 220 },
  warrior: { maxHp: 200, speed: 50, attack: 'sword', damage: 25, cooldownMs: 600, reach: 44, halfAngle: 50 * Math.PI / 180 },
  druid: { maxHp: 120, speed: 75, attack: 'pollen', damage: 8, cooldownMs: 550, projectileSpeed: 135 },
};
// Each hero contributes a solo health budget based on their sustained damage.
const BOSS_HP_BY_HERO = { archer: 600, warrior: 700, druid: 260 };

export function bossBalance(party) {
  const extraPlayers = party.length - 1;
  const baseHp = party.reduce((sum, player) => sum + BOSS_HP_BY_HERO[player.hero], 0);
  return {
    // Add 10% per extra player for the time teammates can attack while one dodges.
    maxHp: Math.round(baseHp * (1 + extraPlayers * 0.1)),
    slamIntervalMs: 5000 - 500 * extraPlayers,
    doubleSlamEvery: party.length >= 3 ? 2 : 3,
  };
}

export const ARROW_VOLLEY = {
  batches: 3, intervalMs: 200, cooldownMs: 5000, damage: 2,
  offsets: [-14, -7, 0, 7, 14].map(degrees => degrees * Math.PI / 180),
};

export const SHIELD = { durationMs: 3000, cooldownMs: 8000, damageMultiplier: 0.5 };

export const GROVE = { radius: 60, healing: 8, intervalMs: 500, durationMs: 3000, cooldownMs: 10_000 };

export function healInGrove(player, grove, elapsedMs) {
  if (!player.active || player.hp <= 0 || player.hp >= player.maxHp) return;
  // Overlapping groves share a healing interval per recipient. Use scheduled
  // tick times so a late simulation step doesn't skip the next regular heal.
  if (grove.nextHealAt < player.nextGroveHealAt) return;
  if (Math.hypot(player.x - grove.x, player.y - grove.y) > GROVE.radius) return;
  player.nextGroveHealAt = grove.nextHealAt + GROVE.intervalMs;
  player.lastHeal = Math.min(player.maxHp - player.hp, GROVE.healing);
  player.hp += player.lastHeal;
  player.healUntil = elapsedMs + 400;
  return true;
}

const HIT_IMMUNITY_MS = 600;

export function damagePlayer(player, damage, elapsedMs) {
  if (!player.active || player.hp <= 0 || elapsedMs < player.hitUntil) return false;

  const amount = elapsedMs < player.shieldUntil ? damage * SHIELD.damageMultiplier : damage;
  player.lastDamage = Math.min(player.hp, amount);
  player.hp -= player.lastDamage;
  player.hitUntil = elapsedMs + HIT_IMMUNITY_MS;
  if (player.hp === 0) {
    player.moveX = player.moveY = 0;
    player.moving = false;
    player.shieldUntil = 0;
    player.healUntil = 0;
    player.swing = null;
    player.volley = null;
  }
  return true;
}

// The six sword poses total 490 ms. Contact starts on the fourth pose.
export const SWING_CUT_MS = 210;
export const SWING_CONTACT_MS = 250;
export const SWING_DURATION_MS = 490;

// World coordinates for the native sealed-arena.png. The floor begins below the wall.
export const ARENA = { width: 896, height: 448 };
export const FLOOR = { left: 80, right: 816, top: 136, bottom: 420 };
// Starting bounds for the 240px head. Each room slides its own copy along the wall.
export const BOSS = { left: 328, right: 568, top: 43, bottom: 113 };

// Hand positions relative to the bottom center of each 32px body frame.
const HANDS = {
  archer: { left: -9.5, right: 9.5, height: 8.5 },
  warrior: { left: -6.5, right: 6.5, height: 8.5 },
  druid: { left: -6.5, right: 6.5, height: 9.5 },
};

export function weaponGrip(player) {
  const hand = HANDS[player.hero];
  return { x: player.x + hand[player.facing], y: player.y - hand.height };
}

export function outsideArena(x, y) {
  return x < 0 || x > ARENA.width || y < 0 || y > ARENA.height;
}

// A segment check prevents a fast arrow from skipping over the boss between ticks.
// 1 is before server update, 2 is proposed position
export function hitsBoss(x1, y1, x2, y2, bounds) {
  let start = 0;
  let end = 1;
  for (const [origin, change, min, max] of [
    [x1, x2 - x1, bounds.left, bounds.right],
    [y1, y2 - y1, bounds.top, bounds.bottom],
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

// Check the nearest point, the corners and the edges of the swing against the boss.
export function swordHitsBoss(grip, angle, reach, halfAngle, bounds) {
  const nearestX = Math.max(bounds.left, Math.min(grip.x, bounds.right));
  const nearestY = Math.max(bounds.top, Math.min(grip.y, bounds.bottom));
  const points = [
    [nearestX, nearestY], [bounds.left, bounds.top], [bounds.right, bounds.top],
    [bounds.left, bounds.bottom], [bounds.right, bounds.bottom],
  ];
  for (const [x, y] of points) {
    const dx = x - grip.x;
    const dy = y - grip.y;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) continue;
    if (dx * Math.cos(angle) + dy * Math.sin(angle) >= distance * Math.cos(halfAngle)) return true;
  }
  for (const edge of [angle - halfAngle, angle + halfAngle]) {
    if (hitsBoss(grip.x, grip.y, grip.x + reach * Math.cos(edge), grip.y + reach * Math.sin(edge), bounds)) return true;
  }
  return false;
}

// Check the hero's feet against the floor directly in front of the mouth.
export function biteZone(x) {
  return { x, width: 96, top: FLOOR.top, bottom: FLOOR.top + 32 };
}
export const BITE_DAMAGE = 40;
export const BITE_COOLDOWN_MS = 4000;

export function inBiteZone(player, zone) {
  return Math.abs(player.x - zone.x) <= zone.width / 2
    && player.y >= zone.top && player.y <= zone.bottom;
}

// Slam timing uses the same clock as the room simulation, in milliseconds.
export const SLAM_FIRST_MS = 2500;
// The fist's 110px contact slot is 116px below the wall anchor and 24px deep.
export const SLAM_WIDTH = 110;
export const SLAM_Y = 126 + 116 + 12;
const SLAM_FRONT = SLAM_Y + 12;
// The arm widens as the stone courses descend. These bands cover the solid
// silhouette from the back wall to the front edge of the 24px-deep fist.
const SLAM_SECTIONS = [
  { top: FLOOR.top, bottom: 152, width: 70 },
  { top: 152, bottom: 180, width: 82 },
  { top: 180, bottom: 206, width: 96 },
  { top: 206, bottom: SLAM_FRONT, width: SLAM_WIDTH },
];
const HERO_CLEARANCE = 16;
export const SLAM_DAMAGE = 60;
export const PULSE_SPEED = 260;
export const PULSE_DAMAGE = 20;

function slamLane(x, hand) {
  return { hand, x, y: SLAM_Y, sections: SLAM_SECTIONS };
}

export function touchesSlam(player, lane) {
  return lane.sections.some(section =>
    player.y >= section.top && player.y <= section.bottom &&
    Math.abs(player.x - lane.x) <= section.width / 2);
}

// Pick the shortest exit with enough room for the sprite, including between
// two fists. The floor in front of the fist is always a valid fallback.
export function slamExit(player, lane, lanes) {
  const side = SLAM_WIDTH / 2 + HERO_CLEARANCE;
  const front = { x: player.x, y: SLAM_FRONT + HERO_CLEARANCE };
  let exit = front;
  let distance = front.y - player.y;
  for (const x of [lane.x - side, lane.x + side]) {
    if (x < FLOOR.left || x > FLOOR.right || lanes.some(other => Math.abs(x - other.x) < side)) continue;
    if (Math.abs(x - player.x) < distance) {
      exit = { x, y: player.y };
      distance = Math.abs(x - player.x);
    }
  }
  return exit;
}

export function slamPellets(lane) {
  const pellets = [];
  // Seven shots per side, with a slight spread along the arm.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const y = FLOOR.top + 8 + i * 19;
      const section = lane.sections.find(part => y <= part.bottom);
      const angle = (i - 3) * 0.045;
      pellets.push({
        x: lane.x + side * (section.width / 2 + 4), y,
        dx: side * Math.cos(angle), dy: Math.sin(angle), delayMs: 0,
      });
    }
  }
  // The front edge fires three rows of five, spaced in time rather than
  // spawning shots halfway down the floor.
  for (let row = 0; row < 3; row++) {
    for (let column = -2; column <= 2; column++) {
      const angle = column * 0.04;
      pellets.push({
        x: lane.x + column * 20, y: SLAM_FRONT + 4,
        dx: Math.sin(angle), dy: Math.cos(angle), delayMs: row * 90,
      });
    }
  }
  return pellets;
}

export function slamLanes(players, slamCount, doubleSlamEvery, bossX = ARENA.width / 2) {
  const index = slamCount % players.length;
  const x = players[index].x;
  // The boss faces the party, so its right hand appears on screen left.
  const onLeft = x < bossX;
  if ((slamCount + 1) % doubleSlamEvery !== 0) {
    return [slamLane(x, onLeft ? 'right' : 'left')];
  }

  // Check the next players in rotation. Keep the two lanes clear of each other.
  const others = [...players.slice(index + 1), ...players.slice(0, index)];
  const partner = others.find(player => Math.abs(player.x - x) > SLAM_WIDTH);
  const otherX = partner?.x ?? ARENA.width * (x < ARENA.width / 2 ? 0.75 : 0.25);
  return [slamLane(Math.min(x, otherX), 'right'), slamLane(Math.max(x, otherX), 'left')];
}

export const PULSE_HIT_RADIUS = 9; // projectile radius plus the player's small foot area

export function hitsPlayer(x1, y1, x2, y2, playerX, playerY) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((playerX - x1) * dx + (playerY - y1) * dy) / lengthSquared));
  return Math.hypot(playerX - (x1 + t * dx), playerY - (y1 + t * dy)) <= PULSE_HIT_RADIUS;
}
