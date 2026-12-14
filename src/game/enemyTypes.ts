import type { GunModel } from './arsenal'

export type EnemyKind = 'blade' | 'gunner' | 'heavy'
export type Behavior = 'melee' | 'ranged'

export interface EnemySpec {
  kind: EnemyKind
  badge: string
  gun: GunModel
  behavior: Behavior
  speedFactor: number
  damage: number
  scoreFactor: number
  scale: number
  fromWave: number
  weight: number
  holdRange: readonly [number, number]
  aimFactor: number
  fits(word: string): boolean
}

export const ENEMIES: Record<EnemyKind, EnemySpec> = {
  blade: {
    kind: 'blade',
    badge: 'BLADE',
    gun: 'knife',
    behavior: 'melee',
    speedFactor: 1.25,
    damage: 1,
    scoreFactor: 1,
    scale: 0.97,
    fromWave: 1,
    weight: 5,
    holdRange: [0, 0],
    aimFactor: 0,
    fits: (word) => word.length <= 7,
  },
  gunner: {
    kind: 'gunner',
    badge: 'GUN',
    gun: 'rifle',
    behavior: 'ranged',
    speedFactor: 0.8,
    damage: 1,
    scoreFactor: 1.2,
    scale: 1,
    fromWave: 1,
    weight: 4,
    holdRange: [13, 20],
    aimFactor: 1,
    fits: () => true,
  },
  heavy: {
    kind: 'heavy',
    badge: 'RPG',
    gun: 'launcher',
    behavior: 'ranged',
    speedFactor: 0.6,
    damage: 2,
    scoreFactor: 2,
    scale: 1.18,
    fromWave: 3,
    weight: 2,
    holdRange: [22, 28],
    aimFactor: 1.6,
    fits: (word) => word.length >= 8,
  },
}

export function pickEnemyKind(wave: number, random: () => number = Math.random): EnemyKind {
  const available = Object.values(ENEMIES).filter((spec) => wave >= spec.fromWave)
  const total = available.reduce((sum, spec) => sum + spec.weight, 0)
  let roll = random() * total
  for (const spec of available) {
    roll -= spec.weight
    if (roll < 0) return spec.kind
  }
  return available[0].kind
}
