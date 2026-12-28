import * as THREE from 'three'
import { config } from './config.js'

export class LapSystem {
  constructor(centerline) {
    this.centerline = centerline
    this.currentLap = 1
    this.maxLaps = config.lapCount
    this.finished = false
    this.checkpoints = []
    this.lastCheckpointIndex = 0
    this.startTime = null
    this.lapTimes = []
    this.currentLapStartTime = null
    this.raceStarted = false

    // Place checkpoints evenly around track
    const numCheckpoints = Math.max(8, Math.floor(centerline.length / 4))
    for (let i = 0; i < numCheckpoints; i++) {
      const idx = Math.floor((i / numCheckpoints) * centerline.length)
      this.checkpoints.push(centerline[idx].clone())
    }
  }

  update(position) {
    if (this.finished) return

    // Find nearest checkpoint ahead of car
    const nearestIdx = this.findNearestCheckpointIndex(position)

    // Check if car passed a checkpoint
    if (nearestIdx > this.lastCheckpointIndex ||
        (this.lastCheckpointIndex > 0 && nearestIdx < this.lastCheckpointIndex / 2)) {
      // Passed a checkpoint (wrapped around)
      if (this.lastCheckpointIndex > 0 && nearestIdx < this.lastCheckpointIndex) {
        // Completed a lap
        this.completeLap()
      }
      this.lastCheckpointIndex = nearestIdx
    }
  }

  findNearestCheckpointIndex(position) {
    let minDist = Infinity
    let nearestIdx = 0
    for (let i = 0; i < this.checkpoints.length; i++) {
      const dist = position.distanceTo(this.checkpoints[i])
      if (dist < minDist) {
        minDist = dist
        nearestIdx = i
      }
    }
    return nearestIdx
  }

  startRace() {
    this.startTime = performance.now()
    this.currentLapStartTime = this.startTime
    this.raceStarted = true
  }

  completeLap() {
    const now = performance.now()
    const lapTime = (now - this.currentLapStartTime) / 1000
    this.lapTimes.push(lapTime)
    this.currentLapStartTime = now
    this.currentLap++

    if (this.currentLap > this.maxLaps) {
      this.finished = true
    }
  }

  getCurrentLap() {
    return Math.min(this.currentLap, this.maxLaps + 1)
  }

  getLapTimes() {
    return [...this.lapTimes]
  }

  getCurrentLapTime() {
    if (!this.currentLapStartTime) return 0
    return (performance.now() - this.currentLapStartTime) / 1000
  }

  getTotalTime() {
    if (!this.startTime) return 0
    return (performance.now() - this.startTime) / 1000
  }

  isFinished() {
    return this.finished
  }

  getPositionPercent() {
    return Math.min(this.currentLap / this.maxLaps, 1)
  }
}
