import * as THREE from 'three'
import { scene } from './scene.js'

export class ParticleSystem {
  constructor() {
    this.particles = []
    this.particleMesh = null
    this.init()
  }

  init() {
    // Particle geometry - small quads for smoke/dust
    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(100 * 3) // 100 particles max
    const sizes = new Float32Array(100)
    const colors = new Float32Array(100 * 3)

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const material = new THREE.PointsMaterial({
      size: 2,
      transparent: true,
      opacity: 0.6,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })

    this.particleMesh = new THREE.Points(geometry, material)
    scene.add(this.particleMesh)

    // Initialize particle data
    for (let i = 0; i < 100; i++) {
      this.particles.push({
        active: false,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        life: 0,
        maxLife: 0,
        size: 0,
        color: new THREE.Color()
      })
    }
  }

  emit(position, color, count = 5, speed = 2) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      if (!p.active) {
        p.active = true
        p.position.copy(position)
        p.velocity.set(
          (Math.random() - 0.5) * speed,
          (Math.random() - 0.5) * speed,
          (Math.random() - 0.5) * speed
        )
        p.life = 0
        p.maxLife = 0.5 + Math.random() * 1
        p.size = 2 + Math.random() * 4
        p.color.copy(color)
        i = 100 // Stop after first activation (only emit one per call)
      }
    }
  }

  update(delta) {
    let anyActive = false

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      if (!p.active) continue

      p.active = true
      anyActive = true

      p.life += delta
      p.position.addScaledVector(p.velocity, delta)
      p.position.y += p.velocity.y * delta - 0.5 * delta // gravity

      // Fade out
      const lifePct = p.life / p.maxLife
      p.size = 4 * (1 - lifePct)

      if (p.life >= p.maxLife) {
        p.active = false
      }
    }

    // Update geometry
    const positions = this.particleMesh.geometry.attributes.position.array
    const sizes = this.particleMesh.geometry.attributes.size.array
    const colors = this.particleMesh.geometry.attributes.color.array

    let idx = 0
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      if (p.active) {
        positions[idx * 3] = p.position.x
        positions[idx * 3 + 1] = p.position.y
        positions[idx * 3 + 2] = p.position.z
        sizes[idx] = p.size
        colors[idx * 3] = p.color.r
        colors[idx * 3 + 1] = p.color.g
        colors[idx * 3 + 2] = p.color.b
      } else {
        positions[idx * 3] = 0
        positions[idx * 3 + 1] = -1000
        positions[idx * 3 + 2] = 0
        sizes[idx] = 0
      }
      idx++
    }

    this.particleMesh.geometry.attributes.position.needsUpdate = true
    this.particleMesh.geometry.attributes.size.needsUpdate = true
    this.particleMesh.geometry.attributes.color.needsUpdate = true

    return anyActive
  }
}
