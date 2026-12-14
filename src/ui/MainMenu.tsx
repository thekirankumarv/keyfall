import { useEffect } from 'react'
import type { WeaponId } from '../game/arsenal'
import type { Profile } from '../game/profile'
import type { Records } from '../game/records'
import { TIERS, TIER_ORDER, type TierId } from '../game/tiers'
import { GameButton } from './controls'
import { useSound } from './soundContext'
import { WeaponLocker } from './WeaponLocker'

interface MainMenuProps {
  tier: TierId
  records: Records
  profile: Profile
  active: boolean
  touchOnly: boolean
  onTier(tier: TierId): void
  onWeapon(weapon: WeaponId): void
  onDeploy(): void
  onSettings(): void
}

const RATINGS = [
  ['Speed', 'speed'],
  ['Squad', 'squad'],
  ['Lives', 'lives'],
] as const

export function MainMenu({ tier, records, profile, active, touchOnly, onTier, onWeapon, onDeploy, onSettings }: MainMenuProps) {
  const sound = useSound()
  const best = records[tier]

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        const step = event.key === 'ArrowRight' ? 1 : TIER_ORDER.length - 1
        const next = TIER_ORDER[(TIER_ORDER.indexOf(tier) + step) % TIER_ORDER.length]
        sound.unlock()
        sound.play('select')
        onTier(next)
      } else if (event.key === 'Enter') {
        const target = event.target
        if (target instanceof HTMLButtonElement && !target.classList.contains('tier')) return
        event.preventDefault()
        onDeploy()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, tier, sound, onTier, onDeploy])

  return (
    <div className="overlay overlay--menu">
      <div className="menu">
        <span className="eyebrow">Mission 01 · Dead Zone</span>
        <h1 className="menu__title">Keyfall</h1>
        <p className="menu__lead">Type the word above a soldier to lock on and shoot. Take them down before they strike.</p>
        {touchOnly && <p className="menu__notice">Keyfall is a typing game. Connect a physical keyboard for the best experience.</p>}

        <div className="tiers" role="radiogroup" aria-label="Difficulty">
          {TIER_ORDER.map((id) => {
            const t = TIERS[id]
            return (
              <GameButton
                key={id}
                role="radio"
                aria-checked={id === tier}
                className="tier"
                cue={id === tier ? null : 'select'}
                onClick={() => onTier(id)}
              >
                <span className="tier__selected">Selected</span>
                <span className="tier__name">{t.name}</span>
                <span className="tier__tagline">{t.tagline}</span>
                {RATINGS.map(([label, key]) => (
                  <span className="tier__stat" key={key}>
                    {label}
                    <span className="tier__bar">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <i key={n} className={n <= t.ratings[key] ? 'is-filled' : ''} />
                      ))}
                    </span>
                  </span>
                ))}
              </GameButton>
            )
          })}
        </div>

        <p className="menu__info">{TIERS[tier].description}</p>
        <p className="menu__best">
          {best ? `Best: ${best.score.toLocaleString()} pts · ${best.wpm} WPM · wave ${best.wave}` : 'No record yet on this tier'}
        </p>

        <span className="eyebrow">Loadout</span>
        <WeaponLocker profile={profile} onSelect={onWeapon} />

        <div className="menu__actions">
          <GameButton variant="primary" cue="deploy" onClick={onDeploy}>
            Deploy
          </GameButton>
          <GameButton onClick={onSettings}>Settings</GameButton>
        </div>
        <p className="key-hints">
          <kbd>←</kbd>
          <kbd>→</kbd> choose · <kbd>Enter</kbd> deploy
        </p>
      </div>
    </div>
  )
}
