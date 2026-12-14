import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { CHAR_KEYS, HOME_KEYS, KEY_ROWS, buildCharMap } from '../game/keyboardLayout'
import type { KeyOutcome } from '../game/typing'

export interface KeyboardHandle {
  press(code: string): void
  release(code: string): void
  releaseAll(): void
  flash(char: string, outcome: KeyOutcome): void
  setHints(chars: string[]): void
}

const FLASH_MS = { ok: 170, bad: 260, down: 120 }

interface LayoutNavigator {
  keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> }
}

function useLayout(): ReadonlyMap<string, string> | null {
  const [layout, setLayout] = useState<ReadonlyMap<string, string> | null>(null)
  useEffect(() => {
    ;(navigator as LayoutNavigator).keyboard
      ?.getLayoutMap?.()
      .then((map) => setLayout(new Map(map)))
      .catch(() => undefined)
  }, [])
  return layout
}
type FlashKind = keyof typeof FLASH_MS

export function Keyboard({ ref, hidden }: { ref: Ref<KeyboardHandle>; hidden: boolean }) {
  const boardRef = useRef<HTMLDivElement>(null)
  const keys = useRef(new Map<string, HTMLDivElement>())
  const timers = useRef(new Map<string, number>())
  const layout = useLayout()
  const charKeys = useRef(CHAR_KEYS)
  charKeys.current = layout ? buildCharMap(layout) : CHAR_KEYS

  useEffect(() => {
    const board = boardRef.current
    const stage = board?.parentElement
    if (!board || !stage) return
    const update = () =>
      stage.style.setProperty('--keyboard-height', hidden ? '0px' : `${board.offsetHeight + 12}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(board)
    return () => observer.disconnect()
  }, [hidden])

  useImperativeHandle(ref, () => {
    const flashKey = (code: string, kind: FlashKind) => {
      const el = keys.current.get(code)
      if (!el) return
      el.classList.remove('is-ok', 'is-bad', 'is-tap')
      void el.offsetWidth
      el.classList.add(kind === 'down' ? 'is-tap' : `is-${kind}`)
      window.clearTimeout(timers.current.get(code))
      timers.current.set(
        code,
        window.setTimeout(() => el.classList.remove('is-ok', 'is-bad', 'is-tap'), FLASH_MS[kind]),
      )
    }
    const shakeBoard = () => {
      const board = boardRef.current
      if (!board) return
      board.classList.remove('is-shaking')
      void board.offsetWidth
      board.classList.add('is-shaking')
    }
    return {
      press: (code) => keys.current.get(code)?.classList.add('is-down'),
      release: (code) => keys.current.get(code)?.classList.remove('is-down'),
      releaseAll: () => keys.current.forEach((el) => el.classList.remove('is-down')),
      flash(char, outcome) {
        const key = charKeys.current.get(char)
        if (!key) return
        const kind: FlashKind = outcome.type === 'hit' ? 'ok' : outcome.type === 'miss' ? 'bad' : 'down'
        flashKey(key.code, kind)
        if (key.shift) flashKey('ShiftLeft', kind)
        if (kind === 'bad') shakeBoard()
      },
      setHints(chars) {
        keys.current.forEach((el) => el.classList.remove('is-next'))
        for (const char of chars) {
          const key = charKeys.current.get(char)
          if (!key) continue
          keys.current.get(key.code)?.classList.add('is-next')
          if (key.shift) {
            keys.current.get('ShiftLeft')?.classList.add('is-next')
            keys.current.get('ShiftRight')?.classList.add('is-next')
          }
        }
      },
    }
  }, [])

  return (
    <div ref={boardRef} className="keyboard" hidden={hidden} aria-hidden="true">
      {KEY_ROWS.map((row, i) => (
        <div className="keyboard__row" key={i}>
          {row.map((key) => {
            const label = layout?.get(key.code) ?? key.label
            const letter = /^[a-z]$/.test(label)
            const classes = ['key', key.width ? 'key--mod' : '', HOME_KEYS.has(key.code) ? 'key--home' : '']
            return (
              <div
                key={key.code}
                ref={(el) => {
                  if (el) keys.current.set(key.code, el)
                }}
                className={classes.join(' ').trim()}
                style={key.width ? { flexGrow: key.width } : undefined}
              >
                {key.shifted && !letter && !layout?.has(key.code) && <small>{key.shifted}</small>}
                {letter ? label.toUpperCase() : label}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
