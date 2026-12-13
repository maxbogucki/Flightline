const el = (id) => document.getElementById(id)
let s,
  keys = {},
  paused = false,
  view = 0,
  preferredView = 0,
  az = 0,
  elev = 0.19,
  zoom = 1,
  drag = null,
  mouse = null
const best = new Map()
let payload = 20,
  previousResult = null
function restoreResult() {
  const old = previousResult
  previousResult = null
  panel(...old)
}
function recordKey(s) {
  return (
    (s.dispatch ? 'dispatch' : s.mode) +
    '-' +
    s.p.id +
    (s.manifest ? '-' + s.manifest.payload : '')
  )
}
function loadout() {
  // Choosing a load starts a new flight. The original flight can still resume.
  if (previousResult) return restoreResult()
  if (s.finished)
    previousResult = [
      el('caption').textContent,
      el('title').textContent,
      el('detail').innerHTML,
    ]
  panel(
    'ATLAS F8   /   RWY 36',
    'Choose your freight',
    'Reach 50 ft before the amber stripe. Then fly a separate landing with the same load.' +
      [20, 100]
        .map((t) => {
          const m = atlasLoad(t)
          const dep = best.get('dispatch-7-' + t) ?? '—',
            arr = best.get('3-7-' + t) ?? '—'
          return (
            '<button class="loadChoice" id="load' +
            t +
            '"><strong>' +
            t +
            ' t · ' +
            (t === 20 ? 'Express mail' : 'Machine parts') +
            '</strong>' +
            m.mass +
            ' t gross · Rotate at ' +
            m.vr +
            ' kt<br>Climb by ' +
            m.clearBy +
            ' m · Stop by ' +
            m.stop +
            ' m<small>BEST &nbsp; OUT ' +
            dep +
            ' &nbsp; / &nbsp; IN ' +
            arr +
            '</small></button>'
          )
        })
        .join(''),
  )
  if (previousResult) {
    el('panel').classList.remove('result')
    el('next').hidden = true
    el('resume').textContent = 'Back to results'
  }
  el('again').hidden = true
  for (const t of [20, 100])
    el('load' + t).onclick = () => {
      payload = t
      keys = {}
      reset(7, 2, { dispatch: true })
    }
}
el('loadout').onclick = loadout
el('next').onclick = () =>
  reset(s.trial ? (s.p.id + 1) % fleet.length : s.p.id, 3)
const views = ['Chase', 'Cockpit', 'Orbit', 'Cabin']
const fields = ['Airspeed', 'Altitude', 'Heading', 'V/S', 'Throttle']
const units = ['kt', 'ft', '°', 'fpm', '%']
el('stats').innerHTML = fields
  .map(
    (f, i) =>
      '<div><label>' +
      f.toUpperCase() +
      '</label><output></output><em>' +
      units[i] +
      '</em></div>',
  )
  .join('')
const outs = document.querySelectorAll('output')
const modes = [...el('modes').children]
fleet.forEach((p) => el('plane').add(new Option(p.name, p.id)))
modes.forEach((m, i) => (m.onclick = () => reset(s.p.id, i)))
el('freight').onclick = () => reset(5, 3)
el('plane').onchange = (e) =>
  reset(+e.target.value, s.shuttle || s.race || s.sonic ? 0 : s.mode)
function setView(v, remember = true) {
  if (remember) preferredView = v
  delete keys.ClickBrake
  document.body.classList.remove('clean')
  view = v
  zoom = 1
  az = 0
  elev = 0.19
  drag = mouse = null
  el('dash').hidden = view !== 1
  el('lever').blur()
  document.body.dataset.plane = s.p.id
  document.body.classList.toggle('cockpit', view === 1)
  el('view').textContent = views[v] + '  ▸'
}
function reset(id, mode, launch = null) {
  previousResult = null
  s = spawn(id, mode, launch, payload)
  el('loadout').hidden = !s.manifest && mode !== 0
  el('loadout').textContent = s.manifest
    ? s.manifest.payload + ' t · Change load U'
    : 'Atlas freight · U'
  id = s.p.id
  document.body.classList.toggle('racing', !!s.race || !!s.sonic)
  el('freight').hidden = mode !== 0
  modes[2].textContent = s.p.amphibian ? 'Bay takeoff' : 'Takeoff'
  modes[3].textContent = s.p.twin
    ? 'Cargo trial'
    : s.p.amphibian
      ? 'Bay trial'
      : 'Trials'
  el('status').hidden = true
  showZone(s.waterCourse ? null : s.trial, s.dispatch ? s.manifest : null)
  el('targets').hidden = !s.trial
  const t = s.trial
  el('location').textContent = s.sonic
    ? 'SOLACE D2 / OFFSHORE'
    : s.race
      ? 'VALE T9 / RIDGE'
      : s.shuttle
        ? 'LUMA KEY  /  3 PAX'
        : t?.cargo
          ? 'LUMA KEY / CARGO'
          : t
            ? 'LANDING TRIAL  /  0' + (id + 1)
            : s.waterCourse
              ? 'GLASSWATER  /  DEPARTURE'
              : 'CAPE AURELIA  /  RWY 36'
  if (t)
    el('targets').innerHTML =
      'Touch ' +
      t.near +
      '–' +
      t.far +
      ' m  ·  Within ' +
      t.width +
      ' m of center<br>Sink ≤ ' +
      t.maxSink +
      ' m/s' +
      (t.stop < runway ? '  ·  Stop by ' + t.stop + ' m' : '')
  if (s.dispatch)
    el('location').textContent = 'ATLAS F8 / ' + s.manifest.mass + ' T GROSS'
  const record = best.get(recordKey(s))
  if (record !== undefined) el('location').textContent += '  ·  BEST ' + record
  document.body.classList.remove('ended')
  el('next').hidden = true
  delete keys.ClickBrake
  paused = false
  el('dash').inert = false
  el('panel').hidden = true
  models.forEach((m, i) => (m.visible = i === id))
  modes.forEach((m, i) => m.classList.toggle('active', i === mode))
  el('plane').value = id
  el('pause').textContent = 'Ⅱ'
  setView(preferredView)
}
function retry() {
  reset(s.p.id, s.mode, s.dispatch ? { dispatch: true } : s.launch)
}
el('retry').onclick = el('again').onclick = retry
el('deckEntry').onclick = () => setView(1)
el('view').onclick = () => setView((view + 1) % 4)
function panel(caption, title, detail) {
  if (s.finished) keys = {}
  delete keys.ClickBrake
  mouse = drag = null
  paused = true
  el('dash').inert = true
  el('status').hidden = true
  el('panel').hidden = false
  for (const control of el('dash').querySelectorAll('input,button'))
    control.blur()
  el('pause').textContent = '▶'
  el('caption').textContent = caption
  el('title').textContent = title
  el('detail').innerHTML = detail
  el('resume').textContent = canLaunch()
    ? 'Launch here · L'
    : s.finished
      ? 'Fly again'
      : 'Resume'
  el('again').hidden = !!s.finished
  el('next').hidden = !s.finished
  el('next').textContent = s.dispatch
    ? 'Land ' + s.manifest.payload + ' t →'
    : s.trial
      ? 'Next trial →'
      : 'Try a trial →'
  document.body.classList.toggle('ended', !!s.finished)
  el('panel').classList.toggle('result', !!s.finished)
}
function pause() {
  if (previousResult) return restoreResult()
  if (s.finished) return
  if (paused) {
    paused = false
    el('dash').inert = false
    el('panel').hidden = true
    el('pause').textContent = 'Ⅱ'
    return
  }
  panel(
    'FLIGHTLINE   /   PAUSED',
    'Flight controls',
    [
      ['Nose up / down', '↓ / ↑'],
      ['Bank left / right', '← / →'],
      ['Mouse yoke', 'Hold + drag'],
      ['Rudder left / right', 'A / D'],
      ['Power up / down', 'W / S'],
      ['Brake', 'Space'],
      ['Flaps / gear', 'F / G'],
      ['Trim nose up / down', '] / ['],
      ['Full pitch above 40 ft', 'Shift + ↑ ↓'],
      ['Full rudder', 'Shift + A / D'],
      ['Cycle aircraft', 'X'],
      ['Change view', 'C or 1 – 4'],
      ['Look around / zoom', 'Right drag / wheel'],
      [
        s.shuttle
          ? 'Select descent'
          : s.p.twin
            ? 'Arm reverse thrust'
            : s.p.amphibian
              ? 'Water rudder'
              : 'Timer / speed brake / G reset',
        'B',
      ],
      ['Toggle flight overlay', 'H'],
      ['Trial / Shuttle / Cargo / Ridge', 'T / J / K / V'],
      ['Atlas freight / Mach survey', 'U / M'],
      ['Retry / pause', 'R / P'],
    ]
      .map(([a, b]) => a + '<span>' + b + '</span>')
      .join('<br>'),
  )
}
el('pause').onclick = el('help').onclick = pause
function canLaunch() {
  return s.waterCourse && s.finished === 'Landed' && performanceCard(s).passed
}
el('resume').onclick = () => {
  if (previousResult) return restoreResult()
  if (canLaunch()) reset(s.p.id, 2, { x: s.x, z: s.z })
  else if (s.finished) retry()
  else pause()
}
let statusUntil = 0
function tell(message) {
  if (!message) return
  el('status').textContent = message
  el('status').hidden = false
  statusUntil = s.t + 1.7
}
function command(action, value) {
  if (!paused && s.shuttle && action === 'special') {
    if (s.finished || s.descent) return
    selectDescent(s)
    tell(
      s.ground
        ? 'Descent unavailable on ground'
        : 'Descent selected · flare at 5 ft',
    )
    return
  }
  if (!paused) tell(operate(s, action, value))
}
for (const name of ['gear', 'flap', 'special', 'neutral']) {
  el(name).onclick = () => command(name)
}
el('trimUp').onclick = () => command('trim', 0.01)
el('trimDn').onclick = () => command('trim', -0.01)
el('up').onclick = () => command('throttle', s.throttle + 0.1)
el('down').onclick = () => command('throttle', s.throttle - 0.1)
el('power').onclick = () => command('throttle', s.throttle > 0 ? 0 : 1)
el('lever').oninput = (e) => command('throttle', +e.target.value / 100)
el('lever').onpointerup = (e) => e.target.blur()
el('lever').onpointercancel = (e) => e.target.blur()
el('brake').onpointerdown = (e) => {
  if (paused) return
  el('brake').setPointerCapture(e.pointerId)
  keys.ClickBrake = true
  if (!s.ground) tell('Wheel brakes · hold through touchdown')
}
el('brake').onlostpointercapture = () => delete keys.ClickBrake
el('brake').onkeydown = (e) => {
  if (e.code === 'Enter' && !paused) keys.ClickBrake = true
}
el('brake').onkeyup = el('brake').onblur = () => delete keys.ClickBrake
let audio,
  gain,
  motor,
  harmonic,
  wind,
  alarm,
  muted = false
function startAudio() {
  if (audio) {
    audio.resume()
    return
  }
  audio = new AudioContext()
  gain = audio.createGain()
  gain.connect(audio.destination)
  function voice(type, volume) {
    const osc = audio.createOscillator(),
      g = audio.createGain()
    osc.type = type
    osc.connect(g)
    g.connect(gain)
    g.gain.value = volume
    osc.start()
    return { osc, g }
  }
  motor = voice('triangle', 0.1)
  harmonic = voice('sine', 0.045)
  alarm = voice('square', 0)
  const b = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  const buf = b.getChannelData(0)
  for (let i = 0; i < buf.length; i++) buf[i] = Math.random() * 2 - 1
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter()
  src.buffer = b
  src.loop = true
  filter.frequency.value = 630
  wind = audio.createGain()
  src.connect(filter)
  filter.connect(wind)
  wind.connect(gain)
  src.start()
  el('sound').textContent = 'Sound on'
}
// Impacts have their own brief envelope, independent of the paused engine.
function impactSound(crash) {
  if (!audio || muted) return
  const osc = audio.createOscillator(),
    pulse = audio.createGain()
  const t = audio.currentTime,
    duration = crash ? 0.58 : 0.19
  osc.type = crash ? 'triangle' : 'sine'
  osc.frequency.setValueAtTime(crash ? 155 : 110, t)
  osc.frequency.exponentialRampToValueAtTime(32, t + duration)
  pulse.gain.setValueAtTime(0.001, t)
  pulse.gain.exponentialRampToValueAtTime(crash ? 0.43 : 0.24, t + 0.012)
  pulse.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.connect(pulse)
  pulse.connect(audio.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function sound() {
  if (!audio) return
  const t = audio.currentTime,
    f = s.p.delta
      ? 69 + s.engine * 110
      : s.p.trainer
        ? 82 + s.engine * 103
        : s.p.twin
          ? 54 + 65 * Math.max(s.leftPower, s.leftReverse)
          : (s.p.id === 3 ? 66 : s.p.heavy ? 39 : s.p.id === 1 ? 48 : 30) +
            s.engine * 64
  gain.gain.setTargetAtTime(muted || paused ? 0 : 0.65, t, 0.08)
  motor.osc.frequency.setTargetAtTime(f, t, 0.09)
  harmonic.osc.frequency.setTargetAtTime(
    s.p.twin
      ? 55.5 + 65 * Math.max(s.rightPower, s.rightReverse)
      : s.p.delta
        ? f * 5.1
        : s.p.trainer
          ? f * 6.22
          : f *
            (s.p.id === 3 ? 9.1 : s.p.heavy ? 7.2 : s.p.id === 1 ? 8.04 : 2.03),
    t,
    0.09,
  )
  alarm.osc.frequency.value = 690
  alarm.g.gain.value = s.stall ? 0.035 : 0
  wind.gain.setTargetAtTime(
    Math.min(0.29, s.v * 0.002) +
      s.reverse * 0.19 +
      (s.ground && s.v > 3
        ? s.waterCourse
          ? Math.min(0.28, s.v * 0.011)
          : 0.11
        : 0),
    t,
    0.1,
  )
}
el('sound').onclick = () => {
  if (!audio) return startAudio()
  muted = !muted
  el('sound').textContent = muted ? 'Sound off' : 'Sound on'
}
addEventListener('pointerdown', (e) => {
  if (e.target !== el('sound')) startAudio()
})
document.addEventListener('click', (e) => {
  if (e.detail && e.target instanceof HTMLButtonElement) e.target.blur()
})
onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target === el('lever') && e.key.startsWith('Arrow')) {
    e.target.blur()
  }
  if (e.target.tagName === 'SELECT') {
    if (!e.key.startsWith('Arrow')) return
    e.target.blur()
  }
  if (e.code === 'Space' || e.key.startsWith('Arrow')) e.preventDefault()
  if (!paused) keys[e.code] = true
  if (e.repeat) return
  startAudio()
  if (e.code === 'KeyP' || e.code === 'Escape') {
    pause()
    return
  }
  if (e.code === 'KeyL' && canLaunch() && !previousResult) el('resume').click()
  if (e.code === 'KeyR') retry()
  if (e.code === 'KeyU') return loadout()
  if (e.code === 'KeyT') reset(s.p.id, 3)
  if (e.code === 'KeyM') reset(8, 6)
  if (e.code === 'KeyV') reset(6, 5)
  if (e.code === 'KeyK') reset(5, 3)
  if (e.code === 'KeyJ') reset(0, 4)
  if (e.code === 'KeyX')
    reset(
      (s.p.id + 1) % fleet.length,
      s.shuttle || s.race || s.sonic ? 0 : s.mode,
    )
  if (paused) return
  if (e.code === 'KeyC') el('view').click()
  if (/^Digit[1-4]$/.test(e.code)) setView(+e.code.at(-1) - 1)
  if (e.code === 'KeyH') {
    const off = document.body.classList.toggle('clean')
    tell(off ? 'Overlay hidden · H to restore' : 'Overlay on')
  }
  if (e.code === 'KeyB') command('special')
  if (e.code === 'KeyG') command('gear')
  if (e.code === 'KeyF') command('flap')
  if (e.code === 'BracketRight' || e.code === 'BracketLeft')
    command('trim', e.code === 'BracketRight' ? 0.01 : -0.01)
}
onkeyup = (e) => delete keys[e.code]
onblur = () => {
  keys = {}
  if (!paused) pause()
}
el('plane').addEventListener('change', () => el('plane').blur())
renderer.domElement.oncontextmenu = (e) => e.preventDefault()
renderer.domElement.onpointerdown = (e) => {
  if (paused) return
  drag = {
    x: e.clientX,
    y: e.clientY,
    az,
    elev,
    look: e.button === 2 || view >= 2,
  }
  renderer.domElement.setPointerCapture(e.pointerId)
}
onpointermove = (e) => {
  if (!drag) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (drag.look) {
    az = drag.az - dx * 0.006
    elev = clamp(drag.elev + dy * 0.005, -1.28, 1.4)
  } else mouse = { roll: clamp(dx / 190, -1, 1), pitch: clamp(dy / 210, -1, 1) }
}
onpointerup = onpointercancel = () => {
  drag = mouse = null
  delete keys.ClickBrake
}
onwheel = (e) => (zoom = clamp(zoom + e.deltaY * 0.001, 0.6, 2.8))
function instruments(d) {
  const id = s.p.id
  paintDeck(el('dials'), s, d)
  el('typeLabel').textContent = [
    '172S  /  PISTON',
    '747-8  /  JET',
    '330LX  /  ACRO',
    'SWIFT  /  S4',
    'TERN  /  A5',
    'C12 / TWIN',
    'T9 / TRAINER',
    'F8 / ' + s.manifest?.payload + ' T',
    'D2 / DELTA',
  ][id]
  el('lever').value = d.throttle
  el('cmdPower').textContent = d.throttle + '%'
  el('power').textContent = s.throttle > 0 ? 'IDLE' : 'FULL'
  el('trimRead').textContent =
    d.trim === 0 ? '0' : (d.trim > 0 ? '↑ ' : '↓ ') + Math.abs(d.trim)
  el('flap').textContent =
    id === 2 ? 'NO FLAPS' : s.flaps ? 'FLAPS DN' : 'FLAPS UP'
  el('flap').disabled = id === 2
  el('flap').setAttribute('aria-pressed', s.flaps)
  el('gear').textContent = !s.p.retractable
    ? 'FIXED GEAR'
    : s.gear
      ? 'GEAR DN'
      : 'GEAR UP'
  el('gear').disabled = !s.p.retractable
  el('gear').setAttribute('aria-pressed', s.p.retractable && s.gear)
  el('gear').classList.toggle('locked', gearWarning(s))
  el('special').disabled = s.shuttle && (s.ground || s.descent)
  el('special').textContent = s.shuttle
    ? s.descent
      ? 'ON FINAL'
      : 'DESCEND B'
    : s.p.twin
      ? s.reverse
        ? 'REV ACTIVE'
        : s.reverseArmed
          ? 'REV ARMED'
          : 'ARM REV B'
      : id === 0
        ? s.timerRunning
          ? 'STOP TIMER'
          : s.timer
            ? 'RESET TIMER'
            : 'START TIMER'
        : s.p.turbine
          ? s.speedBrake
            ? 'SPD BRK OUT'
            : 'SPD BRK IN'
          : s.p.amphibian
            ? s.waterRudder
              ? 'RUDDER DN'
              : 'RUDDER UP'
            : 'RESET G'
  el('special').setAttribute(
    'aria-pressed',
    s.reverseArmed ||
      s.descent ||
      s.timerRunning ||
      s.speedBrake ||
      s.waterRudder,
  )
  el('special').title = s.shuttle
    ? 'Select descent at 580 m (B)'
    : [
        'Flight stopwatch (B)',
        'Toggle speed brake (B)',
        'Reset G peaks (B)',
        'Toggle speed brake (B)',
        'Water rudder below 23 kt (B)',
        'Arm reverse for landing below 65% power (B)',
        'Toggle speed brake (B)',
        'Toggle speed brake (B)',
        'Toggle speed brake (B)',
      ][id]
  el('brake').setAttribute('aria-pressed', s.brake)
  el('brake').disabled = s.waterCourse
  el('brake').textContent = s.waterCourse
    ? 'HULL DRAG'
    : s.brake
      ? 'BRAKING'
      : 'HOLD BRAKE'
}
function hud() {
  const d = readPanel(s)
  const values = [d.airspeedText, d.altitude, d.heading, d.vsi, d.throttle]
  outs.forEach((o, i) => (o.textContent = values[i]))
  if (view === 1) instruments(d)
  if (s.t > statusUntil) el('status').hidden = true
  el('task').hidden = !!s.finished
  el('pad').hidden = !!s.finished
  el('trim').hidden = Math.abs(s.trim) < 0.001
  el('trim').textContent =
    'TRIM  ' + (s.trim > 0 ? '↑ ' : '↓ ') + Math.round(Math.abs(s.trim) * 100)
  const showGuide =
    !s.finished &&
    (s.touch || ((s.mode === 0 || s.trial || s.shuttle) && !s.ground))
  el('guide').hidden = !showGuide
  if (showGuide) {
    const g = guidance(s)
    el('tracking').textContent = s.touch
      ? s.waterCourse
        ? 'CHANNEL POSITION'
        : 'RUNWAY POSITION'
      : 'PROJECTED TRACK'
    el('wind').textContent = g.wind || ''
    el('speedCue').hidden = !g.speedCue
    el('speedCue').textContent = g.speedCue
    el('offset').textContent = g.position
    el('range').textContent = g.distance
    el('marker').style.left = clamp(50 + (10 * g.aim) / g.margin, 1, 99) + '%'
    el('cue').textContent = g.cue
    el('cue').classList.toggle('urgent', g.urgent)
  }
  if (s.trial && !s.ground) {
    const sink = Math.max(0, -s.v * Math.sin(s.gamma))
    el('sink').textContent =
      'Sink ' +
      measured(sink, s.trial.cargo ? 2 : 1, 0, s.trial.maxSink) +
      ' / ' +
      s.trial.maxSink +
      ' m/s'
    el('sink').classList.toggle('over', sink > s.trial.maxSink)
  }
  el('sink').hidden = !s.trial || s.ground || !!s.finished
  const info = s.touch
    ? [
        s.waterCourse ? 'Idle and coast' : 'Brake to a stop',
        (s.waterCourse ? 'Splashdown ' : 'Touchdown ') +
          Math.round(s.touch.distance) +
          ' m  ·  ' +
          s.touch.sink.toFixed(s.trial?.cargo ? 2 : 1) +
          ' m/s sink',
      ]
    : s.exitZ !== null
      ? [
          s.ground ? 'Launch through the ring' : 'Aim for the gold ring',
          s.ground
            ? s.v >= 26.46
              ? 'Hold ↓ until liftoff'
              : 'Hold W · pull ↓ at 51 kt'
            : Math.max(0, Math.round(s.z - s.exitZ)) +
              ' m to gate · aim for 131 ft',
        ]
      : s.ground
        ? [
            'Power up and rotate',
            'Hold W  ·  Pull ↓ at ' +
              Math.round(s.p.vs * 2.45) +
              ' kt, then release',
          ]
        : s.trial
          ? [s.trial.name, s.trial.goal]
          : s.mode === 0
            ? ['Land on runway 36', 'Guide the diamond into the green band']
            : s.mode === 1
              ? [
                  'Coastal slalom  ·  ' + s.hits + ' / ' + gates.length,
                  s.gate === gates.length
                    ? 'Course complete  ·  Keep exploring'
                    : 'Optional  ·  Fly through the rings',
                ]
              : ['Explore the cape', 'C  ·  Switch camera    /    P  ·  Pause']
  if (s.shuttle && !s.touch) {
    const r = routeGuide(s)
    info[0] = r.phase + ' · ' + r.action
    info[1] =
      r.phase === 'High approach'
        ? 'Descent missed · aim for 580 m'
        : s.ground
          ? 'Release on liftoff · A / D to steer'
          : s.descent
            ? s.h < 3
              ? 'Manual pitch · soften touchdown'
              : 'Soft landing ≤ 1.1 m/s  ·  +20'
            : 'Pitch assist on · steer with A / D'
  }
  if (s.mode === 1) {
    const record = best.get(recordKey(s))
    const locationText =
      (s.destination ? 'LUMA KEY' : 'CAPE AURELIA') +
      ' / RWY 36' +
      (record === undefined ? '' : ' · BEST ' + record)
    if (el('location').textContent !== locationText)
      el('location').textContent = locationText
    if (s.destination && !s.touch)
      info[1] =
        'Island strip · 720 m · ' + Math.round(d.range) + ' m to threshold'
  }
  if (s.dispatch && !s.finished) {
    const m = s.manifest
    info[0] = s.ground
      ? d.airspeed >= m.vr
        ? 'Hold ↓ now'
        : 'W · rotate at ' + m.vr + ' kt'
      : 'Release ↓ · climb to 50 ft'
    info[1] =
      Math.ceil(m.clearBy + s.z) + ' m to stripe · ' + d.altitude + ' / 50 ft'
  }
  if (s.sonic && !s.finished) {
    const g = sonicGuide(s)
    info[0] = s.leg + 1 + ' / 3 · ' + g.stage
    info[1] = [
      '1,200 m · Mach ≥ 1.04',
      'Auto turn · exit ≤ M 0.86',
      '600 m · M 0.52–0.72',
    ][s.leg]
    el('guide').hidden = false
    el('targets').hidden = false
    el('targets').textContent =
      s.leg === 1 ? '← Widen · → Tighten' : 'Auto heading · steer with ↑ ↓'
    el('tracking').textContent = 'MACH ' + g.m.toFixed(3)
    el('wind').textContent = s.t.toFixed(1) + ' / 120 s'
    el('offset').textContent = Math.round(s.h) + ' m'
    el('range').textContent =
      s.leg === 1
        ? Math.ceil(g.range) + '° to go'
        : (g.range / 1000).toFixed(2) + ' km'
    el('cue').textContent = g.pitch
    el('cue').classList.remove('urgent')
    el('speedCue').hidden = false
    el('speedCue').textContent = g.power
  }
  if (s.race && !s.finished) {
    const r = raceGuide(s)
    info[0] = s.gate + 1 + ' / ' + ridge.length + '  ·  ' + r.g.name
    info[1] = r.rule + '  ·  +4'
    el('guide').hidden = false
    el('tracking').textContent = s.hits + ' CLEAR'
    el('wind').textContent = s.t.toFixed(1) + ' s'
    el('offset').textContent = 'Gate ' + (s.gate + 1)
    el('range').textContent = Math.ceil(r.range) + ' m'
    el('cue').textContent = r.steering + '  /  ' + r.vertical
    el('cue').classList.remove('urgent')
    el('speedCue').hidden = false
    el('speedCue').textContent = r.power
  }
  el('goal').textContent = info[0]
  el('hint').textContent = info[1]
  const warn = s.finished
    ? ''
    : s.stall
      ? 'STALL  ·  Ease the nose down'
      : gearWarning(s)
        ? s.waterCourse
          ? 'PRESS G · RAISE WHEELS'
          : 'GEAR UP  ·  G'
        : s.h < 5 && s.v * Math.sin(s.gamma) < (s.waterCourse ? -2.45 : -3.3)
          ? 'SINK RATE  ·  Ease back ↓'
          : ''
  el('notice').hidden = !warn
  el('notice').textContent = warn
}
const shadow = new T.Mesh(
  new T.CircleGeometry(1, 32),
  new T.MeshBasicMaterial({
    transparent: true,
    color: 0x081b20,
    opacity: 0.3,
    depthWrite: false,
  }),
)
shadow.rotation.x = -Math.PI / 2
scene.add(shadow)
function draw() {
  const m = models[s.p.id],
    { gear, pilot, spoilers, inside, prop, jet, ailerons, flaps, y } =
      m.userData
  const crashed =
      s.finished &&
      (!s.sonic || s.finished === 'Water impact') &&
      ![
        'Landed',
        'Gate missed',
        'Bay cleared',
        'Ridge cleared',
        'Course missed',
        'Load airborne',
        'Climb missed',
        'Low energy',
        'Time expired',
      ].includes(s.finished),
    L = s.p.length,
    S = s.p.span
  m.position.set(
    s.x + (s.waterCourse ? bay.x : s.localIsland ? island.x : 0),
    s.h + (s.waterCourse ? bay.y : s.p.amphibian ? 0.35 : 0) + 0.035,
    s.z + (s.localIsland ? island.z : 0),
  )
  if (s.manifest) m.userData.extraCargo.visible = s.manifest.payload === 100
  drawBay(s, m)
  drawRace(s)
  drawSurvey(s)
  if (s.p.delta)
    for (const core of m.userData.cores) core.scale.z = 0.05 + s.engine * 0.23
  if (m.userData.passengers) m.userData.passengers.visible = s.shuttle
  if (m.userData.rudder) m.userData.rudder.rotation.x = s.waterRudder ? 0 : 1.47
  gates.forEach((g, i) => {
    g.visible = s.mode === 1 && i >= s.gate
    g.scale.setScalar(jet ? 85 : 54)
  })
  spray.visible = !!crashed
  if (crashed) {
    const wet =
      s.sonic || s.waterCourse || terrain(m.position.x, m.position.z) < -1
    spray.position.copy(m.position)
    spray.scale.setScalar(L)
    spray.children.forEach((o, i) =>
      o.material.color.set(wet ? 0xd5ffff : i % 3 ? 0x514846 : 0xff8b29),
    )
  }
  m.rotation.set(s.pitch, -s.heading, crashed ? -0.49 : -s.bank, 'YXZ')
  prop.rotation.z = s.propAngle
  if (s.p.twin) {
    m.userData.rightProp.rotation.z = -s.rightAngle
    for (const blade of m.userData.blades)
      blade.rotation.y = blade.userData.hand * (0.26 - s.reverse * 0.75)
  }
  ailerons.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * s.rate * 0.33))
  flaps.forEach((a) => (a.rotation.x = s.flaps ? 0.48 : 0))
  for (const part of m.children)
    part.visible =
      view === 1
        ? part === pilot
        : view === 3
          ? part === inside
          : part !== inside && part !== pilot
  gear.visible = view !== 1 && view !== 3 && s.gear && !crashed
  for (const blade of spoilers) {
    blade.visible = s.speedBrake && view !== 1 && view !== 3
    blade.rotation.x = -0.72
  }
  m.visible = true
  shadow.position.set(
    m.position.x + 0.5 * s.h,
    0.095,
    m.position.z + 0.32 * s.h,
  )
  shadow.scale.set(S * 0.49, L * 0.39, 1)
  shadow.material.opacity = 0.34 * clamp(1 - s.h / 65, 0, 1)
  const groundLevel = terrain(m.position.x, m.position.z)
  shadow.visible = !s.waterCourse && groundLevel > -1 && groundLevel <= 0
  camera.fov =
    (view === 3 ? 78 : view === 1 ? 68 : 54) * (camera.aspect < 1 ? 1.25 : 1)
  camera.updateProjectionMatrix()
  camera.up.set(0, 1, 0)
  const center = m.position.clone().add(new T.Vector3(0, y, 0))
  if (view === 1 || view === 3) {
    const cabin = view === 3
    if (cabin && m.userData.rearEye) camera.position.copy(m.userData.rearEye)
    else if (cabin)
      camera.position.set(0, jet ? 6.2 : y + 0.91, jet ? 18 : 1.35)
    else camera.position.copy(pilot.position)
    camera.position.applyQuaternion(m.quaternion).add(m.position)
    camera.quaternion.copy(m.quaternion)
    camera.rotateY(az)
    camera.rotateX(
      0.19 -
        elev -
        (cabin
          ? (m.userData.rearPitch ?? (m.userData.rearEye ? 0.42 : 0.17))
          : 0.045),
    )
    camera.fov = clamp(camera.fov / zoom, 24, 115)
    camera.updateProjectionMatrix()
  } else {
    const distance =
      Math.max(L, S) *
      zoom *
      (view === 2 ? 1.47 : 1.26) *
      Math.max(1, 1.55 / camera.aspect)
    const a = az - s.heading,
      b = view === 2 ? elev : elev - s.gamma * 0.54
    camera.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(distance)
      .add(center)
    camera.position.y = Math.max(0.5, camera.position.y)
    camera.lookAt(
      center.x,
      center.y + (view === 2 ? 0 : distance * 0.105),
      center.z,
    )
  }
  sky.position.copy(camera.position)
  water.material.uniforms.time.value = s.t
  if (view === 3 && m.userData.repeaters) {
    const canvas = el('dials')
    paintDeck(canvas, s, readPanel(s))
    m.userData.repeaters(canvas)
  }
  renderer.render(scene, camera)
}
function update(dt) {
  const axis = (a, b) => Number(!!keys[a]) - Number(!!keys[b])
  const full = keys.ShiftLeft || keys.ShiftRight
  const k = {
    assisted: !full,
    pitch: pilotPitch(s, mouse?.pitch ?? axis('ArrowDown', 'ArrowUp'), full),
    roll: mouse?.roll ?? axis('ArrowRight', 'ArrowLeft'),
    yaw: axis('KeyD', 'KeyA'),
    power: axis('KeyW', 'KeyS'),
    brake: keys.Space || keys.ClickBrake,
  }
  const deployed = s.speedBrake,
    armed = s.reverseArmed
  const priorLeg = s.leg,
    peak = s.peakMach
  const priorGate = s.gate
  const priorZ = s.z,
    wasGround = s.ground
  step(s, k, dt, terrain)
  if (s.sonic && peak < 1 && s.peakMach >= 1) {
    tell('Mach 1 · sound barrier crossed')
    impactSound(false)
  }
  if (s.sonic && s.leg !== priorLeg)
    tell(
      s.leg === 1
        ? 'Outbound clear · S to idle, B to brake'
        : 'Turn clear · descend to 600 m',
    )
  if (s.race && s.gate !== priorGate) {
    const split = s.splits.at(-1)
    tell(
      ridge[priorGate].name +
        ' · ' +
        (split.hit
          ? split.bonus
            ? 'Perfect +14'
            : 'Clear +10'
          : 'Missed by ' + Math.ceil(split.error - raceRadius) + ' m'),
    )
  }
  if (armed && !s.reverseArmed && s.throttle >= 0.65)
    tell('Reverse disarmed · high power')
  if (deployed && !s.speedBrake) tell('Speed brake stowed · high power')
  if (!wasGround && s.touch) impactSound(false)
  const gate = gates[s.gate]
  if (
    s.mode === 1 &&
    gate &&
    priorZ >= gate.position.z &&
    s.z < gate.position.z
  ) {
    if (
      Math.hypot(s.x - gate.position.x, s.h - gate.position.y) <= gate.scale.x
    )
      s.hits++
    s.gate++
  }
  if (s.finished) {
    if (s.sonic) {
      const pass = s.finished === 'Survey complete',
        key = recordKey(s),
        previous = best.get(key) ?? 0
      if (pass) best.set(key, Math.max(previous, s.score))
      if (s.finished === 'Water impact') {
        impactSound(true)
        setView(2, false)
      }
      const advice = {
        'Climb missed': 'Level near 1,200 m. Cross between 1,050 and 1,350 m.',
        'Below Mach target':
          'Hold W and stow the gear, flaps and brake for Mach 1.04.',
        'Turn too fast':
          'Idle with S after the first gate. Press B to slow below Mach 0.86.',
        'Return height missed':
          'After the turn, descend through the ring at 480–720 m.',
        'Return speed missed':
          'Enter the last ring between Mach 0.52 and 0.72.',
        'Low energy':
          'Stow the speed brake near Mach 0.67. Stay above Mach 0.40.',
        'Time expired':
          'Keep speed through the turn. Bank right to tighten it.',
        'Water impact': 'Use ↓ to pull up. Level before the return gate.',
        'Survey complete':
          'Aim for 1,200 m outbound and 600 m at Mach 0.62 on return.',
      }
      const gate = (g, h, r, min, max) =>
        g
          ? measured(g.h, 0, h - r, h + r) +
            ' m · M ' +
            measured(g.m, 3, min, max)
          : '—'
      panel(
        'SOLACE D2 / ' + s.t.toFixed(2) + ' S',
        s.finished + (pass ? ' · ' + s.score + '/100' : ''),
        'Peak Mach<span>' +
          s.peakMach.toFixed(3) +
          '</span><br>Outbound<span>' +
          gate(s.passOut, 1200, 150, 1.04, Infinity) +
          '</span><br>Turn exit<span>' +
          (s.turnMach ? 'M ' + measured(s.turnMach, 3, 0, 0.86) : '—') +
          '</span><br>Return<span>' +
          gate(s.passHome, 600, 120, 0.52, 0.72) +
          '</span><b class="summary">' +
          (pass
            ? s.score > previous
              ? 'New best'
              : 'Best ' + previous
            : 'No record · R to retry') +
          '</b><b class="advice">' +
          advice[s.finished] +
          '</b>',
      )
    } else if (
      s.dispatch &&
      ['Load airborne', 'Climb missed', 'Aborted departure'].includes(
        s.finished,
      )
    ) {
      const pass = s.finished === 'Load airborne',
        key = recordKey(s)
      if (pass) best.set(key, Math.max(best.get(key) ?? 0, s.score))
      panel(
        'ATLAS F8 / ' + s.manifest.payload + ' T FREIGHT',
        s.finished + (pass ? ' · ' + s.score + '/100' : ''),
        'Wheels up<span>' +
          (s.liftoff
            ? Math.round(s.liftoff.distance) +
              ' m · ' +
              Math.round(s.liftoff.knots) +
              ' kt'
            : '—') +
          '</span><br>' +
          'Height<span>' +
          Math.floor(s.h * 3.28084) +
          ' ft / 50 ft</span><br>Runway used<span>' +
          (pass ? Math.floor(-s.z) : Math.ceil(-s.z)) +
          ' / ' +
          s.manifest.clearBy +
          ' m</span>' +
          '<b class="summary">Departure best · ' +
          (best.get(key) ?? '—') +
          '</b><b class="advice">' +
          (pass
            ? 'Land this load. Brake before ' + s.manifest.stop + ' m.'
            : 'Use full power. Pull ↓ at ' +
              s.manifest.vr +
              ' kt and release at liftoff.') +
          '</b>U to change load · R to retry',
      )
    } else if (s.race) {
      if (s.finished === 'Terrain impact') {
        impactSound(true)
        setView(2, false)
        az = 0.96
        elev = 0.31
      }
      const passed = s.finished === 'Ridge cleared'
      const previous = best.get('5-6') ?? 0
      if (passed) best.set('5-6', Math.max(previous, s.score))
      const rows = s.splits
        .map((g, i) => {
          const gate = ridge[i]
          const metric = gate.bank
            ? measured(
                g.bank,
                1,
                gate.bank > 0 ? 20 : -90,
                gate.bank < 0 ? -20 : 90,
              ) + '°'
            : gate.min || gate.max
              ? measured(g.knots, 1, gate.min, gate.max) + ' kt'
              : measured(g.error, 1, 0, 20) + ' m'
          return (
            gate.name +
            '<span class="' +
            (g.hit ? 'good' : 'miss') +
            '">' +
            (g.hit
              ? metric + (g.bonus ? ' · +14' : ' · +10')
              : 'Miss · ' + Math.ceil(g.error - raceRadius) + ' m') +
            '</span><br>'
          )
        })
        .join('')
      const miss = s.splits.findIndex((g) => !g.hit)
      const first = s.splits[miss]
      const correction =
        first &&
        (Math.abs(first.dx) > Math.abs(first.dy)
          ? first.dx > 0
            ? 'bank left'
            : 'bank right'
          : first.dy > 0
            ? 'dive'
            : 'climb')
      const advice =
        s.finished === 'Terrain impact'
          ? 'Climb sooner and level the wings to clear the ridge.'
          : s.finished === 'Low energy'
            ? 'Keep airspeed above 113 kt. Use W and retract the speed brake.'
            : s.finished === 'Time expired'
              ? 'Finish inside 65 seconds. Add power after Saddle.'
              : !passed
                ? ridge[miss].name +
                  ' · ' +
                  correction +
                  ' earlier. Release arrows to level.'
                : s.splits[2].knots > 250
                  ? 'Ease to 25% before Saddle, then hold W.'
                  : 'Bank through the marked gates for +4. Finish in 38 s for full time points.'
      panel(
        'VALE T9 / ' + s.hits + ' OF 6  ·  ' + s.t.toFixed(2) + ' s',
        s.finished + (passed ? ' · ' + s.score + '/100' : ''),
        rows +
          '<b class="summary">' +
          (passed
            ? (s.score > previous ? 'New best' : 'Best ' + previous) +
              ' · Time +' +
              raceTimePoints(s.t)
            : 'No record · R to retry') +
          '</b><b class="advice">' +
          advice +
          '</b>',
      )
    } else if (s.finished === 'Bay cleared' || s.finished === 'Gate missed') {
      const pass = s.finished === 'Bay cleared'
      if (pass) best.set('2-4', Math.max(best.get('2-4') || 0, s.score))
      const error = Math.hypot(s.x, s.h - bay.altitude)
      panel(
        'TERN A5  /  GLASSWATER',
        pass ? 'Bay cleared · ' + s.score + ' / 100' : 'Gate missed',
        'Gate offset<span>' +
          measured(error, 1, 0, bay.radius) +
          ' m</span><br>Altitude<span>' +
          Math.round(s.h * 3.28084) +
          ' ft</span><br>Best<span>' +
          (best.get('2-4') ?? '—') +
          '</span><b class="advice">' +
          (pass
            ? 'Aim closer to the center for more points.'
            : Math.abs(s.x) > bay.radius
              ? 'Use A and D to line up with the ring.'
              : s.h > bay.altitude
                ? 'Release ↓ earlier after rotation.'
                : 'Hold ↓ from 51 kt until liftoff.') +
          '</b>R retries this launch.',
      )
    } else if (s.finished === 'Landed' && s.shuttle) {
      const bonus = comfort(s),
        total = s.score + bonus,
        previous = best.get('4-0') ?? 0,
        t = s.touch
      best.set('4-0', Math.max(previous, total))
      panel(
        'CAPE AURELIA → LUMA KEY',
        '3 passengers delivered',
        'Landing<span>' +
          s.score +
          ' / 100</span><br>Smooth ride<span>+' +
          bonus +
          ' / 20</span><br>Sink<span>' +
          measured(t.sink, 2, 0, 1.1) +
          ' m/s</span><br>Drift<span>' +
          measured(Math.abs(t.drift), 2, 0, 1) +
          ' m/s</span><br>Peak bank<span>' +
          measured((s.maxBank * 180) / Math.PI, 1, 0, 20) +
          '°</span><b class="summary">' +
          total +
          ' / 120 · ' +
          (total > previous ? 'New best' : 'Best ' + previous) +
          '</b><b class="advice">' +
          (bonus
            ? 'Smooth arrival · welcome to Luma Key'
            : 'For +20 keep sink ≤ 1.1 m/s, drift ≤ 1 m/s and bank ≤ 20°.') +
          '</b>',
      )
    } else if (s.finished === 'Landed') {
      const card = performanceCard(s),
        t = s.touch
      const key = recordKey(s)
      const previous = best.get(key)
      if (card.passed && (!previous || previous < card.score))
        best.set(key, card.score)
      const row = (label, value, metric) =>
        label +
        '<span class="' +
        (card.missed.includes(metric) ? 'miss' : 'good') +
        '">' +
        value +
        '</span><br>'
      // Do not round a near miss back onto a qualifying boundary.
      const metrics = [
        measured(t.sink, 2, 0, s.trial?.maxSink) + ' m/s',
        measured(t.offset, 1, 0, s.trial?.width) + ' m',
        measured(t.distance, 0, s.trial?.near, s.trial?.far) + ' m',
        Math.abs(t.drift).toFixed(1) + ' m/s',
      ]
      const rows = card.parts
        .map((p, i) =>
          row(
            p.label,
            metrics[i] + '  ·  ' + p.earned + '/' + p.points,
            p.label,
          ),
        )
        .join('')
      const verdict = card.passed
        ? card.medal +
          '  ·  ' +
          (previous === undefined
            ? 'First finish'
            : card.score > previous
              ? 'New best'
              : 'Best ' + previous)
        : 'Missed  ·  ' + card.missed.join(', ')
      panel(
        s.p.name +
          (s.manifest ? ' · ' + s.manifest.payload + ' t' : '') +
          '  /  ' +
          (s.trial?.name ?? (t.island ? 'LUMA KEY' : 'RUNWAY 36')),
        (s.trial?.cargo
          ? card.passed
            ? 'Cargo delivered'
            : 'Delivery missed'
          : card.passed
            ? 'Landed'
            : 'Trial missed') +
          ' · ' +
          card.score +
          ' / 100',
        (s.trial?.cargo
          ? row(
              'Manifest',
              t.sink > s.trial.maxSink
                ? 'Inspect 3 crates'
                : card.passed
                  ? '3 crates unloaded'
                  : '3 crates held',
              t.sink > s.trial.maxSink ? 'Softness' : card.missed[0],
            )
          : '') +
          rows +
          (s.trial?.maxKnots
            ? row(
                'Touch speed',
                measured(t.speed * 1.94384, 1, 0, s.trial.maxKnots) +
                  ' / ' +
                  s.trial.maxKnots +
                  ' kt',
                'Speed',
              )
            : '') +
          row(
            'Stopped at',
            measured(s.furthest, 0, 0, s.trial?.stop) + ' m',
            'Stopping distance',
          ) +
          '<b class="summary">' +
          verdict +
          (s.trial && card.passed
            ? '  ·  ' +
              fleet.filter((p) =>
                p.heavy
                  ? best.has('3-7-20') || best.has('3-7-100')
                  : best.has('3-' + p.id),
              ).length +
              '/' +
              fleet.length +
              ' trials'
            : '') +
          '</b><b class="advice">' +
          (canLaunch()
            ? 'L to launch from here · R to retry landing'
            : coach(s, card)) +
          '</b>',
      )
    } else {
      impactSound(true)
      setView(2, false)
      az = 0.96
      elev = 0.31
      panel(
        'FLIGHT ENDED',
        s.finished,
        'Airspeed ' +
          Math.round(s.v * 1.944) +
          ' kt  ·  Vertical speed ' +
          Math.round(s.v * Math.sin(s.gamma) * 197) +
          ' fpm<b class="summary">' +
          coach(s) +
          '</b>Press R to try again.',
      )
    }
  }
}
let previousView = -1,
  last = performance.now(),
  accum = 0,
  wasPaused = false
function frame(now) {
  if (!paused) {
    accum += Math.min(0.15, (now - last) / 1000)
    while (accum >= 1 / 120 && !paused) {
      update(1 / 120)
      accum -= 1 / 120
    }
  }
  if (needsDraw || !wasPaused || !paused || view !== previousView) {
    needsDraw = false
    draw()
    hud()
  }
  sound()
  previousView = view
  wasPaused = paused
  last = now
  requestAnimationFrame(frame)
}
reset(0, 0)
requestAnimationFrame(frame)
