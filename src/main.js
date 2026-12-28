import { Game } from './game.js'

const game = new Game()
window.game = game

// UI elements
const startMenu = document.getElementById('start-menu')
const pauseMenu = document.getElementById('pause-menu')
const resultsMenu = document.getElementById('results-menu')
const startBtn = document.getElementById('start-btn')
const resumeBtn = document.getElementById('resume-btn')
const restartBtn = document.getElementById('restart-btn')
const restartResultsBtn = document.getElementById('restart-results-btn')
const countdownEl = document.getElementById('countdown')

const speedDisplay = document.getElementById('speed-display')
const lapDisplay = document.getElementById('lap-display')
const positionDisplay = document.getElementById('position-display')
const bestLapDisplay = document.getElementById('bestlap-display')
const resultsList = document.getElementById('results-list')
const resultsTitle = document.getElementById('results-title')

let countdownInterval = null

// Start menu
startBtn.addEventListener('click', () => {
  startMenu.style.display = 'none'
  startCountdown()
})

// Resume
resumeBtn.addEventListener('click', () => {
  pauseMenu.style.display = 'none'
  game.resume()
})

// Restart from pause
restartBtn.addEventListener('click', () => {
  pauseMenu.style.display = 'none'
  restartGame()
})

// Restart from results
restartResultsBtn.addEventListener('click', () => {
  resultsMenu.style.display = 'none'
  restartGame()
})

// Keyboard pause
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && game.gameState === 'playing') {
    e.preventDefault()
    pauseMenu.style.display = 'flex'
    game.pause()
  }
})

function startCountdown() {
  countdownEl.style.display = 'block'
  let count = 3
  countdownEl.textContent = count

  countdownInterval = setInterval(() => {
    count--
    if (count > 0) {
      countdownEl.textContent = count
    } else {
      countdownEl.style.display = 'none'
      clearInterval(countdownInterval)
      game.startRace()
    }
  }, 1000)
}

function restartGame() {
  location.reload()
}

function updateHUD() {
  if (!game || game.gameState !== 'playing') return

  const speed = Math.round(game.car.speed * 10) // approximate km/h
  speedDisplay.textContent = speed + ' km/h'

  lapDisplay.textContent = game.lapSystem.getCurrentLap() + '/' + config.lapCount

  // Position: player is 1st for now (single player)
  positionDisplay.textContent = '1st'

  const bestLap = game.lapSystem.getLapTimes()
  if (bestLap.length > 0) {
    bestLapDisplay.textContent = bestLap[bestLap.length - 1].toFixed(2) + 's'
  }
}

import { config } from './config.js'

// Sound system using Web Audio API
class SoundSystem {
  constructor() {
    this.ctx = null
    this.engineOsc = null
    this.engineGain = null
    this.isPlaying = false
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      this.ctx = new AudioContext()
    }
  }

  start() {
    if (this.isPlaying || !this.ctx) return
    this.ctx.resume()

    // Engine tone - two oscillators for a richer sound
    this.engineOsc = this.ctx.createOscillator()
    this.engineOsc.type = 'sawtooth'
    this.engineOsc.frequency.setValueAtTime(110, this.ctx.currentTime)

    this.engineGain = this.ctx.createGain()
    this.engineGain.gain.setValueAtTime(0.3, this.ctx.currentTime)

    this.engineOsc.connect(this.engineGain)
    this.engineGain.connect(this.ctx.destination)

    this.engineOsc.start()
    this.isPlaying = true
  }

  stop() {
    if (!this.isPlaying) return
    if (this.engineGain) {
      this.engineGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5)
    }
    if (this.engineOsc) {
      this.engineOsc.stop(this.ctx.currentTime + 0.5)
    }
    this.isPlaying = false
  }

  update(speed) {
    if (!this.isPlaying || !this.engineOsc || !this.engineGain) return

    // Map speed to pitch (110 Hz to 440 Hz)
    const normalizedSpeed = Math.min(speed / config.maxSpeed, 1)
    const targetFreq = 110 + normalizedSpeed * 330

    // Smooth frequency change
    this.engineOsc.frequency.exponentialRampToValueAtTime(
      Math.max(targetFreq, 55),
      this.ctx.currentTime + 0.05
    )

    // Map speed to volume
    const targetGain = 0.1 + normalizedSpeed * 0.4
    this.engineGain.gain.exponentialRampToValueAtTime(
      Math.max(targetGain, 0.01),
      this.ctx.currentTime + 0.05
    )
  }
}

const sound = new SoundSystem()

// Expose sound globally for game to access
window.sound = sound

// Hook into game start
const originalStartRace = game.startRace.bind(game)
game.startRace = function() {
  sound.init()
  sound.start()
  originalStartRace()
}

// Override game loop to update HUD
const originalUpdate = game.update.bind(game)
game.update = function(delta) {
  originalUpdate(delta)
  if (this.gameState === 'playing') {
    updateHUD()
  }
}

game.init().then(() => game.start())
