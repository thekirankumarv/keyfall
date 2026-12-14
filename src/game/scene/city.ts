import * as THREE from 'three'
import { FLOOR_HEIGHT, facadeMaterial, scaleFacadeUvs, type FacadeStyle } from './facades'
import { canvasTexture, glowSprite } from './textures'
import type { Animated } from './world'

const NEON = [0xff3fa8, 0x4ff3ff, 0xffb347, 0x8a7dff, 0x7fffb0]
const STYLES: readonly FacadeStyle[] = ['glass', 'glass', 'concrete', 'deco']
const SIGN_WORDS = ['ラーメン', 'HOTEL', '電脳', 'KEY//SYS', 'BAR 24', '酒', 'CYBER', 'ネオン', 'NOODLE', '龍', 'SYNTH', 'OPEN', 'ARCADE', '薬', 'DATA', 'カフェ']
const BILLBOARD_LINES = [
  ['KEYFALL', 'TYPE TO SURVIVE'],
  ['NEO-KOBE', 'ネオ神戸'],
  ['SYNAPSE+', 'UPGRADE YOUR REFLEXES'],
]

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

interface Blinker {
  sprite: THREE.Sprite
  phase: number
  rate: number
}

interface Billboard {
  ctx: CanvasRenderingContext2D
  texture: THREE.CanvasTexture
  lines: string[]
  color: number
}

export function buildCity(scene: THREE.Scene): Animated {
  const kit = createKit()
  const blinkers: Blinker[] = []
  const billboards: Billboard[] = []
  const toCamera = new THREE.Vector3(0, 0, 1)

  for (let i = 0; i < 60; i++) {
    const width = 12 + Math.random() * 16
    const x = (Math.random() - 0.5) * 340
    const z = -115 - Math.random() * 110
    addTower(scene, kit, blinkers, { x, z, width, depth: width, height: 45 + Math.random() * 110, facing: toCamera, street: false })
  }
  for (const side of [-1, 1]) {
    for (let z = -10; z > -100; z -= 14 + Math.random() * 6) {
      const width = 12 + Math.random() * 6
      const depth = 12 + Math.random() * 6
      addTower(scene, kit, blinkers, {
        x: side * (25 + depth / 2 + Math.random() * 4),
        z,
        width: depth,
        depth: width,
        height: 22 + Math.random() * 60,
        facing: new THREE.Vector3(-side, 0, 0),
        street: true,
      })
    }
  }

  BILLBOARD_LINES.forEach((lines, i) => {
    const board = billboard(lines, NEON[i])
    billboards.push(board)
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 9),
      new THREE.MeshBasicMaterial({ map: board.texture, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    )
    const placements: [number, number, number, number][] = [
      [-24, 22, -38, Math.PI / 2.6],
      [26, 26, -62, -Math.PI / 2.6],
      [-6, 46, -125, 0],
    ]
    const [x, y, z, rotation] = placements[i]
    mesh.position.set(x, y, z)
    mesh.rotation.y = rotation
    scene.add(mesh)
  })

  addStreetProps(scene, kit.shell)
  addSkybridges(scene, kit)
  const searchlights = addSearchlights(scene)

  let billboardTimer = 0
  return {
    update(dt, time) {
      for (const b of blinkers) b.sprite.material.opacity = Math.sin(time * b.rate + b.phase) > 0.4 ? 1 : 0.1
      searchlights.forEach((beam, i) => {
        beam.rotation.z = Math.sin(time * 0.25 + i * 1.7) * 0.45
        beam.rotation.x = Math.cos(time * 0.2 + i) * 0.25
      })
      billboardTimer -= dt
      if (billboardTimer > 0) return
      billboardTimer = 0.08
      for (const board of billboards) drawBillboard(board, time)
    },
  }
}

function neonSign(text: string, color: number, vertical: boolean): THREE.Mesh {
  const [w, h] = vertical ? [64, 256] : [256, 64]
  const texture = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = 'rgba(8,4,16,.75)'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = css(color)
    ctx.lineWidth = 3
    ctx.shadowColor = css(color)
    ctx.shadowBlur = 12
    ctx.strokeRect(4, 4, w - 8, h - 8)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (vertical) {
      const chars = [...text].slice(0, 6)
      ctx.font = 'bold 34px sans-serif'
      chars.forEach((char, i) => ctx.fillText(char, w / 2, ((i + 0.5) * h) / chars.length))
    } else {
      ctx.font = 'bold 36px sans-serif'
      ctx.fillText(text, w / 2, h / 2 + 2, w - 24)
    }
  })
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }),
  )
}

function billboard(lines: string[], color: number): Billboard {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 144
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas is not available')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const board = { ctx, texture, lines, color }
  drawBillboard(board, 0)
  return board
}

function drawBillboard({ ctx, texture, lines, color }: Billboard, time: number): void {
  const { width, height } = ctx.canvas
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, 'rgba(20,6,40,.85)')
  gradient.addColorStop(0.5 + Math.sin(time) * 0.3, `${css(color)}55`)
  gradient.addColorStop(1, 'rgba(6,20,40,.85)')
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  const glitch = Math.random() < 0.06 ? (Math.random() - 0.5) * 14 : 0
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.shadowColor = css(color)
  ctx.shadowBlur = 14
  ctx.font = 'bold 40px sans-serif'
  ctx.fillText(lines[0], width / 2 + glitch, 70, width - 20)
  ctx.font = 'bold 16px sans-serif'
  ctx.fillStyle = css(color)
  ctx.fillText(lines[1], width / 2, 104, width - 20)
  ctx.shadowBlur = 0
  ctx.fillStyle = 'rgba(0,0,0,.25)'
  const offset = Math.floor(time * 30) % 4
  for (let y = offset; y < height; y += 4) ctx.fillRect(0, y, width, 1)
  texture.needsUpdate = true
}

function addStreetProps(scene: THREE.Scene, shell: THREE.Material): void {
  const concrete = new THREE.MeshStandardMaterial({ color: 0x2a2632, roughness: 0.8, metalness: 0.2 })
  const barrier = new THREE.BoxGeometry(2.6, 1, 0.6)
  for (let i = 0; i < 16; i++) {
    const side = Math.random() < 0.5 ? -1 : 1
    const block = new THREE.Mesh(barrier, concrete)
    block.position.set(side * (6 + Math.random() * 12), 0.5, -12 - Math.random() * 44)
    block.rotation.y = (Math.random() - 0.5) * 0.8
    block.castShadow = block.receiveShadow = true
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: pick(NEON) }))
    stripe.position.set(0, 0.2, 0.31)
    block.add(stripe)
    scene.add(block)
  }

  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1
    const z = -8 - i * 10
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 8), shell)
    pole.position.set(side * 17, 3.5, z)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), shell)
    arm.position.set(side * 15.9, 7, z)
    const color = i % 3 === 0 ? 0xff3fa8 : 0x4ff3ff
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), new THREE.MeshBasicMaterial({ color }))
    tube.position.set(side * 15.5, 6.9, z)
    const halo = glowSprite(color, 2.2)
    halo.position.copy(tube.position)
    scene.add(pole, arm, tube, halo)
  }
}

interface Kit {
  facades: Record<FacadeStyle, THREE.MeshStandardMaterial[]>
  storefronts: THREE.MeshStandardMaterial[]
  shell: THREE.MeshStandardMaterial
  roof: THREE.MeshStandardMaterial
  trim: THREE.MeshStandardMaterial
}

function createKit(): Kit {
  const facades = {} as Record<FacadeStyle, THREE.MeshStandardMaterial[]>
  for (const style of ['glass', 'concrete', 'deco'] as const) {
    facades[style] = [facadeMaterial(style, 0.22), facadeMaterial(style, 0.4)]
  }
  return {
    facades,
    storefronts: [0, 1, 2].map(() => storefrontMaterial()),
    shell: new THREE.MeshStandardMaterial({ color: 0x1a1820, roughness: 0.5, metalness: 0.6 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x2a2730, roughness: 0.9, metalness: 0.1 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x3c3946, roughness: 0.35, metalness: 0.8 }),
  }
}

interface TowerPlan {
  x: number
  z: number
  width: number
  depth: number
  height: number
  facing: THREE.Vector3
  street: boolean
}

function box(
  scene: THREE.Scene,
  material: THREE.Material | THREE.Material[],
  size: [number, number, number],
  at: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...at)
  scene.add(mesh)
  return mesh
}

function facadeBox(
  scene: THREE.Scene,
  kit: Kit,
  facade: THREE.Material,
  size: [number, number, number],
  at: [number, number, number],
): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(...size)
  scaleFacadeUvs(geometry, ...size)
  const mesh = new THREE.Mesh(geometry, [facade, facade, kit.roof, kit.roof, facade, facade])
  mesh.position.set(...at)
  scene.add(mesh)
  return mesh
}

function addTower(scene: THREE.Scene, kit: Kit, blinkers: Blinker[], plan: TowerPlan): void {
  const { x, z, facing } = plan
  const style = pick(STYLES)
  const facade = pick(kit.facades[style])
  let width = plan.width
  let depth = plan.depth
  let base = 0

  if (plan.street) {
    const podium = FLOOR_HEIGHT * 2
    const storefront = pick(kit.storefronts)
    box(scene, [storefront, storefront, kit.roof, kit.roof, storefront, storefront], [width + 1.5, podium, depth + 1.5], [x, podium / 2, z])
    const awningColor = new THREE.MeshStandardMaterial({ color: pick(NEON), roughness: 0.6, emissive: pick(NEON), emissiveIntensity: 0.25 })
    const awning = facing.x !== 0
      ? box(scene, awningColor, [1.6, 0.15, depth * 0.8], [x + facing.x * (width / 2 + 1.5), FLOOR_HEIGHT * 0.95, z])
      : box(scene, awningColor, [width * 0.8, 0.15, 1.6], [x, FLOOR_HEIGHT * 0.95, z + facing.z * (depth / 2 + 1.5)])
    awning.rotation[facing.x !== 0 ? 'z' : 'x'] = 0.25 * (facing.x || -facing.z)
    base = podium
  }

  const shaft = plan.height - base
  const tiers = shaft > 90 ? 3 : shaft > 45 ? 2 : 1
  const weights = [0.55, 0.3, 0.15].slice(0, tiers)
  const total = weights.reduce((a, b) => a + b, 0)

  weights.forEach((weight, i) => {
    const tierHeight = Math.max(FLOOR_HEIGHT * 3, Math.round((shaft * weight) / total / FLOOR_HEIGHT) * FLOOR_HEIGHT)
    facadeBox(scene, kit, facade, [width, tierHeight, depth], [x, base + tierHeight / 2, z])
    box(scene, kit.trim, [width + 0.8, 0.6, depth + 0.8], [x, base + tierHeight + 0.3, z])
    if (style === 'deco') {
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        box(scene, kit.trim, [0.7, tierHeight, 0.7], [x + (cx * width) / 2, base + tierHeight / 2, z + (cz * depth) / 2])
      }
    }
    if (i === 0) addFacadeSign(scene, plan, width, depth, base, tierHeight)
    base += tierHeight + 0.6
    width *= 0.78
    depth *= 0.78
  })

  addCrown(scene, kit, blinkers, style, x, z, width, depth, base)
}

function addFacadeSign(
  scene: THREE.Scene,
  plan: TowerPlan,
  width: number,
  depth: number,
  base: number,
  tierHeight: number,
): void {
  if (Math.random() > 0.55) return
  const { x, z, facing } = plan
  const across = facing.z !== 0 ? width : depth
  const offset = (facing.z !== 0 ? depth : width) / 2 + 0.25
  const vertical = Math.random() < 0.6
  const sign = neonSign(pick(SIGN_WORDS), pick(NEON), vertical)
  sign.scale.set(vertical ? 2.4 : Math.min(across * 0.6, 12), vertical ? 9 : 3, 1)
  const along = (Math.random() - 0.5) * across * 0.5
  const y = base + 5 + Math.random() * Math.max(1, tierHeight - 12)
  sign.position.set(
    x + (facing.x !== 0 ? facing.x * offset : along),
    y,
    z + (facing.z !== 0 ? facing.z * offset : along),
  )
  sign.lookAt(sign.position.clone().add(facing))
  scene.add(sign)
}

function addCrown(
  scene: THREE.Scene,
  kit: Kit,
  blinkers: Blinker[],
  style: FacadeStyle,
  x: number,
  z: number,
  width: number,
  depth: number,
  top: number,
): void {
  for (let i = 0; i < 2 + Math.floor(Math.random() * 4); i++) {
    const s = 1 + Math.random() * 1.5
    box(scene, kit.shell, [s * 1.4, s, s], [x + (Math.random() - 0.5) * width * 0.6, top + s / 2, z + (Math.random() - 0.5) * depth * 0.6])
  }

  const beacon = (bx: number, by: number, bz: number, color = 0xff2a3c) => {
    const light = glowSprite(color, 2.4)
    light.position.set(bx, by, bz)
    scene.add(light)
    blinkers.push({ sprite: light, phase: Math.random() * Math.PI * 2, rate: 1.5 + Math.random() * 2 })
  }

  if (style === 'concrete') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 12), kit.trim)
    tank.position.set(x + width * 0.2, top + 3.5, z)
    const legs = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.4), kit.shell)
    legs.position.set(x + width * 0.2, top + 1, z)
    scene.add(tank, legs)
    return
  }

  if (style === 'glass' && Math.random() < 0.5) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(width, depth) * 0.35, Math.min(width, depth) * 0.35, 0.4, 24), kit.shell)
    pad.position.set(x, top + 0.2, z)
    scene.add(pad)
    for (let a = 0; a < 6; a++) {
      const angle = (a / 6) * Math.PI * 2
      const r = Math.min(width, depth) * 0.33
      const light = glowSprite(0x7fffb0, 0.9)
      light.position.set(x + Math.cos(angle) * r, top + 0.5, z + Math.sin(angle) * r)
      scene.add(light)
    }
    return
  }

  const spireHeight = 6 + Math.random() * 14
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, Math.min(width, depth) * 0.12, spireHeight, 8), kit.trim)
  spire.position.set(x, top + spireHeight / 2, z)
  scene.add(spire)
  beacon(x, top + spireHeight + 0.3, z)
}

function storefrontMaterial(): THREE.MeshStandardMaterial {
  const paint = (ctx: CanvasRenderingContext2D, w: number, h: number, glow: boolean) => {
    ctx.fillStyle = glow ? '#000' : '#16141c'
    ctx.fillRect(0, 0, w, h)
    const shops = 3
    const shopWidth = w / shops
    for (let i = 0; i < shops; i++) {
      const x = i * shopWidth + 10
      const lit = Math.random() < 0.8
      if (lit) {
        const gradient = ctx.createLinearGradient(0, h * 0.35, 0, h)
        gradient.addColorStop(0, pick(['#ffe1b0', '#d0f0ff', '#ffc0e0']))
        gradient.addColorStop(1, '#402818')
        ctx.fillStyle = gradient
        ctx.fillRect(x, h * 0.38, shopWidth - 20, h * 0.6)
      } else if (!glow) {
        ctx.fillStyle = '#2c2a30'
        ctx.fillRect(x, h * 0.38, shopWidth - 20, h * 0.6)
        ctx.fillStyle = '#1e1c22'
        for (let y = h * 0.38; y < h; y += 5) ctx.fillRect(x, y, shopWidth - 20, 2)
      }
      ctx.fillStyle = css(pick(NEON))
      ctx.globalAlpha = glow ? 0.9 : 1
      ctx.fillRect(x, h * 0.2, shopWidth - 20, h * 0.1)
      ctx.globalAlpha = 1
    }
  }
  const map = canvasTexture(512, 128, (ctx, w, h) => paint(ctx, w, h, false))
  const glowMap = canvasTexture(512, 128, (ctx, w, h) => paint(ctx, w, h, true))
  return new THREE.MeshStandardMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: glowMap,
    emissiveIntensity: 1,
    roughness: 0.4,
    metalness: 0.3,
  })
}

function addSkybridges(scene: THREE.Scene, kit: Kit): void {
  const glass = new THREE.MeshStandardMaterial({
    color: 0x141826,
    metalness: 0.85,
    roughness: 0.12,
    emissive: 0x2a3550,
    emissiveIntensity: 0.25,
  })
  for (const [z, y] of [[-46, 38], [-82, 30]]) {
    const span = 56
    const tube = new THREE.Mesh(new THREE.BoxGeometry(span, 2.6, 3.4), glass)
    tube.position.set(0, y, z)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.4, 4.6), kit.trim)
    rail.position.set(0, y - 1.8, z)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(span, 0.3, 4.6), kit.trim)
    roof.position.set(0, y + 1.75, z)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(span, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x4ff3ff }))
    strip.position.set(0, y - 2.05, z + 2.3)
    scene.add(tube, rail, roof, strip)
    for (let x = -span / 2 + 4; x < span / 2; x += 8) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 4.4), kit.trim)
      rib.position.set(x, y, z)
      scene.add(rib)
    }
  }
}

function addSearchlights(scene: THREE.Scene): THREE.Object3D[] {
  const texture = canvasTexture(
    16,
    128,
    (ctx, w, h) => {
      const gradient = ctx.createLinearGradient(0, h, 0, 0)
      gradient.addColorStop(0, 'rgba(160,210,255,.22)')
      gradient.addColorStop(1, 'rgba(200,220,255,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, w, h)
    },
    false,
  )
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  })
  const length = 160
  const geometry = new THREE.CylinderGeometry(9, 0.6, length, 20, 1, true).translate(0, length / 2, 0)
  const spots: [number, number, number][] = [
    [-70, 60, -160],
    [40, 75, -180],
    [110, 50, -150],
    [-130, 70, -200],
  ]
  return spots.map(([x, y, z]) => {
    const pivot = new THREE.Object3D()
    pivot.position.set(x, y, z)
    pivot.add(new THREE.Mesh(geometry, material))
    scene.add(pivot)
    return pivot
  })
}
