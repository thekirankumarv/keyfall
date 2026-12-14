import { TIER_ORDER, type TierId } from './tiers'

export interface TierRecord {
  score: number
  wpm: number
  wave: number
}

export type Records = Partial<Record<TierId, TierRecord>>

export interface RunResult extends TierRecord {
  tier: TierId
  accuracy: number
  kills: number
  bestCombo: number
  weakestKeys: string[]
  finishedBy: string
}

export interface RecordUpdate {
  records: Records
  isNewBest: boolean
}

export function applyResult(records: Records, result: RunResult): RecordUpdate {
  const previous = records[result.tier]
  const isNewBest = !previous || result.score > previous.score
  const merged: TierRecord = {
    score: Math.max(previous?.score ?? 0, result.score),
    wpm: Math.max(previous?.wpm ?? 0, result.wpm),
    wave: Math.max(previous?.wave ?? 0, result.wave),
  }
  return { records: { ...records, [result.tier]: merged }, isNewBest }
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

export function sanitizeRecords(raw: unknown): Records {
  if (typeof raw !== 'object' || raw === null) return {}
  const source = raw as Record<string, unknown>
  const records: Records = {}
  for (const tier of TIER_ORDER) {
    const entry = source[tier] as Partial<TierRecord> | undefined
    if (entry && isCount(entry.score) && isCount(entry.wpm) && isCount(entry.wave)) {
      records[tier] = { score: entry.score, wpm: entry.wpm, wave: entry.wave }
    }
  }
  return records
}
