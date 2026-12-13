// Kestrel C12. Fixed gear, high wing and a cargo aisle down the port side.
function kestrel(p) {
  const body = new T.Group(),
    gear = new T.Group(),
    pilot = new T.Group(),
    inside = new T.Group()
  const flaps = [],
    ailerons = [],
    rotors = [],
    blades = []
  const sea = 0x00686e,
    orange = 0xff6829,
    metal = 0xadb9c6,
    black = 0x162433
  body.add(gear, pilot, inside)
  loft(
    body,
    [
      [-7.7, 0.05, 0.05, 1.95],
      [-7.32, 0.63, 0.46, 1.94],
      [-6.6, 0.92, 0.77, 1.96],
      [-5.35, 1.14, 1.09, 2.12],
      [-4.4, 1.2, 1.22, 2.21],
      [2.65, 1.2, 1.22, 2.21],
      [4.2, 0.97, 0.92, 2.38],
      [6.92, 0.31, 0.33, 2.76],
      [7.7, 0.04, 0.05, 2.79],
    ],
    ivory,
  )
  loft(
    body,
    [
      [-7.7, 0.06, 0.06, 1.91],
      [-6.6, 0.89, 0.47, 1.63],
      [-4.7, 1.17, 0.68, 1.6],
      [2.67, 1.17, 0.68, 1.6],
      [4.4, 0.85, 0.54, 1.93],
      [7.4, 0.13, 0.14, 2.63],
    ],
    sea,
  )
  loft(
    body,
    [
      [-6.52, 0.57, 0.05, 2.54],
      [-5.35, 1.14, 0.51, 2.69],
      [-4.55, 1.16, 0.54, 2.69],
      [-4.4, 0.85, 0.39, 2.63],
    ],
    glass,
  )
  const fin = new T.Shape()
  fin.moveTo(3.54, 2.9)
  fin.lineTo(6.35, p.height)
  fin.lineTo(7.44, p.height)
  fin.lineTo(7.3, 2.68)
  fin.closePath()
  const tail = shape(
    body,
    new T.ExtrudeGeometry(fin, { depth: 0.18, bevelEnabled: false }),
    sea,
    0.09,
    0,
    0,
    1,
    1,
    1,
  )
  tail.rotation.y = -Math.PI / 2
  for (const side of [-1, 1]) {
    const x = (n) => side * n
    wing(
      body,
      side,
      0.66,
      p.span / 2,
      -2.05,
      0.65,
      3.12,
      1.49,
      3.25,
      0.49,
      0.24,
      ivory,
    )
    wing(
      body,
      side,
      8.91,
      p.span / 2,
      -1.47,
      0.07,
      1.65,
      1.49,
      3.7,
      0.04,
      0.1,
      orange,
    )
    wing(body, side, 0.1, 3.96, 5.06, 0.9, 1.96, 1.07, 3.06, 0.19, 0.16, sea)
    rod(body, [x(0.1), 3.53, 5.5], [x(0.1), 4.9, 7.27], 0.095, orange)
    rod(body, [x(1), 1.4, 0], [x(5.9), 3.49, -0.6], 0.065, metal)
    rod(body, [x(1.15), 2.08, -4.8], [x(1.15), 2.08, 3.18], 0.079, orange)
    for (let i = 0; i < 7; i++)
      oval(body, glass, x(1.134), 2.62, -3.78 + i * 0.98, 0.105, 0.34, 0.33)
    for (const [span, z, y, width, list] of [
      [4.06, 1.02, 3.42, 4.77, flaps],
      [7.73, 0.66, 3.64, 2.53, ailerons],
    ]) {
      const hinge = new T.Group()
      body.add(hinge)
      hinge.position.set(x(span), y, z - 0.27)
      box(hinge, list === flaps ? metal : sea, 0, 0, 0.23, width, 0.09, 0.46)
      list.push(hinge)
    }
    // Two wing-mounted nacelles, each with its own shaft.
    const pod = new T.Group()
    body.add(pod)
    pod.position.x = x(3.4)
    loft(
      pod,
      [
        [-3.54, 0.37, 0.38, 2.71],
        [-3.13, 0.63, 0.62, 2.74],
        [-2.28, 0.67, 0.71, 2.81],
        [0.66, 0.49, 0.55, 2.98],
        [1.6, 0.07, 0.09, 3.18],
      ],
      sea,
    )
    oval(pod, orange, 0, 2.7, -3.3, 0.59, 0.58, 0.21)
    oval(pod, black, 0, 2.43, -3.44, 0.4, 0.19, 0.1)
    const rotor = new T.Group()
    body.add(rotor)
    rotors.push(rotor)
    rotor.position.set(x(3.4), 2.75, -3.67)
    oval(rotor, ivory, 0, 0, -0.06, 0.29, 0.29, 0.45)
    for (let j = 0; j < 4; j++) {
      const arm = new T.Group(),
        blade = new T.Group()
      arm.rotation.z = (j * Math.PI) / 2
      arm.add(blade)
      rotor.add(arm)
      blade.userData.hand = side
      blades.push(blade)
      oval(blade, black, 0, 0.92, 0, 0.147, 0.82, 0.057)
      box(blade, orange, 0, 1.59, 0, 0.174, 0.115, 0.07)
    }
    rod(gear, [x(0.84), 1.44, 0.3], [x(1.89), 0.41, 0.54], 0.13, metal)
    rod(gear, [x(0.84), 1.42, 1.53], [x(1.89), 0.41, 0.54], 0.085, sea)
    oval(gear, black, x(1.93), 0.405, 0.54, 0.189, 0.405, 0.405)
    oval(gear, metal, x(1.93), 0.405, 0.54, 0.195, 0.21, 0.21)
    oval(
      body,
      side < 0 ? 0xf54333 : 0x32ec9b,
      x(9.72),
      3.75,
      -0.8,
      0.085,
      0.1,
      0.22,
    )
    rod(pilot, [x(1.14), -0.6, -1.5], [x(0.89), 0.65, -1.08], 0.064, ink)
    box(inside, ivory, x(1.09), 1.68, -1.28, 0.12, 1.03, 8.61)
    for (let j = 0; j < 9; j++)
      box(inside, sea, x(1.08), 2.56, 2.6 - j * 0.98, 0.1, 1.34, 0.095)
    for (const z of [-4.86, -3.73]) {
      box(inside, ink, x(0.5), 1.64, z, 0.7, 0.19, 0.68)
      box(inside, sea, x(0.5), 2.05, z + 0.28, 0.65, 0.95, 0.15)
      box(inside, orange, x(0.5), 2.35, z + 0.28, 0.67, 0.11, 0.17)
    }
  }
  rod(gear, [0, 1.58, -5.17], [0, 0.3, -5.35], 0.103, metal)
  oval(gear, black, 0, 0.31, -5.35, 0.148, 0.31, 0.31)
  pilot.position.set(-0.45, 2.74, -5.12)
  oval(pilot, ivory, 0.45, -0.87, -1.58, 1.05, 0.51, 1.05)
  box(pilot, ink, 0, 0.55, -1, 2.24, 0.14, 0.24)
  box(inside, ink, 0, 1.17, -1.27, 2.24, 0.16, 8.81)
  box(inside, ivory, 0, 3.18, -1.27, 2.24, 0.12, 8.8)
  box(inside, black, 0, 1.92, -5.53, 2.1, 1.11, 0.21)
  // Recessed ceiling lights, tie-down rails and diagonals across the load.
  for (const x of [-0.94, -0.4])
    box(inside, metal, x, 1.26, -1.28, 0.042, 0.023, 8.55)
  for (let j = 0; j < 6; j++) {
    const station = 1.86 - 1.33 * j
    box(inside, metal, 0, 3.11, station, 2.16, 0.085, 0.095)
    box(inside, 0xffefc5, -0.56, 3.06, station, 0.55, 0.045, 0.12)
    box(inside, 0xffb33f, -0.68, 1.27, station, 0.32, 0.022, 0.07)
  }
  for (let i = 0; i < 3; i++) {
    const z = 1.18 - i * 1.55
    box(inside, i === 1 ? sea : 0xc68741, 0.3, 1.77, z, 1.22, 0.998, 1.32)
    box(inside, 0xf8cb7b, 0.3, 2.28, z, 1.23, 0.04, 1.34)
    for (const dx of [-0.38, 0.38])
      box(inside, black, 0.3 + dx, 1.79, z, 0.085, 1.06, 1.37)
    for (const side of [-1, 1])
      rod(
        inside,
        [-0.34, 1.29, z + 0.5 * side],
        [-0.34, 2.24, z - 0.5 * side],
        0.036,
        orange,
      )
    box(inside, ivory, 0.3, 1.86, z + 0.67, 0.48, 0.34, 0.026)
    for (let j = 0; j <= i; j++)
      box(
        inside,
        sea,
        0.3 + (j - i / 2) * 0.111,
        1.86,
        z + 0.69,
        0.062,
        0.22,
        0.014,
      )
  }
  body.userData = {
    gear,
    pilot,
    inside,
    prop: rotors[0],
    rightProp: rotors[1],
    blades,
    flaps,
    ailerons,
    spoilers: [],
    jet: false,
    y: 2.35,
    rearEye: new T.Vector3(-0.54, 2.83, 2.85),
    rearPitch: 0.24,
  }
  scene.add(body)
  return body
}
