// Cross sections [longitudinal station, half-width, half-height, centre height] in metres.
function loft(parent, sections, c) {
  const vs = [],
    idx = [],
    n = 24
  sections.forEach(([z, w, h, y], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n
      vs.push(w * Math.cos(a), y + h * Math.sin(a), z)
      if (i) {
        const b = i * n + j,
          e = i * n + ((j + 1) % n)
        idx.push(b - n, e - n, b, b, e - n, e)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return shape(parent, g, c, 0, 0, 0, 1, 1, 1)
}
function wing(
  parent,
  side,
  root,
  tip,
  z,
  sweep,
  chord,
  end,
  y,
  dihedral,
  thick,
  c,
) {
  const vs = [],
    idx = []
  for (const [x, b, d, h, r] of [
    [root, z, chord, y, thick],
    [tip, z + sweep, end, y + dihedral, thick * 0.27],
  ]) {
    for (let j = 0; j < 20; j++) {
      const a = (j * Math.PI) / 10
      vs.push(
        side * x,
        h + Math.sin(a) * r * (0.8 - 0.33 * Math.cos(a)),
        b + d * (0.5 + 0.5 * Math.cos(a)),
      )
      if (x === tip) {
        const k = 20 + j,
          l = 20 + ((j + 1) % 20)
        idx.push(k - 20, l - 20, k, k, l - 20, l)
      }
    }
  }
  for (let i = 1; i < 19; i++) idx.push(20, 20 + i, 21 + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = mat(c).clone()
  m.side = T.DoubleSide
  return shape(parent, g, m, 0, 0, 0, 1, 1, 1)
}
function rod(group, a, b, r, c) {
  const v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    d = u.clone().sub(v)
  const m = shape(
    group,
    new T.CylinderGeometry(r, r, d.length(), 8),
    c,
    ...v.lerp(u, 0.5).toArray(),
    1,
    1,
    1,
  )
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
  return m
}
const ink = 0x142b42,
  glass = 0x23516a,
  ivory = 0xf9f5e9
function aircraft(p) {
  if (p.delta) return solace()
  if (p.heavy) return atlas(p)
  if (p.trainer) return vale(p)
  if (p.twin) return kestrel(p)
  if (p.id === 3) return swift(p)
  if (p.amphibian) return tern(p)
  const jet = p.id === 1,
    acro = p.id === 2,
    L = p.length,
    S = p.span / 2,
    H = p.height
  const body = new T.Group(),
    gear = new T.Group(),
    inside = new T.Group(),
    prop = new T.Group()
  const ailerons = [],
    flaps = []
  body.add(gear, inside, prop)
  const color = jet ? 0x134277 : acro ? 0xd22822 : 0xe24b1f
  const y = jet ? 5.4 : acro ? 1.06 : 1.18
  const w = jet ? 3.24 : acro ? 0.4 : 0.61
  const nose = -L / 2,
    tail = L / 2
  loft(
    body,
    jet
      ? [
          [nose, 0.04, 0.04, 5],
          [-36, 2, 2, 5.2],
          [-32, 3, 3.8, 6],
          [-26, w, 4.25, 6.4],
          [-13, w, 4.25, 6.4],
          [-7, w, 3.2, y],
          [19, w, 3.2, y],
          [29, 2.3, 2.2, 6.4],
          [tail, 0.08, 0.08, 7.6],
        ]
      : [
          [nose + 0.18, 0.18, 0.18, y],
          [nose + 0.56, w * 0.85, 0.44, y],
          [-1.3, w, 0.53, y],
          [0.8, w, 0.54, y],
          [tail - 0.6, 0.16, 0.18, y + 0.17],
          [tail, 0.03, 0.03, y + 0.21],
        ],
    acro ? color : ivory,
  )
  const canopy = oval(
    body,
    glass,
    0,
    jet ? 8.35 : y + 0.42,
    jet ? -32 : -0.27,
    w * 0.98,
    jet ? 1.04 : 0.61,
    jet ? 2.45 : 1.34,
  )
  const roof =
    jet || acro ? null : oval(body, ivory, 0, y + 0.96, -0.22, w, 0.095, 1.03)
  if (!jet) {
    for (let z of [-1.05, 0.3, 0.85])
      rod(body, [-w * 0.88, y + 0.48, z], [w * 0.88, y + 0.48, z], 0.034, ink)
    prop.position.set(0, y, nose + 0.14)
    for (let i = 0; i < (acro ? 3 : 2); i++) {
      const blade = oval(prop, ink, 0, 0, 0, 0.068, 0.93, 0.034)
      blade.rotation.z = (i * Math.PI) / (acro ? 3 : 2)
    }
    oval(body, ivory, 0, y, nose + 0.15, 0.18, 0.18, 0.15)
  }
  const wy = jet ? 4 : acro ? 1 : 2.14
  for (let side of [-1, 1]) {
    const b = jet ? -12 : acro ? -1.1 : -1.28,
      sweep = jet ? 21 : acro ? 0.48 : 0.19,
      chord = jet ? 15 : 1.64,
      end = jet ? 2.6 : acro ? 0.73 : 1.13,
      rise = jet ? 3 : acro ? 0.06 : 0.2
    wing(
      body,
      side,
      0,
      S,
      b,
      sweep,
      chord,
      end,
      wy,
      rise,
      jet ? 0.94 : 0.12,
      acro ? ivory : 0xe4e8e7,
    )
    const tip = wing(
      body,
      side,
      S * 0.86,
      S,
      b + sweep * 0.86,
      sweep * 0.14,
      end + (chord - end) * 0.14,
      end,
      wy + rise * 0.86,
      rise * 0.14,
      jet ? 0.42 : 0.075,
      color,
    )
    const light = oval(
      body,
      new T.MeshBasicMaterial({ color: side < 0 ? 0xff3821 : 0x00ffab }),
      side * (S - 0.05),
      wy + rise,
      b + sweep + 0.2,
      0.05,
      0.055,
      0.12,
    )
    const aft = b + sweep + end
    for (const [arr, from, to] of [
      [ailerons, 0.62, 0.95],
      [flaps, 0.16, 0.6],
    ]) {
      if (acro && arr === flaps) continue
      const mid = (from + to) / 2,
        dz = aft - b - chord
      const a = box(
        body,
        arr === flaps ? 0xa6b4b8 : color,
        side * S * mid,
        wy + rise * mid,
        b + chord + dz * mid,
        (to - from) * Math.hypot(S, dz),
        jet ? 0.15 : 0.045,
        jet ? 1.15 : 0.23,
      )
      a.rotation.order = 'YZX'
      a.rotation.y = -side * Math.atan2(dz, S)
      arr.push(a)
    }
    if (!jet && !acro)
      rod(
        body,
        [side * 0.47, 0.92, -0.32],
        [side * 3.42, 2.27, -0.52],
        0.048,
        ivory,
      )
    wing(
      body,
      side,
      0,
      jet ? 11 : S * 0.34,
      tail - (jet ? 11 : 1.48),
      jet ? 6 : 0.53,
      jet ? 8 : 1.23,
      jet ? 3 : 0.56,
      jet ? 7.5 : y + 0.2,
      jet ? 1.2 : 0.02,
      jet ? 0.42 : 0.075,
      color,
    )
    const mainZ = jet ? 2 : acro ? -0.84 : 0.34,
      track = jet ? 4.6 : 1.14
    rod(
      gear,
      [side * w * 0.52, y - 0.18, mainZ],
      [side * track, jet ? 0.65 : 0.2, mainZ],
      jet ? 0.24 : 0.055,
      0xc6cace,
    )
    for (let j = 0; j < (jet ? 3 : 1); j++) {
      oval(
        gear,
        0x172028,
        side * track,
        jet ? 0.64 : 0.2,
        mainZ + j * 1.32,
        jet ? 0.54 : 0.095,
        jet ? 0.64 : 0.2,
        jet ? 0.64 : 0.2,
      )
    }
    if (jet) {
      for (let x of [11, 21]) {
        const z = -15 + x * 0.51
        box(body, 0x9da9ac, side * x, 3.75, z + 1, 0.65, 3, 4.4)
        const nacelle = loft(
          body,
          [
            [-3, 1.44, 1.44, 0],
            [-2, 1.6, 1.6, 0],
            [1, 1.44, 1.44, 0],
            [3, 0.85, 0.85, 0],
          ],
          ivory,
        )
        nacelle.position.set(side * x, 2.65 + x * 0.055, z)
        for (let dir of [-1, 1])
          oval(
            body,
            ink,
            side * x,
            nacelle.position.y,
            z + dir * 2.98,
            dir === 1 ? 0.85 : 1.4,
            dir === 1 ? 0.85 : 1.4,
            0.12,
          )
      }
      for (let i = 0; i < 51; i++)
        oval(body, ink, side * w, 6, -27 + i * 0.91, 0.075, 0.24, 0.16)
      for (let i = 0; i < 15; i++)
        oval(body, ink, side * 2.6, 8.9, -26 + i * 0.96, 0.15, 0.23, 0.16)
    } else {
      rod(
        body,
        [side * w * 0.94, y + 0.25, -1.28],
        [side * 0.16, y + 0.24, tail - 0.6],
        0.047,
        acro ? ivory : ink,
      )
      rod(
        body,
        [side * w * 0.94, y + 0.48, 0.26],
        [side * w * 0.78, y + 0.95, 0.26],
        0.03,
        ivory,
      )
    }
  }
  const frontZ = acro ? tail - 0.63 : jet ? -26 : -2.38
  rod(
    gear,
    [0, acro ? y + 0.15 : y, frontZ],
    [0, 0.19, frontZ],
    jet ? 0.22 : 0.046,
    0xbbc8cc,
  )
  const wheel = jet ? 0.55 : acro ? 0.11 : 0.18
  oval(gear, ink, 0, wheel, frontZ, wheel * 0.63, wheel, wheel)
  const fin = new T.Shape(),
    base = jet ? 7.2 : y + 0.19
  fin.moveTo(tail - (jet ? 12 : 1.65), base)
  fin.lineTo(tail - (jet ? 4 : 0.57), H)
  fin.lineTo(tail - (jet ? 1 : 0.12), H)
  fin.lineTo(tail, base)
  const rudder = shape(
    body,
    new T.ExtrudeGeometry(fin, {
      depth: jet ? 0.48 : 0.085,
      bevelEnabled: false,
    }),
    color,
    jet ? 0.24 : 0.0425,
    0,
    0,
    1,
    1,
    1,
  )
  rudder.rotation.y = -Math.PI / 2
  // Interior cutaway with seats, instrument binnacle and sidewalls.
  const rows = jet ? 28 : 2
  const depth = jet ? 46 : 2.98,
    top = jet ? 7.25 : y + 1.11,
    baseY = jet ? 4.76 : y - 0.22
  const centerZ = jet ? -3.5 : 0
  box(inside, 0x344452, 0, baseY, centerZ, w * 2, 0.07, depth)
  box(inside, 0xe3ded1, 0, top, centerZ, w * 2, 0.07, depth)
  for (let side of [-1, 1]) {
    const wall = side * w * 0.98
    const sill = jet ? 5.74 : y + 0.41,
      lintel = jet ? 6.38 : y + 0.99
    box(
      inside,
      0xb8b6ae,
      wall,
      (sill + baseY) / 2,
      centerZ,
      0.06,
      sill - baseY,
      depth,
    )
    box(
      inside,
      ivory,
      wall,
      (top + lintel) / 2,
      centerZ,
      0.06,
      top - lintel,
      depth,
    )
    for (let i = 0; i <= (jet ? 50 : 3); i++) {
      box(
        inside,
        ivory,
        wall,
        (sill + lintel) / 2,
        centerZ - depth / 2 + (i * depth) / (jet ? 50 : 3),
        0.06,
        lintel - sill,
        jet ? 0.56 : 0.08,
      )
    }
    if (jet) {
      box(inside, 0xd3cebf, side * 2.43, 6.93, centerZ, 1.52, 0.54, depth)
      box(
        inside,
        new T.MeshBasicMaterial({ color: 0xffefd5 }),
        side * 1.51,
        7.17,
        centerZ,
        0.16,
        0.08,
        depth,
      )
      for (let i = 0; i < 32; i++)
        box(
          inside,
          0x918c82,
          side * 1.66,
          6.94,
          -26 + i * 1.44,
          0.03,
          0.52,
          0.025,
        )
    }
  }
  if (jet) box(inside, 0x66798b, 0, 6, -26.4, 6.4, 2.6, 0.14)
  else {
    for (let side of [-1, 1])
      rod(
        inside,
        [side * w * 0.9, y + 0.39, -1.46],
        [side * w * 0.79, top, -1.4],
        0.035,
        ink,
      )
    box(inside, ink, 0, y + 0.29, -1.44, w * 2, 0.64, 0.14)
    for (let i = -2; i <= 2; i++)
      oval(
        inside,
        0x91abb2,
        i * w * 0.32,
        y + 0.46,
        -1.36,
        w * 0.13,
        w * 0.13,
        0.015,
      )
  }
  for (let row = 0; row < rows; row++)
    for (let x of jet ? [-2, -1, 1, 2] : acro ? [0] : [-0.29, 0.29]) {
      const z = jet ? -25 + row * 1.55 : row * 0.87 - 0.65,
        sy = jet ? 5.13 : y + 0.04
      box(inside, ink, x, sy, z, jet ? 0.81 : 0.4, 0.12, jet ? 0.85 : 0.43)
      box(
        inside,
        0x466377,
        x,
        sy + 0.34,
        z + 0.22,
        jet ? 0.81 : 0.4,
        0.7,
        0.12,
      ).rotation.x = 0.12
      box(
        inside,
        0xd6a87d,
        x,
        sy + 0.67,
        z + 0.25,
        jet ? 0.69 : 0.34,
        0.12,
        0.14,
      )
    }

  // Three occupied seats on the shuttle, with the left front seat open.
  const passengers = p.id === 0 ? new T.Group() : null
  if (passengers) {
    inside.add(passengers)
    for (const [x, z, shirt, skin, hair] of [
      [0.29, -0.65, 0x2f8c90, 0xb26e50, 0x222529],
      [-0.29, 0.22, 0xd58633, 0xe5ac80, 0x653b28],
      [0.29, 0.22, 0x32567a, 0x8d553f, 0x251e22],
    ]) {
      oval(passengers, shirt, x, y + 0.39, z, 0.197, 0.31, 0.13)
      oval(passengers, skin, x, y + 0.8, z - 0.025, 0.122, 0.15, 0.124)
      oval(passengers, hair, x, y + 0.866, z, 0.13, 0.11, 0.13)
      for (const side of [-1, 1]) {
        oval(
          passengers,
          ink,
          x + 0.09 * side,
          y + 0.15,
          z - 0.14,
          0.085,
          0.075,
          0.2,
        )
        oval(
          passengers,
          shirt,
          x + 0.17 * side,
          y + 0.44,
          z - 0.04,
          0.061,
          0.172,
          0.073,
        )
        oval(
          passengers,
          skin,
          x + 0.15 * side,
          y + 0.28,
          z - 0.13,
          0.052,
          0.06,
          0.14,
        )
        oval(
          passengers,
          ink,
          x + 0.123 * side,
          y + 0.79,
          z - 0.018,
          0.033,
          0.071,
          0.063,
        )
      }
    }
  }
  const pilot = new T.Group()
  pilot.position.set(
    jet ? -0.55 : acro ? 0 : -0.22,
    jet ? 8.8 : y + 0.83,
    jet ? -32 : -0.35,
  )
  body.add(pilot)
  const frame = jet ? 0x3e3934 : acro ? 0x241b1d : 0x454641
  if (!jet) {
    // Keep the pilot's forward view clear over the painted engine cowling.
    oval(
      pilot,
      acro ? color : ivory,
      acro ? 0 : 0.22,
      -0.74,
      -1.94,
      acro ? 0.43 : 0.59,
      0.39,
      1.23,
    )
    for (const side of [-1, 1]) {
      rod(
        pilot,
        [side * 0.52, -0.31, -0.68],
        [side * 0.47, 0.44, -0.52],
        acro ? 0.014 : 0.03,
        frame,
      )
      rod(
        pilot,
        [side * 0.51, -0.28, -0.66],
        [side * 0.54, -0.3, 0.67],
        0.035,
        ink,
      )
      if (!acro) {
        rod(
          pilot,
          [side * 0.52, -0.26, -0.18],
          [side * 2.2, 0.26, -0.23],
          0.037,
          ivory,
        )
        box(pilot, ivory, side * 1.6, 0.38, 0.15, 2.35, 0.1, 1.15)
      }
    }
    if (!acro) box(pilot, frame, 0, 0.43, -0.12, 1.05, 0.06, 1.1)
  } else {
    for (const side of [-1, 1]) {
      rod(
        pilot,
        [side * 1.1, -0.69, -1.37],
        [side * 0.83, 0.61, -0.95],
        0.083,
        frame,
      )
      rod(
        pilot,
        [side * 1.1, -0.61, -1.37],
        [side * 1.33, -0.57, 0.28],
        0.065,
        frame,
      )
      rod(
        pilot,
        [side * 1.14, 0.58, -0.95],
        [side * 0.28, 0.55, -1.18],
        0.072,
        frame,
      )
    }
    box(pilot, frame, 0, 0.57, -1.06, 1.7, 0.14, 0.31)
    // Wipers parked against the lower edge of the windscreen.
    for (const side of [-1, 1]) {
      rod(
        pilot,
        [side * 0.92, -0.44, -1.54],
        [side * 0.51, -0.34, -1.74],
        0.016,
        ink,
      )
      rod(
        pilot,
        [side * 0.84, -0.35, -1.73],
        [side * 0.16, -0.33, -1.75],
        0.018,
        ink,
      )
    }
  }
  const spoilers = []
  if (jet)
    for (const side of [-1, 1]) {
      const hinge = new T.Group()
      hinge.position.set(side * 13, 5.9, 3.8)
      hinge.rotation.y = -side * 0.25
      box(hinge, 0x8c9ea3, 0, 0, 0.72, 8, 0.08, 1.44)
      body.add(hinge)
      spoilers.push(hinge)
    }
  body.userData = {
    pilot,
    passengers,
    spoilers,
    gear,
    prop,
    ailerons,
    flaps,
    canopy,
    roof,
    inside,
    jet,
    y,
  }
  scene.add(body)
  return body
}
const models = fleet.map(aircraft)
