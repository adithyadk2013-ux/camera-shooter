/* Camera Shooter - how the endless tower looks: a room high above the clouds with windows all around, a lift with doors that
   fold away, and ten kinds of floors. Every floor is put together while you ride, when nobody can see it. See scenes.js. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp } = CS, { MAKE, light, sides, turned, C, cloth } = CS.yard, W = CS.TOWER, { shape, STEEL, DARK } = CS.SCENES;
  const TALL = 5.8, OUT = [-1, 1, 1, -1], TAU = Math.PI * 2;

  /* The same order as CS.TOWER.zones. */
  const ROOMS = [
    { wall: { color: '#8b8d89', rough: 0.9 }, trim: { color: '#d9a321', rough: 0.55, wear: 0.3 }, lamp: '#ffe9c0' },
    { wall: { color: '#2b2a3c', rough: 0.5, metal: 0.3 }, trim: { color: '#ff2f8e', glow: 1.1, rough: 0.4 }, lamp: '#ff5aa8', second: '#25c4ff' },
    { wall: { color: '#a9c6d8', rough: 0.35 }, trim: { color: '#eef7fc', rough: 0.6 }, lamp: '#cfeeff' },
    { wall: { color: '#6f6a63', rough: 0.95 }, trim: { color: '#4a3524', rough: 0.9 }, lamp: '#ffb35a' },
    { wall: { color: '#c6ccd2', rough: 0.35, metal: 0.3 }, trim: { color: '#2d7dff', rough: 0.3, glow: 0.7 }, lamp: '#9ad0ff' },
    { wall: { color: '#6d6f55', rough: 0.95 }, trim: { color: '#4f6a32', rough: 0.95 }, lamp: '#e8ffb0' },
    { wall: { color: '#ffb7d3', rough: 0.4 }, trim: { color: '#fff4ea', rough: 0.35 }, lamp: '#fff0f6' },
    { wall: { color: '#33292a', rough: 0.95 }, trim: { color: '#ff5a1a', glow: 1.5, rough: 0.6 }, lamp: '#ff8a4a' },
    { wall: { color: '#2f6a72', rough: 0.45, metal: 0.5, wear: 0.4 }, trim: { color: '#c08a3a', rough: 0.35, metal: 0.8, wear: 0.4 }, lamp: '#8ff2ff' },
    { wall: { color: '#f3dfae', rough: 0.6 }, trim: { color: '#d63b34', rough: 0.4 }, lamp: '#fff3cf' },
  ];

  /* What lies on the window sill and hangs from the beam. o: which way is out. */
  const DECO = [
    (k, i, o, r, put) => { if (i % 3 !== 1) { put(i % 2 ? 'box' : 'crate', -0.5, 0.62, 0.75); put('box', 0.45, 0.62, 0.7, { look: i % 3 }); if (i % 2) put('box', 0.42, 0.62, 0.55, { y: 1.58 }); } },
    (k, i, o, r) => { const c = ['pink', 'blue', 'violet', 'green'][i % 4], a = light(c, 2.4); if (i % 2) k.tube(Array.from({ length: 13 }, (_, q) => [Math.sin((q / 12) * TAU) * 0.62, 2.7 + Math.cos((q / 12) * TAU) * 0.62, o * 0.72]), 0.03, { seg: 6, ...a }); else for (let q = 0; q < 3; q++) k.tube([[-0.8 + q * 0.12, 2.1 + q * 0.24, o * 0.72], [0, 2.75 + q * 0.24, o * 0.72], [0.8 - q * 0.12, 2.1 + q * 0.24, o * 0.72]], 0.028, { seg: 6, ...a }); k.box(1.9, 0.05, 0.05, { at: [0, 4.4, o * 0.72], ...light(c, 1.8) }); },
    (k, i, o, r) => { for (let q = 0; q < 9; q++) { const h = 0.25 + r() * 0.85; k.can(0.004, 0.035 + h * 0.05, h, { at: [-1.2 + q * 0.3 + r() * 0.1, TALL - 0.68 - h / 2, o * (0.18 + r() * 0.35)], seg: 6, color: '#d5f0ff', rough: 0.06, glow: 0.12 }); } k.ball([1.15, 0.2 + r() * 0.14, 0.36], { at: [(r() - 0.5) * 0.4, 1.08, o * 0.58], color: '#f4faff', rough: 0.85, seg: 12, rows: 6 }); },
    (k, i, o, r, put) => { if (i % 2) { const c = ['#8d1f24', '#2b3f78'][(i >> 1) % 2]; cloth(k, 4, 6, (u, v) => { const y = TALL - 0.75 - v * (2.5 - Math.abs(u - 0.5) * -0.9), wave = Math.sin(u * 5 + v * 4) * 0.05; return [(u - 0.5) * 1.15, y, o * (0.2 + wave)]; }, { color: c }); k.tube([[-0.66, TALL - 0.72, o * 0.2], [0.66, TALL - 0.72, o * 0.2]], 0.03, { seg: 6, color: '#c39a45', metal: 0.9, rough: 0.3 }); } else for (const x of [-0.4, 0, 0.4]) { const h = 0.16 + r() * 0.2; k.can(0.045, 0.045, h, { at: [x, 1.12 + h / 2, o * 0.5], seg: 8, color: '#efe6cf', rough: 0.6 }); k.ball([0.022, 0.05, 0.022], { at: [x, 1.17 + h, o * 0.5], color: '#ffb040', glow: 3, seg: 6, rows: 5 }); } },
    (k, i, o) => { k.box(2.2, 0.5, 0.06, { at: [0, 1.38, o * 0.86], bevel: 0.02, color: '#1a2430', rough: 0.2, metal: 0.4 }); for (let q = 0; q < 7; q++) k.box(0.2, 0.05 + ((q * 5 + i * 3) % 6) * 0.05, 0.02, { at: [-0.84 + q * 0.28, 1.24 + ((q * 5 + i * 3) % 6) * 0.025, o * 0.82], bevel: 0.004, ...light(q % 3 ? '#4ac8ff' : '#5affa8', 1.7) }); k.box(2.3, 0.05, 0.05, { at: [0, TALL - 0.78, o * 0.2], ...light('#4aa8ff', 1.7) }); },
    (k, i, o, r, put) => { for (let q = 0; q < 4; q++) { const x = -1.1 + q * 0.7 + r() * 0.3, h = 0.8 + r() * 1.9; k.tube([[x, TALL - 0.6, o * 0.3], [x + 0.06, TALL - 0.6 - h * 0.5, o * 0.26], [x - 0.05, TALL - 0.6 - h, o * 0.3]], 0.016, { seg: 5, color: '#4c6b2a', rough: 0.9 }); for (let u = 0.15; u < 1; u += 0.17) k.ball([0.1, 0.02, 0.055], { at: [x + (r() - 0.5) * 0.12, TALL - 0.6 - h * u, o * 0.28], rot: [r(), r() * 6, 0.5], color: ['#4f7a2c', '#6b9a3a', '#3a5f24'][q % 3], rough: 0.8, seg: 6, rows: 4 }); } if (i % 2) put('pot', 0, 0.55, 0.85, { look: i % 3 }); },
    (k, i, o, r, put) => { for (let q = 0; q < 6; q++) k.ball([0.27, 0.2 + r() * 0.34, 0.2], { at: [-1.15 + q * 0.46, TALL - 0.72, o * 0.24], color: '#fffaf2', rough: 0.25, seg: 10, rows: 7 }); put(['gumdrop', 'jelly', 'gumdrop'][i % 3], i % 2 ? 0.4 : -0.4, 0.6, 0.45, { look: i % 3 }); },
    (k, i, o, r) => { for (let q = 0; q < 4; q++) k.ball([0.26 + r() * 0.2, 0.16 + r() * 0.2, 0.26], { at: [-1.0 + q * 0.62, 1.15, o * (0.5 + r() * 0.2)], rot: [r(), r(), r()], flat: true, color: '#241c1c', rough: 0.95, seg: 7, rows: 5 }); let x = (r() - 0.5) * 1.2; const line = []; for (let y = 0; y < 6; y++) { line.push([x, 1.0 - y * 0.19, o * 0.055]); x += (r() - 0.5) * 0.4; } k.tube(line, 0.022, { seg: 5, color: '#ff6a1a', glow: 2.6 }); },
    (k, i, o, r, put) => { k.tube(Array.from({ length: 21 }, (_, q) => [Math.sin((q / 20) * TAU) * 1.12, 3.05 + Math.cos((q / 20) * TAU) * 1.5, o * 0.86]), 0.09, { seg: 7, color: '#c08a3a', rough: 0.35, metal: 0.8, wear: 0.4 }); for (let q = 0; q < 8; q++) { const a = (q / 8) * TAU; k.ball(0.045, { at: [Math.sin(a) * 1.12, 3.05 + Math.cos(a) * 1.5, o * 0.76], color: '#e8c070', metal: 0.8, rough: 0.3, seg: 6, rows: 4 }); } if (i % 2) put('clam', 0, 0.6, 0.45); },
    (k, i, o, r, put) => { for (let q = 0; q < 3; q++) { const s = 0.42, x = -0.7 + q * 0.62 + r() * 0.1; k.box(s, s, s, { at: [x, 1.12 + s / 2, o * 0.55], rot: [0, r() - 0.5, 0], bevel: 0.05, color: ['#d63b34', '#2f7fd6', '#f2b92c', '#3fa65a'][(i + q) % 4], rough: 0.4 }); if (q === 1) k.ball(0.2, { at: [x + 0.1, 1.12 + s + 0.2, o * 0.55], color: ['#f2b92c', '#d63b34', '#3fa65a'][i % 3], rough: 0.3, seg: 12, rows: 8 }); } if (i % 2) k.tube(Array.from({ length: 9 }, (_, q) => [-1.3 + q * 0.325, TALL - 0.75 - Math.sin((q / 8) * Math.PI) * 0.45, o * 0.2]), 0.02, { seg: 5, color: '#f7f0e0' }); },
  ];

  /* Walls, windows and beams of one kind of floor. */
  const shell = (n) => shape('room' + n, (k) => {
    const Z = ROOMS[n], r = CS.random(50 + n), dark = { ...Z.wall, dim: 0.62 };
    sides(W.half, 2.75, [], (place, a, b, side, open, i) => {
      const mid = (a + b) / 2, o = OUT[side], lift = side === 0 && Math.abs(mid) < 2.7;
      k.place({ at: place(mid, 0, 0), rot: turned(side) }, () => {
        /* Around the lift the wall goes all the way up. */
        if (lift) { k.box(0.87, TALL, 0.3, { at: [Math.sign(mid) * 0.94, TALL / 2, o * 0.18], bevel: 0.03, ...Z.wall }); k.box(1.9, TALL - 3.3, 0.3, { at: [-Math.sign(mid) * 0.43, 3.3 + (TALL - 3.3) / 2, o * 0.18], bevel: 0.02, ...Z.wall }); k.box(2.75, 0.7, 0.5, { at: [0, TALL - 0.35, o * 0.3], bevel: 0.05, ...dark }); return; }
        k.box(2.75, 1.05, 0.34, { at: [0, 0.525, o * 0.22], bevel: 0.03, ...Z.wall }); k.box(2.76, 0.08, 1.0, { at: [0, 1.08, o * 0.52], bevel: 0.02, ...Z.trim });
        k.box(2.76, 0.15, 0.06, { at: [0, 0.075, o * 0.05], bevel: 0.012, ...dark }); k.box(2.1, 0.46, 0.03, { at: [0, 0.56, o * 0.05], bevel: 0.012, ...Z.wall, dim: 0.86 });
        for (const y of [1.14, 3.1, TALL - 0.72]) k.box(2.75, 0.07, 0.08, { at: [0, y, o * 0.98], bevel: 0.012, ...dark }); k.box(0.06, TALL - 1.8, 0.07, { at: [0, (TALL + 0.4) / 2, o * 0.98], bevel: 0.012, ...dark });
        k.box(2.75, 0.7, 0.5, { at: [0, TALL - 0.35, o * 0.3], bevel: 0.05, ...dark }); k.box(2.3, 0.05, 0.03, { at: [0, TALL - 0.5, o * 0.04], bevel: 0.01, ...light(i % 2 && Z.second ? Z.second : Z.lamp, 1.5) });
        DECO[n](k, i + side * 2, o, r, (kind, x, z, size, more = {}) => CS.addProp(k, { kind, x, z: o * z, y: 1.12, rot: o < 0 ? 0 : Math.PI, size, ...more }));
      });
      k.place({ at: place(a, 0, 0), rot: turned(side) }, () => { if (side === 0 && Math.abs(a) < 0.1) return; k.box(0.44, TALL, 0.62, { at: [0, TALL / 2, o * 0.34], bevel: 0.05, ...Z.wall, dim: 0.9 }); for (const y of [0.2, TALL - 0.9]) k.box(0.52, 0.16, 0.7, { at: [0, y, o * 0.34], bevel: 0.03, ...Z.trim }); });
    });
    /* Beams under a glass roof, with long lamps. */
    for (const z of [-7.4, -3.7, 0, 3.7, 7.4]) { k.box(22.4, 0.32, 0.2, { at: [0, TALL - 0.06, z], bevel: 0.03, ...dark }); k.box(22.4, 0.07, 0.34, { at: [0, TALL - 0.24, z], bevel: 0.015, ...dark }); }
    for (const x of [-7.4, 0, 7.4]) k.box(0.2, 0.26, 22.4, { at: [x, TALL + 0.02, 0], bevel: 0.03, ...dark });
    for (const x of [-4.6, 4.6]) for (const z of [-5.5, 0, 5.5]) { for (const s of [1, -1]) k.can(0.008, 0.008, 0.55, { at: [x, TALL - 0.42, z + s * 1.1], seg: 4, ...DARK }); k.box(0.2, 0.09, 2.7, { at: [x, TALL - 0.72, z], bevel: 0.02, ...DARK }); k.box(0.13, 0.03, 2.6, { at: [x, TALL - 0.775, z], bevel: 0.008, ...light(Z.second && z ? Z.second : Z.lamp, 2.4) }); }
  });

  Object.assign(MAKE, {
    /* A cage of steel and glass. The room side is +z. */
    towerlift(k) {
      const body = { color: '#59646b', rough: 0.35, metal: 0.75, wear: 0.3 };
      k.box(3.7, 0.05, 2.9, { at: [0, 0.012, 0], bevel: 0.01, color: '#3a3f42', rough: 0.55, metal: 0.6, wear: 0.5 }); k.box(3.4, 0.03, 0.12, { at: [0, 0.03, 1.36], bevel: 0.008, color: '#d9a321', rough: 0.5 });
      for (const s of [1, -1]) {
        k.box(0.16, 3.1, 2.9, { at: [s * 1.8, 1.55, 0], bevel: 0.03, ...body }); for (const y of [0.62, 1.62, 2.55]) k.box(0.03, 0.72, 2.3, { at: [s * 1.71, y, 0], bevel: 0.012, ...body, dim: 1.18 });
        k.box(0.05, 0.06, 2.4, { at: [s * 1.66, 1.12, 0], bevel: 0.02, ...STEEL }); k.box(0.02, 2.9, 0.05, { at: [s * 1.7, 1.55, -1.3], bevel: 0.006, ...light('#bfe6ff', 1.6) });
        k.box(0.24, 3.3, 0.22, { at: [s * 1.82, 1.65, 1.42], bevel: 0.04, ...STEEL }); k.box(0.05, 2.7, 0.02, { at: [s * 1.82, 1.6, 1.54], bevel: 0.006, ...light('#ffd36b', 1.5) });
      }
      k.box(3.76, 0.18, 2.9, { at: [0, 3.19, 0], bevel: 0.03, ...body }); for (const x of [-0.8, 0.8]) k.box(0.9, 0.03, 1.8, { at: [x, 3.09, -0.1], bevel: 0.01, ...light('#fff2d8', 1.6) });
      k.box(3.9, 0.62, 0.26, { at: [0, 3.55, 1.42], bevel: 0.05, ...DARK }); k.box(3.4, 0.4, 0.1, { at: [0, 2.88, 1.33], bevel: 0.02, ...DARK });
      /* Buttons. */
      k.box(0.03, 0.6, 0.26, { at: [1.68, 1.35, 1.0], bevel: 0.01, ...STEEL }); for (let i = 0; i < 6; i++) k.can(0.028, 0.028, 0.02, { at: [1.655, 1.15 + (i >> 1) * 0.16, 0.94 + (i % 2) * 0.12], rot: [0, 0, Math.PI / 2], seg: 10, ...light(i === 3 ? '#ffb02a' : '#e8f4ff', i === 3 ? 2.2 : 0.7) });
      /* The back is open to the shaft, with a rail. */
      for (const y of [0.5, 1.05]) k.tube([[-1.7, y, -1.36], [1.7, y, -1.36]], 0.03, { seg: 7, ...STEEL }); for (const x of [-1.68, 0, 1.68]) k.box(0.08, 3.1, 0.08, { at: [x, 1.55, -1.38], bevel: 0.015, ...body });
    },
    towerdoor() {},
    /* Four crates close together, and one more on top. */
    stack(k, o, r) {
      const wood = [['#8a6138', '#5f4326'], ['#6d7a82', '#3f4a50'], ['#7a6a52', '#4a3d2c']][(o.look || 0) % 3];
      const crate = (x, y, z, s, turn) => k.place({ at: [x, y, z], rot: [0, turn, 0] }, () => {
        k.box(s - 0.05, s - 0.04, s - 0.05, { at: [0, s / 2, 0], bevel: 0.012, color: wood[0], rough: 0.95, dim: 0.8 + r() * 0.3 });
        for (const a of [1, -1]) for (const b of [1, -1]) k.box(0.09, s, 0.09, { at: [a * (s / 2 - 0.045), s / 2, b * (s / 2 - 0.045)], bevel: 0.012, color: wood[1], rough: 0.95 });
        for (const a of [1, -1]) for (const y1 of [0.05, s - 0.05]) { k.box(s, 0.1, 0.05, { at: [0, y1, a * (s / 2 - 0.02)], bevel: 0.01, color: wood[1], rough: 0.95 }); k.box(0.05, 0.1, s, { at: [a * (s / 2 - 0.02), y1, 0], bevel: 0.01, color: wood[1], rough: 0.95 }); }
        for (const a of [1, -1]) { k.box(s * 1.2, 0.08, 0.03, { at: [0, s / 2, a * (s / 2 - 0.012)], rot: [0, 0, 0.78], bevel: 0.008, color: wood[1], rough: 0.95 }); k.box(0.03, 0.08, s * 1.2, { at: [a * (s / 2 - 0.012), s / 2, 0], rot: [0.78, 0, 0], bevel: 0.008, color: wood[1], rough: 0.95 }); }
      });
      for (const x of [1, -1]) for (const z of [1, -1]) crate(x * 0.52, 0, z * 0.52, 1.03, 0);
      crate(-0.5, 1.04, 0.5, 1.0, 0.03);
    },
  });
  /* One of the two doors: from its outer edge at x = 0 to the middle. It folds up. */
  const leaf = () => shape('leaf', (k) => { for (let i = 0; i < 6; i++) { const x = 0.143 + i * 0.2867; k.box(0.29, 2.98, 0.05, { at: [x, 1.51, i % 2 ? 0.022 : -0.022], bevel: 0.012, color: '#aab4ba', rough: 0.3, metal: 0.8, wear: 0.25, dim: i % 2 ? 0.86 : 1 }); } k.box(0.05, 2.98, 0.1, { at: [1.7, 1.51, 0], bevel: 0.015, ...DARK }); for (const y of [0.35, 1.5, 2.65]) k.box(1.7, 0.09, 0.012, { at: [0.86, y, 0.055], bevel: 0.003, color: '#d9a321', rough: 0.5 }); });

  /* ================= what it is painted with ================= */

  const speck = (g, S, r, n, colors, lo, hi, a = 0.25) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + r() * 0.6); g.fillStyle = colors[Math.floor(r() * colors.length)]; g.beginPath(); g.ellipse(r() * S, r() * S, lo + r() * (hi - lo), (lo + r() * (hi - lo)) * 0.7, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const tiles = (g, S, n, fn, joint, wide = 1.5) => { const w = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = fn(i, j); g.fillRect(i * w, j * w, w + 1, w + 1); } if (!joint) return; g.strokeStyle = joint; g.lineWidth = wide; g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(i * w, 0); g.lineTo(i * w, S); g.moveTo(0, i * w); g.lineTo(S, i * w); } g.stroke(); };
  const cracks = (g, S, r, n, color, wide, glow = 0) => { g.save(); g.strokeStyle = color; g.lineCap = 'round'; if (glow) { g.shadowColor = color; g.shadowBlur = glow; } for (let i = 0; i < n; i++) { let x = r() * S, y = r() * S, a = r() * 7; g.lineWidth = wide * (0.4 + r()); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 9; q++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * S * 0.022; y += Math.sin(a) * S * 0.022; g.lineTo(x, y); } g.stroke(); } g.restore(); };
  const tone = (hex, k) => { const c = new T.Color(hex).multiplyScalar(k); return '#' + c.getHexString(); };
  const FLOORS = [
    (g, S, r) => { tiles(g, S, 8, () => tone('#83857f', 0.72 + r() * 0.16), '#55564f', S / 340); speck(g, S, r, 260, ['#5a5b56', '#9a9c95', '#3d3a34'], 2, S / 60, 0.2); cracks(g, S, r, 14, '#46463f', S / 700); g.strokeStyle = '#c99a24'; g.lineWidth = S / 110; g.setLineDash([S / 40, S / 90]); g.strokeRect(S * 0.05, S * 0.05, S * 0.9, S * 0.9); g.setLineDash([]); },
    (g, S, r) => { g.fillStyle = '#12111c'; g.fillRect(0, 0, S, S); tiles(g, S, 11, (i, j) => tone('#1c1a2c', 0.75 + ((i * 7 + j * 3) % 5) * 0.09), null); g.save(); g.shadowBlur = S / 60; for (const [c, off] of [['#ff2f8e', 0], ['#25c4ff', 0.5]]) { g.strokeStyle = g.shadowColor = c; g.lineWidth = S / 420; g.beginPath(); for (let i = 0; i < 11; i += 2) { const q = ((i + off * 2) / 11) * S; g.moveTo(q, 0); g.lineTo(q, S); g.moveTo(0, q); g.lineTo(S, q); } g.stroke(); } g.restore(); },
    (g, S, r) => { const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.7); q.addColorStop(0, '#bfe0ee'); q.addColorStop(1, '#8fbcd4'); g.fillStyle = q; g.fillRect(0, 0, S, S); speck(g, S, r, 90, ['#e8f8ff', '#a4d0e4', '#7fb2cc'], S / 50, S / 11, 0.35); cracks(g, S, r, 34, '#f4fcff', S / 420); speck(g, S, r, 70, ['#ffffff'], S / 60, S / 18, 0.5); },
    (g, S, r) => { g.fillStyle = '#37332e'; g.fillRect(0, 0, S, S); const n = 11, h = S / n; for (let j = 0; j < n; j++) { let x = -r() * h; while (x < S) { const w = h * (0.8 + r() * 0.9); g.fillStyle = tone('#7d766b', 0.62 + r() * 0.3); g.beginPath(); g.roundRect(x + 2, j * h + 2, w - 4, h - 4, h * 0.12); g.fill(); x += w; } } speck(g, S, r, 160, ['#4e5a34', '#2e2a25', '#968d7e'], 2, S / 44, 0.2); g.fillStyle = 'rgba(140,28,34,.82)'; g.fillRect(S * 0.44, S * 0.13, S * 0.12, S * 0.84); g.strokeStyle = '#c39a45'; g.lineWidth = S / 200; g.strokeRect(S * 0.448, S * 0.138, S * 0.104, S * 0.824); },
    (g, S, r) => { tiles(g, S, 8, (i, j) => tone('#9aa4ae', 0.68 + ((i * 5 + j * 3) % 4) * 0.07), '#4c5660', S / 260); g.strokeStyle = '#2d7dff'; g.lineWidth = S / 150; g.beginPath(); g.arc(S / 2, S * 0.56, S * 0.24, 0, 7); g.stroke(); g.lineWidth = S / 420; g.beginPath(); g.arc(S / 2, S * 0.56, S * 0.258, 0, 7); g.stroke(); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { g.fillStyle = '#5b6670'; g.beginPath(); g.arc((i / 8) * S, (j / 8) * S, S / 170, 0, 7); g.fill(); } },
    (g, S, r) => { g.fillStyle = '#5a4a30'; g.fillRect(0, 0, S, S); speck(g, S, r, 500, ['#6d5a38', '#46391f', '#7c6a42'], S / 120, S / 26, 0.4); speck(g, S, r, 420, ['#4f6f2c', '#648a38', '#38561f'], S / 90, S / 20, 0.45); for (let i = 0; i < 26; i++) { g.fillStyle = tone('#8a866f', 0.6 + r() * 0.35); g.beginPath(); g.ellipse(r() * S, r() * S, S * (0.018 + r() * 0.03), S * (0.014 + r() * 0.02), r() * 3, 0, 7); g.fill(); } },
    (g, S, r) => { tiles(g, S, 11, (i, j) => ((i + j) % 2 ? '#ffb3d1' : '#fff1f6'), null); for (let i = 0; i < 420; i++) { g.fillStyle = ['#ff5a8a', '#5ac8ff', '#ffd23a', '#7adf6a', '#b06aff'][i % 5]; g.save(); g.translate(r() * S, r() * S); g.rotate(r() * 6); g.fillRect(-S / 160, -S / 640, S / 80, S / 320); g.restore(); } },
    (g, S, r) => { g.fillStyle = '#2a2120'; g.fillRect(0, 0, S, S); speck(g, S, r, 420, ['#1c1514', '#3a2e2b', '#4a3a34'], S / 100, S / 22, 0.45); cracks(g, S, r, 30, '#ff5a12', S / 260, S / 50); cracks(g, S, r, 18, '#ffc04a', S / 600, S / 90); },
    (g, S, r) => { tiles(g, S, 8, () => tone('#3f7c80', 0.62 + r() * 0.16), '#1f4a50', S / 220); speck(g, S, r, 240, ['#2a5a5e', '#5a9a98', '#8a6a3a'], 3, S / 40, 0.25); speck(g, S, r, 40, ['#8fd0d0'], S / 40, S / 16, 0.16); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { g.fillStyle = '#b98a44'; g.beginPath(); g.arc((i / 8) * S, (j / 8) * S, S / 190, 0, 7); g.fill(); } },
    (g, S, r) => { const c = ['#e8574e', '#4a9be0', '#f5c645', '#5dbb74']; tiles(g, S, 11, (i, j) => c[(i + j * 3) % 4], '#ffffff', S / 300); speck(g, S, r, 120, ['#ffffff', '#000000'], 2, S / 90, 0.07); },
  ];
  const painted = {};
  /* The floor of floor n: its zone, soft shade under what stands there, and the number in front of the lift. */
  function floorOf(floor, furniture, S) {
    const zone = W.zoneOf(floor) % 10, key = zone + '/' + S, base = painted[key] || (painted[key] = (() => { const c = document.createElement('canvas'); c.width = c.height = S; FLOORS[zone](c.getContext('2d'), S, CS.random(70 + zone)); return c; })());
    return CS.drawTexture(S, S, (g) => {
      const at = (v) => ((v + W.half) / (W.half * 2)) * S, u = S / (W.half * 2);
      g.drawImage(base, 0, 0);
      for (const p of furniture) for (const s of CS.makeSolids([p])) { if (s.y0 > 0.4) continue; const q = (s.round || Math.max(s.hw, s.hd)) + 0.75, d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(0.55, 'rgba(0,0,0,.42)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(at(s.x), at(s.z)); if (!s.round) g.rotate(-Math.atan2(s.s, s.c)); g.scale((s.round ? q : s.hw + 0.65) * u, (s.round ? q : s.hd + 0.65) * u); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); }
      const edge = g.createLinearGradient(0, 0, 0, S), e2 = g.createLinearGradient(0, 0, S, 0); for (const q of [edge, e2]) { q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(0.05, 'rgba(0,0,0,0)'); q.addColorStop(0.95, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }
      /* You read it when you step out. */
      g.save(); g.translate(at(0), at(-5.4)); g.rotate(Math.PI); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${u * 2.5}px Archivo, Arial, sans-serif`; g.globalAlpha = 0.85; g.lineWidth = u * 0.24; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(floor, 0, 0); g.fillStyle = W.isBoss(floor) ? '#ff4a2a' : '#ffd36b'; g.fillText(floor, 0, 0); g.restore();
    });
  }

  /* ================= light ================= */

  const day = { lie: 0.5, drift: 0.4, fill: 1.25, env: 0.45, wet: 0, torch: 0, rain: 0, motes: 0.35, lamp: 0.7, thick: 0.0045, low: 0.0012 };
  const AIR = CS.moods({
    day: { ...day, fog: C(0.62, 0.7, 0.78), glow: C(1.05, 0.95, 0.78), sky: C(0.16, 0.36, 0.7), sunAt: [0.55, 0.52, 0.5], sun: C(1, 0.94, 0.82), power: 3.1, top: C(0.66, 0.72, 0.8), under: C(0.42, 0.4, 0.36) },
    dusk: { ...day, fog: C(0.4, 0.22, 0.18), glow: C(1.1, 0.5, 0.22), sky: C(0.12, 0.1, 0.28), sunAt: [0.7, 0.3, 0.45], sun: C(1, 0.6, 0.32), power: 3.0, top: C(0.5, 0.42, 0.52), under: C(0.36, 0.24, 0.18), lamp: 1 },
    storm: { ...day, fog: C(0.03, 0.04, 0.08), glow: C(0.1, 0.13, 0.26), sky: C(0.006, 0.01, 0.03), sunAt: [0.5, 0.6, 0.5], sun: C(0.55, 0.68, 1), power: 1.1, top: C(0.24, 0.26, 0.42), under: C(0.16, 0.13, 0.14), fill: 1.1, env: 0.25, torch: 0.3, lamp: 1, moon: 1 },
  });
  Object.assign(AIR, {
    z0: AIR.day,
    z1: { ...AIR.storm, fog: C(0.1, 0.04, 0.16), glow: C(0.4, 0.1, 0.42), sky: C(0.02, 0.01, 0.06), top: C(0.42, 0.3, 0.6), under: C(0.4, 0.14, 0.3), power: 1.0, fill: 1.2 },
    z2: { ...AIR.day, fog: C(0.66, 0.8, 0.92), glow: C(0.95, 1, 1.05), sky: C(0.24, 0.5, 0.82), sun: C(0.92, 0.97, 1), power: 2.8, top: C(0.7, 0.8, 0.92), under: C(0.5, 0.58, 0.66) },
    z3: AIR.dusk,
    z4: { ...AIR.storm, fog: C(0.014, 0.02, 0.05), glow: C(0.08, 0.12, 0.26), sky: C(0.002, 0.003, 0.012), top: C(0.46, 0.52, 0.66), under: C(0.26, 0.3, 0.42), sun: C(1, 0.97, 0.92), power: 2.6, fill: 1.2, env: 0.35, torch: 0 },
    z5: { ...AIR.day, fog: C(0.52, 0.66, 0.4), glow: C(1, 1, 0.6), sky: C(0.2, 0.44, 0.34), sun: C(1, 0.98, 0.7), power: 3.0, top: C(0.52, 0.64, 0.44), under: C(0.34, 0.34, 0.2), motes: 1 },
    z6: { ...AIR.day, fog: C(0.98, 0.7, 0.8), glow: C(1.1, 0.86, 0.78), sky: C(0.5, 0.5, 0.92), sun: C(1, 0.92, 0.88), power: 2.6, top: C(0.86, 0.74, 0.84), under: C(0.6, 0.44, 0.5), fill: 1.15 },
    z7: { ...AIR.storm, fog: C(0.2, 0.05, 0.02), glow: C(0.7, 0.2, 0.05), sky: C(0.04, 0.012, 0.012), sun: C(1, 0.5, 0.26), power: 2.0, top: C(0.42, 0.24, 0.2), under: C(0.62, 0.22, 0.08), fill: 1.2, moon: 0, motes: 1 },
    z8: { ...AIR.day, fog: C(0.03, 0.26, 0.32), glow: C(0.16, 0.62, 0.66), sky: C(0.01, 0.14, 0.24), sun: C(0.6, 0.98, 1), power: 1.9, top: C(0.3, 0.66, 0.74), under: C(0.14, 0.3, 0.3), fill: 1.2, thick: 0.012, motes: 0.8 },
    z9: { ...AIR.day, fog: C(0.8, 0.86, 0.9), glow: C(1.1, 1, 0.8), sky: C(0.26, 0.56, 0.95), power: 3.0, top: C(0.8, 0.78, 0.74), under: C(0.56, 0.46, 0.36) },
    dark: { ...AIR.storm, fog: C(0.006, 0.008, 0.014), glow: C(0.03, 0.035, 0.06), sky: C(0.002, 0.003, 0.008), power: 0.35, top: C(0.05, 0.06, 0.1), under: C(0.03, 0.03, 0.04), fill: 0.7, env: 0.08, torch: 1, lamp: 0.06, thick: 0.02, moon: 0.6 },
  });
  CS.towerMood = (floor) => (W.twist(floor) === 'dark' ? 'dark' : 'z' + (W.zoneOf(floor) % 10));

  /* ================= far below ================= */

  function outsideTower(w, far, r) {
    w.ground.visible = false;
    /* Clouds, and other towers that stick out of them. */
    const puffs = CS.drawTexture(256, 256, (g, s) => { const q = CS.random(8); for (let i = 0; i < 90; i++) { const x = q() * s, y = q() * s, b = 14 + q() * 34; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, b); d.addColorStop(0, 'rgba(255,255,255,.34)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x + dx - b, y + dy - b, b * 2, b * 2); } } });
    puffs.wrapS = puffs.wrapT = T.RepeatWrapping; puffs.repeat.set(5, 5);
    const sea = [0, 1].map((i) => { const m = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), CS.fogged(new T.MeshBasicMaterial({ map: i ? puffs.clone() : puffs, transparent: true, opacity: i ? 0.75 : 1, depthWrite: false }))); m.position.y = -17 + i * 3; m.renderOrder = -2 + i; w.group.add(m); return m; });
    const k = new CS.Sculpt();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + r() * 0.2, d = 38 + r() * 62, x = Math.sin(a) * d, z = Math.cos(a) * d, b = 7 + r() * 8, h = 34 + r() * 34, top = -8 + r() * 20, c = ['#5b6670', '#6f6a63', '#49555f', '#7a7268'][i % 4];
      k.box(b, h, b, { at: [x, top - h / 2, z], bevel: 0.2, color: c, rough: 0.7, metal: 0.2 }); if (i % 3 === 0) k.can(0.12, 0.05, 7, { at: [x, top + 3.5, z], seg: 5, ...DARK });
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (sx * -x + sz * -z < 0) continue; for (let f = 0; f < 6; f++) for (let q = 0; q < 4; q++) if (r() < 0.62) k.block(sx ? 0.06 : b * 0.15, 0.9, sz ? 0.06 : b * 0.15, { at: [x + sx * b * 0.505 + (sz ? (q - 1.5) * b * 0.22 : 0), top - 1.6 - f * 1.9, z + sz * b * 0.505 + (sx ? (q - 1.5) * b * 0.22 : 0)], color: r() < 0.7 ? '#ffd890' : '#9ad8ff', glow: 1.1 }); }
    }
    w.city = new T.Mesh(k.geometry(), w.stuff); w.city.frustumCulled = false; w.group.add(w.city); w.sea = sea;
    /* The shaft behind the lift. */
    const wall = CS.drawTexture(128, 256, (g, x, y) => { g.fillStyle = '#20252a'; g.fillRect(0, 0, x, y); g.fillStyle = '#2f363c'; g.fillRect(0, 0, 10, y); g.fillRect(x - 10, 0, 10, y); g.fillRect(0, 20, x, 14); g.fillRect(0, 148, x, 10); g.fillStyle = '#ffd36b'; g.fillRect(x / 2 - 16, 80, 32, 7); g.fillStyle = '#14181b'; for (let i = 0; i < 6; i++) g.fillRect(16 + i * 17, 40, 8, 26); });
    wall.wrapT = T.RepeatWrapping; wall.repeat.set(1, 1);
    w.shaft = new T.Mesh(new T.PlaneGeometry(3.7, 3.4), CS.fogged(new T.MeshBasicMaterial({ map: wall }))); w.shaft.position.set(0, 1.7, -10.99); w.group.add(w.shaft);
  }

  CS.looks.tower = {
    moods: AIR, bump: 0.5, soil: [0.4, 0.39, 0.37], steps: ['step1', 'step2'], grass: 0, falls: ['motes'], bare: () => true, mist: 0, level: () => 0, land: () => 0,
    edge: () => {}, outside: outsideTower, ground: () => '{ diffuseColor.rgb *= 0.2; }',
    bulbs: () => [[-4.6, -2.6], [4.6, 2.6], [0, 6.4]].map(([x, z]) => ({ at: [x, TALL - 1.1, z], color: '#ffe9c0', power: 26, far: 15 })),
  };

  /* ================= on stage ================= */

  /* A little screen with the number of the floor. */
  function screen(w, h) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * h) / w);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), CS.fogged(new T.MeshBasicMaterial({ map: tex })));
    m.say = (text, color) => { if (m.said === text + color) return; m.said = text + color; const g = c.getContext('2d'); g.fillStyle = '#0a0d10'; g.fillRect(0, 0, 256, c.height); g.fillStyle = color; g.font = `800 ${c.height * 0.74}px Archivo, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, c.height * 0.54); tex.needsUpdate = true; };
    return m;
  }

  Object.assign(CS.View.prototype, {
    stage_tower(q, s, dt, fresh) {
      const { world, fx, t, game } = this, { cage } = W, z = cage.z + 1.45, riding = q.stage === 'ride' || q.stage === 'shut';
      if (fresh) {
        s.leaves = [1, -1].map((side) => { const m = this.prop(leaf(), -side * 1.72, 0, z); if (side < 0) m.scale.x = -1; return m; });
        s.walls = null; s.high = q.floor; s.screens = [screen(1.5, 0.42), screen(0.9, 0.3)];
        s.screens[0].position.set(0, 3.55, z + 0.115); s.screens[1].position.set(0, 2.88, z - 0.18); s.screens[1].rotation.y = Math.PI;
        const S = world.level === 'low' ? 512 : 1024;
        s.size = S; s.ground = new T.Mesh(new T.PlaneGeometry(W.half * 2, W.half * 2).rotateX(-Math.PI / 2), CS.fogged(new T.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 })));
        s.ground.receiveShadow = true; s.ground.position.y = 0.002;
        for (const m of [...s.screens, s.ground]) { world.group.add(m); s.all.push(m); }
        s.chairs = []; s.off = () => { if (s.ground.material.map) s.ground.material.map.dispose(); s.ground.geometry.dispose(); s.ground.material.dispose(); };
      }
      if (s.floor !== q.floor) this.anotherFloor(q, s);
      /* The barrels stand where the rules say. */
      q.own.filter((b) => b.blast).forEach((b, i) => { const m = world.barrels.get(b.prop), tub = q.tubs ? q.tubs[i] : b; if (m) m.position.set(tub.x, tub.y0 < 0 ? -9 : 0, tub.z); });
      if (!game.reel) world.setMood(CS.towerMood(q.floor), fresh);

      for (const m of s.leaves) m.scale.x = Math.sign(m.scale.x) * (1 - 0.9 * q.gap);
      const up = q.stage === 'ride' && q.floor + (q.half ? 0 : 1) > 1;
      s.screens.forEach((m) => m.say(riding ? '▲ ' + (q.floor + (q.half ? 0 : 1)) : String(q.floor), W.isBoss(q.floor) && !riding ? '#ff5a3a' : '#ffd36b'));
      /* Everything outside sinks while you go up. */
      const run = q.stage === 'ride' ? Math.min(1, q.t * 1.6) * clamp(q.clock * 1.6, 0.06, 1) : 0, want = q.floor - 1 + (q.stage === 'ride' && !q.half ? Math.min(1, q.t / (W.ride * 0.5)) : 0);
      s.high = damp(s.high === undefined ? want : s.high, want, 1.6, dt);
      if (world.city) world.city.position.y = -Math.min(46, s.high * 2.1);
      if (world.shaft) world.shaft.material.map.offset.y = (world.shaft.material.map.offset.y + run * dt * 1.7) % 1;
      if (world.sea) world.sea.forEach((m, i) => { m.material.map.offset.set(t * (0.0016 + i * 0.001), t * 0.0011); m.material.color.copy(world.now.fog).multiplyScalar(1.25 + i * 0.15).lerp(world.now.glow, 0.22); });
      if (run && dt) { if (this.me) fx.shakeAt(this.me.x, this.me.z, 0.05 * run); this.sound.play('lift', { vol: 0.5, gap: 0.94, vary: 0, rate: 0.75 + run * 0.35 }); if (Math.random() < dt * 5) fx.spark(1.7 * (Math.random() < 0.5 ? -1 : 1), 2 + Math.random(), cage.z - 1.3, [0, -1, 0.4], 3, [3, 1.8, 0.7], 3); }
      s.up = up;
      /* It glows when it waits for you. */
      if (q.stage === 'lift') { fx.glow(0, 1.6, cage.z, 4.4, [1.6, 1.15, 0.45], 0.24 + 0.09 * Math.sin(t * 4)); for (let i = 0; i < 14; i++) { const u = (i / 14 + t * 0.35) % 1; fx.dot((i % 2 ? 1 : -1) * 1.35, 0.06, z + 3.6 - u * 3.4, 0.11, [2, 1.4, 0.45], 0.75 * Math.sin(u * Math.PI)); } }
    },
    /* Out with the old, in with the new. */
    anotherFloor(q, s) {
      const { world } = this, zone = W.zoneOf(q.floor) % 10;
      s.floor = q.floor;
      if (s.zone !== zone) {
        s.zone = zone;
        if (!s.walls) s.walls = this.prop(shell(zone)); else s.walls.geometry = shell(zone);
        s.walls.castShadow = false;
        const c = ROOMS[zone].lamp; if (world.bulbs) world.bulbs.forEach((b, i) => b.l.color.set(i % 2 && ROOMS[zone].second ? ROOMS[zone].second : c));
        world.soil = [[0.4, 0.39, 0.37], [0.12, 0.1, 0.18], [0.6, 0.68, 0.74], [0.36, 0.33, 0.29], [0.4, 0.43, 0.46], [0.3, 0.26, 0.16], [0.7, 0.5, 0.58], [0.2, 0.14, 0.12], [0.2, 0.36, 0.36], [0.5, 0.46, 0.4]][zone];
        world.steps = zone === 2 ? ['snow1', 'snow2'] : zone === 5 ? ['sand1', 'sand2'] : ['step1', 'step2'];
      }
      const k = new CS.Sculpt(); for (const p of q.furniture) CS.addProp(k, p);
      if (!s.chairs.length) { s.chairs.push(this.prop(k.geometry())); } else { const [m] = s.chairs, old = m.geometry; m.geometry = k.geometry(); old.dispose(); }
      const map = floorOf(q.floor, q.furniture, s.size), { material } = s.ground, old = material.map;
      material.map = map; material.roughness = [0.85, 0.3, 0.16, 0.9, 0.4, 0.95, 0.35, 0.9, 0.5, 0.35][zone];
      if (old) old.dispose(); else material.needsUpdate = true;
      this.fx.holes.wipe(); this.fx.splats.wipe();
      for (const d of this.dead) this.store(d.body);
      this.dead = [];
    },
    scene_doors(d) { this.sound.play('clunk', { x: 0, z: W.cage.z + 1.4, vol: 0.6, rate: d.on ? 0.8 : 1.1, far: 30 }); this.sound.play('reel', { x: 0, z: W.cage.z + 1.4, vol: 0.35, rate: 0.7, far: 30 }); },
    scene_floor() { if (this.game.quest.floor > 1) this.sound.play('ding', { vol: 0.5 }); },
  });

  /* On an earlier floor other things stood there. */
  CS.QUESTS.tower.prototype.still = function () { const { stage, floor, gap, half, furniture, t, clock, solids } = this; return { stage, floor, gap, half, furniture, t, clock, solids, tubs: this.own.filter((b) => b.blast).map(({ x, z, y0 }) => ({ x, z, y0 })) }; };
})();
