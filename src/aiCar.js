import * as THREE from 'three'
import { config } from './config.js'
import { Car } from './car.js'

export class AICar extends Car {
  constructor(color, name, skill) {
    super(color, name)
    this.skill = skill // 0 to 1, higher = better
    this.targetIndex = 0
    this.lap = 1
    this.finished = false
    this.raceTime = 0
    this.lapTimes = []
    this.currentLapStart = 0
    this.stuckTimer = 0
    this.lastPosition = new THREE.Vector3()

    // AI-specific tuning based on skill
    this.maxSpeedMult = 0.85 + skill * 0.25
    this.steeringSkill = 0.6 + skill * 0.4
    this.reactionDelay = (1 - skill) * 0.5 // seconds
    this.lastDecisionTime = 0
  }

  update(delta, trackInfo, lapSystem) {
    if (this.finished) return

    const target = this.trackInfo.centerline[this.targetIndex]
    if (!target) return

    const dir = new THREE.Vector3().subVectors(target, this.position).normalize()
    const angleToTarget = Math.atan2(-dir.x, -dir.z)
    let angleDiff = angleToTarget - this.angle

    // Normalize angle
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2

    // Steer towards target
    const steerAmount = angleDiff * this.steeringSkill
    const steerInput = Math.max(-1, Math.min(1, steerAmount / config.steeringMax))

    const input = {
      forward: true,
      backward: false,
      left: steerInput < -0.1,
      right: steerInput > 0.1,
      handbrake: false
    }

    // Slow down for sharp turns
    const turnSharpness = Math.abs(angleDiff)
    if (turnSharpness > 1.0) {
      this.speed = Math.min(this.speed, config.maxSpeed * 0.5)
    }

    super.update(input, delta)

    // Check if reached target checkpoint
    if (this.position.distanceTo(target) < 15) {
      this.targetIndex = (this.targetIndex + 1) % this.trackInfo.centerline.length
    }

    // Update mesh position (super.update already does this, but ensure)
    this.mesh.position.copy(this.position)
    this.mesh.rotation.y = this.angle
  }

  setTrackInfo(trackInfo) {
    this.trackInfo = trackInfo
    // Start at a position on track
    const start = trackInfo.centerline[0]
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, start).normalize()
    this.position.copy(start.clone().addScaledVector(toCenter, -8 - Math.random() * 4))
    this.mesh.position.copy(this.position)

    const next = trackInfo.centerline[1]
    const dir = new THREE.Vector3().subVectors(next, start).normalize()
    this.angle = Math.atan2(-dir.x, -dir.z)
    this.mesh.rotation.y = this.angle
  }
}

export function createAICars(count = 3) {
  const cars = []
  const colors = [0x33ff33, 0x3333ff, 0xffff33]
  const names = ['Racer B', 'Racer C', 'Racer D']

  for (let i = 0; i < count; i++) {
    const skill = 0.4 + (i / count) * 0.5 // 0.4 to 0.9
    const car = new AICar(colors[i], names[i], skill)
    cars.push(car)
  }

  return cars
}
