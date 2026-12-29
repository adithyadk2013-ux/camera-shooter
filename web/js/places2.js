/* Camera Shooter - what the places in lands.js look like: a pirate ship, a theme park at night, a volcano,
   a haunted castle and candy land. Each has its own things to stand behind, its own ground, light and scenery. */
(function () {
  const CS = window.CS, T = window.THREE, { MAKE, NEON, light, world, pools, mirrors, NOISE, glsl, sides, turned, leaves, boulder, stones, spots, C, wheel, STEEL } = CS.yard, TAU = Math.PI * 2;
  const HASH = (v) => `fract(sin(dot(${v}, vec2(127.1, 311.7))) * 43758.5)`;

  /* A band around something round, cut into strips of different colours. rings: [y, radius]. */
  function stripes(k, rings, n, colors, o = {}) {
    for (let i = 0; i < n; i++) {
      const p = [], t = [], a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
      for (const [y, r] of rings) p.push(Math.sin(a0) * r, y, Math.cos(a0) * r, Math.sin(a1) * r, y, Math.cos(a1) * r);
      for (let q = 0; q < rings.length - 1; q++) { const b = q * 2; t.push(b, b + 1, b + 3, b, b + 3, b + 2); }
      const c = colors[i % colors.length];
      k.raw(p, null, rings[rings.length - 1][0] > rings[0][0] ? t : t.reverse(), { rough: 0.75, ...o, ...(typeof c === 'string' ? { color: c } : c) });
    }
  }
  /* A sheet of cloth, seen from both sides. fn(u, v) gives a point, u and v from 0 to 1. */
  function cloth(k, nu, nv, fn, o) {
    const p = [], t = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...fn(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; t.push(a, a + 1, b + 1, a, b + 1, b); }
    k.raw(p, null, t, { rough: 0.9, ...o }); k.raw(p, null, t.slice().reverse(), { rough: 0.9, ...o });
  }
  /* Steps up the front of something, the same as `stairs` in lands.js. */
  function steps(k, x0, z, n, top, side, tread, wide = 1.1, deep = 0.42) {
    for (let i = 0; i < n; i++) {
      const h = ((i + 1) * top) / n, x = x0 + i * deep;
      k.box(deep, h - 0.06, wide - 0.08, { at: [x, (h - 0.06) / 2, z], bevel: 0.01, ...side, dim: 0.85 + (i % 3) * 0.08 });
      k.box(deep + 0.05, 0.07, wide, { at: [x, h - 0.035, z], bevel: 0.015, ...tread, dim: 0.95 + (i % 2) * 0.1 });
    }
  }
  /* A pointed flag that hangs a little in the wind. */
  const flag = (k, at, w, h, color, turn = 0) => k.place({ at, rot: [0, turn, 0] }, () => cloth(k, 5, 2, (u, v) => [u * w, (v - 0.5) * h * (1 - u * 0.55) - u * u * 0.12, Math.sin(u * 6) * 0.07 * w], { color }));
  /* Birds, bats or balloons in the sky: all of them in one shape that is folded anew every frame. */
  function flock(w, n, color, { size = 0.5, y = 14, spread = 5, far = 26, beat = 7, speed = 0.16 } = {}) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 18), r = CS.random(77), one = Array.from({ length: n }, () => ({ a: r() * TAU, d: far * (0.35 + r() * 0.75), y: y + (r() - 0.5) * spread, v: speed * (0.7 + r() * 0.6) * (r() < 0.25 ? -1 : 1), b: r() * 9, s: size * (0.7 + r() * 0.6) }));
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.Mesh(g, CS.fogged(new T.MeshBasicMaterial({ color, side: T.DoubleSide }))); m.frustumCulled = false; w.group.add(m);
    return (t) => {
      one.forEach((o, i) => {
        const a = o.a + t * o.v, x = Math.sin(a) * o.d, z = Math.cos(a) * o.d, yy = o.y + Math.sin(t * 0.6 + o.b) * 0.8, dir = a + (o.v > 0 ? Math.PI / 2 : -Math.PI / 2), fx = Math.sin(dir), fz = Math.cos(dir), lift = Math.sin(t * beat + o.b) * 0.7 * o.s;
        const put = (q, ax, ay, az) => { pos[i * 18 + q * 3] = ax; pos[i * 18 + q * 3 + 1] = ay; pos[i * 18 + q * 3 + 2] = az; };
        [1, -1].forEach((s, j) => { put(j * 3, x + fx * o.s * 0.45, yy, z + fz * o.s * 0.45); put(j * 3 + 1, x - fx * o.s * 0.4, yy, z - fz * o.s * 0.4); put(j * 3 + 2, x + fz * s * o.s * 1.3 - fx * o.s * 0.2, yy + lift, z - fx * s * o.s * 1.3 - fz * o.s * 0.2); });
      });
      g.attributes.position.needsUpdate = true;
    };
  }
  /* A piece of its own, for whatever turns or drives. */
  const piece = (w, k, shade = true) => { const m = new T.Mesh(k.geometry(), w.stuff); m.castShadow = shade; w.group.add(m); return m; };
  const sprite = (w, color, size, blend = T.AdditiveBlending) => { const s = new T.Sprite(new T.SpriteMaterial({ map: w.haloTex, color, blending: blend, transparent: true, depthWrite: false, fog: false, opacity: 0 })); s.scale.setScalar(size); w.group.add(s); return s; };

  /* ================= pirate ship ================= */

  const WOOD = ['#6b4a2c', '#5b3e25', '#7a5533', '#4f3620'], ROPE = { color: '#a8905c', rough: 1 }, BRASS = { color: '#c39a45', metal: 0.9, rough: 0.32, wear: 0.15 }, BLACK = { color: '#24272b', rough: 0.55, metal: 0.75, wear: 0.25 }, SAIL = '#d9cfb4';
  /* A wall of boards lying on top of each other, facing +z. */
  const boards = (k, w, h, r, o = {}) => { const n = Math.max(1, Math.round(h / 0.29)), y0 = h / n; for (let y = 0; y < n; y++) { const cut = (r() - 0.5) * w * 0.6; for (const [a, b] of [[-w / 2, cut], [cut, w / 2]]) k.block(b - a - 0.012, y0 - 0.016, 0.05, { at: [(a + b) / 2, (y + 0.5) * y0, 0], color: (o.tint || WOOD)[Math.floor(r() * (o.tint || WOOD).length)], rough: 0.85, dim: 0.8 + r() * 0.35 }); } };
  const skullOn = (k, s, o = { color: '#e8e2cf', rough: 0.8 }) => {
    k.ball([0.3 * s, 0.27 * s, 0.05], { at: [0, 0.12 * s, 0], seg: 14, rows: 8, ...o }); k.box(0.3 * s, 0.17 * s, 0.06, { at: [0, -0.15 * s, 0], bevel: 0.02, ...o });
    for (const q of [1, -1]) { k.ball([0.075 * s, 0.085 * s, 0.03], { at: [q * 0.115 * s, 0.09 * s, 0.045], seg: 9, rows: 5, color: '#17181b', rough: 1 }); k.tube([[q * 0.55 * s, 0.32 * s, -0.02], [-q * 0.55 * s, -0.5 * s, -0.02]], 0.05 * s, { seg: 6, ...o }); }
    for (let i = -1; i <= 1; i++) k.box(0.016 * s, 0.13 * s, 0.07, { at: [i * 0.08 * s, -0.17 * s, 0.005], bevel: 0.002, color: '#17181b' });
  };

  /* A mast stands on the deck and goes up out of sight. Its sails hang high over your head. */
  MAKE.bigmast = (k, o, r) => {
    const far = o.far, tall = 17, wood = { color: '#6f4d2e', rough: 0.8 }, look = o.look || 0;
    k.loft([[0, 0.5, 0.5], [1, 0.46, 0.46], [7, 0.36, 0.36], [tall, 0.2, 0.2]], { seg: far ? 7 : 14, ...wood });
    if (!far) {
      k.can(0.62, 0.56, 0.26, { at: [0, 0.13, 0], seg: 14, color: '#4a3320', rough: 0.9 });
      for (const y of [0.75, 2.4, 4.4]) k.loft([[y, 0.49 - y * 0.018, 0.49 - y * 0.018], [y + 0.14, 0.487 - y * 0.018, 0.487 - y * 0.018]], { seg: 16, open: true, ...BLACK });
      for (let i = 0; i < 5; i++) k.loft([[1.25 + i * 0.085, 0.475, 0.475], [1.29 + i * 0.085, 0.51, 0.51], [1.33 + i * 0.085, 0.475, 0.475]], { seg: 14, open: true, ...ROPE, dim: 0.85 + (i % 2) * 0.2 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.tube([[Math.sin(a) * 0.5, 1.5, Math.cos(a) * 0.5], [Math.sin(a) * 0.55, 1.0, Math.cos(a) * 0.55]], 0.03, { color: '#8a6a42', seg: 5 }); }
    }
    /* Two yards, a furled sail, a full one, and the lookout. */
    const wide = look === 0 ? 7.5 : 6, lo = 6.6, hi = 13;
    for (const [y, w] of [[lo, wide], [hi, wide * 0.78]]) k.tube([[-w, y, 0.35], [-w * 0.5, y + 0.05, 0.42], [w * 0.5, y + 0.05, 0.42], [w, y, 0.35]], [0.07, 0.14, 0.14, 0.07], { seg: 7, ...wood, dim: 0.85 });
    if (look !== 1) for (let i = 0; i < 9; i++) { const x = -wide * 0.85 + (i + 0.5) * (wide * 1.7) / 9; k.ball([wide * 0.105, 0.24 + r() * 0.06, 0.26], { at: [x, lo - 0.22, 0.45], seg: 8, rows: 5, color: SAIL, rough: 1, dim: 0.8 + r() * 0.2 }); }
    const belly = look === 1 ? 1.4 : 2.1, w0 = wide * 0.76, w1 = wide * 0.92, black = look === 0;
    cloth(k, 9, 7, (u, v) => { const w = w1 + (w0 - w1) * v; return [(u - 0.5) * 2 * w, lo + 0.5 + v * (hi - lo - 0.7) - Math.sin(u * Math.PI) * -0.35 * (1 - v), 0.5 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85 + 0.25) * belly]; }, { color: black ? '#2a2b30' : SAIL, paint: (x, y) => ({ dim: (black ? 1 : 0.86) + 0.14 * Math.sin(x * 2.1) * Math.sin(y * 1.3) }) });
    if (black) for (const [z, turn] of [[0.62 + belly * 0.93, 0], [0.4 + belly * 0.93, Math.PI]]) k.place({ at: [0, lo + 3.1, z], rot: [turn ? 0.06 : -0.06, turn, 0] }, () => skullOn(k, 3.2));
    k.loft([[14.2, 0.45, 0.45], [14.35, 0.85, 0.85], [15.1, 0.95, 0.95]], { seg: 12, open: 'top', color: '#5b3e25', rough: 0.9 });
    if (look !== 1 || far) flag(k, [0, tall - 0.4, 0], 1.9, 0.9, '#1f2024', 0.5);
  };

  MAKE.cabin = (k, o, r) => {
    const W = 2.5, D = 2, H = 2.7, trim = { color: '#a3782f', rough: 0.45, metal: 0.55, wear: 0.2 }, dark = { color: '#3d2918', rough: 0.9 };
    k.block(W * 2 - 0.12, H - 0.1, D * 2 - 0.12, { at: [0, H / 2 - 0.05, 0], color: '#3a2716', rough: 1 });
    for (const [x, z, turn, w] of [[0, D - 0.04, 0, W * 2], [0, -D + 0.04, Math.PI, W * 2], [W - 0.04, 0, Math.PI / 2, D * 2], [-W + 0.04, 0, -Math.PI / 2, D * 2]]) k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      boards(k, w - 0.1, H - 0.14, r);
      for (const y of [0.09, 1.95]) k.box(w - 0.1, 0.12, 0.08, { at: [0, y, 0.03], bevel: 0.02, ...(y > 1 ? trim : dark) });
      /* Windows with small panes, lit from inside. */
      if (turn) for (const q of w > 4.5 ? [-1.45, 0, 1.45] : [-0.9, 0.9]) {
        k.box(0.86, 0.86, 0.07, { at: [q, 1.35, 0.03], bevel: 0.03, ...trim }); k.box(0.7, 0.7, 0.05, { at: [q, 1.35, 0.055], bevel: 0.01, color: '#ffb257', glow: 0.95, rough: 0.3 });
        for (const e of [-0.12, 0.12]) { k.box(0.03, 0.7, 0.03, { at: [q + e, 1.35, 0.08], bevel: 0.005, ...dark }); k.box(0.7, 0.03, 0.03, { at: [q, 1.35 + e, 0.08], bevel: 0.005, ...dark }); }
      }
    });
    for (const x of [1, -1]) for (const z of [1, -1]) k.box(0.16, H, 0.16, { at: [x * (W - 0.05), H / 2, z * (D - 0.05)], bevel: 0.03, ...dark });
    /* The door is beside the stairs. */
    k.box(0.98, 2.05, 0.08, { at: [1.75, 1.02, D + 0.0], bevel: 0.03, ...trim }); k.box(0.82, 1.92, 0.06, { at: [1.75, 0.98, D + 0.03], bevel: 0.02, color: '#7a2a22', rough: 0.6 }); k.can(0.13, 0.13, 0.03, { at: [1.75, 1.5, D + 0.065], rot: [Math.PI / 2, 0, 0], seg: 14, color: '#ffc06a', glow: 1.2 }); k.ball(0.035, { at: [1.45, 0.95, D + 0.08], ...BRASS, seg: 8, rows: 5 });
    steps(k, -2.29, 2.55, 8, H, { color: '#5b3e25', rough: 0.9 }, { color: '#80593a', rough: 0.8 });
    /* The roof is a small deck, with gold along its edge. */
    for (let i = 0; i < 12; i++) k.box(0.4, 0.09, D * 2 + 0.06, { at: [-W + 0.22 + i * 0.414, H - 0.045, 0], bevel: 0.012, color: WOOD[Math.floor(r() * 3)], rough: 0.85, dim: 0.95 + r() * 0.25 });
    for (const s of [1, -1]) { k.box(W * 2 + 0.1, 0.12, 0.08, { at: [0, H - 0.12, s * (D + 0.03)], bevel: 0.03, ...trim }); k.box(0.08, 0.12, D * 2 + 0.1, { at: [s * (W + 0.03), H - 0.12, 0], bevel: 0.03, ...trim }); }
    if (!o.look) k.place({ at: [0.0, 1.0, -D - 0.02], rot: [0, Math.PI, 0] }, () => 0);
  };

  /* It points at +z, out to sea. */
  MAKE.cannon = (k, o, r) => {
    const wood = { color: '#6b3527', rough: 0.75, wear: 0.2 };
    for (const s of [1, -1]) { k.slab([[-0.85, 0.1], [0.62, 0.1], [0.62, 0.56], [0.2, 0.56], [0.2, 0.44], [-0.35, 0.44], [-0.35, 0.32], [-0.85, 0.32]], 0.1, { at: [s * 0.3, 0.04, -0.05], rot: [0, -Math.PI / 2, 0], bevel: 0.02, ...wood }); for (const z of [0.42, -0.62]) k.can(0.16, 0.16, 0.1, { at: [s * 0.42, 0.16, z], rot: [0, 0, Math.PI / 2], seg: 12, color: '#3b2b1c', rough: 0.9 }); }
    k.box(0.62, 0.08, 1.35, { at: [0, 0.2, -0.05], bevel: 0.02, ...wood, dim: 0.8 });
    k.place({ at: [0, 0.6, -0.72], rot: [Math.PI / 2 - 0.05, 0, 0] }, () => { k.loft([[-0.14, 0.05, 0.05], [-0.1, 0.09, 0.09], [-0.04, 0.06, 0.06], [0, 0.2, 0.2], [0.1, 0.25, 0.25], [0.7, 0.215, 0.215], [0.74, 0.24, 0.24], [0.8, 0.21, 0.21], [1.45, 0.16, 0.16], [1.5, 0.2, 0.2], [1.64, 0.18, 0.18]], { seg: 16, crisp: true, ...BLACK }); k.can(0.11, 0.11, 0.02, { at: [0, 1.645, 0], seg: 12, color: '#050505', rough: 1 }); });
    for (let i = 0; i < 4; i++) k.ball(0.11, { at: [(i % 2 ? 0.1 : -0.12) + (i > 1 ? 0.02 : 0), 0.35 + (i > 2 ? 0.14 : 0), -0.85 + i * 0.05], ...BLACK, seg: 9, rows: 6 });
  };

  MAKE.hatch = (k) => {
    const wood = { color: '#5b3e25', rough: 0.85 };
    k.box(2.3, 0.2, 2.3, { at: [0, 0.12, 0], bevel: 0.01, color: '#ff9a3c', glow: 0.5, rough: 1 });
    for (const s of [1, -1]) { k.box(2.6, 0.46, 0.24, { at: [0, 0.23, s * 1.18], bevel: 0.04, ...wood }); k.box(0.24, 0.46, 2.6, { at: [s * 1.18, 0.23, 0], bevel: 0.04, ...wood, dim: 1.1 }); }
    for (let i = 0; i < 7; i++) { k.box(2.2, 0.07, 0.11, { at: [0, 0.41, -0.96 + i * 0.32], bevel: 0.012, color: '#7a5533', rough: 0.85 }); k.box(0.11, 0.07, 2.2, { at: [-0.96 + i * 0.32, 0.425, 0], bevel: 0.012, color: '#6b4a2c', rough: 0.85 }); }
  };
  MAKE.capstan = (k) => {
    k.loft([[0, 0.7, 0.7], [0.12, 0.7, 0.7], [0.18, 0.46, 0.46], [0.6, 0.38, 0.38], [0.74, 0.62, 0.62], [0.98, 0.64, 0.64], [1.05, 0.5, 0.5]], { seg: 20, crisp: true, color: '#6b4a2c', rough: 0.8 });
    for (let i = 0; i < 4; i++) k.loft([[0.24 + i * 0.085, 0.45 - i * 0.015, 0.45 - i * 0.015], [0.28 + i * 0.085, 0.5 - i * 0.015, 0.5 - i * 0.015], [0.32 + i * 0.085, 0.44 - i * 0.015, 0.44 - i * 0.015]], { seg: 16, open: true, ...ROPE });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.box(0.14, 0.12, 0.05, { at: [Math.sin(a) * 0.64, 0.87, Math.cos(a) * 0.64], rot: [0, a, 0], bevel: 0.01, color: '#1a120b' }); }
    k.loft([[0.76, 0.655, 0.655], [0.8, 0.655, 0.655]], { seg: 20, open: true, ...BRASS }); k.can(0.12, 0.12, 0.05, { at: [0, 1.04, 0], seg: 12, ...BRASS });
  };
  /* A small boat, upside down. */
  MAKE.rowboat = (k, o, r) => {
    const paint = ['#2f6f8a', '#a03a2c', '#4a7a42'][(o.look || 0) % 3];
    k.place({ rot: [Math.PI / 2, 0, 0] }, () => k.loft([[-2.18, 0.1, 0.35], [-2.0, 0.42, 0.72], [-1.3, 0.74, 0.88], [0, 0.82, 0.9], [1.2, 0.76, 0.86], [1.9, 0.6, 0.76], [2.1, 0.5, 0.66]], { seg: 22, color: paint, rough: 0.7, wear: 0.35, paint: (x, y, z) => ({ color: Math.abs(z) < 0.16 ? '#e2dac2' : paint, dim: 0.8 + 0.25 * Math.abs(Math.sin(z * 14)) }) }));
    k.box(0.14, 0.16, 4.0, { at: [0, 0.92, 0], bevel: 0.03, color: '#4f3620', rough: 0.9 });
    for (const s of [1, -1]) k.tube([[s * 0.86, 0.05, 1.8], [s * 1.0, 0.09, -0.4], [s * 0.98, 0.1, -1.4]], [0.03, 0.03, 0.07], { color: '#8a6a42', seg: 6 });
  };
  MAKE.chest = (k, o, r) => {
    const wood = { color: '#6a3f22', rough: 0.7 };
    k.box(1.24, 0.46, 0.78, { at: [0, 0.23, 0], bevel: 0.03, ...wood });
    /* Coins and jewels, up to the brim. */
    k.loft([[0.42, 0.56, 0.34], [0.5, 0.5, 0.3], [0.58, 0.26, 0.16]], { seg: 14, color: '#ffc531', metal: 0.5, rough: 0.3, glow: 0.5 });
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()); k.can(0.055, 0.055, 0.018, { at: [Math.sin(a) * d * 0.5, 0.5 + (1 - d) * 0.09, Math.cos(a) * d * 0.29], rot: [r() * 1.2 - 0.6, 0, r() * 1.2 - 0.6], seg: 8, color: '#ffd95a', metal: 0.7, rough: 0.2, glow: 0.7 }); }
    for (const [x, z, c] of [[0.2, 0.1, '#ff3a5a'], [-0.25, 0.14, '#3affc0'], [0.02, -0.1, '#4aa8ff']]) k.ball(0.06, { at: [x, 0.58, z], color: c, glow: 1.6, rough: 0.1, seg: 6, rows: 4 });
    /* The lid leans back. */
    k.place({ at: [0, 0.47, -0.36], rot: [-0.85, 0, 0] }, () => { k.place({ rot: [0, 0, Math.PI / 2], at: [0, 0.02, 0.3] }, () => k.loft([[-0.62, 0.2, 0.34], [0.62, 0.2, 0.34]], { seg: 14, crisp: true, ...wood })); for (const x of [-0.42, 0.42]) k.place({ rot: [0, 0, Math.PI / 2], at: [x, 0.02, 0.3] }, () => k.loft([[-0.05, 0.22, 0.36], [0.05, 0.22, 0.36]], { seg: 14, crisp: true, ...BRASS })); });
    for (const x of [-0.42, 0.42]) k.box(0.1, 0.48, 0.82, { at: [x, 0.23, 0], bevel: 0.015, ...BRASS });
    k.box(0.16, 0.2, 0.04, { at: [0, 0.36, 0.4], bevel: 0.015, ...BRASS });
  };
  const cask = (k, R, L, o = {}) => { k.loft([[-L / 2, R * 0.8, R * 0.8], [-L * 0.3, R * 0.95, R * 0.95], [0, R, R], [L * 0.3, R * 0.95, R * 0.95], [L / 2, R * 0.8, R * 0.8]], { seg: 16, crisp: true, rough: 0.8, color: '#7a5533', paint: (x, y, z) => ({ dim: 0.78 + 0.3 * Math.abs(Math.sin(Math.atan2(x, z) * 8)) }), ...o }); for (const y of [-0.4, -0.2, 0.2, 0.4]) k.loft([[y * L - 0.03, R * (1.03 - Math.abs(y) * 0.36), R * (1.03 - Math.abs(y) * 0.36)], [y * L + 0.03, R * (1.03 - Math.abs(y) * 0.36), R * (1.03 - Math.abs(y) * 0.36)]], { seg: 16, open: true, ...BLACK }); };
  MAKE.kegs = (k, o, r) => {
    for (const [x, y] of [[-0.6, 0.46], [0.6, 0.46], [0, 1.27]]) k.place({ at: [x, y, 0], rot: [Math.PI / 2, r() * 3, 0] }, () => { cask(k, 0.46, 1.44); k.can(0.05, 0.04, 0.06, { at: [0.0, 0.74, 0.2], seg: 8, color: '#caa46a' }); });
    for (const x of [-1.02, 1.02, 0]) for (const z of [0.5, -0.5]) k.box(0.16, 0.13, 0.12, { at: [x, 0.065, z], bevel: 0.02, color: '#4f3620', rough: 0.9 });
  };
  MAKE.rail = (k, o, r) => { const wood = { color: '#6b4a2c', rough: 0.8 }; k.box(0.24, 0.1, 3, { at: [0, 0.95, 0], bevel: 0.03, ...wood, dim: 1.2 }); k.box(0.2, 0.1, 3, { at: [0, 0.05, 0], bevel: 0.02, ...wood }); for (let i = 0; i < 9; i++) k.loft([[0.1, 0.05, 0.05], [0.3, 0.09, 0.09], [0.5, 0.045, 0.045], [0.7, 0.08, 0.08], [0.9, 0.05, 0.05]], { at: [0, 0, -1.32 + i * 0.33], seg: 8, ...wood }); for (const z of [1.42, -1.42]) k.box(0.2, 1, 0.16, { at: [0, 0.5, z], bevel: 0.03, ...wood, dim: 0.85 }); };
  MAKE.helm = (k) => {
    const wood = { color: '#7a5533', rough: 0.6 };
    k.box(0.36, 0.8, 0.36, { at: [0, 0.4, -0.08], bevel: 0.05, taper: [0.8, 0.8], ...wood }); k.ball([0.2, 0.14, 0.2], { at: [0, 0.84, -0.08], seg: 14, rows: 6, ...BRASS });
    k.place({ at: [0, 0.86, 0.14] }, () => { for (const [R, q] of [[0.4, 0.035], [0.14, 0.03]]) { const pts = []; for (let i = 0; i <= 20; i++) pts.push([Math.sin((i / 20) * TAU) * R, Math.cos((i / 20) * TAU) * R, 0]); k.tube(pts, q, { ...wood, seg: 7 }); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.tube([[0, 0, 0], [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0], [Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0]], [0.02, 0.022, 0.03], { ...wood, dim: 1.15, seg: 6 }); } k.ball([0.07, 0.07, 0.05], { ...BRASS, seg: 10, rows: 5 }); });
  };
  /* Rope with a piece of sail pulled tight over it. Jump on it. */
  MAKE.coil = (k) => {
    for (let i = 0; i < 4; i++) { const y = 0.06 + i * 0.105, R = 0.58 - (i % 2) * 0.02, pts = []; for (let q = 0; q <= 20; q++) pts.push([Math.sin((q / 20) * TAU) * R, y, Math.cos((q / 20) * TAU) * R]); k.tube(pts, 0.058, { ...ROPE, seg: 7, dim: 0.8 + (i % 2) * 0.25 }); }
    k.can(0.56, 0.56, 0.05, { at: [0, 0.46, 0], seg: 22, color: SAIL, rough: 0.9 });
    for (let i = 0; i < 3; i++) k.place({ at: [0, 0.49, 0.17 - i * 0.17], rot: [-Math.PI / 2, 0, 0] }, () => k.slab([[-0.2, -0.07], [0, 0.06], [0.2, -0.07], [0.2, 0], [0, 0.13], [-0.2, 0]], 0.012, { bevel: 0.002, color: '#c2402e', glow: 0.55, rough: 0.7 }));
  };
  const lantern = (k, y, c = '#ffb45e') => { k.can(0.1, 0.13, 0.05, { at: [0, y - 0.18, 0], seg: 8, ...BLACK }); k.can(0.1, 0.11, 0.28, { at: [0, y, 0], seg: 8, color: c, glow: 2.2, rough: 0.3 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.box(0.02, 0.3, 0.02, { at: [Math.sin(a) * 0.115, y, Math.cos(a) * 0.115], bevel: 0.004, ...BLACK }); } k.loft([[y + 0.14, 0.15, 0.15], [y + 0.26, 0.04, 0.04], [y + 0.32, 0.03, 0.03]], { seg: 8, ...BLACK }); };
  MAKE.shiplamp = (k) => { k.can(0.14, 0.1, 0.12, { at: [0, 0.06, 0], seg: 10, color: '#4f3620' }); k.can(0.06, 0.05, 2.3, { at: [0, 1.2, 0], seg: 8, color: '#5b3e25', rough: 0.8 }); lantern(k, 2.5); };

  /* Boards along the ship, and past the rail the sea. */
  const DECK = 16.8;
  const shipGround = (list) => `
    {
      ${NOISE}
      float out2 = max(abs(w.x), abs(w.y)) - ${glsl(DECK)}, deck = step(out2, 0.0);
      vec2 pl = vec2(w.x / 0.3, w.y / 3.4); float row = floor(pl.x), h1 = ${HASH('vec2(row, 3.0)')}; pl.y += h1 * 5.0;
      float h2 = ${HASH('vec2(row, floor(pl.y))')}, grain = texture2D(uDetail, vec2(w.x * 1.9 + h2 * 7.0, w.y * 0.13)).r, line = texture2D(uDetail, vec2(w.x * 6.0, w.y * 0.31 + h2)).r;
      float seam = max(smoothstep(0.44, 0.48, abs(fract(pl.x) - 0.5)), smoothstep(0.4965, 0.4985, abs(fract(pl.y) - 0.5)));
      vec3 wood = mix(vec3(0.115, 0.068, 0.036), vec3(0.235, 0.15, 0.085), clamp(h2 * 0.5 + grain * 0.45 + (line - 0.5) * 0.35, 0.0, 1.0));
      wood = mix(wood, vec3(0.17, 0.155, 0.13), smoothstep(0.5, 0.75, big * 0.6 + mix2 * 0.4) * 0.5) * (1.0 - 0.72 * seam);
      vec2 nail = vec2(abs(fract(pl.x) - 0.5) - 0.27, abs(fract(pl.y) - 0.5) - 0.482) * vec2(0.3, 3.4);
      wood *= 1.0 - 0.6 * smoothstep(0.022, 0.012, length(nail));
      float damp2 = smoothstep(0.55, 0.68, big * 0.6 + mix2 * 0.4) * (0.3 + 0.7 * uWet);
      wood *= 1.0 - 0.35 * damp2;
      /* Water: two layers of waves that run across each other, and foam where they hit the ship. */
      vec2 a1 = texture2D(uDetail, w * 0.035 + uTime * vec2(0.011, 0.017)).ba - 0.5, a2 = texture2D(uDetail, w * 0.09 - uTime * vec2(0.021, 0.012)).ba - 0.5, a3 = texture2D(uDetail, w * 0.31 + uTime * vec2(-0.03, 0.04)).ba - 0.5;
      vec2 wave = a1 * 1.6 + a2 * 1.1 + a3 * 0.5;
      float crest = texture2D(uDetail, w * 0.035 + uTime * vec2(0.011, 0.017)).g * 0.55 + texture2D(uDetail, w * 0.09 - uTime * vec2(0.021, 0.012)).g * 0.45;
      vec3 sea = mix(vec3(0.004, 0.03, 0.045), vec3(0.012, 0.085, 0.1), smoothstep(0.35, 0.7, crest));
      float foam = smoothstep(0.63, 0.72, crest + (a3.x + a3.y) * 0.25) * 0.6 + smoothstep(2.2, 0.3, out2 + sin(w.x * 1.3 + w.y * 1.1 + uTime * 1.4) * 0.4) * smoothstep(0.35, 0.6, crest + a3.x);
      sea = mix(sea, vec3(0.4, 0.46, 0.47), clamp(foam, 0.0, 0.85));
      diffuseColor.rgb = mix(sea, wood, deck) * vColor.rgb;
      surfRough = mix(mix(0.14, 0.8, clamp(foam, 0.0, 1.0)), 0.85 - 0.4 * damp2, deck);
      surfMetal = 0.0;
      slope = mix(vec3(wave.x, 0.0, wave.y) * 1.1, slope * vec3(0.8, 0.0, 0.25) * step(0.5, vRestN.y), deck);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.16)}
      surfLight += (diffuseColor.rgb + damp2 * 0.03) * glowing * uLamp * (0.92 + 0.08 * sin(uTime * 3.0)) * deck;
    }`;

  /* The rail all around, with the outside of the ship under it. */
  const shipEdge = (k, half, r) => sides(half + 0.42, 2.41, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, wood = { color: WOOD[i % 3], rough: 0.85 };
    k.place({ at: place(mid, 0, 0.12), rot: [0, turned(side)[1], 0] }, () => {
      k.box(b - a, 0.5, 0.3, { at: [0, 0.2, 0], bevel: 0.03, ...wood }); k.box(b - a, 0.14, 0.44, { at: [0, 1.22, 0], bevel: 0.05, color: '#8a5a34', rough: 0.6 });
      for (let q = 0; q < 5; q++) k.loft([[0.42, 0.07, 0.07], [0.62, 0.1, 0.1], [0.82, 0.05, 0.05], [1.02, 0.09, 0.09], [1.17, 0.06, 0.06]], { at: [-0.96 + q * 0.48, 0, 0], seg: 7, color: '#c9b891', rough: 0.8 });
      k.box(0.22, 1.3, 0.34, { at: [-(b - a) / 2, 0.62, 0], bevel: 0.04, ...wood, dim: 0.8 });
      /* Hull boards, down to the water. */
      const face = side === 0 || side === 3 ? -1 : 1;
      for (let y = 0; y < 8; y++) k.block(b - a, 0.38, 0.3, { at: [0, -0.2 - y * 0.4, face * (0.2 - y * 0.02)], color: y === 1 ? '#b98a34' : WOOD[(y + i) % 4], rough: 0.9, dim: 0.7 + r() * 0.2 });
    });
    if (i % 3 === 1 && side % 2) k.place({ at: place(mid, 0, 0.5), rot: [0, 0, 0] }, () => { k.can(0.04, 0.04, 0.5, { at: [0, 1.4, 0], seg: 6, ...BLACK }); lantern(k, 1.75); });
  });

  function outsideShip(w, far, r) {
    /* The front of the ship: a pointed deck, a long pole with small sails, and a figure under it. */
    const wood = { color: '#6b4a2c', rough: 0.85 }, zf = -DECK, len = 13;
    for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26, wd = 8.6 * Math.sqrt(1 - u * u * 0.98); k0(far, wd * 2, 0.16, len / 26 + 0.02, [0, 0.2, zf - 0.5 - u * len], WOOD[i % 4]); }
    function k0(k, a, b, c, at, color) { k.block(a, b, c, { at, color, rough: 0.9, dim: 0.95 }); }
    for (const s of [1, -1]) {
      const pts = [], low = []; for (let i = 0; i <= 12; i++) { const u = i / 12, wd = 8.7 * Math.sqrt(Math.max(0, 1 - u * u * 0.98)); pts.push([s * wd, 1.45 + u * 0.9, zf - 0.4 - u * len]); low.push([s * wd * 0.9, -1.4, zf - 0.4 - u * len * 0.86]); }
      far.tube(pts, 0.14, { color: '#8a5a34', rough: 0.6, seg: 7 });
      for (let i = 0; i < 12; i++) { const a = pts[i], b = pts[i + 1], c = low[i], d = low[i + 1], p = [...c, ...d, ...b, ...a]; far.raw(p, null, s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], { ...wood, dim: 0.8 }); far.raw(p, null, s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], { ...wood, dim: 0.65 }); }
    }
    far.tube([[0, 1.5, zf - 9], [0, 3.6, zf - 16], [0, 6.2, zf - 24]], [0.4, 0.3, 0.12], { ...wood, seg: 9 });
    for (const [z0, y0, z1, y1, h] of [[-15, 3.4, -5, 1.6, 12], [-22, 5.4, -10, 2.2, 11]]) cloth(far, 6, 6, (u, v) => { const q = 1 - v; return [Math.sin(u * 3.1) * 1.1 * q, y1 + (y0 - y1) * u * q + v * h, zf + z1 + (z0 - z1) * u * q]; }, { color: SAIL });
    CS.addProp(far, { kind: 'bigmast', x: 0, z: zf - 5.4, look: 2, far: true, rot: 0 });
    /* And the back: a high wall with windows, and three lanterns. */
    k0(far, 17, 6.4, 0.7, [0, 1.6, 18.4], '#5b3e25');
    for (let i = 0; i < 7; i++) { far.box(1.5, 2, 0.12, { at: [-6.6 + i * 2.2, 2.6, 18.02], bevel: 0.05, ...BRASS }); far.box(1.24, 1.74, 0.1, { at: [-6.6 + i * 2.2, 2.6, 17.98], bevel: 0.02, color: '#ffb257', glow: 0.8, rough: 0.3 }); far.box(0.05, 1.74, 0.12, { at: [-6.6 + i * 2.2, 2.6, 17.95], bevel: 0.01, color: '#3d2918' }); far.box(1.24, 0.05, 0.12, { at: [-6.6 + i * 2.2, 2.6, 17.95], bevel: 0.01, color: '#3d2918' }); }
    far.box(18, 0.4, 1.6, { at: [0, 4.9, 18.4], bevel: 0.1, color: '#8a5a34', rough: 0.6 });
    for (const x of [-7.6, 0, 7.6]) far.place({ at: [x, 5.1, 18.3], scale: 2.2 }, () => { far.can(0.05, 0.05, 0.6, { at: [0, 0.2, 0], seg: 6, ...BLACK }); lantern(far, 0.6); });
    /* Ropes from the masts to the rail. */
    for (const p of w.map.props) if (p.kind === 'bigmast') for (const s of [1, -1]) for (const z of [-2.2, 0, 2.2]) CS.addWire(far, [p.x, 13.6, p.z], [s * 17, 1.3, p.z + z * 1.6], 0.5, 0.03);
    /* Islands, and two more ships that are after the same gold. */
    for (const [x, z, s, n] of [[-62, -58, 16, 7], [70, -34, 12, 5], [48, 74, 20, 8], [-80, 40, 13, 4]]) { far.loft([[-3.2, s * 1.3, s], [-2.4, s, s * 0.76], [-1.2, s * 0.5, s * 0.36], [-0.6, s * 0.1, s * 0.08]], { at: [x, 0, z], seg: 18, color: '#c2a268', rough: 1 }); far.place({ at: [x + s * 0.2, -2, z], scale: [s * 0.34, s * 0.42, s * 0.3] }, () => boulder(far, 1, 1, '#5d6650', r, 9)); for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * s * 0.55; CS.addProp(far, { kind: 'palm', x: x + Math.sin(a) * d, z: z + Math.cos(a) * d * 0.7, y: -1.9, far: true, rot: r() * 6, size: 1.7 + r() * 1.2, look: i }); } }
    for (const [x, z, turn, s] of [[-34, -78, 0.7, 1], [66, 10, -1.2, 0.85]]) far.place({ at: [x, -3, z], rot: [0, turn, 0], scale: s }, () => {
      far.place({ rot: [Math.PI / 2, 0, 0], at: [0, 3.2, 0] }, () => far.loft([[-13, 1, 0.6], [-10, 3.2, 3], [0, 4, 3.4], [9, 3.6, 3.4], [12, 3, 3.8]], { seg: 12, color: '#3f2c1b', rough: 1 }));
      for (const z2 of [-6, 0.5, 7]) { far.tube([[0, 4, z2], [0, 22, z2]], [0.4, 0.2], { color: '#4f3620', seg: 5 }); for (const [y, h, wd] of [[7, 6.4, 5.6], [14, 5, 4.4]]) cloth(far, 4, 3, (u, v) => [(u - 0.5) * 2 * wd, y + v * h, z2 + 0.4 + Math.sin(u * 3.14) * Math.sin(v * 2.6 + 0.3) * 1.6], { color: '#8f2f28', dim: 0.8 }); }
    });
    w.glowLamps([...w.map.props.filter((p) => p.kind === 'shiplamp').map((p) => [p.x, 2.5, p.z, 2.4]), ...w.map.props.filter((p) => p.kind === 'cabin').map((p) => [...world(p, 1.75, 1.5, 2.2), 1.6]), [-7.6, 6.4, 18.2, 4], [0, 6.4, 18.2, 4], [7.6, 6.4, 18.2, 4]]);
    const gulls = flock(w, 11, '#e9edee', { size: 0.55, y: 17, spread: 7, far: 30, beat: 5, speed: 0.12 });
    w.tick = (dt, t) => gulls(t);
  }

  /* A clear day at sea, a red evening, and then the storm. */
  const SEA = CS.moods({
    day: { fog: C(0.42, 0.54, 0.6), thick: 0.0062, low: 0.004, lie: 0.5, drift: 0.5, glow: C(0.95, 0.9, 0.78), sky: C(0.075, 0.25, 0.5), sunAt: [0.46, 0.6, -0.65], sun: C(1, 0.94, 0.82), power: 3.3, top: C(0.42, 0.54, 0.68), under: C(0.26, 0.2, 0.14), fill: 0.95, env: 0.5, wet: 0.1, torch: 0, rain: 0, motes: 0, lamp: 0.25 },
    dusk: { fog: C(0.36, 0.17, 0.12), thick: 0.0075, low: 0.006, lie: 0.5, drift: 0.6, glow: C(1.2, 0.46, 0.16), sky: C(0.09, 0.075, 0.2), sunAt: [-0.4, 0.17, -0.9], sun: C(1, 0.5, 0.22), power: 3.4, top: C(0.36, 0.3, 0.5), under: C(0.26, 0.14, 0.09), fill: 1.0, env: 0.42, wet: 0.2, torch: 0, rain: 0, motes: 0.3, lamp: 0.85 },
    storm: { fog: C(0.024, 0.036, 0.05), thick: 0.016, low: 0.02, lie: 0.5, drift: 0.9, glow: C(0.07, 0.1, 0.14), sky: C(0.007, 0.011, 0.02), sunAt: [-0.36, 0.55, -0.72], sun: C(0.55, 0.72, 1), power: 0.9, top: C(0.17, 0.24, 0.36), under: C(0.08, 0.07, 0.065), fill: 0.85, env: 0.2, wet: 1, torch: 0.85, rain: 1, motes: 0, lamp: 1.1 },
  });

  /* ================= theme park ================= */

  const RED = '#c8322c', CREAM = '#efe6cf', GOLD = { color: '#e0ac3a', metal: 0.8, rough: 0.3 }, FUN = ['#ff4a6a', '#35c4ff', '#ffc23a', '#5ce07a', '#b06aff', '#ff8a3a'];
  /* A row of light bulbs from a to b, on and off by turns. */
  const bulbs = (k, a, b, n, colors = ['#ffe2a0'], size = 0.045) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; k.ball(size, { at: a.map((v, j) => v + (b[j] - v) * u), color: colors[i % colors.length], glow: i % 3 ? 2.4 : 1.2, seg: 6, rows: 4 }); } };

  MAKE.tent = (k, o, r) => {
    const c = o.look ? ['#3a6fc0', CREAM] : [RED, CREAM], R = 2.7;
    stripes(k, [[0, R - 0.02], [3.3, R - 0.02]], 24, c, { dim: 0.95 });
    stripes(k, [[3.12, R + 0.32], [3.5, R - 0.1], [4.6, 1.35], [5.9, 0.2], [6.2, 0.05]], 24, [c[1], c[0]], {});
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU, x = Math.sin(a) * (R + 0.31), z = Math.cos(a) * (R + 0.31); k.place({ at: [x, 3.12, z], rot: [0, a, 0] }, () => k.slab([[-0.38, 0.02], [0.38, 0.02], [0.3, -0.2], [0, -0.34], [-0.3, -0.2]], 0.03, { bevel: 0.006, color: c[(i + 1) % 2], rough: 0.8 })); k.ball(0.055, { at: [Math.sin(a) * (R + 0.36), 3.16, Math.cos(a) * (R + 0.36)], color: '#ffe2a0', glow: i % 2 ? 2.6 : 1.1, seg: 6, rows: 4 }); }
    /* The way in, with curtains pulled aside. */
    k.box(1.5, 2.3, 0.3, { at: [0, 1.15, R - 0.13], bevel: 0.02, color: '#1a0f12', rough: 1 }); k.box(1.3, 0.05, 0.05, { at: [0, 0.35, R + 0.03], color: '#ff9a4a', glow: 0.7 });
    for (const s of [1, -1]) k.slab([[0, 0], [0.32, 0], [0.12, 1.1], [0.62, 2.3], [0, 2.3]].map(([x, y]) => [s * (0.82 - x), y]), 0.12, { at: [0, 0, R + 0.03], bevel: 0.03, color: o.look ? '#2c4f94' : '#8f1f22', rough: 0.7 });
    k.box(1.9, 0.42, 0.12, { at: [0, 2.55, R + 0.05], bevel: 0.04, ...GOLD }); for (let i = 0; i < 6; i++) k.box(0.18, 0.24, 0.03, { at: [-0.68 + i * 0.27, 2.55, R + 0.12], rot: [0, 0, (i % 3 - 1) * 0.12], bevel: 0.01, color: '#6a1418' });
    k.tube([[0, 6.1, 0], [0, 7.2, 0]], 0.03, { ...STEEL, seg: 5 }); flag(k, [0, 7.0, 0], 1.0, 0.5, c[0], 0.6);
  };

  MAKE.booth = (k, o, r) => {
    const look = (o.look || 0) % 3, main = ['#b8303a', '#2c74a8', '#7a3fa0'][look], W = 1.5, D = 1, H = 2.4;
    k.box(W * 2 - 0.04, 1.02, D * 2 - 0.04, { at: [0, 0.51, 0], bevel: 0.03, color: main, rough: 0.6 });
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) k.box(0.2, 0.86, 0.03, { at: [-1.2 + i * 0.4, 0.52, s * (D - 0.005)], bevel: 0.01, color: CREAM, rough: 0.6 });
    k.box(W * 2, 0.08, D * 2 + 0.06, { at: [0, 1.06, 0], bevel: 0.02, color: '#8a5a34', rough: 0.5 });
    k.block(W * 2 - 0.3, 1.1, D * 2 - 0.5, { at: [0, 1.6, -0.12], color: '#1c1414', rough: 1 }); k.block(W * 2 - 0.36, 1.0, 0.03, { at: [0, 1.6, 0.66], color: '#ffc27a', glow: 0.8, rough: 0.8 });
    /* What you can win: teddy bears and ducks, or bags of sweets. */
    for (let i = 0; i < 6; i++) { const x = -1.1 + i * 0.44, c = FUN[(i + look) % 6]; k.place({ at: [x, 1.14, 0.8], scale: 0.9 + r() * 0.2 }, () => { k.ball([0.13, 0.15, 0.11], { at: [0, 0.13, 0], color: c, rough: 0.9, seg: 9, rows: 6 }); k.ball(0.1, { at: [0, 0.34, 0.01], color: c, rough: 0.9, seg: 9, rows: 6 }); for (const s of [1, -1]) { k.ball(0.04, { at: [s * 0.075, 0.43, 0], color: c, seg: 6, rows: 4 }); k.ball(0.014, { at: [s * 0.035, 0.36, 0.1], color: '#111', seg: 5, rows: 3 }); } }); }
    for (const x of [1, -1]) for (const z of [1, -1]) k.box(0.1, 1.3, 0.1, { at: [x * (W - 0.06), 1.72, z * (D - 0.06)], bevel: 0.02, color: CREAM });
    k.box(W * 2 - 0.1, 1.28, 0.05, { at: [0, 1.7, -D + 0.05], bevel: 0.01, color: main, rough: 0.7 });
    k.box(W * 2, 0.16, D * 2, { at: [0, H - 0.08, 0], bevel: 0.03, color: main, rough: 0.6 });
    for (let i = 0; i < 9; i++) k.box(W * 2 / 9, 0.24, 0.03, { at: [-W + (i + 0.5) * (W * 2 / 9), H - 0.26, D + 0.06], rot: [-0.25, 0, 0], bevel: 0.006, color: i % 2 ? CREAM : main, rough: 0.8 });
    bulbs(k, [-W + 0.06, H - 0.08, D + 0.03], [W - 0.06, H - 0.08, D + 0.03], 11, FUN); for (const s of [1, -1]) bulbs(k, [s * (W + 0.02), H - 0.08, -D + 0.1], [s * (W + 0.02), H - 0.08, D - 0.1], 7, FUN);
    k.box(0.9, 0.62, 1, { at: [1.98, 0.31, 0.1], bevel: 0.03, color: '#8a5a2c', rough: 0.7 }); k.box(0.82, 0.56, 0.92, { at: [1.98, 0.91, 0.1], rot: [0, 0.06, 0], bevel: 0.03, color: '#3f6d9a', rough: 0.6 });
    for (const y of [0.31, 0.91]) k.box(0.4, 0.2, 0.012, { at: [1.98, y, 0.605], bevel: 0.003, color: CREAM });
  };

  /* The horses are drawn in the world, because they go round. */
  MAKE.carousel = (k, o, r) => {
    const W = 2.7, red = { color: '#b8303a', rough: 0.5 };
    k.box(W * 2, 0.26, W * 2, { at: [0, 0.13, 0], bevel: 0.05, ...red }); k.box(W * 2 - 0.2, 0.05, W * 2 - 0.2, { at: [0, 0.275, 0], bevel: 0.01, color: '#9a6b40', rough: 0.7 });
    k.loft([[0.302, 2.4, 2.4], [0.308, 2.35, 2.35], [0.308, 1.2, 1.2], [0.302, 1.15, 1.15]], { seg: 28, open: true, color: '#d9b06a', rough: 0.6 });
    for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { for (let i = 0; i < 9; i++) k.box(0.4, 0.16, 0.02, { at: [-2.2 + i * 0.55, 0.13, W + 0.002], bevel: 0.006, ...(i % 2 ? GOLD : { color: CREAM }) }); bulbs(k, [-2.5, 0.27, W + 0.01], [2.5, 0.27, W + 0.01], 10, ['#ffe2a0'], 0.035); });
    /* The middle: mirrors and gold. */
    k.box(1.3, 2.6, 1.3, { at: [0, 1.6, 0], bevel: 0.1, color: '#c9384a', rough: 0.4 });
    for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { k.box(0.84, 1.9, 0.03, { at: [0, 1.6, 0.655], bevel: 0.04, ...GOLD }); k.box(0.68, 1.7, 0.03, { at: [0, 1.6, 0.67], bevel: 0.03, color: '#dfeaf0', metal: 0.9, rough: 0.08, glow: 0.12 }); bulbs(k, [-0.52, 0.6, 0.66], [-0.52, 2.6, 0.66], 8); bulbs(k, [0.52, 0.6, 0.66], [0.52, 2.6, 0.66], 8); });
    for (const x of [1, -1]) for (const z of [1, -1]) { k.can(0.085, 0.085, 2.6, { at: [x * 2.45, 1.6, z * 2.45], seg: 10, ...GOLD }); for (let i = 0; i < 9; i++) k.box(0.2, 0.05, 0.2, { at: [x * 2.45, 0.5 + i * 0.28, z * 2.45], rot: [0, i * 0.5, 0.2], bevel: 0.02, color: CREAM }); }
    /* A flat roof you can stand on, bright all around. */
    k.box(W * 2, 0.26, W * 2, { at: [0, 3.05, 0], bevel: 0.04, ...red }); k.box(W * 2 - 0.1, 0.03, W * 2 - 0.1, { at: [0, 3.185, 0], bevel: 0.006, color: '#a8842c', rough: 0.7 });
    k.box(W * 2 - 0.2, 0.02, W * 2 - 0.2, { at: [0, 2.91, 0], color: '#ffcf8a', glow: 0.4 });
    for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { for (let i = 0; i < 9; i++) k.slab([[-0.3, 0.14], [0.3, 0.14], [0.24, -0.14], [0, -0.3], [-0.24, -0.14]], 0.03, { at: [-2.4 + i * 0.6, 3.02, W + 0.02], bevel: 0.006, color: i % 2 ? CREAM : '#e0ac3a', rough: 0.6 }); bulbs(k, [-2.6, 3.16, W + 0.04], [2.6, 3.16, W + 0.04], 16, FUN, 0.05); });
  };
  /* One horse on its pole. */
  function horse(k, c) {
    const skin = { color: c, rough: 0.45 }, hoof = { color: '#3a2a20' };
    k.tube([[0, 0, 0], [0, 2.6, 0]], 0.03, { ...GOLD, seg: 7 });
    k.place({ at: [0, 0.95, 0] }, () => {
      k.place({ rot: [Math.PI / 2, 0, 0] }, () => k.loft([[-0.42, 0.12, 0.14], [-0.3, 0.19, 0.21], [0.1, 0.17, 0.19], [0.36, 0.17, 0.2], [0.46, 0.08, 0.1]], { seg: 11, ...skin }));
      k.tube([[0, 0.08, 0.36], [0, 0.34, 0.52], [0, 0.46, 0.58]], [0.13, 0.1, 0.085], { ...skin, seg: 8 }); k.box(0.12, 0.14, 0.32, { at: [0, 0.46, 0.7], rot: [0.5, 0, 0], bevel: 0.04, ...skin }); for (const s of [1, -1]) k.loft([[0, 0.03, 0.02], [0.1, 0.004, 0.004]], { at: [s * 0.045, 0.54, 0.58], seg: 5, ...skin });
      for (const [x, z, a, b] of [[0.1, 0.34, 0.6, 0.9], [-0.1, 0.34, -0.1, 0.5], [0.1, -0.34, -0.6, 0.1], [-0.1, -0.34, -0.2, 0.3]]) { const kx = z + Math.sin(a) * 0.26, ky = -0.1 - Math.cos(a) * 0.26; k.tube([[x, -0.1, z], [x, ky, kx], [x, ky - Math.cos(b) * 0.24, kx - Math.sin(b) * 0.24]], [0.07, 0.045, 0.035], { ...skin, seg: 6 }); k.box(0.06, 0.05, 0.08, { at: [x, ky - Math.cos(b) * 0.24, kx - Math.sin(b) * 0.24], bevel: 0.01, ...hoof }); }
      k.box(0.3, 0.05, 0.34, { at: [0, 0.2, 0], bevel: 0.02, color: '#c8322c' }); k.box(0.4, 0.2, 0.26, { at: [0, 0.08, 0], bevel: 0.04, color: '#3a6fc0' }); k.box(0.24, 0.07, 0.12, { at: [0, 0.24, -0.13], bevel: 0.03, ...GOLD });
      for (let i = 0; i < 5; i++) k.ball([0.03, 0.07, 0.05], { at: [0, 0.2 + i * 0.08, 0.36 + i * 0.045], ...GOLD, seg: 6, rows: 4 }); k.tube([[0, 0.08, -0.42], [0, 0.02, -0.56], [0, -0.22, -0.6]], [0.05, 0.07, 0.01], { ...GOLD, seg: 6 });
    });
  }

  MAKE.striker = (k) => {
    k.box(0.9, 0.14, 0.9, { at: [0, 0.07, 0], bevel: 0.04, color: '#b8303a' }); k.can(0.2, 0.2, 0.12, { at: [0, 0.2, 0.3], seg: 14, color: '#2a2a2e' });
    k.box(0.5, 4.8, 0.14, { at: [0, 2.5, -0.05], bevel: 0.03, color: CREAM, rough: 0.6 });
    for (let i = 0; i < 9; i++) k.box(0.34, 0.36, 0.03, { at: [0, 0.6 + i * 0.46, 0.03], bevel: 0.01, color: FUN[[3, 3, 3, 2, 2, 2, 5, 0, 0][i]], glow: i < 6 ? 1.2 : 0.35, rough: 0.4 });
    for (const s of [1, -1]) bulbs(k, [s * 0.27, 0.4, 0.03], [s * 0.27, 4.8, 0.03], 18);
    k.ball([0.26, 0.2, 0.2], { at: [0, 5.05, 0.02], ...GOLD, seg: 14, rows: 7 }); k.can(0.3, 0.27, 0.05, { at: [0, 4.9, 0.02], seg: 14, ...GOLD });
    k.tube([[0.34, 0.14, 0.36], [0.4, 0.95, 0.1]], 0.025, { color: '#8a6a42', seg: 6 }); k.can(0.11, 0.11, 0.26, { at: [0.33, 0.24, 0.38], rot: [0, 0, Math.PI / 2], seg: 10, color: '#6a4a2c' });
  };
  MAKE.dodgem = (k, o, r) => {
    const c = FUN[(o.look || 0) % 6];
    k.loft([[0.1, 0.6, 0.92], [0.2, 0.65, 0.97], [0.3, 0.65, 0.97], [0.36, 0.6, 0.92]], { seg: 20, square: 3, crisp: true, color: '#1d1f22', rough: 0.95 });
    k.loft([[0.3, 0.56, 0.88], [0.46, 0.56, 0.86], [0.66, 0.46, 0.7], [0.72, 0.36, 0.56]], { seg: 20, square: 3, crisp: true, color: c, rough: 0.25, metal: 0.3 });
    k.box(0.62, 0.14, 0.7, { at: [0, 0.67, -0.12], bevel: 0.04, color: '#18191c', rough: 0.9 }); k.box(0.6, 0.2, 0.14, { at: [0, 0.64, -0.5], rot: [-0.2, 0, 0], bevel: 0.05, color: '#e8e2d0' });
    k.tube([[0, 0.6, 0.35], [0, 0.72, 0.18]], 0.025, { ...STEEL, seg: 5 }); for (const s of [1, -1]) { k.ball([0.1, 0.1, 0.05], { at: [s * 0.3, 0.48, 0.83], color: '#fff2c8', glow: 2, seg: 9, rows: 5 }); k.box(0.02, 0.06, 1.2, { at: [s * 0.555, 0.46, 0], bevel: 0.006, color: '#fff', glow: 0.7 }); }
    k.slab([[-0.1, -0.14], [0.1, -0.14], [0.06, 0.14], [-0.06, 0.14]], 0.02, { at: [0, 0.7, 0.42], rot: [-1.2, 0, 0], color: '#fff', bevel: 0.004 });
  };
  MAKE.bench = (k) => { for (const z of [0.7, -0.7]) { k.box(0.5, 0.06, 0.07, { at: [0, 0.4, z], bevel: 0.02, ...BLACK }); for (const s of [1, -1]) k.tube([[s * 0.2, 0.4, z], [s * 0.26, 0.02, z]], 0.03, { ...BLACK, seg: 6 }); } for (let i = 0; i < 4; i++) k.box(0.13, 0.05, 2, { at: [-0.22 + i * 0.147, 0.455, 0], bevel: 0.015, color: i % 2 ? '#c8322c' : CREAM, rough: 0.6 }); };
  MAKE.popcorn = (k, o, r) => {
    const c = ['#c8322c', '#2c74a8', '#c04a8a'][(o.look || 0) % 3];
    k.box(1.5, 0.74, 0.86, { at: [0, 0.62, 0], bevel: 0.05, color: c, rough: 0.5 }); k.box(1.2, 0.4, 0.02, { at: [0, 0.62, 0.44], bevel: 0.01, color: CREAM }); for (let i = 0; i < 5; i++) k.box(0.13, 0.22, 0.02, { at: [-0.42 + i * 0.21, 0.62, 0.455], bevel: 0.005, color: c });
    for (const s of [1, -1]) k.place({ at: [s * 0.5, 0.28, 0.46], rot: [0, 0, 0] }, () => { const pts = []; for (let i = 0; i <= 14; i++) pts.push([Math.sin((i / 14) * TAU) * 0.26, Math.cos((i / 14) * TAU) * 0.26, 0]); k.tube(pts, 0.022, { ...GOLD, seg: 5 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.tube([[0, 0, 0], [Math.sin(a) * 0.26, Math.cos(a) * 0.26, 0]], 0.01, { ...GOLD, seg: 4 }); } });
    k.box(1.4, 0.06, 0.8, { at: [0, 1.02, 0], bevel: 0.02, ...GOLD });
    k.box(1.28, 0.66, 0.66, { at: [0, 1.38, 0], bevel: 0.02, color: '#fff0c4', glow: 0.55, rough: 0.4 }); for (let i = 0; i < 46; i++) k.ball(0.06, { at: [(r() - 0.5) * 1.24, 1.08 + r() * 0.34, (r() < 0.5 ? 1 : -1) * 0.335], color: r() < 0.5 ? '#fff6d8' : '#ffe08a', glow: 0.4, seg: 5, rows: 3 });
    for (const x of [1, -1]) for (const z of [1, -1]) k.box(0.05, 1.0, 0.05, { at: [x * 0.68, 1.5, z * 0.36], bevel: 0.01, ...GOLD });
    for (let i = 0; i < 8; i++) k.box(0.2, 0.09, 0.95, { at: [-0.7 + i * 0.2, 2.05, 0], bevel: 0.02, color: i % 2 ? CREAM : c });
    bulbs(k, [-0.75, 1.98, 0.48], [0.75, 1.98, 0.48], 9);
  };
  MAKE.bouncy = (k) => {
    const col = ['#ffcf3a', '#ff4a6a', '#35b4ff'];
    k.box(3.5, 0.44, 3.5, { at: [0, 0.22, 0], bevel: 0.14, color: '#ff8a3a', rough: 0.35 });
    for (let i = 0; i < 6; i++) k.place({ at: [-1.42 + i * 0.57, 0.33, 0], rot: [Math.PI / 2, 0, 0] }, () => k.loft([[-1.7, 0.1, 0.06], [-1.6, 0.28, 0.17], [1.6, 0.28, 0.17], [1.7, 0.1, 0.06]], { seg: 9, color: col[i % 3], rough: 0.32 }));
    for (const x of [1, -1]) for (const z of [1, -1]) { k.loft([[0.1, 0.28, 0.28], [0.4, 0.34, 0.34], [1.1, 0.3, 0.3], [1.3, 0.34, 0.34], [1.42, 0.26, 0.26], [1.5, 0.08, 0.08]], { at: [x * 1.55, 0, z * 1.55], seg: 13, color: col[x > 0 ? 1 : 2], rough: 0.32 }); k.loft([[1.44, 0.24, 0.24], [2.0, 0.02, 0.02]], { at: [x * 1.55, 0, z * 1.55], seg: 11, color: '#ffcf3a', rough: 0.32 }); }
  };
  MAKE.balloons = (k, o, r) => {
    k.can(0.12, 0.1, 0.2, { at: [0, 0.1, 0], seg: 8, color: '#6a6f76', rough: 0.7 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.12 + (i % 3) * 0.22, y = 2.0 + (i % 4) * 0.27 + r() * 0.15, x = Math.sin(a) * d, z = Math.cos(a) * d, c = FUN[(i + (o.look || 0)) % 6]; k.tube([[0, 0.2, 0], [x * 0.3, 1.1, z * 0.3], [x, y - 0.24, z]], 0.007, { color: '#e8e8e8', seg: 3 }); k.loft([[-0.25, 0.02, 0.02], [-0.2, 0.05, 0.05], [-0.05, 0.17, 0.17], [0.08, 0.2, 0.2], [0.2, 0.13, 0.13], [0.24, 0.02, 0.02]], { at: [x, y, z], seg: 11, color: c, rough: 0.18, glow: 0.35 }); }
  };
  MAKE.parklamp = (k, o) => {
    const c = NEON[o.color] || '#ffb45e', iron = { color: '#23313a', rough: 0.45, metal: 0.6 };
    k.can(0.2, 0.13, 0.4, { at: [0, 0.2, 0], seg: 10, ...iron }); k.can(0.065, 0.05, 3.4, { at: [0, 1.9, 0], seg: 9, ...iron }); for (const y of [0.9, 2.2]) k.can(0.09, 0.09, 0.05, { at: [0, y, 0], seg: 9, ...GOLD });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.tube([[0, 3.2, 0], [Math.sin(a) * 0.28, 3.3, Math.cos(a) * 0.28], [Math.sin(a) * 0.34, 3.5, Math.cos(a) * 0.34]], 0.025, { ...iron, seg: 5 }); k.ball(0.14, { at: [Math.sin(a) * 0.34, 3.62, Math.cos(a) * 0.34], ...light(c, 2.8), seg: 11, rows: 7 }); }
    k.ball(0.17, { at: [0, 3.84, 0], ...light(c, 3), seg: 11, rows: 7 });
  };
  MAKE.hedge = (k, o, r) => { k.block(0.5, 0.86, 2.8, { at: [0, 0.47, 0], color: '#1f3a1c', rough: 1 }); k.box(0.7, 0.2, 3, { at: [0, 0.1, 0], bevel: 0.03, color: '#7a4a34', rough: 0.9 }); for (let i = 0; i < 4; i++) leaves(k, [0, 0.6, -1.12 + i * 0.75], [0.34, 0.44, 0.44], 70, 0.17, ['#3f7a34', '#2f6630', '#56913f'], r, { wide: 0.5 }); for (let i = 0; i < 12; i++) k.ball(0.03, { at: [(r() - 0.5) * 0.74, 0.4 + r() * 0.62, (r() - 0.5) * 2.8], color: FUN[i % 6], glow: 2, seg: 5, rows: 3 }); };

  /* Coloured paving in rings and stars, still wet from the last shower. */
  const parkGround = (list, rings) => `
    {
      ${NOISE}
      vec2 tile = w * vec2(1.55, 1.55) + vec2(step(1.0, mod(w.y * 1.55, 2.0)) * 0.5, 0.0), f = abs(fract(tile) - 0.5), id = floor(tile);
      float joint = smoothstep(0.45, 0.485, max(f.x, f.y)), h = ${HASH('id')};
      vec3 pave = mix(vec3(0.1, 0.085, 0.105), vec3(0.17, 0.145, 0.165), h * 0.6 + fine * 0.4);
      ${rings.map(([x, z, r, a, b]) => `{ vec2 q = w - vec2(${glsl(x)}, ${glsl(z)}); float d = length(q), an = atan(q.x, q.y); float on = 1.0 - smoothstep(${glsl(r)}, ${glsl(r + 0.06)}, d), ray = step(0.0, sin(an * 12.0)), rim = smoothstep(${glsl(r - 0.42)}, ${glsl(r - 0.38)}, d); vec3 cc = mix(vec3(${a}), vec3(${b}), ray); cc = mix(cc, vec3(0.3, 0.24, 0.1), rim); pave = mix(pave, cc * (0.65 + 0.4 * h), on); }`).join('\n      ')}
      vec3 g = pave * (1.0 - 0.55 * joint);
      float side = abs(w.x - 0.4), way = smoothstep(2.9, 2.85, side) * smoothstep(2.6, 2.65, side);
      g = mix(g, vec3(0.34, 0.25, 0.08) * (0.7 + 0.5 * fine), way * 0.8);
      /* Tickets, popcorn and confetti that nobody swept up. */
      vec2 bit = w * 3.7, bc = floor(bit), bf = fract(bit) - 0.5; float bh = ${HASH('bc')}, ba = bh * 40.0; bf = mat2(cos(ba), sin(ba), -sin(ba), cos(ba)) * bf;
      float scrap = step(0.86, bh) * step(abs(bf.x), 0.16) * step(abs(bf.y), 0.09);
      g = mix(g, vec3(0.5) + 0.35 * cos(vec3(0.0, 2.1, 4.2) + bh * 60.0), scrap * 0.7);
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2, pool = smoothstep(0.62 - uWet * 0.08, 0.655 - uWet * 0.08, dip) * step(length(w), 46.0);
      g = mix(g * (1.0 - 0.25 * uWet), vec3(0.3, 0.29, 0.34), pool);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(0.45 + 0.3 * fine, 0.05, pool);
      surfMetal = pool * 0.9;
      vec2 wave = texture2D(uDetail, w * 0.22 + uTime * vec2(0.021, 0.013)).ba + texture2D(uDetail, w * 0.31 - uTime * vec2(0.017, 0.024)).ba - 1.0;
      slope = mix(slope * 0.35 * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * (0.05 + 0.1 * uWet), pool);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.15)}
      vec3 ray3 = normalize(vec3(w.x, 0.0, w.y) - cameraPosition);
      vec2 flat2 = normalize(ray3.xz + 1e-4) + wave * 0.12;
      float climb = max(0.02, -ray3.y) / max(0.05, length(ray3.xz)) * (1.0 + (grit - 0.5) * 0.5);
      vec3 mirror = vec3(0.0);
        ${mirrors(list)}
      surfLight += mirror * uLamp * (0.08 + 0.14 * uWet + 0.7 * pool) * smoothstep(0.9, 0.35, -ray3.y);
      surfLight += glowing * (0.05 + 0.6 * dot(diffuseColor.rgb, vec3(0.6)) + 0.05 * grit) * uLamp;
    }`;

  const parkEdge = (k, half, r) => sides(half, 2.75, [{ x: 0, wide: 2.8 }], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2;
    if (open) { k.place({ at: place(mid, 0, 0.55), rot: turned(side) }, () => { for (const x of [-0.95, 0, 0.95]) { k.can(0.16, 0.14, 1.05, { at: [x, 0.52, 0], seg: 10, ...STEEL }); k.ball(0.07, { at: [x, 1.12, 0], ...light('red', 2.4), seg: 8, rows: 5 }); } for (let q = 0; q < 3; q++) k.tube([[0, 0.8, 0], [Math.cos(q * 2.09) * 0.5, 0.72, Math.sin(q * 2.09) * 0.5]], 0.03, { ...STEEL, seg: 6 }); k.box(2.6, 0.06, 0.12, { at: [0, 0.96, 0], bevel: 0.02, ...STEEL }); }); return; }
    k.place({ at: place(mid, 0, 0.55), rot: turned(side) }, () => { k.box(b - a, 0.4, 0.4, { at: [0, 0.2, 0], bevel: 0.04, color: '#5a3f4a', rough: 0.8 }); for (let q = 0; q < 7; q++) { const x = -(b - a) / 2 + (q + 0.5) * ((b - a) / 7); k.box(0.24, 1.25, 0.05, { at: [x, 1.0, 0], bevel: 0.015, color: [RED, CREAM][q % 2], rough: 0.7 }); k.loft([[0, 0.12, 0.025], [0.16, 0.01, 0.01]], { at: [x, 1.62, 0], seg: 4, twist: 0.5, color: [RED, CREAM][q % 2] }); } k.box(b - a, 0.08, 0.1, { at: [0, 1.3, 0], bevel: 0.02, ...GOLD }); });
    k.place({ at: place(a, 0, 0.55), rot: turned(side) }, () => { k.box(0.22, 2.0, 0.22, { at: [0, 1, 0], bevel: 0.04, color: '#7a2a3a', rough: 0.6 }); k.ball(0.17, { at: [0, 2.15, 0], ...light(['pink', 'blue', 'amber', 'green'][(i + side) % 4], 2.6), seg: 10, rows: 6 }); });
  });

  function outsidePark(w, far, r) {
    const steel = { color: '#8d949c', rough: 0.5, metal: 0.6 };
    /* The big wheel, turning slowly, with cabins that stay upright. */
    const hub = [-19, 17.5, -44], R = 15, k = new CS.Sculpt(), n = 14;
    for (const z of [1.1, -1.1]) { for (const rr of [R, R * 0.62]) { const pts = []; for (let i = 0; i <= 42; i++) pts.push([Math.sin((i / 42) * TAU) * rr, Math.cos((i / 42) * TAU) * rr, z]); k.tube(pts, 0.16, { ...steel, color: '#d8dde2', seg: 5 }); } for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.tube([[0, 0, z], [Math.sin(a) * R, Math.cos(a) * R, z]], 0.07, { ...steel, seg: 4 }); for (let q = 2; q < 9; q++) k.ball(0.15, { at: [Math.sin(a) * R * (q / 9), Math.cos(a) * R * (q / 9), z * 1.12], ...light(['pink', 'blue', 'amber', 'green', 'violet'][i % 5], 3.4), seg: 5, rows: 3 }); } for (let i = 0; i < 56; i++) { const a = (i / 56) * TAU; k.ball(0.17, { at: [Math.sin(a) * R, Math.cos(a) * R, z * 1.18], ...light(i % 2 ? 'amber' : 'pink', 3.4), seg: 5, rows: 3 }); } }
    k.place({ rot: [Math.PI / 2, 0, 0] }, () => k.can(1.1, 1.1, 3, { seg: 14, ...light('pink', 1.6) }));
    const big = piece(w, k, false); big.position.set(...hub);
    const cab = new CS.Sculpt(); cab.loft([[-1.9, 0.7, 0.7], [-1.7, 0.95, 0.95], [-0.9, 1, 1]], { seg: 10, color: '#ffffff', rough: 0.5, glow: 0.12 }); cab.loft([[-0.15, 1.05, 1.05], [0.1, 0.5, 0.5], [0.2, 0.05, 0.05]], { seg: 10, color: '#ffffff', rough: 0.5, glow: 0.12 }); cab.can(0.75, 0.75, 0.75, { at: [0, -0.52, 0], seg: 8, color: '#ffd48a', glow: 1.0 });
    const cabs = new T.InstancedMesh(cab.geometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#2a2030' }), n), tint = new T.Color(), m4 = new T.Matrix4(); cabs.frustumCulled = false; for (let i = 0; i < n; i++) cabs.setColorAt(i, tint.set(FUN[i % 6])); w.group.add(cabs);
    for (const s of [1, -1]) for (const z of [2.2, -2.2]) far.tube([[hub[0], hub[1], hub[2] + z * 0.8], [hub[0] + s * 8, 0, hub[2] + z * 1.4]], 0.35, { ...steel, seg: 6 });
    /* A roller coaster: hills, a loop and a train that never stops. */
    const line = new T.CatmullRomCurve3([[26, 3, 10], [30, 3.4, -4], [31, 9, -18], [27, 19, -32], [16, 21, -43], [8, 8, -48], [12, 3, -56], [24, 6, -56], [34, 14, -47], [40, 16, -30], [41, 6, -14], [42, 3, 0], [39, 9, 12], [32, 7, 20]].map((p) => new T.Vector3(...p)), true), N = 130, L = [], M = [], up = new T.Vector3(0, 1, 0), side = new T.Vector3();
    for (let i = 0; i <= N; i++) { const p = line.getPoint(i / N), d = line.getTangent(i / N); side.crossVectors(d, up).normalize(); L.push([p.x + side.x * 0.55, p.y, p.z + side.z * 0.55]); M.push([p.x - side.x * 0.55, p.y, p.z - side.z * 0.55]); if (i % 2 === 0) far.tube([L[i], M[i]], 0.07, { color: '#e8c23a', seg: 4 }); if (i % 5 === 0) { far.tube([[p.x, p.y - 0.2, p.z], [p.x, -0.4, p.z]], 0.17, { ...steel, color: '#c9ced4', seg: 5 }); if (p.y > 8) far.tube([[p.x, p.y * 0.6, p.z], [p.x + side.x * 2.6, -0.4, p.z + side.z * 2.6]], 0.11, { ...steel, seg: 4 }); } if (i % 3 === 0) far.ball(0.13, { at: [p.x, p.y - 0.35, p.z], ...light(['blue', 'pink', 'green'][(i / 3) % 3], 3.2), seg: 5, rows: 3 }); }
    for (const pts of [L, M]) far.tube(pts, 0.12, { color: '#d8342e', rough: 0.4, metal: 0.4, seg: 5 });
    const cars = Array.from({ length: 5 }, (_, i) => { const q = new CS.Sculpt(); q.box(1.3, 0.7, 1.9, { at: [0, 0.6, 0], bevel: 0.2, color: i ? '#35b4ff' : '#ffc23a', rough: 0.3, metal: 0.3 }); q.box(1.0, 0.6, 0.3, { at: [0, 1.05, -0.6], bevel: 0.1, color: '#1d1f22' }); if (!i) for (const s of [1, -1]) q.ball(0.16, { at: [s * 0.4, 0.65, 0.98], ...light('white', 3), seg: 7, rows: 4 }); return piece(w, q, false); }), at = new T.Vector3(), to = new T.Vector3();
    /* More tents and stalls behind the fence, and a gate with the name of the place. */
    for (const p of [{ kind: 'tent', x: -23, z: -14, look: 1 }, { kind: 'tent', x: 21.5, z: 14, look: 0 }, { kind: 'tent', x: -14, z: 25, look: 0 }, { kind: 'tent', x: 8.5, z: -24, look: 1 }, { kind: 'booth', x: 21.5, z: -9, rot: -1.5, look: 1 }, { kind: 'booth', x: -21, z: 2, rot: 1.5, look: 2 }, { kind: 'booth', x: -7, z: -21.5, rot: 0.1, look: 0 }, { kind: 'booth', x: 8, z: 22, rot: 3.1, look: 2 }, { kind: 'striker', x: -20.4, z: -5 }, { kind: 'popcorn', x: 4.8, z: -20, look: 1 }, { kind: 'balloons', x: 3.6, z: 19.6, look: 1 }, { kind: 'balloons', x: -3.8, z: -19.4, look: 2 }]) CS.addProp(far, { rot: 0, ...p });
    for (const s of [1, -1]) { far.box(0.7, 6.4, 0.7, { at: [s * 4.4, 3.2, -18], bevel: 0.08, color: '#7a2a3a' }); bulbs(far, [s * 4.4, 0.6, -17.6], [s * 4.4, 6.2, -17.6], 12, FUN, 0.1); far.ball(0.5, { at: [s * 4.4, 6.8, -18], ...light('amber', 2.6), seg: 12, rows: 8 }); }
    far.box(9.6, 1.9, 0.4, { at: [0, 6.0, -18], bevel: 0.1, color: '#5a1f4a' }); bulbs(far, [-4.6, 6.86, -17.76], [4.6, 6.86, -17.76], 24, ['#ffe2a0'], 0.09); bulbs(far, [-4.6, 5.14, -17.76], [4.6, 5.14, -17.76], 24, ['#ffe2a0'], 0.09);
    word(w, 'FUN FAIR', [0, 6.0, -17.75], 0, 8.4, 1.5, '#ffd23a', '#ff3a6a');
    /* Little lights on strings from lamp to lamp. */
    const lamps = w.map.props.filter((p) => p.kind === 'parklamp');
    lamps.forEach((p, i) => { const q = lamps[(i + 1) % lamps.length], n2 = Math.round(Math.hypot(p.x - q.x, p.z - q.z) / 0.8); if (n2 > 24) return; CS.addWire(far, [p.x, 3.7, p.z], [q.x, 3.7, q.z], 0.8, 0.012); for (let j = 1; j < n2; j++) { const u = j / n2; far.ball(0.05, { at: [p.x + (q.x - p.x) * u, 3.64 - Math.sin(u * Math.PI) * 0.8, p.z + (q.z - p.z) * u], color: FUN[j % 6], glow: 2.6, seg: 5, rows: 3 }); } });
    w.glowLamps([...lamps.map((p) => [p.x, 3.7, p.z, 3, NEON[p.color]]), ...w.map.props.filter((p) => p.kind === 'tent').map((p) => [...world(p, 0, 1.4, 3), 2.6, '#ffb060']), ...w.map.props.filter((p) => p.kind === 'carousel').map((p) => [p.x, 2.4, p.z, 5, '#ffcf8a']), [-4.4, 6.8, -18, 3, '#ffae2e'], [4.4, 6.8, -18, 3, '#ffae2e']]);
    /* The horses. */
    const ring = w.map.props.find((p) => p.kind === 'carousel'), herd = [];
    if (ring) for (let i = 0; i < 6; i++) { const q = new CS.Sculpt(); horse(q, ['#f2ead8', '#3a2c2a', '#c9925a', '#e8e4ee', '#8a4a3a', '#d8b0c0'][i]); const m = piece(w, q); m.position.y = 0.3; herd.push(m); }
    w.tick = (dt, t) => {
      big.rotation.z = -t * 0.09;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.09; m4.makeTranslation(hub[0] + Math.sin(a) * R, hub[1] + Math.cos(a) * R + 0.2, hub[2]); cabs.setMatrixAt(i, m4); }
      cabs.instanceMatrix.needsUpdate = true;
      /* Slow on the way up, fast on the way down. */
      cars.forEach((c, i) => { const u = (((t * 0.045 + Math.sin(t * 0.283) * 0.03 - i * 0.0135) % 1) + 1) % 1; line.getPoint(u, at); line.getTangent(u, to); c.position.copy(at); c.lookAt(to.add(at)); });
      herd.forEach((m, i) => { const a = (i / 6) * TAU - t * 0.42; m.position.set(ring.x + Math.sin(a) * 1.72, 0.3, ring.z + Math.cos(a) * 1.72); m.rotation.y = a - Math.PI / 2; });
    };
  }
  /* A word in lights. */
  function word(w, text, at, turn, wide, high, fill, glow) {
    const tex = CS.drawTexture(1024, 192, (g) => { g.clearRect(0, 0, 1024, 192); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px Archivo, Arial, sans-serif'; g.lineWidth = 14; g.strokeStyle = glow; g.shadowColor = glow; g.shadowBlur = 26; g.strokeText(text, 512, 102); g.fillStyle = fill; g.fillText(text, 512, 102); });
    const m = new T.Mesh(new T.PlaneGeometry(wide, high), CS.fogged(new T.MeshBasicMaterial({ map: tex, transparent: true, color: new T.Color().setRGB(1.6, 1.6, 1.6) })));
    m.position.set(...at); m.rotation.y = turn; w.group.add(m);
  }

  /* Always night here, but never dark. */
  const FAIR = CS.moods({
    day: { fog: C(0.055, 0.04, 0.09), thick: 0.0095, low: 0.014, lie: 0.5, drift: 0.7, glow: C(0.4, 0.16, 0.3), sky: C(0.014, 0.016, 0.05), sunAt: [-0.4, 0.55, -0.68], sun: C(0.7, 0.7, 1), power: 1.4, top: C(0.34, 0.3, 0.58), under: C(0.36, 0.2, 0.2), fill: 1.7, env: 0.5, wet: 0.35, torch: 0.2, rain: 0, motes: 0, lamp: 1, moon: 0.8 },
    dusk: { fog: C(0.13, 0.05, 0.08), thick: 0.011, low: 0.016, lie: 0.5, drift: 0.8, glow: C(0.85, 0.3, 0.2), sky: C(0.045, 0.02, 0.08), sunAt: [0.46, 0.3, -0.82], sun: C(1, 0.6, 0.55), power: 1.6, top: C(0.46, 0.26, 0.5), under: C(0.32, 0.18, 0.16), fill: 1.6, env: 0.48, wet: 0.4, torch: 0.2, rain: 0, motes: 0.3, lamp: 1, moon: 0.3 },
    storm: { fog: C(0.024, 0.026, 0.06), thick: 0.016, low: 0.026, lie: 0.5, drift: 0.8, glow: C(0.2, 0.12, 0.34), sky: C(0.007, 0.009, 0.026), sunAt: [0.35, 0.6, -0.62], sun: C(0.6, 0.72, 1), power: 1.0, top: C(0.22, 0.22, 0.5), under: C(0.28, 0.12, 0.2), fill: 1.5, env: 0.42, wet: 1, torch: 0.75, rain: 0.8, motes: 0, lamp: 1.05 },
  });

  /* ================= volcano ================= */

  const LAVA = '#ff3806', ASH = ['#3b3836', '#322f2e', '#45403d'];
  /* Dark rock with fire showing through some of its cracks. */
  const burnt = (seed, much = 0.12) => ({ rough: 0.95, paint: (x, y, z) => { const n = Math.sin(x * 5.1 + seed) * Math.sin(y * 4.3 + seed * 2.1) * Math.sin(z * 4.7 + seed * 1.3), hot = Math.abs(n) < much * 0.16 && y > 0.04; return hot ? { color: LAVA, glow: 1.1, dim: 1 } : { color: ASH[Math.floor(Math.abs(n * 40)) % 3], dim: 0.8 + n * 0.5 }; } });
  const column = (k, x, z, h, R, r, seed) => { k.loft([[-0.05, R, R], [h - 0.05, R * 0.985, R * 0.985], [h, R * 0.9, R * 0.9]], { at: [x, 0, z], rot: [0, 0.2, 0], seg: 6, flat: true, color: ASH[Math.floor(r() * 3)], rough: 0.9, dim: 0.85 + r() * 0.45 }); if (r() < 0.3) k.loft([[h * 0.2, R * 1.01, R * 1.01], [h * 0.24, R * 1.01, R * 1.01]], { at: [x, 0, z], rot: [0, 0.2, 0], seg: 6, flat: true, open: true, color: LAVA, glow: 1.3 }); };
  /* Six-sided pillars in steps. */
  MAKE.basalt = (k, o, r) => {
    k.box(2.0, 0.6, 2.0, { at: [0, 0.3, 0], bevel: 0.05, color: LAVA, glow: 0.8, rough: 1 }); k.box(1.1, 1.4, 1.1, { at: [-0.25, 0.7, 0.2], bevel: 0.05, color: '#2a2726' });
    const R = 0.29, w = R * 1.74, d = R * 1.5;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * w - 0.05, z = j * d; if (Math.abs(x) > 1.05 || Math.abs(z) > 1.05) continue; const up = Math.abs(x + 0.25) < 0.62 && Math.abs(z - 0.2) < 0.62; column(k, x, z, up ? 1.52 + r() * 0.05 : 0.76 + r() * 0.06, R, r); }
  };
  MAKE.spire = (k, o, r) => {
    const s = (o.look || 0) * 1.7, p = [], t = [], seg = 9, rows = 8;
    for (let j = 0; j <= rows; j++) { const u = j / rows, R = (0.86 - u * 0.66) * (1 + 0.25 * Math.sin(u * 9 + s)); for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, q = R * (0.8 + r() * 0.4); p.push(Math.sin(a) * q + Math.sin(u * 2.4 + s) * 0.18, u * 4.3 - 0.1, Math.cos(a) * q); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
    const top = p.length / 3; p.push(Math.sin(2.4 + s) * 0.18, 4.5, 0); for (let i = 0; i < seg; i++) t.push(top, rows * seg + i, rows * seg + ((i + 1) % seg));
    k.flat(p, t, burnt(s, 0.2)); for (let i = 0; i < 4; i++) { const a = r() * TAU; k.place({ at: [Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8], scale: 0.16 + r() * 0.2 }, () => boulder(k, 1, 0.9, ASH[i % 3], r, 8)); }
  };
  MAKE.lavarock = (k, o, r) => {
    boulder(k, 1.02, 0.95, '#3a3634', r); const s = (o.look || 0) * 2.3;
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + s, pts = []; for (let q = 0; q <= 6; q++) { const u = q / 6, b = a + Math.sin(u * 5 + i) * 0.35, R = 1.0 * Math.cos(u * 1.35) + 0.05; pts.push([Math.sin(b) * R, Math.sin(u * 1.4) * 0.95 + 0.0, Math.cos(b) * R]); } k.tube(pts, [0.05, 0.045, 0.05, 0.035, 0.04, 0.03, 0.01], { color: LAVA, glow: 1.3, seg: 4 }); }
    for (let i = 0; i < 5; i++) { const a = r() * TAU, d = 1.15 + r() * 0.5; k.place({ at: [Math.sin(a) * d, 0, Math.cos(a) * d], scale: 0.12 + r() * 0.13 }, () => boulder(k, 1, 0.8, '#413c39', r, 7)); }
  };
  /* Steam comes out of it. Stand on it and up you go. */
  MAKE.vent = (k, o, r) => {
    k.loft([[0, 0.66, 0.66], [0.18, 0.56, 0.56], [0.36, 0.42, 0.42], [0.42, 0.36, 0.36]], { seg: 14, open: 'top', flat: true, color: '#54483f', rough: 1, paint: (x, y) => ({ color: y > 0.3 ? '#c9b23a' : '#5a4c40', dim: 0.85 + 0.3 * Math.sin(x * 14) }) });
    k.loft([[0.4, 0.38, 0.38], [0.3, 0.3, 0.3], [0.24, 0.02, 0.02]], { seg: 14, color: '#ffb03a', glow: 2.2, rough: 1 });
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 0.55 + r() * 0.25; k.place({ at: [Math.sin(a) * d, 0, Math.cos(a) * d], scale: 0.07 + r() * 0.08 }, () => boulder(k, 1, 0.9, i % 2 ? '#c9b23a' : '#5a4c40', r, 6)); }
  };
  /* Where the people lived who came to look at the volcano. */
  MAKE.lab = (k, o, r) => {
    const W = 2.4, D = 1.8, H = 2.8, skin = o.look ? { color: '#c9682a', rough: 0.55, metal: 0.25, wear: 0.4 } : { color: '#c6c8c4', rough: 0.55, metal: 0.25, wear: 0.4 }, trim = { color: '#35383c', rough: 0.6, metal: 0.5, wear: 0.3 };
    k.block(W * 2 - 0.1, H - 0.1, D * 2 - 0.1, { at: [0, H / 2 - 0.05, 0], ...skin });
    for (const [x, z, turn, w] of [[0, D - 0.03, 0, W * 2], [0, -D + 0.03, Math.PI, W * 2], [W - 0.03, 0, Math.PI / 2, D * 2], [-W + 0.03, 0, -Math.PI / 2, D * 2]]) k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) k.box(0.13, H - 0.5, 0.06, { at: [-w / 2 + (i + 0.5) * (w / n), H / 2, 0], bevel: 0.02, ...skin });
      for (const y of [0.13, H - 0.14]) k.box(w, 0.24, 0.1, { at: [0, y, 0], bevel: 0.02, ...trim }); k.box(w, 0.16, 0.07, { at: [0, 2.28, 0.0], bevel: 0.01, color: '#d99a1c', rough: 0.6 });
      if (turn) { k.box(1.5, 0.8, 0.08, { at: [0, 1.5, 0.02], bevel: 0.05, ...trim }); k.box(1.34, 0.64, 0.06, { at: [0, 1.5, 0.05], bevel: 0.03, color: '#ffcf8a', glow: 0.9, rough: 0.2 }); k.box(0.04, 0.64, 0.05, { at: [0, 1.5, 0.08], ...trim }); }
    });
    k.box(0.96, 2.05, 0.1, { at: [1.74, 1.03, D], bevel: 0.03, ...trim }); k.box(0.8, 1.9, 0.08, { at: [1.74, 0.99, D + 0.03], bevel: 0.02, color: '#8d9499', rough: 0.4, metal: 0.6 }); k.box(0.4, 0.3, 0.03, { at: [1.74, 1.5, D + 0.08], bevel: 0.01, color: '#ffcf8a', glow: 1.1 }); k.box(0.2, 0.06, 0.05, { at: [1.74, 2.2, D + 0.05], ...light('red', 2.4) });
    steps(k, -2.19, 2.35, 8, H, trim, { color: '#8d9499', rough: 0.45, metal: 0.7, wear: 0.4 });
    k.box(W * 2, 0.1, D * 2, { at: [0, H - 0.05, 0], bevel: 0.02, color: '#4a4d50', rough: 0.8, metal: 0.3 });
    for (let i = 0; i < 6; i++) k.box(W * 2 - 0.3, 0.012, 0.04, { at: [0, H + 0.002, -1.4 + i * 0.56], bevel: 0.003, ...trim });
  };
  MAKE.drill = (k, o, r) => {
    const y = { color: '#d9951f', rough: 0.5, metal: 0.3, wear: 0.45 }, d = { color: '#2a2c2f', rough: 0.7, metal: 0.5, wear: 0.3 };
    for (const s of [1, -1]) { k.place({ at: [s * 0.72, 0.3, -0.2], rot: [0, 0, Math.PI / 2] }, () => k.loft([[-0.2, 0.28, 1.35], [0.2, 0.28, 1.35]], { seg: 20, square: 3.4, crisp: true, ...d })); for (let i = 0; i < 5; i++) k.can(0.2, 0.2, 0.44, { at: [s * 0.72, 0.29, -1.2 + i * 0.5], rot: [0, 0, Math.PI / 2], seg: 12, color: '#5a5f63', metal: 0.6 }); for (let i = 0; i < 12; i++) k.box(0.42, 0.05, 0.1, { at: [s * 0.72, 0.585, -1.4 + i * 0.22], bevel: 0.01, ...d, dim: 0.7 }); }
    k.box(1.0, 0.5, 2.5, { at: [0, 0.6, -0.3], bevel: 0.06, ...y }); k.box(1.5, 0.5, 1.7, { at: [0, 0.98, -0.75], bevel: 0.08, ...y }); k.box(1.1, 0.06, 1.2, { at: [0, 1.22, -0.75], bevel: 0.02, ...d });
    for (const s of [1, -1]) { k.box(0.02, 0.28, 0.9, { at: [s * 0.755, 1.0, -0.6], bevel: 0.005, color: '#8fd6ff', rough: 0.15, metal: 0.4 }); k.ball([0.08, 0.08, 0.05], { at: [s * 0.4, 0.98, 0.12], color: '#fff2c8', glow: 2.2, seg: 8, rows: 5 }); }
    k.place({ at: [0, 0.68, 0.95], rot: [Math.PI / 2, 0, 0] }, () => { k.can(0.36, 0.36, 0.2, { at: [0, 0, 0], seg: 14, ...d }); k.loft([[0.1, 0.4, 0.4], [0.5, 0.24, 0.24], [0.82, 0.02, 0.02]], { seg: 14, color: '#8d9499', metal: 0.85, rough: 0.35, wear: 0.3 }); for (let i = 0; i < 3; i++) { const pts = []; for (let q = 0; q <= 9; q++) { const u = q / 9, a = u * 7 + i * 2.09, R = 0.42 * (1 - u) + 0.02; pts.push([Math.sin(a) * R, 0.1 + u * 0.7, Math.cos(a) * R]); } k.tube(pts, 0.035, { ...STEEL, seg: 5 }); } });
    k.tube([[-0.5, 1.2, -1.45], [-0.5, 1.7, -1.5]], 0.06, { ...d, seg: 8 });
  };
  const BONE = { color: '#d8ccaa', rough: 0.85 };
  /* Somebody with very big teeth lived here first. */
  MAKE.skull = (k) => {
    k.loft([[0.1, 0.62, 0.7, 0, -0.55], [0.5, 0.78, 0.8, 0, -0.5], [0.9, 0.7, 0.72, 0, -0.5], [1.15, 0.42, 0.5, 0, -0.5], [1.2, 0.2, 0.3, 0, -0.5]], { seg: 14, square: 2.6, ...BONE });
    k.box(0.98, 0.5, 1.5, { at: [0, 0.72, 0.5], bevel: 0.14, taper: [0.72, 0.95], ...BONE }); k.box(0.9, 0.2, 1.5, { at: [0, 0.12, 0.45], bevel: 0.07, ...BONE, dim: 0.9 });
    for (const s of [1, -1]) {
      k.ball([0.08, 0.2, 0.22], { at: [s * 0.73, 0.78, -0.38], color: '#1b1512', rough: 1, seg: 10, rows: 6 }); k.ball(0.06, { at: [s * 0.78, 0.76, -0.36], color: LAVA, glow: 2.2, seg: 7, rows: 4 }); k.ball([0.05, 0.1, 0.18], { at: [s * 0.46, 0.76, 0.3], color: '#1b1512', rough: 1, seg: 8, rows: 5 }); k.ball([0.07, 0.07, 0.03], { at: [s * 0.2, 0.86, 1.24], color: '#1b1512', seg: 8, rows: 4 });
      for (let i = 0; i < 7; i++) { k.loft([[0.52, 0.05, 0.05], [0.28 - (i % 3) * 0.05, 0.008, 0.008]], { at: [s * 0.44, 0, 1.12 - i * 0.19], seg: 6, color: '#efe6cc' }); if (i < 6) k.loft([[0.2, 0.045, 0.045], [0.38, 0.006, 0.006]], { at: [s * 0.41, 0, 1.02 - i * 0.2], seg: 6, color: '#efe6cc' }); }
    }
  };
  MAKE.ribs = (k) => { for (let i = 0; i < 9; i++) k.box(0.34, 0.3, 0.36, { at: [0, 0.28, -2.0 + i * 0.5], rot: [0, 0, (i % 2 - 0.5) * 0.12], bevel: 0.08, ...BONE, dim: 0.9 + (i % 2) * 0.12 }); for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const h = 1.15 - Math.abs(i - 3) * 0.13; k.tube([[s * 0.1, 0.4, -1.5 + i * 0.5], [s * 0.42, h * 0.72, -1.5 + i * 0.5], [s * 0.38, h, -1.46 + i * 0.5], [s * 0.12, h + 0.12, -1.42 + i * 0.5]], [0.07, 0.065, 0.05, 0.012], { ...BONE, seg: 6 }); } };
  MAKE.arch = (k, o, r) => {
    const stone = burnt((o.look || 0) * 3 + 1, 0.14);
    for (const s of [1, -1]) { for (let y = 0; y < 4; y++) k.place({ at: [s * (1.75 - y * 0.03), 0.32 + y * 0.56, 0], rot: [0, r() * 0.4 - 0.2, 0] }, () => k.box(1.06 - y * 0.04, 0.62, 1.2, { bevel: 0.12, ...stone, dim: 0.9 + r() * 0.2 })); }
    for (let i = 0; i < 5; i++) k.box(0.98, 0.64, 1.22, { at: [-1.82 + i * 0.91, 2.59, 0], rot: [0, 0, 0], bevel: 0.1, ...stone }); k.tube([[-2.2, 2.45, 0.6], [-1.1, 2.62, 0.63], [0, 2.4, 0.62], [1.2, 2.66, 0.63], [2.2, 2.5, 0.6]], 0.03, { color: LAVA, glow: 1.8, seg: 4 }); k.tube([[-2.2, 2.6, -0.6], [-0.9, 2.42, -0.63], [0.4, 2.66, -0.62], [2.2, 2.45, -0.6]], 0.03, { color: LAVA, glow: 1.8, seg: 4 });
  };

  /* Black ground, torn open. The round pools are the ones that burn. */
  const lavaGround = (list, burns) => `
    {
      ${NOISE}
      vec3 g = mix(vec3(0.034, 0.031, 0.03), vec3(0.092, 0.082, 0.078), clamp(fine * 0.55 + big * 0.5 + (mix2 - 0.5) * 0.3, 0.0, 1.0));
      g = mix(g, vec3(0.13, 0.115, 0.105) * (0.6 + 0.5 * fine), smoothstep(0.56, 0.72, big * 0.5 + mix2 * 0.5) * 0.7);
      float bend = mix2 * 0.06, c1 = abs(texture2D(uDetail, w * 0.045 + 0.2 + bend).g - 0.5), c2 = abs(texture2D(uDetail, w * 0.12 + 0.6).g - 0.48);
      float open = smoothstep(0.42, 0.62, big), crack = max((1.0 - smoothstep(0.003, 0.012, c1)) * open, (1.0 - smoothstep(0.004, 0.014, c2)) * open * 0.55);
      float beat = 0.75 + 0.25 * sin(uTime * 0.9 + big * 14.0);
      float far = max(abs(w.x), abs(w.y)), sea = smoothstep(18.6, 19.4, far + (mix2 - 0.5) * 2.0), hot = 0.0, near = 9.0;
      ${burns.map(([x, z, r]) => `near = min(near, length(w - vec2(${glsl(x)}, ${glsl(z)})) - ${glsl(r)});`).join('\n      ')}
      near += (grit - 0.5) * 0.24;
      hot = max(sea, smoothstep(0.06, -0.06, near));
      /* Lava: bright rivers between darker skins that float along. */
      vec2 go = w * 0.11 + vec2(texture2D(uDetail, w * 0.05 + uTime * 0.006).g, texture2D(uDetail, w * 0.05 - uTime * 0.005).g) * 0.5;
      float skin = texture2D(uDetail, go + uTime * vec2(0.008, 0.004)).g * 0.6 + texture2D(uDetail, go * 2.7 - uTime * vec2(0.01, 0.013)).g * 0.4;
      vec3 fire = mix(vec3(1.5, 0.36, 0.03), vec3(0.34, 0.022, 0.002), smoothstep(0.4, 0.62, skin)) * (0.8 + 0.2 * beat);
      float lip = smoothstep(0.5, 0.0, near) * (1.0 - hot);
      g = mix(g, vec3(0.02), hot * 0.9 + lip * 0.5);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(0.93, 0.5, hot);
      surfMetal = 0.0;
      slope = slope * 1.25 * step(0.5, vRestN.y) * (1.0 - hot);
      surfLight += mix(vec3(1.0, 0.17, 0.012) * crack * beat * (1.0 - sea), fire, hot) + vec3(0.8, 0.12, 0.01) * lip * lip * 0.7;
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.3)}
      surfLight += (diffuseColor.rgb * 1.6 + 0.012) * glowing * (0.4 + 0.6 * uLamp) * (0.9 + 0.1 * sin(uTime * 2.3)) * (1.0 - hot);
    }`;

  const lavaEdge = (k, half, r) => sides(half, 1.82, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, h = 0.8 + r() * r() * 2.4;
    k.place({ at: place(mid, 0, 0.75), rot: turned(side) }, () => { for (let q = 0; q < 4; q++) column(k, -0.68 + q * 0.45, (q % 2) * 0.3 - 0.15, h * (0.7 + r() * 0.5), 0.29, r); });
    if (r() < 0.4) k.place({ at: place(mid + r(), 0, 1.7 + r()), rot: [0, r() * 6, 0], scale: 0.5 + r() * 0.5 }, () => boulder(k, 1, 1.1, ASH[i % 3], r, 9));
  });

  function outsideVolcano(w, far, r) {
    /* The mountain itself, with lava running down its sides. */
    const top = [-14, 41, -88], seg = 40, rows = 14, p = [], t = [], rough = Array.from({ length: seg }, () => 0.88 + r() * 0.24);
    for (let j = 0; j <= rows; j++) { const u = j / rows, R = 60 * Math.pow(1 - u * 0.985, 1.55) + 8.6; for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; p.push(Math.sin(a) * R * (1 + (rough[i] - 1) * (1 - u * 0.6)), u * top[1] - 2, Math.cos(a) * R * (1 + (rough[(i + 3) % seg] - 1) * (1 - u * 0.6))); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
    const flows = [0.05, 0.34, -0.42, 0.95, -1.1, 2.4];
    far.raw(p, null, t, { at: [top[0], 0, top[2]], rough: 1, paint: (x, y, z) => ({ color: ASH[Math.floor(Math.abs(Math.sin(x * 0.7) * 9)) % 3], dim: 0.75 + 0.35 * Math.sin(y * 0.6 + x * 0.3) * Math.sin(z * 0.4) }) });
    for (const f of flows) { const pts = [], rad = []; for (let j = 0; j <= 16; j++) { const u = 1 - (j / 16) * (0.72 + 0.2 * Math.sin(f * 9)), R = 60 * Math.pow(1 - u * 0.985, 1.55) + 8.6, a = f + Math.sin(j * 0.8 + f * 5) * 0.045 * (1 + j * 0.05); pts.push([top[0] + Math.sin(a) * R * 1.005, u * top[1] - 1.9, top[2] + Math.cos(a) * R * 1.005]); rad.push(0.55 + (j % 3) * 0.18 + j * 0.045); } far.tube(pts, rad, { color: '#ff3a08', glow: 1.0, seg: 5 }); }
    far.can(8.4, 8.4, 0.4, { at: [top[0], top[1] - 2.6, top[2]], seg: 22, color: '#ffb03a', glow: 2.6 });
    /* Rocks standing in the lava, and the rest of the camp. */
    for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + r() * 0.15, d = 23 + r() * r() * 40, s = 1.2 + r() * 3.2; if (Math.abs(Math.sin(a) * d) < 4 && Math.cos(a) < 0) continue; far.place({ at: [Math.sin(a) * d, -0.3, Math.cos(a) * d], scale: [s, s * (0.5 + r() * 0.7), s] }, () => boulder(far, 1, 1, ASH[i % 3], r, 10)); }
    for (let i = 0; i < 20; i++) { const a = r() * TAU, d = 21 + r() * 24; CS.addProp(far, { kind: 'spire', x: Math.sin(a) * d, z: Math.cos(a) * d, rot: r() * 6, size: 1 + r() * 1.7, look: i }); }
    for (let ring = 0; ring < 14; ring++) { const a = (ring / 14) * TAU + 0.3, d = 100 + r() * 26, s = 18 + r() * 16; if (Math.abs(Math.sin(a) * d - top[0]) < 34 && Math.cos(a) < 0) continue; far.place({ at: [Math.sin(a) * d, -2, Math.cos(a) * d], scale: [s, s * (0.35 + r() * 0.35), s] }, () => boulder(far, 1.2, 1, '#3a3534', r, 13)); }
    w.glowLamps([...w.map.burns.map(([x, z, q]) => [x, 0.5, z, q * 3.2, '#ff5a1a']), ...w.map.props.filter((q) => q.kind === 'lab').map((q) => [...world(q, 1.74, 1.6, 2.1), 1.8, '#ffb45e']), [top[0], top[1], top[2], 46, '#ff6a24']]);
    /* Smoke over the top, sparks out of it, and steam from the vents. */
    const smoke = Array.from({ length: 12 }, (_, i) => { const s = sprite(w, i % 3 ? '#1c1614' : '#5a2412', 20, T.NormalBlending); return s; }), sparks = Array.from({ length: 16 }, () => sprite(w, '#ffa040', 1.5)), vents = w.map.props.filter((q) => q.kind === 'vent'), steam = vents.flatMap((q) => [0, 1, 2, 3].map((i) => ({ q, i, s: sprite(w, '#cfc4b8', 1, T.NormalBlending) })));
    w.tick = (dt, time) => {
      smoke.forEach((s, i) => { const u = (time * 0.028 + i / 12) % 1; s.position.set(top[0] + u * 34 + Math.sin(i * 4 + time * 0.1) * 5, top[1] + 2 + u * 46, top[2] + u * 6); s.scale.setScalar(22 + u * 58); s.material.opacity = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.9; });
      sparks.forEach((s, i) => { const u = (time * 0.33 + i * 0.618) % 1, a = i * 2.4, v = 6 + (i % 5) * 3; s.position.set(top[0] + Math.sin(a) * v * u * 2.4, top[1] - 1 + (18 + (i % 4) * 5) * u - 24 * u * u, top[2] + Math.cos(a) * v * u * 2.4); s.material.opacity = 1 - u * u; });
      steam.forEach(({ q, i, s }) => { const u = (time * 0.55 + i / 4 + q.x) % 1; s.position.set(q.x + Math.sin(time + i * 2) * 0.12 * u, 0.4 + u * 2.3, q.z); s.scale.setScalar(0.5 + u * 1.5); s.material.opacity = (1 - u) * 0.34; });
    };
  }

  /* Smoke in front of the sun, a red evening, and then nothing but the glow. */
  const FIRE = CS.moods({
    day: { fog: C(0.2, 0.125, 0.09), thick: 0.0095, low: 0.018, lie: 0.5, drift: 0.8, glow: C(0.95, 0.45, 0.2), sky: C(0.085, 0.07, 0.075), sunAt: [0.5, 0.5, -0.66], sun: C(1, 0.8, 0.58), power: 3.0, top: C(0.42, 0.37, 0.36), under: C(0.42, 0.18, 0.09), fill: 1.05, env: 0.42, wet: 0, torch: 0, rain: 0, motes: 1.2, lamp: 0.45 },
    dusk: { fog: C(0.15, 0.052, 0.028), thick: 0.011, low: 0.022, lie: 0.5, drift: 0.85, glow: C(1.1, 0.3, 0.07), sky: C(0.05, 0.022, 0.026), sunAt: [-0.42, 0.2, -0.88], sun: C(1, 0.42, 0.16), power: 3.0, top: C(0.36, 0.22, 0.22), under: C(0.42, 0.13, 0.05), fill: 1.05, env: 0.36, wet: 0, torch: 0, rain: 0, motes: 1.8, lamp: 0.8 },
    storm: { fog: C(0.036, 0.015, 0.011), thick: 0.014, low: 0.028, lie: 0.5, drift: 0.85, glow: C(0.42, 0.09, 0.02), sky: C(0.012, 0.006, 0.008), sunAt: [-0.3, 0.6, -0.7], sun: C(1, 0.55, 0.4), power: 0.95, top: C(0.17, 0.12, 0.15), under: C(0.42, 0.11, 0.03), fill: 1.0, env: 0.2, wet: 0, torch: 0.8, rain: 0, motes: 2, lamp: 1.1 },
  });

  /* ================= haunted castle ================= */

  const GREY = ['#6d6c74', '#5f5e67', '#77757a', '#57565f'], SOUL = '#7dffa8', WITCH = '#b06aff';
  const masonry = (k, w, h, r, rowH = 0.42) => { const rows = Math.max(1, Math.round(h / rowH)), y0 = h / rows; for (let y = 0; y < rows; y++) { const n = Math.max(1, Math.round(w / (0.66 + (y % 2) * 0.16))), s = w / n; for (let i = 0; i < n; i++) k.box(s - 0.02, y0 - 0.02, 0.1, { at: [-w / 2 + (i + 0.5) * s, (y + 0.5) * y0, (r() - 0.5) * 0.02], bevel: 0.022, color: y === 0 && r() < 0.6 ? '#4c5a44' : GREY[Math.floor(r() * 4)], rough: 0.95, dim: 0.78 + r() * 0.35 }); } };
  /* All four sides of a block of stone. */
  const keep = (k, w, h, d, r, rowH) => { k.block(w - 0.12, h - 0.04, d - 0.12, { at: [0, h / 2 - 0.02, 0], color: '#3f3e46', rough: 1 }); for (const [x, z, turn, q] of [[0, d / 2 - 0.05, 0, w], [0, -d / 2 + 0.05, Math.PI, w], [w / 2 - 0.05, 0, Math.PI / 2, d], [-w / 2 + 0.05, 0, -Math.PI / 2, d]]) k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => masonry(k, q, h, r, rowH)); };
  const windowOf = (k, at, turn, c, s = 1) => k.place({ at, rot: [0, turn, 0], scale: s }, () => { const shape = [[-0.24, -0.5], [0.24, -0.5], [0.24, 0.2], [0.13, 0.42], [0, 0.52], [-0.13, 0.42], [-0.24, 0.2]]; k.slab(shape.map(([x, y]) => [x * 1.35, y * 1.18]), 0.12, { bevel: 0.03, color: '#45444c', rough: 0.95 }); k.slab(shape, 0.14, { bevel: 0.01, color: c, glow: 1.2, rough: 0.4 }); k.box(0.035, 1.0, 0.16, { bevel: 0.006, color: '#26252b' }); k.box(0.48, 0.035, 0.16, { at: [0, 0.02, 0], bevel: 0.006, color: '#26252b' }); });

  MAKE.turret = (k, o, r) => {
    const W = 2.2, D = 2, H = 3; keep(k, W * 2, H - 0.12, D * 2, r);
    k.box(W * 2, 0.14, D * 2, { at: [0, H - 0.07, 0], bevel: 0.03, color: '#77757a', rough: 0.95 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.box(0.84, 0.02, 0.94, { at: [-1.74 + i * 0.87, H + 0.0, -1.46 + j * 0.97], bevel: 0.006, color: GREY[Math.floor(r() * 4)], rough: 0.95, dim: 0.9 + r() * 0.2 });
    steps(k, -1.99, 2.55, 9, H, { color: '#5f5e67', rough: 0.95 }, { color: '#807e85', rough: 0.95 });
    for (const x of [-1.9, -0.65, 0.65, 1.9]) k.box(0.6, 0.55, 0.4, { at: [x, H + 0.275, -1.8], bevel: 0.04, color: GREY[Math.floor(r() * 4)], rough: 0.95 });
    k.slab([[-0.42, 0], [0.42, 0], [0.42, 1.4], [0.22, 1.8], [0, 1.92], [-0.22, 1.8], [-0.42, 1.4]], 0.12, { at: [1.72, 0, D + 0.0], bevel: 0.03, color: '#4a3524', rough: 0.85 }); for (const y of [0.4, 1.2]) k.box(0.8, 0.07, 0.04, { at: [1.72, y, D + 0.07], bevel: 0.01, ...BLACK });
    windowOf(k, [W + 0.0, 1.75, 0], Math.PI / 2, o.look ? WITCH : '#ffae4a', 1); windowOf(k, [-W, 1.75, 0], -Math.PI / 2, o.look ? WITCH : '#ffae4a', 1); windowOf(k, [0.9, 1.75, -D], Math.PI, '#ffae4a', 1); windowOf(k, [-0.9, 1.75, -D], Math.PI, SOUL, 1);
    k.place({ at: [-1.2, 2.55, -D - 0.06], rot: [0, Math.PI, 0] }, () => 0);
    for (const s of [1, -1]) cloth(k, 3, 6, (u, v) => { const y = 2.7 - v * 1.7 - (Math.abs(u - 0.5) < 0.2 ? 0 : -0.22 * v); return [s * (W + 0.06 + Math.sin(v * 3 + u) * 0.03), y, 0.95 + (u - 0.5) * 0.7]; }, { color: o.look ? '#4a2470' : '#7a1f28' });
  };
  MAKE.crypt = (k, o, r) => {
    const W = 1.7, D = 2.1, H = 2.5; keep(k, W * 2, H - 0.3, D * 2, r); k.box(W * 2 + 0.06, 0.34, D * 2 + 0.06, { at: [0, H - 0.17, 0], bevel: 0.06, color: '#77757a', rough: 0.95 });
    for (const x of [1, -1]) k.loft([[0, 0.24, 0.24], [0.16, 0.18, 0.18], [2.0, 0.15, 0.15], [2.2, 0.24, 0.24]], { at: [x * 1.1, 0, D + 0.12], seg: 12, color: '#8d8b90', rough: 0.9 });
    k.box(1.7, 1.25, 1.3, { at: [0, 0.625, 2.75], bevel: 0.05, color: '#6d6c74', rough: 0.95 }); k.box(1.5, 0.05, 1.1, { at: [0, 1.24, 2.75], bevel: 0.01, color: '#8d8b90' }); k.place({ at: [0, 0.66, 3.41] }, () => { skullOn(k, 0.75, { color: '#b9b3a2', rough: 0.9 }); });
    k.box(1.1, 0.85, 0.06, { at: [0, 1.72, D + 0.0], bevel: 0.02, color: '#121016' }); for (let i = 0; i < 5; i++) k.can(0.022, 0.022, 0.85, { at: [-0.44 + i * 0.22, 1.72, D + 0.05], seg: 6, ...BLACK }); k.box(1.0, 0.7, 0.03, { at: [0, 1.7, D + 0.02], bevel: 0.01, color: SOUL, glow: 0.7 });
    windowOf(k, [W, 1.45, -0.6], Math.PI / 2, SOUL, 0.9); windowOf(k, [-W, 1.45, -0.6], -Math.PI / 2, SOUL, 0.9);
    for (const s of [1, -1]) { k.box(0.16, 0.5, 0.1, { at: [s * W * 0.0 , H - 0.02 - 0.02, -D + 0.1], bevel: 0.02, color: '#8d8b90' }); }
  };
  MAKE.tomb = (k, o, r) => {
    const look = (o.look || 0) % 4, stone = { color: GREY[look], rough: 0.95 }; k.box(0.95, 0.16, 0.34, { at: [0, 0.08, 0], bevel: 0.03, ...stone, dim: 0.85 });
    k.place({ at: [0, 0.12, 0], rot: [(r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.09] }, () => {
      if (look === 1) { k.box(0.26, 1.0, 0.2, { at: [0, 0.5, 0], bevel: 0.03, ...stone }); k.box(0.78, 0.25, 0.2, { at: [0, 0.66, 0], bevel: 0.03, ...stone }); k.ball([0.2, 0.2, 0.06], { at: [0, 0.66, 0.08], seg: 12, rows: 6, ...stone, dim: 1.2 }); } else { k.slab(look === 2 ? [[-0.42, 0], [0.42, 0], [0.42, 0.7], [0, 1.0], [-0.42, 0.7]] : [[-0.42, 0], [0.42, 0], [0.42, 0.62], [0.32, 0.86], [0.14, 0.98], [-0.14, 0.98], [-0.32, 0.86], [-0.42, 0.62]], 0.22, { bevel: 0.03, ...stone }); if (look === 0) k.place({ at: [0, 0.62, 0.115], scale: 0.62 }, () => skullOn(k, 0.62, { color: '#a9a59a', rough: 0.95 })); else for (let i = 0; i < 3; i++) k.box(0.5 - i * 0.1, 0.045, 0.02, { at: [0, 0.68 - i * 0.12, 0.11], bevel: 0.004, color: '#2f2e35' }); }
      for (let i = 0; i < 5; i++) k.loft([[-0.02, 0.1 + r() * 0.08, 0.05], [0.02, 0.05, 0.03]], { at: [(r() - 0.5) * 0.7, 0.1 + r() * 0.3, 0.1], rot: [1.4, 0, 0], seg: 7, color: '#4c5a44', rough: 1 });
    });
  };
  MAKE.coffin = (k, o, r) => {
    const c = ['#4a2f20', '#3a2a35', '#5a3a24'][(o.look || 0) % 3], shape = [[-0.3, -1.1], [0.3, -1.1], [0.46, 0.45], [0.28, 1.1], [-0.28, 1.1], [-0.46, 0.45]], wood = { color: c, rough: 0.7, wear: 0.15 };
    k.place({ at: [0, 0.29, 0], rot: [-Math.PI / 2, 0, 0] }, () => { k.slab(shape, 0.56, { bevel: 0.04, ...wood }); k.slab(shape.map(([x, y]) => [x * 0.86, y * 0.94]), 0.6, { bevel: 0.01, color: SOUL, glow: 1.1 }); });
    /* The lid has moved a little. By itself. */
    k.place({ at: [0.09, 0.61, 0.05], rot: [-Math.PI / 2, 0, 0.09] }, () => { k.slab(shape, 0.1, { bevel: 0.03, ...wood, dim: 1.2 }); k.box(0.09, 0.95, 0.04, { at: [0, 0.2, 0.06], bevel: 0.01, ...BRASS }); k.box(0.42, 0.09, 0.04, { at: [0, 0.42, 0.06], bevel: 0.01, ...BRASS }); });
  };
  MAKE.knight = (k, o, r) => {
    const steel2 = { color: ['#7f868f', '#5a5560', '#8a7a55'][(o.look || 0) % 3], metal: 0.85, rough: 0.38, wear: 0.3 }, dark = { color: '#23232a', rough: 0.7, metal: 0.4 };
    k.box(1.1, 0.34, 1.1, { at: [0, 0.17, 0], bevel: 0.04, color: GREY[0], rough: 0.95 }); k.box(0.86, 0.16, 0.86, { at: [0, 0.42, 0], bevel: 0.03, color: GREY[2], rough: 0.95 });
    for (const s of [1, -1]) { k.loft([[0.5, 0.12, 0.17, s * 0.16, 0.05], [0.58, 0.1, 0.13, s * 0.16, 0.02], [0.9, 0.09, 0.1, s * 0.15], [1.02, 0.11, 0.12, s * 0.15], [1.3, 0.13, 0.14, s * 0.12]], { seg: 9, ...steel2 }); k.ball([0.17, 0.13, 0.17], { at: [s * 0.36, 1.86, 0], seg: 11, rows: 6, ...steel2 }); k.tube([[s * 0.38, 1.82, 0], [s * 0.42, 1.55, 0.06], [s * 0.1, 1.45, 0.34]], [0.1, 0.085, 0.08], { seg: 8, ...steel2 }); }
    k.loft([[1.22, 0.24, 0.18], [1.4, 0.22, 0.17], [1.7, 0.31, 0.22], [1.9, 0.26, 0.17], [1.96, 0.12, 0.1]], { seg: 14, ...steel2 });
    k.loft([[1.94, 0.13, 0.14], [2.06, 0.16, 0.18], [2.2, 0.15, 0.17], [2.32, 0.08, 0.09], [2.35, 0.02, 0.02]], { seg: 12, ...steel2 }); k.box(0.22, 0.035, 0.06, { at: [0, 2.13, 0.15], bevel: 0.008, color: '#0c0c10' }); for (const s of [1, -1]) k.ball(0.018, { at: [s * 0.05, 2.13, 0.182], color: o.look === 1 ? WITCH : '#ff4a2a', glow: 2.6, seg: 6, rows: 4 });
    /* Both hands on a long sword. */
    k.box(0.09, 0.95, 0.025, { at: [0, 0.98, 0.42], bevel: 0.01, color: '#b9bfc6', metal: 0.95, rough: 0.2 }); k.box(0.36, 0.06, 0.06, { at: [0, 1.46, 0.42], bevel: 0.015, ...BRASS }); k.can(0.03, 0.03, 0.22, { at: [0, 1.58, 0.42], seg: 7, ...dark }); k.ball(0.045, { at: [0, 1.7, 0.42], ...BRASS, seg: 7, rows: 5 });
    cloth(k, 4, 6, (u, v) => [(u - 0.5) * (0.5 + v * 0.36), 1.86 - v * 1.32, -0.2 - v * 0.12 + Math.sin(u * 8) * 0.03 * v], { color: o.look === 1 ? '#4a2470' : '#6a1a22' });
  };
  MAKE.fountain = (k, o, r) => {
    const fun = o.look === 1, stone = { color: fun ? '#c9b89a' : '#6d6c74', rough: 0.85 }, water = fun ? { color: '#3ab8ff', glow: 0.5 } : { color: SOUL, glow: 0.75 };
    k.loft([[0, 1.3, 1.3], [0.12, 1.3, 1.3], [0.18, 1.18, 1.18], [0.5, 1.18, 1.18], [0.58, 1.3, 1.3], [0.7, 1.3, 1.3]], { seg: 28, crisp: true, open: 'top', ...stone }); k.loft([[0.7, 1.3, 1.3], [0.7, 1.08, 1.08], [0.5, 1.06, 1.06]], { seg: 28, open: true, ...stone, dim: 1.1 });
    k.can(1.07, 1.07, 0.04, { at: [0, 0.6, 0], seg: 28, rough: 0.08, ...water });
    k.loft([[0.5, 0.2, 0.2], [0.8, 0.12, 0.12], [1.15, 0.12, 0.12], [1.25, 0.42, 0.42], [1.35, 0.5, 0.5]], { seg: 18, ...stone }); k.can(0.42, 0.42, 0.03, { at: [0, 1.35, 0], seg: 18, rough: 0.08, ...water });
    if (fun) { k.ball(0.2, { at: [0, 1.56, 0], ...GOLD, seg: 14, rows: 9 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.ball(0.05, { at: [Math.sin(a) * 1.31, 0.66, Math.cos(a) * 1.31], color: FUN[i % 6], glow: 2.2, seg: 6, rows: 4 }); } } else { k.place({ at: [0, 1.66, 0.02], scale: 0.9 }, () => skullOn(k, 0.8, { color: '#8d8b90', rough: 0.9 })); for (const s of [1, -1]) k.slab([[0, 0], [0.45, 0.34], [0.5, 0.02], [0.34, 0.06], [0.24, -0.1], [0.12, -0.02]].map(([x, y]) => [s * x, y]), 0.04, { at: [s * 0.1, 1.6, -0.08], bevel: 0.01, color: '#5f5e67' }); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, s = Math.sin(a), c = Math.cos(a); k.tube([[s * 0.46, 1.36, c * 0.46], [s * 0.62, 1.32, c * 0.62], [s * 0.74, 1.05, c * 0.74], [s * 0.8, 0.62, c * 0.8]], [0.03, 0.035, 0.03, 0.025], { ...water, glow: water.glow * 1.5, seg: 5, rough: 0.1 }); }
  };
  const straw = (k, w, h, d, at, r, n = 70) => { k.box(w, h, d, { at, bevel: 0.06, color: '#b08f3e', rough: 1, paint: (x, y, z) => ({ dim: 0.8 + 0.25 * Math.sin(x * 31 + z * 23 + y * 17) }) }); for (let i = 0; i < n; i++) { const s = r() < 0.5 ? 1 : -1, q = r(); const p = q < 0.4 ? [(r() - 0.5) * w, h / 2, (r() - 0.5) * d] : q < 0.7 ? [s * w / 2, (r() - 0.5) * h, (r() - 0.5) * d] : [(r() - 0.5) * w, (r() - 0.5) * h, s * d / 2]; k.block(0.012, 0.012, 0.2 + r() * 0.16, { at: p.map((v, j) => v + at[j]), rot: [r() * 3, r() * 6, 0], color: r() < 0.5 ? '#d9bb62' : '#8f7230', rough: 1 }); } };
  MAKE.hay = (k, o, r) => { straw(k, 1.13, 0.68, 1.68, [0, 0.34, 0], r); for (const z of [-0.5, 0.5]) k.box(1.16, 0.7, 0.035, { at: [0, 0.35, z], bevel: 0.01, color: '#6a4a24' }); };
  MAKE.haycart = (k, o, r) => {
    const wood = { color: '#5a4028', rough: 0.9 }; k.box(1.3, 0.12, 3.0, { at: [0, 0.6, 0], bevel: 0.02, ...wood }); for (const s of [1, -1]) { for (let i = 0; i < 3; i++) k.box(0.06, 0.14, 3.0, { at: [s * (0.68 + i * 0.03), 0.72 + i * 0.17, 0], bevel: 0.012, ...wood, dim: 0.8 + r() * 0.35 }); k.box(1.4, 0.45, 0.06, { at: [0, 0.86, s * 1.5], bevel: 0.015, ...wood }); }
    straw(k, 1.36, 0.5, 2.86, [0, 0.93, 0], r, 110);
    for (const s of [1, -1]) for (const z of [0.95, -0.95]) k.place({ at: [s * 0.82, 0.42, z], rot: [0, Math.PI / 2, 0] }, () => { const pts = []; for (let i = 0; i <= 16; i++) pts.push([Math.sin((i / 16) * TAU) * 0.38, Math.cos((i / 16) * TAU) * 0.38, 0]); k.tube(pts, 0.05, { ...wood, dim: 0.8, seg: 6 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; k.tube([[Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0], [-Math.sin(a) * 0.38, -Math.cos(a) * 0.38, 0]], 0.028, { ...wood, seg: 5 }); } k.can(0.08, 0.08, 0.14, { rot: [Math.PI / 2, 0, 0], seg: 9, ...BLACK }); });
  };
  MAKE.rampart = (k, o, r) => { for (const [z, d, h] of [[-2.4, 1.2, 2.3], [-1.3, 1, 1.5], [-0.35, 0.9, 0.75], [0.9, 1.6, 1.1], [2.25, 1.1, 1.9]]) k.place({ at: [0, 0, z] }, () => { keep(k, 0.7, h, d, r, 0.38); k.box(0.74, 0.1, d, { at: [0, h - 0.05, 0], bevel: 0.03, color: '#807e85', rough: 0.95 }); }); for (let i = 0; i < 9; i++) k.box(0.2 + r() * 0.24, 0.16 + r() * 0.14, 0.2 + r() * 0.2, { at: [(r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.35), 0.09, -1.4 + r() * 2.4], rot: [r(), r() * 6, r()], bevel: 0.04, color: GREY[i % 4], rough: 0.95 }); };
  MAKE.brazier = (k) => {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.tube([[Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1], [Math.sin(a) * 0.24, 0.95, Math.cos(a) * 0.24]], 0.025, { ...BLACK, seg: 5 }); }
    k.loft([[0.78, 0.1, 0.1], [0.92, 0.25, 0.25], [1.05, 0.3, 0.3], [1.1, 0.3, 0.3]], { seg: 14, open: 'top', ...BLACK }); k.loft([[1.08, 0.28, 0.28], [1.04, 0.1, 0.1]], { seg: 12, color: '#6a2ab0', glow: 1.6 });
    for (const [x, z, h, w] of [[0, 0, 0.66, 0.16], [0.12, 0.06, 0.42, 0.1], [-0.1, 0.09, 0.46, 0.1], [0.02, -0.12, 0.38, 0.1]]) k.loft([[1.04, w, w], [1.04 + h * 0.3, w * 1.1, w * 1.1], [1.04 + h * 0.7, w * 0.5, w * 0.5], [1.04 + h, 0.01, 0.01]], { at: [x, 0, z], seg: 8, color: '#7a1eff', glow: 1.7, rough: 1 }); k.loft([[1.06, 0.09, 0.09], [1.25, 0.08, 0.08], [1.46, 0.01, 0.01]], { seg: 7, color: '#d29aff', glow: 2.6 });
  };

  /* Cobbles with grass between them, a worn path to the gate, and fog that lies low. */
  const castleGround = (list) => `
    {
      ${NOISE}
      vec2 q = w * 1.9 + (texture2D(uDetail, w * 0.13).rg - 0.5) * 0.7, id = floor(q), f = fract(q); float d1 = 9.0, d2 = 9.0; vec2 who = id;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = vec2(float(i), float(j)), n = id + c; float a = ${HASH('n')}, b = fract(a * 91.7); vec2 to = c + 0.5 + (vec2(a, b) - 0.5) * 0.62 - f; float d = dot(to, to); if (d < d1) { d2 = d1; d1 = d; who = n; } else if (d < d2) d2 = d; }
      float gap = sqrt(d2) - sqrt(d1), h = ${HASH('who')}, stone = smoothstep(0.03, 0.13, gap + (grit - 0.5) * 0.05);
      vec3 cob = mix(vec3(0.075, 0.075, 0.09), vec3(0.17, 0.168, 0.185), h * 0.7 + fine * 0.35);
      vec3 grass = mix(vec3(0.026, 0.035, 0.02), vec3(0.06, 0.08, 0.036), fine);
      float worn = smoothstep(0.42, 0.62, big * 0.55 + mix2 * 0.45), way = 1.0 - smoothstep(2.4, 4.2, abs(w.x - sin(w.y * 0.2) * 0.7) + (mix2 - 0.5) * 1.6);
      float paved = clamp(1.0 - worn * 0.95 + way, 0.0, 1.0);
      vec3 g = mix(grass, mix(vec3(0.03, 0.028, 0.026), cob, stone), smoothstep(0.35, 0.6, paved + (grit - 0.5) * 0.3));
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2, pool = smoothstep(0.66 - uWet * 0.09, 0.69 - uWet * 0.09, dip) * step(length(w), 40.0);
      g = mix(g * (1.0 - 0.25 * uWet), vec3(0.17, 0.18, 0.23), pool);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(0.88 - 0.25 * uWet * stone, 0.06, pool);
      surfMetal = pool * 0.85;
      vec2 wave = texture2D(uDetail, w * 0.22 + uTime * vec2(0.021, 0.013)).ba + texture2D(uDetail, w * 0.31 - uTime * vec2(0.017, 0.024)).ba - 1.0;
      slope = mix(slope * 1.1 * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * 0.06, pool);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.17)}
      surfLight += (diffuseColor.rgb + pool * 0.05) * glowing * uLamp * (0.9 + 0.1 * sin(uTime * 9.0) * sin(uTime * 6.1));
    }`;

  const castleEdge = (k, half, r) => sides(half, 2.34, [{ x: 0, wide: 2.4 }], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, wd = b - a, gate = open && side === 0;
    if (open && !gate) { k.place({ at: place(mid, 0, 0.6), rot: turned(side) }, () => { keep(k, wd, 1.0, 0.7, r, 0.4); for (let q = 0; q < 6; q++) k.loft([[1.0, 0.05, 0.05], [2.3, 0.04, 0.04], [2.5, 0.005, 0.005]], { at: [-wd / 2 + 0.2 + q * 0.39, 0, 0], seg: 6, ...BLACK }); k.box(wd, 0.06, 0.06, { at: [0, 1.95, 0], ...BLACK }); }); return; }
    if (gate) { k.place({ at: place(mid, 0, 0.8), rot: turned(side) }, () => { for (let q = 0; q < 7; q++) k.box(0.09, 3.6, 0.09, { at: [-wd / 2 + (q + 0.5) * (wd / 7), 1.95, 0], bevel: 0.015, ...BLACK }); for (let y = 0; y < 7; y++) k.box(wd, 0.09, 0.07, { at: [0, 0.4 + y * 0.52, 0], bevel: 0.015, ...BLACK }); }); return; }
    k.place({ at: place(mid, 0, 0.75), rot: turned(side) }, () => { k.block(wd, 2.46, 0.68, { at: [0, 1.23, 0], color: '#3f3e46', rough: 1 }); k.place({ at: [0, 0, 0.35] }, () => masonry(k, wd, 2.5, r, 0.5)); k.box(wd, 0.14, 1.0, { at: [0, 2.5, 0], bevel: 0.03, color: '#77757a', rough: 0.95 }); for (const x of [-0.58, 0.58]) k.box(0.68, 0.62, 0.8, { at: [x, 2.86, 0], bevel: 0.05, color: GREY[i % 4], rough: 0.95 }); });
    if (i % 4 === 2) k.place({ at: place(mid, 0, 0.3), rot: [0, turned(side)[1], 0] }, () => { const f = side === 0 || side === 3 ? 1 : -1; k.tube([[0, 1.6, 0], [0, 1.75, f * 0.22]], 0.03, { ...BLACK, seg: 5 }); k.loft([[1.75, 0.09, 0.09], [1.95, 0.1, 0.1], [2.16, 0.05, 0.05], [2.34, 0.005, 0.005]], { at: [0, 0, f * 0.24], seg: 8, color: '#7a1eff', glow: 1.9 }); });
  });

  function outsideCastle(w, far, r) {
    const roof = { color: '#3a3350', rough: 0.85 }, wall = (x, z, wd, h, dp, c = '#54535c') => far.box(wd, h, dp, { at: [x, h / 2, z], bevel: 0.15, color: c, rough: 1 });
    /* A round tower with a pointed roof. */
    const tower = (x, z, R, h, top, lit) => {
      far.loft([[0, R * 1.08, R * 1.08], [h * 0.1, R, R], [h - 0.9, R, R], [h - 0.6, R * 1.18, R * 1.18], [h, R * 1.18, R * 1.18]], { at: [x, 0, z], seg: 16, crisp: true, color: '#5a5963', rough: 1, paint: (px, y) => ({ dim: 0.78 + 0.22 * Math.sin(Math.floor(y / 0.8) * 7.3 + Math.floor(Math.atan2(px, 1) * 5) * 3.1) }) });
      far.loft([[h, R * 1.32, R * 1.32], [h + top * 0.12, R * 1.05, R * 1.05], [h + top, 0.04, 0.04]], { at: [x, 0, z], seg: 16, ...roof }); far.tube([[x, h + top - 0.2, z], [x, h + top + 1.6, z]], 0.06, { ...BLACK, seg: 4 }); flag(far, [x, h + top + 1.2, z], 1.6, 0.8, '#4a2470', 0.4);
      for (let i = 0; i < lit; i++) { const a = Math.atan2(-x, -z) + (i % 2 ? 0.45 : -0.35) * (i > 0 ? 1 : 0), y = h * (0.84 - i * 0.17); windowOf(far, [x + Math.sin(a) * R * 1.0, y, z + Math.cos(a) * R * 1.0], a, i % 3 === 1 ? WITCH : '#ffb04a', 1.5); }
    };
    /* The castle behind the gate. */
    wall(0, -46, 30, 13, 9); wall(-9, -49, 11, 20, 9, '#4c4b54'); wall(10, -50, 9, 17, 8, '#4c4b54'); far.loft([[20, 8.4, 6.6], [27, 0.3, 3.4]], { at: [-9, 0, -49], seg: 4, twist: 0.5, ...roof }); far.loft([[17, 7, 6], [23, 0.3, 3]], { at: [10, 0, -50], seg: 4, twist: 0.5, ...roof });
    for (let i = 0; i < 13; i++) far.box(1.4, 1.3, 1.2, { at: [-14.4 + i * 2.4, 13.5, -41.7], bevel: 0.08, color: '#5a5963', rough: 1 });
    for (const [x, y, z, c] of [[-11, 8, -41.4, '#ffb04a'], [-6, 9, -41.4, WITCH], [6, 8.4, -41.4, '#ffb04a'], [11, 9, -41.4, '#ffb04a'], [-11, 16.4, -44.4, SOUL], [-7, 16.4, -44.4, SOUL], [10, 14.4, -45.9, '#ffb04a']]) windowOf(far, [x, y, z], 0, c, 2.1);
    far.slab([[-3, 0], [3, 0], [3, 4.6], [1.8, 6.6], [0, 7.4], [-1.8, 6.6], [-3, 4.6]], 0.6, { at: [0, 0, -41.3], bevel: 0.1, color: '#1a1620' }); far.box(4.6, 0.2, 0.2, { at: [0, 0.3, -41.0], color: WITCH, glow: 0.8 });
    tower(-17.5, -43, 3.4, 19, 9, 4); tower(17.5, -43, 3.4, 16.5, 8, 3); tower(1.5, -53, 3.8, 28, 12, 4); tower(-26, -26, 3, 13, 7, 3); tower(26, -24, 3, 12, 7, 3); tower(28, 18, 3.4, 14, 8, 3); tower(-27, 20, 3, 12, 7, 2);
    for (const s of [1, -1]) { far.box(1.6, 6.2, 1.8, { at: [s * 5.6, 3.1, -17.9], bevel: 0.1, color: '#5f5e67', rough: 1 }); far.loft([[6.2, 1.5, 1.5], [9, 0.05, 0.05]], { at: [s * 5.6, 0, -17.9], seg: 4, twist: 0.5, ...roof }); } far.box(10, 1.5, 1.1, { at: [0, 4.6, -17.7], bevel: 0.08, color: '#54535c', rough: 1 }); far.place({ at: [0, 4.65, -17.1] }, () => skullOn(far, 1.4, { color: '#b9b3a2', rough: 0.9 }));
    /* A graveyard on all sides, and trees without leaves. */
    for (let i = 0; i < 44; i++) { const a = r() * TAU, d = 20.5 + r() * 13, x = Math.sin(a) * d * 1.05, z = Math.cos(a) * d * 1.05; if (Math.abs(x) < 4 && z < 0) continue; CS.addProp(far, { kind: 'tomb', x, z, rot: r() * 0.6 - 0.3, size: 0.9 + r() * 0.7, look: i }); }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + r() * 0.12, d = 21 + r() * 20, x = Math.sin(a) * d * 1.1, z = Math.cos(a) * d * 1.1; if (Math.abs(x) < 6 && z < 0) continue; CS.addProp(far, { kind: 'tree', x, z, far: true, rot: r() * 6, size: 1.1 + r() * 0.9, look: i }); }
    for (const [x, z, s] of [[-70, -60, 30], [64, -80, 36], [84, 20, 28], [-88, 30, 34], [20, 96, 30], [-50, 84, 26]]) far.place({ at: [x, -4, z], scale: [s, s * 0.62, s] }, () => boulder(far, 1.2, 1, '#3b3946', r, 12));
    const fire = WITCH; w.glowLamps([...w.map.props.filter((p) => p.kind === 'brazier').map((p) => [p.x, 1.4, p.z, 2.8, fire]), ...w.map.props.filter((p) => p.kind === 'fountain').map((p) => [p.x, 1, p.z, 3.4, SOUL]), ...w.map.props.filter((p) => p.kind === 'coffin').map((p) => [p.x, 0.6, p.z, 1.8, SOUL])]); w.flicker = true;
    const bats = flock(w, 16, '#0a090e', { size: 0.42, y: 9, spread: 7, far: 24, beat: 11, speed: 0.3 });
    /* Lost souls that drift through the yard. */
    const lost = Array.from({ length: 5 }, (_, i) => [sprite(w, SOUL, 1.7), sprite(w, '#eafff2', 0.6), i]);
    w.tick = (dt, t) => { bats(t); for (const [a, b, i] of lost) { const x = Math.sin(t * 0.11 + i * 1.9) * 13, z = Math.cos(t * 0.083 + i * 2.7) * 13, y = 3.4 + Math.sin(t * 0.7 + i) * 0.7; a.position.set(x, y, z); b.position.set(x, y + 0.1, z); a.material.opacity = 0.3 + Math.sin(t * 1.3 + i) * 0.1; b.material.opacity = 0.55; } };
  }

  /* A grey evening, a purple one, and then the hour of the ghosts. */
  const HAUNT = CS.moods({
    day: { fog: C(0.082, 0.07, 0.13), thick: 0.0105, low: 0.036, lie: 0.62, drift: 0.9, glow: C(0.4, 0.26, 0.46), sky: C(0.034, 0.03, 0.085), sunAt: [0.4, 0.5, -0.76], sun: C(0.86, 0.86, 1), power: 1.9, top: C(0.36, 0.37, 0.5), under: C(0.17, 0.16, 0.17), fill: 1.15, env: 0.42, wet: 0.4, torch: 0, rain: 0, motes: 0.3, lamp: 0.75, moon: 0.5 },
    dusk: { fog: C(0.105, 0.05, 0.12), thick: 0.0135, low: 0.05, lie: 0.62, drift: 0.9, glow: C(0.62, 0.22, 0.46), sky: C(0.04, 0.02, 0.075), sunAt: [-0.42, 0.2, -0.88], sun: C(1, 0.55, 0.62), power: 2.1, top: C(0.34, 0.25, 0.5), under: C(0.17, 0.12, 0.17), fill: 1.15, env: 0.38, wet: 0.35, torch: 0, rain: 0, motes: 0.5, lamp: 0.95 },
    storm: { fog: C(0.018, 0.026, 0.036), thick: 0.0165, low: 0.06, lie: 0.62, drift: 0.9, glow: C(0.07, 0.12, 0.13), sky: C(0.006, 0.009, 0.019), sunAt: [0.24, 0.42, -0.88], sun: C(0.62, 0.78, 1), power: 1.15, top: C(0.16, 0.21, 0.34), under: C(0.07, 0.075, 0.085), fill: 0.95, env: 0.2, wet: 0.8, torch: 0.85, rain: 0.35, motes: 0.2, lamp: 1.1, moon: 1 },
  });

  /* ================= candy land ================= */

  const SWEET = ['#ff7ab0', '#7ad4ff', '#ffe066', '#9be36a', '#c79bff', '#ffa35c'], ICING = { color: '#fff3f6', rough: 0.45 }, COCOA = { color: '#5a2f1a', rough: 0.4 }, COOKIE = { color: '#b06c34', rough: 0.9 }, WHIP = { color: '#fff6ee', rough: 0.6 };
  const swirl = (k, at, R, tall, o = WHIP) => { for (let i = 0; i < 5; i++) { const u = i / 5; k.ball([R * (1 - u * 0.78), R * 0.34, R * (1 - u * 0.78)], { at: [at[0] + Math.sin(i * 2) * R * 0.05, at[1] + u * tall, at[2] + Math.cos(i * 2) * R * 0.05], seg: 13, rows: 6, ...o }); } };
  const sprinkles = (k, n, fn, r) => { for (let i = 0; i < n; i++) { const [p, rot] = fn(r); k.block(0.028, 0.028, 0.1, { at: p, rot: rot || [r() * 3, r() * 6, 0], color: SWEET[i % 6], rough: 0.4, glow: 0.12 }); } };
  /* Icing that runs down from an edge: a scalloped strip facing +z, w wide. */
  const drip = (k, w, y, z, r, o = ICING) => { const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) { const h = 0.16 + r() * 0.26; k.box(w / n + 0.02, h, 0.08, { at: [-w / 2 + (i + 0.5) * (w / n), y - h / 2, z], bevel: 0.04, ...o }); } };

  MAKE.ginger = (k, o, r) => {
    const W = 2.3, D = 1.9, H = 2.8, look = (o.look || 0) % 3, tint = SWEET[look];
    k.box(W * 2 - 0.08, H - 0.12, D * 2 - 0.08, { at: [0, H / 2 - 0.06, 0], bevel: 0.05, ...COOKIE, paint: (x, y, z) => ({ dim: 0.9 + 0.16 * Math.sin(x * 9 + y * 7) * Math.sin(z * 11 + y * 3) }) });
    for (const [x, z, turn, w] of [[0, D - 0.04, 0, W * 2], [0, -D + 0.04, Math.PI, W * 2], [W - 0.04, 0, Math.PI / 2, D * 2], [-W + 0.04, 0, -Math.PI / 2, D * 2]]) k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      drip(k, w, H - 0.04, 0.05, r); k.box(w, 0.1, 0.08, { at: [0, 0.08, 0.02], bevel: 0.04, ...ICING });
      for (let i = 0; i < Math.round(w / 0.42); i++) k.ball([0.11, 0.11, 0.07], { at: [-w / 2 + 0.26 + i * 0.42, 0.34, 0.04], color: SWEET[(i + look) % 6], rough: 0.2, seg: 10, rows: 6 });
      if (turn) { k.box(0.94, 0.94, 0.06, { at: [0, 1.4, 0.03], bevel: 0.05, ...ICING }); k.box(0.76, 0.76, 0.06, { at: [0, 1.4, 0.05], bevel: 0.02, color: '#ffd98a', glow: 0.8, rough: 0.2 }); k.box(0.06, 0.8, 0.05, { at: [0, 1.4, 0.075], bevel: 0.02, ...ICING }); k.box(0.8, 0.06, 0.05, { at: [0, 1.4, 0.075], bevel: 0.02, ...ICING }); for (const s of [1, -1]) k.box(0.24, 1.0, 0.07, { at: [s * 0.62, 1.4, 0.03], bevel: 0.03, color: tint, rough: 0.4 }); }
    });
    for (const x of [1, -1]) for (const z of [1, -1]) candyCane(k, [x * (W - 0.03), 0, z * (D - 0.03)], H - 0.1, 0.1, tint);
    /* A chocolate door with a window in it, beside the step. */
    k.slab([[-0.48, 0], [0.48, 0], [0.48, 1.6], [0.3, 1.95], [0, 2.08], [-0.3, 1.95], [-0.48, 1.6]], 0.1, { at: [0.75, 0, D], bevel: 0.04, ...ICING }); k.slab([[-0.4, 0], [0.4, 0], [0.4, 1.55], [0.24, 1.86], [0, 1.96], [-0.24, 1.86], [-0.4, 1.55]], 0.14, { at: [0.75, 0, D], bevel: 0.03, ...COCOA }); k.can(0.15, 0.15, 0.04, { at: [0.75, 1.45, D + 0.07], rot: [Math.PI / 2, 0, 0], seg: 14, color: '#ffd98a', glow: 1 }); k.ball(0.05, { at: [1.04, 0.95, D + 0.1], color: SWEET[2], seg: 8, rows: 5 });
    /* The roof: thick icing with sweets pressed into it, flat enough to stand on. */
    k.box(W * 2, 0.16, D * 2, { at: [0, H - 0.08, 0], bevel: 0.07, ...ICING }); sprinkles(k, 46, (q) => [[(q() - 0.5) * (W * 2 - 0.4), H + 0.0, (q() - 0.5) * (D * 2 - 0.4)], [0, q() * 6, 0]], r);
    k.box(1.3, 1.36, 1.1, { at: [-1.55, 0.68, 2.45], bevel: 0.08, color: tint, rough: 0.35 }); k.box(1.32, 0.1, 1.12, { at: [-1.55, 1.35, 2.45], bevel: 0.05, ...ICING }); for (const s of [0, 1, 2]) k.ball([0.1, 0.1, 0.05], { at: [-1.95 + s * 0.4, 0.7, 3.0], ...ICING, seg: 9, rows: 5 });
  };
  /* A stick with stripes that wind around it. */
  function candyCane(k, at, h, R, c = '#e8303f', hook = 0, seg = 10) {
    const n = Math.round(h / (seg < 8 ? 0.16 : 0.09)), p = [], t = [], line = [];
    for (let j = 0; j <= n; j++) line.push([0, (j / n) * h, 0]); if (hook) for (let i = 1; i <= 9; i++) { const a = (i / 9) * 3.4; line.push([hook - Math.cos(a) * hook, h + Math.sin(a) * hook, 0]); }
    k.tube(line.map((v) => v.map((q, i) => q + at[i])), R, { seg, rough: 0.25, paint: (x, y, z, nx, ny, nz, i) => ({ color: ((i % seg) + Math.floor(i / seg) * 1.25) % seg < 5 ? c : '#fff4f4' }) });
  }
  MAKE.cane = (k) => { k.can(0.24, 0.2, 0.16, { at: [0, 0.08, 0], seg: 14, ...COCOA }); candyCane(k, [0, 0.05, 0], 3.0, 0.085, '#e8303f', 0.32); k.tube([[0.64, 3.0, 0], [0.64, 2.86, 0]], 0.015, { color: '#fff', seg: 4 }); k.ball([0.19, 0.2, 0.19], { at: [0.64, 2.68, 0], color: '#ffd45a', glow: 2.0, rough: 0.2, seg: 14, rows: 9 }); };
  const layer = (R, h, look) => (k, o, r) => {
    const cake = [{ color: '#f7a8c4', rough: 0.8 }, { color: '#fff0d8', rough: 0.8 }, { color: '#8a4f30', rough: 0.8 }][look];
    k.loft([[0, R - 0.04, R - 0.04], [0.06, R, R], [h - 0.1, R, R], [h, R - 0.08, R - 0.08]], { seg: 40, ...cake, paint: (x, y) => (y > 0.38 && y < 0.55 ? { color: '#fff6ee' } : {}) });
    const n = Math.round(R * 13); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, h2 = 0.14 + r() * 0.3; k.box((TAU * R) / n + 0.02, h2, 0.09, { at: [Math.sin(a) * (R - 0.01), h - 0.02 - h2 / 2, Math.cos(a) * (R - 0.01)], rot: [0, a, 0], bevel: 0.04, ...(look === 1 ? COCOA : ICING) }); if (i % 3 === 0) k.ball([0.12, 0.1, 0.12], { at: [Math.sin(a) * (R - 0.02), 0.1, Math.cos(a) * (R - 0.02)], seg: 8, rows: 5, ...WHIP }); }
    k.can(R - 0.05, R - 0.05, 0.05, { at: [0, h - 0.025, 0], seg: 40, ...(look === 1 ? COCOA : ICING) }); sprinkles(k, Math.round(R * 18), (q) => { const a = q() * TAU, d = Math.sqrt(0.45 + q() * 0.5) * (R - 0.2); return [[Math.sin(a) * d, h + 0.004, Math.cos(a) * d], [0, q() * 6, 0]]; }, r);
    if (look === 2) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, x = Math.sin(a) * 0.98, z = Math.cos(a) * 0.98; k.can(0.045, 0.045, 0.5, { at: [x, h + 0.25, z], seg: 8, color: SWEET[i] }); k.loft([[h + 0.52, 0.03, 0.03], [h + 0.6, 0.045, 0.045], [h + 0.74, 0.002, 0.002]], { at: [x, 0, z], seg: 7, color: '#ffb03a', glow: 2.6 }); }
  };
  MAKE.cake = layer(3, 0.95, 0); MAKE.cake2 = layer(2.1, 0.95, 1); MAKE.cake3 = layer(1.2, 0.95, 2);
  const donut = (k, at, R, c, r, tilt = 0) => k.place({ at, rot: [tilt, r() * 6, 0] }, () => { const ring = (q, y0, o) => { const pts = []; for (let i = 0; i <= 20; i++) pts.push([Math.sin((i / 20) * TAU) * R * 0.62, y0, Math.cos((i / 20) * TAU) * R * 0.62]); k.tube(pts, q, { seg: 9, ...o }); }; ring(R * 0.36, 0, { color: '#c98a4a', rough: 0.85 }); ring(R * 0.345, R * 0.06, { color: c, rough: 0.25 }); sprinkles(k, 24, (q) => { const a = q() * TAU, d = R * (0.45 + q() * 0.36); return [[Math.sin(a) * d, R * 0.4 - Math.abs(d / R - 0.62) * R * 0.45, Math.cos(a) * d], [0, q() * 6, 0]]; }, r); });
  MAKE.donuts = (k, o, r) => { for (let i = 0; i < 2; i++) donut(k, [(r() - 0.5) * 0.08, 0.31 + i * 0.44, (r() - 0.5) * 0.08], 0.9, [SWEET[(o.look || 0) % 6], '#5a2f1a'][(i + (o.look || 0)) % 2], r); k.can(0.3, 0.3, 0.9, { at: [0, 0.5, 0], seg: 12, color: '#b87a3e', rough: 0.9 }); };
  MAKE.mallow = (k, o) => { k.loft([[0, 0.58, 0.58], [0.08, 0.66, 0.66], [0.5, 0.66, 0.66], [0.6, 0.56, 0.56]], { seg: 24, color: '#ffe3ee', rough: 0.75 }); k.loft([[0.24, 0.668, 0.668], [0.36, 0.668, 0.668]], { seg: 24, open: true, color: '#ff9ac0', rough: 0.75 }); for (let i = 0; i < 3; i++) k.place({ at: [0, 0.605, 0.17 - i * 0.17], rot: [-Math.PI / 2, 0, 0] }, () => k.slab([[-0.2, -0.07], [0, 0.06], [0.2, -0.07], [0.2, 0], [0, 0.13], [-0.2, 0]], 0.012, { bevel: 0.002, color: '#ff5a96', glow: 0.7 })); };
  /* A big flat lolly with a spiral. */
  MAKE.lolly = (k, o, r) => {
    const c = SWEET[(o.look || 0) % 6], far = o.far, R = 0.95; k.can(0.075, 0.075, 3, { at: [0, 1.5, 0], seg: far ? 5 : 9, color: '#fff6ee', rough: 0.5 });
    k.place({ at: [0, 3.6, 0], rot: [0, r() * 0.8 - 0.4, 0] }, () => { k.place({ rot: [Math.PI / 2, 0, 0] }, () => k.loft([[-0.13, R * 0.9, R * 0.9], [-0.07, R, R], [0.07, R, R], [0.13, R * 0.9, R * 0.9]], { seg: far ? 14 : 30, color: '#fff6f8', rough: 0.2 })); for (const z of far ? [0.13] : [0.13, -0.13]) { const pts = [], rad = []; for (let i = 0; i <= (far ? 22 : 54); i++) { const u = i / (far ? 22 : 54), a = u * TAU * 2.6; pts.push([Math.sin(a) * u * R * 0.9, Math.cos(a) * u * R * 0.9, z]); rad.push(0.05 + u * 0.05); } k.tube(pts, rad, { color: c, rough: 0.18, seg: 5 }); } });
    if (!far) { for (const s of [1, -1]) k.loft([[0, 0.02, 0.02], [0.2, 0.13, 0.05], [0.3, 0.02, 0.02]], { at: [0, 2.62, 0.05], rot: [0, 0, s * 1.4], seg: 8, color: c, rough: 0.4 }); k.can(0.26, 0.2, 0.1, { at: [0, 0.05, 0], seg: 12, ...COCOA }); }
  };
  MAKE.choc = (k) => { k.box(0.4, 1.08, 2.96, { at: [0, 0.55, 0], bevel: 0.03, ...COCOA }); for (const s of [1, -1]) for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) k.box(0.07, 0.31, 0.45, { at: [s * 0.2, 0.2 + y * 0.36, -1.24 + i * 0.496], bevel: 0.03, ...COCOA, dim: 1.15 }); k.box(0.46, 0.62, 1.0, { at: [0, 0.31, 1.02], bevel: 0.02, color: '#e0b93a', metal: 0.8, rough: 0.35 }); k.box(0.47, 0.34, 0.9, { at: [0, 0.22, 1.08], bevel: 0.02, color: '#c8323f', rough: 0.5 }); };
  MAKE.wafer = (k, o, r) => { for (let i = 0; i < 4; i++) k.box(1.0 - i * 0.004, 0.13, 3.58, { at: [0, 0.075 + i * 0.185, 0], bevel: 0.015, color: '#d9a254', rough: 0.9 }); for (let i = 0; i < 3; i++) k.box(0.95, 0.07, 3.5, { at: [0, 0.168 + i * 0.185, 0], bevel: 0.02, color: ['#ff9ac0', '#fff0d8', '#6a3a22'][i], rough: 0.6 }); for (let i = 0; i < 9; i++) k.box(1.0, 0.02, 0.03, { at: [0, 0.71, -1.6 + i * 0.4], bevel: 0.006, color: '#b87f38' }); for (let i = 0; i < 3; i++) k.box(0.03, 0.02, 3.55, { at: [-0.3 + i * 0.3, 0.712, 0], bevel: 0.006, color: '#b87f38' }); };
  MAKE.gumdrop = (k, o, r) => { const c = SWEET[(o.look || 0) % 6]; k.loft([[0, 0.92, 0.92], [0.1, 0.96, 0.96], [0.4, 0.84, 0.84], [0.7, 0.6, 0.6], [0.88, 0.36, 0.36], [0.95, 0.12, 0.12]], { seg: 26, color: c, rough: 0.3, glow: 0.14 }); for (let i = 0; i < (o.far ? 0 : 90); i++) { const a = r() * TAU, u = r(), y = 0.05 + u * 0.85, R = 0.97 * Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.98, 2.2))); k.block(0.03, 0.03, 0.03, { at: [Math.sin(a) * R, y, Math.cos(a) * R], rot: [r() * 3, r() * 3, 0], color: '#ffffff', rough: 0.2 }); } };
  MAKE.cupcake = (k, o, r) => { const c = SWEET[(o.look || 0) % 6]; stripes(k, [[0, 0.72], [0.62, 1.0]], 30, [c, '#fff3f6'], { rough: 0.7 }); k.can(0.98, 0.98, 0.06, { at: [0, 0.62, 0], seg: 24, ...COOKIE }); for (const [y, R] of [[0.68, 0.95], [0.86, 0.74], [1.01, 0.48]]) k.ball([R, 0.19, R], { at: [0, y, 0], seg: 22, rows: 6, color: ['#fff3f6', '#ffd0e0', '#d8c4ff'][(o.look || 0) % 3], rough: 0.55 }); sprinkles(k, 34, (q) => { const a = q() * TAU, d = 0.45 + q() * 0.4; return [[Math.sin(a) * d, 0.86 + (0.9 - d) * 0.42, Math.cos(a) * d]]; }, r); k.ball(0.15, { at: [0, 1.2, 0], color: '#e0203a', rough: 0.12, seg: 12, rows: 8 }); k.tube([[0, 1.32, 0], [0.05, 1.46, 0.02], [0.14, 1.54, 0.02]], 0.012, { color: '#4a7a2a', seg: 4 }); };
  MAKE.icecone = (k, o, r) => { const c = [['#ffb0cc', '#8a5030'], ['#b0f0d0', '#ffe9b0']][(o.look || 0) % 2]; k.loft([[0, 0.5, 0.5], [0.2, 0.62, 0.62], [1.7, 0.95, 0.95], [1.82, 1.0, 1.0]], { seg: 24, color: '#d99a4a', rough: 0.9, paint: (x, y, z) => ({ dim: 0.85 + 0.25 * Math.sign(Math.sin(Math.atan2(x, z) * 9 + y * 7) * Math.sin(Math.atan2(x, z) * 9 - y * 7)) }) }); k.ball([1.0, 0.86, 1.0], { at: [0, 2.2, 0], seg: 22, rows: 11, color: c[0], rough: 0.6 }); k.ball([0.8, 0.72, 0.8], { at: [0.06, 3.0, 0], seg: 20, rows: 10, color: c[1], rough: 0.6 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.ball([0.2, 0.18 + r() * 0.1, 0.16], { at: [Math.sin(a) * 0.93, 1.82 - r() * 0.1, Math.cos(a) * 0.93], color: c[0], rough: 0.6, seg: 8, rows: 5 }); } k.ball(0.16, { at: [0.06, 3.78, 0], color: '#e0203a', rough: 0.12, seg: 10, rows: 7 }); sprinkles(k, 40, (q) => { const a = q() * TAU, u = 0.3 + q() * 0.6; return [[0.06 + Math.sin(a) * 0.8 * Math.cos(u), 3.0 + 0.72 * Math.sin(u), Math.cos(a) * 0.8 * Math.cos(u)]]; }, r); };
  MAKE.jelly = (k, o, r) => { const c = SWEET[(o.look || 0) % 6]; k.box(1.28, 0.96, 1.28, { at: [0, 0.5, 0], bevel: 0.16, taper: [0.9, 0.9], color: c, rough: 0.08, glow: 0.24 }); k.box(0.8, 0.5, 0.8, { at: [0, 0.6, 0], bevel: 0.1, color: '#fff', glow: 0.2 }); for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? 1 : -1, q = r() < 0.5; k.block(0.035, 0.035, 0.035, { at: q ? [s * 0.6, 0.15 + r() * 0.6, (r() - 0.5)] : [(r() - 0.5), r() < 0.5 ? 0.975 : 0.2 + r() * 0.5, s * (0.4 + r() * 0.2)], rot: [r() * 3, r() * 3, 0], color: '#fff' }); } };
  MAKE.gumball = (k, o, r) => { const c = ['#e0303f', '#3a8fe0'][(o.look || 0) % 2]; k.loft([[0, 0.5, 0.5], [0.1, 0.5, 0.5], [0.16, 0.34, 0.34], [0.8, 0.3, 0.3], [0.95, 0.44, 0.44], [1.08, 0.46, 0.46]], { seg: 20, crisp: true, color: c, rough: 0.25, metal: 0.4 }); k.ball(0.54, { at: [0, 1.52, 0], color: '#cfeaff', rough: 0.05, glow: 0.12, seg: 20, rows: 12 }); for (let i = 0; i < 70; i++) { const a = i * 2.4, u = -0.95 + (i / 70) * 1.5, q = Math.sqrt(Math.max(0, 1 - u * u)); k.ball(0.085, { at: [Math.sin(a) * q * 0.52, 1.52 + u * 0.52, Math.cos(a) * q * 0.52], color: SWEET[i % 6], rough: 0.15, seg: 6, rows: 4 }); } k.loft([[1.98, 0.3, 0.3], [2.08, 0.26, 0.26], [2.14, 0.08, 0.08]], { seg: 16, color: c, rough: 0.25, metal: 0.4 }); k.box(0.26, 0.26, 0.08, { at: [0, 0.58, 0.31], bevel: 0.03, ...GOLD }); k.box(0.16, 0.05, 0.06, { at: [0, 0.6, 0.37], rot: [0, 0, 0.5], bevel: 0.01, color: '#fff' }); };

  /* Pink sugar, a river of chocolate, and a path of biscuits over it. */
  const candyGround = (list) => `
    {
      ${NOISE}
      vec3 sugar = mix(vec3(0.6, 0.17, 0.3), vec3(0.78, 0.36, 0.48), clamp(big * 0.7 + fine * 0.3, 0.0, 1.0));
      vec3 mint = mix(vec3(0.13, 0.46, 0.27), vec3(0.3, 0.64, 0.42), fine);
      vec3 g = mix(sugar, mint, smoothstep(0.52, 0.6, big * 0.55 + mix2 * 0.45 + (grit - 0.5) * 0.12));
      float spark = step(0.985, ${HASH('floor(w * 26.0)')}) * step(length(w), 40.0);
      g += spark * 0.4;
      float bend = sin(w.y * 0.24) * 3.2 + sin(w.y * 0.11 + 1.0) * 2.0, off = abs(w.x - 1.8 - bend) + (mix2 - 0.5) * 0.7, river = smoothstep(1.24, 1.14, off), bank = smoothstep(1.62, 1.5, off) * (1.0 - river);
      vec2 flow = vec2(w.x * 0.2, w.y * 0.13 - uTime * 0.03); float curl = texture2D(uDetail, flow + texture2D(uDetail, flow * 0.6 + uTime * 0.004).rg * 0.35).g;
      vec3 choco = mix(vec3(0.075, 0.027, 0.012), vec3(0.17, 0.07, 0.034), smoothstep(0.4, 0.66, curl));
      g = mix(g, vec3(0.8, 0.72, 0.7), bank);
      g = mix(g, choco, river);
      /* Round biscuits, one after the other. */
      vec2 q = vec2(w.x + 0.2 - sin(w.y * 0.13) * 0.8, w.y) / vec2(1.16, 1.18) + vec2(1.0, 0.0); q.y += floor(q.x) * 0.5; vec2 id = floor(q), f = (fract(q) - 0.5) * vec2(1.16, 1.18); float h = ${HASH('id')}, on = step(abs(id.x - 0.5), 0.6) * step(abs(w.y), 17.4), r2 = length(f) + (grit - 0.5) * 0.05;
      float bis = on * smoothstep(0.54, 0.5, r2); vec3 dough = mix(vec3(0.34, 0.18, 0.075), vec3(0.5, 0.29, 0.13), fine * 0.5 + h * 0.5) * (0.75 + 0.35 * smoothstep(0.56, 0.3, r2));
      vec2 chip = fract(f * 4.3 + h * 7.0) - 0.5; dough = mix(dough, vec3(0.07, 0.03, 0.015), step(length(chip + (h - 0.5) * 0.4), 0.2) * step(r2, 0.44));
      g = mix(g, dough, bis);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(mix(0.8, 0.9, bis), 0.09, river * (1.0 - bis));
      surfMetal = 0.0;
      vec2 wave = texture2D(uDetail, flow * 2.0).ba - 0.5;
      slope = mix(slope * 0.6 * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * 0.5, river * (1.0 - bis));
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.17)}
      surfLight += (diffuseColor.rgb * 0.9 + spark * 0.5) * glowing * uLamp;
    }`;

  const candyEdge = (k, half, r) => sides(half, 1.82, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2;
    k.place({ at: place(mid, 0, 0.6), rot: turned(side) }, () => { k.box(b - a, 0.36, 0.5, { at: [0, 0.18, 0], bevel: 0.12, ...ICING }); for (const q of [-0.61, 0, 0.61]) { candyCane(k, [q, 0.2, 0], 0.95, 0.1, SWEET[(i + side) % 6], 0, 6); k.ball(0.17, { at: [q, 1.24, 0], color: SWEET[(i + side + 2) % 6], rough: 0.15, glow: 0.2, seg: 9, rows: 6 }); } k.box(b - a, 0.1, 0.12, { at: [0, 0.78, 0], bevel: 0.05, ...COCOA }); });
  });

  function outsideCandy(w, far, r) {
    /* Hills of ice cream with cream on top, and sauce running down. */
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + r() * 0.2, ring = i % 2, d = ring ? 78 + r() * 24 : 44 + r() * 10, s = ring ? 18 + r() * 12 : 8 + r() * 5, c = ['#ffb0cc', '#c8f0dc', '#fff0c4', '#d8c4ff', '#ffc8a0', '#b8e4ff'][i % 6], x = Math.sin(a) * d, z = Math.cos(a) * d;
      far.ball([s, s * 0.9, s], { at: [x, s * 0.05, z], seg: 20, rows: 12, color: c, rough: 0.8, paint: (px, py, pz) => ({ dim: 0.9 + 0.1 * Math.sin(px * 0.9 + py) * Math.sin(pz * 0.8) }) });
      far.loft([[s * 0.95 + 0.4, s * 0.16, s * 0.16], [s * 0.86, s * 0.42, s * 0.42], [s * 0.66, s * 0.72, s * 0.72]].reverse(), { at: [x, s * 0.03, z], seg: 18, color: ring ? '#fff6ee' : '#6a3a22', rough: 0.4 }); if (i % 3 === 0) far.ball(s * 0.16, { at: [x, s * 1.08, z], color: '#e0203a', rough: 0.2, seg: 12, rows: 8 });
    }
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + r() * 0.14, d = 20.5 + r() * r() * 20, x = Math.sin(a) * d * 1.08, z = Math.cos(a) * d * 1.08; if (Math.abs(x) < 4 && z < 0) continue; if (i % 3) CS.addProp(far, { kind: 'lolly', x, z, far: true, rot: Math.atan2(-x, -z), size: 1 + r() * 1.1, look: i }); else puffTree(far, x, z, 1 + r() * 0.7, ['#ffc4dc', '#c4e8ff', '#fff0f6'][i % 9 / 3 | 0], r); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 19.4 + r() * 12; CS.addProp(far, { kind: 'gumdrop', x: Math.sin(a) * d * 1.06, z: Math.cos(a) * d * 1.06, far: true, size: 0.4 + r() * 0.9, look: i }); }
    for (const p of [{ kind: 'ginger', x: 7.4, z: -24.5, rot: -0.2, look: 2 }, { kind: 'ginger', x: -8.4, z: -26, rot: 0.3, look: 1 }, { kind: 'ginger', x: 23.5, z: 5, rot: -1.6, look: 0 }, { kind: 'ginger', x: -23.5, z: -6, rot: 1.5, look: 2 }, { kind: 'icecone', x: -20.5, z: 8, look: 0, size: 1.6 }, { kind: 'icecone', x: 21, z: -9, look: 1, size: 1.7 }, { kind: 'cupcake', x: 9, z: 22, look: 0, size: 1.7 }, { kind: 'cupcake', x: -9, z: 22, look: 1, size: 1.6 }]) CS.addProp(far, { rot: 0, ...p });
    /* A castle of wafers and ice cream far down the path. */
    far.place({ at: [0, 0, -46] }, () => { far.box(15, 8, 6, { at: [0, 4, 0], bevel: 0.4, ...COOKIE }); drip(far, 15, 8.1, 3.1, r); for (const [x, h, c] of [[-8, 13, 0], [8, 13, 1], [0, 18, 4]]) { far.can(2.2, 2.2, h, { at: [x, h / 2, 0], seg: 18, color: ['#ffd0e0', '#fff0c4', '#d8c4ff'][c % 3], rough: 0.7 }); far.loft([[h, 2.9, 2.9], [h + 5.4, 0.05, 0.05]], { at: [x, 0, 0], seg: 18, color: '#d99a4a', rough: 0.9 }); far.ball(0.6, { at: [x, h + 5.5, 0], color: '#e0203a', rough: 0.2, seg: 10, rows: 7 }); for (let y = 1; y < h; y += 3) far.loft([[y, 2.24, 2.24], [y + 0.5, 2.24, 2.24]], { at: [x, 0, 0], seg: 18, open: true, color: SWEET[c] }); } far.slab([[-1.8, 0], [1.8, 0], [1.8, 2.6], [1, 3.8], [0, 4.2], [-1, 3.8], [-1.8, 2.6]], 0.4, { at: [0, 0, 3], bevel: 0.1, ...COCOA }); });
    /* A rainbow over all of it. */
    const pos = [], col = [], idx = [], hue = ['#ff5a6a', '#ffa35c', '#ffe066', '#9be36a', '#7ad4ff', '#c79bff'], q = new T.Color();
    hue.forEach((c, b) => { q.set(c); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; for (const e of [0, 1]) { const R = 62 - (b + e) * 1.7; pos.push(Math.cos(a) * R, Math.sin(a) * R * 0.86 - 5, -96); col.push(q.r, q.g, q.b); } if (i < 40) { const n = b * 82 + i * 2; idx.push(n, n + 2, n + 3, n, n + 3, n + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); w.group.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, fog: false })));
    w.glowLamps([...w.map.props.filter((p) => p.kind === 'cane').map((p) => [...world(p, 0.64, 2.68, 0), 2.4, '#ffd45a']), ...w.map.props.filter((p) => p.kind === 'cake3').map((p) => [p.x, p.y + 1.7, p.z, 2.6, '#ffb03a'])]);
    /* Clouds of candy floss that float by. */
    const fluff = Array.from({ length: 9 }, (_, i) => { const k = new CS.Sculpt(); for (let j = 0; j < 7; j++) k.ball([2.4 + r() * 1.6, 1.3 + r() * 0.7, 1.8 + r()], { at: [(j - 3) * 1.5, r() * 1.1 - Math.abs(j - 3) * 0.3, (r() - 0.5) * 1.6], seg: 10, rows: 7, color: ['#ffc4dc', '#fff0f6', '#d4ecff'][i % 3], rough: 1, glow: 0.12 }); const m = piece(w, k, false); m.scale.setScalar(0.9 + (i % 3) * 0.35); return m; });
    w.tick = (dt, t) => fluff.forEach((m, i) => m.position.set((((t * (0.35 + (i % 3) * 0.12) + i * 21) % 150) + 150) % 150 - 75, 17 + (i % 4) * 4 + Math.sin(t * 0.3 + i) * 0.5, -30 - (i % 5) * 12 + (i > 6 ? 90 : 0)));
  }
  const puffTree = (k, x, z, s, c, r) => k.place({ at: [x, 0, z], scale: s }, () => { candyCane(k, [0, 0, 0], 2.2, 0.16, '#e8303f', 0, 6); for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i ? 0.75 : 0; k.ball([1.0, 0.85, 1.0], { at: [Math.sin(a) * d, 2.8 + (i % 2) * 0.45, Math.cos(a) * d], seg: 11, rows: 7, color: c, rough: 1, dim: 0.92 + r() * 0.12 }); } });

  /* A sunny morning, an evening like peach, and a purple night full of stars. */
  const SWEETS = CS.moods({
    day: { fog: C(0.7, 0.46, 0.66), thick: 0.0046, low: 0.004, lie: 0.5, drift: 0.5, glow: C(1.0, 0.8, 0.78), sky: C(0.07, 0.36, 0.86), sunAt: [0.46, 0.64, -0.6], sun: C(1, 0.95, 0.86), power: 3.0, top: C(0.58, 0.62, 0.76), under: C(0.52, 0.36, 0.42), fill: 1.0, env: 0.5, wet: 0, torch: 0, rain: 0, motes: 0.25, lamp: 0.2 },
    dusk: { fog: C(0.62, 0.32, 0.36), thick: 0.0066, low: 0.008, lie: 0.5, drift: 0.6, glow: C(1.25, 0.6, 0.34), sky: C(0.24, 0.16, 0.42), sunAt: [-0.42, 0.22, -0.88], sun: C(1, 0.62, 0.4), power: 3.0, top: C(0.52, 0.42, 0.66), under: C(0.46, 0.26, 0.32), fill: 1.0, env: 0.46, wet: 0, torch: 0, rain: 0, motes: 0.6, lamp: 0.8 },
    storm: { fog: C(0.07, 0.04, 0.12), thick: 0.0105, low: 0.014, lie: 0.5, drift: 0.7, glow: C(0.24, 0.13, 0.36), sky: C(0.02, 0.014, 0.06), sunAt: [-0.36, 0.5, -0.78], sun: C(0.76, 0.72, 1), power: 1.3, top: C(0.28, 0.24, 0.5), under: C(0.24, 0.14, 0.24), fill: 1.1, env: 0.3, wet: 0, torch: 0.65, rain: 0, motes: 0.3, snow: 0.6, lamp: 1.1, moon: 1 },
  });

  /* ================= all together ================= */
  /* For the places in places3.js. */
  Object.assign(CS.yard, { HASH, stripes, cloth, steps, flag, flock, piece, sprite, bulbs, word });
  Object.assign(CS.looks, {
    ship: {
      moods: SEA, dry: DECK.toFixed(1), soil: [0.26, 0.17, 0.1], steps: ['step1', 'step2'], grass: 0, falls: ['rain', 'motes'], bare: () => true, edge: shipEdge, outside: outsideShip, mist: 0,
      level: () => 0, land: (x, z, d) => (d > DECK ? -3 : 0),
      ground: (map, q) => shipGround(spots(map, q, [...map.props.filter((p) => p.kind === 'shiplamp').map((p) => [p.x, p.z, '#ff9a3e', 1.7]), ...map.props.filter((p) => p.kind === 'cabin').map((p) => { const [x, , z] = world(p, 1.75, 0, 2.8); return [x, z, '#ff9a4a', 1]; }), ...map.props.filter((p) => p.kind === 'hatch' || p.kind === 'chest').map((p) => [p.x, p.z, '#ffae3a', 0.8])])),
      bulbs: (map) => map.props.filter((p) => p.kind === 'shiplamp').slice(0, 3).map((p) => ({ at: [p.x, 2.5, p.z], color: '#ffa654', power: 20, far: 11, fire: true })),
    },
    park: {
      moods: FAIR, soil: [0.14, 0.12, 0.14], steps: ['step1', 'step2'], grass: 0, falls: ['rain', 'motes'], bare: () => true, edge: parkEdge, outside: outsidePark, level: () => 0,
      ground: (map, q) => parkGround(spots(map, q, [
        ...map.props.filter((p) => p.kind === 'parklamp').map((p) => [p.x, p.z, NEON[p.color], 1, 3.7]),
        ...map.props.filter((p) => p.kind === 'carousel').map((p) => [p.x, p.z, '#ffb45e', 1.6, 2.6]),
        ...map.props.filter((p) => p.kind === 'booth').map((p) => { const [x, , z] = world(p, 0, 0, 1.5); return [x, z, '#ffae6a', 0.9, 1.6]; }),
        ...map.props.filter((p) => p.kind === 'tent').map((p) => { const [x, , z] = world(p, 0, 0, 3.1); return [x, z, '#ff9a4a', 0.9, 1.4]; }), [0, -17.5, '#ffc05a', 1, 6],
      ]), map.props.filter((p) => ['carousel', 'fountain', 'bouncy'].includes(p.kind)).map((p) => (p.kind === 'carousel' ? [p.x, p.z, 4.6, '0.24, 0.04, 0.06', '0.3, 0.26, 0.2'] : p.kind === 'fountain' ? [p.x, p.z, 2.9, '0.05, 0.12, 0.24', '0.28, 0.25, 0.2'] : [p.x, p.z, 3.4, '0.2, 0.06, 0.2', '0.28, 0.22, 0.1']))),
      bulbs: (map) => map.props.filter((p) => p.kind === 'parklamp').slice(0, 3).map((p) => ({ at: [p.x, 3.5, p.z], color: NEON[p.color], power: 24, far: 13 })),
    },
    volcano: {
      moods: FIRE, soil: [0.1, 0.085, 0.08], steps: ['step1', 'step2'], grass: 0, falls: ['motes'], bare: () => true, edge: lavaEdge, outside: outsideVolcano,
      level: () => 0, land: (x, z, d) => (d > 18 ? -0.35 : 0),
      ground: (map, q) => lavaGround(spots(map, q, [...map.props.filter((p) => ['spire', 'lavarock', 'basalt'].includes(p.kind)).map((p) => [p.x, p.z, '#ff5a1a', 0.7]), ...map.props.filter((p) => p.kind === 'lab').map((p) => { const [x, , z] = world(p, 1.74, 0, 2.6); return [x, z, '#ffb060', 1.6]; })]), map.burns || []),
      bulbs: (map) => (map.burns || []).slice(0, 3).map(([x, z]) => ({ at: [x, 0.9, z], color: '#ff5a1a', power: 26, far: 11, fire: true })),
    },
    castle: {
      moods: HAUNT, soil: [0.15, 0.15, 0.17], steps: ['step1', 'step2'], grass: 0.55, falls: ['rain', 'motes'], edge: castleEdge, outside: outsideCastle, hues: ['#4a5a40', '#3b4a38', '#5a6246', '#46503f', '#545a52'],
      level: () => 0.7, bare: (x, z) => Math.abs(x - Math.sin(z * 0.2) * 0.7) < 2.6,
      ground: (map, q) => castleGround(spots(map, q, [...map.props.filter((p) => p.kind === 'brazier').map((p) => [p.x, p.z, '#9a4aff', 2.4]), ...map.props.filter((p) => ['fountain', 'coffin'].includes(p.kind)).map((p) => [p.x, p.z, '#4aff8a', p.kind === 'coffin' ? 0.8 : 1.7]), ...map.props.filter((p) => p.kind === 'crypt').map((p) => { const [x, , z] = world(p, 0, 0, 3.6); return [x, z, '#4aff8a', 1]; })])),
      bulbs: (map) => map.props.filter((p) => p.kind === 'brazier').slice(0, 3).map((p) => ({ at: [p.x, 1.6, p.z], color: '#a860ff', power: 22, far: 10, fire: true })),
    },
    candy: {
      moods: SWEETS, soil: [0.6, 0.34, 0.42], steps: ['snow1', 'snow2'], grass: 0, falls: ['motes', 'snow'], bare: () => true, edge: candyEdge, outside: outsideCandy, mist: 0, level: () => 0.8,
      ground: (map, q) => candyGround(spots(map, q, map.props.filter((p) => p.kind === 'cane').map((p) => { const [x, , z] = world(p, 0.64, 0, 0); return [x, z, '#ffc04a', 1.9]; }))),
      bulbs: (map) => map.props.filter((p) => p.kind === 'cane').slice(0, 3).map((p) => ({ at: world(p, 0.64, 2.5, 0), color: '#ffcf6a', power: 20, far: 11 })),
    },
  });
})();
