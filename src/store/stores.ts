import { sanitizeProfile } from '../game/profile'
import { sanitizeRecords } from '../game/records'
import { isTierId, type TierId } from '../game/tiers'
import type { Quality } from '../game/engine'
import { persisted } from './persisted'

export interface Volumes {
  master: number
  music: number
  effects: number
  keys: number
}

export interface Settings {
  tier: TierId
  volumes: Volumes
  showKeyboard: boolean
  keyHints: boolean
  fullscreen: boolean
  quality: Quality
}

export const DEFAULT_SETTINGS: Settings = {
  tier: 'basic',
  volumes: { master: 0.8, music: 0.5, effects: 0.8, keys: 0.6 },
  showKeyboard: true,
  keyHints: true,
  fullscreen: true,
  quality: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'low' : 'high',
}

const unit = (value: unknown, fallback: number): number =>
  typeof value === 'number' && value >= 0 && value <= 1 ? value : fallback

const flag = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

export function sanitizeSettings(raw: unknown): Settings {
  const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Settings>
  const volumes = (source.volumes ?? {}) as Partial<Volumes>
  const d = DEFAULT_SETTINGS
  return {
    tier: isTierId(source.tier) ? source.tier : d.tier,
    volumes: {
      master: unit(volumes.master, d.volumes.master),
      music: unit(volumes.music, d.volumes.music),
      effects: unit(volumes.effects, d.volumes.effects),
      keys: unit(volumes.keys, d.volumes.keys),
    },
    showKeyboard: flag(source.showKeyboard, d.showKeyboard),
    keyHints: flag(source.keyHints, d.keyHints),
    fullscreen: flag(source.fullscreen, d.fullscreen),
    quality: source.quality === 'high' || source.quality === 'low' ? source.quality : d.quality,
  }
}

export const settingsStore = persisted('keyfall.settings.v1', sanitizeSettings)
export const recordsStore = persisted('keyfall.records.v1', sanitizeRecords)
export const profileStore = persisted('keyfall.profile.v1', sanitizeProfile)
