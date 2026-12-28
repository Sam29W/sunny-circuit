import * as THREE from 'three'
import { config } from './config.js'
import { camera } from './scene.js'

export class Skybox {
  constructor(scene) {
    this.scene = scene
    this.createSky()
  }

  createSky() {
    // Create a gradient sky using a canvas texture
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')

    // Gradient from deep blue at top to lighter blue at horizon
    const gradient = ctx.createLinearGradient(0, 0, 0, 512)
    gradient.addColorStop(0, '#1e3a8a')    // Deep blue at top
    gradient.addColorStop(0.3, '#3b82f6')  // Blue
    gradient.addColorStop(0.6, '#93c5fd')  // Light blue
    gradient.addColorStop(0.8, '#dbeafe')  // Very light blue near horizon
    gradient.addColorStop(1, '#ffffff')    // White at horizon

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 512)

    // Add some sun glow near horizon
    ctx.fillStyle = 'rgba(255, 255, 200, 0.3)'
    ctx.beginPath()
    ctx.arc(128, 400, 80, 0, Math.PI * 2)
    ctx.fill()

    const texture = new THREE.CanvasTexture(canvas)

    // Create sky dome
    const geometry = new THREE.SphereGeometry(500, 32, 32)
    geometry.scale(-1, 1, 1) // Invert so we see from inside

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      fog: false
    })

    this.sky = new THREE.Mesh(geometry, material)
    this.scene.add(this.sky)
  }

  update() {
    // Sky stays fixed relative to camera
    if (this.sky) {
      this.sky.position.copy(camera.position)
      this.sky.rotation.copy(camera.rotation)
    }
  }
}
