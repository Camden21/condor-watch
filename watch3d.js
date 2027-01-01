// watch3d.js - the watch in 3D, to turn all the way around.
// Built from the same shapes, sizes and colors as the drawing in dial.js, in millimeters.
// x is toward 3 o'clock, y toward 12, z out of the dial. The case is 9.85 mm thick, from -4.925 to 4.925.
// The dial and the strap's pattern are the drawing itself, used as pictures on the 3D parts.
(function setUpWatch3d() {
  const section = document.getElementById('turn'), stage = document.getElementById('turnStage'), says = document.getElementById('turnSays');
  const TOP = 4.925, BEZEL = 2.6, DIAL = 2.95, BACK = -3.95;
  const VIEWS = { front: [0, 0], angle: [-0.62, 0.3], crown: [-Math.PI / 2, 0], clasp: [Math.PI - 0.35, 0.12], back: [Math.PI, 0] };
  let T, renderer, scene, camera, turner, watch3d, shown = '', visible = false, frame = 0;
  let bare = false, size = 1, zoom = 1, yaw = -0.62, pitch = 0.3, goal = null, speed = 0, spin = false, drag = null, wait = 0;

  // ---- shapes

  const svgPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  function outline(d, count = 360) { // points along a path, 12 o'clock up
    svgPath.setAttribute('d', d);
    const long = svgPath.getTotalLength();
    return Array.from({ length: count }, (_, i) => { const p = svgPath.getPointAtLength(long * i / count); return [p.x, -p.y]; });
  }
  const flip = (points) => points.map(([x, y]) => [x, -y]);
  // The same outline as one point for every degree, so two different outlines can be joined.
  function byAngle(points) {
    const out = [];
    for (let i = 0; i < 360; i++) {
      const a = (i + 0.01) * Math.PI / 180, dx = Math.sin(a), dy = Math.cos(a);
      let far = 0;
      for (let k = 0; k < points.length; k++) {
        const [ax, ay] = points[k], [bx, by] = points[(k + 1) % points.length];
        const ex = bx - ax, ey = by - ay, det = ex * dy - ey * dx;
        if (Math.abs(det) < 1e-9) continue;
        const t = (ex * ay - ey * ax) / det, u = (dx * ay - dy * ax) / det;
        if (t > far && u >= -1e-6 && u <= 1 + 1e-6) far = t;
      }
      out.push([dx * far, dy * far]);
    }
    return out;
  }
  const scaled = (points, k, m = k) => points.map(([x, y]) => [x * k, y * m]);
  const circle = (r, count = 120) => Array.from({ length: count }, (_, i) => { const [x, y] = polar(i * 360 / count, r); return [x, -y]; });

  // Joins a stack of outlines (lists of [x, y, z] of the same length) into a surface. Edges sharper
  // than about 30 degrees stay crisp.
  function loft(rings, { closed = true, uv, keep } = {}) {
    if (!keep) { // which way around the outline runs decides which side is out
      let volume = 0;
      const c = closed ? 0 : 1;
      for (let r = 0; r < rings.length - 1; r++) {
        for (let i = 0; i < rings[0].length - c; i++) {
          const [a, b, d] = [rings[r][i], rings[r + 1][i], rings[r + 1][(i + 1) % rings[0].length]];
          volume += a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
        }
      }
      if (volume < 0) rings = rings.slice().reverse();
    }
    const n = rings[0].length, wide = closed ? n : n - 1, faces = [], at = new Map();
    const V = (r, i) => rings[r][i % n];
    const add = (...p) => {
      const [a, b, c] = p, u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], size = Math.hypot(...m);
      if (size < 1e-9) return;
      const face = { p, n: m.map((k) => k / size), size };
      faces.push(face);
      face.keys = p.map((q) => `${Math.round(q[0] * 500)},${Math.round(q[1] * 500)},${Math.round(q[2] * 500)}`);
      for (const key of face.keys) at.has(key) ? at.get(key).push(face) : at.set(key, [face]);
    };
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < wide; i++) {
        add(V(r, i), V(r + 1, i), V(r + 1, i + 1));
        add(V(r, i), V(r + 1, i + 1), V(r, i + 1));
      }
    }
    const spots = [], normals = [], uvs = [];
    for (const face of faces) {
      face.p.forEach((q, k) => {
        const sum = [0, 0, 0];
        for (const other of at.get(face.keys[k])) {
          if (face.n[0] * other.n[0] + face.n[1] * other.n[1] + face.n[2] * other.n[2] > 0.86) for (let j = 0; j < 3; j++) sum[j] += other.n[j] * other.size;
        }
        const size = Math.hypot(...sum) || 1;
        spots.push(...q);
        normals.push(...sum.map((v) => v / size));
        uvs.push(...(uv ? uv(q) : [q[0] / 40 + 0.5, q[1] / 40 + 0.5]));
      });
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(spots), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(normals), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uvs), 2));
    return g;
  }
  const level = (points, z) => points.map(([x, y]) => [x, y, z]);
  const shapeOf = (points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  function flat(points, z, size = 34) { // a flat piece with the picture laid straight onto it
    const g = new T.ShapeGeometry(shapeOf(points)), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / size + 0.5, p.getY(i) / size + 0.5); p.setZ(i, z); }
    return g;
  }
  // A block with slightly rounded edges
  function block(w, h, d, edge = 0.3, corner = 0.5) {
    const x = w / 2 - edge, y = h / 2 - edge, c = Math.min(corner, x, y), s = new T.Shape();
    s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c); s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y);
    s.lineTo(-x + c, y); s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
    const g = new T.ExtrudeGeometry(s, { depth: d - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -d / 2 + edge);
    return g;
  }

  // ---- materials

  const plain = document.createElement('canvas').getContext('2d');
  const color = (css) => { plain.fillStyle = css; return new T.Color(plain.fillStyle); };
  const grains = {};
  function grain(kind) { // fine brushing, or the sandy surface of printed nylon
    if (grains[kind]) return grains[kind];
    const c = document.createElement('canvas'), size = c.width = c.height = 512, ctx = c.getContext('2d'), data = ctx.createImageData(size, size);
    const lines = Array.from({ length: size }, () => Math.random());
    for (let i = 0; i < size * size; i++) {
      const v = kind === 'brushed' ? 150 + 80 * lines[i % size] + 25 * Math.random() : 110 + 110 * Math.random();
      data.data.set([v, v, v, 255], i * 4);
    }
    ctx.putImageData(data, 0, 0);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    t.repeat.set(3, 3);
    return (grains[kind] = t);
  }
  function metal(tone = STEEL, polished) {
    return new T.MeshPhysicalMaterial({ color: color(tone(polished ? 80 : 68)), metalness: 1, roughness: polished ? 0.14 : 0.5, ...(polished ? {} : { roughnessMap: grain('brushed'), bumpMap: grain('brushed'), bumpScale: 0.25 }) });
  }
  const matte = (css, roughness = 0.85, sandy) => new T.MeshPhysicalMaterial({ color: color(css), roughness, ...(sandy ? { bumpMap: grain('sandy'), bumpScale: 0.5 } : {}) });
  // m is a line of CASES or BEZELS in dial.js
  function materialFor(m, key) {
    if (m.tone === STEEL) return metal();
    const css = m.raised ? m.raised[0] : m.tone(72);
    if (m.raised) return matte(css, 0.6, true);
    if (m.ceramic) return new T.MeshPhysicalMaterial({ color: color(m.tone(66)), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 });
    if (m.rubber) return matte(css, 0.95);
    return matte(css, /Resin/.test(key) ? 0.38 : 0.82, !/Resin/.test(key));
  }

  // ---- pictures of the flat parts

  async function picture(svg, [x, y, w, h], pixels) {
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${pixels}" height="${Math.round(pixels * h / w)}">${svg}</svg>`);
    await image.decode();
    const c = document.createElement('canvas');
    c.width = pixels; c.height = Math.round(pixels * h / w);
    c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  function dialArt(look) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    useSerifNumerals(look.style === 'roman');
    buildWatch(svg, look); // for the gradients
    const defs = new XMLSerializer().serializeToString(svg.querySelector('defs'));
    return defs + (SHAPES[look.shape].barrel ? barrelDialSvg(look) : dialSvg(look)) + windowGhost();
  }
  const STRAP_LONG = 84;
  function strapArt(look, width) {
    const straight = { start: 0, width, taper: 0 }, kind = STRAPS[look.strap];
    strapEnd = STRAP_LONG;
    try {
      const art = kind.leather ? leatherSvg(straight, kind) : rubberSvg(straight, kind.rubber || DIALS[look.dial].strap, kind.smooth);
      return `<defs><linearGradient id="strapShade"><stop stop-opacity="0"/></linearGradient><clipPath id="strapClip"><path d="${strapPath(straight)}"/></clipPath></defs>${art}`;
    } finally { strapEnd = 42; }
  }

  // ---- the watch

  async function make(look) {
    const g = new T.Group(), shape = SHAPES[look.shape], caseLook = CASES[look.case], ringLook = bezelMaterial(look);
    const add = (geometry, material, z = 0, parent = g) => { const m = new T.Mesh(geometry, material); m.position.z = z; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
    const caseMaterial = materialFor(caseLook, look.case), ringMaterial = ringLook === caseLook ? caseMaterial : materialFor(ringLook, look.bezel);
    const shiny = metal(STEEL, true), steel = metal(), dark = matte('#1a1c1e', 0.7);
    const [dialPicture, strapPicture] = await Promise.all([picture(dialArt(look), [-17, -17, 34, 34], 1536),
      look.strap === 'bracelet' ? null : picture(strapArt(look, shape.strap.width), [-shape.strap.width / 2, 0, shape.strap.width, STRAP_LONG], 420)]);

    // The ends of the case curve down toward the wrist, except where a flat bezel plate covers them.
    const droop = shape.seam ? 0.052 : shape.lugs ? 0.045 : shape.barrel ? 0 : shape.inserts ? 0.03 : 0.04, from = shape.seam ? 13.5 : shape.inserts ? 14 : 13;
    const drop = (y) => droop * Math.max(0, Math.abs(y) - from) ** 2;
    const bent = (points, z) => points.map(([x, y]) => [x, y, z - drop(y) * (z > 0 ? 1 : 0.4)]);
    const body = outline(shape.path, 400);
    add(loft([[0, BACK], [0.5, BACK], [0.84, BACK], [0.93, BACK + 0.25], [0.985, BACK + 1.3], [1, BACK + 2.2], [1, BEZEL - 0.9], [0.992, BEZEL - 0.35], [0.965, BEZEL], [0.92, BEZEL], [0.86, BEZEL], [0.8, BEZEL], [0.5, BEZEL], [0, BEZEL]]
      .map(([k, z]) => bent(scaled(body, k), z))), caseMaterial);

    // Bezel: an outline at each height, from the case up, over the top and down to the dial
    const window = shape.barrel && flip(outline(allSides(shape.barrel.opening)).map(([x, y]) => [x, -y]));
    const inside = byAngle(shape.barrel ? window : circle(ringLook.raised ? WIDE.inner : 16.35));
    const outside = (r) => byAngle(shape.barrel ? scaled(body, r / WATCH.bezelOuter * 0.985) : ringLook.raised ? circle(r) : flip(shape.bezel(r)));
    const top = TOP - 0.25;
    add(loft([level(scaled(outside(WATCH.bezelOuter), 0.99), 0.4), level(outside(WATCH.bezelOuter), BEZEL + 0.1), level(outside(WATCH.bezelOuter), BEZEL + 1), level(outside(WATCH.bezelFlat), top),
      level(scaled(inside, 1.012), top), level(inside, top - 0.12), level(scaled(inside, 0.99), DIAL - 0.1)]), ringMaterial);
    const marks = ringLook.raised ? (shape.barrel ? plateMarksSvg(shape.barrel, ringLook) : holeMarksSvg({ bright: ringLook.raised[1], deep: ringLook.raised[2] }))
      : shape.barrel && shape.barrel.plate ? plateMarksSvg(shape.barrel, ringLook) : '';
    if (marks) {
      const art = await picture(marks, [-22, -22, 44, 44], 2048);
      const m = add(flat([[-22, -22], [22, -22], [22, 22], [-22, 22]], top + 0.02, 44), new T.MeshStandardMaterial({ map: art, transparent: true, roughness: 0.3, metalness: 0.3 }));
      m.castShadow = false;
    }
    const button = (x, y, r, z, material, high = 0.5) => { const m = add(new T.CylinderGeometry(r, r, high, 40), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; };
    if (shape.barrel) {
      const [sx, sy] = shape.barrel.screws;
      for (const [x, y, turn] of [[1, 1, 20], [1, -1, 57], [-1, -1, 94], [-1, 1, 131]]) {
        button(x * sx, y * sy, 0.88, top - 0.13, shiny);
        for (const quarter of shape.barrel.plate ? [0] : [0, 90]) {
          const slot = add(new T.BoxGeometry(1.3, 0.2, 0.06), dark);
          slot.position.set(x * sx, y * sy, top + 0.11);
          slot.rotation.z = (shape.barrel.plate ? 0 : turn + quarter) * Math.PI / 180;
        }
      }
    }
    if (shape.inserts) {
      for (const y of [-18.1, 18.1]) { button(0, y, 1.1, top, shiny, 0.3); button(0, y, 0.72, top + 0.1, matte(DIALS[look.dial].accent || DIALS[look.dial].print, 0.25), 0.3); }
    }

    // Dial, hands and crystal
    const dialShape = shape.barrel ? scaled(window, 1.02) : circle(16.5);
    add(flat(dialShape, DIAL), new T.MeshPhysicalMaterial({ map: dialPicture, roughness: 0.6, metalness: 0.05 })).castShadow = false;
    const size = shape.dialScale || 1, slim = look.style === 'roman' ? 0.8 : 1, tone = handTone(look);
    const hand = (length, width, angle, z) => {
      const { half, lume } = HANDS[look.hands], w = width / 2, arm = new T.Group(), widest = Math.max(...half(1, length, w).map(([x]) => Math.abs(x)));
      const handMetal = new T.MeshPhysicalMaterial({ color: color(tone(tone === STEEL || tone === GOLD ? 84 : 74)), metalness: tone === STEEL || tone === GOLD ? 1 : 0.75, roughness: 0.2, side: T.DoubleSide });
      for (const s of [-1, 1]) {
        const piece = new T.ShapeGeometry(shapeOf(flip(half(s, length, w)))), p = piece.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 * (1 - Math.abs(p.getX(i)) / widest)); // a ridge down the middle
        piece.computeVertexNormals();
        add(piece, handMetal, 0, arm);
      }
      const glow = lume(length, w);
      if (glow) add(new T.ShapeGeometry(shapeOf(flip(glow))), matte(LUME, 0.8), 0.18, arm);
      arm.position.z = z;
      arm.rotation.z = -angle * Math.PI / 180;
      g.add(arm);
    };
    hand(WATCH.hourHand * size, 1.7 * slim, 304.5, DIAL + 0.45);
    hand(WATCH.minuteHand * size, 1.25 * slim, 54, DIAL + 0.8);
    button(0, 0, 0.95, DIAL + 0.75, tone === STEEL ? shiny : matte(tone(70), 0.25), 0.7);
    const glass = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.02, transparent: true, opacity: 0.07, depthWrite: false });
    const crystal = add(flat(shape.barrel ? scaled(window, 0.995) : circle((ringLook.raised ? WIDE.inner : 16.35) - 0.05), top + 0.02), glass);
    crystal.castShadow = false;
    crystal.renderOrder = 2;

    // Crown and pushers
    const out = shape.crownOut || 0, mid = -0.5;
    const knob = (length, r, x, material, flutes) => {
      const ringAt = (k, along) => Array.from({ length: 160 }, (_, i) => { const a = -i * Math.PI / 80, rr = (flutes ? r - (i % 4 > 1 ? 0.16 : 0) : r) * k; return [along, rr * Math.cos(a), rr * Math.sin(a)]; });
      return add(loft([[0, 0], [0.93, 0], [1, 0.2], [1, length - 0.25], [0.9, length], [0, length]].map(([k, l]) => ringAt(k, x + l))), material);
    };
    knob(2.5, 2.6, 20.4 + out, shiny, true).position.z = mid;
    knob(2, 1, 18.9 + out, steel).position.z = mid;
    for (const angle of [31, -31]) {
      const arm = new T.Group();
      for (const [length, r, x, material] of [[3.2, 1.55, shape.pusher - 0.5, shiny], ...(angle > 0 && tipColor(look) ? [[0.6, 1.57, shape.pusher + 2.15, matte(tipColor(look), 0.35)]] : [])]) arm.add(knob(length, r, x, material));
      arm.position.z = mid;
      arm.rotation.z = angle * Math.PI / 180;
      g.add(arm);
    }

    // What holds the strap
    if (shape.lugs) {
      const piece = [[9.9, 12], [9.9, 22.8], [10.9, 23.4], [11.6, 23.3], [12.5, 22.4], [12.9, 21.4], [17.6, 9.5]];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const s = shapeOf(piece.map(([x, y]) => [sx * x, sy * y]));
        const lug = new T.ExtrudeGeometry(s, { depth: 4.2, bevelThickness: 0.5, bevelSize: 0.35, bevelOffset: -0.35, bevelSegments: 3, steps: 1 }), p = lug.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 2.9 - 0.045 * Math.max(0, Math.abs(p.getY(i)) - 12) ** 2);
        lug.computeVertexNormals();
        add(lug, caseMaterial);
      }
    }
    if (shape.barrel && look.strap !== 'bracelet') {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) add(block(3.25, 6, 4.6, 0.3), caseMaterial, -1).position.set(sx * 10.72, sy * 20, -1);
    }

    // The back: a flat plate, four screws, four charging contacts and the two steel pieces the cable grabs
    const plate = shape.barrel ? scaled(byAngle(body), 0.84) : circle(16.8), z = BACK - 0.95;
    add(loft([[0, z], [0.95, z], [0.985, z + 0.2], [0.985, BACK + 0.3]].map(([k, h]) => level(scaled(shape.barrel ? plate : byAngle(plate), k), h))), matte('#26292c', 0.75, true));
    for (const [x, y] of shape.barrel ? [[11.3, 8.4], [-11.3, 8.4], [11.3, -8.4], [-11.3, -8.4]] : [[10.6, 10.6], [-10.6, 10.6], [10.6, -10.6], [-10.6, -10.6]]) {
      button(x, y, 1.15, z, shiny, 0.12);
      for (const turn of [0, Math.PI / 2]) { const slot = add(new T.BoxGeometry(1.3, 0.24, 0.04), dark); slot.position.set(x, y, z - 0.07); slot.rotation.z = turn + 0.5; }
    }
    for (const x of CONTACTS) button(x, -12.5, 0.75, z, new T.MeshPhysicalMaterial({ color: color('#e0b04a'), metalness: 1, roughness: 0.2 }), 0.1);
    for (const x of [-7.3, 7.3]) add(block(2.6, 2.4, 0.3, 0.06, 0.3), steel).position.set(x, -12.5, z + 0.08);
    const words = add(flat([[-17, -17], [17, -17], [17, 17], [-17, 17]], 0), new T.MeshStandardMaterial({ transparent: true, roughness: 0.5, map: await picture(
      `<g transform="scale(2.1) translate(0 7)">${nameSvg({ shape: 'round', style: 'baton' }, '#9aa1a8')}</g><circle r="15.2" fill="none" stroke="#565c62" stroke-width=".12"/>`.replace(shape.barrel ? /<circle[^>]*>/ : /$^/, ''), [-17, -17, 34, 34], 1024) }));
    words.rotation.y = Math.PI;
    words.position.z = z - 0.01;
    words.castShadow = false;

    const strap = new T.Group();
    strap.visible = !bare;
    g.userData.strap = strap;
    g.add(strap);
    addStrap(strap, look, strapPicture, { add: (geometry, material) => add(geometry, material, 0, strap), shiny, steel, drop });
    return g;
  }

  // Half the strap's path, from the case around the wrist to the clasp, and the other half mirrored
  function addStrap(g, look, art, { add, shiny, steel, drop }) {
    const shape = SHAPES[look.shape], steelOne = look.strap === 'bracelet';
    const { start, width } = steelOne && shape.barrel ? { start: shape.strap.start, width: 24.4 } : shape.strap;
    const y0 = start - 1.2, z0 = -1.2 - drop(start) * 0.6;
    const path = new T.CatmullRomCurve3([[0, y0, z0], [0, y0 + 2.6, z0 - 0.9], [0, 27.4, z0 - 6.5], [0, 30.4, -18], [0, 30, -28], [0, 25.4, -37.5], [0, 15, -44.2], [0, 0, -46]].map((p) => new T.Vector3(...p)), false, 'centripetal');
    const long = path.getLength(), narrow = (d) => 1 - (steelOne ? 0.34 : 0.22) * Math.min(1, d / 55);
    const place = (d, side) => { // where a point of the strap is, and which way is along it and out of it
      const u = Math.min(1, d / long), p = path.getPointAt(u), t = path.getTangentAt(u);
      return { y: p.y * side, z: p.z, ty: t.y * side, tz: t.z, ny: -t.z * side, nz: t.y };
    };
    if (steelOne) { addBracelet(g, { width, long, narrow, place, shiny, steel }); return; }

    const steps = 90, leather = STRAPS[look.strap].leather, thick = (d) => (shape.seam ? 3.4 : 3) - 1 * Math.min(1, d / 30);
    const face = new T.MeshPhysicalMaterial({ map: art, roughness: leather ? 0.5 : 0.78, ...(leather ? { bumpMap: art, bumpScale: 1.2, clearcoat: 0.12, clearcoatRoughness: 0.45 } : {}) });
    const back = matte(leather ? '#8a6a4c' : STRAPS[look.strap].rubber || DIALS[look.dial].strap, 0.9);
    for (const side of [-1, 1]) {
      const topRings = [], underRings = [], spots = new Map();
      for (let i = 0; i <= steps; i++) {
        const d = long * i / steps, p = place(d, side), w = width / 2 * narrow(d), t = thick(d) / 2;
        const at = (x, h) => [x, p.y + p.ny * h, p.z + p.nz * h];
        const over = [-1, -0.985, -0.95, -0.85, -0.5, 0, 0.5, 0.85, 0.95, 0.985, 1].map((k) => {
          const q = at(k * w, t * (Math.abs(k) === 1 ? 0.35 : Math.abs(k) > 0.98 ? 0.7 : Math.abs(k) > 0.9 ? 0.93 : 1));
          spots.set(q, [(k + 1) / 2, 1 - Math.min(d, STRAP_LONG) / STRAP_LONG]);
          return q;
        });
        topRings.push(over);
        underRings.push([over[10], at(w, -t * 0.6), at(w * 0.97, -t), at(0, -t), at(-w * 0.97, -t), at(-w, -t * 0.6), over[0]]);
      }
      if (side < 0) { topRings.reverse(); underRings.reverse(); }
      add(loft(topRings, { closed: false, keep: true, uv: (q) => spots.get(q) }), face);
      add(loft(underRings, { closed: false, keep: true }), back);
    }
    // Buckle and the two loops that hold the strap's end
    const w = width * narrow(long);
    const loop = (d, side, high, wide, material) => {
      const p = place(d, side), m = add(block(wide, high, 3.9, 0.35, 0.3), material);
      m.position.set(0, p.y, p.z);
      m.rotation.x = Math.atan2(-p.ny, p.nz);
    };
    for (const d of [long - 13, long - 20]) loop(d, 1, 3.4, w + 1.3, back === face ? back : matte(leather || STRAPS[look.strap].rubber || DIALS[look.dial].strap, 0.7));
    const bar = (x, y, wide, high, deep = 2) => add(block(wide, high, deep, 0.45, 0.6), shiny).position.set(x, y, -47.2);
    bar(0, -4.6, w + 4, 1.7); bar(0, 4.2, w + 3.4, 1.3, 1.3); bar(-w / 2 - 1.15, -0.2, 1.7, 9.6); bar(w / 2 + 1.15, -0.2, 1.7, 9.6);
    bar(0, -0.4, 1.1, 8.8, 1.6);
  }

  // Our steel bracelet: wide brushed links, with a raised polished one over each joint
  function addBracelet(g, { width, long, narrow, place, shiny, steel }) {
    const pitch = 5.1, count = Math.round((long - 7) / pitch), spot = new T.Object3D();
    const links = new T.InstancedMesh(block(width, pitch - 0.2, 2.5, 0.3, 0.3), steel, count * 2);
    const centers = new T.InstancedMesh(block(width * 0.43, 3.4, 3.1, 0.45, 0.5), shiny, count * 2);
    let n = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++, n++) {
        for (const [mesh, d, up] of [[links, (i + 0.5) * pitch, 0], [centers, (i + 1) * pitch, 0.25]]) {
          const p = place(d, side);
          spot.position.set(0, p.y + p.ny * up, p.z + p.nz * up);
          spot.rotation.set(Math.atan2(-p.ny, p.nz), 0, 0);
          spot.scale.set(narrow(d), 1, 1);
          spot.updateMatrix();
          mesh.setMatrixAt(n, spot.matrix);
        }
      }
    }
    for (const mesh of [links, centers]) { mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
    const clasp = new T.Mesh(block(width * narrow(long) + 0.5, 15.5, 3.6, 0.9, 1), steel);
    clasp.position.z = -45.9;
    clasp.castShadow = true;
    g.add(clasp);
  }

  // ---- the room around it: big soft lights, which is what shiny metal shows

  function setUpRoom() {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    stage.prepend(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(22, 1, 50, 600);

    const room = new T.Scene();
    room.add(new T.Mesh(new T.BoxGeometry(100, 100, 100), new T.MeshBasicMaterial({ color: new T.Color(0.46, 0.46, 0.47), side: T.BackSide })));
    const light = (w, h, x, y, z, power) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 1), new T.MeshBasicMaterial({ color: new T.Color(power, power, power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    light(50, 22, -14, 44, 20, 3.4); light(12, 70, -46, 4, 14, 2.6); light(14, 60, 46, 4, 20, 2.8); light(60, 7, 4, 16, 47, 1.5); light(60, 9, 0, -20, 46, 0.12); light(40, 16, 0, 20, -46, 1.6); light(9, 60, 26, 0, -45, 1.4); light(80, 60, 0, -47, 0, 0.1);
    const maker = new T.PMREMGenerator(renderer);
    scene.environment = maker.fromScene(room, 0.02).texture;
    maker.dispose();

    const sun = new T.DirectionalLight(0xffffff, 1.9);
    sun.position.set(-60, 90, 130);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 40, far: 290 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = 3;
    scene.add(sun);
    turner = new T.Group();
    scene.add(turner);
    resize();
    new ResizeObserver(resize).observe(stage);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.set(0, 0, Math.max(76 / 2 / Math.tan(11 * Math.PI / 180), 62 / 2 / Math.tan(11 * Math.PI / 180) / camera.aspect) + 12);
    camera.updateProjectionMatrix();
    draw();
  }

  function clear(group) {
    group.traverse((m) => {
      if (m.geometry) m.geometry.dispose();
      if (m.material) { for (const map of ['map', 'bumpMap']) if (m.material[map] && !Object.values(grains).includes(m.material[map])) m.material[map].dispose(); m.material.dispose(); }
      if (m.dispose) m.dispose();
    });
  }
  let making = null, next = false;
  async function change() { // one at a time; always ends on the latest look
    if (!T || !visible) return;
    if (making) { next = true; return; }
    const look = currentLook(), key = JSON.stringify(look);
    if (key === shown) return;
    making = make(look);
    try {
      const fresh = await making;
      if (watch3d) { turner.remove(watch3d); clear(watch3d); }
      watch3d = fresh;
      turner.add(watch3d);
      shown = key;
      stage.classList.add('ready');
      draw();
    } finally { making = null; }
    if (next) { next = false; change(); }
  }

  // ---- turning it

  function draw() { if (!frame && renderer) frame = requestAnimationFrame(step); }
  let before = 0;
  function step(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now;
    let moving = false;
    if (goal) {
      const k = 1 - Math.exp(-dt * 7);
      yaw += (goal[0] - yaw) * k; pitch += (goal[1] - pitch) * k;
      moving = Math.abs(goal[0] - yaw) + Math.abs(goal[1] - pitch) > 0.001;
      if (!moving) { [yaw, pitch] = goal; goal = null; }
    } else if (!drag && Math.abs(speed) > 0.02) { yaw += speed * dt; speed *= Math.exp(-dt * 3); moving = true; }
    if (spin && !drag && !goal) { yaw += dt * 0.5; moving = true; }
    if (Math.abs(size - zoom) > 0.001) { zoom += (size - zoom) * (1 - Math.exp(-dt * 7)); moving = true; }
    turner.scale.setScalar(zoom);
    if (watch3d) watch3d.position.z = bare ? 0 : 20; // turns around the middle of the strap, or of the case
    turner.rotation.set(pitch, yaw, 0);
    stage.dataset.yaw = yaw.toFixed(3);
    renderer.render(scene, camera);
    if (moving && visible) draw();
  }
  const setSpin = (yes) => { spin = yes; const b = document.getElementById('turnSpin'); b.textContent = yes ? 'Stop' : 'Spin'; b.setAttribute('aria-pressed', yes); draw(); };
  function look(name) { // the short way around
    const [y, p] = VIEWS[name], near = y + Math.round((yaw - y) / (2 * Math.PI)) * 2 * Math.PI;
    bare = name === 'back'; // the strap would hide it
    if (watch3d) watch3d.userData.strap.visible = !bare;
    setSpin(false);
    speed = 0;
    goal = [near, p];
    size = bare ? 1.5 : 1;
    draw();
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!T || e.button) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    stage.setPointerCapture(e.pointerId);
    goal = null; speed = 0;
    setSpin(false);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const per = 4.2 / Math.min(stage.clientWidth, 560), dx = (e.clientX - drag.x) * per, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
    yaw += dx;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - drag.y) * per));
    speed = speed * 0.6 + Math.max(-9, Math.min(9, dx / dt)) * 0.4;
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    draw();
  });
  const drop = (e) => { if (drag && e.pointerId === drag.id) { if (e.timeStamp - drag.t > 90) speed = 0; drag = null; draw(); } };
  for (const name of ['pointerup', 'pointercancel']) stage.addEventListener(name, drop);
  stage.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
    if (!move || !T) return;
    e.preventDefault();
    setSpin(false);
    speed = 0;
    const at = goal || [yaw, pitch];
    goal = [at[0] + move[0], Math.max(-1.3, Math.min(1.3, at[1] + move[1]))];
    draw();
  });
  for (const b of section.querySelectorAll('[data-view]')) b.addEventListener('click', () => { if (T) look(b.dataset.view); });
  document.getElementById('turnSpin').addEventListener('click', () => { if (T) { goal = null; setSpin(!spin); } });

  // ---- starting: only once someone scrolls to it, because the 3D library is big

  let loading = null;
  const load = () => loading || (loading = new Promise((done, failed) => {
    const s = document.createElement('script');
    s.src = 'vendor/three.js?v=188';
    s.onload = done; s.onerror = failed;
    document.head.append(s);
  }));
  new IntersectionObserver(async ([e]) => {
    visible = e.isIntersecting;
    if (!visible) return;
    try {
      if (!T) { await load(); if (!T) { T = THREE; setUpRoom(); } }
      await change();
      says.textContent = '';
      draw();
    } catch (error) {
      console.warn(error);
      loading = null; T = null;
      says.textContent = 'This browser can\'t show the 3D view. The drawing above still works.';
    }
  }, { rootMargin: '200px' }).observe(stage);
  document.addEventListener('lookchanged', () => { clearTimeout(wait); wait = setTimeout(() => { change().catch((error) => console.warn(error)); }, 150); });
})();
