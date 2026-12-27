import { matchMaker, Room } from '@colyseus/core';
import { readArenaTicket } from '../roomTicket.js';
import { BOSS_MAX_HP, SHOT_DAMAGE, SHOT_SPEED, SHOT_COOLDOWN_MS, hitsBoss,
  ARENA, FLOOR, BOSS, weaponGrip, outsideArena, SLAM_FIRST_MS, SLAM_INTERVAL_MS, SLAM_IMPACT_MS,
  SLAM_DURATION_MS, SLAM_WIDTH, SLAM_Y, SLAM_DAMAGE, PULSE_ANGLES,
  PULSE_SPEED, PULSE_DAMAGE, PLAYER_MAX_HP, hitsPlayer } from '../rules/combat.js';

const SPEED = 80;
const COUNTDOWN_MS = 3000;
const LOAD_TIMEOUT_MS = 60_000;
const RETURN_TIMEOUT_MS = 30_000;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class ArenaRoom extends Room {
  maxClients = 6;
  players = new Map();
  arrows = new Map();
  nextArrowId = 0;
  bossHp = BOSS_MAX_HP;
  pulses = new Map();
  nextPulseId = 0;
  // null waits for the party, a positive value counts down, zero allows combat.
  countdownMs = 0;
  elapsedMs = 0;
  nextSlamAt = SLAM_FIRST_MS;
  slamStartedAt = null;
  slamX = 0;
  nextTarget = 0;
  slamImpacted = false;
  outcome = 'playing';
  runId = 0;

  get canPlay() {
    return this.outcome === 'playing' && this.countdownMs === 0;
  }

  resetRun(requesterId) {
    this.runId++;
    this.outcome = 'playing';
    this.bossHp = BOSS_MAX_HP;
    this.arrows.clear();
    this.pulses.clear();
    this.elapsedMs = 0;
    this.nextSlamAt = SLAM_FIRST_MS;
    this.nextTarget = 0;
    this.slamStartedAt = null;
    this.slamImpacted = false;
    let index = 0;
    for (const [id, player] of this.players) {
      Object.assign(player, this.newPlayer(index++));
      player.active = id === requesterId;
    }
  }

  newPlayer(index) {
    return { x: ARENA.width / 2 + (index - 2) * 32, y: 184, hitUntil: 0,
      moveX: 0, moveY: 0, aimX: 0, aimY: -1, moving: false, facing: 'right', hp: PLAYER_MAX_HP, active: true, lastInput: Date.now(), lastShot: 0 };
  }

  startSlam() {
    const targets = [...this.players.values()].filter(player => player.active && player.hp > 0);
    if (!targets.length) return;
    // Lock the lane when the warning appears. Walking away changes the outcome.
    this.slamX = targets[this.nextTarget % targets.length].x;
    this.nextTarget++;
    this.slamStartedAt = this.nextSlamAt;
    this.nextSlamAt += SLAM_INTERVAL_MS;
    this.slamImpacted = false;
  }

  impactSlam() {
    this.slamImpacted = true;
    for (const player of this.players.values()) {
      if (!player.active || player.hp <= 0 || Math.abs(player.x - this.slamX) > SLAM_WIDTH / 2) continue;
      player.hp = Math.max(0, player.hp - SLAM_DAMAGE);
      // The fan launches on impact. Don't count the same impact twice.
      player.hitUntil = this.elapsedMs + 400;
      if (!player.hp) player.moveX = player.moveY = 0;
    }
    for (const angle of PULSE_ANGLES) {
      const id = String(this.nextPulseId++);
      this.pulses.set(id, { id, x: this.slamX, y: SLAM_Y, dx: Math.sin(angle), dy: Math.cos(angle) });
    }
  }

  finishRun(outcome) {
    this.outcome = outcome;
    this.arrows.clear();
    this.pulses.clear();
    this.slamStartedAt = null;
    for (const player of this.players.values()) {
      player.moveX = player.moveY = 0;
      player.moving = false;
    }

    if (this.lobbyId) this.returnToLobby(outcome);
  }

  returnToLobby(outcome) {
    const lobby = matchMaker.getLocalRoomById(this.lobbyId);
    if (!lobby) return this.disconnect();
    return lobby.finishFight(this.roomId, outcome).catch(error => {
      console.error('Could not return the party to its lobby:', error);
    });
  }

  async onCreate({ lobbyId, heroes } = {}) {
    if (lobbyId) {
      this.lobbyId = lobbyId;
      this.countdownMs = null;
      this.roster = new Map(heroes.map(player => [player.id, player]));
      this.maxClients = this.roster.size;

      // Party arenas close through the lobby so it cannot stay stuck in "fighting".
      this.autoDispose = false;
      this.loadTimeout = this.clock.setTimeout(() => this.returnToLobby('cancelled'), LOAD_TIMEOUT_MS);
      // Keep the public PLAY button from joining a party's fight.
      await this.setPrivate(true);
    }

    this.onMessage('retry', (client, runId) => {
      if (this.lobbyId) return;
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
      if (!this.canPlay || !player || !player.active || player.hp <= 0 || !aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.y)) return;
      const x = clamp(aim.x, -1, 1);
      const y = clamp(aim.y, -1, 1);
      const length = Math.hypot(x, y);
      const now = Date.now();
      if (length === 0 || now - player.lastShot < SHOT_COOLDOWN_MS) return;
      player.lastShot = now;
      const id = String(this.nextArrowId++);
      this.arrows.set(id, { id, ...weaponGrip(player), dx: x / length, dy: y / length });
    });
    this.onMessage('input', (client, input) => {
      const player = this.players.get(client.sessionId);
      if (!this.canPlay || !player || !player.active || player.hp <= 0 || !input || typeof input !== 'object') return;
      const x = Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0;
      const y = Number.isFinite(input.y) ? clamp(input.y, -1, 1) : 0;
      const length = Math.hypot(x, y);
      player.moveX = length > 1 ? x / length : x;
      player.moveY = length > 1 ? y / length : y;
      // The weapon can point away from the direction of travel.
      if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
        const aimX = clamp(input.aimX, -1, 1);
        const aimY = clamp(input.aimY, -1, 1);
        const aimLength = Math.hypot(aimX, aimY);
        if (aimLength > 0) {
          player.aimX = aimX / aimLength;
          player.aimY = aimY / aimLength;
        }
      }
      // Look from the body center so the hand switching sides cannot flip the body back.
      const direction = player.moveX || (player.moveY ? 0 : input.lookX ?? input.aimX);
      if (Number.isFinite(direction) && direction !== 0) {
        player.facing = direction < 0 ? 'left' : 'right';
      }
      player.lastInput = Date.now();
    });

    this.setSimulationInterval((delta) => {
      const tickMs = Math.min(delta, 100);
      const seconds = tickMs / 1000;
      if (this.countdownMs > 0) {
        this.countdownMs = Math.max(0, this.countdownMs - tickMs);
        if (this.countdownMs === 0) this.loadTimeout.clear();
      } else if (this.canPlay && [...this.players.values()].some(player => player.active)) {
        this.elapsedMs += tickMs;
        if (this.elapsedMs >= this.nextSlamAt) this.startSlam();
        for (const player of this.players.values()) {
          // Stop if a browser loses focus or stops sending input.
          if (Date.now() - player.lastInput > 500) player.moveX = player.moveY = 0;
          const x = clamp(player.x + player.moveX * SPEED * seconds, FLOOR.left, FLOOR.right);
          const y = clamp(player.y + player.moveY * SPEED * seconds, FLOOR.top, FLOOR.bottom);
          player.moving = x !== player.x || y !== player.y;
          player.x = x;
          player.y = y;
        }
        if (this.slamStartedAt !== null && !this.slamImpacted && this.elapsedMs - this.slamStartedAt >= SLAM_IMPACT_MS) {
          this.impactSlam();
        }
        for (const [id, arrow] of this.arrows) {
          const nextX = arrow.x + arrow.dx * SHOT_SPEED * seconds;
          const nextY = arrow.y + arrow.dy * SHOT_SPEED * seconds;
          if (hitsBoss(arrow.x, arrow.y, nextX, nextY)) {
            this.bossHp = Math.max(0, this.bossHp - SHOT_DAMAGE);
            this.arrows.delete(id);
          } else if (outsideArena(nextX, nextY)) {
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
            if (player.active && player.hp > 0 && this.elapsedMs >= player.hitUntil && hitsPlayer(pulse.x, pulse.y, nextX, nextY, player.x, player.y - 2)) {
              player.hp = Math.max(0, player.hp - PULSE_DAMAGE);
              if (player.hp === 0) player.moveX = player.moveY = 0;
              hit = true;
              break;
            }
          }
          if (hit || outsideArena(nextX, nextY)) {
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
      this.broadcast('players', Array.from(this.players, ([id, p]) => ({ id, username: p.username, hero: p.hero,
        x: p.x, y: p.y, facing: p.facing, moving: p.moving, hp: p.hp, active: p.active,
        grip: weaponGrip(p), aimX: p.aimX, aimY: p.aimY })));
      this.broadcast('combat', { arrows: Array.from(this.arrows.values()), bossHp: this.bossHp,
        pulses: Array.from(this.pulses.values()),
        countdown: this.countdownMs === null ? null : Math.ceil(this.countdownMs / 1000),
        boss: BOSS,
        slam: currentSlam !== null && currentSlam < SLAM_DURATION_MS ? {
          x: this.slamX, y: SLAM_Y, width: SLAM_WIDTH, top: FLOOR.top, bottom: FLOOR.bottom,
          elapsed: currentSlam, impactMs: SLAM_IMPACT_MS,
        } : null,
        outcome: this.outcome, runId: this.runId });
    }, 50);
  }

  onAuth(client, { ticket } = {}) {
    if (!this.lobbyId) return { hero: 'archer' };

    let pass;
    try {
      pass = readArenaTicket(ticket);
    } catch {
      throw new Error('Invalid ticket');
    }

    const member = this.roster.get(pass.userId);
    if (pass.arenaId !== this.roomId || !member) {
      throw new Error('Not in this party');
    }
    for (const player of this.players.values()) {
      if (player.userId === pass.userId && player.active) throw new Error('Already in this fight');
    }
    return member;
  }

  onJoin(client) {
    let player;
    if (this.lobbyId) {
      // A new connection gets a new session ID, but keeps the same player.
      for (const [sessionId, previous] of this.players) {
        if (previous.userId !== client.auth.id) continue;
        if (previous.active) throw new Error('Already in this fight');
        previous.returnTimeout.clear();
        this.players.delete(sessionId);
        player = previous;
        break;
      }
    }
    player ??= this.newPlayer(this.players.size);
    player.userId = client.auth.id;
    player.username = client.auth.username;
    player.hero = client.auth.hero;
    player.active = this.outcome === 'playing';
    this.players.set(client.sessionId, player);

    // The scene connects after loading its assets. Start once the whole party is here.
    if (this.countdownMs === null && this.clients.length === this.roster.size) {
      this.countdownMs = COUNTDOWN_MS;
    }
  }

  onLeave(client) {
    const player = this.players.get(client.sessionId);
    if (!player) return;
    if (!this.lobbyId) {
      this.players.delete(client.sessionId);
      return;
    }

    player.active = false;
    player.moving = false;
    player.moveX = player.moveY = 0;
    if (this.countdownMs > 0) this.countdownMs = null;
    player.returnTimeout = this.clock.setTimeout(() => this.removePlayer(player.userId), RETURN_TIMEOUT_MS);
  }

  removePlayer(userId) {
    if (!this.roster.delete(userId)) return;
    for (const [sessionId, player] of this.players) {
      if (player.userId !== userId) continue;
      player.returnTimeout?.clear();
      this.players.delete(sessionId);
      this.clients.getById(sessionId)?.leave();
    }
    // A missing player prevents the countdown. Once combat starts, the others can continue.
    if (this.countdownMs !== 0 || this.players.size === 0) this.returnToLobby('cancelled');
  }
}





