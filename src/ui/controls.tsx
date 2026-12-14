import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Cue } from '../audio/sound'
import { useSound } from './soundContext'

interface GameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost'
  cue?: Cue | null
}

export function GameButton({ variant = 'ghost', cue = 'select', className = '', onClick, ...rest }: GameButtonProps) {
  const sound = useSound()
  return (
    <button
      type="button"
      className={`game-button game-button--${variant} ${className}`}
      onPointerEnter={() => sound.play('hover')}
      onClick={(event) => {
        sound.unlock()
        if (cue) sound.play(cue)
        onClick?.(event)
      }}
      {...rest}
    />
  )
}

interface ToggleProps {
  label: string
  checked: boolean
  onChange(checked: boolean): void
}

export function Toggle({ label, checked, onChange }: ToggleProps) {
  const sound = useSound()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="toggle"
      onPointerEnter={() => sound.play('hover')}
      onClick={() => {
        sound.unlock()
        sound.play(checked ? 'toggleOff' : 'toggleOn')
        onChange(!checked)
      }}
    >
      <span className="toggle__track" aria-hidden="true" />
      <span className="toggle__label">{label}</span>
      <span className="toggle__state">{checked ? 'On' : 'Off'}</span>
    </button>
  )
}

interface SliderProps {
  id: string
  label: string
  value: number
  onChange(value: number): void
  onCommit?(): void
}

export function Slider({ id, label, value, onChange, onCommit }: SliderProps) {
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      <output htmlFor={id}>{Math.round(value * 100)}</output>
    </div>
  )
}

export function Panel({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  return (
    <div className="overlay">
      <div className="panel">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="panel__title">{title}</h2>
        {children}
      </div>
    </div>
  )
}
