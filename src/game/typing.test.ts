import { describe, expect, it } from 'vitest'
import { TIERS } from './tiers'
import { nextChars, resolveKey, type TypingTarget } from './typing'

const target = (id: number, word: string, distance: number, typed = 0): TypingTarget => ({ id, word, distance, typed })

describe('resolveKey', () => {
  const targets = [target(1, 'radar', 30), target(2, 'rocket', 12), target(3, 'go up', 20)]

  it('locks onto the nearest enemy whose word starts with the key', () => {
    expect(resolveKey('r', targets, null, TIERS.inter)).toEqual({ type: 'hit', targetId: 2, completed: false })
  })

  it('misses when no enemy word starts with the key', () => {
    expect(resolveKey('z', targets, null, TIERS.inter)).toEqual({ type: 'miss', expected: null })
  })

  it('accepts smart quotes for a straight apostrophe', () => {
    expect(resolveKey('’', [target(1, "it's", 10, 2)], 1, TIERS.pro)).toEqual({ type: 'hit', targetId: 1, completed: false })
  })

  it('ignores Space when nothing is locked', () => {
    expect(resolveKey(' ', targets, null, TIERS.basic)).toEqual({ type: 'ignored' })
  })

  it('accepts Space inside a locked phrase', () => {
    const locked = [target(3, 'go up', 20, 2)]
    expect(resolveKey(' ', locked, 3, TIERS.basic)).toEqual({ type: 'hit', targetId: 3, completed: false })
  })

  it('reports the expected key on a wrong key after lock', () => {
    const locked = [target(2, 'rocket', 12, 1)]
    expect(resolveKey('x', locked, 2, TIERS.inter)).toEqual({ type: 'miss', expected: 'o' })
  })

  it('completes on the last letter', () => {
    const locked = [target(2, 'rocket', 12, 5)]
    expect(resolveKey('t', locked, 2, TIERS.inter)).toEqual({ type: 'hit', targetId: 2, completed: true })
  })

  it('folds case on Basic only', () => {
    const basic = [target(1, 'run', 10)]
    expect(resolveKey('R', basic, null, TIERS.basic).type).toBe('hit')
    const inter = [target(1, 'Radar', 10)]
    expect(resolveKey('r', inter, null, TIERS.inter).type).toBe('miss')
    expect(resolveKey('R', inter, null, TIERS.inter).type).toBe('hit')
  })
})

describe('nextChars', () => {
  it('returns the next letter of the locked word', () => {
    expect(nextChars([target(1, 'Hold Fire', 10, 4)], 1)).toEqual([' '])
  })

  it('returns unique first letters when nothing is locked', () => {
    expect(nextChars([target(1, 'radar', 1), target(2, 'rocket', 2), target(3, 'go', 3)], null)).toEqual(['r', 'g'])
  })
})
