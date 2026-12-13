const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn, step, fleet, pilotPitch } = require('./flight')
function fly(s, seconds, input) {
  for (let tick = 0; tick < seconds * 120 && !s.finished; tick++)
    step(s, input(s, tick), 1 / 120)
  return s
}
for (const p of fleet) {
  test(p.name + ' can land and stop from the opening approach', () => {
    const s = fly(spawn(p.id, 0), 65, (s, i) => ({
      yaw: i < [29, 20, 25, 22, 30, 25, 23, 20, 21][p.id] ? -1 : 0,
      pitch: s.h < 4 && s.h > 0 && s.gamma < -0.022 ? 0.16 : 0,
      brake: s.touch,
      power: s.touch ? -1 : 0,
    }))
    assert.equal(s.finished, 'Landed')
    assert.ok(s.score > 70 && s.touch.offset < 6 && s.v === 0)
  })
  if (!p.amphibian)
    test(p.name + ' can rotate before the runway ends', () => {
      const s = fly(spawn(p.id, 2), 55, (s) => ({
        power: 1,
        pitch: s.ground && s.v > 1.26 * p.vs ? 1 : 0,
      }))
      assert.equal(s.finished, '')
      assert.ok(s.h > 5)
    })
  test(p.name + ' loses lift when stalled and can recover', () => {
    const s = fly(spawn(p.id, 1), 1, () => ({ pitch: 1 }))
    assert.equal(s.stall, true)
    fly(s, 3, () => ({ pitch: 0 }))
    assert.equal(s.stall, false)
    assert.ok(s.h > 0)
  })
}
test('impact ends flight, freezes state and retry starts clean', () => {
  const s = fly(spawn(0, 0), 8, () => ({ roll: 1 }))
  assert.ok(s.finished && s.finished !== 'Landed')
  const copy = structuredClone(s)
  step(s, { power: 1 }, 1 / 120)
  assert.deepEqual(s, copy)
  assert.equal(spawn(0, 0).finished, '')
})
test('gear-up touchdown and wing strikes fail', () => {
  for (const [field, value, reason] of [
    ['gear', false, 'Gear up impact'],
    ['bank', 0.4, 'Wing strike'],
  ]) {
    const s = spawn(1, 0)
    Object.assign(s, { z: -60, h: 0.001, [field]: value })
    step(s, {}, 1 / 120)
    assert.equal(s.finished, reason)
  }
})
test('low speed steering is not a touchdown side load', () => {
  const s = spawn(0, 2)
  s.v = 4
  fly(s, 4, () => ({ yaw: 1 }))
  assert.ok(s.heading > 0.25)
  assert.equal(s.finished, '')
})
test('a short hop cannot score as a landing', () => {
  const s = spawn(0, 2)
  Object.assign(s, {
    ground: false,
    h: 0.001,
    v: 28,
    gamma: -0.025,
    alpha: 0.08,
  })
  step(s, {}, 1 / 120)
  assert.equal(s.touch, null)
  assert.equal(s.score, 0)
})
test('water impact differs from leaving the paved strip', () => {
  const s = spawn(0, 1)
  Object.assign(s, { x: -1500, h: 0.001, gamma: -0.025 })
  step(s, {}, 1 / 120, () => -4)
  assert.equal(s.finished, 'Water impact')
})
test('wheel brakes hold during runway run-up', () => {
  for (const p of fleet.filter((p) => !p.amphibian)) {
    const s = fly(spawn(p.id, 2), 8, () => ({ power: 1, brake: true }))
    assert.equal(s.v, 0, p.name)
    assert.equal(s.z, -70, p.name)
  }
})
test('a jumbo cannot accept the same touchdown drift as a trainer', () => {
  const s = spawn(1, 0)
  Object.assign(s, { h: 0.001, z: -200, heading: 0.12, gamma: -0.018 })
  step(s, {}, 1 / 120)
  assert.equal(s.finished, 'Side load')
})
test('hard braking at high speed does not allow an instantaneous taxi turn', () => {
  const s = spawn(1, 2)
  s.v = 80
  fly(s, 0.5, () => ({ brake: true, yaw: 1 }))
  assert.ok(s.heading < 0.06)
})

const { performanceCard, crosswind, track } = require('./flight')
function swiftBrakes(s, i) {
  if (s.p.id === 3 && (i === 720 || i === 1752)) operate(s, 'special')
}
function trialRun(id, delay = 0, useSpeedBrake = true) {
  const s = spawn(id, 3)
  const yawTicks = [-110, -19, 49, -22, -30, -25, -23, -20, -21][id]
  let afterTouch = 0,
    flareTicks = 0
  return fly(s, 75, (s, i) => {
    if (s.p.twin && useSpeedBrake && !i) operate(s, 'special')
    if (useSpeedBrake) swiftBrakes(s, i)
    if (s.touch) afterTouch++
    return {
      yaw:
        i < Math.abs(yawTicks)
          ? Math.sign(yawTicks)
          : s.ground && Math.abs(s.heading) > 0.003
            ? -Math.sign(s.heading)
            : 0,
      pitch:
        id === 5
          ? s.h < 2.3 && flareTicks++ < 26
            ? 0.16
            : 0
          : id === 6 || id === 8
            ? s.h < 3.2 && flareTicks++ < 30
              ? 0.16
              : 0
            : id === 3
              ? s.h > 0 && s.h < 3 && s.gamma < -0.038
                ? 0.16
                : 0
              : (id === 1 || id === 7) && s.h > 0 && s.h < 4 && s.gamma < -0.022
                ? 0.16
                : 0,
      brake: afterTouch > delay,
      power: s.touch ? -1 : 0,
    }
  })
}
for (const p of fleet) {
  test(p.name + ' trial is achievable from spawn with player controls', () => {
    const s = trialRun(p.id)
    const result = performanceCard(s)
    assert.equal(s.finished, 'Landed')
    assert.equal(result.passed, true)
    assert.ok(result.score >= 78)
    assert.equal(
      result.score,
      result.parts.reduce((sum, row) => sum + row.earned, 0),
    )
    assert.deepEqual(spawn(p.id, 3).trial, s.trial)
  })
}
test('delaying brakes on the jumbo misses the stop line without crashing', () => {
  const s = trialRun(1, 600)
  assert.equal(s.finished, 'Landed')
  assert.deepEqual(performanceCard(s).missed, ['Stopping distance'])
  assert.equal(performanceCard(s).medal, '')
})
test('crosswind changes ground track but not indicated airspeed', () => {
  const windy = spawn(0, 3),
    calm = spawn(0, 0)
  fly(windy, 10, () => ({}))
  fly(calm, 10, () => ({}))
  assert.equal(windy.v, calm.v)
  assert.ok(windy.x > calm.x + 18)
  assert.equal(crosswind(calm), 0)
  assert.ok(track(windy).right > track(calm).right)
  assert.deepEqual(
    fly(spawn(0, 3), 10, () => ({})),
    windy,
  )
})
test('engine response is slower in the jumbo, with no instant jump in thrust', () => {
  const states = fleet.map((p) => fly(spawn(p.id, 2), 2, () => ({ power: 1 })))
  const [trainer, jumbo, extra] = states
  assert.ok(jumbo.engine < trainer.engine && trainer.engine < extra.engine)
  assert.ok(states.every((s) => s.engine < s.throttle && s.engine > 0))
})
test('missing trial criteria never earns a medal, even with a high score', () => {
  const s = trialRun(2)
  for (const [key, bad] of [
    ['offset', 4.01],
    ['distance', 235.01],
    ['distance', 134.99],
    ['sink', 2.11],
  ]) {
    const copy = structuredClone(s)
    copy.touch[key] = bad
    const card = performanceCard(copy)
    assert.equal(card.passed, false)
    assert.equal(card.medal, '')
  }
})

const { guidance, coach } = require('./flight')
test('lateral guidance anticipates where the aircraft is going', () => {
  const s = spawn(0, 0)
  assert.match(guidance(s).cue, /left/)
  s.heading = -0.014
  assert.match(guidance(s).cue, /hold steady/)
  s.heading = -0.05
  assert.match(guidance(s).cue, /right/)
})
test('a late jumbo gets flare guidance, then braking and stop feedback', () => {
  const s = spawn(1, 3)
  s.h = 6
  assert.match(guidance(s).cue, /Flare/)
  const late = trialRun(1, 600)
  assert.match(guidance(late).distance, /0 m to line/)
  assert.match(coach(late, performanceCard(late)), /brake/)
})
test('crosswind guidance does not chase each gust when aimed at the zone', () => {
  const s = spawn(0, 3)
  const cues = new Set()
  fly(s, 12, (s, i) => {
    if (i > 135) cues.add(guidance(s).cue)
    return { yaw: i < 110 ? -1 : 0 }
  })
  assert.deepEqual([...cues], ['On track · hold steady'])
})

for (const p of fleet) {
  test(p.name + ' can earn Gold using directional keys and brakes', () => {
    // Verify both default precision steering and full rudder with Shift.
    for (const assisted of [true, false]) {
      const taps = assisted
        ? [
            [-208, -0.033, 1.5, 40],
            [-84, 0, 5, 105],
            [171, 0, 1, 40],
            [-110, 0, 2.5, 80],
            [-67, 0, 1.5, 40],
            [-95, 0, 2.3, 30],
            [-100, 0, 3.2, 45],
            [-84, 0, 5, 120],
            [-90, 0, 3.7, 60],
          ]
        : [
            [-115, -0.033, 1.4, 40],
            [-19, 0, 4, 120],
            [55, 0, 1, 40],
            [-23, 0, 2.5, 80],
            [-28, 0, 1.5, 40],
            [-25, 0, 2.3, 30],
            [-21, 0, 3.2, 45],
            [-20, 0, 5, 120],
            [-21, 0, 3.7, 60],
          ]
      const [yaw, straight, flareHeight, pullTicks] = taps[p.id]
      let pull = 0
      const s = fly(spawn(p.id, 3), 65, (s, i) => {
        if (s.p.twin && !i) operate(s, 'special')
        swiftBrakes(s, i)
        return {
          assisted,
          yaw:
            i < Math.abs(yaw)
              ? Math.sign(yaw)
              : s.h < 4 && Math.abs(s.heading - straight) > 0.003
                ? Math.sign(straight - s.heading)
                : 0,
          pitch: s.h > 0 && s.h < flareHeight && pull++ < pullTicks ? 0.16 : 0,
          brake: s.touch,
          power: s.touch ? -1 : 0,
        }
      })
      assert.equal(performanceCard(s)?.medal, 'Gold')
    }
  })
}

for (const p of fleet) {
  test(
    p.name +
      ' holding a flare briefly after touchdown does not command a takeoff',
    () => {
      let contact
      const s = fly(spawn(p.id, 0), 65, (s, i) => {
        if (s.touch && contact === undefined) contact = i
        const pull =
          s.h < (p.id === 1 || p.heavy ? 4 : p.delta ? 2 : 0.35) &&
          (contact === undefined || i - contact < 38)
        return {
          yaw: i < [29, 19, 25, 22, 30, 25, 23, 20, 21][p.id] ? -1 : 0,
          pitch: pull ? (s.ground ? 1 : 0.16) : 0,
          brake: contact !== undefined,
          power: contact !== undefined ? -1 : 0,
        }
      })
      assert.equal(s.finished, 'Landed')
    },
  )
}
test('an intentional touch and go clears the previous landing', () => {
  const s = spawn(0, 0)
  fly(s, 26, (s, i) => ({
    yaw: i < 29 ? -1 : 0,
    power: s.touch ? 1 : 0,
    pitch: s.touch ? 1 : 0,
  }))
  assert.equal(s.finished, '')
  assert.equal(s.ground, false)
  assert.ok(s.h > 0)
  assert.equal(s.touch, null)
  assert.equal(s.score, 0)
})
function guidedTrial(id, mode, interval, start) {
  const s = spawn(id, mode)
  let turns = 0,
    last = 0,
    pull = 0,
    k = {}
  fly(s, 75, (s, i) => {
    if (i >= start && (i - start) % interval === 0) {
      const { cue, speedCue } = guidance(s)
      if (speedCue.startsWith('B ·')) operate(s, 'special')
      const yaw = cue.startsWith('A  ') ? -1 : cue.startsWith('D  ') ? 1 : 0
      if (yaw && last && last !== yaw) turns++
      last = yaw
      if (!pull && cue.startsWith('↓')) pull = i
      k = { yaw, assisted: true, power: s.touch ? -1 : 0, brake: !!s.touch }
    }
    k.pitch = pilotPitch(
      s,
      pull && i - pull < (id === 1 || id === 7 ? 65 : 20) ? 1 : 0,
      false,
    )
    return k
  })
  return { turns, passed: performanceCard(s)?.passed }
}
for (const p of fleet) {
  test(
    p.name + ' steering cues work with delayed starts and 100–400 ms reactions',
    () => {
      for (const mode of [0, 3])
        for (const start of [0, 60, 120, 240])
          for (let delay = 12; delay <= 48; delay += 3) {
            assert.deepEqual(
              guidedTrial(p.id, mode, delay, start),
              { turns: 0, passed: true },
              'mode ' +
                mode +
                ' first input ' +
                start +
                ' ticks per input ' +
                delay,
            )
          }
    },
  )
}
test('trim alone cannot initiate rotation', () => {
  const s = spawn(0, 2)
  s.trim = 0.2
  s.v = 70
  fly(s, 1, () => ({ power: 1 }))
  assert.equal(s.ground, true)
})
test('keyboard and mouse share flare limits and allow a powered departure', () => {
  const s = spawn(0, 0)
  assert.equal(pilotPitch(s, 1, true), 1)
  s.h = 3
  assert.equal(pilotPitch(s, 1, true), 0.16)
  assert.equal(pilotPitch(s, 0.5, false), 0.08)
  Object.assign(s, { ground: true, h: 0, touch: {} })
  assert.equal(pilotPitch(s, 1, false), 0.16)
  s.throttle = 1
  assert.equal(pilotPitch(s, 1, false), 1)
})
test('displayed trial measurements do not conceal misses by rounding', () => {
  const { measured } = require('./flight')
  assert.equal(measured(4.01, 1, 0, 4), '>4')
  assert.equal(measured(134.99, 0, 135, 235), '<135')
  assert.equal(measured(1450.05, 0, 0, 1450), '>1450')
  assert.equal(measured(2.9, 2, 0, 2.9), '2.90')
})
test('a successful touchdown inside the box gets precision coaching', () => {
  const s = trialRun(0)
  Object.assign(s.touch, { sink: 0.1, drift: 0, offset: 0, distance: 80 })
  const card = performanceCard(s)
  assert.equal(card.passed, true)
  assert.match(coach(s, card), /200 m/)
})

test('747 speed brake slows the aircraft and stows at takeoff power', () => {
  const base = spawn(1, 1)
  const slow = { ...base, speedBrake: true }
  for (const plane of [slow, base]) fly(plane, 4, () => ({}))
  assert.ok(slow.v < base.v - 1)
  fly(slow, 2, () => ({ power: 1 }))
  assert.equal(slow.speedBrake, false)
})
test('a brake held in cockpit does not deploy in flight', () => {
  const a = spawn(0, 1),
    b = spawn(0, 1)
  fly(a, 2, () => ({ brake: true }))
  fly(b, 2, () => ({}))
  assert.equal(a.v, b.v)
  assert.equal(a.brake, false)
})
const { readPanel, operate } = require('./cockpit')
test('panel conversions, heading wrap, rate signs and needle source', () => {
  const s = spawn(0, 1)
  Object.assign(s, {
    heading: -Math.PI / 2,
    v: 50,
    gamma: -0.1,
    h: 304.8,
    rate: Math.PI / 2,
  })
  const d = readPanel(s)
  assert.deepEqual(
    [d.airspeed, d.altitude, d.heading, d.vsi, d.turn],
    [97, 1000, '270', -980, 90],
  )
  s.heading = Math.PI * 4
  assert.equal(readPanel(s).heading, '000')
  operate(s, 'throttle', 1)
  assert.equal(readPanel(s).throttle, 100)
  assert.equal(readPanel(s).output, 66)
})
test('Skyhawk stopwatch uses simulation time, freezes, clears and resets', () => {
  const s = spawn(0, 1)
  operate(s, 'special')
  fly(s, 2.5, () => ({}))
  assert.equal(readPanel(s).clock, '00:02')
  operate(s, 'special')
  fly(s, 2, () => ({}))
  assert.equal(readPanel(s).clock, '00:02')
  operate(s, 'special')
  assert.equal(s.timer, 0)
  assert.equal(spawn(0, 0).timerRunning, false)
})
test('the jumbo rejects gear retraction on the ground and speed brakes at high power', () => {
  const s = spawn(1, 2)
  operate(s, 'gear')
  assert.equal(s.gear, true)
  operate(s, 'special')
  assert.equal(s.speedBrake, true)
  operate(s, 'throttle', 0.9)
  assert.equal(s.speedBrake, false)
  operate(s, 'special')
  assert.equal(s.speedBrake, false)
})
test('Extra records positive and negative load, with independent peak reset', () => {
  const s = spawn(2, 1)
  fly(s, 0.3, () => ({ pitch: 0.4 }))
  fly(s, 0.4, () => ({ pitch: -0.5 }))
  assert.ok(s.peakPositive > 1 && s.peakNegative < 0)
  operate(s, 'special')
  assert.equal(s.peakNegative, s.load)
  assert.equal(s.peakPositive, s.load)
  operate(s, 'flap')
  operate(s, 'gear')
  assert.ok(!s.flaps && s.gear)
})
test('opposite stick still has authority against full trim in the flare', () => {
  for (const sign of [-1, 1]) {
    const s = spawn(0, 0)
    s.h = 6
    s.trim = sign * 0.2
    const neutral = { ...s, trim: 0 }
    step(neutral, {}, 1 / 120)
    step(s, { pitch: pilotPitch(s, -sign, false) }, 1 / 120)
    assert.ok((neutral.alpha - s.alpha) * sign > 0)
  }
})
test('ten power steps reach both end stops exactly', () => {
  const s = spawn(1, 2)
  for (let i = 0; i < 10; i++) operate(s, 'throttle', s.throttle + 0.1)
  assert.equal(s.throttle, 1)
  for (let i = 0; i < 10; i++) operate(s, 'throttle', s.throttle - 0.1)
  assert.equal(s.throttle, 0)
})
test('jumbo reports a gear-up impact and zero vertical speed on a normal rollout', () => {
  for (const gear of [true, false]) {
    const s = spawn(1, 0)
    Object.assign(s, { x: 0, z: -300, h: 0.001, gamma: -0.02, gear })
    step(s, {}, 1 / 120)
    if (gear) {
      assert.ok(s.ground && s.v > 0)
      assert.equal(readPanel(s).vsi, 0)
    } else assert.equal(s.finished, 'Gear up impact')
  }
})
test('Speed trap withholds the medal for a fast but otherwise safe touchdown', () => {
  const hot = trialRun(3, 0, false)
  assert.equal(hot.finished, 'Landed')
  assert.deepEqual(performanceCard(hot).missed, ['Speed'])
  assert.equal(performanceCard(hot).medal, '')
  assert.ok(hot.touch.speed * 1.94384 > 100)
  assert.equal(hot.v, 0)
  const pass = trialRun(3)
  assert.ok(pass.touch.speed < hot.touch.speed)
  assert.ok(performanceCard(pass).passed)
  pass.touch.speed = 100 / 1.94384
  assert.ok(performanceCard(pass).passed)
  pass.touch.speed += 0.001
  assert.deepEqual(performanceCard(pass).missed, ['Speed'])
})
test('Swift free flight starts clean and its speed brake stows under power', () => {
  const s = spawn(3, 1)
  assert.ok(!s.gear && !s.flaps && !s.speedBrake)
  operate(s, 'gear')
  operate(s, 'flap')
  operate(s, 'special')
  assert.ok(s.gear && s.flaps && s.speedBrake)
  fly(s, 0.6, () => ({ power: 1 }))
  assert.ok(!s.speedBrake)
})
test('Swift airspeed display warns about a fractional speed miss', () => {
  const s = spawn(3, 3)
  s.v = 100.12 / 1.94384
  assert.ok(readPanel(s).airspeed > 100)
  s.v = 100 / 1.94384
  assert.equal(readPanel(s).airspeed, 100)
})
test('Swift guidance does not give a speed all-clear during a stall', () => {
  const s = spawn(3, 3)
  s.v = 32
  s.stall = true
  assert.doesNotMatch(guidance(s).speedCue, /in range/)
})
test('retracted gear warns on low descent and clears on climb-out', () => {
  for (const id of [1, 3]) {
    const s = spawn(id, 0)
    Object.assign(s, { h: 20, gear: false, gamma: 0.06 })
    assert.doesNotMatch(guidance(s).cue, /lower the gear/)
    s.gamma = -0.04
    assert.match(guidance(s).cue, /lower the gear/)
  }
})
test('Speed trap uses stable decimals and a clear scorecard at the limit', () => {
  const s = spawn(3, 3)
  for (const kt of [105, 104.6, 100, 98.1]) {
    s.v = kt / 1.94384
    assert.equal(readPanel(s).airspeedText, kt.toFixed(1))
  }
  const { measured } = require('./flight')
  assert.equal(measured((100 / 1.94384 + 0.001) * 1.94384, 1, 0, 100), '>100')
})
function depart(launch = null, delay = 20, rotate = true) {
  let ticks = 0
  return fly(spawn(4, 2, launch), 45, (s) => ({
    power: 1,
    pitch: pilotPitch(
      s,
      rotate && (s.ground ? s.v >= 26.5 : ticks++ < delay) ? 1 : 0,
      false,
    ),
  }))
}
test('Tern can fly through the bay gate from rest or its actual splashdown stop', () => {
  const stop = trialRun(4)
  assert.equal(stop.finished, 'Landed')
  for (const launch of [null, { x: stop.x, z: stop.z }]) {
    for (const delay of [0, 12, 24, 36, 48]) {
      const s = depart(launch, delay)
      assert.equal(s.finished, 'Bay cleared')
      assert.ok(s.score > 50 && s.score <= 100 && !s.ground)
      assert.equal(s.exitZ, (launch?.z ?? -70) - 540)
      assert.equal(s.touch, null)
    }
  }
})
test('running below the bay gate is a miss and does not award points', () => {
  const s = depart(null, 0, false)
  assert.equal(s.finished, 'Gate missed')
  assert.equal(s.score, 0)
})
test('Tern needs wheels down for runway, up for water', () => {
  for (const mode of [0, 3]) {
    const s = spawn(4, mode)
    assert.equal(s.gear, mode === 0)
    operate(s, 'gear')
    assert.match(guidance(s).cue, mode === 0 ? /lower/ : /raise/)
    Object.assign(s, { h: 0.001, x: 0, z: -150, gamma: -0.03 })
    step(s, {}, 1 / 120)
    assert.equal(s.finished, mode === 0 ? 'Gear up impact' : 'Wheels in water')
  }
})
test('water rudder helps at taxi speed then retracts, wheel brakes do not stop the hull', () => {
  const a = spawn(4, 2),
    b = spawn(4, 2)
  operate(a, 'gear')
  assert.equal(a.gear, false)
  operate(a, 'special')
  assert.ok(a.waterRudder)
  a.v = b.v = 7
  for (const s of [a, b]) fly(s, 1, () => ({ power: 1, yaw: 1, brake: true }))
  assert.ok(a.heading > b.heading && !a.brake)
  fly(a, 6, () => ({ power: 1 }))
  assert.ok(!a.waterRudder && a.v > 12)
})
test('water course rejects banked, hard, short and off-channel landings', () => {
  for (const [patch, outcome] of [
    [{ bank: 0.2 }, 'Wing strike'],
    [{ gamma: -0.1 }, 'Hard impact'],
    [{ z: 5 }, 'Outside channel'],
    [{ x: 36 }, 'Outside channel'],
  ]) {
    const s = spawn(4, 3)
    Object.assign(s, { x: 0, h: 0.001, z: -120, gamma: -0.03 }, patch)
    step(s, {}, 1 / 120)
    assert.equal(s.finished, outcome)
  }
})
test('bay gate judges the crossing plane, not the end of the physics tick', () => {
  const { bay } = require('./flight')
  const s = spawn(4, 2)
  Object.assign(s, {
    ground: false,
    z: s.exitZ + 0.01,
    h: bay.altitude + bay.radius - 0.01,
    v: 45,
    gamma: 0.18,
    alpha: 0.035,
  })
  step(s, {}, 1 / 120)
  assert.equal(s.finished, 'Bay cleared')
  assert.equal(s.z, s.exitZ)
})
test('a late splashdown can miss the yellow buoys even after meeting the touchdown limits', () => {
  const s = spawn(4, 3)
  Object.assign(s, {
    h: 0.001,
    z: -288,
    x: 0,
    heading: 0,
    v: 29,
    gamma: -0.032,
  })
  fly(s, 40, (s) => ({ power: s.touch && s.v < 5 ? -1 : 0 }))
  assert.equal(s.finished, 'Landed')
  assert.deepEqual(performanceCard(s).missed, ['Stopping distance'])
  assert.match(coach(s, performanceCard(s)), /idle|Hold S/)
})

const { island, routeGuide, selectDescent, comfort } = require('./flight')
function commute({
  interval = 24,
  steer = true,
  descend = 580,
  pull = 26,
} = {}) {
  let k = {},
    flare = null
  return fly(spawn(0, 4), 80, (s, i) => {
    if (i % interval === 0) {
      const { track, action } = routeGuide(s)
      if (descend !== null && s.z <= descend) selectDescent(s)
      if (action === 'Tap ↓ briefly' && flare === null) flare = i
      k = {
        assisted: true,
        yaw: !steer
          ? 0
          : track.startsWith('A')
            ? -1
            : track.startsWith('D')
              ? 1
              : 0,
        brake: !!s.touch,
        power: s.touch ? -1 : 0,
        rotate: action === 'Hold ↓ now',
      }
    }
    return {
      ...k,
      pitch: pilotPitch(
        s,
        k.rotate || (flare !== null && i - flare < pull) ? 1 : 0,
        false,
      ),
    }
  })
}
test('Shuttle selects the Skyhawk and ignores descent on the takeoff roll', () => {
  const s = spawn(4, 4)
  selectDescent(s)
  assert.equal(s.p.id, 0)
  assert.equal(s.descent, false)
  assert.equal(s.throttle, 1)
  assert.equal(routeGuide(s).phase, 'Departure')
  assert.equal(s.trial, null)
})
for (const interval of [12, 24, 48, 72])
  test(
    'Shuttle cues deliver passengers at ' + interval / 120 + ' second inputs',
    () => {
      const s = commute({ interval })
      assert.equal(s.finished, 'Landed')
      assert.equal(s.touch.island, true)
      assert.ok(s.furthest < island.length && s.score > 75)
      assert.equal(comfort(s), 20)
      assert.equal(s.v, 0)
    },
  )
test('Safe but firm shuttle arrival earns only base points', () => {
  const s = commute({ pull: 0 })
  assert.equal(s.finished, 'Landed')
  assert.ok(s.touch.sink > 1.1)
  assert.equal(comfort(s), 0)
})
test('Shuttle requires rotation, alignment and a timely descent', () => {
  assert.equal(fly(spawn(0, 4), 20, () => ({})).finished, 'Aborted departure')
  assert.equal(commute({ steer: false }).finished, 'Off runway')
  assert.equal(commute({ descend: 760 }).finished, 'Short of island')
  assert.equal(commute({ descend: null }).finished, 'Missed island')
})
test('Free flight scores a landing relative to the island runway', () => {
  const s = spawn(0, 1)
  Object.assign(s, {
    x: island.x,
    z: island.z - 140,
    h: 0.001,
    gamma: -0.025,
    v: 31,
    eligible: true,
  })
  fly(s, 25, () => ({ brake: true, power: -1 }))
  assert.equal(s.finished, 'Landed')
  assert.equal(s.touch.offset, 0)
  assert.ok(s.touch.distance < 141 && s.furthest < island.length)
  assert.ok(
    guidance(s).distance.startsWith(
      Math.round(island.length - s.furthest) + ' m',
    ),
  )
})
test('Free flight switches navigation after the cape and restores it on return', () => {
  const s = spawn(1, 1)
  s.z = -3500
  s.x = island.x
  step(s, {}, 1 / 120)
  assert.equal(s.destination, island)
  assert.equal(readPanel(s).dx, 0)
  assert.equal(readPanel(s).range, s.z - island.z)
  s.z = -3000
  step(s, {}, 1 / 120)
  assert.equal(s.destination, null)
  assert.equal(readPanel(s).range, Math.hypot(s.x, s.z))
})
test('Skyhawk reaches Luma from the unmodified free flight spawn with digital inputs', () => {
  const s = spawn(0, 1)
  // Sample at 10 Hz. Follow a line to the island, slowing on approach.
  let k = {},
    flare = 0
  for (let i = 0; i < 24000 && !s.finished; i++) {
    if (i % 12 === 0) {
      const dx = island.x - s.x,
        dist = Math.max(60, s.z - island.z + 120)
      const err = dx / dist - s.heading,
        slope = -s.h / dist - s.gamma
      const target = s.flaps ? 33 : 42
      k = {
        yaw: Math.abs(err) > 0.006 ? Math.sign(err) : 0,
        power: s.touch
          ? -1
          : s.v > target + 0.3
            ? -1
            : s.v < target - 0.3
              ? 1
              : 0,
        brake: !!s.touch,
        up: Math.abs(slope) > 0.012 ? Math.sign(slope) : 0,
      }
      if (s.h < 2 && !flare) flare = i
      if (s.z < -2750 && !s.flaps) operate(s, 'flap')
    }
    k.pitch = pilotPitch(s, flare ? Number(i - flare < 24) : k.up, false)
    step(s, k, 1 / 120)
  }
  assert.equal(s.finished, 'Landed')
  assert.equal(s.touch.island, true)
  assert.ok(s.furthest < island.length && s.score > 80)
})
test('Missing Luma sideways in free flight gives lateral advice, not a runway overrun', () => {
  const s = spawn(0, 1)
  Object.assign(s, {
    x: island.x + 26,
    z: island.z - 80,
    h: 0.001,
    gamma: -0.025,
    v: 31,
  })
  step(s, {}, 1 / 120)
  assert.equal(s.finished, 'Off runway')
  assert.match(coach(s), /center/)
})
test('Comfort is lost for excessive drift or banking even after a soft landing', () => {
  const s = commute()
  assert.equal(comfort(s), 20)
  s.maxBank = Math.PI / 9 + 0.001
  assert.equal(comfort(s), 0)
  s.maxBank = Math.PI / 9
  s.touch.drift = -1
  assert.equal(comfort(s), 20)
  s.touch.drift = -1.001
  assert.equal(comfort(s), 0)
})
test('Shuttle flags a missed descent and waits for flare height before calling the flare', () => {
  const s = spawn(0, 4)
  Object.assign(s, { ground: false, h: 34, z: 50 })
  assert.match(routeGuide(s).action, /retry/i)
  Object.assign(s, { descent: true, h: 2.5, z: -60, gamma: -0.05, v: 34 })
  assert.equal(routeGuide(s).phase, 'Final')
  s.h = 1.6
  assert.equal(routeGuide(s).phase, 'Flare')
})
test('An island overrun cannot deliver passengers or earn a comfort bonus', () => {
  for (const mode of [1, 4]) {
    const s = spawn(0, mode)
    Object.assign(s, {
      ground: false,
      departed: true,
      eligible: true,
      h: 0.001,
      v: 33,
      gamma: -0.02,
      x: s.shuttle ? 0 : island.x,
      z: (s.shuttle ? 0 : island.z) - island.length + 4,
    })
    fly(s, 1, () => ({ brake: true, power: -1 }))
    assert.equal(s.finished, 'Overrun')
    assert.equal(comfort(s), 0)
  }
})

test('Kestrel freight uses reverse on the ground to make the unloading line', () => {
  const success = trialRun(5),
    long = trialRun(5, 0, false)
  assert.ok(success.touch.island && success.localIsland)
  assert.equal(performanceCard(success).passed, true)
  assert.equal(long.finished, 'Landed')
  assert.deepEqual(performanceCard(long).missed, ['Stopping distance'])
  assert.ok(success.furthest + 70 < long.furthest)
  assert.equal(success.reverse, 0)
  assert.equal(success.reverseArmed, false)
  assert.equal(spawn(5, 0).localIsland, false)
})
test('Kestrel linked turbine spools and reverse interlocks', () => {
  const s = spawn(5, 3)
  operate(s, 'special')
  assert.equal(s.reverseArmed, true)
  fly(s, 0.5, () => ({ power: -1 }))
  assert.ok(s.leftPower < s.rightPower && s.leftPower > 0)
  assert.equal(s.reverse, 0)
  fly(s, 2, () => ({ power: 1 }))
  assert.equal(s.reverseArmed, false)
  assert.match(operate(s, 'special'), /65%/)
  assert.match(operate(spawn(5, 2), 'special'), /landing/)
  assert.equal(spawn(5, 3).reverseArmed, false)
})
test('Cargo retry after a low hop cannot stop without a result', () => {
  const s = spawn(5, 3)
  Object.assign(s, { h: 0.001, z: -120, x: 0, eligible: false, gamma: -0.025 })
  fly(s, 25, () => ({ power: -1, brake: true }))
  assert.equal(s.finished, 'Delivery aborted')
  assert.equal(s.touch, null)
})
test('Kestrel power lever disarms reverse immediately and cannot re-arm on return to idle', () => {
  const s = spawn(5, 3)
  operate(s, 'special')
  operate(s, 'throttle', 0.65)
  operate(s, 'throttle', 0)
  assert.equal(s.reverseArmed, false)
})
test('Cargo warnings distinguish crossing the line by a fraction from stopping short', () => {
  const s = spawn(5, 3)
  s.z = -s.trial.stop - 0.1
  assert.ok(readPanel(s).toLine < 0)
})
test('Reverse load cannot feed forward thrust on loss of ground contact', () => {
  const s = spawn(5, 3)
  Object.assign(s, {
    ground: true,
    h: 0,
    z: -145,
    x: 0,
    v: 39,
    throttle: 0,
    reverseArmed: true,
    touch: { island: true },
    gamma: 0,
  })
  fly(s, 1.2, () => ({}))
  assert.ok(s.reverse > 0.9 && readPanel(s).left > 30)
  const baseline = {
    ...s,
    ground: false,
    h: 2,
    gamma: 0,
    engine: 0,
    leftPower: 0,
    rightPower: 0,
  }
  Object.assign(s, { ground: false, h: 2, gamma: 0 })
  step(baseline, {}, 1 / 120)
  step(s, {}, 1 / 120)
  assert.equal(s.reverse, 0)
  assert.ok(s.v - baseline.v < 0.002)
  assert.ok(readPanel(s).left < 8)
})
for (const mode of [0, 1])
  test('Kestrel can cancel reverse and go around in mode ' + mode, () => {
    const s = spawn(5, mode)
    Object.assign(s, {
      h: 0.001,
      x: 0,
      z: -148,
      v: 45,
      heading: 0,
      gamma: -0.02,
      flaps: true,
      throttle: 0,
    })
    operate(s, 'special')
    fly(s, 0.6, () => ({}))
    assert.ok(s.reverse > 0)
    operate(s, 'throttle', 1)
    fly(s, 2, () => ({ pitch: s.ground ? 1 : 0 }))
    assert.equal(s.reverseArmed, false)
    assert.equal(s.ground, false)
    assert.equal(s.touch, null)
  })
test('Kestrel island misses use Luma limits and cargo instructions', () => {
  const short = spawn(5, 3)
  Object.assign(short, { z: 5, h: 0.001, x: 0 })
  step(short, {}, 1 / 120)
  assert.equal(short.finished, 'Short of island')
  assert.match(coach(short), /approach power/)
  const long = spawn(5, 3)
  Object.assign(long, { z: 1 - island.length, h: 0.001, x: 0 })
  fly(long, 1, () => ({ power: -1, brake: true }))
  assert.equal(long.finished, 'Overrun')
  assert.equal(performanceCard(long).passed, false)
  assert.match(coach(long), /B on approach/)
})

const { ridge, raceGuide, crossRidge, raceRadius } = require('./flight')
function flyRidge(interval = 24, powerMode = 'pace') {
  const s = spawn(0, 5)
  let k = {}
  return fly(s, 70, (s, i) => {
    if (i % interval === 0) {
      const g = raceGuide(s)
      const power =
        powerMode === 'fast'
          ? 1
          : powerMode === 'idle'
            ? -1
            : powerMode === 'fixed'
              ? 0
              : g.power.startsWith('W')
                ? 1
                : g.power.startsWith('S')
                  ? -1
                  : 0
      k = { roll: g.roll, pitch: pilotPitch(s, g.pitch, false), power }
    }
    return k
  })
}
test('Ridge starts the Vale clean at speed and a retry clears splits', () => {
  const s = spawn(5, 5)
  assert.equal(s.p.name, 'Vale T9')
  assert.ok(!s.gear && !s.flaps && !s.trial && s.v > 110)
  fly(s, 7, () => ({}))
  assert.equal(s.hits, 1)
  const retry = spawn(s.p.id, s.mode)
  assert.deepEqual(retry.splits, [])
  assert.equal(retry.gate, 0)
  assert.equal(retry.score, 0)
})
test('Ridge cues work from 100 to 400 ms with digital inputs', () => {
  for (let interval = 12; interval <= 48; interval += 3) {
    const s = flyRidge(interval)
    assert.equal(s.finished, 'Ridge cleared', String(interval))
    assert.equal(s.hits, ridge.length)
    assert.ok(s.score >= 84 && s.score <= 100)
    assert.ok(s.splits.every((g, i) => g.time > (s.splits[i - 1]?.time ?? 0)))
  }
})
test('Saddle and Summit reward different power decisions', () => {
  const fast = flyRidge(24, 'fast'),
    pace = flyRidge(),
    slow = flyRidge(24, 'idle')
  assert.ok(fast.t < pace.t && pace.t < slow.t)
  assert.ok(!fast.splits[2].bonus && pace.splits[2].bonus)
  assert.ok(pace.splits[5].bonus && !slow.splits[5].bonus)
  assert.ok(pace.score > fast.score && pace.score > slow.score)
})
test('Unattended race misses gates and cannot win a record', () => {
  const s = fly(spawn(6, 5), 65, () => ({}))
  assert.equal(s.finished, 'Course missed')
  assert.ok(s.hits < ridge.length)
})
test('Gate tests interpolate at the ring plane and include the exact edge', () => {
  for (const offset of [raceRadius, raceRadius + 0.001]) {
    const s = spawn(6, 5),
      g = ridge[0]
    Object.assign(s, { x: g.x + offset + 1, z: g.z - 1, h: g.h, t: 1 })
    crossRidge(s, { ...s, z: g.z + 1, x: g.x + offset - 1, t: 0.98 })
    assert.equal(s.hits, Number(offset === raceRadius))
    assert.equal(s.splits[0].time, 0.99)
  }
})
test('Ridge ends on terrain contact, low energy or timeout', () => {
  for (const [state, reason] of [
    [{ v: 57 }, 'Low energy'],
    [{ t: 65 }, 'Time expired'],
    [{ h: 0 }, 'Terrain impact'],
  ]) {
    const s = Object.assign(spawn(6, 5), state)
    step(s, {}, 1 / 120, () => 80)
    assert.equal(s.finished, reason)
  }
})

function freightRun(load, late = 0) {
  const s = spawn(7, 2, { dispatch: true }, load)
  return fly(s, 80, (s) => ({
    power: 1,
    pitch: s.ground && s.v * 1.94384 >= s.manifest.vr + late ? 1 : 0,
  }))
}
function freightStop(load, delay = 0) {
  const s = spawn(7, 3, null, load)
  let flare = 0,
    roll = 0
  return fly(s, 75, (s, i) => ({
    assisted: true,
    yaw:
      i < (load === 20 ? 84 : 88)
        ? -1
        : s.h < 4 && Math.abs(s.heading) > 0.003
          ? -Math.sign(s.heading)
          : 0,
    pitch: s.h > 0 && s.h < 5 && flare++ < 120 ? 0.16 : 0,
    power: s.touch ? -1 : 0,
    brake: s.touch && ++roll > delay,
  }))
}
test('Atlas dispatch changes rotation speed and runway used without mutating fleet', () => {
  const light = freightRun(20),
    heavy = freightRun(100)
  for (const s of [light, heavy]) {
    assert.equal(s.finished, 'Load airborne')
    assert.ok(s.h >= 15.24 && -s.z <= s.manifest.clearBy)
    assert.ok(s.score > 70)
  }
  assert.ok(heavy.manifest.vr > light.manifest.vr + 15)
  assert.ok(heavy.liftoff.distance > light.liftoff.distance + 800)
  assert.equal(spawn(7, 2).p.vs, fleet[7].vs)
  assert.equal(spawn(7, 2).dispatch, false)
  assert.equal(spawn(1, 2, { dispatch: true }, 100).manifest, null)
})
test('Atlas cargo mass lengthens rollout and delayed braking misses both lines', () => {
  const light = freightStop(20),
    heavy = freightStop(100)
  for (const s of [light, heavy]) {
    assert.equal(performanceCard(s).medal, 'Gold')
    const late = freightStop(s.manifest.payload, 600)
    assert.equal(late.finished, 'Landed')
    assert.deepEqual(performanceCard(late).missed, ['Stopping distance'])
  }
  assert.ok(
    heavy.furthest - heavy.touch.distance >
      light.furthest - light.touch.distance + 350,
  )
})
test('Atlas rolling through the departure limit cannot earn a score', () => {
  for (const m of [20, 100]) {
    const s = freightRun(m, 100)
    assert.equal(s.finished, 'Climb missed')
    assert.equal(s.score, 0)
    assert.equal(s.liftoff, null)
  }
})
test('Atlas holds at idle and a runway excursion ends without a landing', () => {
  const heavy = () => spawn(7, 2, { dispatch: true }, 100)
  const idle = fly(heavy(), 70, () => ({}))
  assert.equal(idle.v, 0)
  assert.equal(idle.z, -70)
  assert.equal(idle.finished, '')
  assert.ok(idle.manifest.clearBy < require('./flight').runway)
  const missed = fly(heavy(), 35, (s) => ({ power: 1, yaw: s.v > 10 ? 1 : 0 }))
  assert.equal(missed.finished, 'Off runway')
  assert.equal(missed.touch, null)
  assert.equal(missed.score, 0)
})
test('Atlas delaying rotation costs departure points for both loads', () => {
  for (const load of [20, 100]) {
    const prompt = freightRun(load),
      late = freightRun(load, 10)
    assert.equal(late.finished, 'Load airborne')
    assert.ok(prompt.score > late.score)
  }
})

const { sonicGuide, sonicRange } = require('./flight')
function surveyFlight(interval = 24, modify = () => {}) {
  const s = spawn(4, 6)
  let k = {}
  return fly(s, 121, (s, i) => {
    if (i % interval === 0) {
      const { pitch, power } = sonicGuide(s)
      k = {
        pitch: pilotPitch(
          s,
          pitch.startsWith('↓') ? 1 : pitch.startsWith('↑') ? -1 : 0,
        ),
        power: power.startsWith('W') ? 1 : power.startsWith('S') ? -1 : 0,
      }
      modify(s, k)
      if (power.startsWith('B') && !k.skip) operate(s, 'special')
    }
    return k
  })
}
test('Solace clears all three survey legs with human-paced inputs', () => {
  for (const interval of [12, 18, 24, 30, 36, 42, 48]) {
    const s = surveyFlight(interval)
    assert.equal(s.finished, 'Survey complete')
    assert.ok(s.score >= 80 && s.score <= 100)
    assert.ok(s.passOut.m >= 1.04 && s.turnMach <= 0.86)
    assert.ok(s.passHome.m >= 0.52 && s.passHome.m <= 0.72)
    assert.ok(s.x > sonicRange.x && s.heading === Math.PI && s.t < 120)
  }
})
test('Solace rewards a tighter turn with a shorter course', () => {
  const turn = (roll) => surveyFlight(24, (s, k) => (k.roll = roll))
  const tight = turn(1),
    wide = turn(-1)
  assert.equal(tight.finished, 'Survey complete')
  assert.equal(wide.finished, 'Survey complete')
  assert.ok(tight.t < wide.t && tight.x < wide.x)
})
test('Solace requires climb, acceleration, turn braking and descent', () => {
  for (const [reason, edit] of [
    ['Climb missed', (s, k) => (k.pitch = 0)],
    ['Below Mach target', (s, k) => (k.power = 0)],
    [
      'Turn too fast',
      (s, k) => {
        if (s.leg === 1) {
          k.power = 1
          k.skip = true
        }
      },
    ],
    [
      'Return height missed',
      (s, k) => {
        if (s.leg === 2) k.pitch = 0
      },
    ],
    [
      'Return speed missed',
      (s, k) => {
        if (s.leg === 2) {
          k.power = 1
          k.skip = true
        }
      },
    ],
    ['Water impact', (s, k) => (k.pitch = -0.38)],
    [
      'Low energy',
      (s, k) => {
        k.power = -1
        s.speedBrake = true
      },
    ],
  ]) {
    const s = surveyFlight(24, edit)
    assert.equal(s.finished, reason)
    assert.equal(s.score, 0)
    const frozen = structuredClone(s)
    step(s, {}, 1 / 120)
    assert.deepEqual(s, frozen)
  }
})
test('Survey retry resets all data and ordinary flight keeps its own physics', () => {
  const s = spawn(7, 6, null, 100)
  assert.equal(s.p.id, 8)
  assert.equal(s.leg, 0)
  assert.equal(s.manifest, null)
  assert.equal(s.gear, false)
  assert.equal(s.speedBrake, false)
  assert.equal(s.passOut, undefined)
  assert.equal(spawn(8, 1).sonic, undefined)
  assert.equal(spawn(6, 5).race, true)
  assert.equal(spawn(7, 2, null, 100).manifest.mass, 320)
})
