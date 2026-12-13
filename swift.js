// Original two-seat civil sport jet. Stations and dimensions in metres.
function swift(p) {
  const body = new T.Group(),
    inside = new T.Group(),
    gear = new T.Group(),
    pilot = new T.Group(),
    prop = new T.Group()
  const spoilers = [],
    flaps = [],
    ailerons = []
  const marine = 0x006878,
    racing = 0xffb21b,
    carbon = 0x102131,
    alloy = 0xaabbc5
  const tip = p.span / 2,
    nose = -p.length / 2,
    tail = -nose
  body.add(gear, pilot, inside)
  loft(
    body,
    [
      [nose, 0.015, 0.015, 1.31],
      [-4.5, 0.38, 0.29, 1.38],
      [-3.2, 0.66, 0.57, 1.42],
      [-1.65, 0.74, 0.72, 1.41],
      [0.2, 0.73, 0.69, 1.37],
      [1.65, 0.61, 0.56, 1.36],
      [3.9, 0.42, 0.41, 1.45],
      [tail - 0.3, 0.32, 0.32, 1.5],
    ],
    marine,
  )
  // Pale underside, dark exhaust lip and recessed cone.
  oval(body, ivory, 0, 1.08, -0.54, 0.695, 0.46, 3.32)
  loft(
    body,
    [
      [tail - 0.32, 0.34, 0.34, 1.5],
      [tail, 0.29, 0.29, 1.5],
    ],
    alloy,
  )
  oval(body, carbon, 0, 1.5, tail - 0.02, 0.285, 0.285, 0.02)
  oval(body, 0x536579, 0, 1.5, tail - 0.01, 0.125, 0.125, 0.01)
  const canopy = oval(
    body,
    new T.MeshStandardMaterial({
      color: 0x15344a,
      roughness: 0.22,
      metalness: 0.28,
    }),
    0,
    1.86,
    -1.76,
    0.65,
    0.74,
    1.94,
  )
  for (const side of [-1, 1]) {
    const at = (x) => side * x
    // Reinforced canopy arches, with a matching bow in the rear seat.
    for (const z of [-2.86, -1.41]) {
      const radius = Math.sqrt(1 - ((z + 1.76) / 1.94) ** 2)
      const bow = new T.Group()
      for (let j = 0; j < 9; j++) {
        const point = (k) => [
          at(0.65 * radius * Math.cos((k * Math.PI) / 18)),
          1.86 + 0.74 * radius * Math.sin((k * Math.PI) / 18),
          z,
        ]
        rod(bow, point(j), point(j + 1), 0.024, marine)
      }
      body.add(bow)
      inside.add(bow.clone())
    }
    // Tapered gull stripe with a contrasting tip and light.
    wing(
      body,
      side,
      0.38,
      3.9,
      -1.46,
      2.05,
      2.89,
      1.06,
      1.12,
      0.27,
      0.165,
      ivory,
    )
    wing(
      body,
      side,
      3.9,
      4.16,
      0.59,
      0.15,
      1.06,
      0.93,
      1.39,
      0.02,
      0.046,
      marine,
    )
    wing(
      body,
      side,
      4.16,
      tip,
      0.74,
      0.38,
      0.93,
      0.62,
      1.41,
      0.05,
      0.04,
      racing,
    )
    wing(
      body,
      side,
      tip - 0.16,
      tip,
      1.04,
      0.34,
      0.68,
      0.34,
      1.46,
      0.45,
      0.038,
      marine,
    )
    oval(
      body,
      new T.MeshBasicMaterial({ color: side < 0 ? 0xff3244 : 0x45ffb8 }),
      at(tip - 0.04),
      1.88,
      1.4,
      0.04,
      0.055,
      0.09,
    )
    // V-tail, with gold caps.
    wing(
      body,
      side,
      0.12,
      1.93,
      2.38,
      1.66,
      2.08,
      0.81,
      1.54,
      1.38,
      0.12,
      marine,
    )
    wing(
      body,
      side,
      1.93,
      2.26,
      4.04,
      0.31,
      0.81,
      0.6,
      2.92,
      p.height - 2.94,
      0.037,
      racing,
    )
    rod(body, [at(0.68), 1.67, -2.96], [at(0.74), 1.59, -0.52], 0.044, racing)
    rod(body, [at(0.74), 1.59, -0.52], [at(0.41), 1.55, 3.93], 0.037, racing)
    const duct = new T.Group()
    body.add(duct)
    duct.position.set(at(0.7), 1.38, 0)
    loft(
      duct,
      [
        [-0.82, 0.31, 0.35, 0],
        [-0.59, 0.36, 0.4, 0],
        [0.92, 0.33, 0.35, 0],
        [2.37, 0.035, 0.06, 0.02],
      ],
      marine,
    )
    oval(duct, carbon, 0, 0, -0.825, 0.31, 0.35, 0.022)
    const flap = box(body, marine, at(1.51), 1.205, 1.57, 1.5, 0.055, 0.32)
    const aileron = box(body, marine, at(3.1), 1.335, 1.68, 1.52, 0.048, 0.22)
    flap.rotation.z = aileron.rotation.z = side * 0.076
    flap.rotation.y = aileron.rotation.y = -side * 0.063
    flaps.push(flap)
    ailerons.push(aileron)
    const hinge = new T.Group()
    body.add(hinge)
    hinge.position.set(at(1.65), 1.345, 0.66)
    box(hinge, racing, 0, 0, 0.23, 1.24, 0.045, 0.46)
    spoilers.push(hinge)
    rod(gear, [at(0.68), 1.08, 0.52], [at(1.24), 0.245, 0.59], 0.065, alloy)
    oval(gear, carbon, at(1.24), 0.245, 0.59, 0.104, 0.245, 0.245)
    oval(gear, alloy, at(1.24), 0.245, 0.59, 0.116, 0.128, 0.128)
    // Rear-seat cutaway and front canopy bow.
    box(inside, marine, at(0.6), 1.53, -1.23, 0.14, 0.85, 4.3)
    box(inside, carbon, at(0.51), 1.84, -1.06, 0.21, 0.14, 3.65)
    for (let j = 0; j < 8; j++)
      box(
        inside,
        j === 3 ? racing : alloy,
        at(0.49),
        1.93,
        -1.65 + j * 0.14,
        0.09,
        0.042,
        0.067,
      )
    rod(
      pilot,
      [at(0.58), -0.36, -0.74],
      [at(0.545), 0.12, -0.69],
      0.021,
      carbon,
    )
    rod(pilot, [at(0.545), 0.12, -0.69], [at(0.37), 0.37, -0.63], 0.021, carbon)
    rod(pilot, [at(0.37), 0.37, -0.63], [0, 0.43, -0.6], 0.021, carbon)
    rod(pilot, [at(0.58), -0.36, -0.74], [at(0.58), -0.36, 0.95], 0.046, marine)
    wing(pilot, side, 0.6, tip, 0.66, 2.5, 2.9, 0.62, -1.05, 0.3, 0.13, ivory)
  }
  rod(gear, [0, 1.15, -3.04], [0, 0.19, -3.27], 0.052, alloy)
  oval(gear, carbon, 0, 0.19, -3.27, 0.095, 0.19, 0.19)
  pilot.position.set(0, 2.21, -2.07)
  oval(pilot, marine, 0, -0.72, -1.78, 0.63, 0.39, 1.53)
  box(inside, carbon, 0, 1.19, -1.25, 1.18, 0.08, 4.2)
  // Both seats repeat the flight deck's velocity arc and attitude indicator.
  const screens = [-1, 1].map(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshBasicMaterial({ map })
  })
  for (const z of [-2.07, -0.39]) {
    box(inside, carbon, 0, 1.46, z, 0.66, 0.15, 0.64)
    box(inside, racing, 0, 2.145, z + 0.438, 0.29, 0.032, 0.012)
    box(inside, ink, 0, 1.78, z + 0.29, 0.61, 0.74, 0.16).rotation.x = 0.12
    box(inside, carbon, 0, 2.17, z + 0.34, 0.38, 0.26, 0.19)
    for (const sign of [-1, 1])
      rod(
        inside,
        [sign * 0.19, 2.11, z + 0.19],
        [sign * 0.13, 1.48, z - 0.06],
        0.036,
        racing,
      )
    rod(inside, [0, 1.23, z - 0.41], [0, 1.74, z - 0.32], 0.037, alloy)
    oval(inside, carbon, 0, 1.75, z - 0.32, 0.056, 0.106, 0.06)
    box(inside, carbon, 0, 1.79, z - 0.66, 0.96, 0.48, 0.14)
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        box(
          inside,
          j === 0 ? racing : alloy,
          sign * (0.08 + j * 0.07),
          1.607,
          z - 0.57,
          0.042,
          0.031,
          0.025,
        )
      const screen = screens[sign < 0 ? 0 : 1]
      shape(
        inside,
        new T.PlaneGeometry(0.37, 0.32),
        screen,
        sign * 0.22,
        1.8,
        z - 0.58,
        1,
        1,
        1,
      )
    }
  }
  body.userData = {
    repeaters(source) {
      screens.forEach(({ map }, i) => {
        const ctx = map.image.getContext('2d')
        ctx.drawImage(source, i ? 500 : 16, 14, 456, 456, 0, 0, 256, 256)
        map.needsUpdate = true
      })
    },
    rearEye: new T.Vector3(0.08, 2.36, -0.37),
    pilot,
    spoilers,
    gear,
    prop,
    ailerons,
    flaps,
    canopy,
    inside,
    jet: false,
    y: 1.4,
  }
  scene.add(body)
  return body
}
