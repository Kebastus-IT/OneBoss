import { ARENA, BOSS } from './combat.js';

const CENTER = ARENA.width / 2;
const RANGE = 160;
const MIN_TRAVEL = 80;
const SPEED = 80; // Average pixels per second, including the ease at each end.

function pauseMs() {
  return 1800 + Math.random() * 1200;
}

export class BossMotion {
  x = CENTER;
  waitMs = pauseMs();
  slide = null;

  get bounds() {
    const offset = this.x - CENTER;
    return { ...BOSS, left: BOSS.left + offset, right: BOSS.right + offset };
  }

  startSlide() {
    // Pick uniformly from the available wall on either side, skipping short hops.
    const left = Math.max(0, this.x - MIN_TRAVEL - (CENTER - RANGE));
    const right = Math.max(0, CENTER + RANGE - (this.x + MIN_TRAVEL));
    const pick = Math.random() * (left + right);
    const target = Math.round(pick < left ? CENTER - RANGE + pick : this.x + MIN_TRAVEL + pick - left);
    this.slide = { from: this.x, target, elapsed: 0, duration: Math.abs(target - this.x) / SPEED * 1000 };
  }

  advance(tickMs) {
    if (!this.slide) {
      this.waitMs -= tickMs;
      if (this.waitMs > 0) return;
      this.startSlide();
    }

    const slide = this.slide;
    slide.elapsed += tickMs;
    const t = Math.min(1, slide.elapsed / slide.duration);
    const eased = t * t * (3 - 2 * t);
    this.x = slide.from + (slide.target - slide.from) * eased;
    if (t === 1) {
      this.slide = null;
      this.waitMs = pauseMs();
    }
  }
}
