import * as THREE from 'three'
import { config } from './config.js'
import { CollisionSystem } from './collision.js'

export class Car {
  constructor(color = 0xff3333, name = 'Player') {
    this.name = name
    this.color = color

    // Physics state
    this.position = new THREE.Vector3(0, 0.5, 0)
    this.velocity = new THREE.Vector3(0, 0, 0)
    this.angle = 0 // radians, yaw
    this.speed = 0 // current forward speed

    // Visuals
    this.mesh = null
    this.wheels = []

    this._steer = 0
    this.collisionSystem = null

    this.createMesh()
  }

  setCollisionSystem(collisionSystem) {
    this.collisionSystem = collisionSystem
  }

  createMesh() {
    const group = new THREE.Group()

    // Chassis
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.0, 4.4),
      new THREE.MeshStandardMaterial({ color: this.color })
    )
    chassis.position.y = 0.9
    chassis.castShadow = true
    chassis.receiveShadow = true
    group.add(chassis)

    // Cabin
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x222222 })
    )
    cabin.position.set(0, 1.6, -0.4)
    cabin.castShadow = true
    cabin.receiveShadow = true
    group.add(cabin)

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.7, 16)
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 })
    const wheelPositions = [
      { x: -1.3, z: 1.2 },
      { x: 1.3, z: 1.2 },
      { x: -1.3, z: -1.2 },
      { x: 1.3, z: -1.2 }
    ]

    wheelPositions.forEach((pos, i) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat)
      wheel.position.set(pos.x, 0.6, pos.z)
      wheel.rotation.z = Math.PI / 2
      wheel.castShadow = true
      wheel.receiveShadow = true
      group.add(wheel)
      this.wheels.push(wheel)
    })

    // Front bumper accent
    const bumper = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.3, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x111111 })
    )
    bumper.position.set(0, 0.6, 2.3)
    bumper.castShadow = true
    bumper.receiveShadow = true
    group.add(bumper)

    group.position.copy(this.position)
    group.rotation.y = this.angle

    this.mesh = group
  }

  update(input, delta) {
    const accel = config.acceleration
    const brake = config.brakeDecel
    const maxSpeed = config.maxSpeed
    const reverseSpeed = config.reverseSpeed
    const steerMax = config.steeringMax
    const steerSpeed = config.steeringSpeed
    const grip = config.grip
    const grassGrip = config.grassGrip

    // Throttle / brake
    let targetSpeed = this.speed
    if (input.forward) {
      targetSpeed = this.speed + accel * delta
      if (this.speed < 0) targetSpeed = this.speed + brake * delta // braking from reverse
    } else if (input.backward) {
      targetSpeed = this.speed - accel * delta
      if (this.speed > 0) targetSpeed = this.speed - brake * delta
    } else {
      // Natural decel
      const drag = 4 * delta
      if (this.speed > 0) targetSpeed = Math.max(0, this.speed - drag)
      if (this.speed < 0) targetSpeed = Math.min(0, this.speed + drag)
    }

    // Clamp
    if (targetSpeed > maxSpeed) targetSpeed = maxSpeed
    if (targetSpeed < -reverseSpeed) targetSpeed = -reverseSpeed

    this.speed = targetSpeed

    // Steering (speed-sensitive: less steering at high speed)
    const steerFactor = Math.max(0.3, 1 - Math.abs(this.speed) / (maxSpeed * 1.5))
    let steerInput = 0
    if (input.left) steerInput += 1
    if (input.right) steerInput -= 1

    const targetSteer = steerInput * steerMax * steerFactor
    const steerDiff = targetSteer - (this._steer || 0)
    this._steer = (this._steer || 0) + steerDiff * Math.min(1, steerSpeed * delta * 5)

    // Apply rotation based on speed and steering
    if (Math.abs(this.speed) > 0.5) {
      this.angle += this._steer * (this.speed / maxSpeed) * 3.5 * delta
    }

    // Drift: reduce effective grip when steering hard at speed
    const driftAmount = Math.abs(this._steer) * Math.abs(this.speed) / maxSpeed
    const effectiveGrip = grip - driftAmount * config.driftFactor

    // Determine if on grass
    const onGrass = this.collisionSystem ? !this.collisionSystem.isOnTrack(this.position) : false
    const effectiveGripFinal = onGrass ? grassGrip : effectiveGrip

    // Move forward
    const moveDir = new THREE.Vector3(-Math.sin(this.angle), 0, -Math.cos(this.angle))
    const moveAmount = this.speed * delta

    // Apply lateral grip (drift reduces sideways traction)
    const lateral = new THREE.Vector3(-Math.cos(this.angle), 0, Math.sin(this.angle))
    const lateralSpeed = this.velocity.dot(lateral)
    this.velocity.addScaledVector(lateral, -lateralSpeed * (1 - effectiveGripFinal) * delta * 8)

    this.velocity.addScaledVector(moveDir, moveAmount)

    // Cap velocity magnitude
    const maxVel = maxSpeed * 1.1
    if (this.velocity.length() > maxVel) {
      this.velocity.normalize().multiplyScalar(maxVel)
    }

    this.position.addScaledVector(this.velocity, delta)
    this.position.y = 0.5 // keep on ground

    // Barrier collision - push back if outside track
    if (this.collisionSystem) {
      const barrier = this.collisionSystem.checkBarrierCollision(this.position)
      if (barrier.hit) {
        // Push back onto track
        const pushDir = new THREE.Vector3(barrier.side > 0 ? 1 : -1, 0, 0)
        this.position.addScaledVector(pushDir, -barrier.pushDist)
        // Reflect velocity: bounce off barrier
        const bounce = new THREE.Vector3(-Math.sin(this.angle), 0, -Math.cos(this.angle))
        const bounceSpeed = this.velocity.dot(bounce)
        this.velocity.addScaledVector(bounce, -bounceSpeed * 0.5)
        this.speed = Math.abs(this.speed) * 0.4 // lose most speed on barrier hit
      }
    }

    // Update mesh
    this.mesh.position.copy(this.position)
    this.mesh.rotation.y = this.angle

    // Spin wheels
    this.wheels.forEach(w => {
      w.rotation.x += this.speed * delta * 2
    })

    // Steer front wheels visually
    const frontLeft = this.wheels[0]
    const frontRight = this.wheels[1]
    if (frontLeft && frontRight) {
      frontLeft.rotation.y = this._steer || 0
      frontRight.rotation.y = this._steer || 0
    }
  }

  getPosition() {
    return this.position.clone()
  }

  getForward() {
    return new THREE.Vector3(-Math.sin(this.angle), 0, -Math.cos(this.angle))
  }
}
