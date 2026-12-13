// Atlas F8. High shoulder wing, four underslung turbofans and twin fins.
// Coordinates are metres from the center of the footprint, at tire level.
function atlas(p) {
  const body = new T.Group(),
    inside = new T.Group(),
    gear = new T.Group(),
    pilot = new T.Group(),
    prop = new T.Group(),
    extraCargo = new T.Group(),
    ailerons = [],
    flaps = [],
    spoilers = []
  const teal = 0x007779,
    amber = 0xff9434,
    steel = 0x96acb6,
    tire = 0x152027
  body.add(inside, gear, pilot)
  inside.add(extraCargo)
  loft(
    body,
    [
      [-35, 0.05, 0.05, 5],
      [-34, 1.6, 1.4, 5.1],
      [-31, 3.2, 2.65, 5.5],
      [-26, 3.85, 3.85, 6],
      [-20, 4, 4, 6],
      [16, 4, 4, 6],
      [25, 2.7, 2.55, 7.15],
      [34, 1, 0.95, 8.7],
      [35, 0.08, 0.08, 8.7],
    ],
    ivory,
  )
  oval(body, glass, 0, 8.03, -28.6, 2.82, 1.03, 2.5)
  oval(body, ink, 0, 4.55, -32, 2.1, 1.34, 3.03)
  box(body, teal, 0, 9.97, -2, 1.3, 0.17, 36)
  pilot.position.set(-0.76, 8.42, -29)
  box(pilot, ink, 0, 0.72, -1.2, 4, 0.13, 0.43)
  box(pilot, ink, 0, -0.55, -1.3, 4, 0.3, 0.48)
  for (const side of [-1, 1]) {
    rod(
      pilot,
      [side * 1.02, -0.55, -1.25],
      [side * 0.76, 0.74, -1.18],
      0.052,
      ink,
    )
    box(body, teal, side * 3.96, 5.85, -2, 0.15, 1.1, 36)
    box(body, amber, side * 3.95, 5.02, -2, 0.13, 0.25, 36)
    oval(body, teal, side * 3.69, 2.8, 2, 1.66, 1.56, 10)
    wing(body, side, 1, 37, -11, 18, 17, 3, 9, -1.4, 1.02, ivory)
    wing(body, side, 30, 37, 3.05, 3.95, 6.6, 3, 7.87, -0.27, 0.6, teal)
    rod(body, [side * 36.85, 7.6, 8.7], [side * 36.85, 10.6, 10], 0.33, amber)
    for (const [x, z, w, parts, c] of [
      [26, 9.1, 12, ailerons, steel],
      [11, 6.8, 13, flaps, steel],
      [12, 4.5, 10, spoilers, ink],
    ]) {
      const hinge = new T.Group()
      hinge.position.set(
        side * x,
        9 - x * 0.04 + (parts === spoilers ? 0.55 : 0),
        z,
      )
      hinge.rotation.y = -side * 0.11
      box(hinge, c, 0, 0, 0.82, w, 0.19, 1.64)
      body.add(hinge)
      parts.push(hinge)
    }
    for (const x of [10.6, 21.3]) {
      const pod = new T.Group()
      pod.position.set(side * x, 5.35, -13 + x * 0.48)
      body.add(pod)
      box(pod, steel, 0, 2.31, 2, 0.51, 2.7, 5.8)
      loft(
        pod,
        [
          [-3.4, 1.52, 1.52, 0],
          [-3.15, 1.67, 1.67, 0],
          [0.6, 1.64, 1.64, 0],
          [2.2, 1.35, 1.35, 0],
        ],
        teal,
      )
      oval(pod, tire, 0, 0, -3.35, 1.52, 1.52, 0.07)
      shape(
        pod,
        new T.TorusGeometry(1.51, 0.115, 8, 36),
        steel,
        0,
        0,
        -3.4,
        1,
        1,
        1,
      )
      oval(pod, steel, 0, 0, -3.51, 0.35, 0.35, 0.45)
      oval(pod, ink, 0, 0, 2, 1.35, 1.35, 1.63)
      oval(pod, tire, 0, 0, 3.22, 0.94, 0.94, 0.24)
    }
    wing(body, side, 0, 14, 22, 6, 10, 4, 8.8, 1, 0.52, teal)
    const fin = new T.Shape()
    fin.moveTo(19, 9)
    fin.lineTo(29, 21)
    fin.lineTo(33, 21)
    fin.lineTo(32, 9)
    const tail = shape(
      body,
      new T.ExtrudeGeometry(fin, { depth: 0.52, bevelEnabled: false }),
      teal,
      side * 9 + 0.26,
      0,
      0,
      1,
      1,
      1,
    )
    tail.rotation.y = -Math.PI / 2
    for (const [h, z, w] of [
      [18, 29.9, 5.7],
      [16.5, 29.3, 6.65],
    ])
      box(body, amber, side * 9, h, z, 0.57, 0.8, w)
    for (const z of [-1, 1, 3, 5, 7]) {
      rod(gear, [side * 4, 2.84, z], [side * 4, 0.72, z], 0.23, steel)
      for (const dx of [-0.43, 0.43])
        oval(gear, tire, side * 4 + dx, 0.72, z, 0.45, 0.72, 0.72)
    }
    rod(gear, [side * 0.46, 3.4, -23], [side * 0.46, 0.63, -23], 0.18, steel)
    oval(gear, tire, side * 0.46, 0.63, -23, 0.39, 0.63, 0.63)
  }
  // A pair of pallets per bay, each pair represents 10 t.
  box(inside, 0x526471, 0, 3.26, 0, 7.5, 0.26, 46)
  box(inside, ink, 0, 6, -23, 7.5, 5.5, 0.12)
  box(inside, steel, 0, 6, 23, 7.5, 5.5, 0.12)
  box(inside, 0x708796, 0, 8.55, 0, 7.5, 0.2, 46)
  for (const side of [-1, 1]) {
    box(inside, steel, side * 3.72, 6, 0, 0.14, 5.5, 46)
    box(inside, amber, side * 0.93, 3.405, 0, 0.09, 0.02, 46)
    box(
      inside,
      new T.MeshBasicMaterial({ color: 0xfff7da }),
      side * 1.5,
      8.39,
      0,
      0.18,
      0.06,
      43,
    )
    for (let i = 0; i < 10; i++) {
      const z = -19.35 + 4.3 * i,
        x = side * 2.29
      box(inside, ink, side * 3.58, 6, z, 0.22, 5.4, 0.18)
      const hold = i === 4 || i === 5 ? inside : extraCargo
      box(hold, ink, x, 3.56, z, 2.55, 0.33, 4)
      box(hold, hold === inside ? amber : teal, x, 5.03, z, 2.36, 2.64, 3.8)
      for (const dz of [-1.18, 1.18])
        box(hold, 0xf1c780, x, 5.03, z + dz, 2.43, 2.7, 0.12)
      box(hold, ivory, side * 1.094, 5.48, z, 0.025, 0.51, 0.89)
    }
  }
  body.userData = {
    gear,
    inside,
    pilot,
    prop,
    extraCargo,
    ailerons,
    flaps,
    spoilers,
    jet: true,
    y: 6,
    rearEye: new T.Vector3(0, 5.64, 21.8),
    rearPitch: 0.09,
  }
  scene.add(body)
  return body
}
