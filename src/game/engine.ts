import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { Sound } from '../audio/sound'
import { WEAPONS, type WeaponId } from './arsenal'
import { ENEMIES, pickEnemyKind, type EnemySpec } from './enemyTypes'
import type { RunResult } from './records'
import { EnemyFactory, type Enemy, type ScreenLabel, type Stance } from './scene/enemies'
import { declutter } from './labelLayout'
import { Effects } from './scene/effects'
import { Weapon } from './scene/weapon'
import { buildWorld, createEnvironment, type Animated } from './scene/world'
import { Session } from './session'
import { TIERS, capacity, enemySpeed, spawnInterval, type TierId } from './tiers'
import { nextChars, resolveKey, type KeyOutcome } from './typing'
import { WORDS, pickWord } from './words'

export interface HudState {
  score: number
  combo: number
  multiplier: number
  wave: number
  lives: number
  maxLives: number
  wpm: number
  accuracy: number
  kills: number
}

export interface GameEvents {
  hud(state: HudState): void
  banner(text: string): void
  hints(chars: string[]): void
  breach(): void
  over(result: RunResult): void
  lost(): void
}

export type Quality = 'high' | 'low'

type Phase = 'attract' | 'playing' | 'paused' | 'failing' | 'over'

const EYE_HEIGHT = 1.7
const CHEST_HEIGHT = 1.25
const BREACH_DISTANCE = 2.3
const WARN_DISTANCE = 10
const SPAWN_DEPTH = [52, 64] as const
const SPAWN_WIDTH = 26
const SPAWN_CANDIDATES = 8
const HEAVY_WORD = 6
const FAIL_SLOWMO = 0.22
const FAIL_DURATION_MS = 1600
const HUD_INTERVAL = 0.25
const MAX_DT = 0.05
const ENEMY_FIRE_RANGE = 38
const SUPPRESS_INTERVAL = [0.5, 1.1] as const
const ROCKET_TIME = 0.9
const ENEMY_TRACER = 0xff4a5a
const PLAYER_TRACER_STRENGTH = 0.7
const TRACER_OFFSET = 2.5
const ATTRACT_POSITIONS: [number, number][] = [
  [-3, -9],
  [3.5, -15],
  [-0.5, -22],
]

const scratch = new THREE.Vector3()
const muzzle = new THREE.Vector3()
const aimPoint = new THREE.Vector3()

export class Game {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500)
  private readonly world: Animated
  private readonly weapon: Weapon
  private readonly effects: Effects
  private readonly resizeObserver: ResizeObserver
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private enemies: Enemy[] = []
  private session: Session | null = null
  private phase: Phase = 'attract'
  private lockedId: number | null = null
  private nextId = 1
  private spawnTimer = 0
  private hudTimer = 0
  private timeScale = 1
  private shake = 0
  private yaw = 0
  private pitch = -0.03
  private lastFrame = performance.now()
  private frame = 0
  private failTimer = 0

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly labels: HTMLElement,
    private readonly factory: EnemyFactory,
    private readonly sound: Sound,
    private readonly events: GameEvents,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15

    this.camera.rotation.order = 'YXZ'
    this.camera.position.set(0, EYE_HEIGHT, 0)
    this.scene.add(this.camera)
    this.scene.environment = createEnvironment(this.renderer)
    this.world = buildWorld(this.scene)
    this.weapon = new Weapon(this.camera)
    this.composer = new EffectComposer(this.renderer)
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.35, 0.92)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.effects = new Effects(this.scene)

    canvas.addEventListener('webglcontextlost', this.onContextLost)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas)
    this.resize()
    this.populateAttract()
    this.frame = requestAnimationFrame(this.loop)
  }

  static async create(
    canvas: HTMLCanvasElement,
    labels: HTMLElement,
    sound: Sound,
    events: GameEvents,
    onProgress?: (fraction: number | null) => void,
  ): Promise<Game> {
    const factory = await EnemyFactory.load(`${import.meta.env.BASE_URL}models/soldier.glb`, onProgress)
    return new Game(canvas, labels, factory, sound, events)
  }

  start(tierId: TierId, weaponId: WeaponId): void {
    this.clearEnemies()
    this.effects.clear()
    this.session = new Session(TIERS[tierId], WEAPONS[weaponId])
    this.weapon.equip(WEAPONS[weaponId])
    this.phase = 'playing'
    this.timeScale = 1
    this.spawnTimer = 0.4
    this.yaw = 0
    this.sound.startMusic(1)
    this.events.banner('Wave 1')
    this.emitHud()
  }

  /** Returns false when there is nothing to pause, such as during the failure slow-motion. */
  pause(): boolean {
    if (this.phase !== 'playing') return false
    this.phase = 'paused'
    this.sound.stopMusic()
    return true
  }

  resume(): void {
    if (this.phase !== 'paused') return
    this.phase = 'playing'
    this.lastFrame = performance.now()
    this.sound.startMusic(this.musicIntensity())
  }

  showMenu(): void {
    window.clearTimeout(this.failTimer)
    this.session = null
    this.phase = 'attract'
    this.timeScale = 1
    this.sound.stopMusic()
    this.clearEnemies()
    this.effects.clear()
    this.populateAttract()
  }

  handleChar(char: string): KeyOutcome {
    const session = this.session
    if (this.phase !== 'playing' || !session) return { type: 'ignored' }
    const outcome = resolveKey(char, this.livingEnemies(), this.lockedId, session.tier)

    if (outcome.type === 'miss') {
      session.registerMiss(outcome.expected)
      this.shake = Math.max(this.shake, 0.06)
      this.sound.play('miss')
    } else if (outcome.type === 'hit') {
      const enemy = this.enemies.find((e) => e.id === outcome.targetId)
      if (enemy) this.hit(enemy, session, outcome.completed)
    }
    this.emitHud()
    return outcome
  }

  setQuality(quality: Quality): void {
    const high = quality === 'high'
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1))
    this.renderer.shadowMap.enabled = high
    this.bloom.enabled = high
    this.scene.traverse((node) => {
      if (node instanceof THREE.Mesh && node.material instanceof THREE.Material) node.material.needsUpdate = true
    })
    this.resize()
  }

  dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    cancelAnimationFrame(this.frame)
    window.clearTimeout(this.failTimer)
    this.resizeObserver.disconnect()
    this.sound.stopMusic()
    this.clearEnemies()
    this.effects.clear()
    this.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh || node instanceof THREE.Sprite)) return
      node.geometry.dispose()
      const materials: THREE.Material[] = Array.isArray(node.material) ? node.material : [node.material]
      materials.forEach((material) => {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose()
        material.dispose()
      })
    })
    this.scene.environment?.dispose()
    this.composer.dispose()
    this.renderer.dispose()
  }

  private hit(enemy: Enemy, session: Session, completed: boolean): void {
    if (this.lockedId !== enemy.id) {
      this.lockedId = enemy.id
      enemy.setLocked(true)
      this.sound.play('lock')
    }
    session.registerHit()
    enemy.advanceTyping()
    this.fireAt(enemy, session)
    if (completed) this.killEnemy(enemy, session)
  }

  private fireAt(enemy: Enemy, session: Session): void {
    const target = scratch
      .copy(enemy.root.position)
      .add({ x: (Math.random() - 0.5) * 0.3, y: CHEST_HEIGHT + (Math.random() - 0.5) * 0.35, z: 0 })
    const from = this.weapon.muzzlePosition(muzzle)
    from.addScaledVector(aimPoint.subVectors(target, from).normalize(), TRACER_OFFSET)
    this.effects.tracer(from, target, session.weapon.tracer, true, PLAYER_TRACER_STRENGTH)
    this.weapon.fire()
    this.sound.shot(session.weapon.sound)
    this.shake = Math.max(this.shake, 0.05)
    enemy.knockback(session.weapon.knockback)
  }

  private killEnemy(enemy: Enemy, session: Session): void {
    const heavy = enemy.word.length > HEAVY_WORD || enemy.spec.kind === 'heavy'
    this.effects.explosion(scratch.copy(enemy.root.position).setY(CHEST_HEIGHT + 0.05), heavy)
    this.sound.play(heavy ? 'heavyKill' : 'kill')
    this.shake = Math.max(this.shake, 0.3)
    enemy.kill()
    this.lockedId = null
    if (session.registerKill(enemy.word.length, enemy.spec.scoreFactor)) {
      this.events.banner(`Wave ${session.wave}`)
      this.sound.play('wave')
      this.sound.setMusicIntensity(this.musicIntensity())
    }
  }

  private meleeHit(enemy: Enemy, session: Session): void {
    this.effects.explosion(scratch.copy(enemy.root.position).setY(CHEST_HEIGHT + 0.05), true)
    this.removeEnemy(enemy)
    this.takeDamage(session, enemy.spec.damage, enemy.word)
  }

  private takeDamage(session: Session, damage: number, source: string): void {
    session.registerDamage(damage)
    this.shake = 0.7
    this.sound.play('breach')
    this.events.breach()
    this.emitHud()
    if (session.isOver) {
      this.fail(session, source)
      return
    }
    this.events.banner(session.lives === 1 ? 'Last life!' : `Hit! ${session.lives} lives left`)
  }

  private fail(session: Session, finishedBy: string): void {
    this.phase = 'failing'
    this.timeScale = FAIL_SLOWMO
    this.unlock()
    this.sound.stopMusic()
    this.sound.play('fail')
    this.events.banner('Mission failed')
    this.failTimer = window.setTimeout(() => {
      this.phase = 'over'
      this.timeScale = 1
      this.events.over({
        tier: session.tier.id,
        score: session.score,
        wpm: session.wpm,
        accuracy: session.accuracy,
        wave: session.wave,
        kills: session.kills,
        bestCombo: session.bestCombo,
        weakestKeys: session.weakestKeys(),
        finishedBy,
      })
    }, FAIL_DURATION_MS)
  }

  private onContextLost = (): void => {
    cancelAnimationFrame(this.frame)
    window.clearTimeout(this.failTimer)
    this.sound.stopMusic()
    this.events.lost()
  }

  private loop = (now: number): void => {
    this.frame = requestAnimationFrame(this.loop)
    const dt = Math.min(MAX_DT, (now - this.lastFrame) / 1000) * this.timeScale
    this.lastFrame = now
    const time = now / 1000

    if (this.phase === 'playing' && this.session) this.updateSession(dt, this.session)
    this.updateEnemies(dt, time)
    this.updateCamera(dt, time)
    this.weapon.root.visible = this.phase !== 'attract'
    this.weapon.update(dt, time)
    if (this.phase !== 'paused') this.effects.update(dt)
    this.world.update(dt, time)
    this.composer.render(dt)
  }

  private updateSession(dt: number, session: Session): void {
    session.elapsed += dt
    this.spawnTimer -= dt
    if (this.spawnTimer <= 0 && this.livingEnemies().length < capacity(session.tier, session.wave)) {
      this.spawn(session)
      this.spawnTimer = spawnInterval(session.tier, session.wave)
    }
    this.hudTimer -= dt
    if (this.hudTimer <= 0) this.emitHud()
  }

  private updateEnemies(dt: number, time: number): void {
    const moving = this.phase === 'playing' || this.phase === 'failing'
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight

    for (const enemy of [...this.enemies]) {
      let stance: Stance = moving ? 'advance' : 'idle'
      if (!enemy.dying && moving) {
        const toPlayer = scratch.set(-enemy.root.position.x, 0, -enemy.root.position.z)
        const distance = toPlayer.length()
        const stopAt = enemy.ranged ? enemy.holdDistance : BREACH_DISTANCE
        if (distance > stopAt) {
          enemy.root.position.addScaledVector(toPlayer.normalize(), Math.min(enemy.speed * dt, distance - stopAt))
          enemy.setCharge(null)
        } else if (!enemy.ranged) {
          if (this.phase === 'playing' && this.session) {
            this.meleeHit(enemy, this.session)
            continue
          }
        } else {
          stance = 'aim'
          if (this.phase === 'playing' && this.session) this.rangedAttack(enemy, this.session, distance, dt)
        }
      }
      if (!enemy.update(dt, time, stance)) {
        this.removeEnemy(enemy)
        continue
      }
      if (!enemy.dying) {
        enemy.faceTowards(this.camera.position)
        enemy.aimAt(aimPoint.set(0, EYE_HEIGHT - 0.2, 0))
      }
    }
    this.layoutLabels(width, height)
  }

  private layoutLabels(width: number, height: number): void {
    const shown: { enemy: Enemy; label: ScreenLabel }[] = []
    for (const enemy of this.enemies) {
      if (enemy.dying) continue
      const label = this.phase === 'attract' ? null : enemy.projectLabel(this.camera, width, height)
      if (label) shown.push({ enemy, label })
      else enemy.hideLabel()
    }
    shown.sort((a, b) => Number(b.enemy.id === this.lockedId) - Number(a.enemy.id === this.lockedId) || a.enemy.distance - b.enemy.distance)
    const bottoms = declutter(shown.map(({ label }) => ({ centerX: label.x, bottom: label.y, width: label.width, height: label.height })))
    const warn = this.phase === 'playing' ? WARN_DISTANCE : 0
    shown.forEach(({ enemy, label }, i) => {
      enemy.showLabel(label.x, Math.max(label.height, bottoms[i]), label.scale, enemy.distance < warn)
    })
  }

  private rangedAttack(enemy: Enemy, session: Session, distance: number, dt: number): void {
    const aimTime = session.tier.aimTime * enemy.spec.aimFactor
    if (enemy.aimLeft <= 0) enemy.aimLeft = aimTime
    enemy.aimLeft -= dt
    enemy.setCharge(1 - enemy.aimLeft / aimTime)

    if (enemy.spec.kind === 'gunner') {
      enemy.fireCooldown -= dt
      if (enemy.fireCooldown <= 0 && enemy.aimLeft > 0) {
        enemy.fireCooldown = SUPPRESS_INTERVAL[0] + Math.random() * (SUPPRESS_INTERVAL[1] - SUPPRESS_INTERVAL[0])
        const side = Math.random() < 0.5 ? -1 : 1
        const miss = scratch.set(side * (0.8 + Math.random() * 1.4), EYE_HEIGHT + (Math.random() - 0.3), 0.5)
        this.effects.tracer(enemy.muzzlePosition(muzzle), miss, ENEMY_TRACER, false)
        this.sound.enemyShot(distance / ENEMY_FIRE_RANGE)
      }
    }
    if (enemy.aimLeft > 0) return

    const from = enemy.muzzlePosition(muzzle)
    if (enemy.spec.kind === 'heavy') {
      this.sound.play('rocket')
      const source = enemy.word
      const damage = enemy.spec.damage
      this.effects.rocket(from, aimPoint.set(0, EYE_HEIGHT - 0.3, -0.6), ROCKET_TIME, () => {
        if (this.phase === 'playing') this.takeDamage(session, damage, source)
      })
      return
    }
    this.effects.tracer(from, aimPoint.set(0.15, EYE_HEIGHT - 0.1, -0.4), ENEMY_TRACER, false)
    this.sound.enemyShot(0)
    this.takeDamage(session, enemy.spec.damage, enemy.word)
  }

  private updateCamera(dt: number, time: number): void {
    const locked = this.enemies.find((e) => e.id === this.lockedId)
    const ease = Math.min(1, dt * 10)
    if (locked) {
      const { x, z } = locked.root.position
      this.yaw += (Math.atan2(-x, -z) - this.yaw) * ease
      this.pitch += (Math.atan2(CHEST_HEIGHT - EYE_HEIGHT, locked.distance) - this.pitch) * ease
    } else {
      const idle = this.phase === 'attract' ? Math.sin(time * 0.25) * 0.18 : this.yaw * 0.98
      this.yaw += (idle - this.yaw) * Math.min(1, dt * 2)
      this.pitch += (-0.03 - this.pitch) * Math.min(1, dt * 2)
    }
    this.shake = Math.max(0, this.shake - dt * 1.6)
    this.camera.rotation.y = this.yaw + (Math.random() - 0.5) * this.shake * 0.06
    this.camera.rotation.x = this.pitch + (Math.random() - 0.5) * this.shake * 0.06
    this.camera.position.y = EYE_HEIGHT + Math.sin(time * 1.6) * 0.015
  }

  private spawn(session: Session): void {
    const active = this.livingEnemies().map((e) => e.word)
    const spec = ENEMIES[pickEnemyKind(session.wave)]
    const word = pickWord(WORDS[session.tier.id], active, Math.random, spec.fits)
    const speed = enemySpeed(session.tier, session.wave) * spec.speedFactor * (0.85 + Math.random() * 0.3)
    const enemy = this.createEnemy(word, speed, spec)
    const depth = SPAWN_DEPTH[0] + Math.random() * (SPAWN_DEPTH[1] - SPAWN_DEPTH[0])
    enemy.root.position.set(this.openLane(enemy), 0, -depth)
  }

  private openLane(spawned: Enemy): number {
    const others = this.livingEnemies().filter((e) => e !== spawned && e.distance > SPAWN_DEPTH[0] / 2)
    let best = 0
    let bestGap = -1
    for (let i = 0; i < SPAWN_CANDIDATES; i++) {
      const x = (Math.random() - 0.5) * SPAWN_WIDTH
      const gap = Math.min(Infinity, ...others.map((e) => Math.abs(e.root.position.x - x)))
      if (gap > bestGap) {
        best = x
        bestGap = gap
      }
    }
    return best
  }

  private populateAttract(): void {
    const pool = WORDS.inter
    const kinds = [ENEMIES.gunner, ENEMIES.heavy, ENEMIES.blade]
    ATTRACT_POSITIONS.forEach(([x, z], i) => {
      const enemy = this.createEnemy(pickWord(pool, this.enemies.map((e) => e.word)), 0, kinds[i])
      enemy.root.position.set(x, 0, z)
    })
  }

  private createEnemy(word: string, speed: number, spec: EnemySpec): Enemy {
    const label = document.createElement('div')
    label.className = 'enemy-label'
    this.labels.appendChild(label)
    const enemy = this.factory.create(this.nextId++, word, spec, speed, label)
    this.scene.add(enemy.root)
    this.enemies.push(enemy)
    return enemy
  }

  private removeEnemy(enemy: Enemy): void {
    if (enemy.id === this.lockedId) this.unlock()
    enemy.dispose()
    this.enemies = this.enemies.filter((e) => e !== enemy)
  }

  private unlock(): void {
    this.enemies.find((e) => e.id === this.lockedId)?.setLocked(false)
    this.lockedId = null
  }

  private clearEnemies(): void {
    this.enemies.forEach((e) => e.dispose())
    this.enemies = []
    this.lockedId = null
  }

  private livingEnemies(): Enemy[] {
    return this.enemies.filter((e) => !e.dying)
  }

  private musicIntensity(): number {
    return Math.min(3, 1 + Math.floor(((this.session?.wave ?? 1) - 1) / 2))
  }

  private emitHud(): void {
    const session = this.session
    if (!session) return
    this.hudTimer = HUD_INTERVAL
    this.events.hud({
      score: session.score,
      combo: session.combo,
      multiplier: Math.min(session.combo, session.weapon.comboCap),
      wave: session.wave,
      lives: session.lives,
      maxLives: session.tier.lives,
      wpm: session.wpm,
      accuracy: session.accuracy,
      kills: session.kills,
    })
    this.events.hints(this.phase === 'playing' ? nextChars(this.livingEnemies(), this.lockedId) : [])
  }

  private resize(): void {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    if (width === 0 || height === 0) return
    this.renderer.setSize(width, height, false)
    this.composer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.fov = width < 600 ? 80 : 70
    this.camera.updateProjectionMatrix()
  }
}
