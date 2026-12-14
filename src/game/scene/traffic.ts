import * as THREE from 'three'
import { glowSprite } from './textures'
import type { Animated } from './world'

const WRAP_X = 230
const HIGHWAY = { z: -58, y: 8, width: 7 }

interface Mover {
  object: THREE.Object3D
  speed: number
  blinkers: THREE.Sprite[]
}

const hull = new THREE.MeshStandardMaterial({ color: 0x1a1824, metalness: 0.8, roughness: 0.3 })
const glass = new THREE.MeshStandardMaterial({ color: 0x0a2a3a, metalness: 0.9, roughness: 0.1, emissive: 0x0a3a50 })

export function buildTraffic(scene: THREE.Scene): Animated {
  const movers: Mover[] = []

  for (let i = 0; i < 12; i++) {
    const direction = Math.random() < 0.5 ? -1 : 1
    const car = flyingCar(direction)
    car.object.position.set((Math.random() - 0.5) * WRAP_X * 2, 18 + Math.random() * 42, -60 - Math.random() * 110)
    car.speed = direction * (8 + Math.random() * 16)
    scene.add(car.object)
    movers.push(car)
  }

  buildHighway(scene)
  const train = buildTrain()
  train.object.position.set(0, HIGHWAY.y + 1.7, HIGHWAY.z - HIGHWAY.width * 0.18)
  train.speed = 24
  scene.add(train.object)
  movers.push(train)
  for (let i = 0; i < 7; i++) {
    const direction = i % 2 ? 1 : -1
    const bike = hoverBike(direction)
    bike.object.position.set(
      (Math.random() - 0.5) * WRAP_X * 2,
      HIGHWAY.y + 0.9,
      HIGHWAY.z + direction * HIGHWAY.width * 0.22,
    )
    bike.speed = direction * (32 + Math.random() * 18)
    scene.add(bike.object)
    movers.push(bike)
  }

  return {
    update(dt, time) {
      for (const mover of movers) {
        mover.object.position.x += mover.speed * dt
        if (mover.object.position.x > WRAP_X) mover.object.position.x = -WRAP_X
        if (mover.object.position.x < -WRAP_X) mover.object.position.x = WRAP_X
        const on = Math.sin(time * 6 + mover.object.id) > 0.5
        for (const blinker of mover.blinkers) blinker.material.opacity = on ? 1 : 0.15
      }
    },
  }
}

function flyingCar(direction: number): Mover {
  const car = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 1.5), hull)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.2), glass)
  cabin.position.set(-0.2, 0.55, 0)
  const fins = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 2.4), hull)
  fins.position.set(-1.3, 0, 0)
  car.add(body, cabin, fins)

  const front = 1.75
  for (const z of [-0.45, 0.45]) {
    const headlight = glowSprite(0xf4f8ff, 1.6)
    headlight.position.set(front, 0, z)
    const taillight = glowSprite(0xff2a3c, 0.9)
    taillight.position.set(-front, 0, z)
    car.add(headlight, taillight)
  }
  for (const z of [-0.4, 0.4]) {
    const thruster = glowSprite(0x7fc8ff, 1)
    thruster.scale.set(5, 0.4, 1)
    thruster.position.set(-front - 2.4, 0.05, z)
    car.add(thruster)
  }
  const underglow = glowSprite(Math.random() < 0.5 ? 0x4ff3ff : 0x8a7dff, 3)
  underglow.position.y = -0.5
  const beacon = glowSprite(0xff2a3c, 1.2)
  beacon.position.set(0, 0.9, 0)
  car.add(underglow, beacon)
  if (direction < 0) car.rotation.y = Math.PI
  return { object: car, speed: 0, blinkers: [beacon] }
}

function hoverBike(direction: number): Mover {
  const bike = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.35, 0.5), hull)
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.45), glass)
  rider.position.set(-0.2 * direction, 0.5, 0)
  const color = direction > 0 ? 0xff3fa8 : 0x4ff3ff
  const headlight = glowSprite(0xffffff, 1.4)
  headlight.position.set(1.05 * direction, 0, 0)
  const trail = glowSprite(color, 1)
  trail.scale.set(7, 0.35, 1)
  trail.position.set(-4 * direction, 0, 0)
  const underglow = glowSprite(color, 1.8)
  underglow.position.y = -0.35
  bike.add(body, rider, headlight, trail, underglow)
  return { object: bike, speed: 0, blinkers: [] }
}

function buildTrain(): Mover {
  const train = new THREE.Group()
  const shell = new THREE.MeshStandardMaterial({ color: 0xd0d4de, metalness: 0.7, roughness: 0.25 })
  const windows = new THREE.MeshBasicMaterial({ color: 0xffe2b0 })
  const carLength = 16
  for (let i = 0; i < 4; i++) {
    const x = -i * (carLength + 0.8)
    const body = new THREE.Mesh(new THREE.BoxGeometry(carLength, 2.6, 2.6), shell)
    body.position.x = x
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(carLength - 1.5, 0.7, 0.05), windows)
      band.position.set(x, 0.35, side * 1.31)
      train.add(band)
    }
    train.add(body)
  }
  const nose = glowSprite(0xffffff, 2.5)
  nose.position.set(carLength / 2 + 0.3, 0, 0)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(carLength * 4 + 2.4, 0.12, 2.65), new THREE.MeshBasicMaterial({ color: 0x4ff3ff }))
  stripe.position.set(-1.5 * (carLength + 0.8), -0.9, 0)
  train.add(nose, stripe)
  return { object: train, speed: 0, blinkers: [] }
}

function buildHighway(scene: THREE.Scene): void {
  const concrete = new THREE.MeshStandardMaterial({ color: 0x1c1a24, roughness: 0.7, metalness: 0.3 })
  const deck = new THREE.Mesh(new THREE.BoxGeometry(WRAP_X * 2, 0.8, HIGHWAY.width), concrete)
  deck.position.set(0, HIGHWAY.y, HIGHWAY.z)
  deck.receiveShadow = true
  scene.add(deck)

  const edgeColors = [0x4ff3ff, 0xff3fa8]
  edgeColors.forEach((color, i) => {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(WRAP_X * 2, 0.12, 0.12),
      new THREE.MeshBasicMaterial({ color }),
    )
    edge.position.set(0, HIGHWAY.y + 0.5, HIGHWAY.z + (i ? 1 : -1) * (HIGHWAY.width / 2))
    scene.add(edge)
  })

  for (let x = -WRAP_X; x <= WRAP_X; x += 24) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, HIGHWAY.y, 1.4), concrete)
    pillar.position.set(x, HIGHWAY.y / 2, HIGHWAY.z)
    scene.add(pillar)
  }
}
