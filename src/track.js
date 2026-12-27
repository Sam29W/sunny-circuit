import * as THREE from 'three'
import { config } from './config.js'
import { addToScene } from './scene.js'

export function buildTrack() {
  const group = new THREE.Group()

  // Grass ground (large)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    new THREE.MeshStandardMaterial({ color: config.grassColor })
  )
  grass.rotation.x = -Math.PI / 2
  grass.receiveShadow = true
  group.add(grass)

  // Track surface (oval-ish: two straights + two curves)
  // We build it as a series of segments along a centerline.
  const centerline = []
  const segments = 64
  const radius = config.trackRadius

  // Build points: straight, curve, straight, curve
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    let x, z
    if (t < 0.25) {
      // Straight 1 (bottom)
      x = (t / 0.25 - 0.5) * config.straightLength
      z = config.trackRadius
    } else if (t < 0.5) {
      // Curve 1 (right end)
      const a = (t - 0.25) / 0.25 * Math.PI
      x = config.straightLength / 2 + Math.sin(a) * config.trackRadius
      z = config.trackRadius - Math.cos(a) * config.trackRadius
    } else if (t < 0.75) {
      // Straight 2 (top)
      x = (0.5 - (t - 0.5) / 0.25) * config.straightLength
      z = -config.trackRadius
    } else {
      // Curve 2 (left end)
      const a = (t - 0.75) / 0.25 * Math.PI
      x = -config.straightLength / 2 - Math.sin(a) * config.trackRadius
      z = -config.trackRadius + Math.cos(a) * config.trackRadius
    }
    centerline.push(new THREE.Vector3(x, 0, z))
  }

  // Create track mesh using extruded segments
  const trackWidth = config.trackWidth
  const trackGeom = new THREE.BufferGeometry()
  const trackPositions = []
  const trackNormals = []
  const trackIndices = []

  function getPointAndNormal(index) {
    const p0 = centerline[index]
    const p1 = centerline[(index + 1) % centerline.length]
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5)
    const dir = new THREE.Vector3().subVectors(p1, p0).normalize()
    const left = new THREE.Vector3(-dir.z, 0, dir.x)
    const leftPos = mid.clone().addScaledVector(left, trackWidth / 2)
    const rightPos = mid.clone().addScaledVector(left, -trackWidth / 2)
    return { left: leftPos, right: rightPos, normal: new THREE.Vector3(0, 1, 0) }
  }

  for (let i = 0; i < centerline.length; i++) {
    const { left, right, normal } = getPointAndNormal(i)
    trackPositions.push(left.x, left.z, 0)  // x, z, y (y=0)
    trackPositions.push(right.x, right.z, 0)
    trackNormals.push(0, 1, 0, 0, 1, 0)
  }

  for (let i = 0; i < centerline.length; i++) {
    const next = (i + 1) % centerline.length
    const i0 = i * 2
    const i1 = i0 + 1
    const i2 = next * 2
    const i3 = i2 + 1
    trackIndices.push(i0, i1, i2, i2, i1, i3)
  }

  trackGeom.setAttribute('position', new THREE.Float32BufferAttribute(trackPositions, 3))
  trackGeom.setAttribute('normal', new THREE.Float32BufferAttribute(trackNormals, 3))
  trackGeom.setIndex(trackIndices)

  const track = new THREE.Mesh(
    trackGeom,
    new THREE.MeshStandardMaterial({ color: config.trackColor })
  )
  track.rotation.x = -Math.PI / 2
  track.castShadow = false
  track.receiveShadow = true
  group.add(track)

  // Kerbs (inner edges)
  const kerbGeom = new THREE.BufferGeometry()
  const kerbPos = []
  const kerbIdx = []

  const kerbWidth = 1.2
  for (let i = 0; i < centerline.length; i++) {
    const p0 = centerline[i]
    const p1 = centerline[(i + 1) % centerline.length]
    const dir = new THREE.Vector3().subVectors(p1, p0).normalize()
    const left = new THREE.Vector3(-dir.z, 0, dir.x)

    // Inner kerb is offset toward center from track edge
    // Track edge is at radius +/- trackWidth/2 from centerline
    // Inner edge = centerline offset toward track center
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, p0).normalize()

    // Approximate: inner kerb is between centerline and inner edge
    const innerEdge = p0.clone().addScaledVector(toCenter, trackWidth / 2 - kerbWidth)
    const outerEdge = p0.clone().addScaledVector(toCenter, trackWidth / 2)

    const p1Center = new THREE.Vector3(0, 0, 0)
    const toCenter1 = new THREE.Vector3().subVectors(p1Center, p1).normalize()
    const innerEdge1 = p1.clone().addScaledVector(toCenter1, trackWidth / 2 - kerbWidth)
    const outerEdge1 = p1.clone().addScaledVector(toCenter1, trackWidth / 2)

    kerbPos.push(innerEdge.x, 0.02, innerEdge.z)
    kerbPos.push(outerEdge.x, 0.02, outerEdge.z)
    kerbPos.push(innerEdge1.x, 0.02, innerEdge1.z)
    kerbPos.push(outerEdge1.x, 0.02, outerEdge1.z)

    kerbNormals = kerbNormals || []
    kerbNormals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0)
  }

  // Simpler kerb approach: draw red strips along inner edges using a thin mesh
  // Build separate inner/outer edge lines
  const innerGeom = new THREE.BufferGeometry()
  const innerPos = []
  for (let i = 0; i < centerline.length; i++) {
    const p = centerline[i]
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, p).normalize()
    const inner = p.clone().addScaledVector(toCenter, trackWidth / 2 - 0.6)
    innerPos.push(inner.x, 0.03, inner.z)
  }
  innerGeom.setAttribute('position', new THREE.Float32BufferAttribute(innerPos, 3))
  const innerLine = new THREE.Line(innerGeom, new THREE.MeshBasicMaterial({ color: config.kerbColor }))
  // Line won't show thickness; instead use a thin box mesh repeated

  // Better: create kerb as thin quads along inner edge
  const kerbQuads = []
  for (let i = 0; i < centerline.length; i++) {
    const p0 = centerline[i]
    const p1 = centerline[(i + 1) % centerline.length]
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter0 = new THREE.Vector3().subVectors(trackCenter, p0).normalize()
    const toCenter1 = new THREE.Vector3().subVectors(trackCenter, p1).normalize()

    const innerW = trackWidth / 2 - 0.5
    const outerW = trackWidth / 2

    const a0 = p0.clone().addScaledVector(toCenter0, innerW)
    const b0 = p0.clone().addScaledVector(toCenter0, outerW)
    const a1 = p1.clone().addScaledVector(toCenter1, innerW)
    const b1 = p1.clone().addScaledVector(toCenter1, outerW)

    kerbQuads.push(a0, b0, a1, b1, a1, b0)
  }

  const kerbGeo = new THREE.BufferGeometry()
  kerbGeo.setAttribute('position', new THREE.Float32BufferAttribute(
    kerbQuads.flatMap(p => [p.x, 0.035, p.z]), 3
  ))
  kerbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(
    kerbQuads.flatMap(() => [0, 1, 0]), 3
  ))
  kerbGeo.setIndex(kerbQuads.map((_, i) => i))

  const kerbMesh = new THREE.Mesh(
    kerbGeo,
    new THREE.MeshStandardMaterial({ color: config.kerbColor })
  )
  kerbMesh.receiveShadow = true
  group.add(kerbMesh)

  // Barriers along outer edge
  const barrierGeom = new THREE.BoxGeometry(trackWidth * 0.9, 1.2, 2)
  const barrierMat = new THREE.MeshStandardMaterial({ color: config.barrierColor })

  for (let i = 0; i < centerline.length; i += 2) {
    const p0 = centerline[i]
    const p1 = centerline[(i + 1) % centerline.length]
    const dir = new THREE.Vector3().subVectors(p1, p0).normalize()
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5)
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, mid).normalize()
    const outer = mid.clone().addScaledVector(toCenter, trackWidth / 2 + 1)

    const barrier = new THREE.Mesh(barrierGeom, barrierMat)
    barrier.position.set(outer.x, 0.6, outer.z)
    barrier.lookAt(new THREE.Vector3(outer.x + dir.x, 0.6, outer.z + dir.z))
    barrier.castShadow = true
    barrier.receiveShadow = true
    group.add(barrier)
  }

  // Trees around the track
  const treeGeo = new THREE.ConeGeometry(2, 6, 8)
  const trunkGeo = new THREE.CylinderGeometry(0.4, 0.5, 3, 8)
  const trunkMat = new THREE.MeshStandardMaterial({ color: config.treeTrunkColor })
  const leafMat = new THREE.MeshStandardMaterial({ color: config.treeLeafColor })

  const treePositions = []
  // Place trees around the outer edge at intervals
  for (let i = 0; i < centerline.length; i += 3) {
    const p = centerline[i]
    const trackCenter = new THREE.Vector3(0, 0, 0)
    const toCenter = new THREE.Vector3().subVectors(trackCenter, p).normalize()
    const outer = p.clone().addScaledVector(toCenter, trackWidth / 2 + 6)

    // Random offset
    const angle = Math.random() * Math.PI * 2
    const dist = 3 + Math.random() * 6
    outer.x += Math.cos(angle) * dist
    outer.z += Math.sin(angle) * dist

    const tree = new THREE.Group()
    const trunk = new THREE.Mesh(trunkGeo, trunkMat)
    trunk.position.y = 1.5
    trunk.castShadow = true
    trunk.receiveShadow = true
    tree.add(trunk)

    const leaves = new THREE.Mesh(treeGeo, leafMat)
    leaves.position.y = 4.5
    leaves.castShadow = true
    leaves.receiveShadow = true
    tree.add(leaves)

    tree.position.set(outer.x, 0, outer.z)
    group.add(tree)
  }

  // Grandstands on one straight side
  const standGeo = new THREE.BoxGeometry(40, 6, 4)
  const standMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 })

  for (let i = 0; i < 3; i++) {
    const stand = new THREE.Mesh(standGeo, standMat)
    // Place on the bottom straight (z = +radius), outside
    const x = -config.straightLength / 2 + i * 20 + 10
    stand.position.set(x, 3, config.trackRadius + 8)
    stand.castShadow = true
    stand.receiveShadow = true
    group.add(stand)

    // Seats
    const seatGeo = new THREE.BoxGeometry(38, 1, 3)
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x442211 })
    const seat = new THREE.Mesh(seatGeo, seatMat)
    seat.position.set(0, 2.5, 0)
    stand.add(seat)
  }

  addToScene(group)

  return {
    centerline,
    trackWidth: config.trackWidth,
    radius: config.trackRadius,
    straightLength: config.straightLength
  }
}
