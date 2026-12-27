import * as THREE from 'three'
import { config } from './config.js'

export class CollisionSystem {
  constructor(centerline, trackWidth, radius, straightLength) {
    this.centerline = centerline
    this.trackWidth = trackWidth
    this.radius = radius
    this.straightLength = straightLength
  }

  // Get the signed lateral distance from centerline at the nearest point
  // Positive = outside of track, negative = inside
  getLateralOffset(position) {
    // Find nearest point on centerline by sampling
    let minDist = Infinity
    let nearestIndex = 0
    let nearestT = 0

    for (let i = 0; i < this.centerline.length - 1; i++) {
      const p0 = this.centerline[i]
      const p1 = this.centerline[i + 1]
      const t = this.closestPointOnSegment(position, p0, p1)
      const closest = new THREE.Vector3().lerpVectors(p0, p1, t)
      const dist = position.distanceTo(closest)
      if (dist < minDist) {
        minDist = dist
        nearestIndex = i
        nearestT = t
      }
    }

    // Determine side: is position to the left or right of centerline direction?
    const p0 = this.centerline[nearestIndex]
    const p1 = this.centerline[(nearestIndex + 1) % this.centerline.length]
    const dir = new THREE.Vector3().subVectors(p1, p0).normalize()
    const toPoint = new THREE.Vector3().subVectors(position,
      new THREE.Vector3().lerpVectors(p0, p1, nearestT))
    const cross = dir.cross(toPoint) // y component: positive = left, negative = right

    const side = cross.y > 0 ? 1 : -1
    return { dist: minDist, side, nearestIndex }
  }

  closestPointOnSegment(point, a, b) {
    const ab = new THREE.Vector3().subVectors(b, a)
    const ap = new THREE.Vector3().subVectors(point, a)
    const t = ap.dot(ab) / ab.dot(ab)
    return Math.max(0, Math.min(1, t))
  }

  // Check if car is on track surface (between inner and outer edges)
  isOnTrack(position) {
    const result = this.getLateralOffset(position)
    const absDist = Math.abs(result.dist)
    return absDist <= this.trackWidth / 2 + 0.5
  }

  // Check barrier collision (outer edge of track)
  checkBarrierCollision(position) {
    const result = this.getLateralOffset(position)
    const absDist = Math.abs(result.dist)

    // Barrier is just outside the track edge
    if (absDist > this.trackWidth / 2 + 0.8) {
      // Push back to edge and reflect velocity
      const pushDist = absDist - (this.trackWidth / 2 + 0.8)
      const pushDir = new THREE.Vector3(
        result.side > 0 ? 1 : -1, 0, 0
      )
      // Apply bounce: reduce speed and bounce off barrier
      return {
        hit: true,
        pushDist,
        side: result.side
      }
    }
    return { hit: false }
  }

  // Check kerb collision (inner edge, just inside track boundary)
  checkKerbs(position) {
    const result = this.getLateralOffset(position)
    const absDist = Math.abs(result.dist)

    // Kerbs are near the inner edge
    const innerEdge = this.trackWidth / 2 - 1.2
    const outerEdge = this.trackWidth / 2 + 0.3

    if (absDist > innerEdge && absDist < outerEdge) {
      return {
        hit: true,
        depth: absDist - innerEdge,
        side: result.side
      }
    }
    return { hit: false }
  }
}
