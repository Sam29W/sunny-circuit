import { describe, it, expect, beforeEach } from 'vitest'
import { Car } from '../car.js'
import { config } from '../config.js'

describe('Car physics', () => {
  let car

  beforeEach(() => {
    car = new Car(0xff3333, 'Test Car')
  })

  it('starts at rest', () => {
    expect(car.speed).toBe(0)
    expect(car.velocity.length()).toBe(0)
  })

  it('accelerates forward with forward input', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    const delta = 0.1
    car.update(input, delta)
    expect(car.speed).toBeGreaterThan(0)
  })

  it('brakes when going forward and pressing backward', () => {
    const forwardInput = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 10; i++) car.update(forwardInput, 0.1)
    const speedBefore = car.speed
    const brakeInput = { forward: false, backward: true, left: false, right: false, handbrake: false }
    car.update(brakeInput, 0.1)
    expect(car.speed).toBeLessThan(speedBefore)
  })

  it('respects max speed', () => {
    const input = { forward: true, backward: false, left: false, right: false, handbrake: false }
    for (let i = 0; i < 200; i++) car.update(input, 0.1)
    expect(car.speed).toBeLessThanOrEqual(config.maxSpeed + 0.1)
  })

  it('respects reverse speed limit', () => {
    const input = { forward: false, backward: true, left: false, right: false, handbrake: false }
    for (let i = 0; i < 200; i++) car.update(input, 0.1)
    expect(car.speed).toBeGreaterThanOrEqual(-config.reverseSpeed - 0.1)
  })

  it('steers left and right', () => {
    const forwardInput = { forward: true, backward: false, left: false, right: false, handbrake: false }
    // Build up some speed so steering works
    for (let i = 0; i < 10; i++) car.update(forwardInput, 0.1)

    const angleBefore = car.angle
    const leftInput = { forward: true, backward: false, left: true, right: false, handbrake: false }
    car.update(leftInput, 0.1)
    expect(car.angle).not.toBe(angleBefore)

    const rightInput = { forward: true, backward: false, left: false, right: true, handbrake: false }
    car.update(rightInput, 0.1)
    car.update(rightInput, 0.1)
    // After steering right then back, angle should have changed from left-steer state
    expect(car.angle).not.toBe(angleBefore)
  })

  it('does not steer when stationary', () => {
    const input = { forward: false, backward: false, left: true, right: false, handbrake: false }
    const angleBefore = car.angle
    car.update(input, 0.1)
    expect(car.angle).toBe(angleBefore)
  })

  it('position updates with movement', () => {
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
})
