export type GunModel = 'carbine' | 'smg' | 'shotgun' | 'rail' | 'rifle' | 'launcher' | 'knife'
export type WeaponId = 'carbine' | 'viper' | 'breacher' | 'lancer'
export type ShotSound = 'carbine' | 'smg' | 'shotgun' | 'rail'

export interface Unlock {
  stat: 'wave' | 'wpm' | 'lifetimeKills'
  value: number
  label: string
}

export interface WeaponSpec {
  id: WeaponId
  name: string
  type: string
  perk: string
  model: GunModel
  sound: ShotSound
  tracer: number
  comboCap: number
  knockback: number
  scoreBonus: number
  unlock: Unlock | null
}

export const WEAPON_ORDER: readonly WeaponId[] = ['carbine', 'viper', 'breacher', 'lancer']

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  carbine: {
    id: 'carbine',
    name: 'K-7 Carbine',
    type: 'Rifle',
    perk: 'Reliable all-rounder. Combo multiplier up to x10.',
    model: 'carbine',
    sound: 'carbine',
    tracer: 0xffe08a,
    comboCap: 10,
    knockback: 0.25,
    scoreBonus: 0,
    unlock: null,
  },
  viper: {
    id: 'viper',
    name: 'Viper SMG',
    type: 'SMG',
    perk: 'Rapid fire. Combo multiplier up to x15.',
    model: 'smg',
    sound: 'smg',
    tracer: 0x7fffb0,
    comboCap: 15,
    knockback: 0.18,
    scoreBonus: 0,
    unlock: { stat: 'wave', value: 3, label: 'Reach wave 3' },
  },
  breacher: {
    id: 'breacher',
    name: 'Breacher',
    type: 'Shotgun',
    perk: 'Every hit shoves the enemy far back.',
    model: 'shotgun',
    sound: 'shotgun',
    tracer: 0xffa060,
    comboCap: 10,
    knockback: 0.9,
    scoreBonus: 0,
    unlock: { stat: 'lifetimeKills', value: 60, label: 'Get 60 kills in total' },
  },
  lancer: {
    id: 'lancer',
    name: 'Lancer Rail',
    type: 'Railgun',
    perk: '+30% score on every kill.',
    model: 'rail',
    sound: 'rail',
    tracer: 0x8a7dff,
    comboCap: 10,
    knockback: 0.3,
    scoreBonus: 0.3,
    unlock: { stat: 'wpm', value: 40, label: 'Type 40 WPM in a run' },
  },
}

export function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && (WEAPON_ORDER as readonly string[]).includes(value)
}
