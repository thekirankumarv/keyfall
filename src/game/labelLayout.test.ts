import { describe, expect, it } from 'vitest'
import { declutter, type LabelBox } from './labelLayout'

const box = (centerX: number, bottom: number, width = 80, height = 20): LabelBox => ({ centerX, bottom, width, height })

describe('declutter', () => {
  it('keeps labels that do not touch', () => {
    expect(declutter([box(100, 300), box(300, 300)])).toEqual([300, 300])
  })

  it('stacks colliding labels upward in priority order', () => {
    const [first, second, third] = declutter([box(100, 300), box(120, 302), box(110, 298)])
    expect(first).toBe(300)
    expect(second).toBe(277)
    expect(third).toBe(254)
  })

  it('leaves no pair overlapping', () => {
    const boxes = Array.from({ length: 6 }, (_, i) => box(500 + i * 15, 400 + (i % 2) * 4))
    const bottoms = declutter(boxes)
    for (let i = 0; i < bottoms.length; i++) {
      for (let j = i + 1; j < bottoms.length; j++) {
        const verticalGap = Math.abs(bottoms[i] - bottoms[j])
        expect(verticalGap).toBeGreaterThanOrEqual(20)
      }
    }
  })
})
