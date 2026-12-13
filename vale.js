// Vale T9. Original civil aerobatic trainer, dimensions in metres.
function vale(p) {
  const body = new T.Group(),
    pilot = new T.Group(),
    inside = new T.Group(),
    gear = new T.Group(),
    prop = new T.Group()
  const flaps = [],
    ailerons = [],
    spoilers = []
  const coral = 0xf44321,
    navy = 0x132544,
    silver = 0xb4cad4,
    leather = 0x303745
  body.add(pilot, inside, gear)
  loft(
    body,
    [
      [-6.4, 0.02, 0.02, 1.37],
      [-5.37, 0.38, 0.31, 1.4],
      [-4.12, 0.69, 0.55, 1.52],
      [-2.34, 0.81, 0.69, 1.57],
      [0.39, 0.92, 0.81, 1.57],
      [2.8, 0.75, 0.72, 1.63],
      [5.7, 0.47, 0.5, 1.71],
      [6.21, 0.43, 0.43, 1.73],
    ],
    coral,
  )
  loft(
    body,
    [
      [-5.63, 0.21, 0.14, 1.31],
      [-3.52, 0.68, 0.39, 1.23],
      [0.4, 0.86, 0.48, 1.19],
      [3.8, 0.52, 0.47, 1.41],
      [5.81, 0.42, 0.29, 1.61],
    ],
    ivory,
  )
  loft(
    body,
    [
      [5.96, 0.47, 0.46, 1.72],
      [6.4, 0.414, 0.4, 1.72],
    ],
    silver,
  )
  oval(body, navy, 0, 1.72, 6.4, 0.41, 0.4, 0.02)
  oval(body, 0x51404a, 0, 1.72, 6.42, 0.291, 0.295, 0.012)
  loft(
    body,
    [
      [-4.52, 0.24, 0.08, 1.96],
      [-3.3, 0.61, 0.57, 2.15],
      [-2.4, 0.64, 0.64, 2.17],
      [-1.06, 0.68, 0.76, 2.27],
      [-0.33, 0.57, 0.59, 2.36],
      [0.78, 0.31, 0.12, 2.29],
    ],
    glass,
  )
  const fin = new T.Shape()
  fin.moveTo(2, 2.19)
  fin.lineTo(4.65, p.height)
  fin.lineTo(5.71, p.height)
  fin.lineTo(5.84, 2.01)
  fin.closePath()
  shape(
    body,
    new T.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: false }),
    navy,
    0.07,
    0,
    0,
    1,
    1,
    1,
  ).rotation.y = -Math.PI / 2
  box(body, coral, 0, 4.045, 5.13, 0.162, 0.15, 1.21)
  for (const side of [-1, 1]) {
    const x = (a) => side * a
    wing(
      body,
      side,
      0.51,
      p.span / 2,
      -1.62,
      2.63,
      4.15,
      1.04,
      1.48,
      0.22,
      0.2,
      ivory,
    )
    wing(
      body,
      side,
      4.35,
      p.span / 2,
      0.525,
      0.485,
      1.62,
      1.04,
      1.672,
      0.033,
      0.111,
      coral,
    )
    wing(
      body,
      side,
      0.21,
      2.64,
      3.32,
      1.61,
      2.39,
      0.81,
      2.08,
      0.16,
      0.128,
      coral,
    )
    for (const [span, z, width, group] of [
      [1.95, 2.15, 1.8, flaps],
      [3.87, 1.98, 1.74, ailerons],
    ]) {
      const joint = new T.Group()
      body.add(joint)
      group.push(joint)
      joint.position.set(x(span), 1.48 + span * 0.041, z)
      box(joint, navy, 0, 0, 0.12, width, 0.058, 0.33).rotation.y = side * 0.09
    }
    oval(body, navy, x(0.85), 1.75, -0.68, 0.375, 0.47, 1.68)
    oval(body, coral, x(0.87), 1.81, -0.28, 0.394, 0.478, 1.52)
    oval(body, ink, x(0.81), 1.75, -2.03, 0.33, 0.391, 0.051)
    rod(body, [x(0.77), 1.94, -2.5], [x(0.93), 1.97, 0.61], 0.042, ivory)
    rod(body, [x(0.077), 2.59, 3.53], [x(0.077), 3.78, 5.37], 0.096, ivory)
    const brake = box(body, navy, x(0.6), 2.14, 1.29, 0.45, 0.07, 0.87)
    spoilers.push(brake)
    rod(gear, [x(0.63), 1.29, 0.82], [x(1.36), 0.3, 1.1], 0.079, silver)
    rod(gear, [x(1.28), 1.49, 0.55], [x(1.36), 0.55, 1.08], 0.054, ink)
    oval(gear, ink, x(1.38), 0.32, 1.1, 0.154, 0.32, 0.32)
    oval(gear, silver, x(1.38), 0.32, 1.1, 0.158, 0.165, 0.165)
    for (const [z, h] of [
      [-3.89, 2.08],
      [-2.07, 2.23],
      [-0.64, 2.32],
    ]) {
      const arch = [
        [x(0.66), h - 0.22, z],
        [x(0.56), h + 0.39, z + 0.11],
        [x(0.32), h + 0.61, z + 0.16],
        [0, h + 0.69, z + 0.17],
      ]
      for (let i = 1; i < arch.length; i++)
        rod(body, arch[i - 1], arch[i], 0.037, coral)
    }
    rod(pilot, [x(0.73), -0.54, -1.02], [x(0.45), 0.44, -0.86], 0.038, navy)
    rod(pilot, [x(0.45), 0.44, -0.86], [0, 0.59, -0.74], 0.043, navy)
    box(inside, navy, x(0.57), 2.06, -2.18, 0.16, 0.29, 3.62)
    for (let i = 0; i < 8; i++)
      box(
        inside,
        i % 3 ? ivory : coral,
        x(0.57),
        2.23,
        -2.13 + i * 0.132,
        0.095,
        0.07,
        0.059,
      )
  }
  rod(gear, [0, 1.07, -3.37], [0, 0.24, -3.49], 0.062, silver)
  oval(gear, ink, 0, 0.239, -3.49, 0.116, 0.239, 0.239)
  pilot.position.set(0, 2.53, -3.11)
  oval(pilot, coral, 0, -0.87, -1.94, 0.72, 0.44, 1.41)
  box(pilot, navy, 0, -0.54, -0.97, 1.34, 0.35, 0.38)
  box(inside, leather, 0, 1.57, -2.02, 1.12, 0.09, 3.88)
  box(inside, navy, 0, 2.12, -3.9, 1.04, 0.41, 0.2)
  box(inside, leather, 0, 2.16, -2.7, 0.69, 0.98, 0.21)
  for (const side of [-1, 1])
    rod(
      inside,
      [side * 0.18, 2.55, -2.59],
      [side * 0.28, 1.94, -2.56],
      0.043,
      coral,
    )
  box(inside, navy, 0, 2.29, -2.27, 1.1, 0.48, 0.13)
  rod(inside, [0, 1.69, -1.79], [0, 2.17, -1.68], 0.047, silver)
  oval(inside, ink, 0, 2.16, -1.68, 0.066, 0.139, 0.076)
  const panel = document.createElement('canvas')
  panel.width = 1000
  panel.height = 300
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  shape(
    inside,
    new T.PlaneGeometry(1.03, 0.32),
    new T.MeshBasicMaterial({ map }),
    0,
    2.323,
    -2.199,
    1,
    1,
    1,
  )
  body.userData = {
    pilot,
    inside,
    gear,
    prop,
    flaps,
    ailerons,
    spoilers,
    jet: false,
    y: 1.74,
    rearEye: new T.Vector3(0, 2.81, -1.22),
    rearPitch: 0.235,
    repeaters(source) {
      panel.getContext('2d').drawImage(source, 0, 0, 1000, 300)
      map.needsUpdate = true
    },
  }
  scene.add(body)
  return body
}
