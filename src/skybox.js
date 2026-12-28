import * as THREE from 'three'
import { config } from './config.js'
import { camera } from './scene.js'

export class Skybox {
  constructor(scene) {
    this.scene = scene
    this.sky = null
    this.rotationSpeed = 0.01
  }

  createSky() {
    const skyColor = 0x87ceeb // light blue
    const groundColor = 0x2a4b8b // darker blue

    const skyGeometry = new THREE.SphereGeometry(500, 32, 32)
    const material = new THREE.MeshBasicMaterial({
      map: createSkyBoxTexture(),
      side: THREE.BackSide
    })

    this.sky = new THREE.Mesh(geometry, material)
    this.scene.add(this.sky)
  }

  update() {
    if (this.sky) {
      this.sky.rotation.y += this.rotationSpeed * config.timestep
      this.sky.rotation.x += 0.01
    }
  }
}

export { Skybox }
