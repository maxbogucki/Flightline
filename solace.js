// Solace D2. A fictional twin-engine civil research aircraft. Metres.
function solace() {
  const body = new T.Group(),
    pilot = new T.Group(),
    gear = new T.Group(),
    inside = new T.Group(),
    prop = new T.Group()
  const ailerons = [],
    flaps = [],
    spoilers = [],
    violet = 0x433087,
    lime = 0xbded42,
    carbon = 0x17203b,
    aluminium = 0xaac1cb
  body.add(pilot, inside, gear)
  loft(
    body,
    [
      [-12.5, 0.025, 0.025, 1.9],
      [-8, 0.46, 0.52, 1.96],
      [-5.7, 0.88, 0.92, 2.02],
      [-3, 1.03, 1, 2.03],
      [3, 1.11, 1, 2.07],
      [8, 1, 0.86, 2.14],
      [11.7, 0.32, 0.33, 2.3],
      [12.5, 0.03, 0.03, 2.38],
    ],
    ivory,
  )
  loft(
    body,
    [
      [-11, 0.13, 0.17, 1.86],
      [-6, 0.79, 0.63, 1.68],
      [-3, 0.99, 0.75, 1.72],
      [6, 1.1, 0.65, 1.72],
      [11, 0.32, 0.24, 2.08],
    ],
    violet,
  )
  oval(body, glass, 0, 2.66, -4.95, 0.78, 0.84, 2.48)
  oval(body, ivory, 0, 2.76, -2.9, 0.69, 0.57, 1.53)
  const fin = new T.Shape()
  fin.moveTo(2, 2.6)
  fin.lineTo(9.1, 5.75)
  fin.lineTo(10.85, 5.75)
  fin.lineTo(11, 2.35)
  shape(
    body,
    new T.ExtrudeGeometry(fin, { depth: 0.24, bevelEnabled: false }),
    violet,
    0.12,
    0,
    0,
    1,
    1,
    1,
  ).rotation.y = -Math.PI / 2
  box(body, lime, 0, 5.23, 9.47, 0.26, 0.29, 2.74)
  for (const side of [-1, 1]) {
    // Cranked delta with a long root fillet and contrasting tip bands.
    wing(body, side, 0.45, 3, -5.8, 6.55, 14, 7.55, 1.93, 0.09, 0.43, ivory)
    wing(body, side, 3, 7, 0.75, 5.68, 7.55, 2, 2.02, 0.14, 0.24, violet)
    wing(body, side, 6.15, 7, 5.21, 1.22, 3.21, 2, 2.14, 0.02, 0.17, lime)
    rod(body, [side * 1.1, 2.34, -3.7], [side * 6.94, 2.22, 6.55], 0.08, lime)
    for (const [group, x, y, z, w, c] of [
      [ailerons, 5.5, 2.17, 8.17, 2.76, lime],
      [flaps, 3.14, 2, 8.05, 1.8, aluminium],
      [spoilers, 3.95, 2.27, 5.85, 1.78, carbon],
    ]) {
      const part = new T.Group()
      part.position.set(x * side, y, z)
      box(part, c, 0, 0, 0.36, w, 0.1, 0.72)
      group.push(part)
      body.add(part)
    }
    const pod = new T.Group()
    body.add(pod)
    pod.position.set(side * 1.42, 1.53, 0)
    loft(
      pod,
      [
        [0.42, 0.51, 0.5, 0],
        [1.36, 0.71, 0.63, 0],
        [6, 0.72, 0.66, 0],
        [9.21, 0.62, 0.62, 0],
      ],
      violet,
    )
    oval(pod, carbon, 0, 0, 0.45, 0.5, 0.49, 0.1)
    for (const [z, r, c] of [
      [9.2, 0.56, aluminium],
      [9.4, 0.46, carbon],
    ]) {
      shape(pod, new T.TorusGeometry(r, 0.105, 8, 30), c, 0, 0, z, 1, 1, 1)
    }
    oval(pod, 0x251c34, 0, 0, 9.38, 0.45, 0.45, 0.05)
    const hot = oval(
      pod,
      new T.MeshBasicMaterial({ color: 0x89edff }),
      0,
      0,
      9.44,
      0.32,
      0.32,
      0.04,
    )
    hot.name = 'core' + side
    rod(
      gear,
      [side * 1.42, 1.4, 3.3],
      [side * 2.03, 0.45, 3.6],
      0.11,
      aluminium,
    )
    for (const z of [3.3, 4.16])
      oval(gear, carbon, side * 2.03, 0.42, z, 0.29, 0.42, 0.42)
  }
  rod(gear, [0, 1.74, -5.9], [0, 0.32, -5.9], 0.09, aluminium)
  oval(gear, carbon, 0, 0.33, -5.9, 0.2, 0.33, 0.33)
  // The observer station carries a live copy of the front deck.
  for (const station of [pilot, inside]) {
    box(station, carbon, 0, -0.6, -0.99, 2, 0.42, 0.43)
    for (const side of [-1, 1]) {
      rod(
        station,
        [side * 0.83, -0.52, -0.81],
        [side * 0.49, 0.49, -1.05],
        0.042,
        carbon,
      )
      rod(
        station,
        [side * 0.78, -0.35, -0.92],
        [side * 0.64, 0.07, -0.99],
        0.009,
        lime,
      )
      box(station, carbon, side * 0.73, -0.46, -0.11, 0.35, 0.27, 1.54)
      for (let j = 0; j < 6; j++)
        box(
          station,
          j % 2 ? lime : aluminium,
          side * 0.65,
          -0.31,
          -0.6 + j * 0.11,
          0.068,
          0.03,
          0.054,
        )
    }
    box(station, carbon, 0, 0.5, -1.05, 1.02, 0.09, 0.11)
  }
  pilot.position.set(0, 3.12, -5.85)
  inside.position.set(0, 3.19, -4.26)
  const [ctx, map] = textureCanvas(1000, 300)
  map.colorSpace = T.SRGBColorSpace
  shape(
    inside,
    new T.PlaneGeometry(1.2, 0.36),
    new T.MeshBasicMaterial({ map }),
    0,
    -0.359,
    -0.75,
    1,
    1,
    1,
  )
  body.userData = {
    pilot,
    inside,
    gear,
    prop,
    ailerons,
    flaps,
    spoilers,
    y: 2.1,
    jet: false,
    cores: [body.getObjectByName('core1'), body.getObjectByName('core-1')],
    rearEye: inside.position.clone(),
    rearPitch: 0.28,
    repeaters(source) {
      ctx.drawImage(source, 0, 0, 1000, 300)
      map.needsUpdate = true
    },
  }
  scene.add(body)
  return body
}
