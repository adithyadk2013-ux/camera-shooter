/* Camera Shooter - the big ones of the places in lands.js: Captain Bones, Giggles the Clown, the Lava Lord,
   the Dark Knight and the Gummy King. The same bones and the same places to hit as the ones in bosses.js. */
(function () {
  const CS = window.CS, { build, core, eyes, SIDES } = CS.bigKit, TAU = Math.PI * 2;
  const GOLD = { color: '#e0ac3a', rough: 0.25, metal: 0.95, wear: 0.12 }, STEEL = { color: '#8d949c', rough: 0.34, metal: 0.85, wear: 0.25 };
  /* Cloth that hangs from a line, seen from both sides. */
  const sheet = (k, nu, nv, fn, o) => { const p = [], t = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...fn(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; t.push(a, a + 1, b + 1, a, b + 1, b); } k.raw(p, null, t, { rough: 0.9, ...o }); k.raw(p, null, t.slice().reverse(), { rough: 0.9, ...o }); };
  const ringOf = (k, n, R, y, w, o, z0 = 0, thin = 1) => { const pts = []; for (let i = 0; i <= n; i++) pts.push([Math.sin((i / n) * TAU) * R, y, z0 + Math.cos((i / n) * TAU) * R * thin]); k.tube(pts, w, { seg: 6, ...o }); };

  /* ---------- Captain Bones of the pirate ship ---------- */
  function captain() {
    const bone = { color: '#ddd3b4', rough: 0.75 }, coat = { color: '#7a1c22', rough: 0.85, paint: (x, y, z) => ({ dim: 0.78 + 0.18 * Math.sin(x * 17 + z * 9) * Math.sin(y * 13) }) }, dark = { color: '#1c1a1e', rough: 0.6 }, cuff = { color: '#2a2230', rough: 0.8 };
    const { k, part } = build({ main: coat, low: { color: '#39323a', rough: 0.95 }, foot: { ...dark, rough: 0.45 }, hands: false, thick: 0.92, seg: 16 });
    part('hips', () => {
      k.loft([[0.02, 0.36, 0.275], [0.12, 0.37, 0.28]], { seg: 18, square: 2.3, color: '#4a2c18', rough: 0.6 }); k.box(0.17, 0.14, 0.03, { at: [0, 0.07, 0.285], bevel: 0.02, ...GOLD }); k.box(0.09, 0.07, 0.04, { at: [0, 0.07, 0.288], bevel: 0.01, ...dark });
      /* The coat swings open in front. */
      sheet(k, 14, 5, (u, v) => { const a = 0.45 + u * (TAU - 0.9), R = 0.36 + v * 0.17; return [Math.sin(a) * R, 0.06 - v * 0.52, Math.cos(a) * R * 0.8 + Math.sin(u * 40) * 0.012 * v]; }, { ...coat, paint: (x, y) => ({ color: y < -0.41 ? '#c9962e' : '#7a1c22', dim: 0.9 }) });
      /* A sword that never leaves his side. */
      k.place({ at: [0.4, -0.05, 0.02], rot: [0.5, 0, 0.12] }, () => { k.box(0.035, 0.7, 0.05, { at: [0, -0.3, 0], bevel: 0.012, ...dark }); k.box(0.05, 0.03, 0.18, { at: [0, 0.07, 0], bevel: 0.01, ...GOLD }); k.can(0.02, 0.02, 0.14, { at: [0, 0.15, 0], seg: 7, ...cuff }); });
    });
    part('spine', () => {
      /* Ribs, and something green where the heart was. */
      k.box(0.46, 0.5, 0.05, { at: [0, 0.43, 0.32], bevel: 0.02, color: '#1a1416', rough: 1 }); core(k, '#6dff7a', { color: '#2a2622', rough: 0.8 }, 0.14);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = 0.63 - i * 0.12; k.tube([[s * 0.27, y + 0.03, 0.31], [s * 0.2, y + 0.01, 0.41], [s * (i === 1 || i === 2 ? 0.17 : 0.06), y - 0.01, 0.44]], [0.03, 0.028, 0.018], { ...bone, seg: 7 }); }
      for (const s of [1, -1]) {
        k.slab([[0, 0], [0.2, 0.05], [0.24, 0.62], [0.08, 0.7], [-0.02, 0.4]].map(([x, y]) => [s * (0.2 + x), y + 0.12]), 0.05, { at: [0, 0, 0.36], bevel: 0.015, ...coat, dim: 1.15 }); for (let i = 0; i < 4; i++) k.ball([0.026, 0.026, 0.014], { at: [s * 0.32, 0.24 + i * 0.13, 0.395], ...GOLD, seg: 9, rows: 5 });
        k.ball([0.17, 0.07, 0.17], { at: [s * 0.45, 0.76, -0.01], ...GOLD, seg: 14, rows: 6 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.tube([[s * 0.45 + Math.sin(a) * 0.16, 0.74, Math.cos(a) * 0.16], [s * 0.45 + Math.sin(a) * 0.18, 0.62, Math.cos(a) * 0.18]], 0.014, { ...GOLD, seg: 4 }); }
      }
      k.tube([[-0.34, 0.74, 0.25], [0.05, 0.42, 0.385], [0.36, 0.1, 0.29]], 0.032, { color: '#4a2c18', rough: 0.6, seg: 5 });
      /* White lace at the neck. */
      for (let i = 0; i < 4; i++) k.ball([0.13 - i * 0.018, 0.05, 0.05], { at: [0, 0.8 - i * 0.05, 0.25 + i * 0.03], color: '#efe9dc', rough: 0.95, seg: 10, rows: 5 });
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      k.can(0.045, 0.05, 0.12, { at: [0, -0.06, -0.03], ...bone, seg: 9 });
      k.loft([[-0.02, 0.055, 0.06, 0, 0.03], [0.03, 0.082, 0.094, 0, 0.016], [0.08, 0.1, 0.118, 0, 0.002], [0.13, 0.102, 0.12, 0, -0.004], [0.18, 0.08, 0.095, 0, -0.01], [0.21, 0.02, 0.03, 0, -0.01]], { seg: 18, square: 2.2, ...bone });
      for (const s of [1, -1]) { k.ball([0.03, 0.032, 0.02], { at: [s * 0.04, 0.085, 0.106], color: '#120e10', rough: 1, seg: 11, rows: 6 }); k.ball([0.03, 0.018, 0.03], { at: [s * 0.075, 0.042, 0.075], ...bone, seg: 9, rows: 5 }); }
      eyes(k, '#7dff8a', [[0.04, 0.086, 0.122]], 0.016); k.ball([0.034, 0.036, 0.014], { at: [-0.04, 0.086, 0.12], ...dark, seg: 12, rows: 6 }); k.tube([[-0.1, 0.13, 0.06], [-0.04, 0.1, 0.124], [0.02, 0.135, 0.118], [0.09, 0.16, 0.07]], 0.007, { ...dark, seg: 4 });
      k.slab([[-0.014, 0], [0.014, 0], [0, 0.034]], 0.01, { at: [0, 0.034, 0.112], bevel: 0.002, color: '#120e10' }); for (let i = -3; i <= 3; i++) k.box(0.014, 0.022, 0.012, { at: [i * 0.0155, -0.006, 0.09 - Math.abs(i) * 0.005], bevel: 0.003, color: i === 1 ? '#e0ac3a' : '#efe6cc', metal: i === 1 ? 0.9 : 0, rough: 0.3 });
      /* The hat: three corners, a skull and a feather. */
      k.loft([[0.13, 0.12, 0.135], [0.18, 0.115, 0.13], [0.25, 0.085, 0.1], [0.27, 0.03, 0.04]], { seg: 16, ...dark });
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI; k.place({ at: [0, 0.145, 0], rot: [0, a, 0] }, () => { k.slab([[-0.21, 0.02], [0.21, 0.02], [0.14, 0.13], [0, 0.17], [-0.14, 0.13]], 0.018, { at: [0, 0, 0.125], rot: [0.32, 0, 0], bevel: 0.006, ...dark, dim: 1.3 }); k.tube([[-0.21, 0.035, 0.137], [-0.14, 0.14, 0.17], [0, 0.18, 0.183], [0.14, 0.14, 0.17], [0.21, 0.035, 0.137]], 0.009, { ...GOLD, seg: 5 }); }); }
      k.place({ at: [0, 0.235, 0.185], rot: [-0.32, 0, 0] }, () => { k.ball([0.03, 0.028, 0.008], { ...bone, seg: 10, rows: 5 }); k.box(0.03, 0.018, 0.01, { at: [0, -0.028, 0], bevel: 0.003, ...bone }); for (const s of [1, -1]) k.ball(0.007, { at: [s * 0.011, 0, 0.008], color: '#120e10', seg: 5, rows: 3 }); });
      k.tube([[0.11, 0.2, 0.03], [0.17, 0.32, -0.04], [0.16, 0.42, -0.16], [0.1, 0.42, -0.26]], [0.012, 0.034, 0.03, 0.004], { color: '#d8efe0', rough: 1, seg: 6 });
    }));
    part('jaw', () => { k.loft([[-0.09, 0.05, 0.03, 0, 0.1], [-0.05, 0.08, 0.08, 0, 0.06], [0, 0.092, 0.09, 0, 0.02]], { seg: 12, square: 2.6, ...bone, dim: 0.9 }); for (let i = -3; i <= 3; i++) k.box(0.017, 0.026, 0.014, { at: [i * 0.02, -0.012, 0.122 - Math.abs(i) * 0.006], bevel: 0.003, color: '#efe6cc' }); for (let i = 0; i < 6; i++) k.tube([[(i - 2.5) * 0.026, -0.08, 0.11 - Math.abs(i - 2.5) * 0.01], [(i - 2.5) * 0.03, -0.2 - (i % 2) * 0.04, 0.12]], [0.018, 0.003], { color: '#3a2a22', rough: 1, seg: 5 }); });
    for (const [s, d] of SIDES) {
      part('fore' + s, () => {
        k.loft([[-0.14, 0.165, 0.17], [-0.3, 0.185, 0.19], [-0.36, 0.17, 0.175]], { seg: 14, open: true, ...cuff }); for (const y of [-0.15, -0.34]) k.loft([[y - 0.014, 0.178, 0.183], [y + 0.014, 0.178, 0.183]], { seg: 14, open: true, ...GOLD }); for (let i = 0; i < 4; i++) k.ball([0.05, 0.03, 0.05], { at: [Math.sin(i * 1.57) * 0.1, -0.43, Math.cos(i * 1.57) * 0.1], color: '#efe9dc', rough: 1, seg: 7, rows: 4 });
        if (d < 0) { k.can(0.045, 0.05, 0.16, { at: [0, -0.47, 0], ...bone, seg: 8 }); k.box(0.17, 0.12, 0.09, { at: [0, -0.55, 0.01], bevel: 0.03, ...bone }); for (let i = 0; i < 4; i++) k.tube([[(i - 1.5) * 0.045, -0.6, 0.02], [(i - 1.5) * 0.05, -0.68, 0.05], [(i - 1.5) * 0.045, -0.74, 0.1]], [0.022, 0.02, 0.013], { ...bone, seg: 6 }); k.tube([[d * -0.08, -0.54, 0.05], [d * -0.12, -0.6, 0.1], [d * -0.08, -0.66, 0.15]], [0.022, 0.02, 0.012], { ...bone, seg: 6 }); }
        else { k.can(0.1, 0.06, 0.14, { at: [0, -0.5, 0], ...STEEL, seg: 14 }); k.tube([[0, -0.56, 0], [0, -0.66, 0.0], [0, -0.78, 0.06], [0, -0.8, 0.16], [0, -0.7, 0.22], [0, -0.62, 0.2]], [0.034, 0.034, 0.032, 0.028, 0.02, 0.003], { ...STEEL, seg: 9 }); }
      });
      part('shin' + s, () => { k.loft([[-0.12, 0.165, 0.175], [-0.02, 0.185, 0.195], [0.02, 0.18, 0.19]], { seg: 14, open: true, ...dark, dim: 1.4 }); k.box(0.12, 0.1, 0.03, { at: [0, -0.4, 0.24], rot: [-0.7, 0, 0], bevel: 0.015, ...GOLD }); });
    }
    return k;
  }

  /* ---------- Giggles, who runs the fun fair ---------- */
  function clown() {
    const A = '#e6362e', B = '#f4d23a', suit = (n, c1 = A, c2 = B) => ({ rough: 0.85, paint: (x, y, z) => ({ color: Math.floor((Math.atan2(x, z) / TAU + 0.5) * n) % 2 ? c1 : c2, dim: 0.9 }) }), white = { color: '#f6f1ea', rough: 0.6 }, face = { color: '#fbf3ec', rough: 0.55 }, POM = ['#38b6ff', '#5ce07a', '#b06aff'];
    /* Bright bands around the arms and legs. */
    const bands = (list, color) => { for (const [y, x, z, dx = 0] of list) k.loft([[y - 0.032, x, z, dx], [y + 0.032, x, z, dx]], { seg: 18, square: 2.3, open: true, color, rough: 0.85 }); };
    const { k, part } = build({ main: suit(12), limb: { color: '#f6f1ea', rough: 0.85 }, low: { color: '#b06aff', rough: 0.85 }, hand: white, foot: { color: '#d22a22', rough: 0.25 }, wide: 1.06, seg: 20 });
    part('hips', () => k.loft([[-0.02, 0.36, 0.28], [0.06, 0.38, 0.3], [0.14, 0.36, 0.28]], { seg: 20, color: '#2b2350', rough: 0.6 }));
    part('spine', () => {
      core(k, '#ff5ac8', { ...GOLD }, 0.15); for (const [x, y, c] of [[0, 0.68, 0], [0, 0.14, 1]]) k.ball(0.062, { at: [x, y, y > 0.5 ? 0.33 : 0.36], color: POM[c], rough: 1, seg: 10, rows: 7 });
      /* The ruff: white cloth in deep folds. */
      for (const [y, R] of [[0.8, 0.36], [0.85, 0.3]]) { const p = [], t = [], n = 72; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, h = Math.cos(i * 1.047) * 0.055; p.push(Math.sin(a) * 0.12, y + 0.04, Math.cos(a) * 0.12, Math.sin(a) * R, y + h, Math.cos(a) * R * 0.9); } for (let i = 0; i < n; i++) { const a = i * 2; t.push(a, a + 1, a + 3, a, a + 3, a + 2); } k.raw(p, null, t, { ...white, dim: 0.95 }); k.raw(p, null, t.slice().reverse(), { ...white, dim: 0.75 }); }
      k.tube([[0.3, 0.72, 0.22], [0.36, 0.4, 0.34], [0.3, 0.05, 0.28]], 0.026, { color: '#2b2350', seg: 5 }); k.tube([[-0.3, 0.72, 0.22], [-0.36, 0.4, 0.34], [-0.3, 0.05, 0.28]], 0.026, { color: '#2b2350', seg: 5 });
      /* The flower that squirts. */
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.ball([0.036, 0.036, 0.018], { at: [0.3 + Math.sin(a) * 0.05, 0.62 + Math.cos(a) * 0.05, 0.33], color: '#fff', seg: 8, rows: 5 }); } k.ball(0.03, { at: [0.3, 0.62, 0.345], color: '#ffc23a', glow: 0.8, seg: 8, rows: 5 });
    });
    part('head', () => k.place({ scale: 1.36 }, () => {
      k.loft([[-0.1, 0.07, 0.08, 0, -0.03], [-0.03, 0.09, 0.1, 0, -0.01], [0.03, 0.112, 0.12, 0, 0.002], [0.1, 0.115, 0.124, 0, -0.002], [0.17, 0.088, 0.1, 0, -0.012], [0.21, 0.02, 0.03, 0, -0.016]], { seg: 20, ...face });
      k.ball(0.036, { at: [0, 0.055, 0.138], color: '#ff2a22', glow: 0.9, rough: 0.15, seg: 14, rows: 9 });
      /* Painted eyes, thin brows, red cheeks. */
      for (const s of [1, -1]) { k.ball([0.03, 0.044, 0.014], { at: [s * 0.046, 0.1, 0.104], rot: [0, s * 0.4, 0], color: '#3a7bd8', rough: 0.7, seg: 11, rows: 6 }); k.ball([0.02, 0.03, 0.012], { at: [s * 0.046, 0.098, 0.11], rot: [0, s * 0.4, 0], color: '#0e0c12', seg: 10, rows: 6 }); k.tube([[s * 0.02, 0.145, 0.112], [s * 0.05, 0.168, 0.098], [s * 0.085, 0.15, 0.08]], 0.007, { color: '#1c1420', seg: 5 }); k.ball([0.026, 0.024, 0.012], { at: [s * 0.078, 0.035, 0.094], rot: [0, s * 0.7, 0], color: '#ff6a6a', rough: 0.7, seg: 9, rows: 5 }); }
      eyes(k, '#ffe14a', [[0.046, 0.098, 0.12], [-0.046, 0.098, 0.12]], 0.013);
      for (let i = -4; i <= 4; i++) k.loft([[0, 0.012, 0.01], [-0.026, 0.002, 0.002]], { at: [i * 0.0165, -0.008, 0.104 - Math.abs(i) * 0.0045], seg: 5, color: '#fff8e0', rough: 0.3 }); k.tube([[-0.092, 0.03, 0.07], [-0.06, 0.004, 0.1], [0, -0.004, 0.118], [0.06, 0.004, 0.1], [0.092, 0.03, 0.07]], 0.012, { color: '#d21a1a', rough: 0.3, seg: 6 });
      /* Hair on the sides, and a hat that is far too small. */
      for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.035 + (i % 3) * 0.02; k.ball(0.052, { at: [s * (0.13 + (i % 2) * 0.03), 0.1 + Math.sin(a) * d * 1.3, -0.02 + Math.cos(a) * d * 1.5], color: i % 2 ? '#ff8a1f' : '#ff6a12', rough: 1, seg: 8, rows: 5 }); }
      k.place({ at: [0.05, 0.205, 0], rot: [0, 0, -0.32] }, () => { k.can(0.1, 0.1, 0.014, { seg: 18, color: '#2b2350' }); k.can(0.06, 0.066, 0.1, { at: [0, 0.055, 0], seg: 16, color: '#2b2350' }); k.can(0.068, 0.068, 0.026, { at: [0, 0.022, 0], seg: 16, color: '#ff5ac8' }); k.ball(0.026, { at: [0, 0.12, 0], color: '#5ce07a', rough: 1, seg: 8, rows: 6 }); });
    }));
    part('jaw', () => { k.loft([[-0.09, 0.055, 0.05, 0, 0.05], [-0.05, 0.09, 0.092, 0, 0.034], [0, 0.104, 0.108, 0, 0.012]], { seg: 14, ...face }); k.tube([[-0.09, 0.0, 0.085], [-0.05, -0.036, 0.122], [0, -0.05, 0.134], [0.05, -0.036, 0.122], [0.09, 0.0, 0.085]], 0.015, { color: '#d21a1a', rough: 0.3, seg: 6 }); for (let i = -3; i <= 3; i++) k.loft([[0, 0.011, 0.009], [0.03, 0.002, 0.002]], { at: [i * 0.019, -0.02 + Math.abs(i) * 0.004, 0.118 - Math.abs(i) * 0.007], seg: 5, color: '#fff8e0' }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.ball([0.075, 0.055, 0.075], { at: [d * 0.03 + Math.sin(a) * 0.16, 0.05, Math.cos(a) * 0.17], ...suit(2), color: i % 2 ? A : B, paint: undefined, seg: 8, rows: 5 }); } });
      part('arm' + s, () => bands([[-0.12, 0.186, 0.192, d * 0.022], [-0.25, 0.162, 0.168, d * 0.035], [-0.38, 0.14, 0.146, d * 0.048]], '#38b6ff')); part('leg' + s, () => bands([[-0.08, 0.194, 0.204], [-0.2, 0.18, 0.19], [-0.32, 0.158, 0.168], [-0.44, 0.142, 0.152]], '#5ce07a')); part('shin' + s, () => bands([[-0.04, 0.146, 0.156, 0], [-0.16, 0.15, 0.158]], '#5ce07a'));
      part('fore' + s, () => { bands([[-0.04, 0.142, 0.147], [-0.16, 0.15, 0.156], [-0.28, 0.144, 0.15]], '#38b6ff'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.ball([0.055, 0.035, 0.055], { at: [Math.sin(a) * 0.12, -0.41, Math.cos(a) * 0.125], ...white, seg: 7, rows: 4 }); } });
      part('shin' + s, () => { k.loft([[-0.5, 0.15, 0.2, 0, 0.16], [-0.44, 0.17, 0.24, 0, 0.17], [-0.36, 0.13, 0.17, 0, 0.12], [-0.33, 0.06, 0.07, 0, 0.08]], { seg: 16, square: 2.4, color: '#d22a22', rough: 0.22 }); k.ball(0.045, { at: [0, -0.34, 0.24], color: '#ffd23a', rough: 1, seg: 8, rows: 6 }); });
    }
    return k;
  }

  /* ---------- the Lava Lord ---------- */
  function lavaLord() {
    const r = CS.random(61), hot = '#ff4208', rock = (seed, much = 0.03) => ({ rough: 0.95, paint: (x, y, z) => { const n = Math.sin(x * 14 + seed) * Math.sin(y * 12 + seed * 2.3) * Math.sin(z * 13 + seed * 1.7); return Math.abs(n) < much ? { color: hot, glow: 1.9, dim: 1 } : { color: n > 0 ? '#38302d' : '#2b2523', dim: 0.8 + Math.abs(n) * 0.7 }; } });
    const { k, part } = build({ main: rock(1), limb: rock(3), low: rock(5), hand: { color: hot, glow: 1.4 }, flat: true, seg: 11, wide: 1.08, thick: 1.14 }), dark = { color: '#2a2422', rough: 1, flat: true };
    const lump = (at, s, o = dark) => { const p = [], t = [], n = 7; p.push(0, 1, 0); for (const [y, q] of [[0.55, 0.85], [-0.35, 1]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + y, R = q * (0.75 + r() * 0.4); p.push(Math.sin(a) * R, y + (r() - 0.5) * 0.25, Math.cos(a) * R); } p.push(0, -0.9, 0); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j, 1 + n * 2, 1 + n + j, 1 + n + i); } k.place({ at, scale: s, rot: [r() * 0.6, r() * 6, r() * 0.6] }, () => k.flat(p, t, o)); };
    part('hips', () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; lump([Math.sin(a) * 0.32, 0.02, Math.cos(a) * 0.25], [0.12, 0.13, 0.1]); } });
    part('spine', () => {
      core(k, '#ffb02a', { ...dark, flat: undefined }, 0.18);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.tube([[Math.sin(a) * 0.2, 0.42 + Math.cos(a) * 0.2, 0.37], [Math.sin(a + 0.2) * 0.32, 0.42 + Math.cos(a + 0.2) * 0.29, 0.33]], [0.024, 0.006], { color: hot, glow: 2.2, seg: 4 }); }
      for (const [x, y, z, s] of [[-0.34, 0.6, 0.24, 0.13], [0.34, 0.6, 0.24, 0.13], [-0.4, 0.38, 0.22, 0.11], [0.4, 0.38, 0.22, 0.11], [-0.24, 0.17, 0.28, 0.1], [0.24, 0.17, 0.28, 0.1]]) lump([x, y, z], [s, s * 0.9, s * 0.7]);
      /* His shoulders are small volcanoes. */
      for (const s of [1, -1]) { k.loft([[-0.12, 0.25, 0.25], [0.04, 0.2, 0.2, s * 0.02], [0.2, 0.115, 0.115, s * 0.05], [0.24, 0.09, 0.09, s * 0.055]], { at: [s * 0.46, 0.7, -0.05], rot: [-0.1, 0, -s * 0.25], seg: 10, flat: true, open: 'top', ...rock(8) }); k.loft([[0.23, 0.095, 0.095], [0.16, 0.05, 0.05], [0.14, 0.004, 0.004]], { at: [s * 0.52, 0.7, -0.05], rot: [-0.1, 0, -s * 0.25], seg: 10, color: '#ffb02a', glow: 2.6 }); for (let i = 0; i < 3; i++) k.tube([[s * (0.5 + i * 0.03), 0.92, -0.02 + i * 0.03], [s * (0.56 + i * 0.05), 0.78, 0.06 + i * 0.03], [s * (0.6 + i * 0.04), 0.62, 0.1 + i * 0.03]], [0.02, 0.026, 0.008], { color: hot, glow: 2.1, seg: 5 }); }
      for (let i = 0; i < 6; i++) k.loft([[0, 0.07, 0.07], [0.26 + (i % 2) * 0.12, 0.004, 0.004]], { at: [(i % 2 - 0.5) * 0.26, 0.78 - i * 0.11, -0.28], rot: [-0.95, 0, (i % 2 - 0.5) * -0.4], seg: 5, flat: true, ...dark });
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      k.loft([[-0.1, 0.1, 0.1, 0, -0.04], [-0.02, 0.1, 0.11, 0, -0.005], [0.05, 0.115, 0.125], [0.12, 0.11, 0.12, 0, -0.01], [0.18, 0.07, 0.08, 0, -0.02], [0.2, 0.02, 0.02, 0, -0.02]], { seg: 9, flat: true, ...rock(11, 0.04) }); k.box(0.2, 0.04, 0.07, { at: [0, 0.108, 0.1], rot: [0.4, 0, 0], bevel: 0.012, ...dark, flat: undefined });
      eyes(k, '#ffd23a', [[0.045, 0.068, 0.12], [-0.045, 0.068, 0.12]], 0.022);
      /* A crown of stone that still burns. */
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = 0.15 + (i % 3 === 0 ? 0.1 : 0) + r() * 0.04; k.loft([[0, 0.034, 0.034], [h * 0.6, 0.026, 0.026], [h, 0.002, 0.002]], { at: [Math.sin(a) * 0.09, 0.14, Math.cos(a) * 0.095 - 0.01], rot: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3], seg: 5, flat: true, paint: (x, y) => (y > h * 0.55 ? { color: hot, glow: 1.9 } : { color: '#2a2422' }) }); }
      k.box(0.12, 0.022, 0.02, { at: [0, -0.012, 0.106], bevel: 0.005, color: hot, glow: 2 });
    }));
    part('jaw', () => { k.loft([[-0.1, 0.06, 0.055, 0, 0.06], [-0.05, 0.1, 0.1, 0, 0.035], [0, 0.112, 0.112, 0, 0.01]], { seg: 9, flat: true, square: 2.6, ...rock(13, 0.03) }); for (let i = -2; i <= 2; i++) k.loft([[0, 0.014, 0.012], [0.04, 0.003, 0.003]], { at: [i * 0.03, -0.006, 0.118 - Math.abs(i) * 0.008], seg: 4, color: '#ffb02a', glow: 1.4 }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { for (let i = 0; i < 4; i++) lump([d * (0.1 + (i % 2) * 0.06), 0 - i * 0.13, (i % 2 - 0.5) * 0.18], [0.1, 0.1, 0.09]); });
      part('fore' + s, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; lump([Math.sin(a) * 0.14, -0.16 - (i % 2) * 0.14, Math.cos(a) * 0.14], [0.085, 0.12, 0.08]); } k.ball([0.15, 0.14, 0.14], { at: [0, -0.52, 0.02], ...rock(17, 0.1), seg: 9, rows: 6 }); });
      part('leg' + s, () => { for (let i = 0; i < 4; i++) lump([d * 0.1 * (i % 2 ? 1 : -0.6), -0.1 - i * 0.1, 0.12], [0.085, 0.09, 0.07]); });
      part('shin' + s, () => { for (let i = 0; i < 4; i++) { const a = i * 1.57; lump([Math.sin(a) * 0.13, -0.14 - (i % 2) * 0.1, Math.cos(a) * 0.13], [0.09, 0.13, 0.08]); } for (let i = 0; i < 3; i++) lump([(i - 1) * 0.1, -0.44, 0.24], [0.07, 0.07, 0.08], { ...rock(19, 0.12), flat: true }); });
    }
    return k;
  }

  /* ---------- the Dark Knight ---------- */
  function darkKnight() {
    const plate = { color: '#3a3d4a', rough: 0.3, metal: 0.9, wear: 0.3, paint: (x, y, z) => ({ dim: 0.85 + 0.18 * Math.sin(y * 9 + x * 4) }) }, edge = { color: '#a98a3e', rough: 0.3, metal: 0.95, wear: 0.15 }, mail = { color: '#23242b', rough: 0.6, metal: 0.7, paint: (x, y, z) => ({ dim: 0.7 + 0.5 * (Math.sin(y * 150) * Math.sin(Math.atan2(x, z) * 40) > 0 ? 1 : 0) }) }, soul = { color: '#b45cff', glow: 2.3 };
    const { k, part } = build({ main: plate, limb: mail, low: mail, foot: plate, hand: { color: '#2a2b33', rough: 0.4, metal: 0.8 }, seg: 20, wide: 1.02 });
    part('hips', () => { k.loft([[0.03, 0.365, 0.28], [0.12, 0.37, 0.285]], { seg: 20, square: 2.3, color: '#2a1c14', rough: 0.6 }); k.box(0.18, 0.13, 0.04, { at: [0, 0.075, 0.285], bevel: 0.03, ...edge }); k.ball([0.04, 0.04, 0.02], { at: [0, 0.075, 0.31], ...soul, seg: 9, rows: 5 });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.box(0.24, 0.12, 0.06, { at: [s * 0.24, -0.04 - i * 0.09, 0.2 + i * 0.025], rot: [0.25, s * 0.5, 0], bevel: 0.02, ...plate }); sheet(k, 5, 6, (u, v) => [(u - 0.5) * (0.24 + v * 0.05), 0.04 - v * 0.62, 0.29 + v * 0.05 + Math.sin(u * 7) * 0.01], { color: '#4a1f7a', paint: (x, y) => ({ dim: y < -0.5 ? 0.6 : 0.95 }) }); });
    part('spine', () => {
      core(k, '#c06aff', edge, 0.15);
      k.loft([[0.12, 0.4, 0.33, 0, 0.03], [0.42, 0.515, 0.378, 0, 0.03], [0.64, 0.545, 0.35]], { seg: 22, square: 2.3, open: true, ...plate }); for (const y of [0.13, 0.66]) k.loft([[y - 0.018, y < 0.3 ? 0.41 : 0.545, y < 0.3 ? 0.34 : 0.35, 0, y < 0.3 ? 0.03 : 0], [y + 0.018, y < 0.3 ? 0.418 : 0.54, y < 0.3 ? 0.345 : 0.345, 0, y < 0.3 ? 0.03 : 0]], { seg: 22, square: 2.3, open: true, ...edge });
      for (const s of [1, -1]) k.tube([[s * 0.2, 0.42, 0.4], [s * 0.34, 0.56, 0.35], [s * 0.44, 0.6, 0.24]], 0.014, { ...soul, seg: 5 }); k.tube([[0, 0.6, 0.385], [0, 0.72, 0.31]], 0.014, { ...soul, seg: 5 }); k.tube([[0, 0.24, 0.39], [0, 0.12, 0.35]], 0.014, { ...soul, seg: 5 });
      /* The cloak, torn at the hem, and a sword as long as he is tall across his back. */
      sheet(k, 12, 9, (u, v) => { const x = (u - 0.5) * (0.86 + v * 0.42), tear = v > 0.9 ? Math.abs(Math.sin(u * 19)) * 0.16 : 0; return [x, 0.74 - v * 1.5 + tear, -0.32 - v * 0.2 - Math.cos((u - 0.5) * 3) * 0.05 + Math.sin(u * 16) * 0.03 * v]; }, { color: '#3b1860', paint: (x, y, z) => ({ dim: 0.7 + 0.3 * Math.sin(x * 18) }) });
      k.place({ at: [-0.05, 0.42, -0.5], rot: [0, 0, 0.7] }, () => { k.box(0.13, 1.5, 0.035, { at: [0, -0.25, 0], bevel: 0.014, ...STEEL }); k.box(0.02, 1.2, 0.045, { at: [0, -0.2, 0], bevel: 0.004, ...soul, glow: 1.2 }); k.box(0.42, 0.07, 0.07, { at: [0, 0.54, 0], bevel: 0.02, ...edge }); k.can(0.03, 0.03, 0.3, { at: [0, 0.72, 0], seg: 8, color: '#2a1c14' }); k.ball(0.055, { at: [0, 0.89, 0], ...edge, seg: 10, rows: 6 }); });
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      k.loft([[-0.12, 0.1, 0.105, 0, -0.03], [-0.06, 0.095, 0.1, 0, -0.01], [0, 0.112, 0.122], [0.08, 0.118, 0.13], [0.15, 0.1, 0.112, 0, -0.008], [0.2, 0.05, 0.062, 0, -0.015], [0.22, 0.01, 0.014, 0, -0.018]], { seg: 20, square: 2.2, ...plate });
      /* A visor with a narrow slit. Whatever is behind it glows. */
      k.box(0.19, 0.03, 0.06, { at: [0, 0.07, 0.1], bevel: 0.006, color: '#08070b', rough: 1 }); k.box(0.026, 0.2, 0.03, { at: [0, 0.0, 0.128], bevel: 0.01, ...edge }); k.box(0.21, 0.02, 0.03, { at: [0, 0.095, 0.116], bevel: 0.007, ...edge }); k.box(0.2, 0.018, 0.03, { at: [0, 0.046, 0.12], bevel: 0.006, ...edge }); eyes(k, '#d29aff', [[0.045, 0.07, 0.126], [-0.045, 0.07, 0.126]], 0.017);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.box(0.008, 0.055, 0.012, { at: [s * (0.03 + i * 0.018), -0.02, 0.116 - i * 0.006], bevel: 0.002, color: '#08070b' });
      for (const s of [1, -1]) k.tube([[s * 0.1, 0.13, 0], [s * 0.2, 0.16, -0.01], [s * 0.26, 0.26, 0.03], [s * 0.23, 0.39, 0.09]], [0.036, 0.034, 0.024, 0.003], { color: '#d8ccaa', rough: 0.5, seg: 9, paint: (x, y, z, a, b, c, q) => ({ dim: 0.7 + 0.35 * (Math.floor(q / 9) % 2) }) }); ringOf(k, 16, 0.108, 0.155, 0.012, edge, -0.005, 1.1);
      sheet(k, 3, 7, (u, v) => { const a = v * 2.1; return [(u - 0.5) * 0.05, 0.215 + Math.sin(a) * 0.13 - v * 0.09, -0.02 - v * 0.3 + Math.sin(u * 3) * 0.01]; }, { color: '#7a2ad0' });
    }));
    part('jaw', () => k.loft([[-0.1, 0.075, 0.07, 0, 0.045], [-0.04, 0.104, 0.112, 0, 0.012], [0.0, 0.112, 0.12, 0, 0.004]], { seg: 16, square: 2.3, ...plate }));
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { for (let i = 0; i < 3; i++) k.ball([0.24 - i * 0.026, 0.13, 0.235 - i * 0.024], { at: [d * (0.05 + i * 0.015), 0.1 - i * 0.085, 0], ...plate, seg: 16, rows: 7 }); k.tube([[d * -0.12, 0.12, 0.19], [d * 0.12, 0.08, 0.22], [d * 0.27, 0.05, 0.06]], 0.014, { ...edge, seg: 5 }); for (let i = 0; i < 3; i++) k.loft([[0, 0.04, 0.04], [0.2, 0.003, 0.003]], { at: [d * (0.02 + i * 0.09), 0.2 - i * 0.04, -0.02], rot: [0, 0, -d * (0.2 + i * 0.4)], seg: 7, ...STEEL }); });
      part('fore' + s, () => { k.ball([0.13, 0.11, 0.13], { at: [0, 0.0, -0.02], ...plate, seg: 12, rows: 6 }); k.loft([[-0.42, 0.13, 0.135], [-0.36, 0.125, 0.13], [-0.1, 0.17, 0.175]], { seg: 16, ...plate }); for (const y of [-0.41, -0.12]) k.loft([[y - 0.012, 0.135 + (y > -0.2 ? 0.036 : 0), 0.14 + (y > -0.2 ? 0.036 : 0)], [y + 0.012, 0.135 + (y > -0.2 ? 0.036 : 0), 0.14 + (y > -0.2 ? 0.036 : 0)]], { seg: 16, open: true, ...edge }); });
      part('leg' + s, () => k.loft([[-0.42, 0.155, 0.165], [-0.1, 0.205, 0.215], [-0.02, 0.19, 0.2]], { seg: 16, open: true, ...plate }));
      part('shin' + s, () => { k.ball([0.15, 0.11, 0.16], { at: [0, 0, 0.03], ...plate, seg: 13, rows: 7 }); k.loft([[0, 0.05, 0.03], [0.14, 0.003, 0.003, 0, 0.05]], { at: [0, 0.02, 0.17], seg: 6, ...edge }); k.loft([[-0.36, 0.13, 0.145], [-0.1, 0.165, 0.18]], { seg: 16, open: true, ...plate }); k.loft([[-0.5, 0.05, 0.05, 0, 0.33], [-0.42, 0.02, 0.02, 0, 0.36]], { seg: 6, ...edge }); });
    }
    return k;
  }

  /* ---------- the Gummy King ---------- */
  function gummy() {
    const jelly = { color: '#f0243f', rough: 0.06, glow: 0.22, paint: (x, y, z) => ({ dim: 0.86 + 0.16 * Math.sin(y * 5 + 1) }) }, pale = { color: '#ff6a78', rough: 0.05, glow: 0.3 }, cloth = { color: '#6a2ab0', rough: 0.85 }, fur = { color: '#fff6ee', rough: 1 };
    const { k, part } = build({ main: jelly, hands: false, seg: 24, square: 2, wide: 1.12, thick: 1.24 });
    part('hips', () => k.ball([0.42, 0.24, 0.35], { at: [0, 0.03, 0.01], ...jelly, seg: 22, rows: 11 }));
    part('spine', () => {
      k.ball([0.52, 0.42, 0.4], { at: [0, 0.36, 0.03], ...jelly, seg: 26, rows: 14 }); k.ball([0.3, 0.3, 0.1], { at: [0, 0.32, 0.36], ...pale, seg: 18, rows: 9 }); core(k, '#ffe24a', { ...GOLD }, 0.15);
      /* A cloak with white fur, because a king is a king. */
      sheet(k, 12, 8, (u, v) => { const x = (u - 0.5) * (0.96 + v * 0.42); return [x, 0.78 - v * 1.32, -0.3 - v * 0.24 - Math.cos((u - 0.5) * 3) * 0.07 + Math.sin(u * 16) * 0.025 * v]; }, { ...cloth, paint: (x, y) => (y < -0.44 ? { color: '#fff6ee', dim: Math.sin(x * 34) > 0.86 ? 0.2 : 1 } : { dim: 0.8 + 0.2 * Math.sin(x * 18) }) });
      for (let i = 0; i < 15; i++) { const a = -2.2 + (i / 14) * 4.4; k.ball([0.1, 0.085, 0.1], { at: [Math.sin(a) * 0.4, 0.8 - Math.cos(a) * 0.05, Math.cos(a) * 0.28 - 0.03], ...fur, seg: 9, rows: 6 }); }
      k.box(0.17, 0.12, 0.05, { at: [0, 0.72, 0.3], bevel: 0.03, ...GOLD }); k.ball([0.045, 0.04, 0.025], { at: [0, 0.72, 0.33], color: '#3affc0', glow: 1.2, seg: 9, rows: 5 });
    });
    part('head', () => k.place({ scale: 1.42 }, () => {
      k.ball([0.145, 0.14, 0.135], { at: [0, 0.06, -0.005], ...jelly, seg: 24, rows: 14 }); k.loft([[-0.12, 0.08, 0.08, 0, -0.03], [-0.02, 0.1, 0.1]], { seg: 16, ...jelly });
      for (const s of [1, -1]) { k.ball([0.052, 0.056, 0.034], { at: [s * 0.108, 0.17, -0.02], ...jelly, seg: 14, rows: 8 }); k.ball([0.03, 0.034, 0.018], { at: [s * 0.108, 0.17, 0.006], ...pale, seg: 11, rows: 6 }); }
      k.ball([0.068, 0.052, 0.055], { at: [0, 0.02, 0.112], ...pale, seg: 16, rows: 9 }); k.ball([0.026, 0.018, 0.016], { at: [0, 0.047, 0.158], color: '#7a0a1c', rough: 0.1, seg: 10, rows: 6 }); eyes(k, '#fff3b0', [[0.05, 0.088, 0.122], [-0.05, 0.088, 0.122]], 0.018);
      for (const s of [1, -1]) k.tube([[s * 0.022, 0.122, 0.12], [s * 0.05, 0.13, 0.112], [s * 0.082, 0.12, 0.09]], 0.008, { color: '#7a0a1c', seg: 5 });
      /* The crown. */
      k.loft([[0.17, 0.092, 0.092], [0.215, 0.1, 0.1]], { seg: 20, open: true, ...GOLD }); k.loft([[0.215, 0.092, 0.092], [0.17, 0.085, 0.085]], { seg: 20, open: true, ...GOLD, dim: 0.6 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.loft([[0, 0.034, 0.012], [0.085, 0.003, 0.003]], { at: [Math.sin(a) * 0.097, 0.21, Math.cos(a) * 0.097], rot: [0, a, 0], seg: 4, ...GOLD }); k.ball(0.014, { at: [Math.sin(a) * 0.1, 0.3, Math.cos(a) * 0.1], color: ['#3affc0', '#4aa8ff', '#ffe24a'][i % 3], glow: 1.2, seg: 7, rows: 5 }); k.ball([0.014, 0.016, 0.01], { at: [Math.sin(a + 0.45) * 0.099, 0.192, Math.cos(a + 0.45) * 0.099], color: ['#ff5ac8', '#5ce07a'][i % 2], glow: 0.9, seg: 6, rows: 4 }); } k.ball([0.08, 0.05, 0.08], { at: [0, 0.2, 0], ...cloth, seg: 12, rows: 6 });
    }));
    part('jaw', () => { k.loft([[-0.075, 0.05, 0.05, 0, 0.09], [-0.04, 0.085, 0.09, 0, 0.055], [0, 0.1, 0.105, 0, 0.03]], { seg: 16, ...jelly }); for (const s of [1, -1]) k.loft([[0, 0.014, 0.012], [0.04, 0.002, 0.002]], { at: [s * 0.035, -0.01, 0.13], seg: 6, color: '#fff6ee' }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => k.ball([0.22, 0.2, 0.22], { at: [d * 0.02, 0.0, 0], ...jelly, seg: 18, rows: 10 }));
      part('fore' + s, () => { k.ball([0.19, 0.2, 0.19], { at: [0, -0.46, 0.02], ...jelly, seg: 18, rows: 11 }); for (let i = 0; i < 3; i++) k.ball([0.055, 0.06, 0.05], { at: [(i - 1) * 0.095, -0.6, 0.12], ...pale, seg: 10, rows: 7 }); k.loft([[-0.12, 0.17, 0.175], [-0.05, 0.18, 0.185]], { seg: 18, open: true, ...GOLD }); });
      part('leg' + s, () => k.ball([0.22, 0.26, 0.23], { at: [0, -0.18, 0], ...jelly, seg: 18, rows: 10 }));
      part('shin' + s, () => { k.ball([0.19, 0.17, 0.27], { at: [0, -0.35, 0.07], ...jelly, seg: 18, rows: 10 }); k.ball([0.12, 0.11, 0.04], { at: [0, -0.35, 0.32], ...pale, seg: 12, rows: 7 }); });
    }
    return k;
  }

  Object.assign(CS.BIG, { ship: captain, park: clown, volcano: lavaLord, castle: darkKnight, candy: gummy });
})();
