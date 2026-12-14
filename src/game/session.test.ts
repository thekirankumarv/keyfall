import { describe, expect, it } from 'vitest'
import { Session } from './session'
import { KILLS_PER_WAVE, TIERS, capacity, spawnInterval } from './tiers'

describe('Session', () => {
  it('starts with the tier lives and ends at zero', () => {
    const session = new Session(TIERS.inter)
    expect(session.lives).toBe(3)
    session.registerDamage()
    session.registerDamage()
    expect(session.isOver).toBe(false)
    session.registerDamage()
    session.registerDamage()
    expect(session.lives).toBe(0)
    expect(session.isOver).toBe(true)
  })

  it('multiplies score by combo and resets combo on a miss', () => {
    const session = new Session(TIERS.basic)
    session.registerKill(3)
    session.registerKill(3)
    expect(session.score).toBe(30 + 60)
    session.registerMiss('a')
    expect(session.combo).toBe(0)
    expect(session.bestCombo).toBe(2)
  })

  it('advances the wave every set number of kills', () => {
    const session = new Session(TIERS.basic)
    const waveUps = Array.from({ length: KILLS_PER_WAVE }, () => session.registerKill(3))
    expect(waveUps.filter(Boolean)).toHaveLength(1)
    expect(session.wave).toBe(2)
  })

  it('computes accuracy and wpm', () => {
    const session = new Session(TIERS.inter)
    for (let i = 0; i < 25; i++) session.registerHit()
    session.registerMiss('e')
    session.elapsed = 60
    expect(session.wpm).toBe(5)
    expect(session.accuracy).toBe(96)
  })

  it('ranks the most missed keys', () => {
    const session = new Session(TIERS.pro)
    ;['e', 'e', 'e', '#', '#', 'Q'].forEach((key) => session.registerMiss(key))
    expect(session.weakestKeys(2)).toEqual(['e', '#'])
  })
})

describe('tier scaling', () => {
  it('spawns faster each wave but never below the floor', () => {
    expect(spawnInterval(TIERS.inter, 2)).toBeLessThan(spawnInterval(TIERS.inter, 1))
    expect(spawnInterval(TIERS.pro, 100)).toBe(0.55)
  })

  it('adds an enemy slot every three waves', () => {
    expect(capacity(TIERS.basic, 1)).toBe(4)
    expect(capacity(TIERS.basic, 3)).toBe(5)
  })
})
