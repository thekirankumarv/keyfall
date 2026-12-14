import * as THREE from 'three'
import { buildCity } from './city'
import { canvasTexture } from './textures'
import { buildTraffic } from './traffic'

export interface Animated {
  update(dt: number, time: number): void
}

export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene()
  room.background = new THREE.Color(0x0a0716)
  const panels: [number, THREE.Vector3Tuple, THREE.Vector3Tuple][] = [
    [0x4ff3ff, [-20, 8, -10], [2, 16, 30]],
    [0x6a5bff, [20, 12, -20], [2, 10, 20]],
    [0xffb347, [0, 30, -30], [40, 2, 10]],
    [0x3a2a6a, [0, -10, 0], [80, 2, 80]],
  ]
  for (const [color, position, size] of panels) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color }))
    panel.position.set(...position)
    room.add(panel)
  }
  const generator = new THREE.PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.04)
  generator.dispose()
  return target.texture
}

export function buildWorld(scene: THREE.Scene): Animated {
  scene.fog = new THREE.FogExp2(0x160c26, 0.012)
  addSky(scene)
  addGround(scene)
  addLights(scene)
  const parts = [buildCity(scene), buildTraffic(scene), addRain(scene), addSteam(scene)]
  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time)
    },
  }
}

function addSky(scene: THREE.Scene): void {
  const stops: [number, string][] = [
    [0, '#020208'],
    [0.32, '#0b0820'],
    [0.44, '#2a1040'],
    [0.495, '#a0306a'],
    [0.51, '#ff5fa0'],
    [0.53, '#2a0f30'],
    [1, '#07050c'],
  ]
  const texture = canvasTexture(4, 512, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h)
    stops.forEach(([at, color]) => gradient.addColorStop(at, color))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
  })
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(320, 32, 24),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false }),
    ),
  )
}

function addGround(scene: THREE.Scene): void {
  const texture = canvasTexture(512, 512, (ctx, size) => {
    ctx.fillStyle = '#100c18'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${40 + Math.random() * 40},${30 + Math.random() * 30},${60 + Math.random() * 50},${Math.random() * 0.14})`
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2)
    }
    ctx.strokeStyle = 'rgba(255,255,255,.05)'
    ctx.lineWidth = 3
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath()
      ctx.moveTo(0, (i * size) / 4)
      ctx.lineTo(size, (i * size) / 4)
      ctx.stroke()
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(40, 40)
  texture.anisotropy = 8
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45, metalness: 0.3, envMapIntensity: 0.12 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const lane = new THREE.MeshBasicMaterial({ color: 0x4ff3ff, transparent: true, opacity: 0.35 })
  for (const x of [-4.5, 4.5]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 90), lane)
    line.rotation.x = -Math.PI / 2
    line.position.set(x, 0.01, -45)
    scene.add(line)
  }

  const puddleColors = [0x4ff3ff, 0xffb347, 0x8a7dff]
  for (let i = 0; i < 14; i++) {
    const puddle = new THREE.Mesh(
      new THREE.PlaneGeometry(1 + Math.random() * 2, 4 + Math.random() * 6),
      new THREE.MeshBasicMaterial({
        color: puddleColors[i % puddleColors.length],
        transparent: true,
        opacity: 0.06 + Math.random() * 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    puddle.rotation.x = -Math.PI / 2
    puddle.position.set((Math.random() - 0.5) * 34, 0.015, -8 - Math.random() * 50)
    scene.add(puddle)
  }
}

function addLights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0x6a5bff, 0x150a20, 1.4))
  const moon = new THREE.DirectionalLight(0x9fb4ff, 1.8)
  moon.position.set(-30, 40, -40)
  moon.castShadow = true
  moon.shadow.mapSize.set(1024, 1024)
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 160 })
  scene.add(moon)

  const key = new THREE.DirectionalLight(0xffa070, 2.4)
  key.position.set(-20, 18, 25)
  const rim = new THREE.DirectionalLight(0x4ff3ff, 1.1)
  rim.position.set(20, 10, 20)
  scene.add(key, rim)

  const neon: [number, THREE.Vector3Tuple][] = [
    [0x4ff3ff, [12, 7, -24]],
    [0xffb347, [-12, 8, -40]],
  ]
  for (const [color, position] of neon) {
    const light = new THREE.PointLight(color, 45, 36, 1.8)
    light.position.set(...position)
    scene.add(light)
  }
}

function addRain(scene: THREE.Scene): Animated {
  const count = 2200
  const spread = { x: 60, y: 30, z: 70 }
  const positions = new Float32Array(count * 6)
  const reset = (i: number, y = Math.random() * spread.y) => {
    const x = (Math.random() - 0.5) * spread.x
    const z = 4 - Math.random() * spread.z
    positions.set([x, y, z, x + 0.05, y + 0.7, z], i * 6)
  }
  for (let i = 0; i < count; i++) reset(i)
  const geometry = new THREE.BufferGeometry()
  const attribute = new THREE.BufferAttribute(positions, 3)
  geometry.setAttribute('position', attribute)
  scene.add(
    new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.16, depthWrite: false }),
    ),
  )
  return {
    update(dt) {
      const fall = dt * 22
      for (let i = 0; i < count; i++) {
        const base = i * 6
        positions[base + 1] -= fall
        positions[base + 4] -= fall
        positions[base] -= fall * 0.05
        positions[base + 3] -= fall * 0.05
        if (positions[base + 1] < 0) reset(i, spread.y)
      }
      attribute.needsUpdate = true
    },
  }
}

function addSteam(scene: THREE.Scene): Animated {
  const texture = canvasTexture(
    64,
    64,
    (ctx, size) => {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,255,255,.5)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, size, size)
    },
    false,
  )
  const vents = [new THREE.Vector3(-7, 0, -18), new THREE.Vector3(8, 0, -30), new THREE.Vector3(-9, 0, -46)]
  const lifetime = 3
  const puffs = Array.from({ length: vents.length * 10 }, (_, i) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, color: 0xc8b8ff, transparent: true, depthWrite: false, opacity: 0 }),
    )
    scene.add(sprite)
    return { sprite, vent: vents[i % vents.length], age: Math.random() * lifetime }
  })
  return {
    update(dt) {
      for (const puff of puffs) {
        puff.age = (puff.age + dt) % lifetime
        const k = puff.age / lifetime
        puff.sprite.position.set(puff.vent.x + Math.sin(puff.age * 2) * 0.3, k * 5, puff.vent.z)
        puff.sprite.scale.setScalar(0.8 + k * 3)
        puff.sprite.material.opacity = Math.sin(k * Math.PI) * 0.35
      }
    },
  }
}
