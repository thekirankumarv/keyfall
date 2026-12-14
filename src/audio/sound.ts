import type { ShotSound } from '../game/arsenal'
import type { Volumes } from '../store/stores'
import { Music } from './music'
import { Synth } from './synth'

export type Cue =
  | 'kill'
  | 'heavyKill'
  | 'miss'
  | 'key'
  | 'breach'
  | 'lock'
  | 'wave'
  | 'fail'
  | 'hover'
  | 'select'
  | 'deploy'
  | 'toggleOn'
  | 'toggleOff'
  | 'pause'
  | 'unlock'
  | 'rocket'

type Bus = 'effects' | 'ui' | 'keys' | 'music'

interface Graph {
  synth: Synth
  master: GainNode
  buses: Record<Bus, GainNode>
  music: Music
}

type CueRecipe = (s: Synth, bus: Record<Bus, GainNode>) => void

const SHOTS: Record<ShotSound, CueRecipe> = {
  carbine(s, b) {
    s.noise(b.effects, { frequency: 2600, q: 0.8, duration: 0.09, volume: 0.35 })
    s.noise(b.effects, { frequency: 6000, filter: 'highpass', duration: 0.03, volume: 0.12 })
    s.tone(b.effects, { from: 160, to: 50, duration: 0.09, volume: 0.3 })
  },
  smg(s, b) {
    s.noise(b.effects, { frequency: 3400, q: 1.2, duration: 0.05, volume: 0.28 })
    s.tone(b.effects, { from: 220, to: 90, duration: 0.05, volume: 0.2, type: 'square' })
  },
  shotgun(s, b) {
    s.noise(b.effects, { frequency: 900, filter: 'lowpass', duration: 0.35, volume: 0.6 })
    s.noise(b.effects, { frequency: 3000, q: 0.6, duration: 0.12, volume: 0.3 })
    s.tone(b.effects, { from: 110, to: 35, duration: 0.25, volume: 0.45 })
    s.noise(b.effects, { frequency: 1800, q: 3, duration: 0.06, volume: 0.12, delay: 0.32 })
  },
  rail(s, b) {
    s.fm(b.effects, { frequency: 1800, to: 240, duration: 0.22, volume: 0.16, ratio: 1.5, index: 3 })
    s.noise(b.effects, { frequency: 5000, to: 600, duration: 0.2, volume: 0.18, q: 4 })
    s.tone(b.effects, { from: 90, to: 40, duration: 0.18, volume: 0.35 })
  },
}

const CUES: Record<Cue, CueRecipe> = {
  kill(s, b) {
    s.noise(b.effects, { frequency: 420, filter: 'lowpass', duration: 0.8, volume: 0.6 })
    s.noise(b.effects, { frequency: 1400, to: 300, duration: 0.4, volume: 0.14 })
    s.tone(b.effects, { from: 90, to: 30, duration: 0.5, volume: 0.45 })
  },
  heavyKill(s, b) {
    s.noise(b.effects, { frequency: 360, filter: 'lowpass', duration: 1.2, volume: 0.8 })
    s.noise(b.effects, { frequency: 1800, to: 250, duration: 0.6, volume: 0.18 })
    s.tone(b.effects, { from: 80, to: 26, duration: 0.8, volume: 0.6 })
  },
  miss(s, b) {
    s.tone(b.effects, { from: 180, to: 70, duration: 0.16, volume: 0.16, type: 'square' })
    s.noise(b.effects, { frequency: 900, duration: 0.08, volume: 0.15 })
  },
  key(s, b) {
    s.noise(b.keys, { frequency: 5200, filter: 'highpass', duration: 0.025, volume: 0.1 })
    s.tone(b.keys, { from: 1800, to: 1200, duration: 0.015, volume: 0.03 })
  },
  breach(s, b) {
    s.noise(b.effects, { frequency: 200, filter: 'lowpass', duration: 0.45, volume: 0.7 })
    s.tone(b.effects, { from: 70, to: 40, duration: 0.3, volume: 0.4, type: 'sawtooth' })
    s.fm(b.ui, { frequency: 880, duration: 0.15, volume: 0.08, delay: 0.05 })
    s.fm(b.ui, { frequency: 880, duration: 0.15, volume: 0.08, delay: 0.25 })
  },
  lock(s, b) {
    s.fm(b.ui, { frequency: 900, to: 1300, duration: 0.06, volume: 0.06 })
  },
  wave(s, b) {
    ;[660, 880, 1320].forEach((frequency, i) =>
      s.fm(b.ui, { frequency, duration: 0.14, volume: 0.07, delay: i * 0.08 }),
    )
    s.noise(b.ui, { frequency: 600, to: 4800, duration: 0.3, volume: 0.1, q: 6, attack: 0.09 })
  },
  fail(s, b) {
    s.tone(b.effects, { from: 440, to: 110, duration: 0.9, volume: 0.22, type: 'sawtooth' })
    s.tone(b.effects, { from: 220, to: 50, duration: 1.2, volume: 0.22, type: 'sawtooth', delay: 0.28 })
  },
  hover(s, b) {
    s.fm(b.ui, { frequency: 2600, duration: 0.035, volume: 0.03, ratio: 3.5, index: 0.6 })
  },
  select(s, b) {
    s.noise(b.ui, { frequency: 700, to: 5200, duration: 0.16, volume: 0.16, q: 6, attack: 0.05 })
    s.tone(b.ui, { from: 130, to: 48, duration: 0.16, volume: 0.2 })
    s.fm(b.ui, { frequency: 1180, duration: 0.06, volume: 0.07, delay: 0.02 })
    s.fm(b.ui, { frequency: 1580, duration: 0.06, volume: 0.07, delay: 0.055 })
    s.fm(b.ui, { frequency: 2360, to: 3100, duration: 0.12, volume: 0.08, index: 1.6, delay: 0.09 })
  },
  deploy(s, b) {
    s.noise(b.ui, { frequency: 300, to: 4000, duration: 0.9, volume: 0.22, q: 4, attack: 0.3 })
    s.tone(b.effects, { from: 110, to: 50, duration: 0.55, volume: 0.35, type: 'sawtooth' })
    s.fm(b.ui, { frequency: 330, to: 1320, duration: 0.4, volume: 0.07 })
  },
  toggleOn(s, b) {
    s.noise(b.ui, { frequency: 900, to: 4200, duration: 0.1, volume: 0.09, q: 6, attack: 0.03 })
    s.fm(b.ui, { frequency: 1400, duration: 0.05, volume: 0.06, delay: 0.01 })
    s.fm(b.ui, { frequency: 2100, duration: 0.08, volume: 0.06, delay: 0.05 })
  },
  toggleOff(s, b) {
    s.noise(b.ui, { frequency: 4200, to: 700, duration: 0.12, volume: 0.09, q: 6, attack: 0.03 })
    s.fm(b.ui, { frequency: 1800, duration: 0.05, volume: 0.06, delay: 0.01 })
    s.fm(b.ui, { frequency: 1000, duration: 0.09, volume: 0.06, delay: 0.05 })
  },
  rocket(s, b) {
    s.noise(b.effects, { frequency: 300, to: 2400, duration: 0.9, volume: 0.35, q: 2, attack: 0.5 })
    s.tone(b.effects, { from: 60, to: 140, duration: 0.9, volume: 0.25, type: 'sawtooth', attack: 0.4 })
  },
  unlock(s, b) {
    ;[523, 659, 784, 1047].forEach((frequency, i) =>
      s.fm(b.ui, { frequency, duration: 0.22, volume: 0.07, delay: i * 0.09 }),
    )
    s.noise(b.ui, { frequency: 400, to: 6000, duration: 0.7, volume: 0.14, q: 5, attack: 0.25 })
    s.tone(b.ui, { from: 98, to: 49, duration: 0.6, volume: 0.25 })
  },
  pause(s, b) {
    s.noise(b.ui, { frequency: 3000, to: 600, duration: 0.2, volume: 0.1, q: 5, attack: 0.04 })
  },
}

export class Sound {
  private graph: Graph | null = null
  private volumes: Volumes | null = null

  unlock(): void {
    if (this.graph) {
      if (this.graph.synth.ctx.state === 'suspended') void this.graph.synth.ctx.resume()
      return
    }
    try {
      this.graph = this.build(new AudioContext())
      if (this.volumes) this.setVolumes(this.volumes)
    } catch {
      this.graph = null
    }
  }

  get ready(): boolean {
    return this.graph !== null
  }

  setVolumes(volumes: Volumes): void {
    this.volumes = volumes
    if (!this.graph) return
    const now = this.graph.synth.ctx.currentTime
    const { master, buses } = this.graph
    master.gain.setTargetAtTime(volumes.master, now, 0.02)
    buses.effects.gain.setTargetAtTime(volumes.effects, now, 0.02)
    buses.ui.gain.setTargetAtTime(volumes.effects, now, 0.02)
    buses.keys.gain.setTargetAtTime(volumes.keys, now, 0.02)
    buses.music.gain.setTargetAtTime(volumes.music * 0.6, now, 0.02)
  }

  play(cue: Cue): void {
    if (this.graph) CUES[cue](this.graph.synth, this.graph.buses)
  }

  shot(kind: ShotSound): void {
    if (this.graph) SHOTS[kind](this.graph.synth, this.graph.buses)
  }

  enemyShot(distanceFactor: number): void {
    if (!this.graph) return
    const volume = 0.16 * (1 - Math.min(1, distanceFactor) * 0.7)
    const { synth, buses } = this.graph
    synth.noise(buses.effects, { frequency: 1400, q: 0.9, duration: 0.12, volume })
    synth.tone(buses.effects, { from: 120, to: 45, duration: 0.1, volume: volume * 0.8 })
  }

  startMusic(intensity: number): void {
    this.graph?.music.setIntensity(intensity)
    this.graph?.music.start()
  }

  setMusicIntensity(intensity: number): void {
    this.graph?.music.setIntensity(intensity)
  }

  stopMusic(): void {
    this.graph?.music.stop()
  }

  private build(ctx: AudioContext): Graph {
    const synth = new Synth(ctx, Synth.createNoiseBuffer(ctx))
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -14
    compressor.ratio.value = 4
    compressor.connect(ctx.destination)

    const master = ctx.createGain()
    master.connect(compressor)

    const bus = (): GainNode => {
      const gain = ctx.createGain()
      gain.connect(master)
      return gain
    }
    const buses: Record<Bus, GainNode> = { effects: bus(), ui: bus(), keys: bus(), music: bus() }
    this.addEcho(ctx, buses.ui, master)

    return { synth, master, buses, music: new Music(synth, buses.music) }
  }

  private addEcho(ctx: AudioContext, source: GainNode, out: AudioNode): void {
    const delay = ctx.createDelay()
    const feedback = ctx.createGain()
    const wet = ctx.createGain()
    const highpass = ctx.createBiquadFilter()
    delay.delayTime.value = 0.085
    feedback.gain.value = 0.32
    wet.gain.value = 0.35
    highpass.type = 'highpass'
    highpass.frequency.value = 900
    source.connect(delay)
    delay.connect(highpass).connect(feedback).connect(delay)
    highpass.connect(wet).connect(out)
  }
}
