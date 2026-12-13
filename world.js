const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(57, 1, 0.07, 32000)
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: 'low-power',
})
document.body.prepend(renderer.domElement)
let needsDraw = true
function resize() {
  needsDraw = true
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
}
onresize = resize
resize()
scene.fog = new T.FogExp2(0xffe6c8, 0.00021)
scene.add(new T.HemisphereLight(0xfff8eb, 0x98b0bf, 1.7))
const sun = new T.DirectionalLight(0xffe0a8, 2.25)
sun.position.set(-5, 5, -3)
scene.add(sun)
const sky = new T.Mesh(
  new T.SphereGeometry(24000, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float y=max(0.,d.y);
 vec3 c=mix(vec3(1.,.865,.72),vec3(.18,.52,.79),pow(min(y*1.8,1.),.56));
 float l=max(dot(d,normalize(vec3(-.57,.21,-1.))),0.);
 vec2 p=d.xz/(y+.035)*2.2;
 float n=noise(p)*.53+noise(p*2.8)*.26+noise(p*6.)*.13+noise(p*17.)*.08;
 c=mix(c,vec3(1.,.963,.911),smoothstep(.52,.74,n)*smoothstep(.02,.14,y)*.88);
 gl_FragColor=vec4(c+vec3(1.,.71,.36)*(.39*pow(l,13.)+.76*pow(l,350.)+1.5*step(.99968,l)),1.);}`,
  }),
)
scene.add(sky)
const boxGeo = new T.BoxGeometry(),
  sphereGeo = new T.SphereGeometry(1, 24, 14)
const mats = new Map()
function mat(c) {
  if (c.isMaterial) return c
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.73 }))
  return mats.get(c)
}
function shape(parent, geo, c, x, y, z, w, h, d) {
  const obj = new T.Mesh(geo, mat(c))
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  parent.add(obj)
  return obj
}
const box = (parent, ...args) => shape(parent, boxGeo, ...args)
const oval = (parent, ...args) => shape(parent, sphereGeo, ...args)
let seed = 388
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function terrain(x, z) {
  if (Math.abs(x - island.x) < coastWidth(z)) return -0.18
  const a = Math.abs(x),
    b = Math.max(0, z, -3400 - z)
  if (a < 210 && b < 1) return -0.18
  const apron = clamp((a - 210) / 90, 0, 1)
  const rise = Math.max(0, x - 290, -x - 2300, b - 2300)
  const ridge =
    0.64 +
    0.18 * Math.sin(z * 0.003 + x * 0.002) +
    0.12 * Math.sin(x * 0.009 - z * 0.007) +
    0.06 * Math.cos(z * 0.024 + x * 0.018)
  return (
    -4 +
    Math.min(2000, rise * 0.55) * ridge +
    3.8 * (1 - apron) * clamp(1 - b / 45, 0, 1)
  )
}
const land = new T.PlaneGeometry(20000, 20000, 340, 340).rotateX(-Math.PI / 2)
const pos = land.attributes.position,
  colors = []
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    z = pos.getZ(i),
    y = terrain(x, z)
  pos.setY(i, y)
  const c = new T.Color(
    y > 850 + rand() * 370
      ? 0xeee8da
      : y > 530
        ? 0x687575
        : y > 75
          ? 0x356350
          : y > 1
            ? 0x759055
            : 0xa9ab68,
  )
  c.multiplyScalar(0.78 + rand() * 0.29)
  colors.push(c.r, c.g, c.b)
}
land.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
land.computeVertexNormals()
scene.add(
  new T.Mesh(
    land,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  ),
)
const water = new T.Mesh(
  new T.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; uniform float time;
 void main(){vec3 d=normalize(p-cameraPosition);
 float t=time*.72;float a=sin(p.z*1.7+sin(p.x*.35+t)*2.+t)+sin(p.z*.71+p.x*.17+t)+sin(p.z*3.6-p.x*.1-t);
 float glow=pow(max(0.,dot(normalize(d.xz),normalize(vec2(-.57,-1.)))),36.);
 vec3 c=mix(vec3(.045,.48,.54),vec3(.33,.69,.72),1.-abs(d.y));
 c+=a*.018+glow*vec3(1.,.77,.51)*(.32+.55*smoothstep(.8,2.5,a));
 gl_FragColor=vec4(mix(c,vec3(.98,.87,.76),smoothstep(400.,5500.,distance(p,cameraPosition))),1.);}`,
  }),
)
water.position.y = -1
scene.add(water)
// Batch repeated airfield, forest and town geometry.
function batch(geo, items) {
  const m = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ roughness: 1 }),
    items.length,
  )
  const o = new T.Object3D()
  items.forEach(([c, x, y, z, w, h, d, r = 0], i) => {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.y = r
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    m.setColorAt(i, new T.Color(c))
  })
  scene.add(m)
}
const blocks = [],
  trees = []
function block(...a) {
  blocks.push(a)
}
for (let i = 0; i < 9800; i++) {
  const x = rand() * 3900 - 1400,
    z = rand() * 6600 - 4800,
    y = terrain(x, z),
    h = 6 + rand() * 24
  if (y > 3 && y < 700)
    trees.push([
      rand() > 0.5 ? 0x234c40 : 0x2d5d46,
      x,
      y + h * 0.32,
      z,
      h * 0.2,
      h,
      h * 0.2,
    ])
}
batch(new T.ConeGeometry(1, 1, 6), trees)
block(0x879553, 0, -1.6, -1700, 420, 3, 3400)
block(0x41474c, 0, -0.07, -1700, 60, 0.14, 3400)
block(0x7a7971, 114, -0.06, -1700, 135, 0.1, 3300)
const white = 0xfff7de
for (let side of [-1, 1]) {
  block(white, side * 28, 0.015, -1700, 0.45, 0.03, 3400)
  for (let i = 0; i < 6; i++)
    block(white, side * (3 + i * 4), 0.02, -24, 2.5, 0.04, 34)
  for (let i = 0; i < 114; i++) {
    block(white, side * 30, 0.22, -30 * i, 0.42, 0.44, 0.42)
    if (i < 13) block(0xffc165, side * 8, 1, 25 * i + 6, 0.6, 0.7, 0.6)
  }
  for (let z of [150, 310, 460, 610])
    block(white, side * 13, 0.02, -z, z === 310 ? 7 : 3, 0.04, 34)
}
for (let i = 0; i < 55; i++)
  block(white, 0, 0.02, -113 - 60 * i, 1.15, 0.04, 29)
for (let i = 0; i < 20; i++)
  block(0xffcf87, 0, 0.45, 25 * i + 7, i % 5 === 0 ? 24 : 4, 0.45, 0.48)
for (let i = 0; i < 22; i++) {
  const z = -170 - i * 138,
    h = 10 + rand() * 13
  block(0xd7cbb6, 155, h / 2, z, 62, h, 87)
  block(0x647581, 155, h, z, 64, 1, 89)
  block(0x384955, 123.8, h * 0.42, z, 1, h * 0.82, 62)
  block(0xf2b441, 63, 0.03, z, 1, 0.05, 94)
}
block(0xe7d5b8, 95, 22, -410, 11, 44, 11)
block(0x26455b, 95, 45, -410, 21, 8, 21)
block(white, 95, 50, -410, 23, 2, 23)
for (let i = 0; i < 220; i++) {
  const x = 240 + rand() * 320,
    z = rand() * -3400,
    h = 6 + rand() * 30,
    y = terrain(x, z)
  block(rand() > 0.45 ? 0xefd8b3 : 0xb9bfc0, x, y + h * 0.4, z, 16, h, 18)
  block(0x915746, x, y + h * 0.9, z, 17, 2, 19)
}
for (let i = 0; i < 48; i++) {
  const x = -300 - rand() * 1480,
    z = rand() * 4600 - 3500
  if (Math.abs(x - bay.x) < 180 && z < 620 && z > -1400) continue
  block(white, x, 0, z, 3, 2, 11)
  block(white, x, 7, z, 0.2, 15, 0.2)
  block(0xfff5da, x + 1.5, 5, z, 3, 9, 0.12)
}
batch(boxGeo, blocks)
function textureCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return [c.getContext('2d'), tex]
}
const [mark, numberTex] = textureCanvas(256, 256)
mark.fillStyle = '#fff7df'
mark.font = 'bold 195px Arial'
mark.textAlign = 'center'
mark.fillText('36', 128, 194)
const number = new T.Mesh(
  new T.PlaneGeometry(21, 30),
  new T.MeshBasicMaterial({ map: numberTex, transparent: true }),
)
number.rotation.x = -Math.PI / 2
number.position.set(0, 0.05, -68)
scene.add(number)
// Optional coastal slalom. Missing a gate never ends free flight.
const gates = [
  [-230, 290, 350],
  [-315, 288, -330],
  [-455, 238, -1050],
  [-375, 220, -1780],
  [-260, 265, -2600],
  [-320, 320, -3420],
].map(([x, h, z]) => {
  const ring = new T.Group()
  for (let i = 0; i < 16; i++) {
    const arc = new T.Mesh(
      new T.TorusGeometry(1, 0.035, 7, 10, Math.PI / 8),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xff7728 : 0xfff4cd }),
    )
    arc.rotation.z = (i * Math.PI) / 8
    ring.add(arc)
  }
  ring.position.set(x, h, z)
  scene.add(ring)
  return ring
})
const spray = new T.Group()
for (let i = 0; i < 38; i++) {
  const a = rand() * 6.28,
    r = rand() * 0.68
  const size = 0.026 + rand() * 0.086
  oval(
    spray,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.6 }),
    Math.cos(a) * r,
    rand() * 0.42,
    Math.sin(a) * r,
    size,
    size * 1.35,
    size,
  )
}
scene.add(spray)

// Painted challenge markings sit above the white runway stripes.
const zonePaint = new T.MeshBasicMaterial({ color: 0x64f5bf })
const stopPaint = new T.MeshBasicMaterial({ color: 0xffb648 })
const touchdownZone = new T.Group()
const stopStripe = new T.Group()
scene.add(touchdownZone, stopStripe)
for (const side of [-1, 1]) {
  box(touchdownZone, zonePaint, side, 0.085, 0, 0.085, 0.025, 1)
  box(touchdownZone, zonePaint, 0, 0.085, side * 0.5, 2, 0.025, 0.012)
  box(stopStripe, stopPaint, 0, 0.08, side * 2, 58, 0.025, 1.6)
  box(stopStripe, stopPaint, side * 30, 1.2, 0, 0.4, 2.4, 0.4)
}
function showZone(trial, dispatch) {
  if (dispatch) {
    touchdownZone.visible = false
    stopStripe.visible = true
    stopStripe.position.set(0, 0, -dispatch.clearBy)
    stopStripe.scale.x = 1
    return
  }
  touchdownZone.visible = !!trial
  stopStripe.visible = !!trial && trial.stop < runway
  if (!trial) return
  const x = trial.cargo ? island.x : 0,
    z = trial.cargo ? island.z : 0
  touchdownZone.position.set(x, 0, z - (trial.near + trial.far) / 2)
  touchdownZone.scale.set(trial.width, 1, trial.far - trial.near)
  stopStripe.position.set(x, 0, z - trial.stop)
  stopStripe.scale.x = trial.cargo ? island.halfWidth / 30 : 1
}

// Breakwaters, beacon, floating pontoons and sheltered landing lane.
const shoals = [],
  markers = [],
  evergreens = []
for (const side of [-1, 1]) {
  for (let i = 0; i < 96; i++) {
    const z = 105 - i * 15
    const x =
      bay.x +
      side * (145 + 32 * Math.sin(i * 0.13 + side) + 15 * Math.cos(i * 0.27))
    const h = 6 + 5 * (1 + Math.cos(i * 0.22 + side))
    shoals.push(
      [0x767b71, x, -3, z, 32, h, 19],
      [0x587a49, x, h * 0.52 - 1, z, 24, h * 0.52, 17],
    )
    for (let j = 0; j < 4; j++) {
      const size = 5 + 10 * rand()
      evergreens.push([
        j % 2 ? 0x1c5145 : 0x295746,
        x + rand() * 26 - 13,
        h * 0.85 + size * 0.31 - 1,
        z + rand() * 16 - 8,
        size * 0.28,
        size,
        size * 0.28,
      ])
    }
  }
}
batch(new T.DodecahedronGeometry(1, 0), shoals)
batch(new T.ConeGeometry(1, 1, 7), evergreens)
const lightX = bay.x - 99
markers.push([0x585e61, lightX, -1, -12, 18, 5, 19])
for (let i = 0; i < 5; i++)
  markers.push([i % 2 ? 0xb83827 : white, lightX, 4 + i * 4, -12, 5, 4, 5])
markers.push(
  [0x233143, lightX, 22, -12, 7, 0.8, 7],
  [0xffbc41, lightX, 23.6, -12, 4, 2.6, 4],
  [0xbc3924, lightX, 25.3, -12, 6, 0.8, 6],
)
for (let i = 0; i < 4; i++) {
  const z = -160 - i * 36
  markers.push(
    [0x997653, bay.x + 96, -0.25, z, 53, 1.1, 5],
    [0xeeddbc, bay.x + 111, 3, z, 16, 6, 12],
    [0xa33c27, bay.x + 111, 6.3, z, 17, 1, 13],
  )
  for (const dz of [-5, 5])
    markers.push([0x584130, bay.x + 73, 0.13, z + dz, 0.66, 3, 0.66])
}
batch(boxGeo, markers)
const floats = []
function buoy(x, z, color, size) {
  floats.push(
    [
      color,
      bay.x + x,
      bay.y + 0.43 * size,
      -z,
      1.13 * size,
      0.82 * size,
      1.13 * size,
    ],
    [
      white,
      bay.x + x,
      bay.y + 1.21 * size,
      -z,
      0.44 * size,
      0.56 * size,
      0.44 * size,
    ],
    [
      color,
      bay.x + x,
      bay.y + 1.76 * size,
      -z,
      0.49 * size,
      0.47 * size,
      0.49 * size,
    ],
  )
}
for (const side of [-1, 1]) {
  for (let z = 0; z <= bay.length; z += 50)
    buoy(side * bay.edge, z, 0xff5116, z === 0 ? 2 : 1)
  const t = challenges[4]
  for (const z of [t.near, t.far]) buoy(side * t.width, z, 0x00f58a, 1.26)
  buoy(side * 16, t.stop, 0xffc000, 1.7)
}
batch(new T.CylinderGeometry(0.72, 1, 2, 10), floats)
const launchRing = gates[0].clone()
launchRing.scale.setScalar(bay.radius)
scene.add(launchRing)
const wake = new T.Group()
const foam = new T.MeshBasicMaterial({
  color: 0xe0fffb,
  transparent: true,
  opacity: 0.7,
  depthWrite: false,
})
for (const side of [-1, 1]) {
  for (let i = 0; i < 16; i++) {
    const streak = oval(
      wake,
      foam,
      side * (0.69 + i * 0.237),
      0.07,
      i * 0.96,
      0.2 + i * 0.024,
      0.055,
      0.9 + i * 0.027,
    )
    streak.rotation.y = side * 0.23
  }
}
scene.add(wake)
function drawBay(s, m) {
  launchRing.visible = s.exitZ !== null
  if (launchRing.visible)
    launchRing.position.set(bay.x, bay.y + bay.altitude, s.exitZ)
  wake.visible = s.waterCourse && s.ground && s.v > 1
  if (wake.visible) {
    wake.position.copy(m.position)
    wake.rotation.y = -s.heading
    wake.scale.z = clamp(s.v / 19, 0.1, 1.7)
    foam.opacity = clamp(s.v / 22, 0.14, 0.84)
    wake.children.forEach(
      (o, i) => (o.position.y = 0.055 + 0.05 * Math.sin(12 * s.t + i * 1.7)),
    )
  }
}

// Luma Key. Keep the shoreline footprint shared with impact classification.
function coastWidth(z) {
  const d = island.z - z
  if (d < -40 || d >= island.length + 40) return 0
  const band = Math.floor((d + 40) / 10)
  return (
    Math.min(1, (band + 1) / 8, (80 - band) / 8) *
    (137 + 21 * Math.sin(band * 0.17) + 11 * Math.sin(band * 0.46))
  )
}
function buildKey() {
  const boxes = [],
    palms = []
  const add = (c, x, y, d, w, h, l, r) =>
    boxes.push([c, island.x + x, y, island.z - d, w, h, l, r])
  for (let d = -35; d < island.length + 40; d += 10) {
    const width = coastWidth(island.z - d)
    add(0xe7cd96, 0, -1.19, d, 2 * width, 1.9, 10)
    if (width > 20) add(0x87a660, 0, -0.85, d, 2 * width - 26, 1.45, 10)
    for (const side of [-1, 1]) {
      if (width < 85) continue
      const x = (width - 20 - rand() * 18) * side,
        h = 5 + rand() * 10
      add(0x734931, x, h * 0.4, d, 0.8, h * 0.8, 0.8)
      palms.push([
        rand() < 0.5 ? 0x236454 : 0x417549,
        island.x + x,
        h * 0.85,
        island.z - d,
        4,
        3.8,
        4,
      ])
    }
  }
  add(0x373f4a, 0, -0.07, 360, 2 * island.halfWidth, 0.14, island.length)
  for (const side of [-1, 1]) {
    add(white, side * 18, 0.016, 360, 0.5, 0.032, 720)
    for (let n = 0; n < 4; n++)
      add(white, side * (2.5 + n * 4), 0.02, 14, 2.2, 0.04, 19)
    for (let d = 0; d <= 720; d += 20)
      add(
        d === 0 ? 0x36ffac : d > 640 ? 0xff5326 : white,
        side * 19,
        0.32,
        d,
        0.62,
        0.64,
        0.62,
      )
    add(white, side * 10, 0.02, island.aim, 5, 0.04, 26)
    for (let j = 0; j < 5; j++)
      add(0x47ffcf, side * (24 + j * 3), 0.7, 0, 1, 1.4, 1)
  }
  for (let d = 66; d < 710; d += 30) add(white, 0, 0.02, d, 1, 0.04, 15)
  const label = number.clone()
  label.scale.setScalar(0.7)
  label.position.set(island.x, 0.06, island.z - 40)
  scene.add(label)
  // Apron, ferry pier, glass terminal and striped tower.
  add(0x96938a, 50, -0.07, 320, 62, 0.12, 145)
  add(0xaa7649, 164, -0.32, 332, 180, 0.82, 7)
  for (const d of [315, 349]) add(0xb3885a, 224, -0.3, d, 8, 0.8, 30)
  add(0xf3dda9, 75, 4, 310, 15, 8, 57)
  add(0x245068, 67, 5, 310, 1, 4, 54)
  add(0x18707b, 75, 8.3, 310, 22, 1, 64)
  for (let i = 0; i < 5; i++)
    add(i % 2 ? white : 0xe04d35, 60, 2 + i * 4, 263, 6, 4, 6)
  add(0x27465b, 60, 21, 263, 10, 4, 10)
  add(white, 60, 23.5, 263, 12, 1, 12)
  add(0xffce68, 60, 25, 263, 1, 2, 1)
  for (let j = 0; j < 21; j++) {
    const d = 65 + 29 * j,
      h = 4 + rand() * 6,
      x = -45 - rand() * 17
    add(0xfbe3bc, x, h / 2, d, 17, h, 18)
    add(0x274a59, x + 8.5, h * 0.6, d, 0.4, h * 0.34, 15)
    add([0xce5337, 0x237689, 0xe5a63e][j % 3], x, h, d, 19, 1.3, 20)
  }
  batch(boxGeo, boxes)
  batch(new T.DodecahedronGeometry(1), palms)
}
buildKey()

// The active hoop has a bright inner rim. The next two show the coming turn.
const raceHoops = ridge.map((gate, i) => {
  const group = new T.Group()
  group.position.set(gate.x, gate.h, gate.z)
  const rim = new T.Mesh(
    new T.TorusGeometry(raceRadius, 2.05, 8, 80),
    new T.MeshBasicMaterial({ color: 0xffc85b }),
  )
  group.add(rim)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    const fin = box(
      group,
      0x182a42,
      Math.sin(a) * 62,
      Math.cos(a) * 62,
      0,
      7,
      9,
      3,
    )
    fin.rotation.z = -a
  }
  const [c, map] = textureCanvas(512, 96)
  c.fillStyle = '#0b1a30'
  c.fillRect(0, 0, 512, 96)
  c.font = 'bold 60px Arial'
  c.textAlign = 'center'
  c.fillStyle = '#fff6d8'
  c.fillText('0' + (i + 1) + '  ' + gate.name.toUpperCase(), 256, 70)
  group.userData.label = shape(
    group,
    new T.PlaneGeometry(95, 18),
    new T.MeshBasicMaterial({ map }),
    0,
    75,
    0,
    1,
    1,
    1,
  )
  group.userData.rim = rim
  scene.add(group)
  return group
})
function drawRace(s) {
  raceHoops.forEach((hoop, i) => {
    hoop.visible = !!s.race && i >= s.gate && i <= s.gate + 2
    hoop.userData.label.visible = i === s.gate
    hoop.userData.rim.material.color.set(i === s.gate ? 0xffb126 : 0x8cfaff)
  })
}

// An isolated test range keeps the mainland terrain and original gate courses intact.
const offshore = new T.Group()
scene.add(offshore)
const ocean = new T.Mesh(
  new T.PlaneGeometry(90000, 90000).rotateX(-Math.PI / 2),
  water.material.clone(),
)
ocean.material.vertexShader =
  'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
ocean.position.set(sonicRange.x, 0, 0)
offshore.add(ocean)
const surveyGates = [150, 120].map((radius, i) => {
  const group = new T.Group()
  const color = new T.MeshBasicMaterial({
    color: i ? 0x8affed : 0xffce56,
    fog: false,
  })
  shape(group, new T.TorusGeometry(radius, 5, 8, 72), color, 0, 0, 0, 1, 1, 1)
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4
    box(
      group,
      0x271e4a,
      Math.sin(a) * radius,
      Math.cos(a) * radius,
      0,
      13,
      23,
      12,
    ).rotation.z = -a
  }
  const [ctx, map] = textureCanvas(512, 90)
  ctx.fillStyle = '#211c49'
  ctx.fillRect(0, 0, 512, 90)
  ctx.fillStyle = '#eaffca'
  ctx.font = 'bold 50px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(i ? 'RETURN   /   600 M' : 'M 1.04   /   1200 M', 256, 63)
  shape(
    group,
    new T.PlaneGeometry(250, 44),
    new T.MeshBasicMaterial({ map, fog: false }),
    0,
    radius + 48,
    0,
    1,
    1,
    1,
  )
  group.rotation.y = i * Math.PI
  offshore.add(group)
  return group
})
// A chain of craggy islets and survey vessels makes speed and bank visible.
const fleetWake = []
for (let i = 0; i < 27; i++) {
  const a = i * 2.4,
    x = sonicRange.x + 3500 + Math.cos(a) * (7000 + 900 * Math.sin(i)),
    z = Math.sin(a) * 8900
  const size = 260 + 140 * Math.sin(i * 3)
  for (let j = 0; j < 4; j++) {
    const peak = shape(
      offshore,
      new T.ConeGeometry(1, 1, 7),
      j === 0 ? 0xeedab4 : j === 1 ? 0x3b6971 : 0x446551,
      x + size * 0.37 * j,
      -8,
      z + Math.sin(j) * size * 0.51,
      size * (2 - j * 0.35),
      j === 0 ? 70 : size * (1.16 - j * 0.17),
      size * (1.55 - j * 0.26),
    )
    peak.rotation.y = i
  }
  const ship = new T.Group()
  ship.position.set(
    sonicRange.x - 600 + (i % 5) * 1800,
    0,
    4300 - Math.floor(i / 5) * 2050,
  )
  box(ship, 0xb1422e, 0, 4, 0, 27, 10, 139)
  box(ship, 0xfff8de, 0, 15, 36, 23, 22, 23)
  box(ship, 0x244964, 0, 10, -16, 22, 4, 62)
  oval(ship, 0xcde9df, 0, 0, 201, 24, 1, 161)
  offshore.add(ship)
  fleetWake.push(ship)
}
function drawSurvey(s) {
  offshore.visible = !!s.sonic
  if (!s.sonic) return
  ocean.material.uniforms.time.value = s.t
  surveyGates[0].position.set(sonicRange.x, 1200, sonicRange.outbound)
  surveyGates[1].position.set(s.homeX ?? 0, 600, sonicRange.home)
  surveyGates[0].visible = s.leg === 0
  surveyGates[1].visible = s.leg === 2
  fleetWake.forEach(
    (ship, i) => (ship.position.z = 4300 - Math.floor(i / 5) * 2050 - s.t * 6),
  )
}
