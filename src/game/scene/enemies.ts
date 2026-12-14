import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import type { EnemySpec } from '../enemyTypes'
import type { TypingTarget } from '../typing'
import { buildGun, disposeGun, type Gun } from './guns'

type Clip = 'Idle' | 'Walk' | 'Run'
export type Stance = 'idle' | 'advance' | 'aim'

const RUN_THRESHOLD = 2.2
const HIT_FLASH = 0.12
const FALL_TIME = 0.45
const SINK_AFTER = 1.4
const REMOVE_AFTER = 2.6
const LABEL_HEIGHT = 2.3
const HAND_BONE = 'mixamorigRightHand'
const GUN_SCALE = 130
const RIM_COLOR = new THREE.Color(0x7fe8ff)
const RIM_STRENGTH = 0.4
const HIT_GLOW = new THREE.Color(0xff3020)
const VISOR_GLOW = new THREE.Color(0xff2a3c)
const ringGeometry = new THREE.RingGeometry(0.55, 0.68, 40).rotateX(-Math.PI / 2)
const projected = new THREE.Vector3()
const gunPosition = new THREE.Vector3()
const lookPoint = new THREE.Vector3()

export interface ScreenLabel {
  x: number
  y: number
  scale: number
  width: number
  height: number
}

export class Enemy implements TypingTarget {
  typed = 0
  readonly root = new THREE.Group()
  private readonly body = new THREE.Group()
  private readonly materials: THREE.MeshStandardMaterial[] = []
  private readonly visor: THREE.MeshStandardMaterial[] = []
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private readonly mixer: THREE.AnimationMixer
  private readonly actions: Record<Clip, THREE.AnimationAction>
  private current: THREE.AnimationAction | null = null
  private hitFlash = 0
  private deadFor = -1
  private renderedLabel = ''
  private readonly gun: Gun
  private readonly skeletons: THREE.Skeleton[] = []
  private labelSize: { width: number; height: number } | null = null
  private readonly badge = document.createElement('span')
  private readonly charge = document.createElement('span')
  private readonly chargeFill = document.createElement('i')
  readonly holdDistance: number
  aimLeft = 0
  fireCooldown = 0.4 + Math.random()

  constructor(
    readonly id: number,
    readonly word: string,
    readonly spec: EnemySpec,
    readonly speed: number,
    readonly label: HTMLDivElement,
    model: THREE.Object3D,
    clips: Record<Clip, THREE.AnimationClip>,
  ) {
    model.rotation.y = Math.PI
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      if (node instanceof THREE.SkinnedMesh) this.skeletons.push(node.skeleton)
      const material = (node.material as THREE.MeshStandardMaterial).clone()
      material.fog = false
      material.envMapIntensity = 0.15
      node.material = material
      node.castShadow = true
      node.frustumCulled = false
      if (node.name.toLowerCase().includes('visor')) {
        material.emissive = VISOR_GLOW.clone()
        material.emissiveIntensity = 1.2
        this.visor.push(material)
        return
      }
      material.emissive = HIT_GLOW.clone()
      material.emissiveIntensity = 0
      addRimLight(material)
      this.materials.push(material)
    })
    this.body.add(model)
    this.root.scale.setScalar(spec.scale)

    const gun = buildGun(spec.gun)
    gun.group.scale.setScalar(GUN_SCALE)
    gun.group.rotation.x = Math.PI / 2
    gun.group.position.set(0, 6, 3)
    ;(model.getObjectByName(HAND_BONE) ?? this.body).add(gun.group)
    this.gun = gun
    const [near, far] = spec.holdRange
    this.holdDistance = near + Math.random() * (far - near)
    this.charge.className = 'label-charge'
    this.charge.append(this.chargeFill)

    this.badge.className = 'label-badge'
    this.badge.textContent = spec.badge
    label.classList.add(`is-${spec.kind}`)
    this.ring = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x4ff3ff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    this.ring.position.y = 0.03
    this.ring.visible = false
    this.root.add(this.body, this.ring)

    this.mixer = new THREE.AnimationMixer(model)
    this.actions = {
      Idle: this.mixer.clipAction(clips.Idle),
      Walk: this.mixer.clipAction(clips.Walk),
      Run: this.mixer.clipAction(clips.Run),
    }
    this.renderLabel()
  }

  get distance(): number {
    return Math.hypot(this.root.position.x, this.root.position.z)
  }

  get ranged(): boolean {
    return this.spec.behavior === 'ranged'
  }

  setCharge(fraction: number | null): void {
    const aiming = fraction !== null
    this.label.classList.toggle('is-aiming', aiming)
    if (!aiming) {
      if (this.charge.isConnected) {
        this.charge.remove()
        this.labelSize = null
      }
      return
    }
    if (!this.charge.isConnected) {
      this.label.append(this.charge)
      this.labelSize = null
    }
    this.chargeFill.style.width = `${Math.round(fraction * 100)}%`
  }

  aimAt(point: THREE.Vector3): void {
    if (!this.ranged) return
    this.gun.group.getWorldPosition(gunPosition)
    this.gun.group.lookAt(lookPoint.copy(gunPosition).multiplyScalar(2).sub(point))
  }

  muzzlePosition(target: THREE.Vector3): THREE.Vector3 {
    return this.gun.muzzle.getWorldPosition(target)
  }

  get dying(): boolean {
    return this.deadFor >= 0
  }

  setLocked(locked: boolean): void {
    this.ring.visible = locked
    this.label.classList.toggle('is-locked', locked)
  }

  advanceTyping(): void {
    this.typed++
    this.hitFlash = HIT_FLASH
    this.renderLabel()
  }

  knockback(amount: number): void {
    const away = projected.copy(this.root.position).setY(0).normalize().multiplyScalar(amount)
    this.root.position.add(away)
  }

  kill(): void {
    this.deadFor = 0
    this.setLocked(false)
    this.label.remove()
  }

  /** Returns false once the enemy should be removed from the scene. */
  update(dt: number, time: number, stance: Stance): boolean {
    if (this.dying) return this.updateDeath(dt)
    if (stance !== 'advance') this.play('Idle', 1)
    else if (this.ranged || this.speed < RUN_THRESHOLD) this.play('Walk', Math.max(0.6, this.speed / 1.5))
    else this.play('Run', this.speed / 3.2)
    this.mixer.update(dt)
    this.hitFlash = Math.max(0, this.hitFlash - dt)
    this.setGlow(this.hitFlash > 0)
    if (this.ring.visible) this.ring.material.opacity = 0.6 + Math.sin(time * 12) * 0.3
    return true
  }

  faceTowards(point: THREE.Vector3): void {
    this.root.lookAt(point.x, 0, point.z)
  }

  hideLabel(): void {
    this.label.style.display = 'none'
  }

  /** Projects the label anchor to screen space, or returns null when it is behind the camera. */
  projectLabel(camera: THREE.Camera, width: number, height: number): ScreenLabel | null {
    projected.copy(this.root.position).setY(LABEL_HEIGHT).project(camera)
    if (projected.z > 1) return null
    if (!this.labelSize) {
      this.label.style.display = ''
      this.labelSize = { width: this.label.offsetWidth, height: this.label.offsetHeight }
    }
    const scale = THREE.MathUtils.clamp(22 / this.distance, 0.7, 1.15)
    return {
      x: ((projected.x + 1) / 2) * width,
      y: ((1 - projected.y) / 2) * height,
      scale,
      width: this.labelSize.width * scale,
      height: this.labelSize.height * scale,
    }
  }

  showLabel(x: number, y: number, scale: number, near: boolean): void {
    this.label.style.display = ''
    this.label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${scale})`
    this.label.style.zIndex = this.ring.visible ? '999' : String(Math.round(200 - this.distance))
    this.label.classList.toggle('is-near', near)
  }

  dispose(): void {
    this.label.remove()
    this.mixer.stopAllAction()
    this.materials.forEach((m) => m.dispose())
    this.visor.forEach((m) => m.dispose())
    this.skeletons.forEach((skeleton) => skeleton.dispose())
    disposeGun(this.gun)
    this.ring.material.dispose()
    this.root.removeFromParent()
  }

  private updateDeath(dt: number): boolean {
    this.deadFor += dt
    if (this.current) this.current.timeScale = Math.max(0, 1 - this.deadFor * 4)
    this.mixer.update(dt)
    const fall = Math.min(1, this.deadFor / FALL_TIME)
    this.body.rotation.x = -(fall ** 2) * (Math.PI / 2)
    this.body.position.z = -fall * 0.4
    this.setGlow(this.deadFor < 0.15)
    if (this.deadFor > SINK_AFTER) this.root.position.y -= dt * 0.8
    return this.deadFor < REMOVE_AFTER
  }

  private play(clip: Clip, timeScale: number): void {
    const action = this.actions[clip]
    if (this.current !== action) {
      action.reset().play()
      action.time = Math.random() * action.getClip().duration
      if (this.current) this.current.crossFadeTo(action, 0.25, false)
      this.current = action
    }
    action.timeScale = timeScale
  }

  private setGlow(hit: boolean): void {
    for (const material of this.materials) {
      material.emissiveIntensity = hit ? 1.4 : 0
    }
  }

  private renderLabel(): void {
    const key = `${this.typed}`
    if (key === this.renderedLabel) return
    this.renderedLabel = key
    const done = document.createElement('span')
    done.className = 'label-done'
    done.textContent = this.word.slice(0, this.typed)
    this.label.replaceChildren(this.badge, done, this.word.slice(this.typed))
    if (this.label.classList.contains('is-aiming')) this.label.append(this.charge)
    this.labelSize = null
  }
}

function addRimLight(material: THREE.MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rimColor = { value: RIM_COLOR }
    shader.uniforms.rimStrength = { value: RIM_STRENGTH }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimStrength;')
      .replace(
        '#include <emissivemap_fragment>',
        [
          '#include <emissivemap_fragment>',
          'float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);',
          'totalEmissiveRadiance += rimColor * rim * rimStrength;',
        ].join('\n'),
      )
  }
  material.customProgramCacheKey = () => 'enemy-rim'
}

export class EnemyFactory {
  private constructor(
    private readonly model: THREE.Object3D,
    private readonly clips: Record<Clip, THREE.AnimationClip>,
  ) {}

  static async load(url: string, onProgress?: (fraction: number | null) => void): Promise<EnemyFactory> {
    const gltf = await new GLTFLoader().loadAsync(url, (event) => {
      onProgress?.(event.total ? event.loaded / event.total : null)
    })
    const find = (name: Clip): THREE.AnimationClip => {
      const clip = gltf.animations.find((a) => a.name === name)
      if (!clip) throw new Error(`Enemy model is missing the "${name}" animation`)
      return clip
    }
    return new EnemyFactory(gltf.scene, { Idle: find('Idle'), Walk: find('Walk'), Run: find('Run') })
  }

  create(id: number, word: string, spec: EnemySpec, speed: number, label: HTMLDivElement): Enemy {
    return new Enemy(id, word, spec, speed, label, cloneSkinned(this.model), this.clips)
  }
}
