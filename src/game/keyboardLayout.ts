export interface KeySpec {
  code: string
  label: string
  shifted?: string
  width?: number
}

const letters = (chars: string): KeySpec[] =>
  chars.split('').map((c) => ({ code: `Key${c.toUpperCase()}`, label: c }))

export const KEY_ROWS: readonly KeySpec[][] = [
  [
    { code: 'Backquote', label: '`', shifted: '~' },
    { code: 'Digit1', label: '1', shifted: '!' },
    { code: 'Digit2', label: '2', shifted: '@' },
    { code: 'Digit3', label: '3', shifted: '#' },
    { code: 'Digit4', label: '4', shifted: '$' },
    { code: 'Digit5', label: '5', shifted: '%' },
    { code: 'Digit6', label: '6', shifted: '^' },
    { code: 'Digit7', label: '7', shifted: '&' },
    { code: 'Digit8', label: '8', shifted: '*' },
    { code: 'Digit9', label: '9', shifted: '(' },
    { code: 'Digit0', label: '0', shifted: ')' },
    { code: 'Minus', label: '-', shifted: '_' },
    { code: 'Equal', label: '=', shifted: '+' },
    { code: 'Backspace', label: 'Backspace', width: 2 },
  ],
  [
    { code: 'Tab', label: 'Tab', width: 1.5 },
    ...letters('qwertyuiop'),
    { code: 'BracketLeft', label: '[', shifted: '{' },
    { code: 'BracketRight', label: ']', shifted: '}' },
    { code: 'Backslash', label: '\\', shifted: '|', width: 1.5 },
  ],
  [
    { code: 'CapsLock', label: 'Caps', width: 1.8 },
    ...letters('asdfghjkl'),
    { code: 'Semicolon', label: ';', shifted: ':' },
    { code: 'Quote', label: "'", shifted: '"' },
    { code: 'Enter', label: 'Enter', width: 2.2 },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 2.4 },
    ...letters('zxcvbnm'),
    { code: 'Comma', label: ',', shifted: '<' },
    { code: 'Period', label: '.', shifted: '>' },
    { code: 'Slash', label: '/', shifted: '?' },
    { code: 'ShiftRight', label: 'Shift', width: 2.6 },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', width: 1.5 },
    { code: 'AltLeft', label: 'Alt', width: 1.3 },
    { code: 'Space', label: '', width: 9.4 },
    { code: 'AltRight', label: 'Alt', width: 1.3 },
    { code: 'ControlRight', label: 'Ctrl', width: 1.5 },
  ],
]

export const HOME_KEYS = new Set(['KeyF', 'KeyJ'])

export interface CharKey {
  code: string
  shift: boolean
}

/**
 * Maps typed characters to physical keys. `layout` is the browser's code-to-character map for
 * the user's keyboard; letter keys follow it so hints land on the right key on AZERTY or QWERTZ.
 */
export function buildCharMap(layout?: ReadonlyMap<string, string>): Map<string, CharKey> {
  const map = new Map<string, CharKey>([[' ', { code: 'Space', shift: false }]])
  for (const key of KEY_ROWS.flat()) {
    if (key.width) continue
    const label = layout?.get(key.code) ?? key.label
    if (/^[a-z]$/.test(label)) {
      map.set(label, { code: key.code, shift: false })
      map.set(label.toUpperCase(), { code: key.code, shift: true })
    } else if (!layout?.has(key.code)) {
      if (!map.has(key.label)) map.set(key.label, { code: key.code, shift: false })
      if (key.shifted && !map.has(key.shifted)) map.set(key.shifted, { code: key.code, shift: true })
    } else {
      map.set(label, { code: key.code, shift: false })
    }
  }
  return map
}

export const CHAR_KEYS: ReadonlyMap<string, CharKey> = buildCharMap()
