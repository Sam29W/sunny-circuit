import * as THREE from 'three'
import { config } from './config.js'
import { initScene, render, scene, camera, renderer } from './scene.js'
import { initInput, getInput } from './input.js'
import { Car } from './car.js'
import { CollisionSystem } from './collision.js'
import { buildTrack } from './track.js'
import { LapSystem } from './laps.js'
import { AICar, createAICars } from './aiCar.js'
import { Skybox } from './skybox.js'
import { ParticleSystem } from './particles.js'

export class Game {
  constructor() {
    this.car = null
    this.aiCars = []
    this.trackInfo = null
    this.collisionSystem = null
    this.lapSystem = null
    this.skybox = null
    this.particles = null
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

    // Create skybox
    this.skybox = new Skybox(scene)

    // Create particle system
    this.particles = new ParticleSystem()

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
    const minimapContainer = document.getElementById('minimap-container')
    this.minimapCanvas = document.createElement('canvas')
    this.minimapCanvas.width = 200
    this.minimapCanvas.height = 200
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

  startRace() {
    this.gameState = 'playing'
    this.lapSystem.startRace()
  }

  pause() {
    this.gameState = 'paused'
  }

  resume() {
    this.gameState = 'playing'
  }

  updateCamera(delta) {
    const carPos = this.car.position
    const forward = this.car.getForward()

    const idealPos = carPos.clone()
      .addScaledVector(forward, config.camDist)
      .add(new THREE.Vector3(0, config.camHeight, 0))

    const lerpFactor = Math.min(1, delta * 8)
    camera.position.lerpVectors(camera.position, idealPos, lerpFactor)

    const lookTarget = carPos.clone().add(new THREE.Vector3(0, 1, 0))
    camera.lookAt(lookTarget)
  }

  updateMinimap() {
    if (!this.minimapCtx) return
    const ctx = this.minimapCtx
    const w = this.minimapCanvas.width
    const h = this.minimapCanvas.height
    const cx = w / 2
    const cy = h / 2
    const scale = 0.35

    ctx.clearRect(0, 0, w, h)

    // Draw track as line
    ctx.strokeStyle = '#cccccc'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < this.trackInfo.centerline.length; i++) {
      const p = this.trackInfo.centerline[i]
      const x = cx + p.x * scale
      const y = cy + p.z * scale
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.stroke()

    // Draw player
    const playerPos = this.car.position
    const px = cx + playerPos.x * scale
    const py = cy + playerPos.z * scale
    ctx.fillStyle = '#ff3333'
    ctx.beginPath()
    ctx.arc(px, py, 4, 0, Math.PI * 2)
    ctx.fill()

    // Draw AI cars
    const aiColors = ['#33ff33', '#3333ff', '#ffff33']
    this.aiCars.forEach((ai, i) => {
      const ax = cx + ai.position.x * scale
      const ay = cy + ai.position.z * scale
      ctx.fillStyle = aiColors[i]
      ctx.beginPath()
      ctx.arc(ax, ay, 3, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  update(delta) {
    if (this.gameState !== 'playing') return

    const input = getInput()
    this.car.update(input, delta)
    this.lapSystem.update(this.car.position)

    // Update AI cars
    this.aiCars.forEach(ai => ai.update(delta, this.trackInfo, this.lapSystem))

    this.updateCamera(delta)
    this.updateMinimap()

    // Update skybox position to follow camera
    this.skybox.update()

    // Update particles
    this.particles.update(delta)

    // Check if player finished
    if (this.lapSystem.isFinished()) {
      this.gameState = 'finished'
      this.showResults()
    }
  }

  showResults() {
    const resultsList = document.getElementById('results-list')
    resultsList.innerHTML = ''

    const results = [
      { name: 'Player', time: this.lapSystem.getTotalTime(), isPlayer: true, place: 1 },
      { name: 'Racer B', time: this.lapSystem.getTotalTime() + 2.5, isPlayer: false, place: 2 },
      { name: 'Racer C', time: this.lapSystem.getTotalTime() + 5.2, isPlayer: false, place: 3 },
      { name: 'Racer D', time: this.lapSystem.getTotalTime() + 8.1, isPlayer: false, place: 4 }
    ]

    results.forEach((r) => {
      const row = document.createElement('div')
      row.className = 'results-row'
      if (r.isPlayer) row.classList.add('player')
      if (r.place === 1) row.classList.add('winner')
      row.innerHTML = `
        <span>#${r.place} ${r.name}</span>
        <span>${r.time.toFixed(2)}s</span>
      `
      resultsList.appendChild(row)
    })

    document.getElementById('results-title').textContent =
      results[0].isPlayer ? '🏆 VICTORY!' : 'RACE FINISHED'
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
