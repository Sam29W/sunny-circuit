import * as THREE from 'three'

export const config = {
  // Track
  trackWidth: 28,
  trackRadius: 160,
  straightLength: 220,

  // Car
  carMass: 1200,
  maxSpeed: 65,        // units per second
  acceleration: 28,    // units/s^2
  brakeDecel: 40,
  reverseSpeed: 18,
  steeringMax: 0.55,   // radians
  steeringSpeed: 2.2,
  grip: 0.92,
  grassGrip: 0.45,
  driftThreshold: 0.85,
  driftFactor: 0.6,

  // Camera
  camHeight: 7,
  camDist: 10,

  // Game
  lapCount: 3,
  fixedDelta: 1 / 60,

  // Colors
  skyColor: 0x87ceeb,
  grassColor: 0x567d46,
  trackColor: 0x3a3a3a,
  kerbColor: 0xff2222,
  barrierColor: 0xffffff,
  treeTrunkColor: 0x3e2723,
  treeLeafColor: 0x2d5a27
}
