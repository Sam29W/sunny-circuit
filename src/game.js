import * as THREE from 'three'
import { config } from './config.js'
import { initScene, render, scene, camera, renderer } from './scene.js'
import { initInput, getInput } from './input.js'
import { Car } from './car.js'
import { CollisionSystem } from './collision.js'
import { buildTrack } from './track.js'

export class Game {
  constructor() {
    this.car = null
    this.trackInfo = null
    this.collisionSystem = null
    this.lastTime = 0
    this.running = false
  }

  async init() {
    initScene()
    initInput()

    // Create track
    this.trackInfo = buildTrack()

    // Create collision system
    this.collisionSystem = new CollisionSystem(
      this.trackInfo.centerline,
      this.trackInfo.trackWidth,
      this.trackInfo.radius,
      this.trackInfo.straightLength
    )

    // Create player car at start of track
    const start = this.trackInfo.centerline[0]
    const next = this.trackInfo.centerline[1]
    const dir = new THREE.Vector3().subVectors(next, start).normalize()
    const angle = Math.atan2(-dir.x, -dir.z)

    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, start).normalize()
    const startPos = start.clone().addScaledVector(toCenter, -6) // slightly inside

    this.car = new Car(0xff3333, 'Player')
    this.car.position.copy(startPos)
    this.car.angle = angle
    this.car.mesh.position.copy(startPos)
    this.car.mesh.rotation.y = angle
    this.car.setCollisionSystem(this.collisionSystem)

    // Position chase camera behind car
    this.updateCamera(0)

    // Handle window resize
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    })

    this.running = true
  }

  updateCamera(delta) {
    const carPos = this.car.position
    const forward = this.car.getForward()

    // Ideal camera position: behind and above car
    const idealPos = carPos.clone()
      .addScaledVector(forward, config.camDist)
      .add(new THREE.Vector3(0, config.camHeight, 0))

    // Smooth camera follow
    const lerpFactor = Math.min(1, delta * 8)
    camera.position.lerpVectors(camera.position, idealPos, lerpFactor)

    // Look at car with slight offset
    const lookTarget = carPos.clone().add(new THREE.Vector3(0, 1, 0))
    camera.lookAt(lookTarget)
  }

  update(delta) {
    const input = getInput()
    this.car.update(input, delta)
    this.updateCamera(delta)
  }

  start() {
    this.lastTime = performance.now()
    const loop = (now) => {
      if (!this.running) return
      const delta = Math.min((now - this.lastTime) / 1000, 0.1)
      this.lastTime = now

      this.update(delta)
      render()

      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
}
