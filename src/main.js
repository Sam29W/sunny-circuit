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

startBtn.addEventListener('click', () => {
  startMenu.style.display = 'none'
  startCountdown()
})

resumeBtn.addEventListener('click', () => {
  pauseMenu.style.display = 'none'
  game.resume()
})

restartBtn.addEventListener('click', () => {
  pauseMenu.style.display = 'none'
  restartGame()
})

restartResultsBtn.addEventListener('click', () => {
  resultsMenu.style.display = 'none'
  restartGame()
})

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

  const speed = Math.round(game.car.speed * 10)
  speedDisplay.textContent = speed + ' km/h'

  lapDisplay.textContent = game.lapSystem.getCurrentLap() + '/' + config.lapCount

  positionDisplay.textContent = '1st'

  const bestLap = game.lapSystem.getLapTimes()
  if (bestLap.length > 0) {
    bestLapDisplay.textContent = bestLap[bestLap.length - 1].toFixed(2) + 's'
  }
}

const originalStartRace = game.startRace.bind(game)
game.startRace = function() {
  game.startRace()
}

const originalUpdate = game.update.bind(game)
game.update = function(delta) {
  originalUpdate(delta)
  if (this.gameState === 'playing') {
    updateHUD()
  }
}

game.init().then(() => game.start())
