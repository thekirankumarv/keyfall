import type { PointerEvent } from 'react'
import type { HudState } from '../game/engine'

interface HudProps {
  state: HudState
  isFullscreen: boolean | null
  keyboardShown: boolean
  capsLock: boolean
  onPause(): void
  onFullscreen(): void
  onKeyboard(): void
}

const keepFocus = (event: PointerEvent) => event.preventDefault()

export function Hud({ state, isFullscreen, keyboardShown, capsLock, onPause, onFullscreen, onKeyboard }: HudProps) {
  return (
    <div className="hud">
      <div className="hud__corner hud__corner--tl">
        <span className="hud__label">Score</span>
        <span className="hud__big">{state.score.toLocaleString()}</span>
        {state.multiplier > 1 && (
          <span className="hud__combo">
            <b>x{state.multiplier}</b> {state.combo} streak
          </span>
        )}
      </div>

      <div className="hud__corner hud__corner--tr">
        <span className="hud__label">Wave</span>
        <span className="hud__big">{state.wave}</span>
        <div className="hud__actions">
          <button type="button" className="chip" onPointerDown={keepFocus} onClick={onKeyboard}>
            {keyboardShown ? 'Hide keyboard' : 'Show keyboard'}
          </button>
          {isFullscreen !== null && (
            <button type="button" className="chip" onPointerDown={keepFocus} onClick={onFullscreen}>
              {isFullscreen ? 'Exit full' : 'Full screen'}
            </button>
          )}
          <button type="button" className="chip" onPointerDown={keepFocus} onClick={onPause}>
            Pause · Esc
          </button>
        </div>
      </div>

      {capsLock && <div className="caps-warning">Caps Lock is on</div>}

      <div className="hud__corner hud__corner--bl">
        <span className="hud__label">Lives</span>
        <div className="lives">
          {Array.from({ length: state.maxLives }, (_, i) => (
            <i key={i} className={i < state.lives ? '' : 'is-lost'} />
          ))}
        </div>
      </div>

      <div className="hud__corner hud__corner--br">
        <Stat label="WPM" value={state.wpm} />
        <Stat label="Accuracy" value={`${state.accuracy}%`} />
        <Stat label="Kills" value={state.kills} />
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="hud__stat">
      <span className="hud__label">{label}</span>
      <b>{value}</b>
    </div>
  )
}
