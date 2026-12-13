// SI units. Forward is -Z. Positive bank turns right. Height is clearance above the selected course datum.
const fleet = [
  // name, span, length, height, configured stall speed, acceleration, roll rate, pitch authority
  ['Cessna 172S', 11, 8.3, 2.7, 22, 3.3, 1.1, 1],
  ['Boeing 747-8I', 68.4, 76.3, 19.4, 62, 2.45, 0.46, 0.52],
  ['Extra 330LX', 8, 6.9, 2.6, 29, 6.8, 4.6, 1.8],
  ['Swift S4', 9.6, 10.8, 3.2, 39, 6.2, 2.65, 1.22],
  ['Tern A5', 12.4, 9.3, 3.65, 21, 4.35, 1.35, 0.94],
  ['Kestrel C12', 19.6, 15.4, 5.3, 30, 4.75, 0.83, 0.79],
  ['Vale T9', 10.4, 12.8, 4.12, 43, 8.6, 3.35, 1.5],
  ['Atlas F8', 74, 70, 21, 55, 3.05, 0.52, 0.53],
  ['Solace D2', 14, 25, 5.75, 49, 10.8, 1.66, 0.93],
].map(([name, span, length, height, vs, power, roll, pitch], id) => ({
  id,
  name,
  delta: id === 8,
  heavy: id === 7,
  trainer: id === 6,
  twin: id === 5,
  amphibian: id === 4,
  retractable:
    id === 1 || id === 3 || id === 4 || id === 6 || id === 7 || id === 8,
  turbine: id === 1 || id === 3 || id === 6 || id === 7 || id === 8,
  span,
  length,
  height,
  vs,
  power,
  roll,
  pitch,
}))
const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
const runway = 3400
const island = {
  x: -26,
  z: -4290,
  length: 720,
  halfWidth: 19,
  aim: 145,
  passengers: 3,
}
function atIsland(s) {
  return (
    s.localIsland ||
    (s.mode === 1 &&
      s.z <= island.z &&
      s.z >= island.z - island.length &&
      Math.abs(s.x - island.x) <= island.halfWidth)
  )
}
function islandDistance(s) {
  return s.localIsland ? s.z : s.z - island.z
}
function selectDescent(s) {
  if (!s.shuttle || s.finished || s.ground || s.descent) return
  s.descent = true
  s.throttle = 0.25
}
// The shuttle's pitch assist uses elevator input. The player controls
// rotation, alignment, descent selection and the last three metres.
function shuttleElevator(s) {
  if (!s.shuttle || s.ground || (s.descent && s.h < 3)) return 0
  const target = s.descent ? -0.051 : clamp((34 - s.h) * 0.009, 0, 0.1)
  return clamp((target - s.gamma) * 1.65, -0.24, 0.24)
}
function comfort(s) {
  return s.shuttle &&
    s.finished === 'Landed' &&
    s.touch &&
    s.touch.sink <= 1.1 &&
    Math.abs(s.touch.drift) <= 1 &&
    s.maxBank <= Math.PI / 9
    ? 20
    : 0
}
// Bay flights use local coordinates so guidance and instruments share one datum.
const bay = {
  x: -1080,
  y: -1,
  edge: 35,
  length: 1150,
  run: 540,
  altitude: 40,
  radius: 26,
}
// Tuned for this game. Trial limits and handling values are not aircraft data.
const challenges = [
  {
    name: 'Sea breeze',
    goal: 'Hold the center in gusts',
    near: 70,
    far: 330,
    width: 5,
    maxSink: 2,
    wind: 2.25,
    stop: runway,
  },
  {
    name: 'Last exit',
    goal: 'Stop before the amber line',
    near: 170,
    far: 490,
    width: 10,
    maxSink: 2.9,
    wind: 0,
    stop: 1450,
  },
  {
    name: 'Pinpoint',
    goal: 'Turn in from the left',
    near: 135,
    far: 235,
    width: 4,
    maxSink: 2.1,
    wind: 0,
    stop: runway,
  },
  {
    name: 'Speed trap',
    goal: 'Touch down at 100 kt or less',
    near: 100,
    far: 300,
    width: 5,
    maxSink: 2.6,
    wind: 0,
    stop: runway,
    maxKnots: 100,
  },
  {
    name: 'Glasswater',
    goal: 'Settle between green buoys',
    near: 80,
    far: 300,
    width: 7,
    maxSink: 1.7,
    wind: 0,
    stop: 495,
  },
  {
    name: 'Island freight',
    cargo: true,
    goal: '3 crates · flare at 7 ft',
    near: 60,
    far: 230,
    width: 6,
    maxSink: 1.95,
    wind: 0,
    stop: 335,
  },
  {
    name: 'Jet precision',
    goal: 'Flare at 10 ft · brake on contact',
    near: 95,
    far: 335,
    width: 6,
    maxSink: 3.05,
    wind: 0,
    stop: 865,
  },
  {
    name: 'Heavy haul',
    goal: 'Idle + brakes on touchdown',
    near: 130,
    far: 480,
    width: 10,
    maxSink: 2.9,
    wind: 0,
    stop: 1040,
  },
  {
    name: 'Delta arrival',
    goal: 'Flare at 12 ft · brake on contact',
    near: 90,
    far: 390,
    width: 8,
    maxSink: 3,
    wind: 0,
    stop: 1010,
  },
]
const handling = [
  { spool: 0.34, braking: 4.1, steer: 0.025, sideLimit: 3.7, bankLimit: 0.19 },
  { spool: 2.1, braking: 3.05, steer: 0.011, sideLimit: 4.5, bankLimit: 0.14 },
  { spool: 0.21, braking: 4.85, steer: 0.033, sideLimit: 3.5, bankLimit: 0.22 },
  { spool: 0.95, braking: 4.45, steer: 0.021, sideLimit: 3.8, bankLimit: 0.18 },
  { spool: 0.52, braking: 3.7, steer: 0.024, sideLimit: 2.9, bankLimit: 0.16 },
  { spool: 1.12, braking: 2.65, steer: 0.015, sideLimit: 3.2, bankLimit: 0.16 },
  { spool: 0.74, braking: 4.35, steer: 0.018, sideLimit: 4.1, bankLimit: 0.2 },
  { spool: 1.85, braking: 3.45, steer: 0.012, sideLimit: 4.4, bankLimit: 0.14 },
  { spool: 1.08, braking: 4.12, steer: 0.015, sideLimit: 4.2, bankLimit: 0.17 },
]
function crosswind(s, time = s.t, height = s.h) {
  if (!s.trial?.wind || s.ground) return 0
  // Repeatable sea breeze with shelter close to the runway.
  return (
    s.trial.wind *
    (1 + 0.28 * Math.sin(time * 1.25) + 0.15 * Math.sin(time * 0.59)) *
    clamp(0.28 + height / 12, 0.28, 1)
  )
}
function track(s) {
  const horizontal = s.v * Math.cos(s.gamma)
  return {
    right: horizontal * Math.sin(s.heading) + crosswind(s),
    forward: horizontal * Math.cos(s.heading),
  }
}
function measured(value, decimals, min, max) {
  const rounded = value.toFixed(decimals)
  if (value > max && Number(rounded) <= max) return '>' + max
  if (value < min && Number(rounded) >= min) return '<' + min
  return rounded
}
function performanceCard(s) {
  const t = s.touch
  if (!t) return null
  const trial = s.trial
  const midpoint = t.island
    ? island.aim
    : trial
      ? (trial.near + trial.far) / 2
      : 180
  const accuracy = Math.abs(t.distance - midpoint)
  const target = trial ? (trial.far - trial.near) / 2 : 200
  const parts = [
    ['Softness', t.sink, trial?.maxSink ?? 2, 30],
    ['Centerline', t.offset, trial?.width ?? 10, 30],
    ['Touchdown', accuracy, target, 25],
    ['Drift', Math.abs(t.drift), s.tuning.sideLimit, 15],
  ].map(([label, error, scale, points]) => ({
    label,
    points,
    earned: Math.round(points * clamp(1 - (0.42 * error) / scale, 0, 1)),
  }))
  const score = parts.reduce((sum, p) => sum + p.earned, 0)
  const missed = []
  if (trial) {
    if (t.offset > trial.width) missed.push('Centerline')
    if (t.distance < trial.near || t.distance > trial.far)
      missed.push('Touchdown')
    if (t.sink > trial.maxSink) missed.push('Softness')
    if (trial.maxKnots && t.speed * 1.94384 > trial.maxKnots)
      missed.push('Speed')
    if (s.furthest > trial.stop) missed.push('Stopping distance')
  }
  const passed = s.finished === 'Landed' && !missed.length
  return {
    parts,
    score,
    missed,
    passed,
    medal: !passed
      ? ''
      : score >= 90
        ? 'Gold'
        : score >= 78
          ? 'Silver'
          : 'Bronze',
  }
}
// Race coordinates share the terrain datum. Each hoop lies in a constant Z plane.
const ridge = [
  { x: 720, h: 330, z: 400, name: 'Entry' },
  { x: 812, h: 390, z: -430, name: 'Updraft', bank: 1 },
  { x: 727, h: 305, z: -1320, name: 'Saddle', max: 250 },
  { x: 796, h: 385, z: -2160, name: 'Spire', bank: 1 },
  { x: 710, h: 300, z: -3100, name: 'Switchback', bank: -1 },
  { x: 773, h: 385, z: -4040, name: 'Summit', min: 285 },
]
const raceRadius = 58
function raceGuide(s) {
  const g = ridge[s.gate]
  if (!s.race || !g) return null
  const range = s.z - g.z
  // Estimate displacement while the controls settle after releasing the stick.
  const dx = g.x - s.x,
    dy = g.h - s.h
  const steer =
    dx - s.v * Math.sin(s.heading) * Math.min(1.52, range / s.v) - s.bank * 4
  const climb = dy - s.v * Math.sin(s.gamma) * Math.min(0.66, range / s.v)
  const roll =
    g.bank && range < s.v * 0.4 && Math.abs(dx) < 42
      ? g.bank
      : Math.abs(steer) < 7
        ? 0
        : Math.sign(steer)
  const pitch = Math.abs(climb) < 6 ? 0 : Math.sign(climb)
  const rule = g.bank
    ? g.bank > 0
      ? 'Bank right ≥ 20°'
      : 'Bank left ≥ 20°'
    : g.max
      ? '≤ ' + g.max + ' kt'
      : g.min
        ? '≥ ' + g.min + ' kt'
        : 'Within 20 m of center'
  const steering = roll < 0 ? '← LEFT' : roll > 0 ? 'RIGHT →' : 'LEVEL'
  const vertical = pitch < 0 ? '↑ DIVE' : pitch > 0 ? '↓ CLIMB' : 'HOLD'
  const power =
    s.v < 75
      ? 'W · low speed'
      : s.speedBrake
        ? 'B · stow speed brake'
        : s.gate < 3
          ? s.throttle > 0.28
            ? 'S · ease to 25%'
            : s.throttle < 0.19
              ? 'W · aim for 25%'
              : 'Hold power to saddle'
          : s.throttle < 0.95
            ? 'W · full power'
            : 'Full power'
  return { g, range, dx, dy, roll, pitch, rule, steering, vertical, power }
}
function raceTimePoints(time) {
  return clamp(Math.floor(54 - time), 0, 16)
}
function crossRidge(s, prev) {
  const g = ridge[s.gate]
  if (!g || prev.z <= g.z || s.z > g.z) return
  const fraction = (prev.z - g.z) / (prev.z - s.z)
  const at = (key) => prev[key] + (s[key] - prev[key]) * fraction
  const dx = at('x') - g.x,
    dy = at('h') - g.h
  const error = Math.hypot(dx, dy),
    knots = at('v') * 1.94384,
    bank = (at('bank') * 180) / Math.PI
  const hit = error <= raceRadius
  const bonus =
    hit &&
    (g.bank
      ? bank * g.bank >= 20
      : g.max
        ? knots <= g.max
        : g.min
          ? knots >= g.min
          : error <= 20)
  const split = { dx, dy, error, knots, bank, hit, bonus, time: at('t') }
  s.splits.push(split)
  if (hit) s.hits++
  s.gate++
  if (s.gate === ridge.length) {
    s.finished = s.hits === ridge.length ? 'Ridge cleared' : 'Course missed'
    s.t = split.time
    s.score =
      10 * s.hits +
      4 * s.splits.filter((r) => r.bonus).length +
      raceTimePoints(s.t)
  }
}
// Fixed fuel and empty mass total 220 t. Symmetric loads keep the CG fixed.
// With constant wing area, stall speed scales with sqrt(weight). Available
// thrust and wheel-brake force are fixed, so their accelerations fall with mass.
function atlasLoad(payload) {
  const tonnes = payload === 100 ? 100 : 20
  const mass = 220 + tonnes
  const ratio = 240 / mass
  const base = fleet[7]
  const p = {
    ...base,
    vs: base.vs / Math.sqrt(ratio),
    power: base.power * ratio,
    roll: base.roll * ratio,
    pitch: base.pitch * Math.sqrt(ratio),
  }
  return {
    p,
    mass,
    payload: tonnes,
    ratio,
    vr: Math.round(2.45 * p.vs),
    clearBy: tonnes === 20 ? 1850 : 3100,
    stop: tonnes === 20 ? 1040 : 1620,
  }
}
// Fictional test range. A constant sound speed keeps the Mach bands legible.
// The offshore flight director controls heading. The pilot manages energy.
const sonicRange = {
  x: -40000,
  start: 4800,
  outbound: -3600,
  home: 2500,
  sound: 340,
}
function sonicGuide(s) {
  const m = s.v / sonicRange.sound
  const outbound = s.leg === 0,
    turn = s.leg === 1
  const target = outbound || turn ? 1200 : 600
  const error = target - s.h - s.v * Math.sin(s.gamma) * 1.05
  const pitch =
    error > 42 ? '↓ Climb' : error < -42 ? '↑ Descend' : 'Level · release'
  const power = outbound
    ? s.throttle < 0.99
      ? 'W · full power'
      : 'Hold full power'
    : m > 0.67
      ? s.throttle > 0.04
        ? 'S · idle'
        : !s.speedBrake
          ? 'B · brake out'
          : 'Keep brake out'
      : s.speedBrake
        ? 'B · stow brake'
        : m < 0.59
          ? 'W · add power'
          : s.throttle > 0.18
            ? 'S · ease power'
            : 'Coast'
  const range = outbound
    ? s.z - sonicRange.outbound
    : turn
      ? Math.max(0, 180 - (s.heading * 180) / Math.PI)
      : sonicRange.home - s.z
  return {
    pitch,
    power,
    m,
    range,
    stage: ['Sound barrier', 'Banked turn', 'Return gate'][s.leg],
    target,
  }
}
function sonicStep(s, k, dt) {
  const out = s.leg === 0,
    turn = s.leg === 1
  const pitch = clamp((k.pitch || 0) + s.trim, -0.5, 0.5)
  // Smooth flight-path command with a finite pitch rate and a coordinated
  // course reversal. Aileron input tightens or widens the assisted turn.
  const target = turn ? clamp(1.24 + 0.13 * (k.roll || 0), 1.1, 1.35) : 0
  s.rate = clamp((target - s.bank) * 4, -1.45, 1.45)
  s.bank += s.rate * dt
  if (turn)
    s.heading = Math.min(
      Math.PI,
      s.heading + (dt * 9.81 * Math.tan(s.bank)) / s.v,
    )
  const rate = clamp((pitch * 0.48 - s.gamma) * 1.25, -0.065, 0.095)
  s.gamma += dt * rate
  s.load = (1 + (rate * s.v) / 9.81) / Math.cos(s.bank)
  s.peakPositive = Math.max(s.peakPositive, s.load)
  s.peakNegative = Math.min(s.peakNegative, s.load)
  const mach = s.v / sonicRange.sound
  const drag =
    1.1 +
    2.5 * mach ** 2 +
    1.7 * Math.exp(-(((mach - 1) / 0.085) ** 2)) +
    0.21 * (s.load ** 2 - 1) +
    (s.speedBrake ? 12 * mach ** 2 : 0) +
    (s.gear ? 5 : 0) +
    (s.flaps ? 4 : 0)
  s.v += dt * (s.p.power * s.engine - drag - 9.81 * Math.sin(s.gamma))
  s.pitch = s.gamma + 0.012 * s.load
  const motion = track(s)
  s.x += dt * motion.right
  s.z -= dt * motion.forward
  s.h += dt * s.v * Math.sin(s.gamma)
  const m = s.v / sonicRange.sound
  s.peakMach = Math.max(s.peakMach, m)
  if (s.h <= 0) {
    s.h = 0
    s.finished = 'Water impact'
  } else if (m < 0.4) s.finished = 'Low energy'
  else if (s.t > 120) s.finished = 'Time expired'
  else if (out && s.z <= sonicRange.outbound) {
    s.passOut = { h: s.h, m }
    if (Math.abs(s.h - 1200) > 150) s.finished = 'Climb missed'
    else if (m < 1.04) s.finished = 'Below Mach target'
    else s.leg = 1
  } else if (turn && s.heading >= Math.PI) {
    s.turnMach = m
    if (m > 0.86) s.finished = 'Turn too fast'
    else {
      s.leg = 2
      s.homeX = s.x
    }
  } else if (s.leg === 2 && s.z >= sonicRange.home) {
    s.passHome = { h: s.h, m }
    if (Math.abs(s.h - 600) > 120) s.finished = 'Return height missed'
    else if (m < 0.52 || m > 0.72) s.finished = 'Return speed missed'
    else {
      s.finished = 'Survey complete'
      s.score = Math.round(
        100 -
          (10 * Math.abs(s.passOut.h - 1200)) / 150 -
          (10 * Math.abs(s.h - 600)) / 120 -
          (15 * Math.abs(m - 0.62)) / 0.1 -
          5 * clamp((s.t - 82) / 30, 0, 1),
      )
    }
  }
}

function spawn(id, mode, launch = null, payload = 20) {
  if (mode === 6)
    return {
      ...spawn(8, 1),
      mode,
      sonic: true,
      leg: 0,
      x: sonicRange.x,
      z: sonicRange.start,
      h: 520,
      v: 258,
      peakMach: 258 / sonicRange.sound,
      throttle: 0.5,
      engine: 0.5,
    }

  if (mode === 5) {
    const s = spawn(6, 1)
    return {
      ...s,
      mode,
      race: true,
      splits: [],
      x: 720,
      z: 1000,
      h: 330,
      v: 116,
      throttle: 0.42,
      engine: 0.42,
      alpha: 0.15 / (116 / (s.p.vs * 1.16)) ** 2,
    }
  }
  const shuttle = mode === 4
  if (shuttle) id = 0
  const manifest = fleet[id].heavy ? atlasLoad(payload) : null
  const p = manifest?.p ?? fleet[id],
    ground = mode === 2 || shuttle,
    free = mode === 1
  const waterCourse = p.amphibian && (ground || mode === 3)
  const v = shuttle ? 21 : ground ? 0 : p.vs * (free ? 2 : 1.38)
  const trial =
    mode !== 3
      ? null
      : manifest
        ? { ...challenges[id], stop: manifest.stop }
        : challenges[id]
  const throttle = shuttle
    ? 1
    : ground
      ? 0
      : free
        ? 0.66
        : [
            0.18,
            0.33,
            0.025,
            0.13,
            0.132,
            0.115,
            0.093,
            manifest?.payload === 100 ? 0.36 : 0.2,
            0.057,
          ][id]
  return {
    p,
    manifest,
    dispatch: !!manifest && mode === 2 && !!launch?.dispatch,
    liftoff: null,
    shuttle,
    localIsland: shuttle || !!trial?.cargo,
    reverseArmed: false,
    reverse: 0,
    leftPower: throttle,
    rightPower: throttle,
    leftReverse: 0,
    rightReverse: 0,
    rightAngle: 0,
    descent: false,
    maxBank: 0,
    departed: false,
    waterCourse,
    waterRudder: false,
    launch: waterCourse && ground ? launch : null,
    exitZ: waterCourse && ground ? (launch?.z ?? -70) - bay.run : null,
    trial,
    tuning: manifest
      ? { ...handling[id], braking: handling[id].braking * manifest.ratio }
      : handling[id],
    engine: throttle,
    propAngle: 0,
    furthest: 0,
    mode,
    v,
    x: shuttle
      ? -island.x
      : waterCourse && ground
        ? (launch?.x ?? 0)
        : free
          ? -230
          : ground
            ? 0
            : trial && id === 2
              ? -46
              : 8,
    z: shuttle
      ? -3120 - island.z
      : ground
        ? waterCourse
          ? (launch?.z ?? -70)
          : -70
        : free
          ? 850
          : v * 17,
    h: ground ? 0 : free ? 290 : v * 1.03,
    bank: 0,
    rate: 0,
    heading: free || ground ? 0 : 0.012,
    gamma: free || ground ? 0 : -0.052,
    alpha: ground ? 0 : free ? 0.038 : 0.079,
    throttle,
    flaps: shuttle || (!free && !ground && id !== 2),
    gear: !waterCourse && (!free || !p.retractable),
    ground,
    eligible: !ground,
    stall: false,
    gate: 0,
    hits: 0,
    pitch: 0,
    t: 0,
    finished: '',
    touch: null,
    score: 0,
    trim: 0,
    brake: false,
    speedBrake: false,
    load: 1,
    peakPositive: 1,
    peakNegative: 1,
    timer: 0,
    timerRunning: false,
  }
}
function pilotPitch(s, input, full) {
  const rotating = s.ground && (!s.touch || s.throttle >= 0.7)
  return input * (rotating ? 1 : s.h < 12 ? 0.16 : full ? 1 : 0.38)
}
function step(s, k, dt, terrain) {
  if (s.finished) return
  const { p } = s
  const prev = s.race
    ? { x: s.x, z: s.z, h: s.h, v: s.v, bank: s.bank, t: s.t }
    : null
  const previousHeight = s.h
  s.t += dt
  s.throttle = clamp(s.throttle + (k.power || 0) * dt * 0.44, 0, 1)
  const { tuning } = s
  if (p.twin) {
    if (s.throttle >= 0.65) s.reverseArmed = false
    const reversing =
      s.reverseArmed && s.ground && !!s.touch && s.throttle <= 0.08 && s.v > 5
    // Grow reverse force as the blades change pitch. Advancing power cancels it.
    s.reverse = reversing ? Math.min(1, s.reverse + dt * 1.6) : 0
    if (s.ground && s.v <= 5) s.reverseArmed = false
    // The propeller governor can request power for reverse independently
    // of the forward lever. Neutral blades remove that contribution.
    const leftRate = 1 - Math.exp(-dt / tuning.spool)
    const rightRate = 1 - Math.exp(-dt / (tuning.spool + 0.08))
    s.leftPower += (s.throttle - s.leftPower) * leftRate
    s.rightPower += (s.throttle - s.rightPower) * rightRate
    const reverseDemand = 0.78 * s.reverse
    s.leftReverse = s.reverse
      ? s.leftReverse + (reverseDemand - s.leftReverse) * leftRate
      : 0
    s.rightReverse = s.reverse
      ? s.rightReverse + (reverseDemand - s.rightReverse) * rightRate
      : 0
    s.engine = (s.leftPower + s.rightPower) / 2
    s.rightAngle =
      (s.rightAngle +
        dt * (27.8 + 140 * Math.max(s.rightPower, s.rightReverse))) %
      (Math.PI * 2)
  } else
    s.engine += (s.throttle - s.engine) * (1 - Math.exp(-dt / tuning.spool))
  s.propAngle =
    (s.propAngle +
      dt *
        (28 +
          140 * (p.twin ? Math.max(s.leftPower, s.leftReverse) : s.engine))) %
    (2 * Math.PI)
  const floating = s.ground && s.waterCourse
  s.brake = s.ground && !floating && !!k.brake
  if (!floating || s.v > 12) s.waterRudder = false
  if (s.throttle >= 0.85 || !p.turbine) s.speedBrake = false
  if (s.sonic) return sonicStep(s, k, dt)
  if (s.timerRunning) s.timer += dt
  const vs = p.vs * (s.flaps || p.id === 2 ? 1 : 1.16)
  const q = (s.v / vs) ** 2
  // Ease trim into the flare so the reduced stick can always counter it.
  const trim = s.ground ? 0 : s.trim * clamp((s.h - 6) / 12, 0.5, 1)
  const pitch = clamp((k.pitch || 0) + trim + shuttleElevator(s), -1, 1)
  const neutral = clamp(
    0.15 / Math.max(q, 1.35),
    p.delta ? 0.001 : 0.009,
    0.112,
  )
  // A held flare key changes authority on contact. Keep the wheels planted
  // through rollout until the player requests takeoff power without braking.
  const rotate = !s.brake && (!s.touch || s.throttle >= 0.7)
  const target = s.ground
    ? rotate
      ? Math.max(0, pitch * 0.15)
      : 0
    : s.race
      ? clamp(
          ((0.15 / Math.max(q, 1.35)) *
            (1 + clamp((pitch * 0.48 - s.gamma) * 18, -2.5, 3))) /
            Math.max(0.54, Math.cos(s.bank)),
          -0.14,
          0.15,
        )
      : neutral + pitch * 0.21
  s.alpha += (target - s.alpha) * dt * 2.7 * p.pitch
  const lift =
    q *
    clamp(s.alpha / 0.15, -1, 1) *
    clamp(1 - (Math.abs(s.alpha) - 0.15) * 6, 0.23, 1)
  // Normal aerodynamic load in the point-mass model. Wheels support a
  // resting aircraft. Peak readings exclude the collision impulse.
  s.load = s.ground ? 1 : lift
  s.peakPositive = Math.max(s.peakPositive, s.load)
  s.peakNegative = Math.min(s.peakNegative, s.load)
  s.stall = !s.ground && (Math.abs(s.alpha) > 0.163 || q < 0.98)
  const drag =
    0.026 +
    0.009 * q +
    (s.speedBrake ? 0.024 * q : 0) +
    (s.flaps ? 0.039 : 0) +
    (p.turbine && s.gear ? 0.018 : 0) +
    (0.042 * lift * lift) / Math.max(0.5, q)
  const thrust = s.reverse
    ? (-s.reverse * (s.leftReverse + s.rightReverse)) / 2
    : s.engine
  const acc =
    (p.power * thrust) / (1 + q * (p.delta ? 0.021 : 0.08)) -
    9.81 * (Math.sin(s.gamma) + drag)
  // Brakes have more holding force when stationary. As lift develops,
  // less weight remains on the tires and maximum braking falls.
  const grip = clamp(1 - 0.38 * Math.max(0, lift), 0.5, 1)
  const brakeForce = s.brake
    ? s.v < 0.5
      ? Math.max(7.1, p.power)
      : tuning.braking * grip
    : 0
  // Displacement drag builds before planing, then eases as the hull rises.
  const resistance = floating
    ? 0.64 +
      1.08 * Math.exp(-(((s.v - 10) / 5.8) ** 2)) +
      0.00125 * s.v * s.v +
      (s.waterRudder ? 0.45 : 0)
    : s.ground
      ? 0.13 + brakeForce
      : 0
  s.v = Math.max(0, s.v + dt * (acc - resistance))
  let rudder = k.yaw || 0
  // A digital rudder has no partial travel. Limit its sensitivity near the
  // aim point so a short key press cannot sweep across the whole green band.
  if (
    rudder &&
    k.assisted &&
    !s.ground &&
    (s.mode === 0 || s.trial || s.shuttle)
  ) {
    const { aim, margin, seconds } = guidance(s)
    rudder *= clamp(
      (Math.abs(aim) + margin) / (s.v * seconds * 0.105 * 0.55),
      0.055,
      1,
    )
  }
  if (s.ground) {
    s.heading +=
      rudder *
      dt *
      (floating ? (s.waterRudder ? 1.45 : 0.47) : 1) *
      Math.min(s.v * tuning.steer, 0.42, 4 / Math.max(1, s.v))
    if (rotate && lift > 1.02 && pitch > 0.12) {
      if (s.dispatch) s.liftoff = { distance: -s.z, knots: s.v * 1.94384 }
      s.ground = false
      if (s.shuttle && !s.departed) {
        s.departed = true
        s.throttle = 0.66
      }
      s.touch = null
      s.eligible = false
      s.score = 0
      s.furthest = 0
      s.gamma = 0.025
      s.h = 0.001
    }
  } else {
    if (s.race) {
      // A spring-centered race stick commands bank and flight path angle.
      const desired = clamp((k.roll || 0) * 0.93, -0.93, 0.93)
      s.rate = clamp((desired - s.bank) * 5, -p.roll, p.roll)
      s.heading *= Math.exp(-dt * 0.62)
      rudder *= 0.32
    } else
      s.rate += ((k.roll || 0) * p.roll - s.rate) * dt * (p.id === 2 ? 7 : 4)
    s.bank += dt * s.rate
    s.bank = Math.atan2(Math.sin(s.bank), Math.cos(s.bank))
    if (s.shuttle) s.maxBank = Math.max(s.maxBank, Math.abs(s.bank))
    s.heading +=
      dt *
      ((9.81 * lift * Math.sin(s.bank)) / Math.max(12, s.v) + rudder * 0.105)
    s.gamma = clamp(
      s.gamma +
        (dt * 9.81 * (lift * Math.cos(s.bank) - Math.cos(s.gamma))) /
          Math.max(12, s.v),
      -1.48,
      1.48,
    )
    s.h += dt * s.v * Math.sin(s.gamma)
    if (s.h >= 15) s.eligible = true
  }
  s.pitch = s.gamma + s.alpha
  const motion = track(s)
  s.x += dt * motion.right
  s.z -= dt * motion.forward
  if (s.mode === 1) s.destination = s.z < -runway ? island : null
  if (s.touch)
    s.furthest = Math.max(
      s.furthest,
      s.touch.island ? -islandDistance(s) : -s.z,
    )
  if (s.exitZ !== null && s.z <= s.exitZ && motion.forward > 0) {
    // Judge at the ring plane, including on a grazing pass.
    const overshoot = clamp((s.exitZ - s.z) / (dt * motion.forward), 0, 1)
    s.h += (previousHeight - s.h) * overshoot
    s.x -= dt * motion.right * overshoot
    s.z = s.exitZ
    const error = Math.hypot(s.x, s.h - bay.altitude)
    const clear = !s.ground && error <= bay.radius
    s.finished = clear ? 'Bay cleared' : 'Gate missed'
    s.score = clear ? Math.round(100 - (50 * error) / bay.radius) : 0
    return
  }
  if (
    (s.localIsland || s.touch?.island) &&
    islandDistance(s) < -island.length
  ) {
    s.finished = s.ground ? 'Overrun' : 'Missed island'
    return
  }
  const surface = terrain
    ? s.waterCourse
      ? terrain(s.x + bay.x, s.z) - bay.y
      : s.localIsland
        ? terrain(s.x + island.x, s.z + island.z)
        : terrain(s.x, s.z)
    : 0
  if (s.h < surface && surface > 0) {
    s.h = surface
    s.finished = 'Terrain impact'
    return
  }
  if (s.race) {
    if (s.h <= 0) s.finished = 'Terrain impact'
    else if (s.v < 58) s.finished = 'Low energy'
    else if (s.t > 65) s.finished = 'Time expired'
    else crossRidge(s, prev)
    return
  }
  if (s.dispatch && (s.h >= 15.24 || -s.z >= s.manifest.clearBy)) {
    const margin = s.manifest.clearBy + s.z
    const clear = margin >= 0 && s.h >= 15.24 && Math.abs(s.x) <= 30 && !s.stall
    s.finished = clear ? 'Load airborne' : 'Climb missed'
    s.score = clear
      ? Math.round(
          70 +
            20 * clamp(margin / 180, 0, 1) +
            10 * clamp(1 - Math.abs(s.x) / 10, 0, 1),
        )
      : 0
    return
  }
  if (s.h <= 0) {
    s.h = 0
    const onIsland = atIsland(s)
    const dx = onIsland && !s.localIsland ? s.x - island.x : s.x
    const distance = onIsland ? -islandDistance(s) : -s.z
    const sink = -s.v * Math.sin(s.gamma),
      offset = Math.abs(dx)
    if (s.shuttle && s.z >= -island.z - runway) {
      if (Math.abs(s.x + island.x) > 30) s.finished = 'Off runway'
      else if (!s.ground) s.finished = 'Aborted departure'
      return
    }
    if (s.shuttle && !s.departed) s.finished = 'Aborted departure'
    else if (
      s.waterCourse &&
      (offset > bay.edge || s.z > 0 || s.z < -bay.length)
    )
      s.finished = 'Outside channel'
    else if (s.waterCourse && s.gear) s.finished = 'Wheels in water'
    else if (
      onIsland &&
      (distance < 0 || distance > island.length || offset > island.halfWidth)
    )
      s.finished = distance < 0 ? 'Short of island' : 'Off runway'
    else if (
      !s.waterCourse &&
      !onIsland &&
      (offset > 30 || s.z > 0 || s.z < -runway)
    )
      s.finished = surface < -1 ? 'Water impact' : 'Off runway'
    else if (!s.waterCourse && !s.gear) s.finished = 'Gear up impact'
    else if (Math.abs(s.bank) > tuning.bankLimit) s.finished = 'Wing strike'
    else if (
      sink > (s.waterCourse ? 2.45 : 3.3) ||
      s.pitch < -0.095 ||
      s.pitch > 0.27
    )
      s.finished = 'Hard impact'
    else if (
      !s.ground &&
      (Math.cos(s.heading) < 0.97 || Math.abs(motion.right) > tuning.sideLimit)
    )
      s.finished = 'Side load'
    else if (!s.ground) {
      if (s.dispatch || (s.shuttle && !s.eligible))
        s.finished = 'Aborted departure'
      if (s.trial?.cargo && !s.eligible) s.finished = 'Delivery aborted'
      if (s.eligible && s.exitZ === null) {
        s.touch = {
          sink,
          offset,
          distance,
          island: onIsland,
          drift: motion.right,
          speed: s.v,
          x: dx,
        }
        s.furthest = distance
        s.score = performanceCard(s).score
      }
      s.ground = true
      s.stall = false
      s.gamma = s.bank = s.rate = 0
    }
    if (
      s.ground &&
      s.touch &&
      s.v < 1 &&
      !s.finished &&
      (!s.waterCourse || s.throttle < 0.03)
    ) {
      s.finished = 'Landed'
      s.v = 0
    }
  }
}
// Display cues are derived from the same air and ground velocities as the simulation.
function gearWarning(s, height = 80) {
  return (
    (s.waterCourse ? s.gear : !s.gear) &&
    s.h < height &&
    s.gamma <= 0 &&
    !s.ground
  )
}
// The guide extrapolates current track. It never changes the aircraft controls.
function guidance(s) {
  const { right, forward } = track(s)
  const trial = s.trial
  const sink = -s.v * Math.sin(s.gamma)
  const center = s.shuttle
    ? island.aim
    : trial
      ? (trial.near + trial.far) / 2
      : 180
  const toZone = s.z + center
  // Average the deterministic gusts along the projected descent. Following the
  // instantaneous gust instead would alternate left/right even on a good line.
  const seconds = s.shuttle
    ? clamp(toZone / Math.max(forward, 1), 0.6, 55)
    : clamp(
        Math.min(toZone / Math.max(forward, 1), sink > 0.1 ? s.h / sink : 24),
        0.6,
        24,
      )
  let aim = s.x + (right - crosswind(s)) * seconds
  if (trial?.wind) {
    for (let i = 0; i < 24; i++) {
      const t = ((i + 0.5) * seconds) / 24
      aim += (crosswind(s, s.t + t, s.h - sink * t) * seconds) / 24
    }
  }
  const margin = trial?.width ?? 6
  const stopping = trial && trial.stop < runway
  const localX = s.touch?.island && !s.localIsland ? s.x - island.x : s.x
  const offset = Math.abs(localX)
  const jet = s.p.id === 1 || s.p.heavy
  const wind = crosswind(s)
  const threshold =
    s.z > 0
      ? Math.round(s.z) + (s.waterCourse ? ' m to channel' : ' m to threshold')
      : Math.round(-s.z) + (s.waterCourse ? ' m in channel' : ' m down runway')
  const roll = s.ground && !!s.touch
  const flareHeight = jet
    ? 6.5
    : s.p.delta
      ? 3.7
      : s.p.trainer
        ? 3.2
        : s.p.twin
          ? 2.3
          : s.p.id === 3
            ? 3
            : s.p.id === 2
              ? 1.5
              : 1.7
  const offCourse = forward < 1 || Math.abs(Math.atan2(right, forward)) > 0.65
  let cue,
    urgent = false
  if (roll) {
    if (s.waterCourse)
      cue =
        s.throttle > 0.02
          ? 'Hold S · idle power'
          : s.furthest > trial.stop
            ? 'Past the buoys · coast to stop'
            : 'Coast to a stop'
    else if (stopping && s.furthest > trial.stop)
      cue = 'Past the line · finish braking'
    else if (!s.brake || s.throttle > 0.04) cue = 'Hold Space + S to stop'
    else if (Math.abs(right) > 0.45)
      cue = right > 0 ? 'Tap A to straighten' : 'Tap D to straighten'
    else cue = 'Braking · keep wings level'
  } else if (s.stall) {
    cue = 'Ease forward · add power'
    urgent = true
  } else if (gearWarning(s, 100)) {
    cue = s.waterCourse ? 'G · raise the wheels' : 'G · lower the gear'
    urgent = true
  } else if (Math.abs(s.bank) > 0.11)
    cue = s.bank > 0 ? '←  Level the wings' : '→  Level the wings'
  else if (offCourse)
    cue = s.waterCourse ? 'Turn toward the buoys' : 'Turn toward runway 36'
  else if (s.h < flareHeight && sink > (jet ? 2.6 : 1.2)) {
    cue = jet ? '↓  Flare for half a second' : '↓  Tap to soften landing'
    urgent = jet
  } else if (s.h < flareHeight && sink < 0.5 && (!s.shuttle || s.descent))
    cue = 'Release ↓ · ease power'
  else if (s.h < flareHeight && sink > 0) cue = 'Release ↓ · hold steady'
  else if (sink > Math.max(3, s.v * 0.076)) cue = '↓  Ease the descent'
  else if (s.z < 0 && sink < 0.1) cue = 'S · reduce power'
  else if (Math.abs(aim) > margin * 0.7)
    cue = aim > 0 ? 'A  ·  Steer left' : 'D  ·  Steer right'
  else if (s.p.delta) cue = 'On track · flare at 12 ft'
  else if (trial?.cargo) cue = 'On track · tap ↓ at 7 ft'
  else cue = jet ? 'On track · flare at 20 ft' : 'On track · hold steady'
  // Keep speed management separate from the lateral and flare cues.
  let speedCue = ''
  if (trial?.cargo)
    speedCue = s.reverse
      ? 'Reverse active · hold brakes'
      : s.throttle >= 0.65
        ? 'S · reduce power'
        : !s.reverseArmed && s.v > 5
          ? 'B · Arm reverse'
          : s.reverseArmed
            ? s.touch
              ? 'S · idle for reverse'
              : 'Reverse armed · idle on contact'
            : 'Taxi speed · hold brakes'
  if (trial?.maxKnots && !s.ground) {
    const knots = s.v * 1.94384
    speedCue = s.stall
      ? s.speedBrake
        ? 'B · Stow speed brake'
        : ''
      : s.speedBrake
        ? knots <= trial.maxKnots - 2
          ? 'B · Stow speed brake'
          : 'Brake out · slow to 98 kt'
        : knots <= trial.maxKnots
          ? 'Speed in range'
          : s.z > 620
            ? 'Speed brake at 620 m'
            : s.throttle >= 0.85
              ? 'S · Reduce power'
              : 'B · Deploy speed brake'
  }
  return {
    speedCue,
    cue,
    urgent,
    seconds,
    aim: roll ? localX : aim,
    margin,
    offset,
    position:
      offset < 0.5
        ? 'Centered'
        : offset.toFixed(1) + ' m ' + (localX < 0 ? 'left' : 'right'),
    distance: roll
      ? Math.max(
          0,
          Math.round(
            (trial?.stop ?? (s.touch?.island ? island.length : runway)) +
              (s.touch?.island ? islandDistance(s) : s.z),
          ),
        ) +
        ' m to ' +
        (s.waterCourse ? 'yellow buoys' : stopping ? 'line' : 'end')
      : threshold,
    wind: wind ? 'Wind → ' + (wind * 1.944).toFixed(1) + ' kt' : null,
  }
}
function routeGuide(s) {
  const g = guidance(s)
  const range =
    Math.round(s.z < 0 ? Math.max(0, island.length + s.z) : s.z) + ' m'
  let phase, action
  if (s.touch) {
    phase = 'Rollout'
    action = 'Space + S'
  } else if (s.ground) {
    phase = 'Departure'
    action =
      s.v >= 27.7
        ? 'Hold ↓ now'
        : s.throttle < 0.9
          ? 'W · full power'
          : '↓ at 54 kt'
  } else if (!s.descent && s.z < 150 && s.h > 27) {
    phase = 'High approach'
    action = 'R · retry'
  } else if (!s.descent) {
    phase = s.z <= 580 ? 'Descent' : s.h < 28 ? 'Climb' : 'Crossing'
    action =
      s.z <= 580 ? 'B · descend now' : s.h < 6 ? 'Release ↓' : 'B at 580 m'
  } else {
    phase = s.h < 1.7 ? 'Flare' : 'Final'
    action = g.cue.startsWith('↓  Tap')
      ? 'Tap ↓ briefly'
      : s.h < 1.7
        ? 'Release ↓'
        : 'Tap ↓ at 5 ft'
  }
  const track = s.ground
    ? 'RWY 36'
    : g.cue.startsWith('A  ')
      ? 'A · LEFT'
      : g.cue.startsWith('D  ')
        ? 'D · RIGHT'
        : 'HOLD'
  return { phase, action, range, track }
}
function coach(s, card) {
  const miss = card?.missed[0]
  const limit = s.trial
  const target = s.touch?.island
    ? island.aim
    : limit
      ? (limit.near + limit.far) / 2
      : 180
  const failure = {
    'Short of island': s.trial?.cargo
      ? 'Keep approach power until the wheels touch. Aim for the green box.'
      : 'Wait for the descent cue. Press B at 580 m and let the nose settle.',
    'Missed island': s.trial?.cargo
      ? 'Ease power earlier. Use a short flare just before contact.'
      : 'Select descent before reaching the island. Watch the distance in the cockpit.',
    'Delivery aborted':
      'Keep power at idle on rollout. Hold S and Space to secure the delivery.',
    'Aborted departure': 'Hold ↓ at 54 kt until the wheels lift, then release.',
    Overrun: s.trial?.cargo
      ? 'Press B on approach and hold S and Space after touchdown.'
      : 'Hold S and Space as soon as you touch down.',
    'Outside channel':
      'Stay between the orange buoys. Aim beyond the first pair.',
    'Wheels in water':
      'Press G to retract the wheels before landing on the hull.',
    'Water impact':
      'You came down over water. Keep the threshold in view and add power earlier if the approach is short.',
    'Terrain impact': 'Bank back toward the coast and climb before the ridge.',
    'Gear up impact':
      'Press G before reaching the threshold. Check for GEAR DN in the cockpit.',
    'Side load':
      'Reduce sideways drift before the wheels touch. Use A or D in short taps.',
    'Wing strike':
      'Counter-bank with the opposite arrow and level the wings before touchdown.',
    'Hard impact':
      s.pitch > 0.27
        ? 'Release the pull earlier to avoid a tail strike.'
        : s.p.id === 1 || s.p.heavy
          ? 'Start a half-second pull on ↓ near 20 ft. Watch vertical speed ease.'
          : 'Level the wings and tap ↓ just before the wheels touch.',
    'Off runway':
      s.destination && s.z >= island.z - island.length
        ? 'Line up with the island center stripe. Aim between the white blocks.'
        : s.z < -runway
          ? 'Touch down sooner, then hold S and Space immediately.'
          : 'Aim for the center stripe. Release steering when the diamond reaches the green band.',
  }
  if (s.finished !== 'Landed')
    return failure[s.finished] || 'Press R for another attempt.'
  const weakest =
    miss ||
    [...card.parts].sort((a, b) => a.earned / a.points - b.earned / b.points)[0]
      .label
  if (!miss && card.score >= 95)
    return 'Excellent control. Try the next aircraft.'
  return {
    Centerline:
      'Aim ' +
      (s.touch.x > 0 ? 'left' : 'right') +
      ' a little earlier. Watch the projected track.',
    Touchdown:
      s.touch.distance < target
        ? 'Carry a little more power to land closer to ' + target + ' m.'
        : 'Ease power sooner to land closer to ' + target + ' m.',
    Softness:
      s.p.id === 1 || s.p.heavy
        ? 'Start the flare near 20 ft and ease off as the descent slows.'
        : 'Tap ↓ just above the runway to reduce sink.',
    Speed: 'Press B on final to slow down. Stow the speed brake at 98 kt.',
    Drift: 'Use short rudder taps to straighten before contact.',
    'Stopping distance': s.trial?.cargo
      ? 'Arm reverse with B. Hold S and Space from touchdown to stop before the amber line.'
      : s.waterCourse
        ? 'Hold S at splashdown. Water drag slows the hull without wheel brakes.'
        : 'Select idle and brake as soon as the wheels touch. Aim for the near end of the zone.',
  }[weakest]
}
if (typeof module !== 'undefined')
  module.exports = {
    sonicRange,
    sonicGuide,
    atlasLoad,
    ridge,
    raceRadius,
    raceGuide,
    crossRidge,
    island,
    comfort,
    selectDescent,
    routeGuide,
    spawn,
    pilotPitch,
    measured,
    step,
    fleet,
    performanceCard,
    track,
    crosswind,
    guidance,
    coach,
    bay,
    runway,
  }
