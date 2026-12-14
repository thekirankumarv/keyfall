import { WEAPONS, type WeaponSpec } from './arsenal'
import { KILLS_PER_WAVE, type Tier } from './tiers'

const POINTS_PER_CHAR = 10
const MIN_MINUTES_FOR_WPM = 1 / 20

export class Session {
  score = 0
  combo = 0
  bestCombo = 0
  kills = 0
  wave = 1
  lives: number
  keystrokes = 0
  errors = 0
  correct = 0
  elapsed = 0
  private readonly misses = new Map<string, number>()

  constructor(
    readonly tier: Tier,
    readonly weapon: WeaponSpec = WEAPONS.carbine,
  ) {
    this.lives = tier.lives
  }

  get wpm(): number {
    const minutes = this.elapsed / 60
    return minutes < MIN_MINUTES_FOR_WPM ? 0 : Math.round(this.correct / 5 / minutes)
  }

  get accuracy(): number {
    if (this.keystrokes === 0) return 100
    return Math.round(((this.keystrokes - this.errors) / this.keystrokes) * 100)
  }

  get isOver(): boolean {
    return this.lives <= 0
  }

  registerHit(): void {
    this.keystrokes++
    this.correct++
  }

  registerMiss(expected: string | null): void {
    this.keystrokes++
    this.errors++
    this.combo = 0
    if (expected) this.misses.set(expected, (this.misses.get(expected) ?? 0) + 1)
  }

  /** Returns true when the kill starts a new wave. */
  registerKill(wordLength: number, scoreFactor = 1): boolean {
    this.combo++
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    this.kills++
    const multiplier = Math.min(this.combo, this.weapon.comboCap)
    this.score += Math.round(wordLength * POINTS_PER_CHAR * multiplier * scoreFactor * (1 + this.weapon.scoreBonus))
    if (this.kills % KILLS_PER_WAVE !== 0) return false
    this.wave++
    return true
  }

  registerDamage(damage = 1): void {
    this.lives = Math.max(0, this.lives - damage)
    this.combo = 0
  }

  weakestKeys(limit = 3): string[] {
    return [...this.misses.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([key]) => key)
  }
}
