import * as THREE from 'three'
import { config } from './config.js'
import { initScene, render, scene, camera, renderer } from './scene.js'
import { initInput, getInput } from './input.js'
import { Car } from './car.js'
import { CollisionSystem } from './collision.js'
import { buildTrack } from './track.js'
import { LapSystem } from './laps.js'
import { AICar, createAICars } from './aiCar.js'

export class Game {
  constructor() {
    this.car = null
    this.aiCars = []
    this.trackInfo = null
    this.collisionSystem = null
    this.lapSystem = null
    this.lastTime = 0
    this.running = false
    this.gameState = 'start' // 'start', 'playing', 'finished', 'paused'
    this.results = []
    this.lapTimes = []
    this.minimapCanvas = null
    this.minimapCtx = null
    this.bestLapTime = Infinity
    this.lapTimes = []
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

    // Create lap system
    this.lapSystem = new LapSystem(this.trackInfo.centerline)

    // Create player car at start of track
    const start = this.trackInfo.centerline[0]
    const next = this.trackInfo.centerline[1]
    const dir = new THREE.Vector3().subVectors(next, start).normalize()
    const angle = Math.atan2(-dir.x, -dir.z)

    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, start).normalize()
    const startPos = start.clone().addScaledVector(toCenter, -6)

    this.car = new Car(0xff3333, 'Player')
    this.car.position.copy(startPos)
    this.car.angle = angle
    this.car.mesh.position.copy(startPos)
    this.car.mesh.rotation.y = angle
    this.car.setCollisionSystem(this.collisionSystem)

    // Create AI cars
    this.aiCars = createAICars(3)
    this.aiCars.forEach(ai => {
      ai.setTrackInfo(this.trackInfo)
      ai.setCollisionSystem(this.collisionSystem)
      // Stagger AI starting positions
      const offset = (ai.name === 'Racer B') ? -3 : (ai.name === 'Racer C') ? -6 : -9
      const aiStartPos = start.clone().addScaledVector(toCenter, offset)
      ai.position.copy(aiStartPos)
      ai.mesh.position.copy(aiStartPos)
      ai.mesh.rotation.y = angle
    })

    // Position chase camera behind car
    this.updateCamera(0)

    // Minimap canvas
    this.minimapCanvas = document.createElement('canvas')
    this.minimapCanvas.width = 200
    this.minimapCanvas.height = 200
    this.minimapCanvas.style.width = '200px'
    this.minimapCanvas.style.height = '200px'
    minimapContainer.appendChild(this.minimapCanvas)
    this.minimapCtx = this.minimapCanvas.getContext('2d')

    // Handle window resize
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    })

    this.running = true
  }

  // ... rest unchanged