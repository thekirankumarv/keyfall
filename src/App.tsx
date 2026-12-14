import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Sound } from './audio/sound'
import { Game, type HudState } from './game/engine'
import type { WeaponId } from './game/arsenal'
import { applyRun } from './game/profile'
import { applyResult, type RunResult } from './game/records'
import { TIERS, type TierId } from './game/tiers'
import { useStore } from './store/persisted'
import { profileStore, recordsStore, settingsStore, type Settings } from './store/stores'
import { Hud } from './ui/Hud'
import { Keyboard, type KeyboardHandle } from './ui/Keyboard'
import { MainMenu } from './ui/MainMenu'
import { LoadingScreen, PauseMenu, Results } from './ui/Screens'
import { SettingsPanel } from './ui/SettingsPanel'
import { SoundContext } from './ui/soundContext'

type Screen = 'loading' | 'error' | 'lost' | 'menu' | 'playing' | 'paused' | 'over'

interface Outcome {
  run: RunResult
  isNewBest: boolean
  unlocked: WeaponId[]
}

const sound = new Sound()
const canFullscreen = typeof document.documentElement.requestFullscreen === 'function'
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches

export function App() {
  const settings = useStore(settingsStore)
  const records = useStore(recordsStore)
  const profile = useStore(profileStore)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelsRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const keyboardRef = useRef<KeyboardHandle>(null)
  const gameRef = useRef<Game | null>(null)
  const screenRef = useRef<Screen>('loading')
  const hintsRef = useRef(true)

  const [screen, setScreenState] = useState<Screen>('loading')
  const [progress, setProgress] = useState<number | null>(0)
  const [capsLock, setCapsLock] = useState(false)
  const [ready, setReady] = useState(false)
  const [hud, setHud] = useState<HudState | null>(null)
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null)
  const [breachId, setBreachId] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const setScreen = useCallback((next: Screen) => {
    screenRef.current = next
    setScreenState(next)
  }, [])

  hintsRef.current = settings.keyHints && TIERS[settings.tier].hints

  useEffect(() => sound.setVolumes(settings.volumes), [settings.volumes])

  useEffect(() => {
    const canvas = canvasRef.current
    const labels = labelsRef.current
    if (!canvas || !labels) return
    let cancelled = false
    let game: Game | null = null

    Game.create(
      canvas,
      labels,
      sound,
      {
        hud: setHud,
        banner: (text) => setBanner({ id: performance.now(), text }),
        hints: (chars) => keyboardRef.current?.setHints(hintsRef.current ? chars : []),
        breach: () => setBreachId((n) => n + 1),
        over: (run) => {
          const update = applyResult(recordsStore.get(), run)
          const progress = applyRun(profileStore.get(), run)
          recordsStore.set(update.records)
          profileStore.set(progress.profile)
          setOutcome({ run, isNewBest: update.isNewBest, unlocked: progress.newlyUnlocked })
          if (progress.newlyUnlocked.length > 0) sound.play('unlock')
          keyboardRef.current?.releaseAll()
          setScreen('over')
        },
        lost: () => setScreen('lost'),
      },
      setProgress,
    )
      .then((created) => {
        if (cancelled) return created.dispose()
        game = created
        gameRef.current = created
        setReady(true)
        setScreen('menu')
      })
      .catch(() => {
        if (!cancelled) setScreen('error')
      })

    return () => {
      cancelled = true
      game?.dispose()
      gameRef.current = null
    }
  }, [setScreen])

  useEffect(() => {
    if (ready) gameRef.current?.setQuality(settings.quality)
  }, [ready, settings.quality])

  useEffect(() => {
    const onFullscreen = () => {
      const active = Boolean(document.fullscreenElement)
      setIsFullscreen(active)
      if (!active) pause()
    }
    const onVisibility = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const focusInput = () => inputRef.current?.focus({ preventScroll: true })

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    settingsStore.set((prev) => ({ ...prev, ...patch }))
  }, [])

  const toggleFullscreen = () => {
    if (!canFullscreen) return
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    request.catch(() => undefined).finally(() => {
      if (screenRef.current === 'playing') focusInput()
    })
  }

  const deploy = useCallback(() => {
    const game = gameRef.current
    if (!game) return
    sound.unlock()
    if (canFullscreen && settingsStore.get().fullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => undefined)
    }
    setOutcome(null)
    setSettingsOpen(false)
    game.start(settingsStore.get().tier, profileStore.get().weapon)
    setScreen('playing')
    focusInput()
  }, [setScreen])

  const pause = () => {
    if (screenRef.current !== 'playing' || !gameRef.current?.pause()) return
    keyboardRef.current?.releaseAll()
    sound.play('pause')
    setScreen('paused')
  }

  const resume = useCallback(() => {
    gameRef.current?.resume()
    setScreen('playing')
    focusInput()
  }, [setScreen])

  const backToMenu = useCallback(() => {
    gameRef.current?.showMenu()
    setHud(null)
    setScreen('menu')
  }, [setScreen])

  const selectTier = useCallback((tier: TierId) => updateSettings({ tier }), [updateSettings])
  const selectWeapon = useCallback((weapon: WeaponId) => profileStore.set((prev) => ({ ...prev, weapon })), [])

  const consumeInput = (input: HTMLInputElement) => {
    const game = gameRef.current
    const text = input.value
    input.value = ''
    if (!game || screenRef.current !== 'playing') return
    for (const char of text) {
      const result = game.handleChar(char)
      sound.play('key')
      keyboardRef.current?.flash(char, result)
    }
  }

  const onInput = (event: FormEvent<HTMLInputElement>) => {
    if ((event.nativeEvent as InputEvent).isComposing) return
    consumeInput(event.currentTarget)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (screenRef.current !== 'playing') return
      event.preventDefault()
      event.stopPropagation()
      pause()
      return
    }
    if (screenRef.current !== 'playing') return
    if (event.key === 'Tab') event.preventDefault()
    setCapsLock(event.getModifierState('CapsLock'))
    keyboardRef.current?.press(event.code)
  }

  const playing = screen === 'playing'
  const best = outcome ? records[outcome.run.tier] : undefined

  return (
    <SoundContext value={sound}>
      <main
        className="stage"
        onPointerDown={(event) => {
          if (screenRef.current !== 'playing') return
          event.preventDefault()
          focusInput()
        }}
      >
        <input
          ref={inputRef}
          className="typing-input"
          aria-label="Typing input"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onInput={onInput}
          onCompositionEnd={(event) => consumeInput(event.currentTarget)}
          onKeyDown={onKeyDown}
          onKeyUp={(event) => keyboardRef.current?.release(event.code)}
          onBlur={() => {
            keyboardRef.current?.releaseAll()
            pause()
          }}
        />
        <canvas ref={canvasRef} className="stage__canvas" aria-label="Battlefield" />
        <div ref={labelsRef} className="labels" />
        {(playing || screen === 'paused') && <div className="crosshair" aria-hidden="true" />}
        {hud && (playing || screen === 'paused') && (
          <Hud
            state={hud}
            isFullscreen={canFullscreen ? isFullscreen : null}
            keyboardShown={settings.showKeyboard}
            capsLock={capsLock && TIERS[settings.tier].caseSensitive}
            onPause={pause}
            onFullscreen={toggleFullscreen}
            onKeyboard={() => updateSettings({ showKeyboard: !settings.showKeyboard })}
          />
        )}
        <Keyboard ref={keyboardRef} hidden={!settings.showKeyboard || !playing} />
        {breachId > 0 && <div key={breachId} className="breach-flash" />}
        {banner && (
          <div key={banner.id} className="banner">
            {banner.text}
          </div>
        )}

        {(screen === 'loading' || screen === 'error' || screen === 'lost') && (
          <LoadingScreen
            progress={progress}
            failure={screen === 'loading' ? null : screen}
            onRetry={() => window.location.reload()}
          />
        )}
        {screen === 'menu' && (
          <MainMenu
            tier={settings.tier}
            records={records}
            profile={profile}
            onWeapon={selectWeapon}
            touchOnly={touchOnly}
            active={!settingsOpen}
            onTier={selectTier}
            onDeploy={deploy}
            onSettings={() => setSettingsOpen(true)}
          />
        )}
        {screen === 'paused' && (
          <PauseMenu
            active={!settingsOpen}
            onResume={resume}
            onSettings={() => setSettingsOpen(true)}
            onQuit={backToMenu}
          />
        )}
        {screen === 'over' && outcome && (
          <Results
            result={outcome.run}
            isNewBest={outcome.isNewBest}
            unlocked={outcome.unlocked}
            best={best}
            active={!settingsOpen}
            onRedeploy={deploy}
            onMenu={backToMenu}
          />
        )}
        {settingsOpen && (
          <SettingsPanel
            settings={settings}
            canFullscreen={canFullscreen}
            onChange={updateSettings}
            onClose={() => setSettingsOpen(false)}
          />
        )}

      </main>
    </SoundContext>
  )
}
