import { useEffect } from 'react'
import { WEAPONS, type WeaponId } from '../game/arsenal'
import type { RunResult, TierRecord } from '../game/records'
import { TIERS } from '../game/tiers'
import { GameButton, Panel } from './controls'

interface LoadingScreenProps {
  progress: number | null
  failure: 'error' | 'lost' | null
  onRetry(): void
}

const FAILURE_TEXT = {
  error: 'The game could not start. It needs WebGL and a stable connection.',
  lost: 'The graphics card was reset, so the game had to stop. Reload to keep playing; your records are saved.',
}

export function LoadingScreen({ progress, failure, onRetry }: LoadingScreenProps) {
  return (
    <div className="overlay overlay--solid">
      <div className="loading">
        <h1 className="menu__title">Keyfall</h1>
        {failure ? (
          <>
            <p className="loading__error">{FAILURE_TEXT[failure]}</p>
            <GameButton variant="primary" onClick={onRetry}>
              Reload
            </GameButton>
          </>
        ) : (
          <>
            <div className={`loading__bar ${progress === null ? 'is-indeterminate' : ''}`}>
              <i style={progress === null ? undefined : { width: `${Math.round(progress * 100)}%` }} />
            </div>
            <p className="loading__tip">Tip: keep your fingers on the home row. F and J have bumps.</p>
          </>
        )}
      </div>
    </div>
  )
}

interface PauseMenuProps {
  active: boolean
  onResume(): void
  onSettings(): void
  onQuit(): void
}

export function PauseMenu({ active, onResume, onSettings, onQuit }: PauseMenuProps) {
  useMenuKeys(active, onResume, onResume)
  return (
    <Panel eyebrow="Mission paused" title="Paused">
      <div className="panel__actions">
        <GameButton variant="primary" onClick={onResume}>
          Resume
        </GameButton>
        <GameButton onClick={onSettings}>Settings</GameButton>
        <GameButton onClick={onQuit}>Quit to menu</GameButton>
      </div>
      <p className="key-hints">
        <kbd>Esc</kbd> resume
      </p>
    </Panel>
  )
}

interface ResultsProps {
  result: RunResult
  isNewBest: boolean
  unlocked: WeaponId[]
  best: TierRecord | undefined
  active: boolean
  onRedeploy(): void
  onMenu(): void
}

export function Results({ result, isNewBest, unlocked, best, active, onRedeploy, onMenu }: ResultsProps) {
  useMenuKeys(active, onRedeploy, onMenu)
  return (
    <Panel eyebrow={`"${result.finishedBy}" got you · ${TIERS[result.tier].name}`} title="Mission failed">
      {isNewBest && <p className="badge">New personal best</p>}
      {unlocked.length > 0 && (
        <div className="unlocks">
          {unlocked.map((id) => (
            <p key={id} className="unlock">
              <span>New weapon</span>
              <b>{WEAPONS[id].name}</b>
              {WEAPONS[id].perk}
            </p>
          ))}
        </div>
      )}
      <div className="results">
        <ResultStat label="Score" value={result.score.toLocaleString()} />
        <ResultStat label="WPM" value={result.wpm} />
        <ResultStat label="Accuracy" value={`${result.accuracy}%`} />
        <ResultStat label="Wave" value={result.wave} />
        <ResultStat label="Kills" value={result.kills} />
        <ResultStat label="Best streak" value={result.bestCombo} />
      </div>
      {result.weakestKeys.length > 0 && (
        <p className="results__weak">
          Most missed keys:{' '}
          {result.weakestKeys.map((key) => (
            <kbd key={key}>{key === ' ' ? 'Space' : key}</kbd>
          ))}
        </p>
      )}
      {best && !isNewBest && (
        <p className="menu__best">
          Personal best: {best.score.toLocaleString()} pts · {best.wpm} WPM · wave {best.wave}
        </p>
      )}
      <div className="panel__actions">
        <GameButton variant="primary" cue="deploy" onClick={onRedeploy}>
          Redeploy
        </GameButton>
        <GameButton onClick={onMenu}>Main menu</GameButton>
      </div>
      <p className="key-hints">
        <kbd>Enter</kbd> redeploy · <kbd>Esc</kbd> menu
      </p>
    </Panel>
  )
}

function ResultStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="results__stat">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  )
}

function useMenuKeys(active: boolean, onEnter: () => void, onEscape: () => void): void {
  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onEscape()
      } else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        onEnter()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onEnter, onEscape])
}
