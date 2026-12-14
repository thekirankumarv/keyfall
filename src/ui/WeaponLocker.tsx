import type { CSSProperties } from 'react'
import { WEAPONS, WEAPON_ORDER, type WeaponId } from '../game/arsenal'
import { progressFor, type Profile } from '../game/profile'
import { GameButton } from './controls'

interface WeaponLockerProps {
  profile: Profile
  onSelect(weapon: WeaponId): void
}

export function WeaponLocker({ profile, onSelect }: WeaponLockerProps) {
  return (
    <div className="locker" role="radiogroup" aria-label="Weapon">
      {WEAPON_ORDER.map((id) => {
        const weapon = WEAPONS[id]
        const unlocked = profile.unlocked.includes(id)
        const selected = profile.weapon === id
        const progress = progressFor(profile, id)
        return (
          <GameButton
            key={id}
            role="radio"
            aria-checked={selected}
            aria-disabled={!unlocked}
            className={`weapon ${unlocked ? '' : 'is-locked'}`}
            style={{ '--weapon-color': `#${weapon.tracer.toString(16).padStart(6, '0')}` } as CSSProperties}
            cue={unlocked && !selected ? 'select' : null}
            onClick={() => unlocked && onSelect(id)}
          >
            <span className="weapon__type">{weapon.type}</span>
            <span className="weapon__name">{weapon.name}</span>
            {unlocked ? (
              <span className="weapon__perk">{weapon.perk}</span>
            ) : (
              <>
                <span className="weapon__perk">Locked · {weapon.unlock?.label}</span>
                <span className="weapon__progress">
                  <i style={{ width: `${Math.round(progress * 100)}%` }} />
                </span>
              </>
            )}
          </GameButton>
        )
      })}
    </div>
  )
}
