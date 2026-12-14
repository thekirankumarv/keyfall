import * as THREE from 'three'
import { glowSprite } from './textures'

interface Fading {
  object: THREE.Mesh | THREE.Sprite
  life: number
  duration: number
  growTo?: number
  strength: number
}

interface Rocket {
  head: THREE.Sprite
  from: THREE.Vector3
  to: THREE.Vector3
  elapsed: number
  duration: number
  trailTimer: number
  onArrive(): void
}

interface Spark {
  sprite: THREE.Sprite
  velocity: THREE.Vector3
  life: number
}

const GRAVITY = 14
const BOUNCE = new THREE.Vector3(0.6, -0.3, 0.6)
const TRAIL_INTERVAL = 0.03
const tracerGeometry = new THREE.BoxGeometry(0.035, 0.035, 1)

export class Effects {
  private fading: Fading[] = []
  private sparks: Spark[] = []
  private rockets: Rocket[] = []
  private readonly light = new THREE.PointLight(0xff7a3a, 0, 30, 2)

  constructor(private readonly scene: THREE.Scene) {
    scene.add(this.light)
  }

  tracer(from: THREE.Vector3, to: THREE.Vector3, color = 0xffe08a, impact = true, strength = 1): void {
    const beam = new THREE.Mesh(
      tracerGeometry,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    beam.scale.z = from.distanceTo(to)
    beam.position.copy(from).lerp(to, 0.5)
    beam.lookAt(to)
    this.addFading(beam, 0.07, undefined, strength)

    if (!impact) return
    const spark = glowSprite(color, 0.9)
    spark.position.copy(to)
    this.addFading(spark, 0.14)
  }

  rocket(from: THREE.Vector3, to: THREE.Vector3, duration: number, onArrive: () => void): void {
    const head = glowSprite(0xffb060, 0.8)
    head.position.copy(from)
    this.scene.add(head)
    this.rockets.push({ head, from: from.clone(), to: to.clone(), elapsed: 0, duration, trailTimer: 0, onArrive })
  }

  explosion(at: THREE.Vector3, heavy: boolean): void {
    for (let i = 0; i < (heavy ? 34 : 16); i++) {
      const sprite = glowSprite(Math.random() < 0.5 ? 0xffb060 : 0xff6a30, 0.22 + Math.random() * 0.2)
      sprite.position.copy(at)
      this.scene.add(sprite)
      this.sparks.push({
        sprite,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 6, (Math.random() - 0.5) * 8),
        life: 0.5 + Math.random() * 0.6,
      })
    }
    const fireball = glowSprite(0xff7a3a, 1)
    fireball.position.copy(at)
    this.addFading(fireball, 0.5, heavy ? 9 : 6)
    const core = glowSprite(0xfff0c0, 1)
    core.position.copy(at)
    this.addFading(core, 0.18, 4)
    this.light.position.copy(at)
    this.light.intensity = heavy ? 260 : 170
  }

  update(dt: number): void {
    this.fading = this.fading.filter((f) => {
      f.life -= dt
      const k = Math.max(0, f.life / f.duration)
      const material = f.object.material as THREE.Material
      material.opacity = k * f.strength
      if (f.growTo) f.object.scale.setScalar(f.growTo * (1.2 - k * 0.8))
      if (f.life > 0) return true
      this.scene.remove(f.object)
      material.dispose()
      return false
    })

    this.sparks = this.sparks.filter((s) => {
      s.life -= dt
      s.velocity.y -= GRAVITY * dt
      s.sprite.position.addScaledVector(s.velocity, dt)
      if (s.sprite.position.y < 0.05) {
        s.sprite.position.y = 0.05
        s.velocity.multiply(BOUNCE)
      }
      s.sprite.material.opacity = Math.min(1, s.life * 2.5)
      if (s.life > 0) return true
      this.scene.remove(s.sprite)
      s.sprite.material.dispose()
      return false
    })

    this.rockets = this.rockets.filter((r) => {
      r.elapsed += dt
      const t = Math.min(1, r.elapsed / r.duration)
      r.head.position.lerpVectors(r.from, r.to, t * t)
      r.trailTimer -= dt
      if (r.trailTimer <= 0) {
        r.trailTimer = TRAIL_INTERVAL
        const smoke = glowSprite(0xff8a50, 0.5)
        smoke.position.copy(r.head.position)
        this.addFading(smoke, 0.4, 1.8)
      }
      if (t < 1) return true
      this.scene.remove(r.head)
      r.head.material.dispose()
      this.explosion(r.to, true)
      r.onArrive()
      return false
    })

    this.light.intensity = Math.max(0, this.light.intensity - dt * 900)
  }

  clear(): void {
    this.fading.forEach((f) => {
      this.scene.remove(f.object)
      ;(f.object.material as THREE.Material).dispose()
    })
    this.sparks.forEach((s) => {
      this.scene.remove(s.sprite)
      s.sprite.material.dispose()
    })
    this.rockets.forEach((r) => {
      this.scene.remove(r.head)
      r.head.material.dispose()
    })
    this.fading = []
    this.sparks = []
    this.rockets = []
    this.light.intensity = 0
  }

  private addFading(object: THREE.Mesh | THREE.Sprite, duration: number, growTo?: number, strength = 1): void {
    this.scene.add(object)
    this.fading.push({ object, life: duration, duration, growTo, strength })
  }
}
