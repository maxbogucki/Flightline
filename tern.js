// Tern A5, an original four-seat flying boat. Hull keel sits on the local
// waterline. The deployed undercarriage adds 0.35 m of clearance on land.
function tern(p) {
  const body = new T.Group(),
    gear = new T.Group(),
    pilot = new T.Group(),
    inside = new T.Group(),
    prop = new T.Group()
  const flaps = [],
    ailerons = []
  const gold = 0xffad16,
    red = 0xc53624,
    rubber = 0x192635,
    silver = 0xbac4c4
  const half = p.span / 2
  body.add(gear, pilot, inside, prop)
  loft(
    body,
    [
      [-4.65, 0.03, 0.04, 0.64],
      [-4, 0.59, 0.31, 0.6],
      [-2.7, 0.88, 0.6, 0.61],
      [-0.12, 0.92, 0.61, 0.6],
      [0.05, 0.88, 0.48, 0.73],
      [2.9, 0.34, 0.27, 1.01],
      [4.65, 0.03, 0.04, 1.35],
    ],
    ivory,
  )
  loft(
    body,
    [
      [-4.64, 0.02, 0.02, 0.59],
      [-4, 0.57, 0.19, 0.46],
      [-2.7, 0.84, 0.26, 0.24],
      [-0.13, 0.88, 0.24, 0.23],
      [-0.07, 0.82, 0.09, 0.3],
      [2.8, 0.27, 0.06, 0.79],
    ],
    ink,
  )
  loft(
    body,
    [
      [-3.35, 0.29, 0.07, 1.06],
      [-2.29, 0.84, 0.55, 1.41],
      [-0.3, 0.82, 0.56, 1.42],
      [0.75, 0.52, 0.36, 1.4],
      [1.7, 0.23, 0.1, 1.25],
    ],
    glass,
  )
  oval(body, gold, 0, 1.95, -1.12, 0.9, 0.14, 1.62)
  // Pylon and rear-facing three-bladed propeller.
  box(body, ink, 0, 2.24, -0.21, 0.24, 0.6, 1.15)
  oval(body, gold, 0, 2.61, -0.18, 0.43, 0.38, 1.29)
  oval(body, ink, 0, 2.63, -1.42, 0.26, 0.22, 0.05)
  prop.position.set(0, 2.61, 1.19)
  for (let i = 0; i < 3; i++) {
    const blade = new T.Group()
    prop.add(blade)
    blade.rotation.z = (i * Math.PI * 2) / 3
    oval(blade, rubber, 0, 0.54, 0, 0.08, 0.53, 0.038)
    oval(blade, gold, 0, 0.99, 0, 0.055, 0.083, 0.042)
  }
  oval(prop, ivory, 0, 0, 0.075, 0.18, 0.18, 0.27)
  const fin = new T.Group()
  fin.rotation.z = Math.PI / 2
  fin.position.y = 1.04
  body.add(fin)
  wing(fin, 1, 0, 2.35, 2.38, 1.12, 2.19, 0.87, 0, 0, 0.125, gold)
  wing(fin, 1, 2.35, 2.61, 3.5, 0.12, 0.87, 0.65, 0, 0, 0.043, red)
  for (const side of [-1, 1]) {
    const x = (v) => v * side
    wing(body, side, 0.05, 5.34, -1.44, 0.65, 2.15, 1.49, 2, 0.24, 0.158, gold)
    wing(
      body,
      side,
      5.34,
      half,
      -0.79,
      0.18,
      1.49,
      1.27,
      2.24,
      0.08,
      0.051,
      red,
    )
    wing(body, side, 0, 2.22, 3.16, 0.52, 1.17, 0.57, 3.28, 0.07, 0.083, ivory)
    ailerons.push(box(body, red, x(4.48), 2.2, 0.77, 2.38, 0.055, 0.24))
    flaps.push(box(body, ivory, x(2.04), 2.09, 0.77, 2.27, 0.055, 0.26))
    rod(body, [x(0.72), 0.65, -0.57], [x(3.78), 2.18, -0.51], 0.049, ink)
    // Braced outrigger floats and contrasting spray rails.
    for (const z of [-0.87, 0.21])
      rod(body, [x(4.67), 2.22, z], [x(4.92), 0.37, z], 0.046, silver)
    oval(body, ivory, x(4.92), 0.29, -0.47, 0.225, 0.2, 1.31)
    oval(body, red, x(4.92), 0.23, -0.46, 0.235, 0.135, 1.25)
    rod(body, [x(0.77), 0.74, -3.27], [x(0.94), 0.78, -0.11], 0.049, red)
    rod(body, [x(0.94), 0.78, -0.11], [x(0.26), 1.07, 3.28], 0.042, red)
    for (const z of [-2.23, -1.13, -0.06])
      rod(body, [x(0.86), 0.92, z], [x(0.79), 1.98, z], 0.042, ivory)
    rod(gear, [x(0.63), 0.54, 0.18], [x(1.15), -0.1, 0.21], 0.062, silver)
    oval(gear, rubber, x(1.15), -0.1, 0.21, 0.118, 0.25, 0.25)
    oval(gear, silver, x(1.15), -0.1, 0.21, 0.121, 0.13, 0.13)
    rod(pilot, [x(0.74), -0.43, -1.04], [x(0.61), 0.48, -0.65], 0.044, ink)
    rod(pilot, [x(0.7), 0.42, -0.76], [0, 0.48, -0.78], 0.057, ivory)
    box(inside, ivory, x(0.815), 0.92, -1.14, 0.1, 0.73, 3.68)
    for (const z of [-2.6, -1.13, 0.31])
      rod(inside, [x(0.8), 1.23, z], [x(0.73), 1.97, z], 0.045, ink)
    for (const z of [-1.87, -0.62]) {
      box(inside, ink, x(0.39), 0.86, z, 0.58, 0.15, 0.65)
      box(
        inside,
        0x306272,
        x(0.39),
        1.21,
        z + 0.28,
        0.59,
        0.72,
        0.14,
      ).rotation.x = 0.1
      box(inside, gold, x(0.39), 1.46, z + 0.385, 0.59, 0.064, 0.035)
      box(inside, ink, x(0.39), 1.23, z + 0.36, 0.46, 0.21, 0.049)
      box(inside, silver, x(0.39), 1.325, z + 0.39, 0.45, 0.018, 0.019)
      box(inside, ink, x(0.39), 1.68, z + 0.34, 0.37, 0.22, 0.12)
    }
  }
  rod(gear, [0, 0.5, -2.73], [0, -0.16, -2.85], 0.055, silver)
  oval(gear, rubber, 0, -0.16, -2.85, 0.1, 0.19, 0.19)
  const rudder = box(body, red, 0, 0.34, 2.6, 0.055, 0.91, 0.37)
  pilot.position.set(-0.31, 1.68, -1.89)
  oval(pilot, gold, 0.31, -0.75, -1.54, 0.78, 0.31, 1.19)
  box(inside, ink, 0, 0.56, -1.19, 1.61, 0.09, 3.7)
  box(inside, ivory, 0, 2.04, -0.57, 1.65, 0.08, 2.48)
  box(inside, ink, 0, 1.1, -2.63, 1.57, 0.61, 0.18)
  for (let i = -2; i <= 2; i++)
    oval(inside, silver, i * 0.27, 1.2, -2.52, 0.107, 0.107, 0.025)
  body.userData = {
    gear,
    pilot,
    inside,
    prop,
    flaps,
    ailerons,
    spoilers: [],
    jet: false,
    y: 1.2,
    rudder,
    rearEye: new T.Vector3(0, 1.765, -0.57),
    rearPitch: 0.165,
  }
  scene.add(body)
  return body
}
