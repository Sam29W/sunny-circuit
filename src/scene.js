import * as THREE from 'three'
import { config } from './config.js'

let renderer, scene, camera, light, ambientLight

export function initScene() {
  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  document.body.appendChild(renderer.domElement)

  // Scene
  scene = new THREE.Scene()
  scene.background = new THREE.Color(config.skyColor)
  scene.fog = new THREE.Fog(config.skyColor, 60, 400)

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 800)

  // Ambient light
  ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
  scene.add(ambientLight)

  // Directional light (sun)
  light = new THREE.DirectionalLight(0xffffff, 1.2)
  light.position.set(80, 100, 40)
  light.castShadow = true
  light.shadow.mapSize.width = 2048
  light.shadow.mapSize.height = 2048
  light.shadow.camera.near = 10
  light.shadow.camera.far = 300
  light.shadow.camera.left = -120
  light.shadow.camera.right = 120
  light.shadow.camera.top = 120
  light.shadow.camera.bottom = -120
  scene.add(light)

  // Resize handler
  window.addEventListener('resize', onResize)

  return { scene, camera, renderer, light, ambientLight }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

export function render() {
  renderer.render(scene, camera)
}

export function addToScene(obj) {
  scene.add(obj)
}

export function removeFromScene(obj) {
  scene.remove(obj)
}

export { scene, camera, renderer, light, ambientLight }
