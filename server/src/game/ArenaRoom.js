import { Room } from '@colyseus/core';
import { BOSS_MAX_HP, SHOT_DAMAGE, SHOT_SPEED, SHOT_COOLDOWN_MS, hitsBoss } from './combat.js';

const SPEED = 80;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class ArenaRoom extends Room {
  maxClients = 6;
  players = new Map();
  arrows = new Map();
  nextArrowId = 0;
  bossHp = BOSS_MAX_HP;

  onCreate() {
    this.onMessage('ping', (client, sentAt) => {
      if (typeof sentAt === 'number' && Number.isFinite(sentAt)) client.send('pong', sentAt);
    });
    this.onMessage('fire', (client, aim) => {
      const player = this.players.get(client.sessionId);
      if (!player || !aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.y)) return;
      const x = clamp(aim.x, -1, 1);
      const y = clamp(aim.y, -1, 1);
      const length = Math.hypot(x, y);
      const now = Date.now();
      if (length === 0 || now - player.lastShot < SHOT_COOLDOWN_MS) return;
      player.lastShot = now;
      const id = String(this.nextArrowId++);
      this.arrows.set(id, { id, x: player.x, y: player.y - 16, dx: x / length, dy: y / length });
    });
    this.onMessage('input', (client, input) => {
      const player = this.players.get(client.sessionId);
      if (!player || !input || typeof input !== 'object') return;
      const x = Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0;
      const y = Number.isFinite(input.y) ? clamp(input.y, -1, 1) : 0;
      const length = Math.hypot(x, y);
      player.moveX = length > 1 ? x / length : x;
      player.moveY = length > 1 ? y / length : y;
      if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
        const aimX = clamp(input.aimX, -1, 1);
        const aimY = clamp(input.aimY, -1, 1);
        if (aimX !== 0 || aimY !== 0) {
          player.facing = Math.abs(aimX) > Math.abs(aimY)
            ? (aimX > 0 ? 'right' : 'left')
            : (aimY > 0 ? 'down' : 'up');
        }
      }
      player.lastInput = Date.now();
    });

    this.setSimulationInterval((delta) => {
      const seconds = Math.min(delta, 100) / 1000;
      for (const player of this.players.values()) {
        // Stop if a browser loses focus or stops sending input.
        if (Date.now() - player.lastInput > 500) player.moveX = player.moveY = 0;
        player.x = clamp(player.x + player.moveX * SPEED * seconds, 5, 395);
        player.y = clamp(player.y + player.moveY * SPEED * seconds, 72, 225);
      }
      for (const [id, arrow] of this.arrows) {
        const nextX = arrow.x + arrow.dx * SHOT_SPEED * seconds;
        const nextY = arrow.y + arrow.dy * SHOT_SPEED * seconds;
        if (hitsBoss(arrow.x, arrow.y, nextX, nextY)) {
          this.bossHp = Math.max(0, this.bossHp - SHOT_DAMAGE);
          this.arrows.delete(id);
        } else if (nextX < 0 || nextX > 400 || nextY < 0 || nextY > 225) {
          this.arrows.delete(id);
        } else {
          arrow.x = nextX;
          arrow.y = nextY;
        }
      }
      this.broadcast('players', Array.from(this.players, ([id, p]) => ({ id, x: p.x, y: p.y, facing: p.facing })));
      this.broadcast('combat', { arrows: Array.from(this.arrows.values()), bossHp: this.bossHp });
    }, 50);
  }

  onJoin(client) {
    this.players.set(client.sessionId, {
      x: 200 + (this.players.size % 3 - 1) * 32, y: 170,
      moveX: 0, moveY: 0, facing: 'down', lastInput: Date.now(), lastShot: 0,
    });
  }

  onLeave(client) {
    this.players.delete(client.sessionId);
  }
}


