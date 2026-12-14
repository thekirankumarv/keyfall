export type TierId = 'basic' | 'inter' | 'pro'

export interface Tier {
  id: TierId
  name: string
  tagline: string
  description: string
  baseSpeed: number
  baseSpawnInterval: number
  baseCapacity: number
  lives: number
  aimTime: number
  caseSensitive: boolean
  hints: boolean
  ratings: { speed: number; squad: number; lives: number }
}

export const TIER_ORDER: readonly TierId[] = ['basic', 'inter', 'pro']

export const TIERS: Record<TierId, Tier> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    tagline: 'lowercase · space',
    description: 'Lowercase words and phrases with Space. Slow enemies. 5 lives.',
    baseSpeed: 1.7,
    baseSpawnInterval: 2.8,
    baseCapacity: 4,
    lives: 5,
    aimTime: 8,
    caseSensitive: false,
    hints: true,
    ratings: { speed: 1, squad: 2, lives: 5 },
  },
  inter: {
    id: 'inter',
    name: 'Intermediate',
    tagline: 'Caps · space',
    description: 'Capitals and phrases with Space. Case-sensitive. Faster waves. 3 lives.',
    baseSpeed: 2.6,
    baseSpawnInterval: 2.1,
    baseCapacity: 6,
    lives: 3,
    aimTime: 6,
    caseSensitive: true,
    hints: true,
    ratings: { speed: 3, squad: 3, lives: 3 },
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Caps · #@! · 0-9',
    description: 'Capitals, symbols and numbers. No key hints. One life: let one through and it is over.',
    baseSpeed: 3.6,
    baseSpawnInterval: 1.5,
    baseCapacity: 8,
    lives: 1,
    aimTime: 4.5,
    caseSensitive: true,
    hints: false,
    ratings: { speed: 5, squad: 5, lives: 1 },
  },
}

export const KILLS_PER_WAVE = 8
const MIN_SPAWN_INTERVAL = 0.55

export function enemySpeed(tier: Tier, wave: number): number {
  return tier.baseSpeed * (1 + (wave - 1) * 0.07)
}

export function spawnInterval(tier: Tier, wave: number): number {
  return Math.max(MIN_SPAWN_INTERVAL, tier.baseSpawnInterval * 0.9 ** (wave - 1))
}

export function capacity(tier: Tier, wave: number): number {
  return tier.baseCapacity + Math.floor(wave / 3)
}

export function isTierId(value: unknown): value is TierId {
  return typeof value === 'string' && (TIER_ORDER as readonly string[]).includes(value)
}
