import * as THREE from 'three'
import type { GunModel } from '../arsenal'

export interface Gun {
  group: THREE.Group
  muzzle: THREE.Object3D
}

interface Part {
  size: [number, number, number]
  at: [number, number, number]
  material: 'body' | 'dark' | 'accent' | 'wood' | 'blade'
  round?: boolean
  tilt?: number
}

const materials = {
  body: new THREE.MeshStandardMaterial({ color: 0x4a4f5e, metalness: 0.45, roughness: 0.4 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x23252d, metalness: 0.5, roughness: 0.45 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4a2f, metalness: 0.1, roughness: 0.7 }),
  blade: new THREE.MeshStandardMaterial({ color: 0xd8dde8, metalness: 0.9, roughness: 0.15, emissive: 0x334455 }),
}

const accents = new Map<number, THREE.MeshBasicMaterial>()
function accent(color: number): THREE.MeshBasicMaterial {
  let material = accents.get(color)
  if (!material) {
    material = new THREE.MeshBasicMaterial({ color })
    accents.set(color, material)
  }
  return material
}

function rail(y: number, from: number, to: number): Part[] {
  const parts: Part[] = []
  for (let z = from; z <= to; z += 0.045) parts.push({ size: [0.05, 0.014, 0.028], at: [0, y, z], material: 'dark' })
  return parts
}

function optic(y: number, z: number): Part[] {
  return [
    { size: [0.024, 0.04, 0.03], at: [0, y - 0.04, z], material: 'dark' },
    { size: [0.055, 0.15, 0.055], at: [0, y, z], material: 'dark', round: true },
    { size: [0.045, 0.006, 0.045], at: [0, y, z - 0.078], material: 'accent', round: true },
  ]
}

const BLUEPRINTS: Record<GunModel, { parts: Part[]; muzzle: number; accent: number }> = {
  carbine: {
    accent: 0x4ff3ff,
    muzzle: -0.65,
    parts: [
      { size: [0.11, 0.13, 0.55], at: [0, 0, 0], material: 'body' },
      { size: [0.025, 0.4, 0.025], at: [0, 0.02, -0.42], material: 'dark', round: true },
      { size: [0.05, 0.07, 0.12], at: [0, 0.1, -0.05], material: 'dark' },
      { size: [0.09, 0.2, 0.08], at: [0, -0.15, 0.12], material: 'dark', tilt: 0.3 },
      { size: [0.08, 0.16, 0.07], at: [0, -0.13, -0.1], material: 'dark', tilt: -0.15 },
      { size: [0.115, 0.015, 0.4], at: [0, -0.02, -0.05], material: 'accent' },
      { size: [0.095, 0.095, 0.24], at: [0, 0.005, -0.37], material: 'dark' },
      { size: [0.04, 0.07, 0.04], at: [0, 0.02, -0.63], material: 'dark', round: true },
      { size: [0.06, 0.1, 0.24], at: [0, -0.015, 0.38], material: 'dark' },
      { size: [0.07, 0.13, 0.03], at: [0, -0.02, 0.5], material: 'body' },
      { size: [0.02, 0.02, 0.05], at: [0.065, 0.035, 0.12], material: 'body' },
      ...rail(0.072, -0.3, 0.16),
      ...optic(0.13, -0.02),
    ],
  },
  smg: {
    accent: 0x7fffb0,
    muzzle: -0.42,
    parts: [
      { size: [0.1, 0.14, 0.36], at: [0, 0, 0], material: 'body' },
      { size: [0.04, 0.2, 0.04], at: [0, 0.01, -0.27], material: 'dark', round: true },
      { size: [0.07, 0.24, 0.06], at: [0, -0.18, -0.04], material: 'dark' },
      { size: [0.08, 0.18, 0.07], at: [0, -0.14, 0.13], material: 'dark', tilt: 0.3 },
      { size: [0.105, 0.015, 0.3], at: [0, 0.03, 0], material: 'accent' },
      { size: [0.05, 0.08, 0.05], at: [0, 0.01, -0.39], material: 'dark', round: true },
      { size: [0.03, 0.03, 0.2], at: [0.03, -0.02, 0.28], material: 'dark' },
      { size: [0.03, 0.03, 0.2], at: [-0.03, -0.02, 0.28], material: 'dark' },
      { size: [0.08, 0.1, 0.025], at: [0, -0.02, 0.39], material: 'body' },
      { size: [0.03, 0.05, 0.03], at: [0, 0.1, -0.12], material: 'dark' },
      ...rail(0.078, -0.12, 0.12),
    ],
  },
  shotgun: {
    accent: 0xffa060,
    muzzle: -0.78,
    parts: [
      { size: [0.12, 0.13, 0.45], at: [0, 0, 0.05], material: 'body' },
      { size: [0.045, 0.6, 0.045], at: [0, 0.03, -0.45], material: 'dark', round: true },
      { size: [0.04, 0.5, 0.04], at: [0, -0.04, -0.4], material: 'dark', round: true },
      { size: [0.09, 0.08, 0.2], at: [0, -0.05, -0.35], material: 'wood' },
      { size: [0.09, 0.18, 0.1], at: [0, -0.13, 0.18], material: 'wood', tilt: 0.35 },
      { size: [0.125, 0.015, 0.2], at: [0, 0.07, 0], material: 'accent' },
      { size: [0.08, 0.12, 0.26], at: [0, -0.03, 0.4], material: 'wood' },
      { size: [0.085, 0.14, 0.03], at: [0, -0.04, 0.54], material: 'dark' },
      { size: [0.06, 0.05, 0.07], at: [0, 0.03, -0.74], material: 'dark', round: true },
      { size: [0.012, 0.025, 0.012], at: [0, 0.07, -0.7], material: 'accent' },
      { size: [0.03, 0.04, 0.12], at: [0.07, 0.0, 0.02], material: 'dark' },
    ],
  },
  rail: {
    accent: 0x8a7dff,
    muzzle: -0.8,
    parts: [
      { size: [0.12, 0.15, 0.6], at: [0, 0, 0], material: 'body' },
      { size: [0.03, 0.06, 0.55], at: [0.04, 0.01, -0.5], material: 'dark' },
      { size: [0.03, 0.06, 0.55], at: [-0.04, 0.01, -0.5], material: 'dark' },
      { size: [0.02, 0.02, 0.5], at: [0, 0.01, -0.5], material: 'accent' },
      { size: [0.06, 0.08, 0.2], at: [0, 0.12, -0.02], material: 'dark' },
      { size: [0.09, 0.2, 0.08], at: [0, -0.16, 0.14], material: 'dark', tilt: 0.3 },
      { size: [0.125, 0.02, 0.5], at: [0, -0.04, 0], material: 'accent' },
      { size: [0.1, 0.1, 0.03], at: [0, 0.01, -0.3], material: 'body' },
      { size: [0.1, 0.1, 0.03], at: [0, 0.01, -0.5], material: 'body' },
      { size: [0.1, 0.1, 0.03], at: [0, 0.01, -0.7], material: 'body' },
      { size: [0.07, 0.12, 0.26], at: [0, -0.02, 0.4], material: 'dark' },
      { size: [0.05, 0.1, 0.12], at: [0, -0.12, -0.12], material: 'accent' },
      ...optic(0.17, -0.02),
    ],
  },
  rifle: {
    accent: 0xff3d5a,
    muzzle: -0.7,
    parts: [
      { size: [0.08, 0.12, 0.6], at: [0, 0, 0], material: 'dark' },
      { size: [0.025, 0.35, 0.025], at: [0, 0.02, -0.45], material: 'dark', round: true },
      { size: [0.06, 0.18, 0.06], at: [0, -0.14, -0.08], material: 'dark', tilt: -0.2 },
      { size: [0.085, 0.012, 0.3], at: [0, 0.065, -0.05], material: 'accent' },
    ],
  },
  knife: {
    accent: 0x4ff3ff,
    muzzle: -0.3,
    parts: [
      { size: [0.035, 0.05, 0.13], at: [0, 0, 0.04], material: 'dark' },
      { size: [0.06, 0.02, 0.02], at: [0, 0, -0.03], material: 'body' },
      { size: [0.008, 0.045, 0.28], at: [0, 0.005, -0.17], material: 'blade' },
      { size: [0.01, 0.006, 0.26], at: [0, 0.03, -0.16], material: 'accent' },
    ],
  },
  launcher: {
    accent: 0xff7040,
    muzzle: -0.7,
    parts: [
      { size: [0.16, 1.1, 0.16], at: [0, 0, -0.15], material: 'body', round: true },
      { size: [0.22, 0.14, 0.22], at: [0, 0, -0.68], material: 'dark', round: true },
      { size: [0.07, 0.16, 0.08], at: [0, -0.15, 0], material: 'dark' },
      { size: [0.165, 0.04, 0.165], at: [0, 0, 0.3], material: 'accent', round: true },
    ],
  },
}

export function buildGun(model: GunModel): Gun {
  const blueprint = BLUEPRINTS[model]
  const group = new THREE.Group()
  for (const part of blueprint.parts) {
    const [x, y, z] = part.size
    const geometry = part.round
      ? new THREE.CylinderGeometry(x / 2, x / 2, y, 14).rotateX(Math.PI / 2)
      : new THREE.BoxGeometry(x, y, z)
    const material = part.material === 'accent' ? accent(blueprint.accent) : materials[part.material]
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...part.at)
    if (part.tilt) mesh.rotation.x = part.tilt
    mesh.castShadow = true
    group.add(mesh)
  }
  const muzzle = new THREE.Object3D()
  muzzle.position.set(0, 0.02, blueprint.muzzle)
  group.add(muzzle)
  return { group, muzzle }
}

export function disposeGun(gun: Gun): void {
  gun.group.traverse((node) => {
    if (node instanceof THREE.Mesh) node.geometry.dispose()
  })
  gun.group.removeFromParent()
}
