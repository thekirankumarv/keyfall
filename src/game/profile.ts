import { WEAPONS, WEAPON_ORDER, isWeaponId, type WeaponId } from './arsenal'

export interface Profile {
  lifetimeKills: number
  bestWave: number
  bestWpm: number
  unlocked: WeaponId[]
  weapon: WeaponId
}

export interface RunStats {
  kills: number
  wave: number
  wpm: number
}

export const DEFAULT_PROFILE: Profile = {
  lifetimeKills: 0,
  bestWave: 0,
  bestWpm: 0,
  unlocked: ['carbine'],
  weapon: 'carbine',
}

export function progressFor(profile: Profile, weapon: WeaponId): number {
  const unlock = WEAPONS[weapon].unlock
  if (!unlock) return 1
  const current = { wave: profile.bestWave, wpm: profile.bestWpm, lifetimeKills: profile.lifetimeKills }[unlock.stat]
  return Math.min(1, current / unlock.value)
}

export function applyRun(profile: Profile, run: RunStats): { profile: Profile; newlyUnlocked: WeaponId[] } {
  const next: Profile = {
    ...profile,
    lifetimeKills: profile.lifetimeKills + run.kills,
    bestWave: Math.max(profile.bestWave, run.wave),
    bestWpm: Math.max(profile.bestWpm, run.wpm),
  }
  const newlyUnlocked = WEAPON_ORDER.filter((id) => !profile.unlocked.includes(id) && progressFor(next, id) >= 1)
  next.unlocked = WEAPON_ORDER.filter((id) => profile.unlocked.includes(id) || newlyUnlocked.includes(id))
  return { profile: next, newlyUnlocked }
}

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0)

export function sanitizeProfile(raw: unknown): Profile {
  if (typeof raw !== 'object' || raw === null) return DEFAULT_PROFILE
  const source = raw as Partial<Profile>
  const stored = Array.isArray(source.unlocked) ? source.unlocked.filter(isWeaponId) : []
  const unlocked = WEAPON_ORDER.filter((id) => id === 'carbine' || stored.includes(id))
  const weapon = isWeaponId(source.weapon) && unlocked.includes(source.weapon) ? source.weapon : 'carbine'
  return {
    lifetimeKills: count(source.lifetimeKills),
    bestWave: count(source.bestWave),
    bestWpm: count(source.bestWpm),
    unlocked,
    weapon,
  }
}
