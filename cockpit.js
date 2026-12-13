// Shared telemetry for the chase HUD and all pilot panels.
// Altitude is measured from runway elevation. Engine output is normalized.
function readPanel(s) {
  const deg = 180 / Math.PI
  const heading = ((Math.round(s.heading * deg) % 360) + 360) % 360
  const knots = s.v * 1.94384
  // A rounded-down 100 would look like a pass on the Swift score boundary.
  const airspeed =
    s.trial?.maxKnots && knots > s.trial.maxKnots
      ? Math.max(s.trial.maxKnots + 0.1, Math.round(knots * 10) / 10)
      : s.trial?.maxKnots
        ? Math.round(knots * 10) / 10
        : Math.round(knots)
  const altitude = Math.round(s.h * 3.28084)
  const vsi = Math.round(s.v * Math.sin(s.gamma) * 19.685) * 10
  const throttle = Math.round(s.throttle * 100)
  const output = Math.round(s.engine * 100)
  const turn = Math.round(s.rate * deg)
  const time = Math.floor(s.timer)
  const dx = s.x - (s.destination?.x ?? 0),
    dz = s.z - (s.destination?.z ?? 0)
  return {
    airspeed,
    airspeedText: s.trial?.maxKnots ? airspeed.toFixed(1) : String(airspeed),
    altitude,
    heading: String(heading).padStart(3, '0'),
    vsi,
    throttle,
    output,
    left: Math.round(Math.max(s.leftPower, s.leftReverse) * 100),
    right: Math.round(Math.max(s.rightPower, s.rightReverse) * 100),
    toLine: s.trial?.cargo ? Math.floor(s.trial.stop + s.z) : null,
    turn,
    clock:
      String(Math.floor(time / 60)).padStart(2, '0') +
      ':' +
      String(time % 60).padStart(2, '0'),
    dx,
    dz,
    range: Math.hypot(dx, dz),
    trim: Math.round(s.trim * 100),
  }
}

function operate(s, command, value) {
  if (s.finished) return ''
  switch (command) {
    case 'throttle':
      if (!Number.isFinite(value)) return ''
      s.throttle = Math.min(1, Math.max(0, Math.round(value * 100) / 100))
      if (s.reverseArmed && s.throttle >= 0.65) {
        s.reverseArmed = false
        s.reverse = 0
        return 'Reverse disarmed · high power'
      }
      if (s.speedBrake && s.throttle >= 0.85) {
        s.speedBrake = false
        return 'Speed brake stowed · high power'
      }
      break
    case 'trim':
      s.trim = Math.min(
        0.2,
        Math.max(-0.2, Math.round(100 * (s.trim + value)) / 100),
      )
      break
    case 'neutral':
      s.trim = 0
      return 'Elevator trim centered'
    case 'flap':
      if (s.p.id === 2) return 'No flaps fitted'
      s.flaps = !s.flaps
      return s.flaps ? 'Flaps down · more drag' : 'Flaps up'
    case 'gear':
      if (!s.p.retractable) return 'Fixed landing gear'
      if (s.ground)
        return s.waterCourse
          ? 'Wheels locked up on water'
          : 'Gear locked on the ground'
      s.gear = !s.gear
      return s.gear ? 'Gear down' : 'Gear up'
    case 'special':
      if (s.p.twin) {
        if (s.throttle >= 0.65) return 'Reduce power below 65% first'
        if (s.ground && (!s.touch || s.v <= 5))
          return 'Reverse available on landing only'
        s.reverseArmed = !s.reverseArmed
        if (!s.reverseArmed) s.reverse = 0
        return s.reverseArmed
          ? 'Reverse armed · idle on contact'
          : 'Reverse disarmed'
      }
      if (s.p.amphibian) {
        if (!s.waterCourse || !s.ground || s.v > 12)
          return 'Water rudder · taxi below 23 kt'
        s.waterRudder = !s.waterRudder
        return s.waterRudder
          ? 'Water rudder down · tighter turns'
          : 'Water rudder up'
      }
      if (s.p.id === 0) {
        if (s.timerRunning) {
          s.timerRunning = false
          return 'Timer stopped'
        }
        if (s.timer > 0) {
          s.timer = 0
          return 'Timer cleared'
        }
        s.timerRunning = true
        return 'Timer running'
      }
      if (s.p.turbine) {
        if (s.throttle >= 0.85 && !s.speedBrake)
          return 'Reduce power below 85% first'
        s.speedBrake = !s.speedBrake
        return s.speedBrake
          ? 'Speed brake out · more drag'
          : 'Speed brake stowed'
      }
      s.peakPositive = s.peakNegative = s.load
      return 'G peaks reset'
  }
  return ''
}
if (typeof module !== 'undefined') module.exports = { readPanel, operate }

// Draw at a fixed design resolution so the labels, indices and needles share
// one scale on high-DPI and compact displays.
function paintDeck(canvas, s, d) {
  const c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 1000, 300)
  const paper = '#f5f5eb',
    teal = '#74f9c9',
    amber = '#ffbc56',
    muted = '#a6b7c2',
    cyan = '#65d9ff'
  const tau = Math.PI * 2
  function rect(x, y, w, h, color, r = 0) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function textAt(
    str,
    x,
    y,
    size = 17,
    color = paper,
    align = 'center',
    face = 'monospace',
  ) {
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = 'bold ' + size + 'px ' + face
    c.fillStyle = color
    c.fillText(str, x, y)
  }
  function line(x, y, u, v, color = paper, width = 2) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function ring(x, y, r, color, width = 2, a = 0, b = tau) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.arc(x, y, r, a, b)
    c.stroke()
  }
  function round(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function grad(y, h, start, end) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, start)
    g.addColorStop(1, end)
    return g
  }
  function bezel(x, y, r) {
    round(x, y + 3, r + 5, '#101214')
    round(x, y, r + 3, grad(y - r, 2 * r, '#a1a8a5', '#252a2e'))
    round(x, y, r, '#080c0f')
    ring(x, y, r - 5, '#30343b', 5)
    round(x, y, r - 8, grad(y - r, 2 * r, '#1c252c', '#080c10'))
  }
  function gauge(
    x,
    y,
    r,
    title,
    unit,
    value,
    min,
    max,
    step,
    display,
    accent = paper,
  ) {
    bezel(x, y, r)
    const start = -Math.PI * 1.23,
      travel = Math.PI * 1.46
    const angle = (n) => start + (travel * (n - min)) / (max - min)
    for (let j = 0; j <= Math.round((max - min) / step) * 4; j++) {
      const n = min + (j * step) / 4,
        a = angle(n),
        major = j % 4 === 0
      const cos = Math.cos(a),
        sin = Math.sin(a)
      line(
        x + (r - 12) * cos,
        y + (r - 12) * sin,
        x + (r - (major ? 24 : 17)) * cos,
        y + (r - (major ? 24 : 17)) * sin,
        major ? paper : muted,
        major ? 3 : 1.6,
      )
      if (major) textAt(n, x + (r - 38) * cos, y + (r - 38) * sin, 15)
    }
    textAt(title, x, y - 24, 15, muted, 'center', 'Arial')
    textAt(unit, x, y + 23, 14, muted)
    const a = angle(Math.min(max, Math.max(min, value))),
      dx = Math.cos(a),
      dy = Math.sin(a)
    line(
      x - dx * 12,
      y - dy * 12,
      x + dx * (r - 20),
      y + dy * (r - 20),
      accent,
      4,
    )
    round(x, y, 9, '#4a555c')
    round(x, y, 5, '#151a21')
    rect(x - 43, y + r - 54, 86, 32, '#050a0a', 4)
    textAt(display, x, y + r - 37, 24, accent)
  }
  function attitude(x, y, r, square = false) {
    if (!square) bezel(x, y, r)
    c.save()
    c.translate(x, y)
    c.beginPath()
    if (square) c.rect(-r, -r, 2 * r, 2 * r)
    else c.arc(0, 0, r - 9, 0, tau)
    c.clip()
    c.save()
    c.rotate(-s.bank)
    c.save()
    c.translate(0, Math.max(-r * 1.6, Math.min(r * 1.6, s.pitch * r * 1.95)))
    rect(-r * 3, -r * 4, 6 * r, 4 * r, grad(-r, r, '#1868a8', '#4ca1d8'))
    rect(-r * 3, 0, 6 * r, 4 * r, grad(0, r, '#a46c43', '#654127'))
    line(-r * 2, 0, r * 2, 0, paper, 3)
    for (let i = -8; i <= 8; i++) {
      if (!i) continue
      const h = i * r * 0.17,
        w = i % 2 ? 14 : 31
      line(-w, h, w, h, paper, 1.6)
      if (i % 2 === 0) textAt(Math.abs(i * 5), w + 14, h, 13)
    }
    c.restore()
    for (let i = -6; i <= 6; i++) {
      c.save()
      c.rotate((i * Math.PI) / 18)
      line(0, -r + 14, 0, -r + (i % 3 ? 20 : 28), paper, 2)
      c.restore()
    }
    c.restore()
    // Fixed bank index against the moving ten-degree scale.
    c.beginPath()
    c.moveTo(0, -r + 28)
    c.lineTo(-8, -r + 40)
    c.lineTo(8, -r + 40)
    c.closePath()
    c.fillStyle = amber
    c.fill()
    c.strokeStyle = '#10181d'
    c.lineWidth = 1.5
    c.stroke()
    for (const side of [-1, 1]) {
      line(20 * side, 0, r * 0.68 * side, 0, '#10181d', 9)
      line(20 * side, 0, r * 0.68 * side, 0, amber, 5)
      line(20 * side, 0, 20 * side, 10, amber, 5)
    }
    round(0, 0, 5, 'black')
    round(0, 0, 3, amber)
    rect(-33, r - 46, 66, 26, '#10181deb', 3)
    textAt(d.heading + '°', 0, r - 32, 19)
    c.restore()
  }
  function inset(x, w) {
    rect(x, 4, w, 292, grad(4, 292, '#090b10', '#555960'), 13)
    rect(x + 3, 7, w - 6, 285, '#21252a', 11)
    rect(x + 12, 16, w - 24, 265, '#030912', 5)
    for (const i of [x + 7, x + w - 7])
      for (const j of [12, 285]) round(i, j, 2, '#77828b')
  }
  function strip(items) {
    rect(4, 245, 992, 50, '#090e12', 7)
    items.forEach(([label, value, color], i) => {
      const w = 992 / items.length,
        x = 4 + i * w
      if (i) line(x, 252, x, 288, '#3d474f')
      textAt(label, x + 13, 270, 15, muted, 'left', 'Arial')
      textAt(value, x + w - 12, 270, 22, color || teal, 'right')
    })
  }
  const vs = d.vsi > 0 ? '+' + d.vsi : d.vsi
  const alt = d.altitude.toLocaleString('en-US')
  const degrees = Math.round((s.bank * 180) / Math.PI)
  const bank =
    Math.abs(degrees) + '°' + (degrees < 0 ? ' L' : degrees > 0 ? ' R' : '')
  const engine = d.output + '%'
  if (s.p.id === 0) {
    gauge(120, 120, 111, 'AIRSPEED', 'KT', d.airspeed, 0, 180, 20, d.airspeed)
    attitude(368, 120, 111)
    gauge(614, 120, 111, 'ALTITUDE', 'FT', d.altitude % 1000, 0, 1000, 200, alt)
    gauge(868, 120, 111, 'CLIMB', '100 FPM', d.vsi / 100, -20, 20, 5, vs, amber)
    if (s.shuttle) {
      const r = routeGuide(s)
      strip([
        [s.z < 0 ? 'LEFT' : 'LUMA', r.range],
        ['TRACK', r.track],
        ['3 PAX', r.phase.toUpperCase()],
        ['', r.action, amber],
      ])
    } else
      strip([
        ['TIMER', d.clock],
        ['ENG', engine],
        ['BANK', bank],
        [s.destination ? 'LUMA' : 'RWY 36', Math.round(d.range) + ' m'],
        ['FLAPS', s.flaps ? 'DOWN' : 'UP'],
      ])
  } else if (s.p.delta) {
    const g = s.sonic ? sonicGuide(s) : null
    const m = s.v / sonicRange.sound,
      lime = '#cbff74'
    rect(4, 5, 992, 230, '#14152a', 12)
    rect(12, 14, 294, 210, '#241f42', 10)
    textAt('M A C H', 158, 44, 20, cyan)
    textAt(m.toFixed(3), 158, 101, 64, m >= 1 ? lime : paper)
    rect(32, 149, 250, 7, '#545172')
    rect(32, 149, Math.min(250, 160 * m), 7, lime)
    line(192, 139, 192, 165, amber, 3)
    textAt(d.airspeed + ' KT', 158, 194, 26, cyan)
    attitude(432, 120, 105)
    rect(558, 14, 424, 210, '#212339', 9)
    textAt(
      g ? g.stage.toUpperCase() : 'SOLACE   /   D2',
      576,
      43,
      20,
      lime,
      'left',
    )
    textAt(g ? Math.round(s.h) + ' M' : alt + ' FT', 960, 43, 21, cyan, 'right')
    line(575, 68, 965, 68, '#49455c')
    textAt(g ? g.pitch : 'V/S  ' + vs + ' FPM', 770, 99, 27, paper)
    textAt(g ? g.power : s.gear ? 'GEAR DOWN' : 'GEAR UP', 770, 148, 24, amber)
    textAt(
      g
        ? [
            '1,200 M    M ≥ 1.04',
            'AUTO TURN    M ≤ 0.86',
            '600 M    M 0.52–0.72',
          ][s.leg]
        : 'M  /  OFFSHORE SURVEY',
      770,
      193,
      19,
      cyan,
    )
    strip([
      ['HDG', d.heading + '°'],
      ['BANK', bank],
      ['ENG', engine],
      ['BRAKE', s.speedBrake ? 'OUT' : 'IN', s.speedBrake ? amber : teal],
    ])
  } else if (s.p.trainer) {
    const r = raceGuide(s)
    rect(6, 5, 988, 231, '#07172b', 14)
    attitude(283, 120, 109, true)
    for (const [i, [label, value, unit]] of [
      ['SPEED', d.airspeed, 'KT'],
      ['ALT', alt, 'FT'],
    ].entries()) {
      const x = i ? 481 : 87
      textAt(label, x, 49, 19, cyan)
      textAt(value, x, 112, 39, paper)
      textAt(unit, x, 157, 17, muted)
      textAt(i ? vs + ' FPM' : engine + ' PWR', x, 203, 20, teal)
    }
    rect(578, 15, 397, 210, '#112941', 10)
    textAt(
      r ? '0' + (s.gate + 1) + ' / ' + r.g.name.toUpperCase() : 'VALE   /   T9',
      599,
      45,
      23,
      amber,
      'left',
    )
    textAt(
      r ? Math.ceil(r.range) + ' M' : d.heading + '°',
      958,
      45,
      21,
      teal,
      'right',
    )
    line(596, 69, 958, 69, '#567188')
    textAt(
      r ? r.steering + ' / ' + r.vertical : 'BANK   ' + bank,
      777,
      102,
      26,
      paper,
    )
    textAt(r ? r.rule : 'V / RIDGE RACE', 777, 149, 22, cyan)
    textAt(
      r ? r.power : s.speedBrake ? 'BRAKE OUT' : 'BRAKE IN',
      777,
      193,
      21,
      teal,
    )
    strip([
      ['BANK', bank],
      ['LOAD', s.load.toFixed(1) + ' G'],
      ['HDG', d.heading],
      r
        ? ['TIME', s.t.toFixed(1) + ' s']
        : ['RANGE', Math.round(d.range) + ' m'],
    ])
  } else if (s.p.twin) {
    gauge(122, 120, 110, 'AIRSPEED', 'KT', d.airspeed, 0, 220, 20, d.airspeed)
    attitude(360, 120, 110)
    rect(486, 10, 504, 222, '#07242c', 14)
    textAt('C12   /   TWIN POWER', 506, 36, 17, cyan, 'left')
    for (const [i, value] of [d.left, d.right].entries()) {
      const y = 79 + i * 47
      textAt(i ? 'R' : 'L', 515, y, 19, muted)
      rect(537, y - 9, 154, 18, '#263f47', 4)
      if (value > 0)
        rect(537, y - 9, 1.54 * value, 18, s.reverse ? amber : teal, 4)
      textAt(value + '%', 762, y, 22, paper, 'right')
    }
    line(784, 26, 784, 153, '#395361')
    for (const [i, [name, value]] of [
      ['ALT FT', alt],
      ['V/S', vs],
      ['HDG', d.heading],
    ].entries()) {
      textAt(name, 800, 40 + i * 48, 15, muted, 'left')
      textAt(value, 971, 40 + i * 48, 24, paper, 'right')
    }
    rect(500, 166, 474, 52, '#07161b', 7)
    textAt(
      s.reverse ? 'REV ACTIVE' : s.reverseArmed ? 'REV ARMED' : 'REV OFF',
      517,
      192,
      21,
      s.reverseArmed ? amber : paper,
      'left',
    )
    textAt(
      s.trial?.cargo ? '3 CRATES' : 'COMMUTER',
      954,
      192,
      20,
      cyan,
      'right',
    )
    const remaining = d.toLine
    strip([
      [
        s.localIsland || s.destination ? 'LUMA' : 'RWY 36',
        Math.round(d.range) + ' m',
      ],
      ['FLAP', s.flaps ? 'DN' : 'UP'],
      ['BANK', bank],
      remaining === null
        ? ['POWER', engine]
        : ['STOP LINE', remaining + ' m', remaining < 0 ? amber : teal],
    ])
  } else if (s.p.amphibian) {
    gauge(120, 120, 111, 'AIRSPEED', 'KT', d.airspeed, 0, 160, 20, d.airspeed)
    attitude(366, 120, 111)
    rect(498, 14, 484, 210, '#092636', 16)
    textAt(
      s.waterCourse ? 'GLASSWATER  /  BAY' : 'AURELIA  /  LAND',
      524,
      46,
      20,
      cyan,
      'left',
    )
    for (const [i, [label, value]] of [
      ['ALT FT', alt],
      ['V/S', vs],
      ['ENGINE', engine],
    ].entries()) {
      textAt(label, 524, 91 + i * 47, 16, muted, 'left')
      textAt(value, 708, 91 + i * 47, 25, paper, 'right')
    }
    const wheels = s.gear ? 'DOWN' : 'UP'
    textAt('WHEELS', 856, 86, 16, muted)
    textAt(wheels, 856, 116, 27, s.waterCourse === s.gear ? amber : teal)
    textAt('WATER RUDDER', 856, 157, 16, muted)
    textAt(s.waterRudder ? 'DOWN' : 'UP', 856, 187, 23, teal)
    strip([
      ['BANK', bank],
      ['FLAP', s.flaps ? 'DOWN' : 'UP'],
      [
        s.exitZ !== null ? 'GATE' : s.waterCourse ? 'BUOYS' : 'RWY 36',
        Math.round(s.exitZ !== null ? Math.max(0, s.z - s.exitZ) : d.range) +
          ' m',
      ],
      ['TRIM', d.trim],
    ])
  } else if (s.p.id === 1 || s.manifest) {
    inset(0, 370)
    inset(379, 306)
    inset(695, 305)
    textAt('IAS', 53, 35, 15, cyan)
    textAt('HDG  ' + d.heading + '°', 185, 35, 18, teal)
    textAt('ALT', 315, 35, 15, cyan)
    attitude(185, 149, 98, true)
    function tape(x, w, value, interval) {
      rect(x, 51, w, 196, '#26303c')
      for (let j = -4; j <= 4; j++) {
        const mark = (Math.floor(value / interval) + j) * interval
        const y = 149 - ((mark - value) / interval) * 36
        if (y < 60 || y > 238 || mark < 0) continue
        textAt(mark, x + w / 2, y, 16)
      }
      rect(x - 2, 132, w + 4, 34, '#060a0e')
      textAt(value, x + w / 2, 150, 22, teal)
    }
    tape(17, 65, d.airspeed, 10)
    tape(288, 65, d.altitude, 100)
    textAt('KT', 49, 264, 15, cyan)
    textAt('V/S ' + vs, 184, 264, 18)
    textAt('FT', 320, 264, 15, cyan)
    if (s.manifest) {
      const m = s.manifest
      const limit = s.dispatch ? m.clearBy : (s.trial?.stop ?? runway)
      const distance = limit + s.z
      textAt('ATLAS   /   ' + m.mass + ' T', 532, 36, 19, cyan)
      textAt(m.payload + ' T FREIGHT', 532, 73, 22, amber)
      for (let i = 0; i < 10; i++)
        rect(409 + i * 25, 95, 22, 20, i < m.payload / 10 ? amber : '#304751')
      textAt(
        s.dispatch ? '50 FT LINE' : s.trial ? 'STOP LINE' : 'RUNWAY END',
        532,
        146,
        16,
        muted,
      )
      textAt(
        Math.floor(distance) + ' M',
        532,
        177,
        28,
        distance > 0 ? paper : amber,
      )
      rect(409, 203, 247, 8, '#304751')
      rect(409, 203, 247 * clamp(-s.z / limit, 0, 1), 8, teal)
      textAt(
        s.ground && !s.touch
          ? 'ROTATE  ' + m.vr + ' KT'
          : s.touch
            ? 'ROLL  ' + Math.round(s.furthest - s.touch.distance) + ' M'
            : 'V/S  ' + vs,
        532,
        251,
        20,
        teal,
      )
    } else {
      // Heading-up plan view. Range auto-scales to keep the threshold in sight.
      textAt(s.destination ? 'LUMA 36' : 'RWY 36', 406, 38, 17, cyan, 'left')
      textAt((d.range / 1852).toFixed(2) + ' NM', 660, 38, 17, teal, 'right')
      c.save()
      c.beginPath()
      c.rect(395, 55, 274, 188)
      c.clip()
      c.translate(532, 149)
      for (const r of [42, 84]) ring(0, 0, r, '#425a64', 1.5)
      c.save()
      c.rotate(-s.heading)
      // Keep the threshold inside the outer ring even on the outbound leg.
      const ringNM = Math.max(0.125, 2 ** Math.ceil(Math.log2(d.range / 1852)))
      const scale = 84 / (1852 * ringNM)
      const x = -d.dx * scale,
        y = -d.dz * scale
      c.setLineDash([5, 6])
      line(x, y, x, y + 360, '#cb91ff', 2)
      c.setLineDash([])
      line(x, y, x, y - (s.destination?.length ?? runway) * scale, paper, 6)
      line(x - 6, y, x + 6, y, teal, 3)
      c.restore()
      textAt(ringNM + ' NM', 130, 78, 15, cyan, 'right')
      line(0, -14, 0, 15, paper, 3)
      line(-14, 2, 14, 2, paper, 3)
      line(-5, 13, 5, 13, paper, 3)
      c.restore()
      textAt(
        Math.abs(d.dx) < 0.5
          ? 'ON CENTER'
          : 'XTK  ' +
              Math.round(Math.abs(d.dx)) +
              ' M ' +
              (d.dx < 0 ? 'L' : 'R'),
        532,
        261,
        17,
        cyan,
      )
    }
    textAt('THRUST   /   LINKED', 847, 38, 17, muted)
    for (let i = 0; i < 4; i++) {
      const x = 751 + 64 * i
      rect(x - 11, 67, 22, 91, '#2d3c47')
      rect(x - 11, 158 - 91 * s.engine, 22, 91 * s.engine, teal)
      line(
        x - 16,
        158 - 91 * s.throttle,
        x + 16,
        158 - 91 * s.throttle,
        amber,
        3,
      )
      textAt(d.output, x, 175, 19, teal)
      textAt('E' + (i + 1), x, 196, 14, muted)
    }
    textAt(
      'GEAR  ' +
        (s.gear ? 'DOWN' : 'UP') +
        '    FLAPS  ' +
        (s.flaps ? 'DN' : 'UP'),
      847,
      230,
      17,
      s.gear ? teal : paper,
    )
    textAt(
      s.speedBrake
        ? 'SPEED BRAKE   OUT'
        : s.brake
          ? 'WHEEL BRAKES'
          : 'SPEED BRAKE   IN',
      847,
      258,
      17,
      s.speedBrake ? amber : paper,
    )
  } else if (s.p.id === 3) {
    const knots = s.v * 1.94384
    const target = s.trial?.maxKnots
    const color = target && knots > target ? amber : teal
    rect(6, 6, 988, 228, '#041b23', 19)
    rect(12, 12, 976, 216, '#051118', 15)
    // Velocity arc and the speed trap marker share a 0–300 knot scale.
    const angle = (kt) => Math.PI * (0.88 + 1.24 * Math.min(kt / 300, 1))
    ring(122, 135, 88, '#284852', 12, angle(0), angle(300))
    if (knots > 0) ring(122, 135, 88, color, 12, angle(0), angle(knots))
    if (target) {
      const a = angle(target)
      line(
        122 + 72 * Math.cos(a),
        135 + 72 * Math.sin(a),
        122 + 103 * Math.cos(a),
        135 + 103 * Math.sin(a),
        paper,
        5,
      )
    }
    textAt('IAS KT', 122, 100, 18, cyan)
    textAt(d.airspeedText, 122, 140, 44, color)
    textAt(target ? 'MAX ' + target : 'SWIFT S4', 122, 195, 18, muted)
    attitude(364, 120, 103, true)
    for (const [i, [label, val]] of [
      ['ALT FT', alt],
      ['V/S', vs],
      ['BANK', bank],
      ['LOAD', s.load.toFixed(1) + ' G'],
    ].entries()) {
      textAt(label, 500, 51 + i * 46, 17, muted, 'left')
      textAt(val, 705, 51 + i * 46, 26, paper, 'right')
    }
    line(737, 30, 737, 210, '#224552', 2)
    textAt('TURBINE', 863, 47, 18, cyan)
    textAt(engine, 863, 94, 37, teal)
    rect(773, 124, 180, 12, '#284852')
    rect(773, 124, 180 * s.engine, 12, teal)
    const lever = 773 + 180 * s.throttle
    line(lever, 118, lever, 142, amber, 4)
    textAt('SPEED BRAKE', 863, 168, 16, muted)
    textAt(
      s.speedBrake ? 'DEPLOYED' : 'STOWED',
      863,
      198,
      22,
      s.speedBrake ? amber : teal,
    )
    strip([
      ['GEAR', s.gear ? 'DN' : 'UP', s.gear ? teal : amber],
      ['FLAP', s.flaps ? 'DN' : 'UP'],
      [s.destination ? 'LUMA' : 'RWY 36', Math.round(d.range) + ' m'],
      ['TRIM', d.trim],
    ])
  } else {
    gauge(126, 121, 111, 'AIRSPEED', 'KT', d.airspeed, 0, 250, 25, d.airspeed)
    gauge(
      375,
      121,
      111,
      'LOAD',
      'G',
      s.load,
      -6,
      10,
      2,
      s.load.toFixed(1),
      amber,
    )
    attitude(622, 121, 111)
    rect(754, 24, 234, 194, '#060a10', 14)
    for (const [i, [label, val]] of [
      ['ALT FT', alt],
      ['V/S', vs],
      ['ROLL °/s', d.turn],
      ['ENG', engine],
    ].entries()) {
      textAt(label, 772, 55 + 44 * i, 16, muted, 'left')
      textAt(val, 967, 55 + 44 * i, 24, teal, 'right')
    }
    strip([
      ['MIN G', s.peakNegative.toFixed(2), amber],
      ['MAX G', s.peakPositive.toFixed(2), amber],
      ['BANK', bank],
      ['TRIM', d.trim],
    ])
  }
}
