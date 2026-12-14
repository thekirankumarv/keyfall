export interface LabelBox {
  centerX: number
  bottom: number
  width: number
  height: number
}

const GAP = 3

function overlaps(a: LabelBox, b: LabelBox): boolean {
  return (
    Math.abs(a.centerX - b.centerX) < (a.width + b.width) / 2 + GAP &&
    a.bottom - a.height < b.bottom + GAP &&
    b.bottom - b.height < a.bottom + GAP
  )
}

/** Lifts each label above any earlier one it collides with. Earlier boxes keep their place. Returns new bottoms. */
export function declutter(boxes: readonly LabelBox[]): number[] {
  const placed: LabelBox[] = []
  for (const box of boxes) {
    const current = { ...box }
    for (let tries = 0; tries <= placed.length; tries++) {
      const blocker = placed.find((other) => overlaps(current, other))
      if (!blocker) break
      current.bottom = blocker.bottom - blocker.height - GAP
    }
    placed.push(current)
  }
  return placed.map((box) => box.bottom)
}
