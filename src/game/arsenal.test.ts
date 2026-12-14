import { describe, expect, it } from 'vitest'
import { WEAPONS } from './arsenal'
import { ENEMIES, pickEnemyKind } from './enemyTypes'
import { DEFAULT_PROFILE, applyRun, progressFor, sanitizeProfile } from './profile'
import { Session } from './session'
import { TIERS } from './tiers'
import { pickWord } from './words'

describe('weapon unlocks', () => {
  it('unlocks the SMG on reaching wave 3', () => {
    const { profile, newlyUnlocked } = applyRun(DEFAULT_PROFILE, { kills: 10, wave: 3, wpm: 20 })
    expect(newlyUnlocked).toEqual(['viper'])
    expect(profile.unlocked).toEqual(['carbine', 'viper'])
  })

  it('counts kills across runs for the shotgun', () => {
    const first = applyRun(DEFAULT_PROFILE, { kills: 40, wave: 1, wpm: 10 })
    expect(first.newlyUnlocked).toEqual([])
    expect(progressFor(first.profile, 'breacher')).toBeCloseTo(40 / 60)
    const second = applyRun(first.profile, { kills: 20, wave: 1, wpm: 10 })
    expect(second.newlyUnlocked).toEqual(['breacher'])
  })

  it('never reports an already unlocked weapon again', () => {
    const once = applyRun(DEFAULT_PROFILE, { kills: 0, wave: 1, wpm: 45 })
    expect(once.newlyUnlocked).toEqual(['lancer'])
    expect(applyRun(once.profile, { kills: 0, wave: 1, wpm: 50 }).newlyUnlocked).toEqual([])
  })

  it('rejects a stored weapon that is not unlocked', () => {
    expect(sanitizeProfile({ unlocked: ['carbine'], weapon: 'lancer' }).weapon).toBe('carbine')
    expect(sanitizeProfile({ unlocked: ['viper', 'bogus'], weapon: 'viper' })).toMatchObject({
      unlocked: ['carbine', 'viper'],
      weapon: 'viper',
    })
  })
})

describe('weapon perks', () => {
  it('raises the combo cap with the SMG', () => {
    const carbine = new Session(TIERS.basic, WEAPONS.carbine)
    const viper = new Session(TIERS.basic, WEAPONS.viper)
    for (let i = 0; i < 12; i++) {
      carbine.registerKill(1)
      viper.registerKill(1)
    }
    expect(viper.score).toBeGreaterThan(carbine.score)
  })

  it('adds the railgun score bonus', () => {
    const session = new Session(TIERS.basic, WEAPONS.lancer)
    session.registerKill(10)
    expect(session.score).toBe(130)
  })

  it('heavy enemies cost two lives', () => {
    const session = new Session(TIERS.inter)
    session.registerDamage(ENEMIES.heavy.damage)
    expect(session.lives).toBe(1)
  })
})

describe('enemy types', () => {
  it('sends only blades and gunners before wave 3', () => {
    for (let i = 0; i < 20; i++) expect(['blade', 'gunner']).toContain(pickEnemyKind(2, () => i / 20))
  })

  it('blades take short words so they can be stopped in time', () => {
    expect(pickWord(['grenade launcher', 'cut'], [], Math.random, ENEMIES.blade.fits)).toBe('cut')
  })

  it('brings heavies from wave 3', () => {
    expect(pickEnemyKind(3, () => 0.99)).toBe('heavy')
  })

  it('gives heavies long words when available', () => {
    expect(pickWord(['go', 'run', 'Bravo Team'], [], Math.random, ENEMIES.heavy.fits)).toBe('Bravo Team')
  })
})
