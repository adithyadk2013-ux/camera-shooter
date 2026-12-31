/* Camera Shooter - hats, and paint for blades. A hat sits on the head bone of a person, so it nods and dances along.
   Everything here is only for show: nobody is harder or easier to hit with a hat on. What they cost is in progress.js. */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2;
  const GOLD = { color: '#f2b52e', rough: 0.24, metal: 0.45, glow: 0.1 }, SILVER = { color: '#c9d0d6', rough: 0.24, metal: 0.45 }, FELT = { rough: 0.95 };
  /* A ring around the head: list of [angle, height] is not needed, a wave does it. */
  const hoop = (k, R, y, w, o, wave = 0, n = 26, deep = 1.14) => { const p = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; p.push([Math.sin(a) * R, y + Math.cos(a * 2) * wave, Math.cos(a) * R * deep]); } k.tube(p, w, { seg: 6, ...o }); };
  /* A brim: a flat ring that can bend up at the sides (side) or in front and behind (nose). */
  const brim = (k, r0, r1, y, o, { side = 0, nose = 0, thick = 0.012, seg = 30, deep = 1.14 } = {}) => {
    const p = [], t = [], at = (a, r, v, q) => [Math.sin(a) * r, y + v + q * q * (side * Math.sin(a) ** 2 + nose * Math.cos(a) ** 2), Math.cos(a) * r * deep];
    for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; for (const [q, v] of [[0, thick / 2], [0.5, thick / 2], [1, thick / 3], [1, -thick / 3], [0.5, -thick / 2], [0, -thick / 2]]) p.push(...at(a, r0 + (r1 - r0) * q, v, q)); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = ((i + 1) % seg) * 6 + j; t.push(a, a + 1, b + 1, a, b + 1, b); }
    k.raw(p, null, t, o);
  };
  /* The shell everything starts from: it hides the helmet below it. */
  const dome = (k, o, { top = 0.285, wide = 0.112, low = 0.135, seg = 22 } = {}) => { const rings = []; for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; rings.push([low + (top - low) * Math.sin(a), Math.max(0.002, wide * Math.cos(a) ** 0.72), Math.max(0.002, wide * 1.15 * Math.cos(a) ** 0.72), 0, -0.012]); } k.loft(rings, { seg, ...o }); };
  /* Small lights all over a hat. spots: [height, how far out, which way, size] */
  const lights = (k, spots, o) => { for (const { 0: y, 1: r, 2: a, 3: w, 4: x = 0, 5: z = -0.012 } of spots) k.ball([w, w, w], { at: [x + Math.sin(a) * r, y, z + Math.cos(a) * r * 1.15], seg: 6, rows: 4, ...o }); };
  const TRI = [[0, 0.034], [0.03, -0.018], [-0.03, -0.018]];

  /* make(k) sculpts it, with the middle of the head at [0, 0.12, 0]. turn: how fast a part of it spins, float: it hangs in the air. */
  CS.HATTER = { hoop, brim, dome };
  CS.HATS = {
    cap: { make(k) { dome(k, { color: '#d8342b', ...FELT }); k.slab([[-0.085, 0], [-0.08, 0.06], [-0.045, 0.1], [0, 0.112], [0.045, 0.1], [0.08, 0.06], [0.085, 0]], 0.012, { at: [0, 0.158, 0.098], rot: [Math.PI / 2 - 0.16, 0, 0], color: '#b0241d', ...FELT, bevel: 0.004 }); k.ball(0.012, { at: [0, 0.287, -0.012], color: '#f4f1e8' }); k.ball([0.036, 0.036, 0.012], { at: [0, 0.212, 0.108], rot: [-0.45, 0, 0], color: '#f4f1e8', rough: 0.7 }); } },
    party: { make(k) { k.loft([[0.21, 0.09, 0.09], [0.235, 0.086, 0.086], [0.5, 0.004, 0.004]], { seg: 24, rough: 0.5, paint: (x, y, z) => ({ color: ['#ff4fa3', '#ffd23c', '#35c4ff'][((Math.floor((Math.atan2(x, z) / TAU) * 6 + (y - 0.2) * 9) % 3) + 3) % 3] }) }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.012 + i * 0.003; k.ball(0.019, { at: [Math.sin(a) * r, 0.5 + Math.cos(i) * 0.012, Math.cos(a) * r], color: '#ffffff', seg: 7, rows: 5 }); } for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.ball(0.014, { at: [Math.sin(a) * 0.092, 0.212, Math.cos(a) * 0.092], color: '#fff2b0', seg: 7, rows: 4 }); } } },
    beanie: { make(k) { const rib = (x, y, z) => ({ dim: 0.8 + 0.2 * Math.abs(Math.sin(Math.atan2(x, z) * 16)) }); dome(k, { color: '#2f7f86', ...FELT, paint: rib }, { top: 0.315, wide: 0.114, seg: 34 }); k.loft([[0.128, 0.118, 0.136], [0.138, 0.124, 0.142], [0.18, 0.124, 0.142], [0.19, 0.116, 0.134]], { seg: 34, color: '#f0e6d2', ...FELT, paint: rib, at: [0, 0, -0.01] }); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1 - (i / 15) * 2, r = Math.sqrt(1 - y * y); k.ball(0.022, { at: [Math.sin(a) * r * 0.026, 0.335 + y * 0.026, Math.cos(a) * r * 0.026 - 0.012], color: '#f0e6d2', ...FELT, seg: 6, rows: 4 }); } } },
    cowboy: { make(k) { const leather = { color: '#8a5a2c', rough: 0.85 }; k.loft([[0.155, 0.112, 0.13], [0.22, 0.108, 0.126], [0.29, 0.094, 0.116], [0.318, 0.07, 0.1], [0.31, 0.03, 0.07]], { seg: 24, ...leather, at: [0, 0, -0.012] }); brim(k, 0.1, 0.225, 0.158, leather, { side: 0.09, nose: -0.012 }); k.loft([[0.165, 0.115, 0.134], [0.19, 0.113, 0.132]], { seg: 24, open: true, color: '#3a2214', rough: 0.6, at: [0, 0, -0.012] }); k.slab([[0, 0.024], [0.007, 0.008], [0.023, 0.007], [0.011, -0.004], [0.015, -0.02], [0, -0.011], [-0.015, -0.02], [-0.011, -0.004], [-0.023, 0.007], [-0.007, 0.008]], 0.01, { at: [0, 0.182, 0.123], ...GOLD, bevel: 0.002 }); } },
    chef: { make(k) { const w = { color: '#f7f5ef', rough: 0.9 }; k.loft([[0.14, 0.112, 0.13], [0.23, 0.11, 0.128]], { seg: 26, ...w, at: [0, 0, -0.01] }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.ball([0.062, 0.058, 0.062], { at: [Math.sin(a) * 0.088, 0.285, Math.cos(a) * 0.1 - 0.01], ...w, seg: 11, rows: 7 }); } k.ball([0.1, 0.066, 0.11], { at: [0, 0.32, -0.01], ...w, seg: 16, rows: 8 }); } },
    top: { make(k) { const silk = { color: '#17161c', rough: 0.35, metal: 0.1 }; k.loft([[0.16, 0.104, 0.12], [0.3, 0.1, 0.115], [0.42, 0.112, 0.128], [0.428, 0.106, 0.122]], { seg: 28, ...silk, at: [0, 0, -0.012] }); brim(k, 0.09, 0.175, 0.163, silk, { side: 0.03, nose: -0.006 }); k.loft([[0.172, 0.107, 0.123], [0.215, 0.105, 0.121]], { seg: 28, open: true, color: '#b31c2e', rough: 0.4, at: [0, 0, -0.012] }); } },
    ears: { make(k) { k.tube([[-0.112, 0.12, -0.01], [-0.108, 0.2, -0.01], [-0.07, 0.262, -0.01], [0, 0.284, -0.01], [0.07, 0.262, -0.01], [0.108, 0.2, -0.01], [0.112, 0.12, -0.01]], 0.011, { color: '#20202a', rough: 0.4, seg: 8 }); for (const s of [1, -1]) k.place({ at: [s * 0.068, 0.268, -0.008], rot: [0, 0, -s * 0.42] }, () => { k.slab([[-0.05, 0], [0.05, 0], [0.012, 0.115], [0, 0.122], [-0.012, 0.115]], 0.03, { color: '#20202a', ...FELT, bevel: 0.01 }); k.slab([[-0.03, 0.01], [0.03, 0.01], [0, 0.088]], 0.034, { color: '#ff9ec4', rough: 0.8, bevel: 0.004 }); }); } },
    phones: { make(k) { const dark = { color: '#1c1f26', rough: 0.4, metal: 0.3 }; k.tube([[-0.122, 0.11, 0], [-0.126, 0.2, 0], [-0.08, 0.285, 0], [0, 0.312, 0], [0.08, 0.285, 0], [0.126, 0.2, 0], [0.122, 0.11, 0]], 0.013, { ...dark, seg: 8 }); k.tube([[-0.07, 0.285, 0], [0, 0.306, 0], [0.07, 0.285, 0]], 0.02, { color: '#33d6c2', rough: 0.8, seg: 8 }); for (const s of [1, -1]) { k.can(0.052, 0.052, 0.036, { at: [s * 0.122, 0.095, 0], rot: [0, 0, Math.PI / 2], ...dark, seg: 18 }); k.can(0.036, 0.036, 0.008, { at: [s * 0.143, 0.095, 0], rot: [0, 0, Math.PI / 2], color: '#33d6c2', glow: 1.8, seg: 18 }); } k.tube([[-0.13, 0.07, 0.03], [-0.13, 0.035, 0.09], [-0.075, 0.028, 0.125]], 0.005, { ...dark, seg: 6 }); k.ball(0.013, { at: [-0.07, 0.028, 0.128], ...dark }); } },
    duck: { make(k) { const y = { color: '#ffd21f', rough: 0.3 }; k.place({ at: [0, 0.255, -0.01] }, () => { k.ball([0.085, 0.06, 0.11], { at: [0, 0.055, 0], ...y, seg: 20, rows: 12 }); k.tube([[0, 0.07, -0.08], [0, 0.1, -0.12], [0, 0.135, -0.145]], [0.04, 0.026, 0.004], { ...y, seg: 10 }); k.ball(0.057, { at: [0, 0.15, 0.052], ...y, seg: 18, rows: 11 }); for (const s of [1, -1]) { k.ball([0.018, 0.04, 0.065], { at: [s * 0.078, 0.066, -0.01], rot: [0.3, 0, 0], ...y, dim: 0.92, seg: 10, rows: 7 }); k.ball(0.0105, { at: [s * 0.03, 0.165, 0.096], color: '#14130f', rough: 0.15, seg: 8, rows: 6 }); } k.ball([0.03, 0.011, 0.034], { at: [0, 0.143, 0.112], color: '#ff7a1c', rough: 0.35, seg: 12, rows: 6 }); }); } },
    pirate: { make(k) { const d = { color: '#1d1b20', rough: 0.75 }; dome(k, d, { top: 0.3 }); for (let i = 0; i < 3; i++) k.place({ at: [0, 0.158, -0.012], rot: [0, (i / 3) * TAU + Math.PI, 0] }, () => { const edge = [[-0.2, 0.02], [0.2, 0.02], [0.13, 0.12], [0, 0.155], [-0.13, 0.12]]; k.slab(edge, 0.016, { at: [0, 0, 0.11], rot: [0.3, 0, 0], ...d, bevel: 0.006 }); k.tube([[-0.2, 0.025, 0.118], [-0.13, 0.115, 0.145], [0, 0.15, 0.156], [0.13, 0.115, 0.145], [0.2, 0.025, 0.118]], 0.008, { ...GOLD, seg: 6 }); }); k.place({ at: [0, 0.235, 0.146], rot: [0.3, 0, 0] }, () => { k.ball([0.032, 0.03, 0.01], { color: '#ece6d3', seg: 12, rows: 6 }); k.box(0.03, 0.018, 0.012, { at: [0, -0.03, 0], bevel: 0.004, color: '#ece6d3' }); for (const s of [1, -1]) { k.ball(0.0085, { at: [s * 0.012, -0.001, 0.008], color: '#111' }); k.box(0.1, 0.01, 0.007, { at: [0, -0.022, -0.004], rot: [0, 0, s * 0.45], bevel: 0.003, color: '#ece6d3' }); } }); } },
    cake: { make(k) { k.place({ at: [0, 0.25, -0.01] }, () => { k.loft([[0, 0.12, 0.12], [0.075, 0.12, 0.12]], { seg: 30, color: '#e8b27a', rough: 0.9, crisp: true }); k.loft([[0.065, 0.124, 0.124], [0.09, 0.122, 0.122], [0.098, 0.112, 0.112]], { seg: 30, color: '#ff9ac6', rough: 0.35 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.ball([0.015, 0.02 + (i % 3) * 0.01, 0.012], { at: [Math.sin(a) * 0.119, 0.06 - (i % 3) * 0.006, Math.cos(a) * 0.119], rot: [0, a, 0], color: '#ff9ac6', rough: 0.35, seg: 8, rows: 6 }); } k.loft([[0.098, 0.074, 0.074], [0.16, 0.074, 0.074]], { seg: 24, color: '#fff3e2', rough: 0.8, crisp: true }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, x = Math.sin(a) * 0.045, z = Math.cos(a) * 0.045; k.can(0.007, 0.007, 0.062, { at: [x, 0.19, z], color: ['#35c4ff', '#ffd23c', '#7be05a', '#ff5fa8', '#b06aff'][i], seg: 8 }); k.ball([0.0075, 0.014, 0.0075], { at: [x, 0.236, z], color: '#ffb030', glow: 4, seg: 7, rows: 5 }); } }); } },
    prop: { make(k) { dome(k, { rough: 0.85, paint: (x, y, z) => ({ color: ['#e23b3b', '#ffd23c', '#2f7fe0', '#45b04a'][Math.floor((Math.atan2(x, z + 0.012) / TAU + 0.5) * 8) % 4] }) }, { seg: 32 }); k.slab([[-0.08, 0], [-0.07, 0.05], [0, 0.085], [0.07, 0.05], [0.08, 0]], 0.012, { at: [0, 0.155, 0.1], rot: [Math.PI / 2 - 0.1, 0, 0], color: '#2f7fe0', bevel: 0.004 }); k.can(0.007, 0.007, 0.06, { at: [0, 0.305, -0.012], ...SILVER, seg: 8 }); }, spin(k) { for (const s of [1, -1]) k.box(0.115, 0.006, 0.034, { at: [s * 0.062, 0, 0], rot: [s * 0.35, 0, 0], color: s > 0 ? '#ffd23c' : '#e23b3b', rough: 0.4, bevel: 0.002 }); k.ball(0.014, { ...SILVER }); }, at: [0, 0.34, -0.012], turn: 14 },
    wizard: { make(k) { k.loft([[0.155, 0.11, 0.128, 0, -0.012], [0.25, 0.09, 0.103, 0, -0.014], [0.34, 0.064, 0.072, 0.004, -0.02], [0.43, 0.042, 0.046, 0.018, -0.032], [0.5, 0.024, 0.026, 0.046, -0.05], [0.545, 0.003, 0.004, 0.085, -0.066]], { seg: 26, ...FELT, color: '#3a2a8c' }); lights(k, [[0.225, 0.093, 0.5, 0.012], [0.24, 0.09, -0.6, 0.009], [0.29, 0.077, 0.1, 0.01], [0.33, 0.067, 0.95, 0.008], [0.35, 0.062, -0.4, 0.01], [0.4, 0.049, 0.4, 0.008, 0.012, -0.027], [0.26, 0.085, 1.7, 0.011], [0.32, 0.07, -1.8, 0.01], [0.23, 0.092, 3, 0.011], [0.34, 0.064, 2.6, 0.009]], { color: '#ffd84a', glow: 1.8 }); brim(k, 0.09, 0.225, 0.158, { color: '#2c1f70', ...FELT }, { side: -0.02, nose: 0.012 }); k.loft([[0.168, 0.112, 0.13], [0.195, 0.106, 0.123]], { seg: 28, open: true, ...GOLD, at: [0, 0, -0.012] }); } },
    viking: { make(k) { dome(k, { ...SILVER, color: '#8f979d', wear: 0.2 }, { top: 0.3 }); k.loft([[0.135, 0.118, 0.136], [0.165, 0.118, 0.136]], { seg: 24, open: true, ...GOLD, at: [0, 0, -0.012] }); k.tube([[0, 0.15, 0.125], [0, 0.23, 0.108], [0, 0.29, 0.06], [0, 0.307, -0.012], [0, 0.28, -0.09]], 0.012, { ...GOLD, seg: 7 }); for (const s of [1, -1]) { k.can(0.034, 0.03, 0.03, { at: [s * 0.118, 0.205, -0.012], rot: [0, 0, -s * 1.1], ...GOLD, seg: 12 }); k.tube([[s * 0.12, 0.205, -0.012], [s * 0.18, 0.225, -0.01], [s * 0.215, 0.285, 0.005], [s * 0.2, 0.365, 0.03]], [0.03, 0.028, 0.019, 0.002], { color: '#efe3c4', rough: 0.5, seg: 10, paint: (x, y) => ({ dim: y > 0.31 ? 0.55 : 1 }) }); } } },
    shark: { make(k) { const g = { color: '#5b7d95', rough: 0.45 }; k.place({ at: [0, 0.2, -0.01] }, () => { k.loft([[-0.14, 0.05, 0.03, 0, 0.02], [-0.1, 0.1, 0.085, 0, 0.02], [0, 0.13, 0.12, 0, 0.03], [0.09, 0.115, 0.12, 0, 0.022], [0.16, 0.055, 0.07, 0, 0.02], [0.19, 0.004, 0.01, 0, 0.018]], { at: [0, 0.02, 0.02], rot: [Math.PI / 2 - 0.12, 0, 0], seg: 24, rough: 0.45, paint: (x, y, z) => ({ color: z > 0.055 ? '#e9eef0' : '#5b7d95' }) }); k.slab([[-0.07, 0], [0.05, 0], [-0.05, 0.11], [-0.075, 0.115]], 0.02, { at: [0, 0.11, -0.01], rot: [0, -Math.PI / 2, 0], ...g, bevel: 0.008 }); k.slab([[0, -0.01], [0, 0.015], [-0.07, 0.1], [-0.05, 0.01], [-0.06, -0.06]], 0.018, { at: [0, 0.02, -0.12], rot: [0, -Math.PI / 2, 0], ...g, bevel: 0.006 }); for (const s of [1, -1]) { k.ball(0.014, { at: [s * 0.105, 0.045, 0.105], color: '#0e0f12', rough: 0.1, seg: 10, rows: 7 }); k.ball(0.005, { at: [s * 0.114, 0.05, 0.113], color: '#ffffff', glow: 1 }); } for (let i = -4; i <= 4; i++) k.slab(TRI.map(([x, y]) => [x * 0.55, -y * 0.75]), 0.008, { at: [i * 0.019, -0.045 + Math.abs(i) * 0.004, 0.175 - i * i * 0.0042], rot: [0, i * 0.12, 0], color: '#ffffff', rough: 0.3, bevel: 0.002 }); }); } },
    horns: { make(k) { for (const s of [1, -1]) { k.can(0.026, 0.021, 0.024, { at: [s * 0.062, 0.25, 0.03], rot: [0.2, 0, -s * 0.5], color: '#1a0d0d', rough: 0.6, seg: 12 }); k.tube([[s * 0.064, 0.252, 0.03], [s * 0.1, 0.305, 0.045], [s * 0.105, 0.36, 0.04], [s * 0.075, 0.415, 0.02]], [0.026, 0.022, 0.014, 0.001], { rough: 0.35, seg: 11, paint: (x, y) => ({ color: y > 0.33 ? '#ff5a1c' : '#a3141a', glow: y > 0.33 ? 1.1 : 0.15 }) }); } } },
    halo: { make() {}, spin(k) { const p = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; p.push([Math.sin(a) * 0.11, 0, Math.cos(a) * 0.11]); } k.tube(p, 0.0115, { seg: 9, color: '#ffe27a', glow: 2.6, rough: 0.3 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; k.ball(0.017, { at: [Math.sin(a) * 0.11, 0, Math.cos(a) * 0.11], color: '#fffbe0', glow: 3.4, seg: 9, rows: 6 }); } }, at: [0, 0.37, -0.012], turn: 0.9, float: 0.014 },
    crown: { make(k) { k.loft([[0.17, 0.112, 0.128], [0.215, 0.116, 0.132]], { seg: 30, open: true, ...GOLD, at: [0, 0, -0.012] }); k.loft([[0.17, 0.106, 0.122], [0.25, 0.1, 0.115], [0.285, 0.05, 0.06]], { seg: 24, color: '#8c1530', ...FELT, at: [0, 0, -0.012] }); hoop(k, 0.114, 0.172, 0.01, GOLD); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, tall = i % 2 ? 0.055 : 0.09; k.place({ at: [Math.sin(a) * 0.115, 0.21, Math.cos(a) * 0.131 - 0.012], rot: [0, a, 0] }, () => { k.slab([[-0.034, 0], [0.034, 0], [0.006, tall], [-0.006, tall]], 0.012, { ...GOLD, bevel: 0.003 }); k.ball(0.012, { at: [0, tall + 0.006, 0], ...(i % 2 ? GOLD : { color: '#fff6e0', rough: 0.15 }), seg: 9, rows: 6 }); k.ball([0.013, 0.013, 0.008], { at: [0, -0.012, 0.008], color: ['#ff2f4a', '#36b8ff'][(i >> 1) % 2], glow: 0.6, rough: 0.05, seg: 10, rows: 6 }); }); } } },
    ufo: { make() {}, spin(k) { k.loft([[-0.03, 0.03, 0.03], [-0.018, 0.1, 0.1], [0, 0.15, 0.15], [0.012, 0.145, 0.145], [0.032, 0.066, 0.066]], { seg: 32, ...SILVER }); k.ball([0.066, 0.058, 0.066], { at: [0, 0.034, 0], color: '#7dffb0', glow: 0.7, rough: 0.05, seg: 20, rows: 10 }); k.ball([0.026, 0.034, 0.024], { at: [0, 0.045, 0.03], color: '#1f7a45', rough: 0.4 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.ball(0.0135, { at: [Math.sin(a) * 0.124, -0.009, Math.cos(a) * 0.124], color: ['#ff3b6b', '#ffd23c', '#35c4ff'][i % 3], glow: 3, seg: 8, rows: 6 }); } k.loft([[-0.036, 0.026, 0.026], [-0.03, 0.036, 0.036]], { seg: 16, color: '#b8ffd4', glow: 3 }); }, at: [0, 0.42, -0.012], turn: 1.6, float: 0.022 },
    /* The prize for a clan battle: two branches with leaves of gold that meet in front. */
    laurel: { make(k) { for (const s of [1, -1]) { const at = (u) => { const a = Math.PI - u * 2.86; return [s * Math.sin(a) * 0.117, 0.168 + u * 0.034, Math.cos(a) * 0.133 - 0.01, a]; }; k.tube(Array.from({ length: 14 }, (_, i) => at(i / 13).slice(0, 3)), 0.006, { ...GOLD, seg: 6 }); for (let i = 0; i < 11; i++) { const [x, y, z, a] = at((i + 0.6) / 11.2), big = 0.68 + 0.3 * Math.sin((i / 10) * Math.PI); for (const up of [1, -1]) k.place({ at: [x * 1.03, y, z * 1.03], rot: [0, s * a, 0] }, () => k.place({ rot: [up * -0.25, 0, -s * (Math.PI / 2 - up * 0.72)] }, () => k.slab([[0, 0], [0.018 * big, 0.024 * big], [0.015 * big, 0.052 * big], [0, 0.078 * big], [-0.015 * big, 0.052 * big], [-0.018 * big, 0.024 * big]], 0.006, { ...GOLD, bevel: 0.003, glow: 0.16 }))); if (i % 3 === 1) k.ball(0.011, { at: [x * 1.09, y + 0.012, z * 1.09], color: '#c8372d', rough: 0.3, seg: 9, rows: 6 }); } } k.ball([0.018, 0.018, 0.011], { at: [0, 0.204, 0.128], ...GOLD, glow: 0.3, seg: 12, rows: 8 }); } },
    /* Only on some days, or for as long as a season lasts. */
    pumpkin: { make(k) { const seg = 40, R = (a) => 1 - 0.09 * Math.abs(Math.sin(a * 5)) ** 0.5, p = [], t = [], rows = 12; for (let j = 0; j <= rows; j++) { const b = -Math.PI / 2 + (j / rows) * Math.PI; for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, r = Math.cos(b) * 0.176 * R(a); p.push(Math.sin(a) * r, 0.12 + Math.sin(b) * 0.158 - Math.max(0, Math.sin(b)) ** 8 * 0.02, Math.cos(a) * r); } } for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); } k.raw(p, null, t, { color: '#f0761a', rough: 0.55 }); k.tube([[0, 0.25, 0], [0.005, 0.3, 0], [0.03, 0.335, -0.01]], [0.028, 0.02, 0.022], { color: '#4f6b2a', rough: 0.9, seg: 7 }); const lit = { color: '#ffd23c', glow: 2.4, rough: 0.5, bevel: 0.002 }; for (const s of [1, -1]) k.slab(TRI, 0.02, { at: [s * 0.058, 0.155, 0.157], rot: [-0.18, s * 0.36, 0], ...lit }); k.slab(TRI.map(([x, y]) => [x * 0.5, y * 0.6]), 0.02, { at: [0, 0.118, 0.174], ...lit }); for (let i = -3; i <= 3; i++) k.box(0.0235, i % 2 ? 0.018 : 0.03, 0.02, { at: [i * 0.023, 0.066 + i * i * 0.0035, 0.166 - i * i * 0.0034], rot: [0.2, i * 0.13, 0], ...lit }); } },
    jester: { make(k) { const C = ['#c72a6b', '#2b7fd0', '#e8b52b']; dome(k, { ...FELT, paint: (x, y, z) => ({ color: C[Math.floor((Math.atan2(x, z) / TAU + 0.5) * 3) % 3] }) }, { top: 0.29, seg: 30 }); for (let i = 0; i < 3; i++) { const a = [Math.PI, 0.95, -0.95][i], s = Math.sin(a), c = Math.cos(a), at = (r, y) => [s * r, y, c * r - 0.01]; k.tube([at(0.03, 0.25), at(0.1, 0.315), at(0.175, 0.32), at(0.225, 0.25)], [0.07, 0.056, 0.034, 0.01], { color: C[(i + 1) % 3], ...FELT, seg: 12 }); k.ball(0.021, { at: at(0.232, 0.232), ...GOLD, seg: 10, rows: 7 }); } k.loft([[0.13, 0.116, 0.134], [0.165, 0.118, 0.136]], { seg: 24, open: true, ...GOLD, at: [0, 0, -0.012] }); } },
    year: { make(k) { k.loft([[0.16, 0.104, 0.12], [0.33, 0.104, 0.12], [0.338, 0.098, 0.114]], { seg: 28, rough: 0.3, metal: 0.3, color: '#1f2a72', at: [0, 0, -0.012] }); lights(k, Array.from({ length: 26 }, (_, i) => [0.235 + ((i * 7) % 10) * 0.009, 0.1035, i * 2.4, 0.004 + (i % 3) * 0.0022]), { color: '#ffe9a0', glow: 2 }); k.loft([[0.17, 0.108, 0.124], [0.215, 0.108, 0.124]], { seg: 28, open: true, ...GOLD, at: [0, 0, -0.012] }); brim(k, 0.09, 0.17, 0.163, { ...GOLD }, { side: 0.02 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.tube([[Math.sin(a) * 0.05, 0.33, Math.cos(a) * 0.055 - 0.012], [Math.sin(a) * 0.075, 0.39, Math.cos(a) * 0.08 - 0.012], [Math.sin(a) * 0.115, 0.42 + (i % 3) * 0.02, Math.cos(a) * 0.12 - 0.012]], [0.006, 0.005, 0.002], { color: ['#ffd23c', '#ff5fa8', '#5ad8ff'][i % 3], glow: 1.4, seg: 5 }); } } },
    /* The last prize of a reward road, each in a month of its own. */
    snowman: { make(k) {
      const snow = { color: '#f3f8fb', rough: 0.95 }, coal = { color: '#17181c', rough: 0.6, seg: 8, rows: 6 };
      dome(k, snow, { top: 0.27, wide: 0.118 }); k.ball([0.118, 0.105, 0.118], { at: [0, 0.335, -0.01], ...snow, seg: 22, rows: 14 });
      for (const x of [1, -1]) k.ball(0.0145, { at: [x * 0.042, 0.362, 0.096], ...coal });
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.27; k.ball(0.0085, { at: [Math.sin(a) * 0.1, 0.296 + Math.abs(i - 2) ** 2 * 0.004, Math.cos(a) * 0.112 - 0.006], ...coal }); }
      k.tube([[0, 0.334, 0.095], [0, 0.332, 0.15], [0.004, 0.326, 0.19]], [0.0165, 0.011, 0.001], { color: '#ff7a1c', rough: 0.7, seg: 10 });
      k.loft([[0.225, 0.121, 0.13], [0.243, 0.131, 0.14], [0.262, 0.12, 0.128]], { seg: 26, color: '#d8342b', ...FELT, at: [0, 0, -0.012] }); k.slab([[-0.022, 0], [0.022, 0], [0.026, -0.085], [-0.026, -0.085]], 0.012, { at: [-0.075, 0.248, 0.108], rot: [0.05, -0.55, -0.12], color: '#d8342b', ...FELT, bevel: 0.004 });
      k.loft([[0.415, 0.068, 0.068], [0.5, 0.064, 0.064], [0.506, 0.058, 0.058]], { seg: 22, color: '#1b1a20', rough: 0.45, at: [0, 0, -0.01] }); k.can(0.108, 0.108, 0.01, { at: [0, 0.418, -0.01], color: '#1b1a20', rough: 0.45, seg: 24 }); k.loft([[0.426, 0.0695, 0.0695], [0.446, 0.0685, 0.0685]], { seg: 22, open: true, color: '#d8342b', at: [0, 0, -0.01] });
    } },
    clover: { make(k) {
      const felt = { color: '#1f8a3c', rough: 0.85 };
      k.loft([[0.155, 0.107, 0.123], [0.34, 0.096, 0.11], [0.348, 0.09, 0.104]], { seg: 28, ...felt, at: [0, 0, -0.012] }); brim(k, 0.09, 0.185, 0.16, felt, { side: 0.035 });
      k.loft([[0.168, 0.11, 0.126], [0.212, 0.1075, 0.1235]], { seg: 28, open: true, color: '#14301c', rough: 0.6, at: [0, 0, -0.012] }); for (const [w, h, o] of [[0.062, 0.052, GOLD], [0.036, 0.028, { color: '#14301c' }]]) k.box(w, h, w > 0.05 ? 0.012 : 0.015, { at: [0, 0.19, 0.115], ...o });
      k.place({ at: [-0.074, 0.262, 0.088], rot: [0, -0.7, 0.15] }, () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; for (const s of [1, -1]) k.ball([0.0155, 0.0155, 0.007], { at: [Math.sin(a + s * 0.33) * 0.031, Math.cos(a + s * 0.33) * 0.031, 0.006], color: '#7ee05a', rough: 0.5, seg: 9, rows: 6 }); } for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; k.ball([0.0105, 0.0195, 0.0065], { at: [Math.sin(a) * 0.017, Math.cos(a) * 0.017, 0.006], rot: [0, 0, -a], color: '#7ee05a', rough: 0.5, seg: 9, rows: 6 }); } k.tube([[0, 0, 0.004], [0.008, -0.03, 0.004], [0.022, -0.052, 0.002]], 0.004, { color: '#7ee05a', seg: 5 }); });
    } },
    bunny: { make(k) {
      const fur = { color: '#f6f2ee', ...FELT };
      k.tube([[-0.112, 0.12, -0.01], [-0.108, 0.2, -0.01], [-0.07, 0.262, -0.01], [0, 0.284, -0.01], [0.07, 0.262, -0.01], [0.108, 0.2, -0.01], [0.112, 0.12, -0.01]], 0.0125, { ...fur, seg: 8 });
      for (const s of [1, -1]) {
        const bend = s > 0;
        k.place({ at: [s * 0.052, 0.27, -0.008], rot: [0, 0, -s * 0.16] }, () => {
          const up = [[0, 0, 0], [0, 0.09, 0], [0, 0.19, -0.004]], tip = bend ? [[0.028, 0.255, 0.018], [0.078, 0.246, 0.044]] : [[0, 0.27, -0.01], [0, 0.325, -0.02]];
          k.tube([...up, ...tip], [0.022, 0.036, 0.038, 0.03, 0.006], { ...fur, seg: 14 }); k.tube([[0, 0.03, 0.024], [0, 0.1, 0.0295], [0, 0.18, 0.0285], ...(bend ? [[0.02, 0.232, 0.038]] : [[0, 0.25, 0.018]])], [0.006, 0.0165, 0.0165, 0.005], { color: '#ff9db8', rough: 0.9, seg: 10 });
        });
      }
      k.ball(0.022, { at: [-0.115, 0.17, 0.02], color: '#ffb4c8', rough: 0.9, seg: 9, rows: 7 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.ball([0.0155, 0.0155, 0.008], { at: [-0.12, 0.17 + Math.sin(a) * 0.026, 0.02 + Math.cos(a) * 0.026], rot: [0, Math.PI / 2, 0], color: '#fff5d8', rough: 0.9, seg: 8, rows: 6 }); }
    } },
    straw: { make(k) {
      const weave = (x, y, z) => ({ color: '#e3bd6e', dim: 0.84 + 0.16 * Math.sin(Math.atan2(x, z) * 34) * Math.sin(Math.hypot(x, z) * 260 + y * 260) });
      k.loft([[0.155, 0.112, 0.128], [0.225, 0.106, 0.122], [0.262, 0.086, 0.1], [0.275, 0.05, 0.06], [0.279, 0.004, 0.004]], { seg: 36, rough: 0.95, paint: weave, at: [0, 0, -0.012] }); brim(k, 0.1, 0.245, 0.158, { rough: 0.95, paint: weave }, { side: -0.02, nose: -0.03, seg: 44 });
      k.loft([[0.165, 0.1145, 0.1305], [0.205, 0.1105, 0.1265]], { seg: 30, open: true, color: '#ff5a5f', rough: 0.8, at: [0, 0, -0.012] });
      /* Sunglasses pushed up on the crown. */
      for (const s of [1, -1]) k.ball([0.036, 0.027, 0.012], { at: [s * 0.045, 0.232, 0.106], rot: [-0.35, s * 0.36, 0], color: '#10131a', rough: 0.08, metal: 0.3, seg: 16, rows: 8 }); k.box(0.03, 0.008, 0.008, { at: [0, 0.236, 0.116], color: '#ffd23c' }); for (const s of [1, -1]) k.tube([[s * 0.078, 0.235, 0.092], [s * 0.107, 0.215, 0.02]], 0.0045, { color: '#ffd23c', seg: 5 });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.ball([0.0175, 0.0175, 0.007], { at: [-0.092 + Math.cos(a) * 0.017, 0.187 + Math.sin(a) * 0.026, 0.083 + Math.cos(a) * 0.02], rot: [0, -0.86, 0], color: '#ffffff', rough: 0.8, seg: 8, rows: 6 }); } k.ball(0.0125, { at: [-0.099, 0.187, 0.091], color: '#ffc928', seg: 8, rows: 6 });
    } },
    astro: { make(k) {
      const shell = { color: '#eef2f4', rough: 0.3 };
      k.ball([0.178, 0.182, 0.186], { at: [0, 0.135, -0.012], ...shell, seg: 30, rows: 20 });
      k.ball([0.139, 0.112, 0.09], { at: [0, 0.14, 0.108], color: '#ffb52e', rough: 0.07, metal: 0.55, glow: 0.12, seg: 28, rows: 16 });
      const p = []; for (let i = 0; i <= 34; i++) { const a = (i / 34) * TAU; p.push([Math.sin(a) * 0.141, 0.14 + Math.cos(a) * 0.115, 0.113 - Math.abs(Math.sin(a)) ** 3 * 0.034]); } k.tube(p, 0.0115, { color: '#9aa5ad', rough: 0.35, metal: 0.4, seg: 8 });
      for (const s of [1, -1]) { k.can(0.04, 0.04, 0.034, { at: [s * 0.181, 0.13, -0.012], rot: [0, 0, Math.PI / 2], color: s > 0 ? '#e23b3b' : '#2f7fe0', rough: 0.4, seg: 18 }); k.can(0.022, 0.022, 0.042, { at: [s * 0.184, 0.13, -0.012], rot: [0, 0, Math.PI / 2], ...SILVER, seg: 14 }); }
      k.tube([[0.186, 0.15, -0.012], [0.2, 0.25, -0.02], [0.2, 0.33, -0.026]], [0.005, 0.0035, 0.003], { ...SILVER, seg: 5 }); k.ball(0.012, { at: [0.2, 0.335, -0.026], color: '#ff5a3c', glow: 2.4, seg: 9, rows: 6 });
      k.loft([[-0.045, 0.142, 0.148], [-0.022, 0.15, 0.156], [0, 0.146, 0.152]], { seg: 30, color: '#9aa5ad', rough: 0.35, metal: 0.4, at: [0, 0, -0.012] });
    } },
    spider: { make(k) {
      const fuzz = { color: '#4a2378', ...FELT }, leg = { color: '#331557', rough: 0.8 };
      k.ball([0.088, 0.07, 0.102], { at: [0, 0.325, -0.06], ...fuzz, seg: 22, rows: 14 }); k.ball([0.058, 0.05, 0.056], { at: [0, 0.315, 0.056], ...fuzz, seg: 18, rows: 11 });
      for (const [x, z] of [[0, -0.02], [0, -0.07], [0, -0.12]]) k.ball([0.026 - Math.abs(z + 0.07) * 0.18, 0.009, 0.016], { at: [x, 0.394 - (z + 0.06) ** 2 * 6, z], color: '#c8ff4a', glow: 0.55, seg: 10, rows: 6 });
      for (const [x, y, w] of [[0.022, 0.332, 0.0165], [-0.022, 0.332, 0.0165], [0.046, 0.345, 0.0085], [-0.046, 0.345, 0.0085]]) { k.ball(w, { at: [x, y, 0.1 - Math.abs(x) * 0.3], color: '#ffffff', rough: 0.15, seg: 10, rows: 8 }); k.ball(w * 0.55, { at: [x * 1.02, y - 0.001, 0.1 - Math.abs(x) * 0.3 + w * 0.62], color: '#14101c', rough: 0.1, seg: 8, rows: 6 }); }
      for (const s of [1, -1]) { k.tube([[s * 0.014, 0.29, 0.104], [s * 0.011, 0.274, 0.114]], [0.006, 0.001], { color: '#ffffff', seg: 6 }); for (let i = 0; i < 4; i++) { const z = 0.052 - i * 0.032, out = [0.115, 0.15, 0.15, 0.115][i], far = [0.098, 0.03, -0.055, -0.13][i]; k.tube([[s * 0.04, 0.315, z], [s * out * 0.82, 0.392 - Math.abs(i - 1.5) * 0.008, (z + far) / 2], [s * (out + 0.012), 0.27, far * 0.92], [s * (out - 0.008), 0.165, far]], [0.0095, 0.0085, 0.0065, 0.003], { ...leg, seg: 7 }); } }
    } },
    tree: { make(k) {
      dome(k, { color: '#1f6b34', ...FELT }, { top: 0.3, wide: 0.12 });
      const g = ['#1f6b34', '#268040', '#2f944b'], R = [[0.15, 0.172, 0.14], [0.268, 0.134, 0.12], [0.37, 0.094, 0.105]];
      R.forEach(([y, r, h], j) => k.loft([[y, r * 0.93, r * 0.93], [y + 0.012, r, r], [y + h * 0.6, r * 0.5, r * 0.5], [y + h + 0.02, j === 2 ? 0.004 : r * 0.24, j === 2 ? 0.004 : r * 0.24]], { seg: 22, rough: 0.95, at: [0, 0, -0.012], paint: (x, yy, z) => ({ color: g[j], dim: 0.78 + 0.22 * Math.abs(Math.sin(Math.atan2(x, z) * 11)) }) }));
      const ball = ['#ff3b3b', '#ffd23c', '#35a4ff', '#ff6ec7']; R.forEach(([y, r], j) => { const n = [9, 7, 5][j]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j; k.ball(0.0135, { at: [Math.sin(a) * r * 0.97, y + 0.014, Math.cos(a) * r * 0.97 - 0.012], color: ball[(i + j) % 4], glow: 0.9, rough: 0.2, seg: 9, rows: 6 }); } });
      const snow = { color: '#f4fafc', ...FELT }; k.loft([[0.14, 0.172, 0.172], [0.152, 0.179, 0.179], [0.163, 0.168, 0.168]], { seg: 26, ...snow, at: [0, 0, -0.012] });
      k.place({ at: [0, 0.518, -0.012] }, () => { const s = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 0.0165 : 0.04; s.push([Math.sin(a) * r, Math.cos(a) * r]); } k.slab(s.reverse(), 0.012, { color: '#ffd84a', glow: 1.4, bevel: 0.004 }); });
    } },
  };

  const shapes = {}, shape = (id, part) => shapes[id + part] || (shapes[id + part] = (() => { const k = new CS.Sculpt(); CS.HATS[id][part](k); return k.p.length ? k.geometry() : null; })());
  /* Put a hat on somebody, or take it off with ''. A space suit has a big helmet, and a zombie wears none. */
  CS.Body.prototype.wear = function (id = '', look = 0) {
    const jacket = look % CS.BARE, man = this.kind === 'human', want = id && (man ? jacket !== CS.TEAM.zed : this.rig === 'person') ? id : '', suit = man && CS.SUITS && CS.SUITS[jacket], big = man && jacket === 12 ? 12 : suit ? jacket : 0;
    if ((this.hat ? this.hat.id : '') === want && (!want || this.hat.big === big)) return;
    if (this.hat) { this.hat.root.parent.remove(this.hat.root); this.hat.stuff.dispose(); this.hat = null; }
    const def = CS.HATS[want.slice(2)];
    if (!def) return;
    const stuff = CS.surface({ scale: 5, bump: 0.35, rim: '#404640' }), root = new T.Group(), hat = (this.hat = { id: want, big, stuff, root, def, turning: null });
    /* It freezes, flashes and fades together with whoever wears it. */
    for (const k of ['uGone', 'uIce', 'uFlash']) stuff.userData.own[k] = this.own[k];
    for (const part of ['make', 'spin']) {
      const geo = def[part] && shape(want.slice(2), part);
      if (!geo) continue;
      const m = new T.Mesh(geo, stuff);
      m.castShadow = true;
      if (part === 'spin') { m.position.set(...def.at); hat.turning = m; m.onBeforeRender = () => { const t = performance.now() / 1000; m.rotation.y = (t * def.turn) % TAU; if (def.float) m.position.y = def.at[1] + Math.sin(t * 2.1) * def.float; }; }
      root.add(m);
    }
    if (big === 12) { root.scale.setScalar(1.3); root.position.set(0, -0.045, 0.012); }
    else if (big && suit.hat) { root.scale.setScalar(suit.hat.scale || 1); root.position.set(...suit.hat.at); }
    this.bones.head.add(root);
  };
  const away = CS.Body.prototype.dispose;
  CS.Body.prototype.dispose = function () { if (this.hat) this.hat.stuff.dispose(); away.call(this); };

  /* Pictures of hats for the shop: head and shoulders, in the jacket you wear. */
  CS.takeHats = function (renderer, hats, look = 0, W = 520, H = 230) {
    const out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.1, 30), paper = document.createElement('canvas'), g = paper.getContext('2d'), b = new CS.Body('human', (look % CS.BARE) + CS.BARE);
    const key = new T.DirectionalLight('#fff4e2', 3.2), back = new T.DirectionalLight('#cfe2ea', 1.6);
    key.position.set(-2, 3, 3); back.position.set(2.5, 2, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8), b.root);
    paper.width = W; paper.height = H;
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    CS.pose(b, { kind: 'human', look: 0, pace: 0.2, speed: 0, state: 'move', t: 0, n: 0, pitch: 0 }, 0);
    b.root.rotation.y = 0.42;
    for (const id of hats) {
      b.wear(id, look);
      b.root.updateMatrixWorld(true);
      /* As close as it goes, from the chin to the top of the hat. */
      const box = new T.Box3().setFromObject(b.hat ? b.hat.root : b.bones.head), head = b.bones.head.getWorldPosition(new T.Vector3()), top = box.max.y + 0.03, low = Math.min(head.y - 0.02, top - 0.42), mid = (top + low) / 2, far = (top - low) / 2 / Math.tan((10 * Math.PI) / 180) + 0.12;
      cam.position.set(head.x, mid + far * 0.1, head.z + far); cam.lookAt(head.x, mid, head.z);
      renderer.clear(); renderer.render(scene, cam);
      g.clearRect(0, 0, W, H); g.drawImage(renderer.domElement, 0, 0);
      out[id] = paper.toDataURL('image/png');
    }
    scene.remove(b.root); b.dispose();
    return out;
  };

  /* ================= paint for blades =================
     The same trick as the paint for guns in arsenal.js, but along the blade. shine: the colour of the streak a swing leaves. */
  const HUE = 'pow(clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0), vec3(1.4))';
  const edge = (shine, code) => ({ shine, look: `
          if (vSurf.w > 1.5) {
            vec3 at = vRest * 2.6, wn = pow(abs(vRestN), vec3(4.0)); wn /= wn.x + wn.y + wn.z;
            vec4 big = texture2D(uDetail, at.zy) * wn.x + texture2D(uDetail, at.xz + 0.3) * wn.y + texture2D(uDetail, at.xy + 0.6) * wn.z;
            vec3 coat = vec3(0.5); float lit = 0.0, y = vRest.y, z = vRest.z;
            surfRough = 0.16; surfMetal = 0.6;
            ${code}
            if (vSurf.z > 0.3) lit = max(lit, 0.25) + 1.3;
            diffuseColor.rgb = coat * mix(0.84, 1.1, dt.r) * mix(0.8, 1.12, clamp(vColor.r * 1.6, 0.0, 1.0));
            surfLight += coat * lit;
          }` });
  CS.EDGES = {
    'b-frost': edge([0.55, 0.85, 1], 'float v = abs(big.g - 0.5); coat = mix(vec3(0.9, 0.97, 1.0), mix(vec3(0.12, 0.45, 0.72), vec3(0.4, 0.72, 0.9), big.r), smoothstep(0.0, 0.1, v)); lit = 0.12 + 0.6 * (1.0 - smoothstep(0.0, 0.03, v)); surfMetal = 0.25;'),
    'b-ember': edge([1, 0.45, 0.1], 'float k = smoothstep(0.1, 0.55, y + 0.12 * sin(y * 40.0 + big.r * 8.0)); coat = mix(vec3(0.05, 0.03, 0.03), mix(vec3(0.9, 0.08, 0.01), vec3(1.0, 0.5, 0.06), k), 0.25 + 0.75 * k); lit = 0.2 + k * (0.7 + 0.25 * sin(uTime * 3.0 + y * 22.0)); surfRough = 0.4;'),
    'b-sea': edge([0.15, 0.8, 0.95], 'float w = 0.5 + 0.5 * sin(y * 46.0 + z * 90.0 + 2.0 * sin(y * 17.0 - uTime * 1.2)); coat = mix(vec3(0.005, 0.07, 0.24), vec3(0.05, 0.55, 0.62), w); lit = 0.12 + 0.22 * w;'),
    'b-candy': edge([1, 0.6, 0.75], 'float s = step(0.5, fract((y + z * 1.6 + vRest.x) * 15.0)); coat = mix(vec3(0.92, 0.9, 0.88), vec3(0.85, 0.03, 0.16), s); surfRough = 0.14; surfMetal = 0.05; lit = 0.08;'),
    'b-toxic': edge([0.5, 1, 0.1], 'float n = smoothstep(0.44, 0.54, big.g + 0.08 * sin(y * 36.0 - uTime * 1.6) + 0.05 * sin(z * 80.0 + big.r * 6.0)); coat = mix(vec3(0.02, 0.035, 0.02), vec3(0.3, 0.95, 0.03), n); lit = n * 0.75; surfRough = mix(0.5, 0.1, n); surfMetal = 0.1;'),
    'b-night': edge([0.45, 0.45, 1], 'vec3 c = fract(vRest * 62.0) - 0.5; float h = fract(sin(dot(floor(vRest * 62.0), vec3(12.9, 78.2, 37.7))) * 43758.5), star = step(0.9, h) * smoothstep(0.3, 0.05, length(c)); coat = mix(mix(vec3(0.012, 0.014, 0.08), vec3(0.16, 0.05, 0.4), smoothstep(0.3, 0.7, big.g)), vec3(1.0, 0.95, 0.85), star); lit = 0.25 + star * (2.0 + 1.6 * sin(uTime * 3.0 + h * 90.0));'),
    'b-volt': edge([0.6, 0.85, 1], 'float v = abs(z * 9.0 + 0.16 * sin(y * 70.0) + 0.12 * sin(y * 131.0 + floor(uTime * 9.0) * 1.7)), l = 1.0 - smoothstep(0.02, 0.09, v), p = 0.5 + 0.5 * sin(uTime * 7.0 + y * 12.0); coat = mix(vec3(0.03, 0.04, 0.09), vec3(0.6, 0.82, 1.0), l); lit = l * (1.1 + 1.9 * p); surfRough = 0.3;'),
    'b-rainbow': edge([1, 0.7, 1], `float h = fract(y * 1.7 - uTime * 0.18); coat = ${HUE} * 0.9 + 0.02; lit = 0.45; surfRough = 0.2; surfMetal = 0.3;`),
    'b-gold': edge([1, 0.8, 0.3], 'coat = mix(vec3(0.95, 0.55, 0.07), vec3(1.0, 0.8, 0.3), 0.5 + 0.5 * sin(y * 30.0 + z * 40.0 + big.r * 3.0)); surfRough = 0.16 + 0.12 * big.r; surfMetal = 0.6; lit = 0.14;'),
    'b-crystal': edge([0.8, 0.6, 1], 'vec3 c = floor(vRest * 38.0 + 0.7 * sin(vRest.yzx * 44.0)); float h = fract(sin(dot(c, vec3(12.9, 78.2, 37.7))) * 43758.5), k = pow(0.5 + 0.5 * sin(uTime * 1.9 + h * 60.0), 8.0); coat = mix(vec3(0.42, 0.16, 0.85), vec3(0.95, 0.8, 1.0), h); lit = 0.28 + k * 1.7; surfRough = 0.05 + 0.1 * h; surfMetal = 0.35;'),
    /* Only on some days, or for as long as a season lasts. */
    'b-dragon': edge([1, 0.3, 0.1], 'vec2 q = vec2(z * 62.0 + 0.5 * mod(floor(y * 44.0), 2.0), y * 44.0), f = fract(q) - 0.5; float r = length(vec2(f.x, f.y - 0.16)) * 1.9, e = smoothstep(0.94, 1.08, r); coat = mix(mix(vec3(0.8, 0.05, 0.02), vec3(0.1, 0.004, 0.006), smoothstep(0.25, 0.95, r)), vec3(1.0, 0.5, 0.06), e); lit = 0.1 + e * (0.7 + 0.4 * sin(uTime * 2.5 + y * 9.0)); surfRough = 0.28;'),
    'b-ghost': edge([0.6, 1, 0.9], 'float w = smoothstep(0.35, 0.65, big.g + 0.16 * sin(y * 13.0 - uTime * 1.1)); coat = mix(vec3(0.04, 0.16, 0.18), vec3(0.72, 1.0, 0.95), w); lit = 0.25 + 0.7 * w; surfRough = 0.5; surfMetal = 0.0;'),
    'b-year': edge([1, 0.85, 0.4], 'float s = step(0.955, fract(sin(dot(floor(vRest.zy * 170.0), vec2(12.9898, 78.233))) * 43758.5453)), tw = 0.5 + 0.5 * sin(uTime * 3.5 + y * 60.0), b = smoothstep(0.3, 0.36, fract(y * 3.0 + z * 2.0)); coat = mix(mix(vec3(0.95, 0.62, 0.16), vec3(0.014, 0.018, 0.07), b), vec3(1.0, 0.9, 0.6), s); lit = 0.08 + s * tw * 2.4;'),
    /* The last prize of the reward road in May. */
    'b-blossom': edge([1, 0.7, 0.85], 'vec2 q = vec2(z * 30.0 + 0.5 * mod(floor(y * 26.0), 2.0), y * 26.0), f = fract(q) - 0.5; float h = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453), a = atan(f.y, f.x) + h * 6.0, r = length(f), p = 1.0 - smoothstep(0.0, 0.05, r - (0.2 + 0.11 * cos(a * 5.0)) * step(0.25, h)), m = 1.0 - smoothstep(0.05, 0.09, r); coat = mix(mix(vec3(0.62, 0.16, 0.3), vec3(0.3, 0.05, 0.16), big.r), vec3(1.0, 0.72, 0.82), p); coat = mix(coat, vec3(1.0, 0.75, 0.2), m * p); lit = 0.1 + 0.3 * p; surfRough = 0.3; surfMetal = 0.1;'),
    /* Easter: bands, a zigzag and dots, like on an egg. */
    'b-egg': edge([1, 0.8, 0.95], 'float v = y * 13.0, n = floor(v), e = fract(v) - 0.5, k = mod(n, 4.0), u = z * 58.0 + vRest.x * 30.0, zz = abs(fract(u * 0.5) - 0.5) * 2.0 - 0.5; vec3 c0 = vec3(0.95, 0.05, 0.2), c1 = vec3(0.02, 0.28, 0.85), c2 = vec3(0.98, 0.5, 0.02), c3 = vec3(0.1, 0.55, 0.06), w = vec3(0.9, 0.86, 0.76); coat = k < 1.0 ? mix(c0, w, 1.0 - smoothstep(0.1, 0.16, abs(e - zz * 0.5))) : k < 2.0 ? mix(w, c1, 1.0 - smoothstep(0.22, 0.28, length(vec2(fract(u * 0.5) - 0.5, e * 1.2)))) : k < 3.0 ? mix(c2, w, 1.0 - smoothstep(0.08, 0.13, abs(abs(e) - 0.2))) : mix(c3, vec3(0.3, 0.07, 0.7), 1.0 - smoothstep(0.1, 0.16, abs(e + zz * 0.5))); surfRough = 0.22; surfMetal = 0.0; lit = 0.12;'),
  };
})();
