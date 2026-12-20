import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Sky } from 'three/addons/objects/Sky.js'
const $ = (id) => document.getElementById(id),
  V = T.Vector3,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(59, 1, 0.05, 650)
const renderer = new T.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)
const touch = navigator.maxTouchPoints > 0
document.body.classList.toggle('touch', touch)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1 : 1.6))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
onresize = resize
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.92
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
scene.fog = new T.FogExp2(0xf2e5d7, 0.009)
const sky = new Sky()
sky.scale.setScalar(480)
scene.add(sky)
const u = sky.material.uniforms
u.sunPosition.value.set(-0.65, 0.43, -0.65)
u.turbidity.value = 4
u.rayleigh.value = 1.3
scene.add(new T.HemisphereLight(0xfffaff, 0xabbad0, 1.95))
const sun = new T.DirectionalLight(0xffddb0, 2.45)
sun.position.set(-36, 38, -42)
sun.castShadow = true
Object.assign(sun.shadow.camera, {
  left: -36,
  right: 36,
  top: 36,
  bottom: -36,
  far: 130,
})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048)
sun.shadow.normalBias = 0.012
scene.add(sun)
let seed = 92
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const loader = new T.TextureLoader()
function texture(name) {
  const t = loader.load('./' + name + '.jpg')
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
const concrete = texture('concrete_floor_02'),
  brick = texture('brick'),
  tar = texture('asphalt_02')
const cube = new T.BoxGeometry(),
  batches = new Map(),
  dummy = new T.Object3D()
function box(x, y, z, w, h, d, color, angle = 0) {
  if (!batches.has(color)) batches.set(color, [])
  dummy.position.set(x, y, z)
  dummy.scale.set(w, h, d)
  dummy.rotation.y = angle
  dummy.updateMatrix()
  batches.get(color).push(dummy.matrix.clone())
}
function surface(x, y, z, w, h, d, map, color, scale) {
  const geo = new T.BoxGeometry(w, h, d),
    uv = geo.attributes.uv
  for (let i = 0; i < 24; i++)
    uv.setXY(
      i,
      (uv.getX(i) * (i < 8 ? d : w)) / scale,
      (uv.getY(i) * (i >= 8 && i < 16 ? d : h)) / scale,
    )
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map, color }))
  mesh.position.set(x, y, z)
  mesh.receiveShadow = mesh.castShadow = true
  scene.add(mesh)
}
const steel = 0x465059,
  trim = 0xbcb8af,
  black = 0x22292c,
  paint = 0xffac20
const floors = [],
  ramps = [],
  pads = [],
  monkeyBars = [],
  vaults = []
function slab(x, y, z, w, d, h = 0.25, color = trim) {
  floors.push({ x, y, z, w, d })
  box(x, y - h / 2, z, w, h, d, color)
}
function vaultBox(x, y, z, w, d, h = 1.05) {
  slab(x, y + h, z, w, d, h, 0x7b858c)
  box(x, y + h + 0.015, z, w + 0.04, 0.04, d + 0.04, paint)
  vaults.push({ x, y, z, w, d, h })
}
function monkeyBar(x, y, z, length, axis = 'z') {
  const alongZ = axis === 'z'
  const w = alongZ ? 1.3 : length,
    d = alongZ ? length : 1.3
  monkeyBars.push({ x, y, z, w, d, length, axis })
  // Parallel overhead rails
  for (const s of [-0.62, 0.62]) {
    box(
      x + (alongZ ? s : 0),
      y,
      z + (alongZ ? 0 : s),
      alongZ ? 0.08 : length,
      0.08,
      alongZ ? length : 0.08,
      steel,
    )
    // End support posts
    for (const end of [-length / 2, length / 2])
      box(
        x + (alongZ ? s : end),
        y - 1.45,
        z + (alongZ ? end : s),
        0.09,
        2.9,
        0.09,
        steel,
      )
  }
  // Overhead rungs
  for (let t = -length / 2 + 0.45; t <= length / 2 - 0.35; t += 0.85)
    box(
      x + (alongZ ? 0 : t),
      y,
      z + (alongZ ? t : 0),
      alongZ ? 1.24 : 0.06,
      0.06,
      alongZ ? 0.06 : 1.24,
      paint,
    )
}
function rampY(r, px, pz) {
  return r.y + (px - r.x) * r.slopeX + (pz - r.z) * r.slopeZ
}
function ramp(x, y, z, w, d, slopeX = 0, slopeZ = 0, color = 0x56748a, slick = true) {
  ramps.push({ x, y, z, w, d, slopeX, slopeZ, slick })
  const lenX = w * Math.hypot(1, slopeX),
    lenZ = d * Math.hypot(1, slopeZ)
  const g = new T.Group()
  g.position.set(x, y - 0.11, z)
  g.rotation.z = Math.atan(slopeX)
  g.rotation.x = -Math.atan(slopeZ)
  const deck = new T.Mesh(
    new T.BoxGeometry(lenX, 0.22, lenZ),
    new T.MeshStandardMaterial({
      color,
      metalness: slick ? 0.35 : 0.08,
      roughness: slick ? 0.24 : 0.78,
    }),
  )
  deck.castShadow = deck.receiveShadow = true
  g.add(deck)
  const railMat = new T.MeshStandardMaterial({ color: paint })
  const alongX = Math.abs(slopeX) >= Math.abs(slopeZ)
  for (const s of [-1, 1]) {
    const railMesh = new T.Mesh(
      new T.BoxGeometry(
        alongX ? lenX : 0.12,
        0.08,
        alongX ? 0.12 : lenZ,
      ),
      railMat,
    )
    railMesh.position.set(
      alongX ? 0 : s * (lenX / 2 - 0.06),
      0.13,
      alongX ? s * (lenZ / 2 - 0.06) : 0,
    )
    railMesh.castShadow = railMesh.receiveShadow = true
    g.add(railMesh)
  }
  scene.add(g)
}
function pad(x, y, z, boostY = 14.5, boostX = 0, boostZ = 0) {
  pads.push({ x, y, z, boostY, boostX, boostZ })
  const base = new T.Mesh(
    new T.CylinderGeometry(1.15, 1.3, 0.2, 24),
    new T.MeshStandardMaterial({ color: steel, metalness: 0.4, roughness: 0.4 }),
  )
  base.position.set(x, y + 0.1, z)
  base.castShadow = base.receiveShadow = true
  scene.add(base)
  const top = new T.Mesh(
    new T.CylinderGeometry(0.92, 0.92, 0.08, 24),
    new T.MeshStandardMaterial({
      color: 0x38d9ff,
      emissive: 0x1688aa,
      emissiveIntensity: 0.7,
    }),
  )
  top.position.set(x, y + 0.22, z)
  scene.add(top)
}
function building(x, y, z, w, d, near = true) {
  const h = y + 27
  if (near) {
    surface(
      x,
      y - h / 2 - 0.14,
      z,
      w,
      h,
      d,
      brick,
      [0xe9c9b0, 0xffedde, 0xb7a69d][Math.floor(rand() * 3)],
      3.5,
    )
    surface(x, y - 0.08, z, w + 0.14, 0.16, d + 0.14, concrete, 0xabc4e5, 4)
    floors.push({ x, y, z, w, d })
  } else
    box(
      x,
      y - h / 2,
      z,
      w,
      h,
      d,
      [0x94897f, 0xbdb6a9, 0x7f888b, 0x9e8980, 0xcdc6ba][
        Math.floor(rand() * 5)
      ],
    )
  for (let a of [-1, 1]) {
    for (let side of [0, 1]) {
      const length = side ? d : w,
        offset = (a * (side ? w : d)) / 2
      function part(l, b, out, width, height, depth, c) {
        box(
          x + (side ? offset + a * out : l),
          y + b,
          z + (side ? l : offset + a * out),
          side ? depth : width,
          height,
          side ? width : depth,
          c,
        )
      }
      part(0, -0.32, 0.04, length, 0.26, 0.24, trim)
      for (let b = -2.1; b > -h + 1; b -= 3.25) {
        if (!near) {
          part(0, b, 0.03, length - 0.65, 1.65, 0.08, steel)
          continue
        }
        for (let l = -length / 2 + 1.4; l < length / 2 - 0.75; l += 2.65) {
          part(l, b, 0.03, 1.48, 1.96, 0.1, black)
          part(l, b, 0.09, 1.28, 1.77, 0.04, rand() < 0.4 ? 0x536573 : 0x344351)
          part(l, b, 0.13, 1.32, 0.07, 0.07, trim)
          part(l, b - 1, 0.16, 1.65, 0.13, 0.4, trim)
        }
      }
      if (!near)
        for (let l = -length / 2 + 1; l < length / 2; l += 2.1)
          part(l, -h / 2, 0.095, 0.2, h, 0.11, trim)
    }
  }
  if (!near) box(x, y + 1, z, w * 0.55, 2, d * 0.45, steel)
}
for (let i = -9; i <= 9; i++)
  for (let j = -9; j <= 9; j++) {
    if (Math.abs(i) < 2 && Math.abs(j) < 2) continue
    const dist = Math.hypot(i, j)
    building(
      i * 21 + rand() * 3,
      dist < 3 ? rand() * 13 - 8 : rand() * Math.min(53, dist * 6) - 15,
      j * 21,
      12 + rand() * 6,
      13 + rand() * 5,
      false,
    )
  }
surface(0, -27, 0, 110, 0.1, 110, tar, 0x777777, 4)
for (let x of [-26, 27])
  for (let z = -40; z < 40; z += 5) box(x, -26.91, z, 0.16, 0.03, 2, trim)
function vent(x, y, z, w = 2, d = 2, h = 1) {
  slab(x, y + h, z, w, d, h, 0x939c9e)
  box(x, y + h - 0.05, z, w + 0.08, 0.1, d + 0.08, trim)
  for (let s of [-1, 1])
    for (let i = 0.18; i < h - 0.1; i += 0.095)
      box(x, y + i, z + (s * d) / 2, w - 0.3, 0.052, 0.04, steel)
  for (let i = -0.38 * w; i < 0.39 * w; i += 0.09)
    box(x + i, y + h + 0.01, z, 0.055, 0.02, d * 0.7, black)
}
function tank(x, y, z) {
  floors.push({ x, y: y + 7.45, z, w: 2.55, d: 2.55 })
  for (let a of [-1, 1])
    for (let b of [-1, 1]) box(x + a, y + 1.35, z + b, 0.18, 2.7, 0.18, steel)
  function cylinder(top, base, h, dy, color) {
    const m = new T.Mesh(
      new T.CylinderGeometry(top, base, h, 32),
      new T.MeshStandardMaterial({ color }),
    )
    m.position.set(x, y + dy, z)
    m.castShadow = m.receiveShadow = true
    scene.add(m)
  }
  cylinder(1.76, 1.76, 3.8, 4.55, 0x825741)
  for (let i = 2.7; i < 6.5; i += 0.72) cylinder(1.79, 1.79, 0.075, i, black)
  cylinder(0.12, 1.94, 1, 6.95, steel)
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    box(
      x + 1.76 * Math.sin(a),
      y + 4.55,
      z + 1.76 * Math.cos(a),
      0.024,
      3.8,
      0.02,
      0x533932,
      a,
    )
  }
}
function rail(x, y, z, d) {
  floors.push({ x, y: y + 1.12, z, w: 0.07, d })
  for (let i = 0; i <= d; i++)
    box(x, y + 0.55, z - d / 2 + i, 0.055, 1.1, 0.055, steel)
  for (let h of [0.48, 1.1]) box(x, y + h, z, 0.065, 0.065, d, steel)
}
for (const args of [
  [0, 0, 15, 12, 11],
  [0, 0.55, 0, 11, 11],
  [0, 1, -15, 12, 11],
  [16, 2, -15, 12, 12],
  [16, 1, 0, 10, 10],
  [16, 2, 15, 11, 11],
  [-16, 4, 14, 12, 13],
  [-16, -2, 0, 11, 11],
  [-16, 3, -15, 12, 12],
])
  building(...args)
vent(-4, 0, 14, 2.5, 4, 1.42)
vent(4.4, 0, 12, 2, 2, 0.95)
rail(-5.84, 0, 15, 10)
rail(5.84, 0, 15, 10)
vent(-3.6, 0.55, -1, 2.2, 5, 1.3)
vent(3.75, 0.55, 1)
tank(-3, 1, -16)
vent(3.6, 1, -15, 3.8, 2.5, 1)
slab(8, 2, -15, 6, 1, 0.3, 0x9d542c)
vent(18, 2, -18, 4, 2, 1.5)
rail(21.8, 2, -15, 11)
slab(15, 1.65, -7, 2.4, 2, 0.35, steel)
vent(16, 1, 3.5, 3, 2.8, 1.15)
tank(19, 2, 17)
tank(-19, 4, 12)
tank(-18, 3, -17)
for (let z of [-15, 0, 15]) {
  vent(
    -13,
    z === 0 ? -2 : z < 0 ? 3 : 4,
    z === 15 ? 14 : z === -15 ? -18 : z + 2,
  )
  rail(-21, z === 0 ? -2 : z < 0 ? 3 : 4, z, 10)
}
for (let [x, y, z] of [
  [0, 0, 9.7],
  [0, 0.55, -5.3],
  [16, 2, -9.2],
  [16, 2.15, 4.72],
]) {
  for (let s of [-1, 1]) {
    box(x + s * 1.1, y + 0.012, z, 1.95, 0.021, 0.17, paint)
    box(x + s * 0.36, y + 0.014, z + 1.15, 0.96, 0.022, 0.19, paint, -s * 0.64)
  }
}
// Suspended maintenance platforms and a narrow pipe bridge on the west side.
for (const [x, y, z, w, d] of [
  [-8, 2, 18, 2, 2],
  [-16, 4.6, 6, 2, 2],
  [-13, 5.3, 1, 1.8, 1.8],
  [-17, 6, -4, 1.6, 1.6],
  [-14, 5, -9, 2, 2],
]) {
  slab(x, y, z, w, d, 0.18, steel)
  for (const sign of [-1, 1]) {
    box(x + sign * (w / 2 - 0.06), y + 0.01, z, 0.12, 0.02, d, paint)
    box(x + sign * w * 0.35, (y - 6) / 2, z, 0.17, y + 6, 0.17, steel)
  }
}
slab(-8, 2.4, -14, 5, 0.65, 0.25, 0x964533)
// Inclined slide ramps, sloped skylights, and launch pads.
ramp(-19.2, 1.0, 2.5, 3.2, 10, 0, 0.6, 0x4f7894, true) // West slide chute (y=4 -> y=-2)
ramp(-8.0, 2.0, 12.0, 4.4, 3.2, -0.82, 0, 0x5c7c92, true) // West-to-center steep slide
ramp(8.25, 1.0, 15.0, 4.7, 3.6, 0.43, 0, 0x56748a, true) // East-to-center long slide
ramp(18.5, 1.5, -7.0, 2.8, 4.5, 0, -0.24, 0x56748a, true) // North-to-east slide bridge
ramp(3.6, 1.25, -2.5, 2.6, 4.4, 0, -0.32, 0x6c7c86, false) // Center launch ramp
// Pitched glass skylight on northeast roof
ramp(14.0, 2.75, -13.0, 5.2, 3.2, 0, -0.45, 0x6ea6c4, true)
ramp(14.0, 2.75, -16.2, 5.2, 3.2, 0, 0.45, 0x6ea6c4, true)
// Launch pads to vault out of the deep west pit and onto high roofs
pad(-16, -2, -3.5, 14.8, 0, -8.5)
pad(16, 1, -2.5, 11.2, 0, 5.5)
// Monkey bars spanning rooftop gaps and lanes
monkeyBar(-2.2, 3.1, 7.5, 6.4, 'z') // East start gap
monkeyBar(8.0, 4.2, -12.5, 6.4, 'x') // North bridge lane
monkeyBar(-12.5, 5.3, -7.5, 6.4, 'z') // West high lane
// Side-vault parkour barriers (amber-topped waist-high obstacles)
vaultBox(0, 0, 12.2, 3.6, 0.55)
vaultBox(0, 0.55, -2.0, 3.6, 0.55)
vaultBox(2.2, 1, -15.0, 0.55, 3.6)
vaultBox(16, 1, -1.5, 3.6, 0.55)
vaultBox(-16, 4, 15.5, 3.6, 0.55)
for (const [color, list] of batches) {
  const m = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ color }),
    list.length,
  )
  list.forEach((v, i) => m.setMatrixAt(i, v))
  m.castShadow = m.receiveShadow = true
  scene.add(m)
}
const east = [
  [0, 0, 16],
  [0, 0.55, 2],
  [0, 1, -15],
  [15, 2, -15],
  [16, 1, 0],
  [16, 2, 14],
]
const west = [
  [0, 0, 18],
  [-8, 2, 18],
  [-16, 4, 18],
  [-16, 4.6, 6],
  [-13, 5.3, 1],
  [-17, 6, -4],
  [-14, 5, -9],
  [-14, 3, -14],
  [-8, 2.4, -14],
  [0, 1, -15],
]
const slopes = [
  [-19.2, 4, 9.5],
  [-19.2, -2, -2.5],
  [-16, 3, -15],
  [0, 1, -15],
  [14, 2, -14.6],
  [16, 1, 0],
  [16, 2, 15],
  [0, 0, 15],
]
const courses = [
  east,
  west,
  [...east.slice().reverse(), ...west.slice(1)],
  slopes,
]
let route = east,
  recordKey = 'highline',
  boost = 0,
  spin = 0,
  salto = 0,
  saltoDir = 1,
  flipped = false,
  dashed = false,
  sliding = false,
  slideBlend = 0,
  activeRamp = null,
  activeBar = null,
  barPhase = 0,
  barCooldown = 0,
  barTrick = 0,
  barTrickKind = 0,
  vaultTimer = 0,
  vaultSide = 1,
  vaultBaseY = 0,
  vaultH = 1.05,
  vaultObs = null,
  trickTimer = 0
const marker = new T.Group()
scene.add(marker)
const glow = new T.MeshBasicMaterial({ color: 0xffb400 })
const gem = new T.Mesh(new T.OctahedronGeometry(0.44), glow)
gem.scale.y = 1.45
marker.add(gem)
const ring = new T.Mesh(new T.RingGeometry(0.85, 0.94, 48), glow)
ring.rotation.x = -Math.PI / 2
ring.position.y = 0.025
marker.add(ring)
const player = new T.Group()
scene.add(player)
const pivot = new T.Group()
pivot.position.y = 0.9
player.add(pivot)
const gltf = await new GLTFLoader().loadAsync('./runner.glb')
const model = gltf.scene
model.position.y = -0.9
pivot.add(model)
model.traverse((m) => {
  if (m.isMesh) {
    m.castShadow = m.receiveShadow = true
    if (m.material.name === 'Hoodie_Grey') m.material.color.set(0xb84625)
  }
})
const mixer = new T.AnimationMixer(model)
const actions = gltf.animations.map((c) => mixer.clipAction(c).play())
const bones = {}
model.traverse((o) => {
  if (o.isBone || o.name) bones[o.name] = o
})
function pose(name, rx, ry, rz, w) {
  const b = bones[name]
  if (!b || w <= 0.001) return
  if (rx !== null) b.rotation.x += w * (rx - b.rotation.x)
  if (ry !== null) b.rotation.y += w * (ry - b.rotation.y)
  if (rz !== null) b.rotation.z += w * (rz - b.rotation.z)
}
const keys = new Set(),
  velocity = new V(),
  p = player.position,
  menu = $('menu'),
  trickEl = $('trick')
let stage = 0,
  yaw = 0,
  pitch = 0.23,
  ground = true,
  grace = 0,
  buffer = 0,
  flipBuffer = 0,
  elapsed = 0,
  running = false,
  finished = false,
  air = 0,
  landImpact = 0,
  turnLean = 0
function showTrick(label) {
  if (!trickEl) return
  trickEl.textContent = label
  trickEl.classList.add('show')
  trickTimer = 0.95
}
function clock(t) {
  const digits = (n) => String(Math.floor(n)).padStart(2, '0')
  return digits(t / 60) + ':' + digits(t % 60) + '.' + digits((t * 100) % 100)
}
function hud() {
  $('score').textContent =
    String(stage).padStart(2, '0') +
    ' / ' +
    String(route.length - 1).padStart(2, '0')
  $('bars').innerHTML = route
    .slice(1)
    .map((_, i) => '<i class="' + (i < stage ? 'done' : '') + '"></i>')
    .join('')
  marker.visible = !finished
  if (!finished) marker.position.set(...route[stage + 1])
}
function reset() {
  p.set(...route[stage])
  velocity.set(0, 0, 0)
  ground = true
  activeRamp = null
  activeBar = null
  vaultObs = null
  sliding = false
  buffer =
    flipBuffer =
    air =
    spin =
    salto =
    boost =
    slideBlend =
    barPhase =
    barCooldown =
    barTrick =
    vaultTimer =
    trickTimer =
    landImpact =
    turnLean =
      0
  flipped = dashed = false
  pivot.rotation.set(0, 0, 0)
  pivot.position.y = 0.9
  if (trickEl) trickEl.classList.remove('show')
  const [x, , z] = route[stage + 1]
  yaw = Math.atan2(x - p.x, p.z - z)
  player.rotation.y = Math.PI - yaw
  pitch = 0.23
  hud()
}
function pause() {
  clearInput()
  $('title').textContent = finished ? 'Finish  ' + clock(elapsed) : 'Paused'
  $('resume').hidden = finished
  $('record').textContent = localStorage[recordKey]
    ? 'Personal best  ' + clock(+localStorage[recordKey])
    : ''
  menu.showModal()
}
$('pause').onclick = pause
$('resume').onclick = () => menu.close()
function start(index) {
  route = courses[index]
  recordKey = index ? 'highline-' + index : 'highline'
  $('course').textContent = [
    'EAST · CLASSIC',
    'WEST · HARD',
    'CIRCUIT · EXPERT',
    'SLOPES · ACROBAT',
  ][index]
  document
    .querySelectorAll('[data-course]')
    .forEach((b, i) => b.classList.toggle('selected', index === i))
  clearInput()
  stage = elapsed = 0
  running = finished = false
  reset()
  menu.close()
}
document
  .querySelectorAll('[data-course]')
  .forEach((b, i) => (b.onclick = () => start(i)))
$('course').onclick = pause
menu.oncancel = (e) => {
  if (finished) e.preventDefault()
}
const held = new Map()
let drag = null
function clearInput() {
  keys.clear()
  held.clear()
  drag = null
  buffer = flipBuffer = 0
  document
    .querySelectorAll('.pressed')
    .forEach((b) => b.classList.remove('pressed'))
}
function press(code) {
  if (code === 'KeyR') reset()
  if (code === 'Space') buffer = 0.14
  if (code === 'KeyF') flipBuffer = 0.14
  if (code === 'ShiftLeft' || code === 'ShiftRight') {
    if (!dashed) {
      boost = 0.27
      dashed = true
      running = true
      showTrick('DASH')
    }
  }
}
onkeydown = (e) => {
  if (menu.open) return
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape') {
    e.preventDefault()
    return pause()
  }
  keys.add(e.code)
  press(e.code)
}
onkeyup = (e) => keys.delete(e.code)
onblur = () => {
  clearInput()
  if (running && !menu.open) pause()
}
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = (e) => {
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    held.set(e.pointerId, button)
    button.classList.add('pressed')
    press(button.dataset.key)
  }
  button.onlostpointercapture = (e) => {
    held.delete(e.pointerId)
    button.classList.remove('pressed')
  }
}
const canvas = renderer.domElement
canvas.onpointerdown = (e) => {
  if (drag) return
  canvas.setPointerCapture(e.pointerId)
  drag = e
}
canvas.onlostpointercapture = (e) => {
  if (drag?.pointerId === e.pointerId) drag = null
}
canvas.onpointermove = (e) => {
  if (drag?.pointerId !== e.pointerId || menu.open) return
  yaw += (e.clientX - drag.clientX) * 0.006
  pitch = T.MathUtils.clamp(
    pitch + (e.clientY - drag.clientY) * 0.005,
    -0.05,
    0.94,
  )
  drag = e
}
function down(code) {
  if (keys.has(code)) return true
  for (const b of held.values()) if (b.dataset.key === code) return true
  return false
}
function tick(dt) {
  if (finished) return
  const turn =
    Number(down('ArrowRight') || down('KeyE')) -
    Number(down('ArrowLeft') || down('KeyQ'))
  yaw += turn * dt * 2.35
  const forward =
    Number(down('ArrowUp') || down('KeyW')) -
    Number(down('ArrowDown') || down('KeyS'))
  const move = new V(Number(down('KeyD')) - Number(down('KeyA')), 0, -forward)
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), -yaw)
  const slideKey = down('KeyC') || down('ControlLeft') || down('ControlRight')
  if (boost > 0 && !move.lengthSq()) move.set(Math.sin(yaw), 0, -Math.cos(yaw))
  if (turn && !move.lengthSq() && ground && !sliding)
    player.rotation.y = Math.PI - yaw
  if (move.lengthSq() || buffer > 0 || flipBuffer > 0) running = true
  if (running) elapsed += dt
  if (trickTimer > 0) {
    trickTimer -= dt
    if (trickTimer <= 0 && trickEl) trickEl.classList.remove('show')
  }
  barCooldown = Math.max(0, barCooldown - dt)
  barTrick = Math.max(0, barTrick - dt)

  // Monkey bar swinging & bar tricks
  if (activeBar) {
    const b = activeBar
    const alongZ = b.axis === 'z'
    const dirInput = alongZ ? move.z : move.x
    const spd =
      (barTrick > 0 ? 10.5 : 6.6) *
      (dirInput ? Math.sign(dirInput) : Math.sign(alongZ ? velocity.z : velocity.x) || 1)
    const targetVel = dirInput || barTrick > 0 ? spd : 0
    if (alongZ) {
      velocity.z = T.MathUtils.damp(velocity.z, targetVel, 12, dt)
      velocity.x = T.MathUtils.damp(velocity.x, (b.x - p.x) * 8, 14, dt)
    } else {
      velocity.x = T.MathUtils.damp(velocity.x, targetVel, 12, dt)
      velocity.z = T.MathUtils.damp(velocity.z, (b.z - p.z) * 8, 14, dt)
    }
    p.x += velocity.x * dt
    p.z += velocity.z * dt
    p.y = b.y - 1.72
    velocity.y = 0
    barPhase += dt * (Math.abs(alongZ ? velocity.z : velocity.x) * 1.45 + 2.2)

    if (flipBuffer > 0 && barTrick <= 0) {
      barTrick = 0.54
      barTrickKind = 1
      flipBuffer = 0
      showTrick('BAR GIANT!')
    } else if (boost > 0 && barTrick <= 0) {
      barTrick = 0.44
      barTrickKind = 2
      boost = 0
      showTrick('LACHE TWIST!')
    } else if (buffer > 0) {
      velocity.y = 9.4
      if (alongZ) velocity.z *= 1.3
      else velocity.x *= 1.3
      activeBar = null
      barCooldown = 0.35
      flipped = false
      salto = 0.56
      saltoDir = 1
      buffer = 0
      showTrick('LACHE SALTO!')
    } else {
      const dist = alongZ ? Math.abs(p.z - b.z) : Math.abs(p.x - b.x)
      if (dist > b.length / 2 + 0.15) {
        activeBar = null
        barCooldown = 0.32
        velocity.y = 5.4
        flipped = false
      }
    }
    buffer -= dt
    flipBuffer -= dt
    const barSpd = Math.hypot(velocity.x, velocity.z)
    if (barSpd > 0.2) {
      const delta = Math.atan2(velocity.x, velocity.z) - player.rotation.y
      player.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-16 * dt))
    }
    actions[0].weight = 1
    actions[1].weight = actions[2].weight = 0
    mixer.update(dt * 0.25)
    const swing = Math.sin(barPhase) * 0.52
    const legLag = Math.sin(barPhase - 0.85) * 0.65
    const reach = Math.sin(barPhase)
    const trickProg = barTrick
      ? 1 - barTrick / (barTrickKind === 1 ? 0.54 : 0.44)
      : 0
    const giantArch =
      barTrick && barTrickKind === 1 ? Math.sin(trickProg * Math.PI * 2) : 0
    const twistTuck =
      barTrick && barTrickKind === 2 ? Math.sin(trickProg * Math.PI) : 0
    pivot.position.y = 0.9 + Math.abs(reach) * 0.08
    pivot.rotation.z = reach * 0.14
    pivot.rotation.x =
      barTrick && barTrickKind === 1 ? -Math.PI * 2 * trickProg : swing * 0.48
    pivot.rotation.y =
      barTrick && barTrickKind === 2 ? Math.PI * 2 * trickProg : 0
    pose('Hips', legLag * 0.25, -reach * 0.22, reach * 0.12, 0.85)
    pose('Spine', -0.15 + giantArch * 0.4 + twistTuck * 0.5, reach * 0.28, 0, 0.85)
    pose('Chest', -0.12 + giantArch * 0.35, reach * 0.32, 0, 0.85)
    pose('Head', 0.25 - swing * 0.3, -reach * 0.2, 0, 0.8)
    pose('UpperArm_L', -2.95 + reach * 0.55 + twistTuck * 1.6, 0, 0.22, 0.9)
    pose('LowerArm_L', -0.35 - Math.max(0, -reach) * 0.75 - twistTuck * 1.1, 0, 0, 0.9)
    pose('UpperArm_R', -2.95 - reach * 0.55 + twistTuck * 1.6, 0, -0.22, 0.9)
    pose('LowerArm_R', -0.35 - Math.max(0, reach) * 0.75 - twistTuck * 1.1, 0, 0, 0.9)
    pose('UpperLeg_L', -0.2 + legLag - twistTuck * 1.1 + giantArch * 0.45, 0, 0.08, 0.85)
    pose('LowerLeg_L', 0.55 + Math.max(0, legLag) * 0.75 + twistTuck * 1.2, 0, 0, 0.85)
    pose('UpperLeg_R', -0.2 - legLag - twistTuck * 1.1 + giantArch * 0.45, 0, -0.08, 0.85)
    pose('LowerLeg_R', 0.55 + Math.max(0, -legLag) * 0.75 + twistTuck * 1.2, 0, 0, 0.85)
    pose('Foot_L', 0.45, 0, 0, 0.7)
    pose('Foot_R', 0.45, 0, 0, 0.7)
    return
  }

  // Side-vault (real 3-phase parkour speed vault: plant -> horizontal scissor pass -> squat-to-stand landing)
  if (vaultTimer > 0) {
    vaultTimer = Math.max(0, vaultTimer - dt)
    const t = 1 - vaultTimer / 0.42
    p.x += velocity.x * dt
    p.z += velocity.z * dt
    let arcY = vaultBaseY + Math.sin(t * Math.PI) * (vaultH + 0.24)
    // Never sink inside the vaulted structure: land on top of it with a squat-to-stand recovery
    let topFloor = null
    for (const f of floors) {
      if (
        f.y > vaultBaseY + 0.2 &&
        f.y <= vaultBaseY + vaultH + 0.4 &&
        Math.abs(p.x - f.x) < f.w / 2 + 0.16 &&
        Math.abs(p.z - f.z) < f.d / 2 + 0.16
      ) {
        if (!topFloor || f.y > topFloor.y) topFloor = f
      }
    }
    if (topFloor && t > 0.5 && arcY <= topFloor.y) {
      p.y = topFloor.y
      velocity.y = 0
      ground = true
      vaultTimer = 0
      vaultObs = null
      landImpact = 0.95
      pivot.rotation.set(0, 0, 0)
    } else if (vaultTimer === 0) {
      p.y = topFloor ? topFloor.y : vaultBaseY
      velocity.y = 0
      ground = true
      vaultObs = null
      landImpact = 0.95
      pivot.rotation.set(0, 0, 0)
    } else {
      p.y = topFloor && t > 0.35 ? Math.max(arcY, topFloor.y) : arcY
      velocity.y = 0
      ground = false
    }
    if (vaultTimer === 0) {
      // Fall through to normal ground squat-to-stand pose this frame
    } else {
      actions[0].weight = 0.1
      actions[1].weight = 0
      actions[2].weight = 0.9
      mixer.update(dt * 0.15)
      // 3-phase envelopes: plant (early), apex horizontal pass (mid), snap-down (late)
      const pass = Math.sin(t * Math.PI)
      const apex = Math.pow(pass, 0.75)
      const plant = Math.sin(Math.min(1, t * 1.45) * Math.PI)
      const snap = Math.max(0, (t - 0.65) / 0.35)
      pivot.position.y = 0.9 - pass * 0.12
      pivot.rotation.x = 0.48 * apex - snap * 0.2
      pivot.rotation.y = -vaultSide * 0.45 * apex
      pivot.rotation.z = vaultSide * 1.32 * apex * (1 - snap * 0.5)
      const plantArm = vaultSide > 0 ? 'UpperArm_L' : 'UpperArm_R'
      const plantFore = vaultSide > 0 ? 'LowerArm_L' : 'LowerArm_R'
      const freeArm = vaultSide > 0 ? 'UpperArm_R' : 'UpperArm_L'
      const freeFore = vaultSide > 0 ? 'LowerArm_R' : 'LowerArm_L'
      const leadLeg = vaultSide > 0 ? 'UpperLeg_R' : 'UpperLeg_L'
      const leadShin = vaultSide > 0 ? 'LowerLeg_R' : 'LowerLeg_L'
      const trailLeg = vaultSide > 0 ? 'UpperLeg_L' : 'UpperLeg_R'
      const trailShin = vaultSide > 0 ? 'LowerLeg_L' : 'LowerLeg_R'
      // Hips pike and twist sideways; chest & head stay looking forward along the run
      pose('Hips', 0.35 * apex, vaultSide * 0.75 * apex, -vaultSide * 0.35 * apex, pass)
      pose('Spine', 0.45 * apex, -vaultSide * 0.35 * apex, -vaultSide * 0.3 * apex, pass)
      pose('Chest', 0.25 * apex, -vaultSide * 0.45 * apex, 0, pass)
      pose('Head', -0.35 * apex, vaultSide * 0.5 * apex, -vaultSide * 0.75 * apex, pass)
      // Planted arm extends straight down from the horizontal torso onto the barrier (T-pose rz=0 points down!)
      pose(plantArm, -0.35 * plant, 0, 0, Math.max(plant, 0.25))
      pose(plantFore, 0, 0, 0, plant)
      // Free arm drives forward & bent like a sprinter's counterbalance
      pose(freeArm, -0.95 * apex + 0.6 * snap, null, null, pass)
      pose(freeFore, -1.35 * apex, null, null, pass)
      // Scissored parkour legs: lead knee drives high & tucked, trail leg whips behind then snaps down
      pose(leadLeg, -1.55 * apex * (1 - snap * 0.6), 0, -vaultSide * 0.35 * apex, pass)
      pose(leadShin, 1.75 * apex * (1 - snap * 0.5), 0, 0, pass)
      pose(trailLeg, -0.85 * apex + 0.45 * snap, 0, -vaultSide * 0.25 * apex, pass)
      pose(trailShin, 1.35 * apex * (1 - snap * 0.7), 0, 0, pass)
      pose('Foot_L', 0.35, 0, 0, pass)
      pose('Foot_R', 0.35, 0, 0, pass)
      return
    }
  }

  // Automatic side-vault when jumping near/next to any waist-high barrier, vent, or block
  if ((buffer > 0 || flipBuffer > 0 || boost > 0.18) && ground) {
    const dirX = move.lengthSq() ? move.x : Math.sin(yaw),
      dirZ = move.lengthSq() ? move.z : -Math.cos(yaw)
    for (const f of floors) {
      const h = f.y - p.y
      if (
        h >= 0.65 &&
        h <= 1.55 &&
        Math.abs(p.x - f.x) < f.w / 2 + 1.25 &&
        Math.abs(p.z - f.z) < f.d / 2 + 1.25
      ) {
        const toX = f.x - p.x,
          toZ = f.z - p.z
        if (toX * dirX + toZ * dirZ > -0.15) {
          vaultTimer = 0.42
          vaultBaseY = p.y
          vaultH = h
          vaultObs = f
          vaultSide = dirX * toZ - dirZ * toX >= 0 ? 1 : -1
          velocity.x = dirX * 8.4
          velocity.z = dirZ * 8.4
          velocity.y = 0
          ground = false
          sliding = false
          buffer = flipBuffer = 0
          showTrick('SIDE VAULT!')
          return
        }
      }
    }
  }

  if (ground) grace = 0.105
  else grace -= dt
  // Ground jump, automatic backflip/slide-salto, or air double-jump/salto
  const flatSpeedNow = Math.hypot(velocity.x, velocity.z)
  if (flipBuffer > 0 && grace > 0) {
    velocity.y = 9.8
    salto = 0.62
    saltoDir = forward > 0 ? 1 : -1
    if (saltoDir < 0 && !move.lengthSq()) {
      velocity.x -= Math.sin(yaw) * 3.2
      velocity.z += Math.cos(yaw) * 3.2
    }
    ground = false
    activeRamp = null
    sliding = false
    grace = buffer = flipBuffer = 0
    showTrick(saltoDir < 0 ? 'BACKFLIP!' : 'FRONT SALTO!')
  } else if (buffer > 0 && grace > 0) {
    if (forward < 0) {
      velocity.y = 9.6
      salto = 0.6
      saltoDir = -1
      showTrick('BACKFLIP!')
    } else if (sliding && flatSpeedNow > 6.5) {
      velocity.y = 9.8
      salto = 0.6
      saltoDir = 1
      showTrick('SLIDE SALTO!')
    } else {
      velocity.y = sliding ? 9.6 : 9
    }
    ground = false
    activeRamp = null
    sliding = false
    grace = buffer = 0
  } else if ((buffer > 0 || flipBuffer > 0) && !ground && !flipped) {
    velocity.y = 7.8
    flipped = true
    if (flipBuffer > 0 || forward !== 0) {
      salto = 0.56
      saltoDir = forward > 0 ? 1 : -1
      showTrick(saltoDir < 0 ? 'AIR BACKFLIP!' : 'AIR SALTO!')
    } else {
      spin = 0.52
      showTrick('360 SPIN!')
    }
    buffer = flipBuffer = 0
  }
  buffer -= dt
  flipBuffer -= dt
  boost = Math.max(0, boost - dt)
  spin = Math.max(0, spin - dt)
  salto = Math.max(0, salto - dt)

  // Determine if sliding on an inclined surface or crouch-sliding
  const slopeMag = activeRamp
    ? Math.hypot(activeRamp.slopeX, activeRamp.slopeZ)
    : 0
  const onSlideSlope =
    ground && activeRamp && (activeRamp.slick || slideKey) && slopeMag > 0.18
  const flatSpeed = Math.hypot(velocity.x, velocity.z)
  sliding = Boolean(
    onSlideSlope || (ground && slideKey && flatSpeed > 3.2 && !boost),
  )

  if (onSlideSlope) {
    const downX = -activeRamp.slopeX / slopeMag
    const downZ = -activeRamp.slopeZ / slopeMag
    const slideAccel = (activeRamp.slick ? 24 : 16) * Math.min(slopeMag, 1)
    velocity.x += downX * slideAccel * dt
    velocity.z += downZ * slideAccel * dt
    // Allow steering perpendicular to / along the slope while sliding
    velocity.x += move.x * 9 * dt
    velocity.z += move.z * 9 * dt
    const maxSlide = slideKey ? 16.5 : 14
    const cur = Math.hypot(velocity.x, velocity.z)
    if (cur > maxSlide) {
      velocity.x *= maxSlide / cur
      velocity.z *= maxSlide / cur
    }
  } else if (sliding) {
    velocity.x = T.MathUtils.damp(velocity.x, 0, 2.2, dt)
    velocity.z = T.MathUtils.damp(velocity.z, 0, 2.2, dt)
  } else {
    const accel = boost ? 32 : ground ? 18 : move.lengthSq() ? 6 : 2
    for (const a of ['x', 'z'])
      velocity[a] = T.MathUtils.damp(
        velocity[a],
        move[a] * (boost ? 13 : 7.8),
        accel,
        dt,
      )
  }

  for (const a of ['x', 'z']) {
    const old = p[a]
    p[a] += velocity[a] * dt
    for (const f of floors)
      if (
        p.y < f.y - 0.01 &&
        Math.abs(p.x - f.x) < f.w / 2 + 0.16 &&
        Math.abs(p.z - f.z) < f.d / 2 + 0.16
      ) {
        p[a] = old
        velocity[a] = 0
        break
      }
  }
  const prev = p.y
  const prevVelY = velocity.y
  const wasGround = ground
  const wasRamp = activeRamp
  velocity.y -= 23 * dt
  p.y += velocity.y * dt
  ground = false
  activeRamp = null
  for (const f of floors)
    if (
      prev >= f.y - 0.02 &&
      p.y <= f.y &&
      Math.abs(p.x - f.x) < f.w / 2 + 0.16 &&
      Math.abs(p.z - f.z) < f.d / 2 + 0.16
    ) {
      p.y = f.y
      velocity.y = 0
      ground = true
    }
  for (const r of ramps)
    if (
      Math.abs(p.x - r.x) < r.w / 2 + 0.16 &&
      Math.abs(p.z - r.z) < r.d / 2 + 0.16
    ) {
      const ry = rampY(r, p.x, p.z)
      const snap = wasRamp === r ? 0.55 : 0.2
      if (prev >= ry - 0.35 && p.y <= ry + snap && velocity.y <= 3) {
        p.y = ry
        velocity.y = 0
        ground = true
        activeRamp = r
      }
    }
  // Launch pads
  for (const padItem of pads)
    if (
      Math.hypot(p.x - padItem.x, p.z - padItem.z) < 1.15 &&
      Math.abs(p.y - padItem.y) < 0.55 &&
      velocity.y <= 1
    ) {
      velocity.y = padItem.boostY
      velocity.x += padItem.boostX
      velocity.z += padItem.boostZ
      ground = false
      activeRamp = null
      sliding = false
      flipped = false
      salto = 0.65
      saltoDir = 1
      running = true
      showTrick('LAUNCH SALTO!')
    }
  // Grab overhead monkey bars when airborne
  if (!ground && barCooldown <= 0) {
    for (const bar of monkeyBars)
      if (
        Math.abs(p.x - bar.x) < bar.w / 2 + 0.35 &&
        Math.abs(p.z - bar.z) < bar.d / 2 + 0.35 &&
        Math.abs(p.y + 1.72 - bar.y) < 0.72
      ) {
        activeBar = bar
        barPhase = 0
        barTrick = 0
        salto = spin = 0
        flipped = dashed = false
        p.y = bar.y - 1.72
        velocity.y = 0
        showTrick('MONKEY BARS')
        break
      }
  }
  if (ground) {
    if (!wasGround && prevVelY < -4.5)
      landImpact = Math.min(1, Math.abs(prevVelY) / 13.5)
    flipped = false
    if (!boost) dashed = false
  }
  landImpact = T.MathUtils.damp(landImpact, 0, 11, dt)
  const minY = Math.min(
    route[stage][1],
    route[stage + 1]?.[1] ?? route[stage][1],
  )
  if (p.y < minY - 6) reset()
  if (ground && p.distanceTo(marker.position) < 1.36) {
    finished = ++stage === route.length - 1
    hud()
    if (finished) {
      if (!localStorage[recordKey] || elapsed < +localStorage[recordKey])
        localStorage[recordKey] = elapsed
      pause()
    }
  }
  const speed = Math.hypot(velocity.x, velocity.z)
  let yawDelta = 0
  if (speed > 0.2 && (!turn || move.lengthSq() || !ground || sliding)) {
    const delta = Math.atan2(velocity.x, velocity.z) - player.rotation.y
    yawDelta = Math.atan2(Math.sin(delta), Math.cos(delta))
    player.rotation.y += yawDelta * (1 - Math.exp(-18 * dt))
  }
  const targetLean = T.MathUtils.clamp(
    yawDelta * Math.min(speed / 6, 1.2) * 0.45,
    -0.38,
    0.38,
  )
  turnLean = T.MathUtils.damp(turnLean, targetLean, 10, dt)
  const run = sliding ? 0 : Math.min(speed / 5, 1)
  actions[0].weight = 1 - run
  actions[1].weight = 0
  actions[2].weight = run
  mixer.update(dt * (ground && !sliding ? 1.27 + speed * 0.04 : 0.18))
  air = T.MathUtils.damp(air, ground ? 0 : 1, 17, dt)
  slideBlend = T.MathUtils.damp(slideBlend, sliding ? 1 : 0, 14, dt)
  const saltoPhase = salto ? 1 - salto / 0.62 : 0
  const tuck = salto ? Math.pow(Math.sin(Math.min(1, saltoPhase) * Math.PI), 0.75) : 0
  const spinTuck = spin ? Math.sin((1 - spin / 0.52) * Math.PI) : 0
  pivot.rotation.y = spin ? Math.PI * 2 * (1 - spin / 0.52) : 0
  pivot.rotation.z = T.MathUtils.damp(
    pivot.rotation.z,
    -turnLean * (sliding ? 1.35 : 0.75),
    14,
    dt,
  )
  pivot.rotation.x = salto
    ? saltoDir * Math.PI * 2 * saltoPhase
    : boost * 1.05 - slideBlend * 0.36 + landImpact * 0.28 + run * 0.08
  pivot.position.y = 0.9 - slideBlend * 0.42 - landImpact * 0.24

  // Dynamic air pose: rising (knees up, arms up) vs falling (reaching for landing)
  if (air > 0.01) {
    const rise = T.MathUtils.clamp(velocity.y / 9, -1, 1)
    const flutter = Math.sin(elapsed * 11) * 0.14
    pose('Spine', 0.22 - rise * 0.25, 0, -turnLean * 0.4, air)
    pose('Chest', 0.15 - rise * 0.2, 0, -turnLean * 0.4, air)
    pose('Head', -0.15 - rise * 0.25, 0, 0, air)
    pose('UpperLeg_L', -0.95 - rise * 0.35, 0, 0.08, air)
    pose('LowerLeg_L', 1.15 + rise * 0.45, 0, 0, air)
    pose('UpperLeg_R', 0.35 - rise * 0.55, 0, -0.08, air)
    pose('LowerLeg_R', 0.75 + rise * 0.35, 0, 0, air)
    pose('UpperArm_L', -0.55 - rise * 0.85 + flutter, null, null, air)
    pose('LowerArm_L', -0.85, null, null, air)
    pose('UpperArm_R', -0.35 - rise * 0.75 - flutter, null, null, air)
    pose('LowerArm_R', -0.75, null, null, air)
  }

  // Expressive cannonball tuck for backflips & front saltos
  if (tuck > 0.01) {
    const curl = saltoDir > 0 ? 1 : -1
    pose('Spine', 0.65 * curl, 0, 0, tuck)
    pose('Chest', 0.55 * curl, 0, 0, tuck)
    pose('Head', 0.45 * curl, 0, 0, tuck)
    pose('UpperLeg_L', -1.85, 0, null, tuck)
    pose('LowerLeg_L', 2.25, 0, null, tuck)
    pose('UpperLeg_R', -1.85, 0, null, tuck)
    pose('LowerLeg_R', 2.25, 0, null, tuck)
    pose('UpperArm_L', -1.15, null, null, tuck)
    pose('LowerArm_L', -1.65, null, null, tuck)
    pose('UpperArm_R', -1.15, null, null, tuck)
    pose('LowerArm_R', -1.65, null, null, tuck)
  }

  // Tighter athletic spin pose on 360 double-jump
  if (spinTuck > 0.01) {
    pose('UpperArm_L', -0.9, null, null, spinTuck)
    pose('LowerArm_L', -1.4, null, null, spinTuck)
    pose('UpperArm_R', -0.9, null, null, spinTuck)
    pose('LowerArm_R', -1.4, null, null, spinTuck)
    pose('UpperLeg_L', -1.1, 0, null, spinTuck)
    pose('LowerLeg_L', 1.45, 0, null, spinTuck)
  }

  // Sleek grounded parkour slide pose (low knee/boot slide, arms bent for balance)
  if (slideBlend > 0.01) {
    pose('Hips', 0.05, 0.25, -turnLean * 0.3, slideBlend)
    pose('Spine', 0.15, -0.15, -turnLean * 0.2, slideBlend)
    pose('Chest', 0.12, -0.15, 0, slideBlend)
    pose('Head', 0.15, -0.1, 0, slideBlend)
    // Front leg forward & slightly bent skimming the surface; back leg tucked under
    pose('UpperLeg_L', -0.78, 0, null, slideBlend)
    pose('LowerLeg_L', 0.38, 0, null, slideBlend)
    pose('Foot_L', -0.2, 0, null, slideBlend)
    pose('UpperLeg_R', 0.28, 0, null, slideBlend)
    pose('LowerLeg_R', 1.65, 0, null, slideBlend)
    // Keep arms down (preserve idle rz) and bent cleanly for balance
    pose('UpperArm_L', -0.55, null, null, slideBlend)
    pose('LowerArm_L', -0.95, null, null, slideBlend)
    pose('UpperArm_R', 0.45, null, null, slideBlend)
    pose('LowerArm_R', -0.85, null, null, slideBlend)
  }

  // Landing impact squash & knee absorption
  if (landImpact > 0.01 && ground && !sliding) {
    pose('Spine', 0.55, 0, 0, landImpact * 0.85)
    pose('Chest', 0.35, 0, 0, landImpact * 0.85)
    pose('Head', -0.35, 0, 0, landImpact * 0.7)
    pose('UpperLeg_L', -1.05, 0, 0.12, landImpact * 0.85)
    pose('LowerLeg_L', 1.55, 0, 0, landImpact * 0.85)
    pose('UpperLeg_R', -0.85, 0, -0.12, landImpact * 0.85)
    pose('LowerLeg_R', 1.35, 0, 0, landImpact * 0.85)
    pose('UpperArm_L', 0.45, 0, 0.75, landImpact * 0.8)
    pose('UpperArm_R', 0.45, 0, -0.75, landImpact * 0.8)
  }

  // Subtle upper-body turn banking while running
  if (ground && !sliding && Math.abs(turnLean) > 0.02) {
    pose('Spine', null, null, -turnLean * 0.55, 0.5)
    pose('Chest', null, -turnLean * 0.4, -turnLean * 0.55, 0.5)
  }
}
reset()
$('hint').textContent = ''
let last = performance.now()
renderer.setAnimationLoop((now) => {
  let dt = Math.min(0.08, (now - last) / 1000)
  last = now
  while (dt > 0 && !menu.open) {
    const step = Math.min(dt, 1 / 120)
    tick(step)
    dt -= step
  }
  $('time').textContent = clock(elapsed)
  gem.position.y = 1.95 + 0.13 * Math.sin(now * 0.003)
  gem.rotation.y = now * 0.002
  const aim = p.clone().add(new V(0, 1.3, 0))
  const dir = new V(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  )
  let distance = camera.aspect < 0.8 ? 5.4 : 4.4
  for (const f of floors) {
    const hit = new T.Ray(aim, dir).intersectBox(
      new T.Box3(
        new V(f.x - f.w / 2, -28, f.z - f.d / 2),
        new V(f.x + f.w / 2, f.y + 0.12, f.z + f.d / 2),
      ),
      new V(),
    )
    if (hit)
      distance = Math.min(distance, Math.max(0.7, hit.distanceTo(aim) - 0.15))
  }
  camera.position.copy(aim).addScaledVector(dir, distance)
  camera.lookAt(aim)
  const target = marker.position.clone().sub(p)
  const angle = Math.atan2(target.x, -target.z) - yaw
  $('hint').textContent =
    Math.cos(angle) < 0.8 && !finished
      ? Math.sin(angle) > 0
        ? 'TURN RIGHT  →'
        : '←  TURN LEFT'
      : ''
  renderer.render(scene, camera)
})
