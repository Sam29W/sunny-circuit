import { describe, it, expect, beforeEach } from 'vitest'
import * as THREE from 'three'
import { Car } from '../car.js'
import { CollisionSystem } from '../collision.js'
import { config } from '../config.js'

describe('CollisionSystem', () => {
  let collision

  beforeEach(() => {
    collision = new CollisionSystem(
      [
        new THREE.Vector3(-50, 0, 50),
        new THREE.Vector3(50, 0, 50),
        new THREE.Vector3(50, 0, -50),
        new THREE.Vector3(-50, 0, -50)
      ],
      config.trackWidth,
      config.trackRadius,
      config.straightLength
    )
  })

  it('detects car on track near centerline', () => {
    const result = collision.getLateralOffset(new THREE.Vector3(0, 0, 50))
    expect(result.dist).toBeLessThan(config.trackWidth / 2 + 1)
    expect(collision.isOnTrack(new THREE.Vector3(0, 0, 50))).toBe(true)
  })

  it('detects car off track far outside', () => {
    expect(collision.isOnTrack(new THREE.Vector3(0, 0, 200))).toBe(false)
  })

  it('checkBarrierCollision returns hit=true far outside track', () => {
    const farOutside = new THREE.Vector3(0, 0, 200)
    const barrier = collision.checkBarrierCollision(farOutside)
    expect(barrier.hit).toBe(true)
  })
})

describe('Car physics', () => {
  let car
  let collision

  beforeEach(() => {
    collision = new CollisionSystem(
      [
        new THREE.Vector3(-50, 0, 50),
        new THREE.Vector3(50, 0, 50),
        new THREE.Vector3(50, 0, -50),
        new THREE.Vector3(-50, 0, -50)
      ],
      config.trackWidth,
      config.trackRadius,
      config.straightLength
    )
    car = new Car(0xff3333, 'Test Car')
    car.collisionSystem = collision
  })

  it('accelerates forward with forward input', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    car.update(input, 0.1)
    expect(car.speed).toBeGreaterThan(0)
  })

  it('decelerates when no input', () => {
    const forwardInput = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 10; i++) car.update(forwardInput, 0.1)
    const speedBefore = car.speed
    expect(speedBefore).toBeGreaterThan(0)

    const noInput = { forward: false, backward: false, left: false, right: false, handbrake: false }
    car.update(noInput, 0.5)
    expect(car.speed).toBeLessThan(speedBefore)
  })

  it('respects max speed limit', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 200; i++) car.update(input, 0.1)
    expect(car.speed).toBeLessThanOrEqual(config.maxSpeed + 0.1)
  })

  it('respects reverse speed limit', () => {
    const input = { forward: false, backward: true, left: false, right: false, handbrake: false }
    for (let i = 0; i < 200; i++) car.update(input, 0.1)
    expect(car.speed).toBeGreaterThanOrEqual(-config.reverseSpeed - 0.1)
  })

  it('steers left and right when moving', () => {
    const forwardInput = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 10; i++) car.update(forwardInput, 0.1)

    const angleBefore = car.angle
    const leftInput = { forward: true, backward: false, left: true, right: false, handbrake: false }
    car.update(leftInput, 0.1)
    expect(car.angle).not.toBe(angleBefore)
  })

  it('does not steer when stationary', () => {
    const input = { forward: false, backward: false, left: true, right: false, handbrake: false }
    const angleBefore = car.angle
    car.update(input, 0.1)
    expect(car.angle).toBe(angleBefore)
  })

  it('position updates with forward movement', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    const posBefore = car.position.clone()
    car.update(input, 0.1)
    expect(car.position.distanceTo(posBefore)).toBeGreaterThan(0)
  })

  it('mesh position syncs with car position', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    car.update(input, 0.1)
    expect(car.mesh.position.distanceTo(car.position)).toBeLessThan(0.001)
  })

  it('mesh rotation matches car angle', () => {
    const input = { forward: true, backward: false, left: true, right: false, handbrake: false }
    car.update(input, 0.1)
    expect(Math.abs(car.mesh.rotation.y - car.angle)).toBeLessThan(0.001)
  })

  it('barrier collision detected when car is outside track', () => {
    // Build up speed
    const forwardInput = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 30; i++) car.update(forwardInput, 0.1)
    const speedBefore = car.speed
    expect(speedBefore).toBeGreaterThan(1)

    // Place car far outside track
    car.position.set(0, 0, 200)
    car.mesh.position.copy(car.position)

    // Verify barrier is detected
    const barrier = collision.checkBarrierCollision(car.position)
    expect(barrier.hit).toBe(true)
    expect(barrier.side).toBeDefined()
    expect(typeof barrier.pushDist).toBe('number')

    // After update with no input, barrier collision should reduce speed
    const speedBeforeUpdate = car.speed
    const noInput = { forward: false, backward: false, left: false, right: false, handbrake: false }
    car.update(noInput, 0.1)

    // Barrier applies 0.4 multiplier plus drag, so speed should decrease significantly
    expect(car.speed).toBeLessThan(speedBeforeUpdate)
  })
})
