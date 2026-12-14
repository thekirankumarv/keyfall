import * as THREE from 'three'

export type FacadeStyle = 'glass' | 'concrete' | 'deco'

export const FLOOR_HEIGHT = 3.6
const TILE = 512
const FLOORS_PER_TILE = 4
const BAYS_PER_TILE = 4
export const TILE_METERS = { width: 16, height: FLOOR_HEIGHT * FLOORS_PER_TILE }

const INTERIORS = ['#ffd59a', '#ffc27a', '#cfe8ff', '#a9d6ff', '#ffb0d8', '#fff2d6']

type Painter = (color: CanvasRenderingContext2D, glow: CanvasRenderingContext2D) => void

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas')
  element.width = element.height = TILE
  const ctx = element.getContext('2d')
  if (!ctx) throw new Error('2D canvas is not available')
  return [element, ctx]
}

function texture(element: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const result = new THREE.CanvasTexture(element)
  result.wrapS = result.wrapT = THREE.RepeatWrapping
  result.anisotropy = 8
  if (srgb) result.colorSpace = THREE.SRGBColorSpace
  return result
}

function grime(ctx: CanvasRenderingContext2D, amount: number): void {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`
    ctx.fillRect(Math.random() * TILE, Math.random() * TILE, 1 + Math.random() * 3, 2 + Math.random() * 18)
  }
}

function room(color: CanvasRenderingContext2D, glow: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const tone = INTERIORS[Math.floor(Math.random() * INTERIORS.length)]
  const brightness = 0.55 + Math.random() * 0.45
  for (const ctx of [color, glow]) {
    const gradient = ctx.createLinearGradient(0, y, 0, y + h)
    gradient.addColorStop(0, tone)
    gradient.addColorStop(1, '#3a2a20')
    ctx.globalAlpha = brightness
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)
    ctx.globalAlpha = 1
    if (Math.random() < 0.45) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'
      const slats = Math.random() < 0.5 ? h * 0.6 : h * 0.25
      for (let s = y; s < y + slats; s += 3) ctx.fillRect(x, s, w, 1)
    }
    if (Math.random() < 0.25) {
      ctx.fillStyle = 'rgba(0,0,0,.55)'
      const px = x + Math.random() * (w - 8)
      ctx.fillRect(px, y + h * 0.35, 6, h * 0.65)
      ctx.beginPath()
      ctx.arc(px + 3, y + h * 0.3, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function glassPane(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const gradient = ctx.createLinearGradient(x, y, x + w, y + h)
  gradient.addColorStop(0, '#1a2238')
  gradient.addColorStop(0.55, '#2b2748')
  gradient.addColorStop(1, '#141a2a')
  ctx.fillStyle = gradient
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = 'rgba(160,180,255,.08)'
  ctx.beginPath()
  ctx.moveTo(x + w * 0.2, y)
  ctx.lineTo(x + w * 0.45, y)
  ctx.lineTo(x + w * 0.1, y + h)
  ctx.lineTo(x - w * 0.15, y + h)
  ctx.fill()
}

const PAINTERS: Record<FacadeStyle, (litChance: number) => Painter> = {
  glass: (litChance) => (color, glow) => {
    const floor = TILE / FLOORS_PER_TILE
    const bay = TILE / BAYS_PER_TILE
    color.fillStyle = '#2a2d36'
    color.fillRect(0, 0, TILE, TILE)
    for (let f = 0; f < FLOORS_PER_TILE; f++) {
      const top = f * floor
      const spandrel = floor * 0.16
      color.fillStyle = '#14151b'
      color.fillRect(0, top + floor - spandrel, TILE, spandrel)
      for (let b = 0; b < BAYS_PER_TILE; b++) {
        for (let pane = 0; pane < 2; pane++) {
          const x = b * bay + 3 + pane * (bay / 2)
          const w = bay / 2 - 6
          const h = floor - spandrel - 6
          if (Math.random() < litChance) room(color, glow, x, top + 3, w, h)
          else glassPane(color, x, top + 3, w, h)
        }
      }
    }
  },
  concrete: (litChance) => (color, glow) => {
    const floor = TILE / FLOORS_PER_TILE
    const bay = TILE / BAYS_PER_TILE
    color.fillStyle = '#3a3640'
    color.fillRect(0, 0, TILE, TILE)
    grime(color, 900)
    for (let f = 0; f < FLOORS_PER_TILE; f++) {
      const top = f * floor
      color.fillStyle = '#2c2932'
      color.fillRect(0, top + floor - 8, TILE, 8)
      for (let b = 0; b < BAYS_PER_TILE; b++) {
        const x = b * bay + bay * 0.18
        const w = bay * 0.64
        const y = top + floor * 0.2
        const h = floor * 0.5
        color.fillStyle = '#121016'
        color.fillRect(x - 4, y - 4, w + 8, h + 8)
        if (Math.random() < litChance) room(color, glow, x, y, w, h)
        else glassPane(color, x, y, w, h)
        if (Math.random() < 0.35) {
          color.fillStyle = '#6a6670'
          color.fillRect(x + w * 0.6, y + h + 6, w * 0.32, floor * 0.14)
          color.fillStyle = '#2a2830'
          for (let g = 0; g < 4; g++) color.fillRect(x + w * 0.62 + g * 6, y + h + 9, 3, floor * 0.1)
        }
        if (Math.random() < 0.25) {
          color.fillStyle = 'rgba(200,200,210,.5)'
          color.fillRect(x - 8, y + h + 2, w + 16, 3)
        }
      }
    }
  },
  deco: (litChance) => (color, glow) => {
    const floor = TILE / FLOORS_PER_TILE
    const columns = 8
    const pier = TILE / columns
    color.fillStyle = '#4a4350'
    color.fillRect(0, 0, TILE, TILE)
    grime(color, 600)
    for (let f = 0; f < FLOORS_PER_TILE; f++) {
      const top = f * floor
      for (let c = 0; c < columns; c++) {
        const x = c * pier + pier * 0.28
        const w = pier * 0.44
        const y = top + floor * 0.1
        const h = floor * 0.78
        if (Math.random() < litChance) room(color, glow, x, y, w, h)
        else glassPane(color, x, y, w, h)
      }
      color.fillStyle = '#5c5462'
      color.fillRect(0, top + floor - 6, TILE, 6)
    }
    for (let c = 0; c < columns; c++) {
      color.fillStyle = 'rgba(255,255,255,.06)'
      color.fillRect(c * pier, 0, 3, TILE)
    }
  },
}

const SURFACE: Record<FacadeStyle, { roughness: number; metalness: number }> = {
  glass: { roughness: 0.18, metalness: 0.75 },
  concrete: { roughness: 0.85, metalness: 0.1 },
  deco: { roughness: 0.6, metalness: 0.25 },
}

export function facadeMaterial(style: FacadeStyle, litChance: number): THREE.MeshStandardMaterial {
  const [colorCanvas, color] = canvas()
  const [glowCanvas, glow] = canvas()
  glow.fillStyle = '#000'
  glow.fillRect(0, 0, TILE, TILE)
  PAINTERS[style](litChance)(color, glow)
  return new THREE.MeshStandardMaterial({
    map: texture(colorCanvas, true),
    emissive: 0xffffff,
    emissiveMap: texture(glowCanvas, true),
    emissiveIntensity: 1.1,
    envMapIntensity: style === 'glass' ? 1 : 0.35,
    ...SURFACE[style],
  })
}

export function scaleFacadeUvs(geometry: THREE.BoxGeometry, width: number, height: number, depth: number): void {
  const uv = geometry.attributes.uv
  const faceWidths = [depth, depth, width, width, width, width]
  const faceHeights = [height, height, depth, depth, height, height]
  for (let face = 0; face < 6; face++) {
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v
      uv.setXY(
        i,
        (uv.getX(i) * faceWidths[face]) / TILE_METERS.width,
        (uv.getY(i) * faceHeights[face]) / TILE_METERS.height,
      )
    }
  }
}
