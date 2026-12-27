import { describe, it, expect } from 'vitest'
import { config } from '../config.js'

describe('Config', () => {
  it('has valid car physics values', () => {
    expect(config.maxSpeed).toBeGreaterThan(0)
    expect(config.acceleration).toBeGreaterThan(0)
    expect(config.reverseSpeed).toBeGreaterThan(0)
    expect(config.steeringMax).toBeGreaterThan(0)
    expect(config.grip).toBeGreaterThan(0)
    expect(config.grip).toBeLessThanOrEqual(1)
  })

  it('has valid track values', () => {
    expect(config.trackWidth).toBeGreaterThan(0)
    expect(config.trackRadius).toBeGreaterThan(0)
    expect(config.straightLength).toBeGreaterThan(0)
  })
})
