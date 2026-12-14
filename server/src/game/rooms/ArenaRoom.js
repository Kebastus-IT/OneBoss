import { Room } from '@colyseus/core';
import { BOSS_MAX_HP, SHOT_DAMAGE, SHOT_SPEED, SHOT_COOLDOWN_MS, hitsBoss,
  SLAM_FIRST_MS, SLAM_INTERVAL_MS, SLAM_IMPACT_MS, SLAM_DURATION_MS, SLAM_ORIGIN,
  PULSE_SPEED, PULSE_DAMAGE, PLAYER_MAX_HP, hitsPlayer } from '../rules/combat.js';

const SPEED = 80;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class ArenaRoom extends Room {
  maxClients = 6;
  players = new Map();
  arrows = new Map();
  nextArrowId = 0;
  bossHp = BOSS_MAX_HP;
  pulses = new Map();
  nextPulseId = 0;
  elapsedMs = 0;
  nextSlamAt = SLAM_FIRST_MS;
  slamStartedAt = null;
  slamImpacted = false;
  outcome = 'playing';
  runId = 0;

  resetRun(requesterId) {
    this.runId++;
    this.outcome = 'playing';
    this.bossHp = BOSS_MAX_HP;
    this.arrows.clear();
    this.pulses.clear();
    this.elapsedMs = 0;
    this.nextSlamAt = SLAM_FIRST_MS;
    this.slamStartedAt = null;
    this.slamImpacted = false;
    let index = 0;
    for (const [id, player] of this.players) {
      Object.assign(player, this.newPlayer(index++));
      player.active = id === requesterId;
    }
  }

  newPlayer(index) {
    return { x: 200 + (index % 3 - 1) * 32, y: 170,
      moveX: 0, moveY: 0, facing: 'down', hp: PLAYER_MAX_HP, active: true, lastInput: Date.now(), lastShot: 0 };
  }

  finishRun(outcome) {
    this.outcome = outcome;
    this.arrows.clear();
    this.pulses.clear();
    this.slamStartedAt = null;
    for (const player of this.players.values()) player.moveX = player.moveY = 0;
  }

  onCreate() {
    this.onMessage('retry', (client, runId) => {
      const player = this.players.get(client.sessionId);
      if (!player || runId !== this.runId) return;
      if (this.outcome !== 'playing') this.resetRun(client.sessionId);
      else if (!player.active) player.active = true;
    });
    this.onMessage('ping', (client, sentAt) => {
      if (typeof sentAt === 'number' && Number.isFinite(sentAt)) client.send('pong', sentAt);
    });
    this.onMessage('fire', (client, aim) => {
      const player = this.players.get(client.sessionId);
      if (this.outcome !== 'playing' || !player || !player.active || player.hp <= 0 || !aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.y)) return;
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
      if (this.outcome !== 'playing' || !player || !player.active || player.hp <= 0 || !input || typeof input !== 'object') return;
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
      const tickMs = Math.min(delta, 100);
      const seconds = tickMs / 1000;
      if (this.outcome === 'playing' && [...this.players.values()].some(player => player.active)) {
        this.elapsedMs += tickMs;
        if (this.elapsedMs >= this.nextSlamAt) {
          this.slamStartedAt = this.nextSlamAt;
          this.nextSlamAt += SLAM_INTERVAL_MS;
          this.slamImpacted = false;
        }
        const slamElapsed = this.slamStartedAt === null ? null : this.elapsedMs - this.slamStartedAt;
        if (slamElapsed !== null && slamElapsed >= SLAM_IMPACT_MS && !this.slamImpacted) {
          this.slamImpacted = true;
          for (const angle of [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3]) {
            const id = String(this.nextPulseId++);
            this.pulses.set(id, { id, x: SLAM_ORIGIN.x, y: SLAM_ORIGIN.y,
              dx: Math.sin(angle), dy: Math.cos(angle) });
          }
        }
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
        for (const [id, pulse] of this.pulses) {
          const nextX = pulse.x + pulse.dx * PULSE_SPEED * seconds;
          const nextY = pulse.y + pulse.dy * PULSE_SPEED * seconds;
          let hit = false;
          for (const player of this.players.values()) {
            if (player.active && player.hp > 0 && hitsPlayer(pulse.x, pulse.y, nextX, nextY, player.x, player.y - 2)) {
              player.hp = Math.max(0, player.hp - PULSE_DAMAGE);
              if (player.hp === 0) player.moveX = player.moveY = 0;
              hit = true;
              break;
            }
          }
          if (hit || nextX < 0 || nextX > 400 || nextY < 0 || nextY > 225) {
            this.pulses.delete(id);
          } else {
            pulse.x = nextX;
            pulse.y = nextY;
          }
        }
        // If both sides reach zero in the same tick, the party wins.
        if (this.bossHp === 0) this.finishRun('victory');
        else if ([...this.players.values()].filter(player => player.active).every(player => player.hp === 0)) this.finishRun('defeat');
      }
      const currentSlam = this.slamStartedAt === null ? null : this.elapsedMs - this.slamStartedAt;
      this.broadcast('players', Array.from(this.players, ([id, p]) => ({ id, x: p.x, y: p.y, facing: p.facing, hp: p.hp, active: p.active })));
      this.broadcast('combat', { arrows: Array.from(this.arrows.values()), bossHp: this.bossHp,
        pulses: Array.from(this.pulses.values()),
        slamElapsed: currentSlam !== null && currentSlam < SLAM_DURATION_MS ? currentSlam : null,
        outcome: this.outcome, runId: this.runId });
    }, 50);
  }

  onJoin(client) {
    const player = this.newPlayer(this.players.size);
    player.active = this.outcome === 'playing';
    this.players.set(client.sessionId, player);
  }

  onLeave(client) {
    this.players.delete(client.sessionId);
  }
}





