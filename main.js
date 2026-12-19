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
const floors = []
function slab(x, y, z, w, d, h = 0.25, color = trim) {
  floors.push({ x, y, z, w, d })
  box(x, y - h / 2, z, w, h, d, color)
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
const courses = [east, west, [...east.slice().reverse(), ...west.slice(1)]]
let route = east,
  recordKey = 'highline',
  boost = 0,
  spin = 0,
  flipped = false,
  dashed = false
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
const gltf = await new GLTFLoader().loadAsync('./runner.glb')
const model = gltf.scene
player.add(model)
model.traverse((m) => {
  if (m.isMesh) {
    m.castShadow = m.receiveShadow = true
    if (m.material.name === 'Hoodie_Grey') m.material.color.set(0xb84625)
  }
})
const mixer = new T.AnimationMixer(model)
const actions = gltf.animations.map((c) => mixer.clipAction(c).play())
const bone = (name) => model.getObjectByName(name)
const keys = new Set(),
  velocity = new V(),
  p = player.position,
  menu = $('menu')
let stage = 0,
  yaw = 0,
  pitch = 0.23,
  ground = true,
  grace = 0,
  buffer = 0,
  elapsed = 0,
  running = false,
  finished = false,
  air = 0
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
  buffer = air = spin = boost = 0
  flipped = dashed = false
  model.rotation.y = 0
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
  buffer = 0
  document
    .querySelectorAll('.pressed')
    .forEach((b) => b.classList.remove('pressed'))
}
function press(code) {
  if (code === 'KeyR') reset()
  if (code === 'Space') buffer = 0.14
  if (code === 'ShiftLeft' || code === 'ShiftRight') {
    if (!dashed) {
      boost = 0.27
      dashed = true
      running = true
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
  if (boost > 0 && !move.lengthSq()) move.set(Math.sin(yaw), 0, -Math.cos(yaw))
  if (turn && !move.lengthSq() && ground) player.rotation.y = Math.PI - yaw
  if (move.lengthSq() || buffer > 0) running = true
  if (running) elapsed += dt
  if (ground) grace = 0.105
  else grace -= dt
  if (buffer > 0 && grace > 0) {
    velocity.y = 9
    ground = false
    grace = buffer = 0
  } else if (buffer > 0 && !ground && !flipped) {
    velocity.y = 7.6
    spin = 0.52
    flipped = true
    buffer = 0
  }
  buffer -= dt
  boost = Math.max(0, boost - dt)
  spin = Math.max(0, spin - dt)
  model.rotation.y = spin ? Math.PI * 2 * (1 - spin / 0.52) : 0
  model.rotation.x = boost * 0.95
  const accel = boost ? 32 : ground ? 18 : move.lengthSq() ? 6 : 2
  for (const a of ['x', 'z']) {
    velocity[a] = T.MathUtils.damp(
      velocity[a],
      move[a] * (boost ? 13 : 7.8),
      accel,
      dt,
    )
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
  velocity.y -= 23 * dt
  p.y += velocity.y * dt
  ground = false
  for (const f of floors)
    if (
      prev >= f.y &&
      p.y <= f.y &&
      Math.abs(p.x - f.x) < f.w / 2 + 0.16 &&
      Math.abs(p.z - f.z) < f.d / 2 + 0.16
    ) {
      p.y = f.y
      velocity.y = 0
      ground = true
    }
  if (ground) {
    flipped = false
    if (!boost) dashed = false
  }
  if (p.y < route[stage][1] - 5) reset()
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
  if (speed > 0.2 && (!turn || move.lengthSq() || !ground)) {
    const delta = Math.atan2(velocity.x, velocity.z) - player.rotation.y
    player.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-18 * dt))
  }
  const run = Math.min(speed / 5, 1)
  actions[0].weight = 1 - run
  actions[1].weight = 0
  actions[2].weight = run
  mixer.update(dt * (ground ? 1.27 : 0.18))
  air = T.MathUtils.damp(air, ground ? 0 : 1, 17, dt)
  for (const [name, value] of [
    ['UpperLeg_L', -1.1],
    ['LowerLeg_L', 1.25],
    ['UpperLeg_R', 0.45],
    ['LowerLeg_R', 0.82],
    ['UpperArm_L', 0.95],
    ['UpperArm_R', -0.95],
    ['Spine', 0.22],
  ]) {
    const b = bone(name)
    b.rotation.x += air * (value - b.rotation.x)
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
