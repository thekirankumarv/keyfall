import type { Tier } from './tiers'

export interface TypingTarget {
  readonly id: number
  readonly word: string
  readonly typed: number
  readonly distance: number
}

export type KeyOutcome =
  | { type: 'ignored' }
  | { type: 'miss'; expected: string | null }
  | { type: 'hit'; targetId: number; completed: boolean }

const LOOKALIKES: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '\u00a0': ' ' }

export function normalizeChar(char: string, tier: Tier): string {
  const plain = LOOKALIKES[char] ?? char
  return tier.caseSensitive ? plain : plain.toLowerCase()
}

export function resolveKey(
  rawChar: string,
  targets: readonly TypingTarget[],
  lockedId: number | null,
  tier: Tier,
): KeyOutcome {
  const char = normalizeChar(rawChar, tier)
  const locked = lockedId === null ? undefined : targets.find((t) => t.id === lockedId)

  if (!locked) {
    if (char === ' ') return { type: 'ignored' }
    const match = targets
      .filter((t) => t.word[0] === char)
      .sort((a, b) => a.distance - b.distance)[0]
    if (!match) return { type: 'miss', expected: null }
    return { type: 'hit', targetId: match.id, completed: match.word.length === 1 }
  }

  const expected = locked.word[locked.typed]
  if (char !== expected) return { type: 'miss', expected }
  return { type: 'hit', targetId: locked.id, completed: locked.typed + 1 === locked.word.length }
}

export function nextChars(targets: readonly TypingTarget[], lockedId: number | null): string[] {
  const locked = lockedId === null ? undefined : targets.find((t) => t.id === lockedId)
  if (locked) return [locked.word[locked.typed]]
  return [...new Set(targets.map((t) => t.word[0]))]
}
