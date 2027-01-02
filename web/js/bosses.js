/* Camera Shooter - the big one of each map. The Scrap Titan of the wasteland is in models.js.
   They all have the same bones and the same places to hit: a head, and a glowing core in the
   chest that hurts the most. Only the outside is different.                                    */
(function () {
  const CS = window.CS, on = CS.onBone, TAU = Math.PI * 2;
  const SIDES = [['L', 1], ['R', -1]], BONE = '#cfc6a4';

  /* The shape under all of them. main covers the chest, the rest falls back on it. */
  function build(o) {
    const k = new CS.Sculpt(), rig = 'heavy', { main, seg = 16, square = 2.3, wide = 1, thick = 1, flat = false } = o, limb = o.limb || main, low = o.low || limb, foot = o.foot || low, hand = o.hand || limb;
    const part = (name, fn) => on(k, rig, name, fn), ring = (list, w) => list.map(([y, x, z, ...q]) => [y, x * w, z * w, ...q]);
    /* Nothing but bones, or blocks: then they bring a body of their own. */
    if (o.bare) return { k, part };
    part('hips', () => k.loft(ring([[-0.16, 0.2, 0.17], [-0.04, 0.33, 0.25], [0.08, 0.345, 0.26], [0.2, 0.32, 0.245]], wide), { seg, square, flat, ...low }));
    part('spine', () => k.loft(ring([[-0.04, 0.3, 0.23], [0.1, 0.37, 0.3, 0, 0.03], [0.24, 0.44, 0.35, 0, 0.045], [0.42, 0.5, 0.36, 0, 0.03], [0.58, 0.54, 0.34, 0, 0], [0.7, 0.49, 0.3, 0, -0.03], [0.8, 0.34, 0.24, 0, -0.02], [0.88, 0.18, 0.17, 0, 0.05]], wide), { seg, square, flat, ...main }));
    for (const [s, d] of SIDES) {
      part('arm' + s, () => k.loft(ring([[0.15, 0.09, 0.1], [0.06, 0.19, 0.2], [-0.1, 0.18, 0.185, d * 0.02], [-0.3, 0.145, 0.15, d * 0.04], [-0.54, 0.115, 0.12, d * 0.06]], thick), { seg: Math.max(6, seg - 4), square, flat, ...limb }));
      part('fore' + s, () => {
        k.loft(ring([[0.05, 0.116, 0.12], [-0.1, 0.145, 0.15], [-0.28, 0.135, 0.14], [-0.44, 0.1, 0.105]], thick), { seg: Math.max(6, seg - 4), square, flat, ...limb });
        if (o.hands === false) return;
        k.box(0.2, 0.17, 0.19, { at: [0, -0.5, 0.015], bevel: 0.05, ...hand });
        for (let i = 0; i < 4; i++) k.box(0.05, 0.1, 0.075, { at: [(i - 1.5) * 0.053, -0.59, 0.045], bevel: 0.02, ...hand, dim: 0.85 });
        k.box(0.055, 0.1, 0.07, { at: [-d * 0.11, -0.52, 0.09], rot: [0, 0, d * 0.4], bevel: 0.02, ...hand, dim: 0.85 });
      });
      part('leg' + s, () => k.loft(ring([[0.06, 0.15, 0.16], [-0.1, 0.185, 0.195], [-0.3, 0.155, 0.165], [-0.5, 0.125, 0.135]], thick), { seg: Math.max(6, seg - 4), square, flat, ...low }));
      part('shin' + s, () => {
        k.loft(ring([[0.05, 0.125, 0.135], [-0.12, 0.145, 0.155, 0, -0.015], [-0.36, 0.118, 0.125]], thick), { seg: Math.max(6, seg - 4), square, flat, ...low });
        k.loft([[-0.5, 0.13, 0.215, 0, 0.07], [-0.45, 0.135, 0.22, 0, 0.07], [-0.36, 0.118, 0.155, 0, 0.02], [-0.28, 0.114, 0.125]], { seg: Math.max(6, seg - 4), square: 2.7, flat, ...foot });
      });
    }
    return { k, part };
  }
  /* The core: a glowing ball in a frame of its own. */
  const core = (k, color, frame, r = 0.165) => { k.can(r * 1.3, r * 1.42, 0.11, { at: [0, 0.42, 0.365], rot: [Math.PI / 2, 0, 0], seg: 16, ...frame }); k.ball([r, r, r * 0.55], { at: [0, 0.42, 0.42], color, glow: 2.6, rough: 0.2, seg: 14, rows: 7 }); };
  const eyes = (k, color, list, r = 0.019) => { for (const [x, y, z] of list) { k.ball([r * 1.7, r * 1.25, r], { at: [x, y, z - 0.008], color: '#0d0c10', rows: 4, seg: 8 }); k.ball(r, { at: [x, y, z], color, glow: 2.8, rows: 4, seg: 7 }); } };

  /* ---------- the Yeti of the snow station ---------- */
  function yeti() {
    const r = CS.random(5), fur = { color: '#dfe7ec', rough: 1, paint: (x, y, z) => ({ dim: 0.74 + 0.2 * Math.sin(x * 40 + y * 13) * Math.sin(z * 37 - y * 19) + 0.1 * Math.sin(y * 60) }) }, bare = { color: '#8197ab', rough: 0.6 }, ice = { color: '#a9e2ff', rough: 0.08, metal: 0.1, glow: 0.35 };
    const { k, part } = build({ main: fur, hand: bare, foot: { color: '#c9d4db', rough: 1 }, thick: 1.12, wide: 1.04 });
    /* A lock of hair: starts on the skin, falls outwards and down. */
    const lock = (x, y, z, a, len, w, shade) => k.tube([[x, y + 0.02, z], [x + Math.sin(a) * 0.05, y - len * 0.45, z + Math.cos(a) * 0.05], [x + Math.sin(a) * 0.045, y - len, z + Math.cos(a) * 0.045]], [w, w * 0.8, 0.004], { color: '#e6edf1', rough: 1, dim: shade, seg: 4 });
    const coat = (rows, n, w, h) => { for (const { 0: y, 1: rx, 2: rz, 3: z0 = 0, 4: x0 = 0 } of rows) for (let i = 0; i < n; i++) { const a = ((i + r() * 0.8) / n) * TAU; lock(x0 + Math.sin(a) * rx, y + (r() - 0.5) * 0.05, z0 + Math.cos(a) * rz, a, h * (0.75 + r() * 0.6), w * (0.8 + r() * 0.5), 0.72 + r() * 0.34); } };
    part('spine', () => {
      coat([[0.74, 0.44, 0.27, -0.03], [0.6, 0.53, 0.33], [0.44, 0.52, 0.36, 0.02], [0.28, 0.46, 0.35, 0.04], [0.12, 0.38, 0.3, 0.03]], 17, 0.045, 0.2);
      core(k, '#5fd2ff', { color: '#cfeeff', rough: 0.12, metal: 0.2, glow: 0.25 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, l = 0.13 + (i % 3) * 0.05; k.loft([[0, 0.036, 0.036], [l * 0.7, 0.03, 0.03], [l, 0.002, 0.002]], { at: [Math.sin(a) * 0.17, 0.42 + Math.cos(a) * 0.17, 0.38], rot: [0.75, 0, -a], seg: 5, flat: true, ...ice }); }
      /* Ice that grows out of the shoulders. */
      for (const [x, y, z, h, a] of [[-0.42, 0.7, -0.1, 0.34, 0.5], [-0.28, 0.78, -0.2, 0.42, 0.25], [0.4, 0.72, -0.12, 0.3, -0.5], [0.24, 0.8, -0.2, 0.36, -0.2], [0, 0.76, -0.26, 0.46, 0]]) k.loft([[-0.08, 0.06, 0.06], [h * 0.65, 0.05, 0.05], [h, 0.003, 0.003]], { at: [x, y, z], rot: [-0.45, 0, a], seg: 6, flat: true, ...ice });
    });
    part('hips', () => coat([[0.1, 0.35, 0.27], [0, 0.34, 0.26]], 13, 0.05, 0.24));
    part('head', () => k.place({ scale: 1.32 }, () => {
      k.loft([[-0.1, 0.12, 0.12, 0, -0.05], [0, 0.112, 0.118, 0, -0.02], [0.08, 0.115, 0.125, 0, -0.012], [0.15, 0.092, 0.1, 0, -0.02], [0.2, 0.03, 0.035, 0, -0.03]], { seg: 14, ...fur });
      /* The bare face, with a heavy brow and a flat nose. */
      k.loft([[-0.03, 0.055, 0.03, 0, 0.076], [0.03, 0.082, 0.045, 0, 0.078], [0.09, 0.08, 0.04, 0, 0.078], [0.12, 0.05, 0.02, 0, 0.08]], { seg: 12, square: 2.6, ...bare });
      k.box(0.17, 0.034, 0.05, { at: [0, 0.095, 0.105], rot: [0.3, 0, 0], bevel: 0.015, ...bare, dim: 0.75 });
      k.box(0.05, 0.034, 0.04, { at: [0, 0.035, 0.125], bevel: 0.013, ...bare, dim: 0.6 });
      eyes(k, '#62d6ff', [[0.038, 0.066, 0.122], [-0.038, 0.066, 0.122]]);
      for (const s of [1, -1]) k.tube([[s * 0.09, 0.12, 0], [s * 0.17, 0.16, 0], [s * 0.2, 0.24, 0.05], [s * 0.16, 0.3, 0.1]], [0.034, 0.03, 0.02, 0.003], { color: '#5e574c', rough: 0.55, seg: 7, paint: (x, y, z, a, b, c, q) => ({ dim: 0.7 + 0.35 * (Math.floor(q / 7) % 2) }) });
      for (let i = 0; i < 12; i++) { const a = 0.9 + (i / 11) * (TAU - 1.8); lock(Math.sin(a) * 0.112, 0.1 + r() * 0.06, Math.cos(a) * 0.115, a, 0.17, 0.028, 0.8 + r() * 0.25); }
    }));
    part('jaw', () => {
      k.loft([[-0.085, 0.05, 0.05, 0, 0.055], [-0.05, 0.095, 0.098, 0, 0.03], [0, 0.108, 0.11, 0, 0.008]], { seg: 11, square: 2.5, ...bare, dim: 0.8 });
      for (const s of [1, -1]) k.loft([[0, 0.017, 0.017], [0.085, 0.003, 0.003, s * 0.01, 0.008]], { at: [s * 0.06, -0.012, 0.115], color: '#efe9d4', rough: 0.35, seg: 6 });
      for (let i = -2; i <= 2; i++) k.box(0.02, 0.024, 0.012, { at: [i * 0.022, 0.004, 0.12 - Math.abs(i) * 0.006], color: '#efe9d4', rough: 0.4, bevel: 0.004 });
      for (let i = 0; i < 7; i++) lock((i - 3) * 0.03, -0.06, 0.085 - Math.abs(i - 3) * 0.012, (i - 3) * 0.3, 0.17 - Math.abs(i - 3) * 0.02, 0.022, 0.95);
    });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => coat([[0.06, 0.2, 0.21], [-0.12, 0.2, 0.2, 0, d * 0.02], [-0.3, 0.17, 0.17, 0, d * 0.04], [-0.44, 0.145, 0.145, 0, d * 0.05]], 9, 0.045, 0.22));
      part('fore' + s, () => { coat([[-0.02, 0.15, 0.15], [-0.16, 0.165, 0.165], [-0.28, 0.155, 0.155]], 9, 0.045, 0.23); for (let i = 0; i < 4; i++) k.loft([[0, 0.018, 0.016], [0.09, 0.002, 0.002]], { at: [(i - 1.5) * 0.053, -0.63, 0.06], rot: [2.5, 0, 0], color: '#23282d', rough: 0.3, seg: 5 }); });
      part('leg' + s, () => coat([[-0.08, 0.2, 0.21], [-0.26, 0.175, 0.185]], 9, 0.045, 0.24));
      part('shin' + s, () => coat([[-0.02, 0.15, 0.16], [-0.16, 0.16, 0.17], [-0.28, 0.14, 0.15]], 9, 0.042, 0.2));
    }
    return k;
  }

  /* ---------- the Mummy King of the desert town ---------- */
  function mummy() {
    const r = CS.random(9), gold = { color: '#d9a531', rough: 0.24, metal: 0.95, wear: 0.15 }, blue = { color: '#1f4f8a', rough: 0.35, metal: 0.3 };
    /* Strips of old cloth, wound round and round. */
    const wrap = (lean) => ({ color: '#c9b586', rough: 1, paint: (x, y, z) => { const q = y * 15 + Math.atan2(x, z) * lean, e = q - Math.floor(q); return { dim: (e < 0.16 ? 0.42 : 0.82 + 0.16 * e) * (0.88 + 0.12 * Math.sin(Math.floor(q) * 2.4)) }; } });
    const { k, part } = build({ main: wrap(0.35), limb: wrap(-0.4), low: wrap(0.3), seg: 20, thick: 0.98 });
    const strip = (points, w = 0.022) => k.tube(points, points.map((_, i) => (i === points.length - 1 ? 0.006 : w)), { color: '#b8a375', rough: 1, seg: 4, scale: 1 });
    part('hips', () => {
      k.loft([[0.05, 0.372, 0.286], [0.13, 0.372, 0.286]], { seg: 18, square: 2.4, ...gold });
      k.slab([[-0.13, 0], [0.13, 0], [0.17, -0.46], [0, -0.56], [-0.17, -0.46]], 0.022, { at: [0, 0.06, 0.29], rot: [0.12, 0, 0], rough: 0.7, color: '#1f4f8a', paint: (x, y) => (Math.abs(x) > 0.105 + -y * 0.05 || y < -0.42 ? { color: '#d9a531', metal: 0.9, rough: 0.3 } : { dim: 0.75 + 0.25 * Math.sin(y * 60) }) });
      k.ball([0.05, 0.05, 0.02], { at: [0, 0.09, 0.3], color: '#57e06a', glow: 1.6, rough: 0.2, seg: 10, rows: 5 });
    });
    part('spine', () => {
      /* The collar: rings of gold and blue. */
      for (let i = 0; i < 5; i++) k.loft([[0.8 - i * 0.052, 0.33 + i * 0.058, 0.25 + i * 0.027, 0, -0.012 + i * 0.004], [0.768 - i * 0.052, 0.37 + i * 0.056, 0.275 + i * 0.025, 0, -0.008 + i * 0.004]], { seg: 22, square: 2.3, open: true, ...(i % 2 ? blue : gold) });
      core(k, '#58f06e', gold, 0.15);
      /* A scarab around the core: wings of gold. */
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.slab([[0, -0.03], [0.24 - i * 0.02, -0.012], [0.26 - i * 0.02, 0.02], [0, 0.035]], 0.018, { at: [s * 0.15, 0.42, 0.365 - i * 0.01], rot: [0, s > 0 ? 0.35 : Math.PI - 0.35, s * (0.55 - i * 0.3)], ...(i % 2 ? blue : gold) });
      for (const s of [1, -1]) strip([[s * 0.3, 0.2, 0.33], [s * 0.42, 0.02, 0.34], [s * 0.4, -0.2, 0.36], [s * 0.46, -0.36, 0.33]]);
      strip([[-0.2, 0.6, -0.33], [-0.3, 0.35, -0.42], [-0.24, 0.1, -0.44], [-0.34, -0.16, -0.46]]);
    });
    part('head', () => k.place({ scale: 1.32 }, () => {
      k.loft([[-0.1, 0.08, 0.085, 0, -0.04], [-0.02, 0.08, 0.085, 0, -0.02]], { seg: 10, ...wrap(0.3) });
      /* The golden mask. One side of it has broken away. */
      const mask = (x, y) => (x < -0.012 - (y - 0.06) * 0.25 && y > 0.045 ? { color: '#b9a577', metal: 0, rough: 1, dim: 0.6 + 0.35 * Math.abs(Math.sin(y * 95)) } : {});
      k.loft([[-0.035, 0.05, 0.05, 0, 0.045], [0.0, 0.072, 0.075, 0, 0.03], [0.055, 0.083, 0.09, 0, 0.02], [0.11, 0.08, 0.088, 0, 0.014], [0.155, 0.06, 0.068, 0, 0.004], [0.18, 0.012, 0.016, 0, 0]], { seg: 18, square: 2.3, ...gold, paint: mask });
      k.loft([[0.03, 0.011, 0.012, 0, 0.112], [0.075, 0.007, 0.008, 0, 0.106]], { seg: 6, ...gold });
      k.box(0.06, 0.012, 0.012, { at: [0.004, 0.012, 0.105], ...gold, dim: 0.6, bevel: 0.004 });
      eyes(k, '#5dff78', [[0.036, 0.07, 0.106], [-0.036, 0.07, 0.102]], 0.018);
      for (const s of [1, -1]) k.box(0.056, 0.008, 0.008, { at: [s * 0.04, 0.096, 0.1], rot: [0, s * 0.35, s * 0.08], ...blue, bevel: 0.002 });
      /* The royal headcloth, striped. */
      const cloth = { rough: 0.6, metal: 0.2, color: '#d9a531', paint: (x, y, z) => (Math.sin((y - Math.abs(x) * 0.6 + z * 0.35) * 120) > 0 ? { color: '#d9a531', metal: 0.85, rough: 0.35 } : { color: '#1f4f8a' }) };
      k.loft([[0.085, 0.108, 0.108, 0, -0.03], [0.13, 0.104, 0.106, 0, -0.022], [0.175, 0.088, 0.094, 0, -0.022], [0.215, 0.05, 0.056, 0, -0.024], [0.228, 0.008, 0.01, 0, -0.024]], { seg: 24, ...cloth });
      k.loft([[-0.12, 0.12, 0.05, 0, -0.1], [0.0, 0.15, 0.06, 0, -0.07], [0.1, 0.124, 0.075, 0, -0.045]], { seg: 24, ...cloth });
      for (const s of [1, -1]) k.slab([[-0.032, 0.1], [0.032, 0.1], [0.044, -0.14], [-0.03, -0.14]], 0.03, { at: [s * 0.118, 0, 0.012], rot: [0.12, s * 0.45, s * 0.1], ...cloth });
      k.loft([[0.105, 0.111, 0.112, 0, -0.026], [0.125, 0.109, 0.11, 0, -0.024]], { seg: 24, open: true, ...gold });
      k.tube([[0, 0.12, 0.085], [0, 0.17, 0.1], [0, 0.2, 0.085], [0, 0.225, 0.1]], [0.013, 0.012, 0.014, 0.004], { ...gold, seg: 6 });
    }));
    part('jaw', () => {
      k.loft([[-0.08, 0.05, 0.05, 0, 0.06], [-0.05, 0.082, 0.085, 0, 0.035], [0, 0.092, 0.095, 0, 0.014]], { seg: 12, square: 2.4, ...gold, dim: 0.9 });
      k.loft([[-0.27, 0.016, 0.016, 0, 0.075], [-0.24, 0.03, 0.03, 0, 0.07], [-0.07, 0.022, 0.022, 0, 0.08]], { seg: 8, ...blue, paint: (x, y) => (Math.sin(y * 150) > 0 ? { color: '#d9a531', metal: 0.9, rough: 0.3 } : {}) });
    });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { for (let i = 0; i < 2; i++) k.loft([[-0.22 - i * 0.09, 0.168 - i * 0.012, 0.174 - i * 0.012, d * 0.03], [-0.16 - i * 0.09, 0.176 - i * 0.012, 0.182 - i * 0.012, d * 0.024]], { seg: 16, open: true, ...(i ? blue : gold) }); k.ball([0.21, 0.13, 0.21], { at: [d * 0.03, 0.1, 0], seg: 14, rows: 7, ...gold }); });
      part('fore' + s, () => { k.loft([[-0.38, 0.13, 0.135], [-0.2, 0.156, 0.16]], { seg: 16, open: true, ...gold }); for (let i = 0; i < 3; i++) k.loft([[-0.35 + i * 0.055, 0.138 + i * 0.006, 0.143 + i * 0.006], [-0.33 + i * 0.055, 0.14 + i * 0.006, 0.145 + i * 0.006]], { seg: 16, open: true, ...blue }); strip([[d * 0.1, -0.42, 0], [d * 0.17, -0.6, 0.02 + r() * 0.05], [d * 0.13, -0.78, 0.05], [d * 0.19, -0.98, 0]], 0.02); });
      part('shin' + s, () => k.loft([[-0.26, 0.142, 0.15], [-0.04, 0.155, 0.166]], { seg: 16, open: true, ...gold }));
    }
    return k;
  }

  /* ---------- the Mega Robot of the neon city ---------- */
  function robot() {
    const dark = { color: '#232a36', rough: 0.42, metal: 0.75, wear: 0.2 }, white = { color: '#cdd5dc', rough: 0.35, metal: 0.4, wear: 0.25 }, steel = { color: '#7c858d', rough: 0.35, metal: 0.95 }, pink = { color: '#ff3fae', glow: 2.6 }, cyan = { color: '#35dcff', glow: 2.6 };
    const k = new CS.Sculpt(), part = (name, fn) => on(k, 'heavy', name, fn), line = (pts, look = pink, w = 0.011) => k.tube(pts, w, { ...look, seg: 4 });
    part('hips', () => {
      k.box(0.5, 0.17, 0.36, { at: [0, 0.03, 0], bevel: 0.05, ...dark });
      k.box(0.2, 0.25, 0.4, { at: [0, -0.04, 0], bevel: 0.04, ...white });
      k.can(0.17, 0.2, 0.14, { at: [0, 0.15, 0], ...steel, seg: 14 });
      line([[-0.22, 0.07, 0.185], [-0.1, 0.0, 0.205]], cyan); line([[0.22, 0.07, 0.185], [0.1, 0.0, 0.205]], cyan);
    });
    part('spine', () => {
      k.loft([[-0.02, 0.24, 0.2], [0.14, 0.3, 0.25, 0, 0.01], [0.2, 0.4, 0.31, 0, 0.02]], { seg: 16, square: 4, ...dark });
      k.loft([[0.17, 0.42, 0.29, 0, 0.02], [0.3, 0.52, 0.35, 0, 0.03], [0.58, 0.55, 0.34, 0, 0], [0.74, 0.44, 0.27, 0, -0.02], [0.8, 0.3, 0.2, 0, -0.02]], { seg: 20, square: 5.5, ...white });
      k.box(0.52, 0.44, 0.1, { at: [0, 0.44, 0.33], bevel: 0.05, ...dark });
      core(k, '#3fe0ff', steel);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.box(0.03, 0.07, 0.03, { at: [Math.sin(a) * 0.205, 0.42 + Math.cos(a) * 0.205, 0.41], rot: [0, 0, -a], ...steel }); }
      for (const s of [1, -1]) {
        line([[s * 0.24, 0.62, 0.385], [s * 0.26, 0.5, 0.387], [s * 0.26, 0.32, 0.387], [s * 0.18, 0.24, 0.385]]);
        for (let i = 0; i < 3; i++) k.box(0.14, 0.018, 0.02, { at: [s * 0.42, 0.62 - i * 0.05, 0.31 - i * 0.004], rot: [0, s * 0.35, 0], ...dark });
        /* Engines on its back. */
        k.can(0.1, 0.085, 0.42, { at: [s * 0.24, 0.55, -0.36], rot: [0.12, 0, 0], ...dark, seg: 14 }); k.can(0.075, 0.06, 0.03, { at: [s * 0.24, 0.335, -0.385], rot: [0.12, 0, 0], ...cyan, seg: 12 }); k.can(0.105, 0.105, 0.05, { at: [s * 0.24, 0.7, -0.345], rot: [0.12, 0, 0], ...steel, seg: 14 });
      }
      k.tube([[0.18, 0.76, -0.2], [0.22, 1.12, -0.3]], [0.014, 0.006], { ...steel, seg: 6 }); k.ball(0.022, { at: [0.22, 1.13, -0.302], ...pink, seg: 7, rows: 5 });
    });
    part('head', () => k.place({ scale: 1.32 }, () => {
      k.can(0.075, 0.075, 0.1, { at: [0, -0.06, -0.02], ...steel, seg: 12 });
      k.loft([[-0.02, 0.08, 0.09, 0, 0], [0.02, 0.098, 0.112, 0, 0], [0.12, 0.1, 0.112, 0, -0.005], [0.17, 0.07, 0.08, 0, -0.012]], { seg: 16, square: 5, ...white });
      k.box(0.18, 0.062, 0.04, { at: [0, 0.066, 0.1], bevel: 0.014, color: '#0b0d12', rough: 0.1, metal: 0.4 });
      k.box(0.15, 0.022, 0.012, { at: [0, 0.068, 0.121], bevel: 0.005, ...pink });
      for (const s of [1, -1]) { k.can(0.036, 0.036, 0.03, { at: [s * 0.108, 0.06, -0.005], rot: [0, 0, Math.PI / 2], ...dark, seg: 12 }); k.slab([[-0.014, 0], [0.014, 0], [0.004, 0.13], [-0.006, 0.13]], 0.012, { at: [s * 0.12, 0.09, -0.02], rot: [-0.2, 0, -s * 0.25], ...dark }); }
      k.box(0.03, 0.03, 0.14, { at: [0, 0.175, -0.005], bevel: 0.008, ...dark });
    }));
    part('jaw', () => { k.box(0.17, 0.075, 0.12, { at: [0, -0.045, 0.045], bevel: 0.02, taper: [1.15, 1.1], ...dark }); for (let i = -2; i <= 2; i++) k.box(0.014, 0.045, 0.01, { at: [i * 0.028, -0.045, 0.106], bevel: 0.003, ...steel }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => {
        k.ball(0.15, { ...steel, seg: 14, rows: 8 });
        k.box(0.32, 0.2, 0.36, { at: [d * 0.09, 0.1, 0], rot: [0, 0, -d * 0.18], bevel: 0.06, ...white }); k.box(0.24, 0.05, 0.38, { at: [d * 0.13, 0.03, 0], rot: [0, 0, -d * 0.18], bevel: 0.015, ...dark });
        line([[d * 0.24, 0.12, 0.182], [d * 0.1, 0.17, 0.186]]);
        k.can(0.095, 0.085, 0.4, { at: [d * 0.03, -0.3, 0], ...dark, seg: 12 }); k.tube([[d * 0.1, -0.1, 0.09], [d * 0.12, -0.45, 0.09]], 0.022, { ...steel, seg: 7 });
      });
      part('fore' + s, () => {
        k.can(0.11, 0.11, 0.2, { rot: [0, 0, Math.PI / 2], ...steel, seg: 14 });
        k.loft([[-0.02, 0.12, 0.125], [-0.1, 0.165, 0.17], [-0.36, 0.155, 0.16], [-0.42, 0.12, 0.125]], { seg: 16, square: 5, ...white });
        k.box(0.12, 0.26, 0.03, { at: [d * 0.02, -0.23, 0.165], bevel: 0.012, ...dark }); line([[d * 0.02, -0.12, 0.184], [d * 0.02, -0.34, 0.184]], cyan);
        k.box(0.22, 0.15, 0.2, { at: [0, -0.5, 0.01], bevel: 0.04, ...dark });
        for (let i = 0; i < 3; i++) k.box(0.06, 0.13, 0.08, { at: [(i - 1) * 0.074, -0.61, 0.045], rot: [-0.2, 0, 0], bevel: 0.016, ...steel });
        k.box(0.06, 0.12, 0.07, { at: [-d * 0.12, -0.53, 0.09], rot: [0, 0, d * 0.4], bevel: 0.016, ...steel });
      });
      part('leg' + s, () => { k.ball(0.125, { ...steel, seg: 12, rows: 7 }); k.loft([[-0.04, 0.13, 0.15], [-0.12, 0.165, 0.185], [-0.36, 0.145, 0.16], [-0.42, 0.1, 0.11]], { seg: 14, square: 4.5, ...white }); line([[d * 0.1, -0.14, 0.18], [d * 0.08, -0.34, 0.165]]); });
      part('shin' + s, () => {
        k.can(0.1, 0.1, 0.22, { rot: [0, 0, Math.PI / 2], ...steel, seg: 14 });
        k.loft([[0.0, 0.11, 0.12], [-0.08, 0.16, 0.18, 0, -0.01], [-0.3, 0.165, 0.18, 0, -0.01], [-0.38, 0.13, 0.15]], { seg: 14, square: 4.5, ...dark });
        k.box(0.2, 0.24, 0.05, { at: [0, -0.17, 0.165], bevel: 0.03, ...white }); line([[-0.06, -0.09, 0.193], [0.06, -0.09, 0.193]], cyan);
        k.box(0.3, 0.13, 0.42, { at: [0, -0.435, 0.07], bevel: 0.045, ...white }); k.box(0.31, 0.05, 0.44, { at: [0, -0.475, 0.07], bevel: 0.015, ...dark });
      });
    }
    return k;
  }

  /* ---------- the Moon Beast ---------- */
  function beast() {
    const r = CS.random(21), skin = { color: '#5b4678', rough: 0.45, paint: (x, y, z) => { const n = Math.sin(x * 21 + 1) * Math.sin(y * 17) * Math.sin(z * 19 + 2); return n > 0.42 ? { color: '#8a63b5', dim: 1 } : { dim: 0.72 + 0.3 * (0.5 + 0.5 * Math.sin(y * 31 + x * 9)) }; } };
    const { k, part } = build({ main: skin, hands: false, thick: 0.96, seg: 18 }), lime = { color: '#d9ff52', glow: 2.2 }, shell = { color: '#2e2540', rough: 0.3, metal: 0.25 }, claw = { color: '#17131d', rough: 0.25, metal: 0.2 };
    const spots = (n, place) => { for (let i = 0; i < n; i++) { const [x, y, z] = place(i); k.ball([0.018 + r() * 0.014, 0.018 + r() * 0.014, 0.01], { at: [x, y, z], ...lime, seg: 7, rows: 4 }); } };
    part('hips', () => k.loft([[-0.02, 0.36, 0.28], [0.06, 0.375, 0.29]], { seg: 16, square: 2.4, ...shell }));
    part('spine', () => {
      core(k, '#b35cff', shell, 0.16);
      /* Ribs that close around the core. */
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = 0.62 - i * 0.13; k.tube([[s * 0.47, y + 0.04, 0.1], [s * 0.4, y + 0.02, 0.33], [s * 0.25, y, 0.43], [s * 0.185, y - 0.01 + (1.5 - i) * 0.02, 0.44]], [0.034, 0.032, 0.024, 0.006], { ...shell, seg: 7 }); }
      /* A sail of plates down its back. */
      for (let i = 0; i < 7; i++) { const y = 0.84 - i * 0.125, h = 0.36 - Math.abs(i - 2) * 0.05; k.slab([[0, -0.07], [h, 0.02], [h * 0.7, 0.07], [0, 0.07]], 0.028, { at: [0, y, -0.26 - Math.sin(i * 0.5) * 0.06], rot: [0, Math.PI / 2, 0.25], ...shell, paint: (x) => (x > h * 0.62 ? { color: '#d9ff52', glow: 1.3 } : {}) }); }
      spots(7, (i) => [(i % 2 ? 1 : -1) * (0.3 + r() * 0.1), 0.66 - (i >> 1) * 0.04, 0.27 + r() * 0.02]);
      for (const s of [1, -1]) k.loft([[0, 0.11, 0.12], [0.16, 0.07, 0.08, s * 0.05], [0.34, 0.004, 0.004, s * 0.14]], { at: [s * 0.36, 0.7, -0.08], ...shell, seg: 8 });
    });
    part('head', () => k.place({ scale: 1.32 }, () => {
      k.loft([[-0.1, 0.095, 0.1, 0, -0.06], [-0.02, 0.085, 0.095, 0, -0.03]], { seg: 10, ...skin });
      k.loft([[-0.03, 0.06, 0.07, 0, 0.02], [0.02, 0.09, 0.1, 0, 0.018], [0.07, 0.098, 0.108, 0, 0.005], [0.12, 0.09, 0.105, 0, -0.012], [0.16, 0.06, 0.08, 0, -0.04], [0.18, 0.012, 0.016, 0, -0.06]], { seg: 14, square: 2.3, ...skin });
      /* A long crest, swept back. */
      k.loft([[0, 0.085, 0.07], [0.12, 0.07, 0.055, 0, -0.01], [0.27, 0.035, 0.03, 0, 0.015], [0.34, 0.003, 0.003, 0, 0.04]], { at: [0, 0.11, -0.05], rot: [-1.15, 0, 0], seg: 12, ...shell });
      k.box(0.17, 0.028, 0.05, { at: [0, 0.112, 0.085], rot: [0.35, 0, 0], bevel: 0.012, ...shell });
      eyes(k, '#e4ff4a', [[0.03, 0.074, 0.112], [-0.03, 0.074, 0.112], [0.064, 0.086, 0.094], [-0.064, 0.086, 0.094]], 0.0155);
      for (const s of [1, -1]) k.tube([[s * 0.075, 0.0, 0.07], [s * 0.11, -0.03, 0.13], [s * 0.075, -0.05, 0.185], [s * 0.028, -0.045, 0.2]], [0.02, 0.019, 0.013, 0.003], { ...claw, seg: 7 });
    }));
    part('jaw', () => { k.loft([[-0.085, 0.045, 0.05, 0, 0.055], [-0.05, 0.085, 0.09, 0, 0.03], [0, 0.098, 0.1, 0, 0.01]], { seg: 11, square: 2.4, ...skin, dim: 0.8 }); for (let i = -3; i <= 3; i++) k.loft([[0, 0.008, 0.008], [0.036 + (i % 2 ? 0.014 : 0), 0.001, 0.001]], { at: [i * 0.018, -0.004, 0.112 - Math.abs(i) * 0.007], color: BONE, rough: 0.3, seg: 5 }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { k.ball([0.2, 0.16, 0.2], { at: [d * 0.03, 0.07, -0.01], ...shell, seg: 14, rows: 7 }); spots(4, (i) => [d * (0.17 - i * 0.012), -0.1 - i * 0.1, 0.09 - (i % 2) * 0.05]); });
      part('fore' + s, () => {
        k.loft([[-0.4, 0.13, 0.135], [-0.2, 0.158, 0.165], [-0.08, 0.15, 0.155]], { seg: 14, open: true, ...shell });
        k.loft([[0, 0.05, 0.05], [0.2, 0.004, 0.004, d * 0.06]], { at: [d * 0.12, -0.12, -0.04], rot: [0, 0, -d * 0.8], ...claw, seg: 7 });
        k.ball([0.115, 0.1, 0.1], { at: [0, -0.48, 0.01], ...skin, seg: 10, rows: 6 });
        for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.075; k.tube([[a, -0.52, 0.03], [a * 1.3, -0.62, 0.05], [a * 1.4, -0.68, 0.09]], [0.036, 0.032, 0.026], { ...skin, seg: 7 }); k.tube([[a * 1.4, -0.68, 0.09], [a * 1.45, -0.77, 0.13], [a * 1.3, -0.84, 0.2]], [0.026, 0.018, 0.002], { ...claw, seg: 6 }); }
        k.tube([[-d * 0.09, -0.48, 0.06], [-d * 0.13, -0.56, 0.12], [-d * 0.09, -0.64, 0.18]], [0.032, 0.026, 0.002], { ...claw, seg: 6 });
      });
      part('leg' + s, () => spots(3, (i) => [d * 0.15, -0.1 - i * 0.12, 0.11]));
      part('shin' + s, () => { k.loft([[-0.32, 0.132, 0.14], [-0.02, 0.15, 0.165]], { seg: 14, open: true, ...shell }); k.loft([[0, 0.05, 0.05], [0.15, 0.003, 0.003, 0, -0.05]], { at: [0, 0.0, 0.14], rot: [0.4, 0, 0], ...claw, seg: 7 }); for (let i = 0; i < 3; i++) k.loft([[0, 0.04, 0.035], [0.13, 0.003, 0.003]], { at: [(i - 1) * 0.085, -0.46, 0.25], rot: [1.75, 0, 0], ...claw, seg: 6 }); });
    }
    return k;
  }

  /* ---------- the Stone Guardian of the jungle temple ---------- */
  function guardian() {
    const r = CS.random(33);
    /* Old stone: moss on everything that faces up. */
    const stone = (color, seed) => ({ color, rough: 1, paint: (x, y, z, nx, ny) => { const n = Math.sin(x * 13 + seed) * Math.sin(y * 11 + seed * 2) * Math.sin(z * 15 + seed * 3); return ny > 0.35 && n > -0.35 ? { color: '#55702c', dim: 0.75 + n * 0.4 } : n > 0.5 ? { color: '#6b7a45', dim: 0.8 } : { dim: 0.8 + 0.25 * n }; } });
    const rock = stone('#8b897b', 1), pale = stone('#a19d8a', 4), deep = stone('#6d6c61', 7), gold = { color: '#ffce4a', glow: 1.9 };
    const k = new CS.Sculpt(), part = (name, fn) => on(k, 'heavy', name, fn), line = (pts, w = 0.012) => k.tube(pts, w, { ...gold, seg: 4 });
    const vine = (pts, leaves = 3) => { k.tube(pts, 0.016, { color: '#3f5a24', rough: 0.9, seg: 5 }); for (let i = 0; i < leaves; i++) { const p = pts[1 + (i % (pts.length - 1))]; k.slab([[0, 0], [0.045, 0.03], [0.1, 0], [0.045, -0.03]], 0.008, { at: [p[0], p[1], p[2] + 0.01], rot: [r() * 0.8, r() * 2 - 1, r() * 6], color: '#5d8a2e', rough: 0.8 }); } };
    part('hips', () => { k.box(0.62, 0.2, 0.44, { at: [0, 0.03, 0], bevel: 0.03, ...rock }); k.box(0.3, 0.26, 0.48, { at: [0, -0.05, 0], bevel: 0.03, taper: [1.15, 1], ...pale }); line([[-0.09, 0.0, 0.245], [0, -0.08, 0.247], [0.09, 0.0, 0.245]]); });
    part('spine', () => {
      k.box(0.66, 0.2, 0.5, { at: [0, 0.07, 0.01], bevel: 0.035, ...deep });
      k.box(0.98, 0.4, 0.62, { at: [0, 0.37, 0.02], bevel: 0.05, ...rock });
      k.box(1.04, 0.24, 0.58, { at: [0, 0.66, -0.02], bevel: 0.05, taper: [0.8, 0.8], ...pale });
      k.box(0.5, 0.12, 0.4, { at: [0, 0.81, 0], bevel: 0.03, ...deep });
      core(k, '#ffd24a', { ...pale, paint: undefined, dim: 0.9 }, 0.155);
      /* The sun around its heart. */
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.box(0.034, i % 2 ? 0.06 : 0.1, 0.03, { at: [Math.sin(a) * (i % 2 ? 0.245 : 0.265), 0.42 + Math.cos(a) * (i % 2 ? 0.245 : 0.265), 0.345], rot: [0, 0, -a], bevel: 0.006, color: '#b98a2e', metal: 0.85, rough: 0.4 }); }
      for (const s of [1, -1]) { line([[s * 0.44, 0.52, 0.335], [s * 0.33, 0.52, 0.337], [s * 0.33, 0.4, 0.337], [s * 0.42, 0.4, 0.335], [s * 0.42, 0.28, 0.335], [s * 0.33, 0.28, 0.337]]); }
      vine([[-0.42, 0.78, 0.1], [-0.46, 0.6, 0.3], [-0.4, 0.36, 0.345], [-0.46, 0.14, 0.28]], 6);
      vine([[0.3, 0.78, 0.18], [0.24, 0.66, 0.29], [0.3, 0.56, 0.32]], 4);
      k.box(0.5, 0.5, 0.14, { at: [0, 0.45, -0.34], bevel: 0.03, ...deep });
    });
    part('head', () => k.place({ scale: 1.32 }, () => {
      k.box(0.15, 0.1, 0.15, { at: [0, -0.06, -0.02], bevel: 0.02, ...deep });
      k.box(0.23, 0.2, 0.2, { at: [0, 0.075, 0.005], bevel: 0.022, ...rock });
      /* The carved face: brow, long nose, wide cheeks. */
      k.box(0.24, 0.036, 0.05, { at: [0, 0.112, 0.1], bevel: 0.012, ...pale }); k.box(0.042, 0.08, 0.05, { at: [0, 0.062, 0.112], bevel: 0.012, taper: [0.7, 0.7], ...pale });
      for (const s of [1, -1]) { k.box(0.07, 0.04, 0.03, { at: [s * 0.072, 0.022, 0.104], bevel: 0.01, ...pale }); k.box(0.045, 0.16, 0.1, { at: [s * 0.128, 0.06, 0], bevel: 0.014, ...deep }); k.can(0.03, 0.03, 0.03, { at: [s * 0.152, 0.03, 0.02], rot: [0, 0, Math.PI / 2], color: '#b98a2e', metal: 0.85, rough: 0.4, seg: 10 }); }
      eyes(k, '#ffd24a', [[0.055, 0.074, 0.11], [-0.055, 0.074, 0.11]], 0.019);
      /* Its crown: three steps, like the temple. */
      k.box(0.27, 0.05, 0.23, { at: [0, 0.196, 0], bevel: 0.012, ...pale }); k.box(0.2, 0.045, 0.17, { at: [0, 0.24, -0.004], bevel: 0.012, ...rock }); k.box(0.13, 0.04, 0.11, { at: [0, 0.28, -0.008], bevel: 0.01, ...pale });
      line([[-0.09, 0.197, 0.118], [-0.045, 0.21, 0.118], [0, 0.185, 0.118], [0.045, 0.21, 0.118], [0.09, 0.197, 0.118]], 0.007);
    }));
    part('jaw', () => { k.box(0.27, 0.1, 0.2, { at: [0, -0.055, 0.035], bevel: 0.02, ...rock }); for (let i = -2; i <= 2; i++) k.box(0.034, 0.035, 0.02, { at: [i * 0.042, -0.01, 0.13], bevel: 0.006, ...pale }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => {
        k.box(0.36, 0.2, 0.42, { at: [d * 0.06, 0.08, 0], rot: [0, 0, -d * 0.14], bevel: 0.04, ...pale }); k.box(0.26, 0.09, 0.3, { at: [d * 0.06, 0.21, 0], rot: [0, 0, -d * 0.14], bevel: 0.025, ...rock });
        k.box(0.24, 0.42, 0.26, { at: [d * 0.03, -0.23, 0], rot: [0, 0, d * 0.06], bevel: 0.03, ...rock }); line([[d * 0.03 - 0.06, -0.14, 0.136], [d * 0.03 + 0.05, -0.14, 0.136], [d * 0.03 + 0.05, -0.28, 0.136], [d * 0.03 - 0.03, -0.28, 0.136]]);
        if (d > 0) { vine([[0.05, 0.26, 0.05], [0.2, 0.2, 0.16], [0.24, 0.0, 0.2], [0.18, -0.2, 0.15]], 6); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.tube([[0.03, 0.25, -0.02], [0.03 + Math.sin(a) * 0.07, 0.36, -0.02 + Math.cos(a) * 0.07], [0.03 + Math.sin(a) * 0.17, 0.37, -0.02 + Math.cos(a) * 0.17]], [0.012, 0.018, 0.002], { color: '#6b9a35', rough: 0.8, seg: 4 }); } }
      });
      part('fore' + s, () => {
        k.box(0.2, 0.1, 0.2, { at: [0, 0, 0], bevel: 0.03, ...deep });
        k.box(0.3, 0.34, 0.31, { at: [0, -0.24, 0], bevel: 0.035, taper: [0.86, 0.86], ...pale }); k.box(0.32, 0.06, 0.33, { at: [0, -0.34, 0], bevel: 0.015, ...deep });
        k.box(0.27, 0.19, 0.25, { at: [0, -0.51, 0.01], bevel: 0.035, ...rock });
        for (let i = 0; i < 3; i++) k.box(0.075, 0.11, 0.1, { at: [(i - 1) * 0.086, -0.62, 0.05], bevel: 0.02, ...pale });
        k.box(0.07, 0.12, 0.08, { at: [-d * 0.15, -0.54, 0.1], bevel: 0.02, ...pale });
      });
      part('leg' + s, () => { k.box(0.28, 0.22, 0.3, { at: [0, -0.1, 0], bevel: 0.035, ...rock }); k.box(0.24, 0.24, 0.26, { at: [0, -0.33, 0], bevel: 0.03, ...deep }); });
      part('shin' + s, () => {
        k.box(0.26, 0.12, 0.3, { at: [0, -0.02, 0.03], bevel: 0.03, ...pale }); k.box(0.28, 0.28, 0.3, { at: [0, -0.22, 0], bevel: 0.035, taper: [0.9, 0.9], ...rock }); line([[-0.05, -0.16, 0.152], [0.05, -0.16, 0.152], [0.05, -0.27, 0.158]]);
        k.box(0.32, 0.15, 0.44, { at: [0, -0.425, 0.06], bevel: 0.035, taper: [0.92, 0.85], ...pale });
      });
    }
    return k;
  }

  CS.bigKit = { build, core, eyes, SIDES };
  CS.BIG = { station: yeti, desert: mummy, neon: robot, moon: beast, jungle: guardian };
})();
