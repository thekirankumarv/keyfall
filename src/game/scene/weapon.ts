import * as THREE from 'three'
import type { WeaponSpec } from '../arsenal'
import { buildGun, disposeGun, type Gun } from './guns'
import { glowSprite } from './textures'

const REST = new THREE.Vector3(0.17, -0.16, -0.32)
const SCALE = 0.32
const FLASH_TIME = 0.04

export class Weapon {
  readonly root = new THREE.Group()
  private readonly flash = glowSprite(0xffd27a, 0.25)
  private gun: Gun | null = null
  private kick = 0
  private flashLeft = 0

  constructor(camera: THREE.Camera) {
    this.flash.visible = false
    this.flash.material.opacity = 0.7
    this.root.position.copy(REST)
    this.root.scale.setScalar(SCALE)
    camera.add(this.root)
  }

  equip(spec: WeaponSpec): void {
    if (this.gun) disposeGun(this.gun)
    this.gun = buildGun(spec.model)
    this.gun.muzzle.add(this.flash)
    this.flash.material.color.set(spec.tracer)
    this.root.add(this.gun.group)
  }

  fire(): void {
    this.kick = 1
    this.flashLeft = FLASH_TIME
  }

  muzzlePosition(target: THREE.Vector3): THREE.Vector3 {
    return (this.gun?.muzzle ?? this.root).getWorldPosition(target)
  }

  update(dt: number, time: number): void {
    this.kick = Math.max(0, this.kick - dt * 14)
    this.root.position.set(
      REST.x + Math.sin(time * 1.6) * 0.004,
      REST.y + Math.cos(time * 3.2) * 0.003 + this.kick * 0.008,
      REST.z + this.kick * 0.04,
    )
    this.root.rotation.x = this.kick * 0.12
    this.flashLeft -= dt
    this.flash.visible = this.flashLeft > 0
    if (this.flash.visible) {
      this.flash.material.rotation = Math.random() * Math.PI * 2
      this.flash.scale.setScalar(0.18 + Math.random() * 0.12)
    }
  }
}
