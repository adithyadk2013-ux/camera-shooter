/* Camera Shooter - what holidays bring, new in version 3.7: the little things that lie around on the maps, and what is in the
   shop only on those days. What it costs is in progress.js, when the holidays are is in days.js. Only for show.            */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2, { sin, cos, min, max, abs, floor, PI } = Math, { clamp } = CS;
  const rand = (a, b) => a + Math.random() * (b - a), any = (list) => list[floor(Math.random() * list.length)];
  const GOLD = { color: '#f2b52e', rough: 0.24, metal: 0.45, glow: 0.1 }, FUR = { color: '#fbfaf4', rough: 0.97 }, INK = { color: '#17181c', rough: 0.6 }, WHITE = { color: '#f6f4ee', rough: 0.4 };
  const PAPERS = [['#d32030', '#ffd23c'], ['#1f7a3c', '#f4f1e8'], ['#2f6fe0', '#ff6ec7'], ['#f4f1e8', '#d32030'], ['#7a3fd0', '#ffd23c']];
  const PASTEL = ['#ff9ec4', '#8fd6ff', '#ffe27a', '#b7f09a', '#d3b2ff', '#ffb98a'], POWDER = ['#ff1f8f', '#ffb300', '#00b84a', '#1f8fff', '#8a2be2', '#ff4b1f'];
  CS.POWDER = POWDER;
  const star = (r, inner = 0.46, n = 5) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = -(i / (n * 2)) * TAU, w = i % 2 ? r * inner : r; p.push([sin(a) * w, cos(a) * w]); } return p; };

  /* ================= the little things =================
     All of them stand on y = 0 and are about one high. i: which of its kinds. */
  const flame = (k, x, y, z, s = 1) => { k.loft([[0, 0.045 * s, 0.045 * s], [0.06 * s, 0.072 * s, 0.072 * s], [0.16 * s, 0.045 * s, 0.045 * s], [0.27 * s, 0.004, 0.004]], { at: [x, y, z], seg: 10, color: '#ffb43a', glow: 3 }); k.ball([0.03 * s, 0.05 * s, 0.03 * s], { at: [x, y + 0.05 * s, z], color: '#fff2c0', glow: 4, seg: 8, rows: 5 }); };
  const bow = (k, y, o, s = 1) => { for (const d of [1, -1]) k.ball([0.15 * s, 0.085 * s, 0.06 * s], { at: [d * 0.13 * s, y + 0.07 * s, 0], rot: [0, 0, d * 0.5], ...o, seg: 12, rows: 7 }); k.ball(0.055 * s, { at: [0, y + 0.03 * s, 0], ...o, seg: 10, rows: 6 }); };
  const heart = (k, o, s = 1, at = [0, 0, 0]) => { for (const d of [1, -1]) k.ball([0.29 * s, 0.47 * s, 0.24 * s], { at: [at[0] + d * 0.17 * s, at[1] + 0.52 * s, at[2]], rot: [0, 0, -d * 0.66], rough: 0.25, seg: 16, rows: 11, ...o }); };
  /* An egg: how wide it is at a height, and rings with sharp edges between the colours. */
  const oval = (y) => 0.36 * Math.sqrt(max(0, 1 - ((y - 0.42) / (y < 0.42 ? 0.42 : 0.57)) ** 2));
  const EGGS = [['#ff5c98', '#fff3e0', '#ffc928', '#fff3e0', '#ff5c98', '#fff3e0', '#ffc928'], ['#3aa8ff', '#ffe05a', '#3aa8ff', '#fff3e0', '#7a5cff', '#fff3e0', '#3aa8ff'], ['#6fd052'], ['#ff8a3c', '#fff3e0', '#e0409a', '#fff3e0', '#ff8a3c', '#fff3e0', '#e0409a'], ['#b58cff'], ['#2fc4b0', '#fff3e0', '#ff7aa8', '#ffe05a', '#ff7aa8', '#fff3e0', '#2fc4b0']], EDGE = [0, 0.13, 0.27, 0.4, 0.54, 0.68, 0.82, 0.99];
  const egg = (k, i, seg = 18) => {
    const steps = seg < 10 ? [0, 1] : [0, 0.5, 1], bands = EGGS[i % 6], rings = [], tone = []; for (let b = 0; b < 7; b++) for (const u of steps) { const y = EDGE[b] + (EDGE[b + 1] - EDGE[b]) * u; rings.push([y, max(0.004, oval(y)), max(0.004, oval(y))]); tone.push(bands[b % bands.length]); }
    k.loft(rings, { seg, rough: 0.3, paint: (x, y, z, nx, ny, nz, n) => ({ color: tone[min(tone.length - 1, floor(n / seg))] }) });
    if (bands.length === 1) for (let j = 0; j < 16; j++) { const y = 0.1 + j * 0.052, a = j * 2.4, r = oval(y); k.ball([0.058, 0.058, 0.022], { at: [sin(a) * r * 0.985, y, cos(a) * r * 0.985], rot: [(y - 0.42) * -1.6, a, 0], color: j % 2 ? '#fff3e0' : i % 6 === 2 ? '#ff5c98' : '#ffe05a', rough: 0.3, seg: seg < 10 ? 5 : 7, rows: seg < 10 ? 3 : 4 }); }
  };
  CS.TRINKETS = {
    heart: (k, i = 0) => heart(k, { color: ['#e0142e', '#ff5a8a', '#ffd3de', '#c00d3c'][i % 4], glow: 0.12 }),
    egg: (k, i = 0, seg) => egg(k, i, seg),
    /* A brass bowl with a heap of powder in it. */
    powder: (k, i = 0) => { const c = POWDER[i % 6]; k.loft([[0, 0.2, 0.2], [0.03, 0.24, 0.24], [0.2, 0.42, 0.42], [0.36, 0.5, 0.5], [0.4, 0.52, 0.52], [0.4, 0.47, 0.47], [0.34, 0.45, 0.45]], { seg: 22, ...GOLD, color: '#d9962a' }); k.loft([[0.33, 0.46, 0.46], [0.42, 0.42, 0.42], [0.62, 0.24, 0.24], [0.78, 0.08, 0.08], [0.82, 0.01, 0.01]], { seg: 20, color: c, glow: 0.28, rough: 1, paint: (x, y, z) => ({ dim: 0.82 + 0.25 * sin(x * 31 + z * 23) * sin(y * 40 + x * 9) }) }); },
    /* A clay lamp with oil and a flame at the lip. */
    lamp: (k, i = 0) => {
      const c = ['#b4552b', '#c8387a', '#2f7f8c'][i % 3], lip = (y, r, z) => [y, r, r * (1 + z), 0, r * z * 0.7];
      k.loft([lip(0, 0.2, 0), lip(0.05, 0.25, 0.05), lip(0.2, 0.42, 0.14), lip(0.34, 0.49, 0.2), lip(0.38, 0.49, 0.22), lip(0.38, 0.43, 0.22), lip(0.31, 0.4, 0.2)], { seg: 24, color: c, rough: 0.8 });
      k.loft([lip(0.3, 0.41, 0.2), lip(0.315, 0.41, 0.2)], { seg: 22, color: '#e39a22', rough: 0.12, glow: 0.35 });
      for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; k.ball(0.032, { at: [sin(a) * 0.455, 0.26, 0.05 + cos(a) * 0.54], ...GOLD, glow: 0.4, seg: 7, rows: 5 }); }
      k.tube([[0, 0.32, 0.2], [0, 0.39, 0.42], [0, 0.45, 0.5]], 0.03, { color: '#efe6d2', rough: 1 }); flame(k, 0, 0.43, 0.5, 1.7);
    },
    /* A carved pumpkin with a candle inside. */
    pumpkin: (k, i = 0) => {
      for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU + 0.35; k.ball([0.215, 0.36, 0.215], { at: [sin(a) * 0.26, 0.37, cos(a) * 0.26], rot: [0, a, 0], color: j % 2 ? '#e8680f' : '#f37c1a', rough: 0.5, seg: 12, rows: 9 }); }
      k.tube([[0, 0.68, 0], [0.02, 0.8, 0], [0.08, 0.92, 0.03]], [0.07, 0.05, 0.045], { color: '#4e7a2c', rough: 0.9, seg: 8 });
      const lit = { color: '#ffc21a', glow: 2.6, bevel: 0.004 }, put = (p, x, y, z, yaw) => k.slab(p, 0.07, { at: [x, y, z], rot: [0, yaw, 0], ...lit });
      for (const s of [1, -1]) put(i % 2 ? [[-0.08, -0.05], [0.08, -0.05], [s * 0.05, 0.08]] : [[-0.075, 0.04], [0, 0.09], [0.075, 0.04], [0, -0.06]], s * 0.155, 0.47, 0.432, s * 0.34);
      put([[-0.03, 0], [0.03, 0], [0, 0.055]], 0, 0.37, 0.478, 0);
      for (let j = -3; j <= 3; j++) { const x = j * 0.072, up = (j / 3) ** 2 * 0.07; put([[-0.034, up], [0.034, up], [0.034, 0.05 + up + (j % 2 ? 0.035 : 0)], [-0.034, 0.05 + up + (j % 2 ? 0 : 0.035)]], x, 0.2, 0.468 - abs(j) ** 2 * 0.011, (j / 3) * 0.5); }
    },
    present: (k, i = 0) => { const [c, r] = PAPERS[i % 5], h = [0.62, 0.46, 0.74][i % 3], w = [0.62, 0.78, 0.5][i % 3], rib = { color: r, rough: 0.3 }; k.box(w, h, w, { at: [0, h / 2, 0], color: c, rough: 0.35, bevel: 0.02 }); k.box(w * 1.07, 0.12, w * 1.07, { at: [0, h + 0.02, 0], color: c, dim: 0.86, rough: 0.35, bevel: 0.02 }); k.box(0.12, h + 0.1, w * 1.09, { at: [0, h / 2 + 0.045, 0], ...rib, bevel: 0.006 }); k.box(w * 1.09, h + 0.1, 0.12, { at: [0, h / 2 + 0.045, 0], ...rib, bevel: 0.006 }); bow(k, h + 0.1, rib, 1.15); },
    /* A firework that waits for somebody with a match. */
    rocket: (k, i = 0) => { const c = ['#d32030', '#2f6fe0', '#7a3fd0'][i % 3]; k.tube([[0.09, 0, 0], [0.09, 0.78, 0]], 0.022, { color: '#c79a5e', rough: 0.9 }); k.loft([[0.4, 0.105, 0.105], [0.82, 0.105, 0.105]], { crisp: true, seg: 18, rough: 0.35, paint: (x, y, z) => ({ color: floor((Math.atan2(x, z) / TAU) * 4 + y * 5) % 2 ? c : '#fff4d8' }) }); k.loft([[0.8, 0.135, 0.135], [0.83, 0.13, 0.13], [1.02, 0.004, 0.004]], { seg: 18, ...GOLD }); k.tube([[0, 0.4, 0], [-0.03, 0.32, 0.02], [0.02, 0.25, 0.03]], 0.014, { color: '#efe6d2', rough: 1 }); k.ball(0.035, { at: [0.02, 0.24, 0.03], color: '#ffb43a', glow: 3.5, seg: 8, rows: 6 }); },
    /* These only stand around. */
    cane: (k, i = 0) => { const p = [[0, 0, 0], [0, 0.35, 0], [0, 0.72, 0]]; for (let j = 1; j <= 7; j++) { const a = (j / 7) * PI * 1.05; p.push([0.16 - cos(a) * 0.16, 0.72 + sin(a) * 0.2, 0]); } const q = []; for (let j = 0; j < p.length - 1; j++) for (let u = 0; u < 4; u++) q.push([0, 1, 2].map((e) => p[j][e] + (p[j + 1][e] - p[j][e]) * (u / 4))); q.push(p[p.length - 1]); k.tube(q, 0.062, { seg: 9, rough: 0.2, paint: (x, y, z, nx, ny, nz, n) => ({ color: floor((n % 9) / 9 * 2 + (n / 9) * 0.42) % 2 ? '#d81f2e' : '#fbfaf4' }) }); },
    rose: (k, i = 0) => { const c = ['#c40f2a', '#ff6a94', '#ffe1e6'][i % 3], leaf = { color: '#2f7a34', rough: 0.85 }; k.tube([[0, 0, 0], [0.03, 0.4, 0.01], [0, 0.74, 0]], 0.022, { ...leaf, seg: 5 }); for (const [y, a] of [[0.28, 0.4], [0.45, 2.8]]) k.ball([0.13, 0.02, 0.06], { at: [sin(a) * 0.12, y, cos(a) * 0.12], rot: [0, a + PI / 2, 0.35], ...leaf, seg: 6, rows: 4 }); for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 0.03 + j * 0.0105; k.ball([0.085, 0.1, 0.05], { at: [sin(a) * r, 0.83 - j * 0.006, cos(a) * r], rot: [0.25 + j * 0.05, a, 0], color: c, dim: 0.72 + (j % 3) * 0.16, rough: 0.7, seg: 7, rows: 4 }); } },
    flower: (k, i = 0) => { const c = PASTEL[(i * 5) % 6]; k.tube([[0, 0, 0], [0.02, 0.35, 0], [0, 0.72, 0.02]], 0.022, { color: '#4a9a3a', rough: 0.85, seg: 5 }); for (const s of [1, -1]) k.slab([[0, 0], [0.05, 0.14], [0.03, 0.34], [0, 0.42], [-0.02, 0.2]], 0.012, { at: [s * 0.03, 0.02, 0], rot: [0, 0, -s * 0.35], color: '#4a9a3a', rough: 0.85 }); for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU; k.ball([0.075, 0.03, 0.12], { at: [sin(a) * 0.125, 0.77, cos(a) * 0.125], rot: [-0.35, a, 0], color: c, rough: 0.6, seg: 6, rows: 4 }); } k.ball([0.06, 0.045, 0.06], { at: [0, 0.785, 0], color: '#ffc52e', rough: 0.8, seg: 7, rows: 4 }); },
    grave: (k, i = 0) => { const s = { color: i % 2 ? '#7c8088' : '#8b8a80', rough: 0.95, wear: 0.05 }; k.box(0.72, 0.12, 0.34, { at: [0, 0.06, 0], ...s, bevel: 0.03 }); k.slab(i % 2 ? [[-0.12, 0], [-0.12, 0.5], [-0.3, 0.5], [-0.3, 0.72], [-0.12, 0.72], [-0.12, 1], [0.12, 1], [0.12, 0.72], [0.3, 0.72], [0.3, 0.5], [0.12, 0.5], [0.12, 0]] : [[-0.28, 0], [-0.28, 0.66], [-0.2, 0.84], [0, 0.92], [0.2, 0.84], [0.28, 0.66], [0.28, 0]], 0.14, { at: [0, 0.08, 0], rot: [0, 0, 0.05], ...s, bevel: 0.02 }); if (!(i % 2)) for (let j = 0; j < 3; j++) k.box(0.3 - j * 0.06, 0.025, 0.02, { at: [0.02, 0.68 - j * 0.1, 0.072], color: '#3c3e42', rough: 1, bevel: 0.004 }); },
    marigold: (k, i = 0) => { for (let j = 0; j < 5; j++) { const a = j * 2.4, r = j ? 0.24 : 0; k.ball([0.19, 0.13, 0.19], { at: [sin(a) * r, 0.12, cos(a) * r], color: (i + j) % 2 ? '#ff8a00' : '#ffc400', rough: 0.95, seg: 12, rows: 7, paint: (x, y, z) => ({ dim: 0.8 + 0.3 * sin(Math.atan2(x, z) * 9) * sin(y * 60) }) }); } for (const a of [0.6, 2.7, 4.8]) k.ball([0.17, 0.02, 0.09], { at: [sin(a) * 0.42, 0.03, cos(a) * 0.42], rot: [0, a + PI / 2, 0], color: '#2f7a34', rough: 0.9, seg: 9, rows: 5 }); },
  };

  /* ================= clothes ================= */
  const { hoop, brim, dome } = CS.HATTER, { on, figure, strap, face } = CS.TAILOR, SIDES = [['L', 1], ['R', -1]];
  Object.assign(CS.HATS, {
    /* Two hearts on springs. */
    cupid: { make(k) {
      k.tube([[-0.107, 0.13, -0.012], [-0.098, 0.2, -0.012], [-0.06, 0.262, -0.012], [0, 0.283, -0.012], [0.06, 0.262, -0.012], [0.098, 0.2, -0.012], [0.107, 0.13, -0.012]], 0.0105, { color: '#e0142e', rough: 0.4, seg: 8 });
      for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 36; i++) { const a = (i / 36) * TAU * 4.5; p.push([s * (0.05 + i * 0.0009) + sin(a) * 0.0125, 0.272 + i * 0.0032, -0.012 + cos(a) * 0.0125]); } k.tube(p, 0.0034, { color: '#cfd6da', rough: 0.2, metal: 0.6, seg: 5 }); k.place({ at: [s * 0.086, 0.38, -0.012], rot: [0, 0, -s * 0.22], scale: 0.135 }, () => heart(k, { color: s > 0 ? '#e0142e' : '#ff3f74', glow: 0.35 })); }
    } },
    /* The shell broke, and look who is in there. */
    chick: { make(k) {
      const shell = { color: '#fdf7ea', rough: 0.5, paint: (x, y, z) => (sin(x * 61 + z * 17) * sin(y * 53 + z * 41) > 0.72 ? { color: '#ff9ec4' } : {}) }, R = 0.142, yellow = { color: '#ffd02a', rough: 0.95 }, N = 11;
      k.loft([[0.13, 0.112, 0.128], [0.15, 0.12, 0.137], [0.21, 0.138, 0.153], [0.265, R, R * 1.09]], { seg: 28, at: [0, 0, -0.012], ...shell });
      for (let i = 0; i < N; i++) { const a = (i / N) * TAU, w = (PI / N) * 1.06 * R; k.slab([[-w, -0.02], [w, -0.02], [w * 0.9, 0.012], [0, 0.05 + (i % 3) * 0.012], [-w * 0.9, 0.012]], 0.008, { at: [sin(a) * R, 0.266, cos(a) * R * 1.09 - 0.012], rot: [0, a, 0], ...shell }); }
      k.ball([0.088, 0.085, 0.088], { at: [0, 0.32, -0.012], ...yellow, seg: 18, rows: 11 }); k.ball(0.061, { at: [0, 0.425, 0.005], ...yellow, seg: 16, rows: 10 });
      k.can(0.02, 0.001, 0.036, { at: [0, 0.417, 0.076], rot: [PI / 2, 0, 0], color: '#ff8a1c', rough: 0.4, seg: 8 }); for (const s of [1, -1]) { k.ball(0.0092, { at: [s * 0.027, 0.441, 0.056], ...INK, rough: 0.1, seg: 8, rows: 6 }); k.ball([0.018, 0.045, 0.05], { at: [s * 0.086, 0.33, -0.012], rot: [0.4, 0, s * 0.5], color: '#ffc012', rough: 0.95, seg: 10, rows: 7 }); }
      for (const a of [-0.5, 0, 0.5]) k.tube([[0, 0.48, 0], [sin(a) * 0.03, 0.515, -0.012]], [0.007, 0.002], { ...yellow, seg: 5 });
    } },
    /* A golden band with seven little lamps that burn. */
    diya: { make(k) {
      hoop(k, 0.112, 0.185, 0.0125, GOLD, 0.006); hoop(k, 0.112, 0.21, 0.006, GOLD, 0.006); k.ball([0.016, 0.02, 0.009], { at: [0, 0.196, 0.127], color: '#e0142e', rough: 0.1, glow: 0.4, seg: 10, rows: 7 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, s = i ? 0.075 : 0.105; k.place({ at: [sin(a) * 0.112, 0.206, cos(a) * 0.128 - 0.004], rot: [0, a, 0], scale: s }, () => CS.TRINKETS.lamp(k, i ? (i % 2 ? 0 : 1) : 2)); }
    } },
    witch: { make(k) {
      const felt = { color: '#1d1826', rough: 0.95 }, at = [0, 0, -0.012]; dome(k, felt);
      brim(k, 0.09, 0.235, 0.158, { ...felt, at }, { side: 0.012, nose: -0.03, thick: 0.012 });
      k.loft([[0.155, 0.115, 0.13], [0.22, 0.103, 0.115, 0, -0.002], [0.33, 0.07, 0.078, 0.004, -0.012], [0.42, 0.045, 0.05, 0.016, -0.03], [0.47, 0.03, 0.032, 0.036, -0.055], [0.51, 0.016, 0.017, 0.066, -0.075], [0.525, 0.003, 0.003, 0.088, -0.082]], { seg: 22, at, ...felt, paint: (x, y) => ({ dim: 0.85 + 0.3 * abs(sin(y * 38 + x * 11)) }) });
      k.loft([[0.172, 0.1185, 0.1335], [0.21, 0.108, 0.1215]], { seg: 24, at, open: true, color: '#7a2fc4', rough: 0.5, glow: 0.12 });
      const o = { ...GOLD, bevel: 0.002 }; for (const [x, y, w, h] of [[0, 0.018, 0.052, 0.009], [0, -0.018, 0.052, 0.009], [0.022, 0, 0.009, 0.045], [-0.022, 0, 0.009, 0.045]]) k.box(w, h, 0.01, { at: [x, 0.191 + y, 0.117 - y * 0.25], rot: [-0.25, 0, 0], ...o });
      for (const [a, y, r] of [[0.9, 0.29, 0.016], [-0.7, 0.32, 0.013], [2.5, 0.27, 0.015], [-2.2, 0.3, 0.014], [0.1, 0.36, 0.011]]) { const w = 0.115 - (y - 0.155) * 0.26; k.slab(star(r), 0.006, { at: [sin(a) * w, y, cos(a) * w * 1.1 - 0.016], rot: [-0.3, a, 0.2], color: '#9dff3c', glow: 0.9 }); }
    } },
    santa: { make(k) { capOf(k); } },
  });
  /* The red cap with the fur, for the hat and the outfit. */
  function capOf(k, s = 1) {
    const red = { color: '#cf1624', rough: 0.9 }; dome(k, red, { top: 0.29, wide: 0.114 * s });
    k.tube([[0, 0.235, -0.02], [-0.018, 0.305, -0.035], [-0.062, 0.345, -0.055], [-0.115, 0.33, -0.075], [-0.148, 0.27, -0.085], [-0.158, 0.205, -0.085]], [0.088, 0.067, 0.05, 0.038, 0.026, 0.016], { ...red, seg: 16, paint: (x, y) => ({ dim: 0.88 + 0.2 * abs(sin(y * 45 + x * 60)) }) });
    k.ball(0.036, { at: [-0.16, 0.175, -0.085], ...FUR, seg: 13, rows: 9 });
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; k.ball([0.0245, 0.026, 0.0245], { at: [sin(a) * 0.113 * s, 0.158 + sin(i * 2.7) * 0.003, cos(a) * 0.129 * s - 0.012], ...FUR, dim: 0.94 + (i % 3) * 0.03, seg: 8, rows: 6 }); }
  }

  const straps = CS.packStraps, { feathers, leather } = CS.PACKER, flap = (s, build, speed, at = [0.045, 0.33, -0.17]) => ({ at: [s * at[0], at[1], at[2]], make(k) { build(k, s); }, move(m, t, b) { const v = b.flying ? 1 : 0, w = t * (speed + v * 10); m.rotation.y = s * (0.42 + sin(w) * (0.16 + v * 0.36)); m.rotation.z = s * (0.05 + sin(w + 0.7) * 0.06); } });
  Object.assign(CS.PACKS, {
    /* Small pink wings, and arrows with hearts on. */
    cupid: { make(k) {
      straps(k, { color: '#e0567e', rough: 0.6 }); k.can(0.05, 0.043, 0.3, { at: [0, 0.3, -0.18], rot: [0, 0, -0.16], color: '#e0142e', rough: 0.4, seg: 16 }); for (const y of [0.15, -0.15]) k.can(0.053, 0.053, 0.022, { at: [-0.16 * -y, 0.3 + y, -0.18], rot: [0, 0, -0.16], ...GOLD, seg: 16 });
      for (const [x, z, h] of [[-0.018, 0, 0.1], [0.022, 0.014, 0.075], [0.004, -0.022, 0.13]]) { k.can(0.0045, 0.0045, h + 0.1, { at: [0.03 + x, 0.46 + h / 2, -0.18 + z], rot: [0, 0, -0.16], ...GOLD, seg: 6 }); k.place({ at: [0.04 + x + h * 0.1, 0.505 + h, -0.18 + z], scale: 0.058, rot: [0, 0, -0.16] }, () => heart(k, { color: '#ff3f74', glow: 0.35 })); }
    }, parts: [1, -1].map((s) => flap(s, (k, d) => k.place({ scale: 0.78 }, () => feathers(k, d, ['#ff9dbb', '#ffc4d6', '#fff0f4'])), 1.9)) },
    /* A basket full of painted eggs. */
    basket: { make(k) {
      const cane = { color: '#b98145', rough: 0.9 }, z = -0.235; straps(k, { color: '#7a5230', rough: 0.9 });
      k.loft([[0.11, 0.11, 0.075], [0.13, 0.12, 0.082], [0.32, 0.152, 0.105]], { seg: 30, at: [0, 0, z], ...cane, paint: (x, y, zz) => ({ dim: 0.72 + 0.34 * ((floor((Math.atan2(x, zz) / TAU) * 26) + floor(y * 42)) % 2) }) });
      const rim = (y, w, d, r) => { const p = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * TAU; p.push([sin(a) * w, y + sin(i * 1.9) * 0.002, z + cos(a) * d]); } k.tube(p, r, { ...cane, dim: 0.85, seg: 7 }); }; rim(0.322, 0.153, 0.106, 0.0125); rim(0.12, 0.116, 0.08, 0.009);
      const arch = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI; arch.push([cos(a) * 0.15, 0.32 + sin(a) * 0.235, z]); } k.tube(arch, 0.0105, { ...cane, seg: 7 }); k.place({ at: [0, 0.545, z], scale: 0.32 }, () => bow(k, 0, { color: '#ff6ea4', rough: 0.4 }));
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.026; k.ball([0.034, 0.02, 0.026], { at: [sin(a) * r, 0.325, z + cos(a) * r * 0.66], color: i % 2 ? '#5fae3c' : '#7cc64e', rough: 1, seg: 7, rows: 5 }); }
      [[-0.075, 0.33, 0.012, 0], [0.07, 0.33, 0.02, 1], [0, 0.345, -0.02, 2], [-0.018, 0.33, 0.055, 4], [0.092, 0.325, -0.035, 5], [-0.088, 0.325, -0.04, 3]].forEach(([x, y, dz, i]) => k.place({ at: [x, y - 0.012, z + dz], rot: [sin(i) * 0.4, i, cos(i * 2) * 0.45], scale: 0.105 }, () => CS.TRINKETS.egg(k, i, 12)));
    } },
    bat: { make(k) { const o = { color: '#17121f', rough: 0.6 }; straps(k, o); k.box(0.12, 0.18, 0.04, { at: [0, 0.32, -0.142], ...o, bevel: 0.018 }); k.slab([[-0.045, 0.02], [-0.03, 0.045], [-0.012, 0.022], [0, 0.03], [0.012, 0.022], [0.03, 0.045], [0.045, 0.02], [0.02, -0.03], [0, -0.042], [-0.02, -0.03]], 0.012, { at: [0, 0.335, -0.166], rot: [0, PI, 0], color: '#a24bff', glow: 1.1 }); }, parts: [1, -1].map((s) => flap(s, (k, d) => leather(k, d, { color: '#35214f', rough: 0.6 }, { color: '#120d18', rough: 0.5 }), 1.6, [0.05, 0.33, -0.17])) },
    /* It is nearly bursting. */
    sack: { make(k) {
      const cloth = { color: '#a8171f', rough: 0.95 }, z = -0.27; straps(k, { color: '#6b4a2a', rough: 0.9 });
      k.loft([[0.0, 0.06, 0.05], [0.02, 0.135, 0.105], [0.12, 0.175, 0.145], [0.25, 0.168, 0.142, 0.004], [0.36, 0.12, 0.1, 0.01, 0.012], [0.415, 0.078, 0.068, 0.014, 0.02], [0.44, 0.075, 0.066, 0.014, 0.02], [0.49, 0.115, 0.095, 0.014, 0.02], [0.5, 0.108, 0.09, 0.014, 0.02]], { seg: 26, at: [0, 0, z], ...cloth, paint: (x, y, zz) => ({ dim: 0.8 + 0.28 * abs(sin(Math.atan2(x, zz) * 6.5 + sin(y * 20))) }) });
      const p = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU; p.push([0.014 + sin(a) * 0.081, 0.428, z + 0.02 + cos(a) * 0.072]); } k.tube(p, 0.0105, { ...GOLD, seg: 7 }); k.tube([[0.03, 0.43, z - 0.055], [0.05, 0.36, z - 0.11], [0.045, 0.3, z - 0.135]], 0.007, { ...GOLD, seg: 6 }); k.ball(0.015, { at: [0.045, 0.295, z - 0.137], ...GOLD, seg: 9, rows: 6 });
      k.place({ at: [-0.03, 0.455, z + 0.01], rot: [0.1, 0.5, 0.25], scale: 0.155 }, () => CS.TRINKETS.present(k, 1)); k.place({ at: [0.06, 0.46, z + 0.035], rot: [-0.1, 0.2, -0.3], scale: 0.14 }, () => CS.TRINKETS.present(k, 2)); k.place({ at: [0.035, 0.45, z - 0.03], rot: [-0.25, -0.6, -0.12], scale: 0.17 }, () => CS.TRINKETS.cane(k));
    } },
  });

  /* Splashes of colour on white: the shirt you wear when everybody throws powder. */
  CS.powdered = (x, y, z) => { const n = [0, 1, 2, 3, 4, 5].map((i) => sin(x * (17 + i * 3) + i * 2.1) * sin(y * (15 + i * 2.3) + i * 4.4 + z * 6) * 0.6 + sin(z * (21 - i) + y * 9 + i * 1.3) * 0.5); const i = n.indexOf(max(...n)); return n[i] > 0.42 ? { color: POWDER[i], glow: 0.06 } : { color: '#f4f1ea' }; };
  CS.garland = (k) => on(k, 'spine', () => { for (let i = 0; i < 25; i++) { const u = (i / 24) * 2 - 1, a = u * PI * 0.93, front = (cos(a) + 1) / 2, x = sin(a) * 0.112, y = 0.485 - front ** 1.5 * 0.24, z = -0.06 + front * 0.238 - (1 - front) * 0.01; k.ball([0.027, 0.024, 0.027], { at: [x, y, z], color: i % 2 ? '#ff8a00' : '#ffc400', rough: 0.95, seg: 10, rows: 6 }); } });

  /* Santa: a belly, a beard and a very good mood. */
  CS.SUITS[29] = { bump: 0.3, tall: 2.02, hat: { at: [0, 0.075, -0.01], scale: 1.2 }, back: -0.075, make() {
    const k = new CS.Sculpt(), red = { color: '#c4161f', rough: 0.9 }, boot = { color: '#1a1714', rough: 0.35 };
    figure(k, { top: red, low: red, arm: red, glove: { color: '#1a1714', rough: 0.6 }, boot, fat: 1.13 });
    /* Fur in little balls. ring: list of places. */
    const fur = (n, r, at, w = 0.029) => { for (let i = 0; i < n; i++) { const [x, y, z] = at((i / n) * TAU); k.ball([w, w * 1.05, w], { at: [x, y + sin(i * 2.7) * 0.003, z], ...FUR, dim: 0.93 + (i % 3) * 0.035, seg: 8, rows: 6 }); } };
    on(k, 'spine', () => {
      k.ball([0.182, 0.165, 0.15], { at: [0, 0.09, 0.05], ...red, seg: 24, rows: 14 });
      k.loft([[-0.022, 0.2, 0.152, 0, 0.008], [0.032, 0.204, 0.158, 0, 0.012]], { seg: 28, open: true, ...boot }); k.box(0.085, 0.07, 0.016, { at: [0, 0.006, 0.172], ...GOLD, bevel: 0.008 }); k.box(0.05, 0.036, 0.02, { at: [0, 0.006, 0.1735], ...boot, bevel: 0.004 });
      for (let i = 0; i < 9; i++) k.ball([0.029, 0.027, 0.022], { at: [sin(i * 2) * 0.002, 0.075 + i * 0.043, 0.198 - max(0, i - 1) * 0.0095 - (i > 5 ? (i - 5) * 0.006 : 0)], ...FUR, dim: 0.94 + (i % 2) * 0.04, seg: 9, rows: 6 });
      fur(16, 0, (a) => [sin(a) * 0.105, 0.487 - cos(a) * 0.012, cos(a) * 0.097 - 0.004], 0.031);
    });
    on(k, 'hips', () => fur(22, 0, (a) => [sin(a) * 0.187, -0.06, cos(a) * 0.137 + 0.004]));
    on(k, 'head', () => {
      face(k); capOf(k, 0.94);
      /* The beard and the moustache. */
      const curls = { ...FUR, seg: 10, rows: 7 }; for (let i = 0; i < 26; i++) { const row = i < 9 ? 0 : i < 17 ? 1 : i < 23 ? 2 : 3, n = [9, 8, 6, 3][row], j = i - [0, 9, 17, 23][row], u = n > 1 ? (j / (n - 1)) * 2 - 1 : 0, w = [0.083, 0.073, 0.053, 0.026][row]; k.ball([0.029, 0.032, 0.025], { at: [u * w, 0.062 - row * 0.043 + u * u * [0.052, 0.034, 0.016, 0.004][row], 0.088 - u * u * 0.062 + (row ? 0.012 : 0)], ...curls, dim: 0.92 + (i % 3) * 0.04 }); }
      for (const s of [1, -1]) { k.ball([0.033, 0.0135, 0.015], { at: [s * 0.027, 0.079, 0.108], rot: [0, s * 0.35, -s * 0.28], ...curls }); k.ball([0.02, 0.0068, 0.008], { at: [s * 0.034, 0.158, 0.0975], rot: [0, s * 0.2, s * 0.12], ...curls }); k.ball([0.0165, 0.0125, 0.008], { at: [s * 0.05, 0.102, 0.089], color: '#e58a78', rough: 0.7, seg: 10, rows: 6 }); }
      k.ball(0.0155, { at: [0, 0.1, 0.114], color: '#d97a62', rough: 0.55, seg: 10, rows: 7 });
    });
    for (const [s] of SIDES) { on(k, 'fore' + s, () => fur(11, 0, (a) => [sin(a) * 0.049, -0.222, cos(a) * 0.051], 0.024)); on(k, 'shin' + s, () => { fur(13, 0, (a) => [sin(a) * 0.069, -0.238, cos(a) * 0.075], 0.026); k.loft([[-0.476, 0.056, 0.134, 0, 0.052], [-0.455, 0.056, 0.134, 0, 0.052]], { ...boot, dim: 0.6, square: 2.6, seg: 16 }); }); }
    return k;
  } };

  /* ================= bats =================
     A flat body and two wings that beat. One draw for all of them. */
  let skin = null;
  const batStuff = () => skin || (skin = CS.fogged(new T.MeshBasicMaterial({ color: '#0c0a12', side: T.DoubleSide })));
  class Bats {
    constructor(most, tone = '#0b0911') {
      const w = [[0.06, 0.03], [0.3, 0.17], [0.62, 0.13], [0.95, 0.0], [0.72, -0.05], [0.6, -0.16], [0.42, -0.07], [0.27, -0.17], [0.13, -0.08], [0.05, -0.12]], p = [], t = [], side = [];
      const poly = (list, s) => { const b = p.length / 3; list.forEach(([x, z]) => { p.push(x * s, 0, z); side.push(s); }); for (let i = 1; i < list.length - 1; i++) t.push(b, b + i, b + i + 1); };
      poly(w, 1); poly(w, -1); const b = p.length / 3; for (const [x, z] of [[0, 0.21], [0.045, 0.25], [0.05, 0.12], [0.055, -0.08], [0, -0.2], [-0.055, -0.08], [-0.05, 0.12], [-0.045, 0.25]]) { p.push(x, 0.012, z); side.push(0); } for (let i = 1; i < 7; i++) t.push(b, b + i, b + i + 1);
      const g = new T.InstancedBufferGeometry(), at = (name, n) => { const a = new T.InstancedBufferAttribute(new Float32Array(most * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(t); this.pos = at('aPos', 4); this.turn = at('aTurn', 3); this.most = most; this.n = 0;
      const m = new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...CS.shared, tint: { value: new T.Color(tone) } },
        vertexShader: '#include <common>\n#include <fog_pars_vertex>\nattribute vec4 aPos; attribute vec3 aTurn;\nvoid main() { vec3 q = position; float f = sin(aTurn.y), a = abs(q.x); q.y += a * f * 0.75; q.x *= 1.0 - 0.28 * abs(f); q.y -= f * 0.1; q *= aPos.w; float c = cos(aTurn.z), s = sin(aTurn.z); q = vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z); c = cos(aTurn.x); s = sin(aTurn.x); q = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s) + aPos.xyz; vec4 mvPosition = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: 'uniform vec3 tint;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() { gl_FragColor = vec4(tint, 1.0);\n#include <fog_fragment>\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
      this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false;
    }
    start() { this.n = 0; }
    /* yaw: which way it flies, beat: where its wings are, roll: how much it leans. */
    bat(x, y, z, size, yaw, beat, roll = 0) { if (this.n >= this.most) return; const i = this.n++, p = this.pos.array, t = this.turn.array; p[i * 4] = x; p[i * 4 + 1] = y; p[i * 4 + 2] = z; p[i * 4 + 3] = size; t[i * 3] = yaw; t[i * 3 + 1] = beat; t[i * 3 + 2] = roll; }
    done() { this.mesh.geometry.instanceCount = this.n; this.pos.needsUpdate = this.turn.needsUpdate = true; this.mesh.visible = this.n > 0; }
    dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
  }
  CS.Bats = Bats;

  /* ================= win effects ================= */
  const rgb = (hex, k = 1) => { const c = new T.Color(hex); return [c.r * k, c.g * k, c.b * k]; }, CELL = CS.WIN_CELL;
  let boxes = null;
  CS.TREATS = {
    /* Colours everywhere. */
    powder(show, x, y, z, say) {
      const { fx } = show, mid = y + 1.1; say('poof', { vol: 1 }); say('twinkle', { vol: 0.5 });
      POWDER.forEach((h, i) => show.later(i * 0.07, () => { const c = rgb(h), a = i * 2.4; fx.puff(x + sin(a) * 0.35, mid + (i % 3) * 0.3 - 0.2, z + cos(a) * 0.35, [sin(a) * 1.6, 1.2, cos(a) * 1.6], 9, c, 0.62, 0.8, 0.9); for (let j = 0; j < Math.round(12 * show.many); j++) show.paper(x, mid, z, c, rand(2, 5.4), 1.9, rand(0.03, 0.06), CELL.dot); if (i % 2) say('poof', { vol: 0.45, rate: 1.2 + i * 0.1 }); }));
    },
    /* They come out of the ground, go round and are gone. */
    bats(show, x, y, z, say) {
      say('whirl', { vol: 0.7, rate: 1.5 }); say('snarl', { vol: 0.4, rate: 1.7 }); const n = Math.round(clamp(16 * show.many, 7, 16)), flock = new Bats(n, '#6a35b8'), seed = Array.from({ length: n }, () => [rand(0, TAU), rand(0.7, 1.3), rand(0.35, 0.62), rand(15, 24)]); show.fx.scene.add(flock.mesh);
      show.fx.puff(x, y + 0.6, z, [0, 0.8, 0], 10, [0.09, 0.03, 0.15], 0.7, 0.7); show.glow.add({ x, y: y + 1, z, size: 2.6, life: 0.8, r: 0.7, g: 0.12, b: 1.5, a: 0.7, cell: CELL.glow });
      show.during(2, (k, dt, j) => { flock.start(); seed.forEach(([a, w, s, f], i) => { const t = k * 2, turn = a + t * 4.4 * w, r = 0.35 + t * 0.95 * w + k * k * 1.6, up = y + 0.5 + t * 1.5 * w + sin(t * 5 + i) * 0.2; flock.bat(x + sin(turn) * r, up, z + cos(turn) * r, s * min(1, k * 7) * (1 - max(0, k - 0.82) * 5.5), turn + PI / 2 - 0.35, t * f, 0.35); }); flock.done(); if (k >= 1) flock.dispose(); });
    },
    /* A little pot on the ground that throws up light. */
    lamps(show, x, y, z, say) {
      say('whistle', { vol: 0.5, rate: 0.8 }); say('twinkle', { vol: 0.8 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; show.during(2.3, (k) => { const q = min(1, k * 8, (1 - k) * 6), f = 0.85 + rand(-0.12, 0.12); show.glow.add({ x: x + sin(a) * 1.05, y: y + 0.12, z: z + cos(a) * 1.05, size: 0.5 * q * f, r: 2.2, g: 1, b: 0.2, life: 0, cell: CELL.glow }); show.glow.add({ x: x + sin(a) * 1.05, y: y + 0.14, z: z + cos(a) * 1.05, size: 0.14 * q, r: 2.6, g: 2, b: 1, life: 0, cell: CELL.dot }); }, i * 0.05); }
      show.during(1.9, (k, dt) => { const n = 190 * dt * show.many * (1 - k * 0.5); for (let i = 0; i < n || Math.random() < n - i; i++) { const a = rand(0, TAU), v = rand(0.25, 1.25), c = any([[2.3, 1.5, 0.45], [2.4, 1.1, 0.2], [2.2, 2, 1.3]]); show.glow.add({ x, y: y + 0.25, z, vx: sin(a) * v, vy: rand(5.2, 7.6) * (1 - k * 0.35), vz: cos(a) * v, fall: 8.5, life: rand(0.9, 1.45), size: 0.08, streak: 0.05, r: c[0], g: c[1], b: c[2], cell: CELL.dot, spark: Math.random() < 0.4 ? rand(14, 26) : 0 }); if (i > 12) break; } show.glow.add({ x, y: y + 0.5, z, size: 2.4 * (1 - k * 0.4), life: 0, r: 1.4, g: 0.8, b: 0.2, a: 0.35, cell: CELL.glow }); });
      show.later(0.5, () => say('twinkle', { vol: 0.5, rate: 1.2 }));
    },
    /* A present drops down, shakes, and bursts open. */
    gifts(show, x, y, z, say) {
      const { fx } = show; boxes = boxes || (() => { const k = new CS.Sculpt(); CS.TRINKETS.present(k, 0); return { geo: k.geometry(), stuff: CS.surface({ scale: 3, bump: 0.3 }) }; })();
      const m = new T.Mesh(boxes.geo, boxes.stuff); m.castShadow = true; m.position.set(x, y + 1.6, z); fx.scene.add(m);
      show.during(0.85, (k) => { const down = min(1, k / 0.32), hop = k < 0.32 ? 0 : abs(sin((k - 0.32) * 18)) * 0.16 * (1 - k); m.position.y = y + 1.7 * (1 - down * down) + hop; m.rotation.set(0, k * 1.5, k > 0.32 ? sin(k * 60) * 0.12 : 0); m.scale.setScalar(k < 0.32 ? 0.95 : 0.95 + (k - 0.32) * 0.5); if (k >= 1) fx.scene.remove(m); });
      show.later(0.27, () => say('thud', { vol: 0.9 }));
      show.later(0.85, () => { say('popper', { vol: 1 }); say('coin', { vol: 0.6 }); for (let i = 0; i < Math.round(46 * show.many); i++) show.paper(x, y + 0.7, z, any([[0.85, 0.03, 0.06], [0.03, 0.42, 0.1], [0.95, 0.9, 0.8], [1, 0.55, 0.05]]), rand(2.4, 6), 2.4); for (let i = 0; i < Math.round(12 * show.many); i++) { const a = rand(0, TAU); show.solid.add({ x, y: y + 0.7, z, vx: sin(a) * rand(0.6, 2), vy: rand(3.4, 6), vz: cos(a) * rand(0.6, 2), fall: 7, life: rand(1.4, 2.1), size: 0.24, r: 1, g: 0.62, b: 0.06, cell: CELL.star, spin: rand(-0.2, 0.2), fade: 0.3 }); } show.glow.add({ x, y: y + 0.8, z, size: 0.8, grow: 10, life: 0.2, r: 2.2, g: 1.7, b: 1, cell: CELL.glow }); });
    },
  };
})();
