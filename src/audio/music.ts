import type { Synth } from './synth'

const BPM = 92
const STEP = 60 / BPM / 4
const BAR = STEP * 16
const LOOKAHEAD = 0.15
const TICK_MS = 25

const CHORDS: readonly number[][] = [
  [220, 261.63, 329.63],
  [174.61, 220, 261.63],
  [261.63, 329.63, 392],
  [196, 246.94, 293.66],
]
const ARP_PATTERN = [0, 1, 2, 1, 0, 2, 1, 2]

export class Music {
  private timer: number | null = null
  private step = 0
  private nextTime = 0
  private intensity = 0
  private readonly bus: GainNode
  private readonly tone: BiquadFilterNode

  constructor(
    private readonly synth: Synth,
    out: AudioNode,
  ) {
    const ctx = synth.ctx
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.frequency.value = 2400
    this.bus = ctx.createGain()
    this.bus.connect(this.tone).connect(out)
    this.addReverb(out)
  }

  setIntensity(level: number): void {
    this.intensity = Math.max(0, Math.min(3, level))
    this.tone.frequency.setTargetAtTime(1800 + this.intensity * 700, this.synth.ctx.currentTime, 1.5)
  }

  start(): void {
    if (this.timer !== null) return
    this.nextTime = this.synth.ctx.currentTime + 0.05
    this.timer = window.setInterval(() => this.schedule(), TICK_MS)
  }

  stop(): void {
    if (this.timer === null) return
    window.clearInterval(this.timer)
    this.timer = null
  }

  private schedule(): void {
    while (this.nextTime < this.synth.ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step % 16, Math.floor(this.step / 16), this.nextTime)
      this.step++
      this.nextTime += STEP
    }
  }

  private playStep(step: number, bar: number, at: number): void {
    const chord = CHORDS[bar % CHORDS.length]
    const level = this.intensity

    if (step === 0) {
      this.pad(chord, at)
      this.sub(chord[0] / 2, at)
    }
    if (level >= 1 && step % 2 === 0) this.pluck(chord[ARP_PATTERN[(step / 2) % ARP_PATTERN.length]] * 2, at)
    if (level >= 2 && (step === 0 || step === 8)) this.softKick(at)
    if (level >= 2 && step % 4 === 2) this.shaker(at)
    if (level >= 3 && (step === 4 || step === 12)) this.clap(at)
  }

  private pad(chord: readonly number[], at: number): void {
    for (const frequency of chord) {
      for (const detune of [0.997, 1.003]) {
        this.synth.tone(
          this.bus,
          { from: frequency * detune, duration: BAR * 1.05, volume: 0.035, type: 'triangle', attack: BAR * 0.35 },
          at,
        )
      }
    }
  }

  private sub(frequency: number, at: number): void {
    this.synth.tone(this.bus, { from: frequency, duration: BAR * 0.9, volume: 0.14, attack: 0.2 }, at)
  }

  private pluck(frequency: number, at: number): void {
    this.synth.tone(this.bus, { from: frequency, duration: STEP * 3, volume: 0.045, type: 'sine', attack: 0.005 }, at)
    this.synth.tone(this.bus, { from: frequency * 2, duration: STEP * 1.5, volume: 0.012, type: 'triangle' }, at)
  }

  private softKick(at: number): void {
    this.synth.tone(this.bus, { from: 110, to: 45, duration: 0.3, volume: 0.35 }, at)
  }

  private shaker(at: number): void {
    this.synth.noise(this.bus, { frequency: 7000, filter: 'highpass', duration: 0.05, volume: 0.025, attack: 0.01 }, at)
  }

  private clap(at: number): void {
    this.synth.noise(this.bus, { frequency: 1500, q: 0.8, duration: 0.18, volume: 0.06, attack: 0.005 }, at)
  }

  private addReverb(out: AudioNode): void {
    const ctx = this.synth.ctx
    const length = ctx.sampleRate * 2.5
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
    }
    const reverb = ctx.createConvolver()
    reverb.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.35
    this.tone.connect(reverb).connect(wet).connect(out)
  }
}
