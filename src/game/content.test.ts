import { describe, expect, it } from 'vitest'
import { CHAR_KEYS, buildCharMap } from './keyboardLayout'
import { applyResult, sanitizeRecords, type RunResult } from './records'
import { TIER_ORDER } from './tiers'
import { WORDS, pickWord } from './words'

describe('pickWord', () => {
  it('avoids first letters already on screen', () => {
    const pool = ['alpha', 'bravo', 'charlie']
    for (let i = 0; i < 20; i++) expect(pickWord(pool, ['alpha', 'bravo'])).toBe('charlie')
  })

  it('falls back to the full pool when every letter is taken', () => {
    expect(['alpha', 'bravo']).toContain(pickWord(['alpha', 'bravo'], ['apple', 'banana'], () => 0.99))
  })
})

describe('content', () => {
  it('every word is typeable on the on-screen keyboard', () => {
    for (const tier of TIER_ORDER) {
      for (const word of WORDS[tier]) {
        for (const char of word) expect(CHAR_KEYS.has(char), `${tier}: "${word}" uses "${char}"`).toBe(true)
      }
    }
  })

  it('basic words are lowercase so case folding is safe', () => {
    for (const word of WORDS.basic) expect(word).toBe(word.toLowerCase())
  })

  it('maps shifted characters to their key with shift', () => {
    expect(CHAR_KEYS.get('A')).toEqual({ code: 'KeyA', shift: true })
    expect(CHAR_KEYS.get('!')).toEqual({ code: 'Digit1', shift: true })
    expect(CHAR_KEYS.get(' ')).toEqual({ code: 'Space', shift: false })
  })
})

describe('records', () => {
  const run: RunResult = {
    tier: 'inter',
    score: 500,
    wpm: 40,
    wave: 3,
    accuracy: 95,
    kills: 20,
    bestCombo: 6,
    weakestKeys: [],
    finishedBy: 'Radar',
  }

  it('keeps the best of each stat and flags a new best score', () => {
    const first = applyResult({}, run)
    expect(first.isNewBest).toBe(true)
    const second = applyResult(first.records, { ...run, score: 300, wpm: 55 })
    expect(second.isNewBest).toBe(false)
    expect(second.records.inter).toEqual({ score: 500, wpm: 55, wave: 3 })
  })

  it('drops malformed stored records', () => {
    expect(sanitizeRecords({ inter: { score: 'x', wpm: 1, wave: 1 }, pro: { score: 9, wpm: 2, wave: 1 } })).toEqual({
      pro: { score: 9, wpm: 2, wave: 1 },
    })
    expect(sanitizeRecords('garbage')).toEqual({})
  })
})

describe('buildCharMap', () => {
  it('follows the user layout for letter keys', () => {
    const azerty = buildCharMap(new Map([['KeyQ', 'a'], ['KeyA', 'q'], ['Digit1', '&']]))
    expect(azerty.get('a')).toEqual({ code: 'KeyQ', shift: false })
    expect(azerty.get('Q')).toEqual({ code: 'KeyA', shift: true })
    expect(azerty.get('&')).toEqual({ code: 'Digit1', shift: false })
  })
})
