import { useEffect } from 'react'
import type { Cue } from '../audio/sound'
import type { Settings, Volumes } from '../store/stores'
import { GameButton, Panel, Slider, Toggle } from './controls'
import { useSound } from './soundContext'

interface SettingsPanelProps {
  settings: Settings
  canFullscreen: boolean
  onChange(patch: Partial<Settings>): void
  onClose(): void
}

const VOLUME_CONTROLS: { key: keyof Volumes; label: string; preview: Cue }[] = [
  { key: 'master', label: 'Master', preview: 'select' },
  { key: 'music', label: 'Music', preview: 'wave' },
  { key: 'effects', label: 'Effects', preview: 'kill' },
  { key: 'keys', label: 'Key clicks', preview: 'key' },
]

export function SettingsPanel({ settings, canFullscreen, onChange, onClose }: SettingsPanelProps) {
  const sound = useSound()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <Panel eyebrow="Options" title="Settings">
      <div className="settings">
        <section className="settings__group">
          <h3>Sound</h3>
          {VOLUME_CONTROLS.map(({ key, label, preview }) => (
            <Slider
              key={key}
              id={`volume-${key}`}
              label={label}
              value={settings.volumes[key]}
              onChange={(value) => onChange({ volumes: { ...settings.volumes, [key]: value } })}
              onCommit={() => {
                sound.unlock()
                sound.play(preview)
              }}
            />
          ))}
        </section>
        <section className="settings__group">
          <h3>Gameplay</h3>
          <Toggle
            label="On-screen keyboard"
            checked={settings.showKeyboard}
            onChange={(showKeyboard) => onChange({ showKeyboard })}
          />
          <Toggle
            label="Next-key hints"
            checked={settings.keyHints}
            onChange={(keyHints) => onChange({ keyHints })}
          />
          {canFullscreen && (
            <Toggle
              label="Full screen on deploy"
              checked={settings.fullscreen}
              onChange={(fullscreen) => onChange({ fullscreen })}
            />
          )}
          <Toggle
            label="High graphics"
            checked={settings.quality === 'high'}
            onChange={(high) => onChange({ quality: high ? 'high' : 'low' })}
          />
          <p className="settings__note">Next-key hints are always off on Pro. Turn off high graphics if the game stutters.</p>
        </section>
      </div>
      <div className="panel__actions">
        <GameButton variant="primary" onClick={onClose}>
          Done
        </GameButton>
      </div>
    </Panel>
  )
}
