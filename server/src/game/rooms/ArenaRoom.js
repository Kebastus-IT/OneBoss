import { matchMaker, Room } from '@colyseus/core';
import { readArenaTicket } from '../roomTicket.js';
import { startAttack, advanceAttack, SLAM_TIMING, BITE_TIMING } from '../rules/bossTimeline.js';
import { BossMotion } from '../rules/bossMotion.js';
import { bossBalance, HERO_STATS, hitsBoss, swordHitsBoss,
  ARENA, FLOOR, weaponGrip, outsideArena, ARROW_VOLLEY, SHIELD, damagePlayer, GROVE, healInGrove, SLAM_FIRST_MS,
  biteZone, BITE_DAMAGE, BITE_COOLDOWN_MS, inBiteZone,
  slamLanes, touchesSlam, slamExit, slamPellets, SLAM_DAMAGE,
  PULSE_SPEED, PULSE_DAMAGE, hitsPlayer, SWING_CUT_MS, SWING_CONTACT_MS, SWING_DURATION_MS } from '../rules/combat.js';

const Q_COOLDOWNS = {
  archer: ARROW_VOLLEY.cooldownMs,
  warrior: SHIELD.cooldownMs,
  druid: GROVE.cooldownMs,
};

const COUNTDOWN_MS = 3000;
const KNOCKBACK_MS = 150;
// Keep party clients in the arena for the collapse and a short network margin.
const VICTORY_DISPLAY_MS = 1650;
const LOAD_TIMEOUT_MS = 60_000;
const RETURN_TIMEOUT_MS = 30_000;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class ArenaRoom extends Room {
  maxClients = 4;
  players = new Map();
  projectiles = new Map();
  nextProjectileId = 0;
  sounds = [];
  nextSoundId = 0;
  balance = bossBalance([{ hero: 'archer' }]);
  bossHp = this.balance.maxHp;
  boss = new BossMotion();
  pulses = new Map();
  groves = new Set();
  nextPulseId = 0;
  // null waits for the party, a positive value counts down, zero allows combat.
  countdownMs = 0;
  elapsedMs = 0;
  nextSlamAt = SLAM_FIRST_MS;
  nextBiteAt = 0;
  attack = null;
  slamCount = 0;
  outcome = 'playing';
  runId = 0;

  get canPlay() {
    return this.outcome === 'playing' && this.countdownMs === 0;
  }

  resetRun(requesterId) {
    this.runId++;
    this.sounds.length = 0;
    this.outcome = 'playing';
    this.balance = bossBalance([this.players.get(requesterId)]);
    this.bossHp = this.balance.maxHp;
    this.projectiles.clear();
    this.pulses.clear();
    this.groves.clear();
    this.elapsedMs = 0;
    this.boss = new BossMotion();
    this.nextSlamAt = SLAM_FIRST_MS;
    this.nextBiteAt = 0;
    this.slamCount = 0;
    this.attack = null;
    let index = 0;
    for (const [id, player] of this.players) {
      Object.assign(player, this.newPlayer(index++, player.hero));
      player.active = id === requesterId;
    }
  }

  newPlayer(index, hero) {
    const { maxHp, speed } = HERO_STATS[hero];
    return {
      hero, maxHp, hp: maxHp, speed, active: true,
      x: ARENA.width / 2 + (index - 2) * 32, y: 184,
      moveX: 0, moveY: 0, aimX: 0, aimY: -1, moving: false, facing: 'right',
      hitUntil: 0, lastDamage: 0, lastInput: Date.now(), nextAttackAt: 0,
      nextAbilityAt: 0, shieldUntil: 0, healUntil: 0, lastHeal: 0, nextGroveHealAt: 0,
      volley: null, swing: null, knockback: null,
    };
  }

  // One-shot events are sent with the next snapshot, even for hits that end the fight.
  cue(key, x) {
    this.sounds.push({ id: this.nextSoundId++, key, x });
  }

  hitPlayer(player, damage) {
    if (!damagePlayer(player, damage, this.elapsedMs)) return false;
    this.cue(player.hp === 0 ? 'player_fall' : 'player_hurt', player.x);
    return true;
  }

  basicAttack(player, dx, dy) {
    const stats = HERO_STATS[player.hero];
    if (this.elapsedMs < player.nextAttackAt) return;
    player.nextAttackAt = this.elapsedMs + stats.cooldownMs;
    if (stats.attack === 'sword') {
      player.swing = { angle: Math.atan2(dy, dx), startedAt: this.elapsedMs, cut: false, contacted: false };
      return;
    }

    this.launchProjectile(player, dx, dy, stats.damage);
    if (stats.attack === 'arrow') this.cue('bow_loose', player.x);
  }

  launchProjectile(player, dx, dy, damage) {
    const stats = HERO_STATS[player.hero];
    const id = String(this.nextProjectileId++);
    this.projectiles.set(id, {
      id, kind: stats.attack, ...weaponGrip(player), dx, dy, speed: stats.projectileSpeed, damage,
    });
  }

  castGrove(player, target) {
    if (player.hero !== 'druid' || this.elapsedMs < player.nextAbilityAt) return;
    if (!Number.isFinite(target?.x) || !Number.isFinite(target?.y) || outsideArena(target.x, target.y)) return;

    player.nextAbilityAt = this.elapsedMs + Q_COOLDOWNS[player.hero];
    this.groves.add({
      x: clamp(target.x, FLOOR.left, FLOOR.right),
      y: clamp(target.y, FLOOR.top, FLOOR.bottom),
      nextHealAt: this.elapsedMs + GROVE.intervalMs,
      expiresAt: this.elapsedMs + GROVE.durationMs,
    });
  }

  updateGroves() {
    for (const grove of this.groves) {
      if (this.elapsedMs < grove.nextHealAt) continue;
      let healed = false;
      for (const player of this.players.values()) {
        if (healInGrove(player, grove, this.elapsedMs)) healed = true;
      }
      if (healed) this.cue('bloom_heal', grove.x);
      grove.nextHealAt += GROVE.intervalMs;
      if (grove.nextHealAt > grove.expiresAt) this.groves.delete(grove);
    }
  }

  activateShield(player) {
    if (player.hero !== 'warrior' || this.elapsedMs < player.nextAbilityAt) return;
    player.shieldUntil = this.elapsedMs + SHIELD.durationMs;
    player.nextAbilityAt = this.elapsedMs + Q_COOLDOWNS[player.hero];
  }

  startVolley(player, aim) {
    if (player.hero !== 'archer' || this.elapsedMs < player.nextAbilityAt) return;
    if (!Number.isFinite(aim?.x) || !Number.isFinite(aim?.y) || (!aim.x && !aim.y)) return;

    player.nextAbilityAt = this.elapsedMs + Q_COOLDOWNS[player.hero];
    player.volley = { remaining: ARROW_VOLLEY.batches, nextAt: this.elapsedMs };
    const direction = Math.atan2(aim.y, aim.x);
    player.aimX = Math.cos(direction);
    player.aimY = Math.sin(direction);
    this.fireBatch(player);
  }

  fireBatch(player) {
    const direction = Math.atan2(player.aimY, player.aimX);
    for (const offset of ARROW_VOLLEY.offsets) {
      const angle = direction + offset;
      this.launchProjectile(player, Math.cos(angle), Math.sin(angle), ARROW_VOLLEY.damage);
    }
    // Five arrows leave together, so each batch makes one release sound.
    this.cue('bow_loose', player.x);
    player.volley.remaining--;
    player.volley.nextAt += ARROW_VOLLEY.intervalMs;
    if (!player.volley.remaining) player.volley = null;
  }

  updateVolley(player) {
    if (!player.volley) return;
    if (!player.active || player.hp <= 0) {
      player.volley = null;
      return;
    }
    // Each batch uses the current grip and aim, so the Archer can steer between shots.
    if (this.elapsedMs >= player.volley.nextAt) this.fireBatch(player);
  }

  updateSwing(player) {
    const swing = player.swing;
    if (!swing) return;
    const elapsed = this.elapsedMs - swing.startedAt;
    if (!player.active || player.hp <= 0 || elapsed >= SWING_DURATION_MS) {
      player.swing = null;
      return;
    }
    if (!swing.cut && elapsed >= SWING_CUT_MS) {
      swing.cut = true;
      this.cue('sword_cut', player.x);
    }
    if (swing.contacted || elapsed < SWING_CONTACT_MS) return;

    // Use the warrior's position at contact, with the direction locked at wind-up.
    swing.contacted = true;
    const { damage, reach, halfAngle } = HERO_STATS.warrior;
    if (swordHitsBoss(weaponGrip(player), swing.angle, reach, halfAngle, this.boss.bounds)) {
      this.bossHp = Math.max(0, this.bossHp - damage);
      this.cue('sword_hit', player.x);
    }
  }

  startBossAttack() {
    if (this.attack) return;
    if (this.elapsedMs >= this.nextSlamAt) return this.startSlam();
    if (this.elapsedMs < this.nextBiteAt) return;

    const zone = biteZone(this.boss.x);
    for (const player of this.players.values()) {
      if (!player.active || player.hp <= 0 || !inBiteZone(player, zone)) continue;
      this.attack = startAttack('bite', zone, BITE_TIMING, this.elapsedMs);
      this.nextBiteAt = this.elapsedMs + BITE_COOLDOWN_MS;
      return;
    }
  }

  impactBite(zone) {
    // Anyone still in reach at contact can be hit, including late arrivals.
    for (const player of this.players.values()) {
      if (inBiteZone(player, zone)) this.hitPlayer(player, BITE_DAMAGE);
    }
  }

  startSlam() {
    const targets = [...this.players.values()].filter(player => player.active && player.hp > 0);
    if (!targets.length) return;
    // Lock both positions now, even if a target moves or disconnects during the warning.
    const lanes = slamLanes(targets, this.slamCount, this.balance.doubleSlamEvery, this.boss.x);
    this.slamCount++;
    // A bite can delay a slam. Start its full warning when the boss is free.
    this.attack = startAttack('slam', lanes, SLAM_TIMING, this.elapsedMs);
    this.nextSlamAt = this.elapsedMs + this.balance.slamIntervalMs;
  }

  impactSlam(lanes) {
    for (const player of this.players.values()) {
      if (!player.active || player.hp <= 0) continue;
      const lane = lanes.find(lane => touchesSlam(player, lane));
      if (!lane) continue;

      const exit = slamExit(player, lane, lanes);
      this.hitPlayer(player, SLAM_DAMAGE);
      player.moving = false;
      if (player.hp === 0) {
        // A lethal hit can end the fight before the next movement tick.
        Object.assign(player, exit);
      } else {
        player.knockback = { x: player.x, y: player.y, exit, startedAt: this.elapsedMs };
      }
    }

    this.cue('pellet_fire', lanes.length === 1 ? lanes[0].x : ARENA.width / 2);
    for (const lane of lanes) {
      for (const { delayMs, ...pellet } of slamPellets(lane)) {
        const id = String(this.nextPulseId++);
        this.pulses.set(id, { id, ...pellet, launchAt: this.elapsedMs + delayMs });
      }
    }
  }

  movePlayer(player, seconds) {
    const push = player.knockback;
    if (push) {
      // Ignore movement input until the player has cleared the fist.
      const t = Math.min(1, (this.elapsedMs - push.startedAt) / KNOCKBACK_MS);
      player.x = push.x + (push.exit.x - push.x) * t;
      player.y = push.y + (push.exit.y - push.y) * t;
      if (t === 1) player.knockback = null;
      return;
    }

    // Stop if a browser loses focus or stops sending input.
    if (Date.now() - player.lastInput > 500) player.moveX = player.moveY = 0;
    const x = clamp(player.x + player.moveX * player.speed * seconds, FLOOR.left, FLOOR.right);
    const y = clamp(player.y + player.moveY * player.speed * seconds, FLOOR.top, FLOOR.bottom);
    player.moving = x !== player.x || y !== player.y;
    player.x = x;
    player.y = y;
  }

  finishRun(outcome) {
    this.outcome = outcome;
    this.projectiles.clear();
    this.pulses.clear();
    this.groves.clear();
    this.attack = null;
    for (const player of this.players.values()) {
      player.moveX = player.moveY = 0;
      player.moving = false;
      player.swing = null;
      player.volley = null;
      player.shieldUntil = 0;
      player.healUntil = 0;
      player.hitUntil = 0;
      if (player.knockback) Object.assign(player, player.knockback.exit);
      player.knockback = null;
    }

    if (!this.lobbyId) return;
    if (outcome === 'victory') {
      this.clock.setTimeout(() => this.returnToLobby(outcome), VICTORY_DISPLAY_MS);
    } else {
      this.returnToLobby(outcome);
    }
  }

  returnToLobby(outcome) {
    const lobby = matchMaker.getLocalRoomById(this.lobbyId);
    if (!lobby) return this.disconnect();
    return lobby.finishFight(this.roomId, outcome).catch(error => {
      console.error('Could not return the party to its lobby:', error);
    });
  }

  async onCreate({ lobbyId, heroes } = {}) {
    if (!lobbyId && process.env.NODE_ENV === 'production') {
      throw new Error('Start a fight from a lobby');
    }
    if (lobbyId) {
      this.lobbyId = lobbyId;
      this.countdownMs = null;
      this.roster = new Map(heroes.map(player => [player.id, player]));
      this.maxClients = this.roster.size;
      // Lock difficulty to the starting roster, including duplicate heroes.
      this.balance = bossBalance(heroes);
      this.bossHp = this.balance.maxHp;

      // Party arenas close through the lobby so it cannot stay stuck in "fighting".
      this.autoDispose = false;
      this.loadTimeout = this.clock.setTimeout(() => this.returnToLobby('cancelled'), LOAD_TIMEOUT_MS);
      // Party fights accept only the lobby's arena tickets.
      await this.setPrivate(true);
    }

    this.onMessage('retry', (client, runId) => {
      if (this.lobbyId) return;
      const player = this.players.get(client.sessionId);
      if (!player || runId !== this.runId) return;
      if (this.outcome !== 'playing') this.resetRun(client.sessionId);
      else if (!player.active) {
        player.active = true;
        this.scaleTestArena();
      }
    });
    this.onMessage('ping', (client, sentAt) => {
      if (typeof sentAt === 'number' && Number.isFinite(sentAt)) client.send('pong', sentAt);
    });
    this.onMessage('grove', (client, target) => {
      const player = this.players.get(client.sessionId);
      if (!this.canPlay || !player?.active || player.hp <= 0) return;
      this.castGrove(player, target);
    });
    this.onMessage('shield', client => {
      const player = this.players.get(client.sessionId);
      if (!this.canPlay || !player?.active || player.hp <= 0) return;
      this.activateShield(player);
    });
    this.onMessage('arrowVolley', (client, aim) => {
      const player = this.players.get(client.sessionId);
      if (!this.canPlay || !player?.active || player.hp <= 0) return;
      this.startVolley(player, aim);
    });
    this.onMessage('fire', (client, aim) => {
      const player = this.players.get(client.sessionId);
      if (!this.canPlay || !player || !player.active || player.hp <= 0 || !aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.y)) return;
      const x = clamp(aim.x, -1, 1);
      const y = clamp(aim.y, -1, 1);
      const length = Math.hypot(x, y);
      if (length === 0) return;
      this.basicAttack(player, x / length, y / length);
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
        const previousBossX = this.boss.x;
        // Keep the mouth over its warning until the bite has fully recovered.
        if (this.attack?.kind !== 'bite') this.boss.advance(tickMs);
        this.startBossAttack();
        for (const player of this.players.values()) {
          this.movePlayer(player, seconds);
          this.updateSwing(player);
          this.updateVolley(player);
        }
        this.attack = advanceAttack(this.attack, this.elapsedMs, attack => {
          if (attack.kind === 'slam') this.impactSlam(attack.target);
          if (attack.kind === 'bite') this.impactBite(attack.target);
        });
        const bounds = this.boss.bounds;
        const slideX = this.boss.x - previousBossX;
        for (const [id, shot] of this.projectiles) {
          const nextX = shot.x + shot.dx * shot.speed * seconds;
          const nextY = shot.y + shot.dy * shot.speed * seconds;
          // Sweep in the moving head's frame so it can slide into a passing shot.
          if (hitsBoss(shot.x + slideX, shot.y, nextX, nextY, bounds)) {
            this.bossHp = Math.max(0, this.bossHp - shot.damage);
            if (shot.kind === 'arrow' && !this.sounds.some(sound => sound.key === 'arrow_hit')) {
              this.cue('arrow_hit', nextX);
            }
            this.projectiles.delete(id);
          } else if (outsideArena(nextX, nextY)) {
            this.projectiles.delete(id);
          } else {
            shot.x = nextX;
            shot.y = nextY;
          }
        }
        for (const [id, pulse] of this.pulses) {
          if (pulse.launchAt > this.elapsedMs) continue;
          const travel = PULSE_SPEED * Math.min(tickMs, this.elapsedMs - pulse.launchAt) / 1000;
          const nextX = pulse.x + pulse.dx * travel;
          const nextY = pulse.y + pulse.dy * travel;
          let hit = false;
          for (const player of this.players.values()) {
            if (!hitsPlayer(pulse.x, pulse.y, nextX, nextY, player.x, player.y - 2)) continue;
            // A pellet passes through an invulnerable hero and can still hit a teammate.
            hit = this.hitPlayer(player, PULSE_DAMAGE);
            if (hit) break;
          }
          if (hit || outsideArena(nextX, nextY)) {
            this.pulses.delete(id);
          } else {
            pulse.x = nextX;
            pulse.y = nextY;
          }
        }
        this.updateGroves();
        // If both sides reach zero in the same tick, the party wins.
        if (this.bossHp === 0) this.finishRun('victory');
        else if ([...this.players.values()].filter(player => player.active).every(player => player.hp === 0)) this.finishRun('defeat');
      }
      this.broadcast('players', Array.from(this.players, ([id, p]) => ({ id, username: p.username, hero: p.hero,
        x: p.x, y: p.y, facing: p.facing, moving: p.moving, hp: p.hp, maxHp: p.maxHp, active: p.active,
        grip: weaponGrip(p), aimX: p.aimX, aimY: p.aimY,
        abilityCooldownMs: Math.max(0, p.nextAbilityAt - this.elapsedMs),
        abilityCooldownTotalMs: Q_COOLDOWNS[p.hero],
        shieldMs: Math.max(0, p.shieldUntil - this.elapsedMs),
        heal: p.healUntil > this.elapsedMs
          ? { amount: p.lastHeal, remainingMs: p.healUntil - this.elapsedMs }
          : null,
        hit: p.hitUntil > this.elapsedMs
          ? { damage: p.lastDamage, remainingMs: p.hitUntil - this.elapsedMs }
          : null,
        swing: p.swing && { angle: p.swing.angle, reach: HERO_STATS.warrior.reach, elapsed: this.elapsedMs - p.swing.startedAt },
      })));
      this.broadcast('combat', { projectiles: Array.from(this.projectiles.values()),
        bossHp: this.bossHp, bossMaxHp: this.balance.maxHp,
        sounds: this.sounds.splice(0),
        pulseSpeed: PULSE_SPEED,
        pulses: [...this.pulses.values()].filter(pulse => pulse.launchAt <= this.elapsedMs),
        groves: Array.from(this.groves, grove => ({
          x: grove.x, y: grove.y, radius: GROVE.radius,
          remainingMs: grove.expiresAt - this.elapsedMs,
        })),
        countdown: this.countdownMs === null ? null : Math.ceil(this.countdownMs / 1000),
        boss: this.boss.bounds,
        attack: this.attack && {
          kind: this.attack.kind, phase: this.attack.phase, progress: this.attack.progress,
          elapsedMs: this.elapsedMs - this.attack.startedAt,
          leadMs: this.attack.timing.leadMs,
          target: this.attack.target,
        },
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

  // Public test matches allow late joins. Only increase difficulty when the
  // group grows, preserving damage and avoiding a second increase on rejoining.
  scaleTestArena() {
    const active = [...this.players.values()].filter(player => player.active);
    const balance = bossBalance(active);
    if (balance.maxHp <= this.balance.maxHp) return;
    this.bossHp += balance.maxHp - this.balance.maxHp;
    this.balance = balance;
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
    player ??= this.newPlayer(this.players.size, client.auth.hero);
    player.userId = client.auth.id;
    player.username = client.auth.username;
    player.active = this.outcome === 'playing';
    this.players.set(client.sessionId, player);
    if (!this.lobbyId && player.active) this.scaleTestArena();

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
    if (player.knockback) Object.assign(player, player.knockback.exit);
    player.knockback = null;
    player.volley = null;
    player.swing = null;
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





