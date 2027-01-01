/* Camera Shooter - the big ones of the places in lands3.js: the Butler of the upside-down house, who serves dinner from far away,
   and Professor Tock of the time machine, who remembers where you were. The same bones and the same places to hit as the others. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp } = CS, { build, core, SIDES } = CS.bigKit, { cloth } = CS.yard, TAU = Math.PI * 2, { sin, cos, abs, PI, max, min } = Math, rand = (a, b) => a + Math.random() * (b - a);
  const GOLD = { color: '#e0ac3a', rough: 0.25, metal: 0.95, wear: 0.1 }, BRASS = { color: '#c8903a', rough: 0.3, metal: 0.9, wear: 0.15 }, SILVER = { color: '#dfe4e8', rough: 0.12, metal: 0.9 }, INK = { color: '#15161a', rough: 0.3 }, WHITE = { color: '#f6f3ea', rough: 0.6 }, CHINA = { color: '#fbfaf4', rough: 0.08 }, X90 = [PI / 2, 0, 0];
  const band = (k, y, x, z, o, h = 0.03, dx = 0, seg = 18) => k.loft([[y - h, x, z, dx], [y + h, x, z, dx]], { seg, square: 2.3, open: true, ...o });
  const hoop = (k, at, R, w, o, rot = [0, 0, 0], n = 24) => k.place({ at, rot }, () => k.tube(Array.from({ length: n + 1 }, (_, i) => [sin((i / n) * TAU) * R, cos((i / n) * TAU) * R, 0]), w, { seg: 6, ...o }));
  const plate = (k, at, R = 0.2, rot = [0, 0, 0], c = '#3f7fd8') => k.place({ at, rot }, () => { k.loft([[0, R * 0.45, R * 0.45], [0.012, R * 0.6, R * 0.6], [0.035, R, R], [0.045, R, R], [0.03, R * 0.62, R * 0.62]], { seg: 24, ...CHINA }); k.tube(Array.from({ length: 25 }, (_, i) => [sin((i / 24) * TAU) * R * 0.95, 0.045, cos((i / 24) * TAU) * R * 0.95]), R * 0.035, { color: c, seg: 4 }); });
  const gear = (k, at, R, w, o, rot = [0, 0, 0], n = 10) => k.place({ at, rot }, () => { k.can(R, R, w, { rot: X90, seg: 20, ...o }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.box(R * 0.3, R * 0.34, w, { at: [sin(a) * R * 1.1, cos(a) * R * 1.1, 0], rot: [0, 0, -a], bevel: 0.004, taper: [0.7, 1], ...o }); } k.can(R * 0.3, R * 0.3, w * 1.6, { rot: X90, seg: 10, ...INK }); });

  /* ---------- the Butler of the upside-down house ---------- */
  function butler() {
    const coat = { color: '#22222c', rough: 0.55, paint: (x, y, z) => ({ dim: 0.9 + 0.22 * sin(x * 9 + z * 7) * sin(y * 6) }) }, pale = { color: '#b9b4dc', rough: 0.6, glow: 0.1, paint: (x, y, z) => ({ dim: 0.9 + 0.12 * sin(x * 24) * sin(y * 20 + z * 16) }) }, vest = { color: '#8a2434', rough: 0.45, paint: (x, y) => ({ dim: 0.9 + 0.14 * sin((x + y) * 60) * sin((x - y) * 60) }) }, flame = { color: '#9fe0ff', glow: 3 }, hair = { color: '#3a3648', rough: 0.35 };
    const { k, part } = build({ main: coat, low: { color: '#2c2c38', rough: 0.8, paint: (x) => ({ dim: 0.85 + 0.25 * max(0, sin(x * 70)) }) }, foot: { ...INK, rough: 0.12 }, hand: WHITE, seg: 20, wide: 1.0, thick: 0.96 });
    const candle = (at, h, rot) => k.place({ at, rot }, () => { k.can(0.07, 0.05, 0.05, { seg: 14, ...SILVER }); k.can(0.036, 0.034, h, { at: [0, h / 2, 0], seg: 10, color: '#f6efd8', rough: 0.5 }); k.ball([0.022, 0.03, 0.02], { at: [0.03, h * 0.7, 0.01], color: '#f6efd8', seg: 7, rows: 5 }); k.loft([[h, 0.012, 0.012], [h + 0.05, 0.034, 0.034], [h + 0.15, 0.002, 0.002]], { seg: 8, ...flame }); });
    part('hips', () => {
      /* Two long tails at the back. */
      for (const s of [1, -1]) cloth(k, 8, 7, (u, v) => { const a = PI + s * (0.06 + u * (1.25 - v * 0.55)), R = 0.36 + v * 0.14; return [sin(a) * R, 0.14 - v * (0.95 - u * 0.18), cos(a) * R * 0.85 - v * 0.04]; }, { ...coat, paint: (x, y) => ({ color: y < -0.66 ? '#2f2f3d' : '#22222c', dim: 0.9 }) });
      k.loft([[0.02, 0.35, 0.275], [0.12, 0.36, 0.285]], { seg: 20, square: 2.3, color: '#8a2434', rough: 0.3 }); k.tube([[0.2, 0.06, 0.28], [0.14, -0.06, 0.31], [0.02, -0.04, 0.32]], 0.01, { ...GOLD, seg: 5 }); k.can(0.045, 0.045, 0.016, { at: [0.02, -0.05, 0.325], rot: X90, seg: 16, ...GOLD });
    });
    part('spine', () => {
      k.loft([[0.06, 0.26, 0.17, 0, 0.16], [0.3, 0.3, 0.19, 0, 0.19], [0.52, 0.28, 0.17, 0, 0.18], [0.68, 0.16, 0.1, 0, 0.19]], { seg: 20, square: 2.4, ...vest });
      core(k, '#8ad8ff', SILVER, 0.14); for (const y of [0.66, 0.2, 0.1]) k.ball([0.02, 0.02, 0.012], { at: [0, y, 0.37 - abs(y - 0.3) * 0.08], ...GOLD, seg: 9, rows: 6 });
      for (const s of [1, -1]) { k.slab([[0, 0], [s * 0.19, 0.2], [s * 0.26, 0.02], [s * 0.13, -0.5]], 0.035, { at: [s * 0.13, 0.66, 0.3], rot: [-0.06, s * 0.34, 0], bevel: 0.01, ...coat, dim: 1.5 }); k.ball([0.19, 0.11, 0.19], { at: [s * 0.45, 0.72, -0.02], ...coat, seg: 14, rows: 9 }); candle([s * 0.43, 0.82, -0.05], 0.24 + (s > 0 ? 0.06 : 0), [-0.08, 0, s * -0.12]); }
      /* A white front with a bow tie, and a high collar. */
      k.slab([[-0.11, 0.1], [0.11, 0.1], [0.06, -0.12], [-0.06, -0.12]], 0.03, { at: [0, 0.74, 0.27], rot: [-0.35, 0, 0], bevel: 0.01, ...WHITE }); k.loft([[0.8, 0.15, 0.15, 0, 0.05], [0.9, 0.135, 0.135, 0, 0.055]], { seg: 20, open: true, ...WHITE }); for (const s of [1, -1]) k.loft([[0, 0.026, 0.022], [0.06, 0.05, 0.03], [0.14, 0.07, 0.034], [0.16, 0.06, 0.02]], { at: [s * 0.012, 0.82, 0.215], rot: [0, 0, s * -PI / 2], seg: 12, square: 2.6, ...INK, rough: 0.5 }); k.ball([0.028, 0.03, 0.03], { at: [0, 0.82, 0.222], ...INK, rough: 0.5, seg: 9, rows: 6 });
      k.slab([[-0.05, 0], [0.05, 0], [0.04, 0.1], [-0.05, 0.08]], 0.014, { at: [-0.3, 0.56, 0.34], rot: [-0.05, -0.4, 0.06], bevel: 0.004, ...WHITE });
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      /* A long, thin and very polite face. */
      k.loft([[-0.13, 0.05, 0.06, 0, 0.0], [-0.06, 0.078, 0.092, 0, 0.004], [0.03, 0.094, 0.11], [0.12, 0.1, 0.116, 0, -0.006], [0.2, 0.084, 0.098, 0, -0.012], [0.245, 0.03, 0.04, 0, -0.016]], { seg: 24, ...pale });
      k.loft([[0.02, 0.02, 0.024, 0, 0.118], [0.05, 0.018, 0.03, 0, 0.118], [0.1, 0.012, 0.012, 0, 0.116]], { seg: 10, ...pale, dim: 1.08 }); for (const s of [1, -1]) { k.ball([0.018, 0.038, 0.024], { at: [s * 0.098, 0.06, -0.004], ...pale, seg: 9, rows: 6 }); k.tube([[s * 0.03, 0.135, 0.108], [s * 0.056, 0.15, 0.1], [s * 0.084, 0.13, 0.076]], [0.006, 0.01, 0.004], { ...hair, seg: 5 }); k.ball([0.016, 0.012, 0.008], { at: [s * 0.045, 0.096, 0.109], color: '#1a1624', seg: 9, rows: 6 }); k.ball(0.0075, { at: [s * 0.045, 0.096, 0.117], color: '#a8ecff', glow: 3, seg: 7, rows: 5 });
        k.loft([[-0.02, 0.014, 0.03, 0, 0], [0.05, 0.02, 0.05, 0, -0.01], [0.13, 0.016, 0.045, 0, -0.015]], { at: [s * 0.094, 0.06, -0.03], seg: 9, ...hair });
        /* His moustache goes up at both ends, always. */
        k.tube([[0, 0.014, 0.126], [s * 0.035, 0.006, 0.122], [s * 0.075, 0.012, 0.1], [s * 0.1, 0.036, 0.088], [s * 0.094, 0.055, 0.092]], [0.013, 0.014, 0.01, 0.006, 0.002], { ...hair, seg: 7 }); }
      k.loft([[0.17, 0.09, 0.1, 0, -0.018], [0.22, 0.062, 0.078, 0, -0.02], [0.25, 0.028, 0.04, 0, -0.022]], { seg: 20, ...hair }); k.tube([[0, 0.215, 0.07], [0.004, 0.245, 0.02], [0, 0.24, -0.05]], 0.004, { ...pale, seg: 4 });
      /* The glass over one eye. */
      hoop(k, [-0.047, 0.094, 0.122], 0.03, 0.0045, GOLD); k.can(0.028, 0.028, 0.003, { at: [-0.047, 0.094, 0.121], rot: X90, seg: 18, color: '#cdeeff', glow: 0.7, rough: 0.03 }); k.tube([[-0.075, 0.084, 0.118], [-0.1, 0.0, 0.09], [-0.085, -0.09, 0.08], [-0.05, -0.14, 0.12]], 0.0025, { ...GOLD, seg: 4 });
    }));
    part('jaw', () => { k.loft([[-0.12, 0.028, 0.03, 0, 0.09], [-0.07, 0.06, 0.06, 0, 0.066], [0.0, 0.086, 0.1, 0, 0.03]], { seg: 16, ...pale }); k.tube([[-0.04, -0.018, 0.122], [0, -0.024, 0.13], [0.04, -0.018, 0.122]], 0.006, { color: '#5a4a7a', seg: 5 }); k.loft([[-0.16, 0.006, 0.006, 0, 0.11], [-0.1, 0.02, 0.018, 0, 0.1]], { seg: 8, ...hair }); });
    for (const [s, d] of SIDES) {
      part('fore' + s, () => { k.loft([[-0.44, 0.122, 0.128], [-0.36, 0.13, 0.136], [-0.34, 0.12, 0.126]], { seg: 16, ...WHITE }); k.ball(0.018, { at: [d * 0.12, -0.4, 0.05], ...GOLD, seg: 8, rows: 5 }); });
      part('shin' + s, () => k.box(0.2, 0.06, 0.18, { at: [0, -0.37, 0.1], bevel: 0.02, ...WHITE }));
    }
    /* On one hand: a silver tray with a lid. On the other: more plates than anybody needs. */
    part('foreL', () => { k.place({ at: [0, -0.68, 0.05], rot: [PI, 0, 0] }, () => { k.loft([[-0.02, 0.3, 0.3], [0.0, 0.38, 0.38], [0.03, 0.4, 0.4], [0.03, 0.37, 0.37], [0.012, 0.35, 0.35]], { seg: 30, ...SILVER }); k.loft([[0.03, 0.3, 0.3], [0.14, 0.28, 0.28], [0.25, 0.17, 0.17], [0.3, 0.03, 0.03]], { seg: 28, ...SILVER }); k.ball(0.04, { at: [0, 0.33, 0], ...GOLD, seg: 11, rows: 7 }); hoop(k, [0, 0.055, 0], 0.305, 0.01, GOLD, X90, 30); }); k.box(0.26, 0.34, 0.03, { at: [0.02, -0.22, 0.17], rot: [0.06, 0, 0.04], bevel: 0.01, ...WHITE }); k.box(0.262, 0.025, 0.034, { at: [0.025, -0.34, 0.178], rot: [0.06, 0, 0.04], bevel: 0.004, color: '#8a2434' }); });
    part('foreR', () => { for (let i = 0; i < 6; i++) plate(k, [sin(i * 2.1) * 0.012, -0.72 - i * 0.032, 0.05 + cos(i * 1.7) * 0.012], 0.23, [PI, 0, 0], ['#3f7fd8', '#d8a43a', '#c83a4a'][i % 3]); });
    return k;
  }

  /* ---------- Professor Tock of the time machine ---------- */
  function tock() {
    const tweed = { color: '#6a4a30', rough: 1, paint: (x, y, z) => { const a = Math.atan2(x, z) * 9, q = abs(sin(a)) < 0.09 || abs(sin(y * 24)) < 0.1; return { color: q ? '#c8a050' : '#6a4a30', dim: 0.84 + 0.16 * sin(x * 50 + y * 60) }; } }, velvet = { color: '#1f5a58', rough: 0.7 }, face = { color: '#fff4d6', glow: 0.55, rough: 0.35 }, hair = { color: '#f2f2f4', rough: 0.95 }, time = { color: '#ffb52e', glow: 2.4, rough: 0.1 };
    const { k, part } = build({ main: tweed, low: { color: '#3a342e', rough: 0.95 }, foot: { color: '#5a3018', rough: 0.25 }, hand: { color: '#c8a888', rough: 0.7 }, seg: 20, wide: 1.06 });
    part('hips', () => { cloth(k, 26, 6, (u, v) => { const a = 0.42 + u * (TAU - 0.84), R = 0.37 + v * 0.16 + sin(u * 50) * 0.016 * v; return [sin(a) * R, 0.12 - v * 0.8, cos(a) * R * 0.85]; }, { ...tweed }); k.loft([[0.0, 0.37, 0.285], [0.1, 0.375, 0.29]], { seg: 20, square: 2.3, color: '#4a2a18', rough: 0.45 }); k.box(0.16, 0.13, 0.04, { at: [0, 0.05, 0.29], bevel: 0.02, ...BRASS }); for (const [x, z, a] of [[0.33, 0.14, 1.1], [-0.33, 0.14, -1.1]]) { k.place({ at: [x, -0.04, z], rot: [0, a, 0] }, () => { k.can(0.045, 0.045, 0.2, { seg: 12, color: '#ffd9a0', glow: 0.35, rough: 0.1 }); k.loft([[-0.09, 0.04, 0.04], [0, 0.006, 0.006], [0.09, 0.04, 0.04]], { seg: 12, color: '#ffb52e', glow: 1.4 }); for (const y of [-0.1, 0.1]) k.can(0.056, 0.056, 0.02, { at: [0, y, 0], seg: 12, ...BRASS }); }); } });
    part('spine', () => {
      k.loft([[0.06, 0.28, 0.17, 0, 0.16], [0.3, 0.32, 0.19, 0, 0.19], [0.52, 0.3, 0.17, 0, 0.18], [0.7, 0.16, 0.1, 0, 0.18]], { seg: 20, square: 2.4, ...velvet });
      /* A pocket watch as big as a plate: that is where he keeps his time. */
      core(k, '#ffb52e', BRASS, 0.15); hoop(k, [0, 0.42, 0.44], 0.175, 0.02, GOLD, [0, 0, 0], 28); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.box(0.012, i % 3 ? 0.022 : 0.04, 0.01, { at: [sin(a) * 0.172, 0.42 + cos(a) * 0.172, 0.462], rot: [0, 0, -a], bevel: 0.002, ...INK }); } k.tube([[0, 0.42, 0.515], [0.05, 0.52, 0.5]], 0.01, { ...INK, seg: 4 }); k.tube([[0, 0.42, 0.515], [-0.09, 0.4, 0.5]], 0.012, { ...INK, seg: 4 }); k.can(0.03, 0.03, 0.05, { at: [0, 0.625, 0.42], seg: 10, ...GOLD }); k.tube([[0, 0.65, 0.42], [0.16, 0.6, 0.4], [0.3, 0.46, 0.36]], 0.012, { ...GOLD, seg: 5 });
      for (const s of [1, -1]) { k.slab([[0, 0], [s * 0.18, 0.18], [s * 0.25, 0.0], [s * 0.1, -0.42]], 0.035, { at: [s * 0.15, 0.66, 0.29], rot: [-0.08, s * 0.34, 0], bevel: 0.01, color: '#4a3220', rough: 0.9 }); gear(k, [s * 0.47, 0.74, -0.02], 0.13, 0.05, BRASS, [0, PI / 2, 0], 11); gear(k, [s * 0.5, 0.74, 0.14], 0.07, 0.04, GOLD, [0, PI / 2, 0.2], 8); }
      for (const s of [1, -1]) k.loft([[0, 0.02, 0.02], [0.1, 0.055, 0.03], [0.14, 0.05, 0.02]], { at: [s * 0.01, 0.8, 0.24], rot: [0, 0, s * -PI / 2], seg: 10, color: '#c83a2a', rough: 0.6 });
      /* A cuckoo clock on his back, and the bird looks out. */
      k.place({ at: [0, 0.42, -0.4], rot: [0, PI, 0] }, () => { k.box(0.52, 0.5, 0.2, { bevel: 0.02, color: '#7a4a28', rough: 0.8 }); for (const s of [1, -1]) k.box(0.42, 0.05, 0.3, { at: [s * 0.16, 0.33, 0], rot: [0, 0, s * -0.72], bevel: 0.01, color: '#4a7a3a', rough: 0.8 }); k.can(0.15, 0.15, 0.02, { at: [0, -0.04, 0.11], rot: X90, seg: 22, ...face }); hoop(k, [0, -0.04, 0.12], 0.155, 0.012, GOLD); k.tube([[0, -0.04, 0.13], [0.06, 0.03, 0.13]], 0.007, { ...INK, seg: 4 }); k.tube([[0, -0.04, 0.13], [0, 0.09, 0.13]], 0.005, { ...INK, seg: 4 }); k.box(0.13, 0.12, 0.04, { at: [0, 0.2, 0.09], bevel: 0.01, ...INK }); k.ball([0.04, 0.045, 0.06], { at: [0, 0.2, 0.16], color: '#3f9ad8', rough: 0.5, seg: 10, rows: 7 }); k.loft([[0, 0.012, 0.012], [0.05, 0.001, 0.001]], { at: [0, 0.2, 0.21], rot: X90, seg: 6, ...time }); for (const [x, y] of [[-0.1, -0.5], [0.1, -0.42]]) { k.tube([[x, -0.25, 0], [x, y, 0]], 0.006, { ...BRASS, seg: 4 }); k.loft([[y - 0.12, 0.01, 0.01], [y - 0.07, 0.035, 0.035], [y, 0.02, 0.02]], { at: [x, 0, 0], seg: 9, color: '#5a3a20' }); } });
    });
    /* His head is a clock, and it is always twenty past eight: his hands are his moustache. */
    part('head', () => k.place({ scale: 1.34 }, () => {
      k.can(0.155, 0.155, 0.16, { at: [0, 0.07, 0], rot: X90, seg: 32, ...BRASS }); hoop(k, [0, 0.07, 0.082], 0.15, 0.016, GOLD, [0, 0, 0], 32); k.can(0.142, 0.142, 0.01, { at: [0, 0.07, 0.083], rot: X90, seg: 32, ...face }); k.can(0.05, 0.06, 0.1, { at: [0, -0.1, -0.01], seg: 14, ...BRASS });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (i === 10 || i === 2) continue; k.box(0.008, i % 3 ? 0.014 : 0.026, 0.005, { at: [sin(a) * 0.124, 0.07 + cos(a) * 0.124, 0.09], rot: [0, 0, -a], bevel: 0.001, ...INK }); }
      for (const s of [1, -1]) { k.ball([0.032, 0.036, 0.014], { at: [s * 0.055, 0.112, 0.09], color: '#1a120a', rough: 0.15, seg: 14, rows: 8 }); k.ball(0.016, { at: [s * 0.05, 0.11, 0.103], ...time, glow: 3, seg: 9, rows: 6 }); hoop(k, [s * 0.055, 0.112, 0.096], 0.036, 0.0055, INK, [0, 0, 0], 18); k.tube([[s * 0.025, 0.166, 0.092], [s * 0.06, 0.18, 0.09], [s * 0.1, 0.158, 0.085]], [0.006, 0.012, 0.004], { ...hair, seg: 6 });
        k.tube([[0, 0.062, 0.1], [s * 0.05, 0.05, 0.1], [s * 0.1, 0.02, 0.096], [s * (s > 0 ? 0.128 : 0.112), 0.004, 0.094]], [0.01, 0.014, 0.012, 0.002], { ...INK, seg: 7 });
        /* Two bells, and white hair that stands up between them. */
        k.place({ at: [s * 0.1, 0.215, 0], rot: [0, 0, s * -0.5] }, () => { k.loft([[0, 0.072, 0.072], [0.03, 0.062, 0.062], [0.055, 0.02, 0.02]], { seg: 18, ...GOLD }); k.ball(0.012, { at: [0, 0.06, 0], ...GOLD, seg: 7, rows: 5 }); }); for (let i = 0; i < 5; i++) { const y = 0.02 + i * 0.035; k.tube([[s * 0.15, y, -0.02], [s * (0.19 + (i % 2) * 0.025), y + 0.02, -0.03], [s * (0.24 - abs(i - 2) * 0.015), y + 0.05 + (i % 2) * 0.02, -0.045]], [0.022, 0.016, 0.003], { ...hair, seg: 6 }); } }
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.02; k.tube([[x, 0.215, -0.01], [x * 1.6, 0.26, 0.0], [x * 2.6, 0.3 - abs(i - 2) * 0.012, 0.02 - (i % 2) * 0.03]], [0.018, 0.013, 0.002], { ...hair, seg: 6 }); } k.ball([0.014, 0.014, 0.012], { at: [0, 0.07, 0.098], ...GOLD, seg: 10, rows: 6 });
    }));
    part('jaw', () => { k.loft([[-0.09, 0.05, 0.03, 0, 0.1], [-0.05, 0.085, 0.05, 0, 0.085], [-0.02, 0.1, 0.05, 0, 0.08]], { seg: 16, ...BRASS }); for (let i = -3; i <= 3; i++) k.box(0.018, 0.022, 0.01, { at: [i * 0.023, -0.012, 0.126 - abs(i) * 0.005], bevel: 0.003, color: '#fbf6e6', rough: 0.3 }); k.loft([[-0.19, 0.004, 0.004, 0, 0.12], [-0.12, 0.03, 0.02, 0, 0.11], [-0.07, 0.045, 0.02, 0, 0.1]], { seg: 9, ...hair }); });
    for (const [s, d] of SIDES) { part('fore' + s, () => { k.loft([[-0.44, 0.125, 0.13], [-0.35, 0.138, 0.144]], { seg: 16, ...velvet }); for (let i = 0; i < 3; i++) k.ball(0.014, { at: [d * 0.135, -0.38 + i * 0.03, 0.04], ...GOLD, seg: 7, rows: 5 }); }); part('arm' + s, () => k.ball([0.1, 0.1, 0.03], { at: [d * 0.04, -0.52, -0.1], color: '#4a3220', rough: 0.9, seg: 12, rows: 7 })); }
    /* A walking stick with a clock on top. */
    part('foreR', () => { k.can(0.022, 0.026, 1.02, { at: [0, -0.72, 0.1], rot: [0.2, 0, 0], seg: 9, color: '#3a2214', rough: 0.3 }); k.place({ at: [0, -0.26, 0.24], rot: [0.2, 0, 0] }, () => { k.can(0.075, 0.075, 0.05, { rot: X90, seg: 20, ...GOLD }); k.can(0.062, 0.062, 0.056, { rot: X90, seg: 20, ...face, glow: 1.2 }); k.ball(0.03, { at: [0, 0.09, 0], ...GOLD, seg: 9, rows: 6 }); }); });
    return k;
  }

  Object.assign(CS.BIG, { house: butler, times: tock });
  Object.assign(CS.GLOWS, { house: { eyes: [0.35, 0.85, 1.2], core: [0.3, 0.8, 1.15] }, times: { eyes: [1.2, 0.75, 0.15], core: [1.2, 0.65, 0.1] } });

  /* ================= what they do ================= */
  Object.assign((CS.THINGS = CS.THINGS || {}), { plate: (k) => plate(k, [0, -0.02, 0], 0.36) });
  Object.assign(CS.STANCE, {
    /* A bow first, and then one plate after the other, from far back. */
    plates(q, { a, on, f, o }) { const go = f.t >= o.at && f.t < o.till + 0.25, k = go ? ((f.t - o.at) % o.every) / o.every : 0, fling = go ? sin(min(1, k * 2.4) * PI) : 0; q.aR = lerp(q.aR, -0.5 - fling * 0.7, a * on); q.oR = lerp(q.oR, -1.2 + fling * 1.5, a * on); q.fR = lerp(q.fR, -1.1 + fling * 0.9, a * on); q.aL = lerp(q.aL, -0.35, a * on); q.fL = lerp(q.fL, -1.75, a * on); q.twist += (-0.5 + fling * 1.0) * a * on; q.bend += (go ? 0.05 : 0.45 * sin(min(1, f.t / o.at) * PI)) * on; q.jaw = 0.35 * fling; },
    /* He holds his stick up high, and winds the time with the other hand. */
    clocks(q, { a, on, f, t }) { q.aR = lerp(q.aR, -2.6 + sin(t * 2) * 0.08, a * on); q.fR = lerp(q.fR, -0.35, a * on); q.oR = lerp(q.oR, -0.25, a * on); q.aL = lerp(q.aL, -1.2 + sin(t * 9) * 0.3, a * on); q.oL = lerp(q.oL, 0.3 + cos(t * 9) * 0.3, a * on); q.fL = lerp(q.fL, -0.9, a * on); q.nod -= 0.15 * a * on; q.twist += sin(t * 4.5) * 0.12 * a * on; q.jaw = (0.3 + 0.3 * max(0, sin(f.t * 12))) * on; },
  });
  const V = CS.View.prototype, { bossTrick, update } = V;
  Object.assign(V, {
    /* The time machine: which time it is. When it changes, the big clock strikes. */
    update(dt, me, o) {
      const { world: w, game: g } = this;
      if (w && w.turnTime && g) { const e = CS.eraOf(g), fresh = w.seenGame !== g || g.reel; if (w.era !== e || fresh) { w.turnTime(e, fresh || w.seenGame === undefined); if (!fresh) { this.sound.play('gong', { vol: 1.5 }); this.sound.play('holeout', { vol: 0.6, rate: 0.8 }); this.fx.shakeAt && me && this.fx.shakeAt(me.x, me.z, 0.5); if (CS.app && CS.app.view === this && CS.app.playing) CS.app.hud.tip(CS.ERA_SIGNS[e], 2.6); } w.seenGame = g; } }
      update.call(this, dt, me, o);
    },
    bossTrick(f, q, game, dt) {
      bossTrick.call(this, f, q, game, dt);
      const { fx } = this, h = clamp(f.t / q.at, 0, 1);
      if (f.trick === 'plates' && f.t < q.at) { this.trickTip(f, 'Plates! Slip through the gaps'); for (let i = -2; i <= 2; i++) { const a = f.yaw + i * 0.26; for (let n = 1; n <= 9; n++) { const r = 1.2 + n * 1.25 * h; fx.dot(f.x + sin(a) * r, f.up + 0.06, f.z + cos(a) * r, 0.085, [0.5, 1.3, 2.2], 0.55 * h); } } }
      if (f.trick === 'clocks' && f.t < q.at) { this.trickTip(f, 'Keep moving, and never go back!'); fx.glow(f.x, f.up + 2.8, f.z, 1.2 + h, [1.6, 1.0, 0.25], 0.5 * h); }
    },
    /* The clocks on the ground: a ring, twelve marks and one hand that goes round once. When it is back at the top, get out. */
    showTicks(game) {
      const { fx } = this;
      for (const c of game.ticks) {
        const k = 1 - clamp(c.t / c.full, 0, 1), y = c.y + 0.05, col = k > 0.72 ? [2.6, 0.5, 0.14] : [2.2, 1.35, 0.3];
        fx.warn({ x: c.x, y: c.y, z: c.z }, c.r, k); this.sound.play('tock', { x: c.x, z: c.z, vol: 0.8, gap: 0.5, far: 18 });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fx.dot(c.x + sin(a) * c.r * 0.84, y, c.z - cos(a) * c.r * 0.84, i % 3 ? 0.05 : 0.1, col, 0.9); }
        const a = k * TAU; fx.ray([c.x, y + 0.02, c.z], [c.x + sin(a) * c.r * 0.78, y + 0.02, c.z - cos(a) * c.r * 0.78], 0.04, col, 1); fx.ray([c.x, y + 0.02, c.z], [c.x + sin(a * 0.25) * c.r * 0.45, y + 0.02, c.z - cos(a * 0.25) * c.r * 0.45], 0.05, col, 0.8);
      }
    },
    on_clocks({ foe: f }) { this.sound.play('gong', { x: f.x, z: f.z, vol: 1.2, rate: 1.5, far: 60, echo: true }); },
    on_tock({ x, y, z, r }) { this.fx.spark(x, y + 0.2, z, [0, 1, 0], 18, [2.4, 1.5, 0.4], 5); this.fx.puff(x, y + 0.1, z, [0, 1.4, 0], 6, [0.8, 0.66, 0.4], 0.5, 0.5, 1.2); this.fx.glow(x, y + 0.5, z, r * 2, [1.6, 1, 0.3], 0.9); this.fx.shakeAt(x, z, 0.35); this.sound.play('ding', { x, z, vol: 1.1, rate: 1.25, gap: 0.05, far: 30 }); },
  });
})();
