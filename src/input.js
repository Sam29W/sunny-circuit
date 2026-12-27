import * as THREE from 'three'

const keys = {}

export function initInput() {
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true
  })
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false
  })
}

export function isKey(code) {
  return keys[code] === true
}

export function getInput() {
  return {
    forward: isKey('ArrowUp') || isKey('KeyW'),
    backward: isKey('ArrowDown') || isKey('KeyS'),
    left: isKey('ArrowLeft') || isKey('KeyA'),
    right: isKey('ArrowRight') || isKey('KeyD'),
    handbrake: isKey('Space')
  }
}
