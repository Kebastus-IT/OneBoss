import type Phaser from 'phaser'
import type { CombatState, Player } from '../network/MatchClient'
import expressions from '../assets/boss/boss-expressions-timing.json'
import effects from '../assets/boss/effects/wall-slam-effects.json'

const clips = import.meta.glob<string>('../assets/audio/*.wav', {
  eager: true, query: '?url', import: 'default',
})
const steps = { archer: 'step_archer', warrior: 'step_swordsman', druid: 'step_druid' }
const biteContact = expressions.clips.find(clip => clip.id === 'boss-bite')!.marker!.atMs
const [root, middle, front, cap] = effects.timingPerHand
const warnings = ['tell_screen_left', 'tell_screen_right', 'tell_both', 'floor_trace', 'fist_fall', 'bite_open']
type Attack = NonNullable<CombatState['attack']>

export class ArenaAudio {
  private lastEvent = -1
  private lastAttackMs?: number
  private lastRun?: number
  private ahead = new Set<string>()
  private lastPass = -Infinity
  private walker?: Player
  private distance = 0

  constructor(private readonly sound: Phaser.Scene['sound']) {}

  static preload(scene: Phaser.Scene) {
    for (const [file, url] of Object.entries(clips)) {
      const key = file.split('/').pop()!.replace('.wav', '')
      scene.load.audio(key, url)
    }
  }

  private play(key: string, pan = 0, volume = 1) {
    if (this.sound.locked || this.sound.mute || this.sound.volume === 0) return
    this.sound.play(key, { pan, volume })
  }

  private playAttack(attack: Attack) {
    const elapsed = attack.elapsedMs - attack.leadMs
    // A late join starts at the current pose. Never replay an entire missed windup.
    const previous = this.lastAttackMs ?? (elapsed > 100 ? elapsed : -Infinity)
    this.lastAttackMs = elapsed
    const crossed = (ms: number) => previous < ms && elapsed >= ms

    if (attack.kind === 'bite') {
      if (crossed(0)) this.play('bite_open')
      if (crossed(biteContact)) this.play('bite_snap')
      return
    }

    const both = attack.target.length === 2
    const left = attack.target[0].hand === 'right'
    const pan = both ? 0 : left ? -0.55 : 0.55
    if (crossed(0)) this.play(both ? 'tell_both' : left ? 'tell_screen_left' : 'tell_screen_right', pan)
    // The floor recording already contains the four ticks. Both fists share the sequence.
    if (crossed(root.warningBeginsMs)) this.play('floor_trace', pan)
    if (crossed(560)) this.play('fist_fall', pan)
    if (crossed(root.landAtMs)) this.play('land_root', pan)
    if (crossed(middle.landAtMs)) this.play('land_middle', pan)
    if (crossed(front.landAtMs)) this.play('land_front', pan)
    if (crossed(cap.landAtMs)) {
      this.play('land_cap', pan)
      this.play('chips_scatter', pan, 0.6)
    }
    if (crossed(1860)) this.play('fist_lift', pan)
  }

  private footsteps(player: Player) {
    const previous = this.walker
    this.walker = player
    if (!previous || previous.id !== player.id || !player.moving || player.hp <= 0) {
      this.distance = 0
      return
    }
    this.distance += Math.hypot(player.x - previous.x, player.y - previous.y)
    if (this.distance < 18) return
    this.distance %= 18
    this.play(steps[player.hero], 0, 0.45)
  }

  private nearMisses(state: CombatState, player: Player, now: number) {
    const next = new Set<string>()
    for (const pulse of state.pulses) {
      const dx = player.x - pulse.x
      const dy = player.y - 2 - pulse.y
      const ahead = dx * pulse.dx + dy * pulse.dy
      const miss = Math.abs(dx * pulse.dy - dy * pulse.dx)
      if (ahead > 0) next.add(pulse.id)
      else if (this.ahead.has(pulse.id) && miss > 9 && miss <= 32 && now - this.lastPass >= 150) {
        this.play('pellet_pass', -dx / 40, 0.45)
        this.lastPass = now
      }
    }
    this.ahead = next
  }

  sync(state: CombatState, player: Player, now: number) {
    if (this.lastRun !== state.runId) {
      this.stop()
      this.lastRun = state.runId
    }
    if (state.attack) this.playAttack(state.attack)
    else if (this.lastAttackMs !== undefined) {
      for (const key of warnings) this.sound.removeByKey(key)
      this.lastAttackMs = undefined
    }
    for (const event of state.sounds) {
      if (event.id <= this.lastEvent) continue
      this.lastEvent = event.id
      // The result screen owns the final fall so it survives the arena closing.
      if (state.outcome === 'defeat' && event.key === 'player_fall') continue
      const pan = Math.max(-0.75, Math.min(0.75, (event.x - player.x) / 240))
      this.play(event.key, pan)
    }
    if (state.outcome !== 'playing' || state.countdown !== 0) return
    this.footsteps(player)
    this.nearMisses(state, player, now)
  }

  stop() {
    this.sound.stopAll()
    this.lastAttackMs = undefined
    this.walker = undefined
    this.ahead.clear()
    this.lastPass = -Infinity
  }
}
