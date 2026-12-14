export interface ToneOptions {
  from: number
  to?: number
  duration: number
  volume: number
  type?: OscillatorType
  delay?: number
  attack?: number
}

export interface NoiseOptions {
  frequency: number
  to?: number
  duration: number
  volume: number
  filter?: BiquadFilterType
  q?: number
  delay?: number
  attack?: number
}

export interface FmOptions {
  frequency: number
  to?: number
  duration: number
  volume: number
  ratio?: number
  index?: number
  delay?: number
}

const SILENCE = 0.0005

export class Synth {
  constructor(
    readonly ctx: AudioContext,
    private readonly noiseBuffer: AudioBuffer,
  ) {}

  static createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return buffer
  }

  private envelope(start: number, volume: number, duration: number, attack: number): GainNode {
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(attack > 0 ? 0 : volume, start)
    if (attack > 0) gain.gain.linearRampToValueAtTime(volume, start + attack)
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration)
    return gain
  }

  tone(out: AudioNode, o: ToneOptions, at = this.ctx.currentTime): void {
    const start = at + (o.delay ?? 0)
    const osc = this.ctx.createOscillator()
    osc.type = o.type ?? 'sine'
    osc.frequency.setValueAtTime(o.from, start)
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, start + o.duration)
    osc.connect(this.envelope(start, o.volume, o.duration, o.attack ?? 0.002)).connect(out)
    osc.start(start)
    osc.stop(start + o.duration + 0.02)
  }

  noise(out: AudioNode, o: NoiseOptions, at = this.ctx.currentTime): void {
    const start = at + (o.delay ?? 0)
    const source = this.ctx.createBufferSource()
    source.buffer = this.noiseBuffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = o.filter ?? 'bandpass'
    filter.Q.value = o.q ?? 1
    filter.frequency.setValueAtTime(o.frequency, start)
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, start + o.duration)
    source
      .connect(filter)
      .connect(this.envelope(start, o.volume, o.duration, o.attack ?? 0.002))
      .connect(out)
    source.start(start, Math.random() * 1.5)
    source.stop(start + o.duration + 0.02)
  }

  fm(out: AudioNode, o: FmOptions, at = this.ctx.currentTime): void {
    const start = at + (o.delay ?? 0)
    const carrier = this.ctx.createOscillator()
    const modulator = this.ctx.createOscillator()
    const depth = this.ctx.createGain()
    const band = this.ctx.createBiquadFilter()
    carrier.frequency.setValueAtTime(o.frequency, start)
    if (o.to) carrier.frequency.exponentialRampToValueAtTime(o.to, start + o.duration)
    modulator.frequency.value = o.frequency * (o.ratio ?? 2.01)
    depth.gain.setValueAtTime(o.frequency * (o.index ?? 1.2), start)
    depth.gain.exponentialRampToValueAtTime(1, start + o.duration)
    band.type = 'bandpass'
    band.frequency.value = o.frequency * 1.5
    band.Q.value = 1.4
    modulator.connect(depth).connect(carrier.frequency)
    carrier.connect(band).connect(this.envelope(start, o.volume, o.duration, 0.004)).connect(out)
    carrier.start(start)
    modulator.start(start)
    carrier.stop(start + o.duration + 0.02)
    modulator.stop(start + o.duration + 0.02)
  }
}
