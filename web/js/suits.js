/* Camera Shooter - full outfits, new in version 3.5: from the top of the head to the shoes. They stand on the same skeleton as
   everybody else in models.js, so they run, slide and dance the same way, and nobody is harder or easier to hit in one.
   Their numbers go on where the jackets end: 18 and up. What they cost is in progress.js.                                    */
(function () {
  const CS = window.CS, TAU = Math.PI * 2, rig = 'person', SIDES = [['L', 1], ['R', -1]];
  const on = (k, bone, fn) => CS.onBone(k, rig, bone, fn);
  const SKIN = { color: '#b98d68', rough: 0.6 }, GOLD = { color: '#f0b32c', rough: 0.26, metal: 0.5, glow: 0.08 }, STEEL = { color: '#aeb6bb', rough: 0.3, metal: 0.6 }, INK = { color: '#15161a', rough: 0.6 }, WHITE = { color: '#f6f4ee', rough: 0.35 };

  /* ---------- what they have in common ---------- */
  /* A body in plain clothes. Each part takes a look of its own. */
  function figure(k, { top, low = top, arm = top, fore = arm, shin = low, boot = INK, glove = INK, fat = 1, square = 2.4 }) {
    on(k, 'hips', () => k.loft([[-0.12, 0.1 * fat, 0.09 * fat], [-0.03, 0.165 * fat, 0.12 * fat], [0.05, 0.164 * fat, 0.12 * fat], [0.115, 0.156 * fat, 0.112 * fat]], { seg: 16, ...low, square }));
    on(k, 'spine', () => k.loft([[-0.05, 0.158 * fat, 0.116 * fat], [0.08, 0.158 * fat, 0.118 * fat], [0.2, 0.178 * fat, 0.128 * fat], [0.32, 0.2, 0.132], [0.42, 0.194, 0.118, 0, -0.006], [0.48, 0.12, 0.09, 0, -0.006], [0.53, 0.068, 0.07]], { seg: 20, ...top, square }));
    for (const [s] of SIDES) {
      on(k, 'arm' + s, () => k.loft([[0.05, 0.046, 0.052], [0, 0.07, 0.072], [-0.12, 0.062, 0.064], [-0.29, 0.051, 0.053]], { seg: 13, ...arm }));
      on(k, 'fore' + s, () => { k.loft([[0.02, 0.051, 0.053], [-0.1, 0.05, 0.052], [-0.23, 0.041, 0.043]], { seg: 13, ...fore }); k.ball([0.044, 0.056, 0.038], { at: [0, -0.275, 0.006], ...glove, rows: 7, seg: 11 }); });
      on(k, 'leg' + s, () => k.loft([[0.05, 0.078 * fat, 0.092], [-0.06, 0.096 * fat, 0.106], [-0.2, 0.086, 0.094], [-0.45, 0.064, 0.07]], { seg: 14, ...low }));
      on(k, 'shin' + s, () => { k.loft([[0.03, 0.064, 0.07], [-0.08, 0.07, 0.08, 0, -0.01], [-0.3, 0.056, 0.061]], { seg: 14, ...shin }); shoe(k, boot); });
    }
  }
  const shoe = (k, o, y = -0.26) => k.loft([[-0.47, 0.05, 0.125, 0, 0.052], [-0.43, 0.053, 0.127, 0, 0.052], [-0.38, 0.051, 0.087, 0, 0.02], [y, 0.058, 0.064]], { seg: 14, square: 2.6, ...o });
  /* A friendly face that looks out of a hood. */
  function face(k, { skin = SKIN, z = 0, smile = true } = {}) {
    k.place({ at: [0, 0, z] }, () => {
      k.loft([[-0.05, 0.05, 0.055], [0.02, 0.058, 0.066, 0, 0.01], [0.07, 0.076, 0.09, 0, 0.008], [0.13, 0.086, 0.102], [0.2, 0.078, 0.094, 0, -0.006], [0.24, 0.03, 0.04, 0, -0.01]], { seg: 20, ...skin });
      for (const s of [1, -1]) {
        k.ball([0.0195, 0.0215, 0.012], { at: [s * 0.034, 0.128, 0.09], ...WHITE, seg: 12, rows: 8 }); k.ball([0.0105, 0.0125, 0.007], { at: [s * 0.032, 0.126, 0.1], color: '#1c1410', rough: 0.15, seg: 10, rows: 7 }); k.ball(0.003, { at: [s * 0.032 + 0.004, 0.131, 0.1065], color: '#ffffff', glow: 1, seg: 5, rows: 4 });
        k.tube([[s * 0.014, 0.156, 0.098], [s * 0.034, 0.163, 0.095], [s * 0.054, 0.155, 0.086]], [0.004, 0.0052, 0.003], { color: '#4a2f1c', rough: 0.9, seg: 6 });
      }
      k.ball([0.0115, 0.013, 0.014], { at: [0, 0.1, 0.103], ...skin, dim: 0.94, seg: 10, rows: 7 });
      if (smile) k.tube([[-0.03, 0.071, 0.086], [-0.014, 0.061, 0.0935], [0.014, 0.061, 0.0935], [0.03, 0.071, 0.086]], 0.0038, { color: '#5a241c', rough: 0.7, seg: 6 });
    });
  }
  const strap = (k, y0, y1, o, fat = 1) => k.loft([[y0, 0.171 * fat, 0.127 * fat], [y1, 0.171 * fat, 0.127 * fat]], { seg: 18, square: 2.4, ...o });
  /* A round opening in a hood: its rim. */
  const rim = (k, rx, ry, y, z, r, o, curve = 0.02) => { const p = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; p.push([Math.sin(a) * rx, y + Math.cos(a) * ry, z - Math.abs(Math.sin(a)) ** 2 * curve]); } k.tube(p, r, { seg: 7, ...o }); };

  /* ================= the outfits =================
     make: the body. hat: where a hat sits on this head, or how big. back: how much further out a backpack goes. */
  const SUITS = (CS.SUITS = {});
  /* For glow.js. */
  CS.TAILOR = { on, figure, strap, rim, face };

  /* Banana: the peel starts at the hips and ends above your head. */
  SUITS[18] = { bump: 0.3, tall: 2.2, hat: { at: [0, 0.19, -0.02], scale: 0.95 }, back: -0.09, make() {
    const k = new CS.Sculpt(), peel = { color: '#ffd52e', rough: 0.55 }, tights = { color: '#2b2a33', rough: 0.85 };
    figure(k, { top: peel, low: tights, arm: tights, glove: WHITE, boot: { color: '#ffc21a', rough: 0.45 } });
    const ridge = (x, y, z) => ({ color: '#ffd52e', dim: 0.86 + 0.14 * Math.abs(Math.cos(Math.atan2(x, z) * 2.5)) });
    on(k, 'spine', () => {
      k.loft([[-0.17, 0.12, 0.1, 0, 0.03], [-0.12, 0.2, 0.17, 0, 0.022], [0, 0.236, 0.205, 0, 0.01], [0.16, 0.248, 0.215, 0, -0.004], [0.34, 0.243, 0.21, 0, -0.014], [0.46, 0.22, 0.194, 0, -0.018], [0.55, 0.194, 0.174, 0, -0.02], [0.61, 0.165, 0.148, 0, -0.024], [0.63, 0.1, 0.09, 0, -0.024]], { seg: 30, rough: 0.55, paint: ridge });
      /* The peel hangs open below, and there is a sticker on it. */
      k.ball([0.05, 0.035, 0.012], { at: [0.075, 0.27, 0.196], rot: [0, 0.32, 0.2], color: '#2f6fe0', rough: 0.4, seg: 16, rows: 8 }); k.ball([0.03, 0.02, 0.012], { at: [0.0765, 0.27, 0.2], rot: [0, 0.32, 0.2], ...WHITE, seg: 14, rows: 7 });
      for (const [x, y, z, r] of [[-0.12, 0.08, 0.186, 0.02], [-0.16, 0.36, 0.14, 0.016], [0.17, 0.05, 0.14, 0.014], [-0.05, -0.04, 0.206, 0.012]]) k.ball([r, r * 1.7, 0.008], { at: [x, y, z], rot: [0, Math.atan2(x, z), 0], color: '#8a5a18', rough: 0.8, seg: 9, rows: 6 });
    });
    on(k, 'head', () => {
      k.loft([[-0.03, 0.186, 0.165, 0, -0.032], [0.08, 0.176, 0.155, 0, -0.036], [0.2, 0.158, 0.143, 0, -0.034], [0.32, 0.12, 0.112, 0, -0.018], [0.42, 0.074, 0.072, 0, 0.014], [0.49, 0.04, 0.04, 0, 0.05]], { seg: 30, rough: 0.55, paint: ridge });
      k.loft([[0.478, 0.044, 0.044, 0, 0.044], [0.53, 0.03, 0.03, 0, 0.078], [0.565, 0.034, 0.034, 0, 0.098]], { seg: 12, color: '#5d4a1a', rough: 0.8 });
      face(k, { z: 0.052 }); rim(k, 0.092, 0.115, 0.115, 0.124, 0.011, { color: '#f2bd16', rough: 0.5 }, 0.03);
    });
    return k;
  } };

  SUITS[19] = { bump: 0.8, back: -0.01, make() {
    const k = new CS.Sculpt(), cloth = { color: '#20222b', rough: 0.9 }, deep = { color: '#14151b', rough: 0.9 }, red = { color: '#c8202c', rough: 0.7 }, wrap = { color: '#4a4d58', rough: 0.95 };
    figure(k, { top: cloth, low: cloth, fore: wrap, shin: wrap, boot: deep, glove: deep });
    on(k, 'spine', () => {
      for (const s of [1, -1]) k.tube([[s * 0.075, 0.49, 0.06], [s * 0.06, 0.38, 0.128], [-s * 0.01, 0.23, 0.134], [-s * 0.075, 0.08, 0.115]], [0.02, 0.022, 0.02, 0.014], { ...deep, seg: 8 });
      strap(k, 0.0, 0.07, red); k.box(0.07, 0.06, 0.03, { at: [0.02, 0.035, 0.128], ...red, dim: 0.85 });
      for (const [x, l, a] of [[-0.01, 0.22, 0.12], [0.05, 0.27, -0.1]]) k.slab([[-0.022, 0], [0.022, 0], [0.028, -l], [-0.016, -l - 0.02]], 0.008, { at: [x, 0.03, 0.138], rot: [-0.06, 0, a], ...red });
      /* Throwing stars in a row. */
      for (let i = 0; i < 3; i++) { const p = []; for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, r = j % 2 ? 0.011 : 0.032; p.push([Math.sin(a) * r, Math.cos(a) * r]); } k.slab(p.reverse(), 0.006, { at: [0.1 - i * 0.045, 0.32 - i * 0.06, 0.138], rot: [0, 0.25 - i * 0.2, i], ...STEEL }); }
    });
    on(k, 'head', () => {
      face(k, { smile: false });
      k.loft([[-0.05, 0.062, 0.066], [0.02, 0.075, 0.085, 0, 0.008], [0.075, 0.09, 0.106, 0, 0.006], [0.102, 0.092, 0.109, 0, 0.004]], { seg: 22, ...cloth });
      k.loft([[0.152, 0.099, 0.116], [0.2, 0.094, 0.112, 0, -0.004], [0.245, 0.055, 0.07, 0, -0.012], [0.262, 0.01, 0.012, 0, -0.012]], { seg: 22, ...cloth });
      k.loft([[0.06, 0.094, 0.07, 0, -0.045], [0.16, 0.1, 0.076, 0, -0.045]], { seg: 20, ...cloth });
      k.loft([[0.15, 0.1025, 0.12], [0.186, 0.1005, 0.118]], { seg: 24, open: true, ...red }); k.box(0.085, 0.034, 0.008, { at: [0, 0.168, 0.1195], ...STEEL, bevel: 0.004 }); k.ball([0.012, 0.012, 0.004], { at: [0, 0.168, 0.125], ...INK, seg: 9, rows: 5 });
      k.ball(0.02, { at: [0, 0.165, -0.122], ...red, seg: 9, rows: 6 }); for (const [x, y] of [[0.05, -0.03], [-0.03, -0.07]]) k.tube([[0, 0.165, -0.125], [x * 0.6, 0.15 + y * 0.4, -0.19], [x * 1.6, 0.13 + y, -0.26], [x * 1.4, 0.09 + y, -0.33]], [0.01, 0.015, 0.016, 0.004], { ...red, seg: 6 });
    });
    for (const [s] of SIDES) for (const [bone, r0, y0, n, step] of [['fore' + s, 0.054, -0.02, 5, 0.042], ['shin' + s, 0.074, -0.03, 6, 0.042]]) on(k, bone, () => { for (let i = 0; i < n; i++) { const r = r0 - i * (bone[0] === 'f' ? 0.0022 : 0.0026), y = y0 - i * step; k.loft([[y - 0.007, r, r * 1.05, 0, bone[0] === 'f' ? 0 : -0.006], [y + 0.007, r, r * 1.05, 0, bone[0] === 'f' ? 0 : -0.006]], { seg: 13, open: true, ...wrap, dim: 0.62 }); } });
    return k;
  } };

  SUITS[20] = { bump: 0.7, hat: { at: [0, 0.012, 0], scale: 1.05 }, back: -0.03, make() {
    const k = new CS.Sculpt(), coat = { color: '#1f3f73', rough: 0.8 }, shirt = { color: '#f3eee2', rough: 0.9 }, leather = { color: '#5a3a20', rough: 0.7 }, pants = { color: '#3a2f2a', rough: 0.9 }, beard = { color: '#2e211a', rough: 0.95 };
    figure(k, { top: shirt, low: pants, arm: coat, fore: coat, glove: SKIN, boot: leather });
    on(k, 'spine', () => {
      /* Red stripes on the shirt, then the coat, which is open in front. */
      for (let i = 0; i < 6; i++) { const y = 0.075 + i * 0.066, w = [0.159, 0.17, 0.185, 0.197, 0.2, 0.19][i], d = [0.119, 0.124, 0.13, 0.134, 0.13, 0.117][i]; k.loft([[y - 0.016, w, d], [y + 0.016, w, d]], { seg: 20, square: 2.4, open: true, color: '#d43a35', rough: 0.9 }); }
      const p = [], t = [], rows = [[-0.06, 0.174, 0.137], [0.1, 0.178, 0.14], [0.22, 0.194, 0.148], [0.33, 0.214, 0.152], [0.43, 0.208, 0.137], [0.495, 0.132, 0.105]], n = 22, open = 0.62;
      rows.forEach(([y, rx, rz], j) => { for (let i = 0; i <= n; i++) { const a = open + (i / n) * (TAU - open * 2), e = (v) => Math.sign(v) * Math.abs(v) ** 0.83; p.push(e(Math.sin(a)) * rx, y, e(Math.cos(a)) * rz); } if (j) for (let i = 0; i < n; i++) { const a = (j - 1) * (n + 1) + i, b = a + n + 1; t.push(a, a + 1, b + 1, a, b + 1, b); } });
      k.raw(p, null, t, coat); for (const s of [1, -1]) { k.tube(rows.map(([y, rx, rz]) => [s * Math.sin(open) ** 0.83 * rx, y, Math.cos(open) ** 0.83 * rz]), 0.012, { ...GOLD, seg: 7 }); for (let i = 0; i < 4; i++) k.ball(0.0125, { at: [s * (0.123 + i * 0.006), 0.06 + i * 0.09, 0.119 + i * 0.004], ...GOLD, seg: 9, rows: 6 }); k.ball([0.075, 0.028, 0.07], { at: [s * 0.2, 0.455, 0], ...GOLD, seg: 14, rows: 8 }); for (let i = 0; i < 6; i++) k.tube([[s * 0.24, 0.445, -0.05 + i * 0.02], [s * 0.262, 0.4, -0.055 + i * 0.022]], [0.007, 0.004], { ...GOLD, seg: 5 }); }
      strap(k, -0.03, 0.03, leather, 1.02); k.box(0.075, 0.07, 0.02, { at: [0, 0, 0.126], ...GOLD }); k.box(0.045, 0.04, 0.024, { at: [0, 0, 0.127], ...leather });
      k.tube([[-0.13, 0.46, 0.05], [-0.06, 0.32, 0.15], [0.06, 0.14, 0.152], [0.15, 0.02, 0.09]], 0.018, { ...leather, seg: 8 });
    });
    on(k, 'hips', () => { for (const s of [1, -1]) k.slab([[-0.075, 0.09], [0.075, 0.09], [0.1, -0.34], [-0.06, -0.38]], 0.018, { at: [s * 0.085, 0, -0.125], rot: [0.13, 0, s * 0.05], ...coat }); for (const s of [1, -1]) k.slab([[-0.05, 0.09], [0.05, 0.09], [0.06, -0.3], [-0.05, -0.33]], 0.016, { at: [s * 0.182, 0, -0.03], rot: [0, Math.PI / 2, s * 0.08], ...coat }); });
    on(k, 'head', () => {
      face(k, { smile: false });
      k.loft([[-0.045, 0.02, 0.02, 0, 0.09], [0, 0.052, 0.05, 0, 0.068], [0.045, 0.08, 0.075, 0, 0.03], [0.08, 0.086, 0.09, 0, 0.004]], { seg: 18, ...beard, paint: (x, y, z) => ({ dim: 0.8 + 0.35 * Math.abs(Math.sin(x * 90 + y * 30)) }) }); for (const s of [1, -1]) k.tube([[s * 0.004, 0.085, 0.106], [s * 0.032, 0.078, 0.103], [s * 0.066, 0.09, 0.083]], [0.0105, 0.0105, 0.003], { ...beard, seg: 8 });
      /* A patch over one eye, a red scarf, a golden ring. */
      k.ball([0.026, 0.024, 0.012], { at: [-0.034, 0.128, 0.098], ...INK, seg: 14, rows: 8 }); k.tube([[-0.034, 0.145, 0.1], [0.03, 0.18, 0.096], [0.09, 0.19, 0.03]], 0.004, { ...INK, seg: 5 }); k.tube([[-0.05, 0.135, 0.095], [-0.088, 0.145, 0.04], [-0.092, 0.15, -0.02]], 0.004, { ...INK, seg: 5 });
      k.loft([[0.15, 0.097, 0.115, 0, -0.004], [0.2, 0.094, 0.111, 0, -0.008], [0.243, 0.056, 0.07, 0, -0.014], [0.262, 0.008, 0.01, 0, -0.014]], { seg: 22, color: '#c62c2c', rough: 0.85 }); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, up = i % 2; k.ball([0.0095, 0.0095, 0.004], { at: [Math.sin(a) * (up ? 0.082 : 0.0965), up ? 0.218 : 0.178, Math.cos(a) * (up ? 0.098 : 0.114) - 0.006], rot: [up ? -0.55 : -0.1, a, 0], ...WHITE, seg: 9, rows: 5 }); } k.ball(0.02, { at: [0.03, 0.16, -0.118], color: '#c62c2c', rough: 0.85, seg: 9, rows: 6 }); for (const x of [0.02, 0.06]) k.tube([[0.03, 0.16, -0.12], [x, 0.11, -0.15], [x + 0.01, 0.05, -0.155]], [0.01, 0.016, 0.005], { color: '#c62c2c', rough: 0.85, seg: 6 });
      const r = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; r.push([0.088, 0.075 + Math.cos(a) * 0.014, 0.0 + Math.sin(a) * 0.014]); } k.tube(r, 0.003, { ...GOLD, seg: 5 });
    });
    for (const [s] of SIDES) on(k, 'fore' + s, () => { k.loft([[-0.225, 0.058, 0.06], [-0.13, 0.062, 0.064]], { seg: 14, ...coat, dim: 1.3 }); k.loft([[-0.14, 0.064, 0.066], [-0.128, 0.064, 0.066]], { seg: 14, ...GOLD }); for (const x of [0.03, -0.03]) k.ball(0.009, { at: [x, -0.18, 0.056], ...GOLD, seg: 7, rows: 5 }); });
    /* One boot, and one leg made of wood. */
    on(k, 'shinL', () => k.loft([[-0.09, 0.082, 0.09], [-0.03, 0.09, 0.1]], { seg: 16, ...leather, dim: 1.25 }));
    return k;
  } };

  /* Bones on black: easy to see at night. */
  SUITS[21] = { bump: 0.5, back: -0.01, make() {
    const k = new CS.Sculpt(), night = { color: '#121318', rough: 0.95 }, bone = { color: '#efe9d6', rough: 0.55, glow: 0.22 }, rod = (list, r) => { k.tube(list, r, { ...bone, seg: 8 }); };
    figure(k, { top: night, low: night, arm: night, boot: night, glove: night });
    on(k, 'spine', () => {
      for (let i = 0; i < 9; i++) k.ball([0.021, 0.017, 0.016], { at: [0, -0.03 + i * 0.052, 0.124 + Math.sin((i / 9) * 2.6) * 0.012 - (i > 6 ? (i - 6) * 0.014 : 0)], ...bone, seg: 9, rows: 6 });
      for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const y = 0.15 + i * 0.057, w = [0.125, 0.148, 0.165, 0.166, 0.14][i], z = [0.12, 0.13, 0.136, 0.134, 0.12][i]; rod([[s * 0.012, y + 0.012, z + 0.006], [s * w * 0.62, y + 0.004, z * 0.93 + 0.004], [s * w * 1.05, y - 0.028, z * 0.48], [s * w * 1.12, y - 0.034, -0.01]], [0.0105, 0.0125, 0.011, 0.006]); }
      for (const s of [1, -1]) { rod([[s * 0.02, 0.455, 0.104], [s * 0.1, 0.472, 0.085], [s * 0.19, 0.458, 0.03]], [0.0125, 0.011, 0.0135]); k.slab([[0, 0.075], [0.03, 0.09], [0.075, 0.08], [0.085, 0.055], [0.068, -0.02], [0.046, -0.055], [0.032, -0.045]], 0.012, { at: [s * 0.06, 0.32, -0.128], rot: [0, s > 0 ? 0 : Math.PI, 0], ...bone }); }
      for (let i = 0; i < 9; i++) k.ball([0.019, 0.016, 0.015], { at: [0, -0.02 + i * 0.054, -0.122 - (i > 3 && i < 7 ? 0.01 : 0) + (i > 7 ? 0.02 : 0)], ...bone, seg: 8, rows: 5 });
    });
    on(k, 'hips', () => { for (const s of [1, -1]) { rod([[s * 0.02, -0.03, 0.118], [s * 0.07, 0.03, 0.12], [s * 0.13, 0.075, 0.085], [s * 0.152, 0.05, 0.03]], [0.016, 0.022, 0.022, 0.012]); rod([[s * 0.02, -0.03, 0.118], [s * 0.055, -0.07, 0.1], [s * 0.085, -0.04, 0.108]], [0.014, 0.013, 0.012]); } k.ball([0.024, 0.032, 0.016], { at: [0, 0.03, 0.118], ...bone, seg: 9, rows: 6 }); });
    on(k, 'head', () => {
      k.loft([[-0.06, 0.05, 0.055], [0.03, 0.06, 0.066]], { seg: 14, ...night });
      k.loft([[0.02, 0.04, 0.046, 0, 0.034], [0.05, 0.056, 0.068, 0, 0.024], [0.085, 0.07, 0.09, 0, 0.012], [0.12, 0.092, 0.108], [0.17, 0.103, 0.124, 0, -0.012], [0.22, 0.09, 0.11, 0, -0.016], [0.255, 0.05, 0.062, 0, -0.018], [0.268, 0.008, 0.01, 0, -0.018]], { seg: 24, ...bone });
      for (const s of [1, -1]) { k.ball([0.028, 0.03, 0.02], { at: [s * 0.039, 0.129, 0.094], ...INK, rough: 0.95, seg: 14, rows: 9 }); k.ball(0.0085, { at: [s * 0.037, 0.128, 0.112], color: '#ff5a2a', glow: 3, seg: 8, rows: 6 }); }
      k.slab([[0, 0.022], [0.014, -0.012], [0.004, -0.006], [-0.004, -0.006], [-0.014, -0.012]], 0.012, { at: [0, 0.092, 0.104], ...INK });
      k.box(0.086, 0.03, 0.012, { at: [0, 0.052, 0.088], ...INK, bevel: 0.004 }); for (let i = 0; i < 7; i++) for (const y of [0.0585, 0.0445]) k.box(0.0098, 0.0125, 0.01, { at: [(i - 3) * 0.0118, y, 0.094 - Math.abs(i - 3) * 0.0022], ...bone, bevel: 0.003 });
    });
    for (const [s] of SIDES) {
      on(k, 'arm' + s, () => { rod([[0, 0.0, 0.055], [0, -0.05, 0.06], [0, -0.2, 0.052], [0, -0.26, 0.05]], [0.022, 0.0125, 0.0115, 0.02]); rod([[0, 0.0, -0.055], [0, -0.05, -0.06], [0, -0.2, -0.052], [0, -0.26, -0.05]], [0.022, 0.0125, 0.0115, 0.02]); });
      on(k, 'fore' + s, () => { for (const z of [0.046, -0.044]) for (const x of [0.014, -0.014]) rod([[x, -0.02, z], [x * 1.3, -0.12, z * 1.05], [x * 0.8, -0.225, z * 0.9]], [0.011, 0.0085, 0.01]); for (let i = 0; i < 4; i++) rod([[(i - 1.5) * 0.017, -0.255, 0.04], [(i - 1.5) * 0.02, -0.29, 0.043], [(i - 1.5) * 0.019, -0.322, 0.03]], [0.0062, 0.0058, 0.005]); });
      on(k, 'leg' + s, () => { for (const z of [0.1, -0.098]) rod([[0, 0.0, z * 0.95], [0, -0.06, z], [0, -0.3, z * 0.82], [0, -0.4, z * 0.74]], [0.027, 0.016, 0.014, 0.026]); });
      on(k, 'shin' + s, () => { k.ball([0.027, 0.03, 0.014], { at: [0, 0.01, 0.07], ...bone, seg: 11, rows: 7 }); for (const z of [0.068, -0.086]) rod([[0, -0.05, z], [0, -0.17, z * 0.95], [0, -0.32, z * 0.78]], [0.02, 0.013, 0.017]); for (let i = 0; i < 4; i++) rod([[(i - 1.5) * 0.016, -0.4, 0.075], [(i - 1.5) * 0.02, -0.415, 0.13], [(i - 1.5) * 0.02, -0.432, 0.172]], [0.0075, 0.0068, 0.006]); });
    }
    return k;
  } };

  SUITS[22] = { bump: 0.14, tall: 1.98, hat: { at: [0, 0.035, 0], scale: 1.16 }, back: -0.03, make() {
    const k = new CS.Sculpt(), mail = { color: '#6d7479', rough: 0.55, metal: 0.55, paint: (x, y, z) => ({ dim: 0.7 + 0.4 * Math.abs(Math.sin(Math.atan2(x, z) * 26) * Math.sin(y * 170)) }) }, cloth = { color: '#1f4fa8', rough: 0.85 }, red = { color: '#c6242c', rough: 0.85 }, plate = { ...STEEL, wear: 0.05 };
    figure(k, { top: mail, low: mail, fore: plate, shin: plate, boot: plate, glove: { color: '#7c8489', rough: 0.35, metal: 0.6 } });
    on(k, 'spine', () => {
      /* A blue tabard with a golden camera on it, over a breastplate. */
      k.loft([[0.1, 0.168, 0.132], [0.2, 0.19, 0.146], [0.33, 0.208, 0.15], [0.42, 0.19, 0.126], [0.47, 0.12, 0.096]], { seg: 24, square: 2.3, ...plate });
      k.slab([[-0.11, 0.42], [0.11, 0.42], [0.115, -0.05], [-0.115, -0.05]], 0.014, { at: [0, 0, 0.146], rot: [0.02, 0, 0], ...cloth }); k.box(0.012, 0.47, 0.018, { at: [0.108, 0.185, 0.147], ...GOLD }); k.box(0.012, 0.47, 0.018, { at: [-0.108, 0.185, 0.147], ...GOLD });
      k.box(0.1, 0.066, 0.016, { at: [0, 0.27, 0.156], ...GOLD, bevel: 0.01 }); k.box(0.034, 0.018, 0.016, { at: [-0.02, 0.309, 0.156], ...GOLD, bevel: 0.005 }); k.can(0.024, 0.024, 0.02, { at: [0, 0.27, 0.16], rot: [Math.PI / 2, 0, 0], ...cloth, seg: 18 }); k.can(0.0135, 0.0135, 0.024, { at: [0, 0.27, 0.16], rot: [Math.PI / 2, 0, 0], ...GOLD, seg: 14 });
      strap(k, 0.0, 0.05, { color: '#4a2f1b', rough: 0.7 }, 1.06); k.box(0.06, 0.055, 0.02, { at: [0, 0.025, 0.156], ...GOLD });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.ball([0.088 - i * 0.008, 0.052, 0.094 - i * 0.006], { at: [s * (0.205 + i * 0.012), 0.45 - i * 0.045, 0], ...plate, seg: 18, rows: 10, dim: 1 - i * 0.06 });
    });
    on(k, 'hips', () => { k.slab([[-0.11, 0.1], [0.11, 0.1], [0.125, -0.24], [0, -0.3], [-0.125, -0.24]], 0.014, { at: [0, 0, 0.128], rot: [-0.05, 0, 0], ...cloth }); k.slab([[-0.11, 0.1], [0.11, 0.1], [0.125, -0.24], [0, -0.3], [-0.125, -0.24]], 0.014, { at: [0, 0, -0.128], rot: [0.05, 0, 0], ...cloth }); for (const s of [1, -1]) k.slab([[-0.07, 0.08], [0.07, 0.08], [0.06, -0.12], [-0.06, -0.12]], 0.02, { at: [s * 0.178, 0, 0], rot: [0, Math.PI / 2, s * 0.14], ...plate }); });
    on(k, 'head', () => {
      k.loft([[-0.055, 0.105, 0.112], [-0.02, 0.1, 0.112], [0.05, 0.105, 0.128, 0, 0.004], [0.13, 0.112, 0.134], [0.2, 0.106, 0.126, 0, -0.006], [0.255, 0.072, 0.09, 0, -0.012], [0.284, 0.012, 0.016, 0, -0.012]], { seg: 26, ...plate });
      /* The visor: a slit to see through and holes to breathe through. */
      k.loft([[0.02, 0.106, 0.146, 0, 0.004], [0.06, 0.112, 0.166, 0, 0.004], [0.106, 0.115, 0.152]], { seg: 26, ...plate, dim: 1.12 }); k.loft([[0.112, 0.1145, 0.1365], [0.136, 0.1145, 0.1365]], { seg: 26, ...INK }); k.box(0.11, 0.008, 0.02, { at: [0, 0.124, 0.13], color: '#7fd4ff', glow: 1.3, bevel: 0.003 });
      k.loft([[0.136, 0.117, 0.142], [0.156, 0.116, 0.14]], { seg: 26, ...GOLD }); for (const s of [1, -1]) { k.ball(0.017, { at: [s * 0.115, 0.124, 0], ...GOLD, seg: 12, rows: 8 }); for (let i = 0; i < 6; i++) k.ball(0.0052, { at: [s * (0.026 + (i % 3) * 0.016), 0.052 + Math.floor(i / 3) * 0.018, 0.158 - (i % 3) * 0.006], ...INK, seg: 6, rows: 4 }); }
      k.can(0.012, 0.02, 0.03, { at: [0, 0.288, -0.02], ...GOLD, seg: 12 }); for (let i = 0; i < 7; i++) { const s = (i - 3) * 0.006; k.tube([[s, 0.29, -0.02], [s * 1.6, 0.36 + (i % 2) * 0.015, -0.05], [s * 2.2, 0.37 + (i % 3) * 0.012, -0.13], [s * 2.4, 0.29 - (i % 2) * 0.02, -0.2]], [0.012, 0.022, 0.024, 0.004], { ...red, dim: 0.82 + (i % 3) * 0.14, seg: 8 }); }
    });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => { k.loft([[-0.25, 0.062, 0.064], [-0.1, 0.07, 0.072]], { seg: 16, ...plate }); k.ball([0.062, 0.05, 0.066], { at: [0, -0.285, 0], ...plate, seg: 14, rows: 8 }); });
      on(k, 'fore' + s, () => { k.loft([[-0.235, 0.064, 0.066], [-0.18, 0.052, 0.054], [-0.05, 0.058, 0.06]], { seg: 16, ...plate, dim: 1.08 }); k.loft([[-0.24, 0.066, 0.068], [-0.228, 0.066, 0.068]], { seg: 16, ...GOLD }); });
      on(k, 'leg' + s, () => k.loft([[-0.38, 0.076, 0.086], [-0.2, 0.09, 0.1], [-0.08, 0.099, 0.11]], { seg: 16, ...plate }));
      on(k, 'shin' + s, () => { k.ball([0.07, 0.066, 0.05], { at: [0, 0.015, 0.045], ...plate, seg: 14, rows: 9 }); k.slab([[-0.008, 0.05], [0.008, 0.05], [0.008, -0.05], [-0.008, -0.05]], 0.02, { at: [0, 0.012, 0.09], ...GOLD }); k.ball([0.03, 0.03, 0.012], { at: [d * 0.07, 0.015, 0.03], rot: [0, d * 1.3, 0], ...GOLD, seg: 12, rows: 7 }); });
    }
    return k;
  } };

  SUITS[23] = { bump: 0.04, tall: 1.98, hat: { at: [0, 0.03, 0], scale: 1.12 }, back: -0.03, make() {
    const k = new CS.Sculpt(), shell = { color: '#dfe5e8', rough: 0.32, metal: 0.2 }, blue = { color: '#1f9fb8', rough: 0.35, metal: 0.25 }, dark = { color: '#23282d', rough: 0.55, metal: 0.4 }, LIT = { color: '#5dfcff', glow: 2.4, rough: 0.2 }, orange = { color: '#ff8a2a', rough: 0.35 };
    const ribs = (n, y, step, r) => { for (let i = 0; i < n; i++) k.loft([[y - i * step - step * 0.36, r, r], [y - i * step, r * 1.18, r * 1.18], [y - i * step + step * 0.36, r, r]], { seg: 14, ...dark, dim: i % 2 ? 1.5 : 1 }); };
    on(k, 'hips', () => { k.loft([[-0.13, 0.11, 0.09], [-0.05, 0.15, 0.115], [0.04, 0.15, 0.115]], { seg: 20, square: 5, ...blue }); k.loft([[0.03, 0.1, 0.085], [0.13, 0.1, 0.085]], { seg: 18, ...dark }); k.box(0.07, 0.05, 0.02, { at: [0, -0.05, 0.118], ...orange }); });
    on(k, 'spine', () => {
      ribs(3, 0.02, 0.034, 0.1);
      k.box(0.4, 0.4, 0.27, { at: [0, 0.255, 0], ...shell, bevel: 0.05, taper: [1.08, 1.02] }); k.box(0.42, 0.05, 0.285, { at: [0, 0.1, 0], ...blue, bevel: 0.015 });
      /* A screen on the chest with a heartbeat on it. */
      k.box(0.24, 0.17, 0.02, { at: [0, 0.3, 0.134], ...dark, bevel: 0.012 }); k.box(0.215, 0.145, 0.012, { at: [0, 0.3, 0.142], color: '#0c2a30', rough: 0.15, bevel: 0.006 }); k.tube([[-0.1, 0.29, 0.15], [-0.05, 0.29, 0.15], [-0.03, 0.345, 0.15], [0, 0.245, 0.15], [0.022, 0.32, 0.15], [0.04, 0.29, 0.15], [0.1, 0.29, 0.15]], 0.0045, { ...LIT, seg: 5 });
      for (let i = 0; i < 3; i++) k.ball([0.015, 0.015, 0.01], { at: [-0.07 + i * 0.045, 0.165, 0.14], color: ['#ff4a3a', '#ffd23c', '#5dff7a'][i], glow: 1.8, seg: 10, rows: 6 }); for (let i = 0; i < 4; i++) k.box(0.05, 0.007, 0.01, { at: [0.095, 0.182 - i * 0.012, 0.139], ...dark, bevel: 0.002 });
      for (const s of [1, -1]) { k.can(0.075, 0.075, 0.06, { at: [s * 0.225, 0.42, 0], rot: [0, 0, Math.PI / 2], ...blue, seg: 22 }); k.can(0.045, 0.045, 0.066, { at: [s * 0.228, 0.42, 0], rot: [0, 0, Math.PI / 2], ...orange, seg: 18 }); for (const y of [0.13, 0.41]) k.ball(0.011, { at: [s * 0.175, y, 0.134], ...dark, seg: 7, rows: 5 }); }
      k.can(0.06, 0.06, 0.07, { at: [0, 0.485, 0], ...dark, seg: 18 }); k.loft([[0.47, 0.075, 0.075], [0.487, 0.075, 0.075]], { seg: 18, ...orange });
    });
    on(k, 'head', () => {
      k.box(0.25, 0.21, 0.23, { at: [0, 0.12, 0], ...shell, bevel: 0.045 }); k.box(0.262, 0.03, 0.242, { at: [0, 0.035, 0], ...blue, bevel: 0.01 });
      k.box(0.2, 0.09, 0.02, { at: [0, 0.14, 0.11], color: '#0d1c22', rough: 0.12, metal: 0.3, bevel: 0.02 }); for (const s of [1, -1]) { k.ball([0.026, 0.026, 0.012], { at: [s * 0.045, 0.142, 0.12], ...LIT, seg: 16, rows: 8 }); k.can(0.04, 0.04, 0.03, { at: [s * 0.135, 0.13, 0], rot: [0, 0, Math.PI / 2], ...orange, seg: 18 }); k.can(0.02, 0.02, 0.05, { at: [s * 0.14, 0.13, 0], rot: [0, 0, Math.PI / 2], ...dark, seg: 14 }); }
      for (let i = 0; i < 5; i++) k.box(0.014, 0.028, 0.012, { at: [(i - 2) * 0.022, 0.066, 0.115], ...(i === 2 ? LIT : dark), bevel: 0.003 });
      k.tube([[0.05, 0.22, -0.02], [0.055, 0.29, -0.025], [0.07, 0.335, -0.03]], [0.008, 0.006, 0.005], { ...STEEL, seg: 7 }); k.ball(0.019, { at: [0.072, 0.35, -0.03], color: '#ff5a3a', glow: 2.6, seg: 12, rows: 8 });
    });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => { ribs(6, -0.02, 0.036, 0.042); k.ball([0.058, 0.05, 0.06], { at: [0, -0.275, 0], ...blue, seg: 14, rows: 8 }); });
      on(k, 'fore' + s, () => { k.loft([[-0.225, 0.062, 0.062], [-0.2, 0.068, 0.068], [-0.06, 0.056, 0.056], [-0.03, 0.045, 0.045]], { seg: 18, square: 3, ...shell }); k.loft([[-0.2, 0.0705, 0.0705], [-0.185, 0.07, 0.07]], { seg: 18, square: 3, ...LIT, glow: 1.4 }); k.can(0.042, 0.042, 0.03, { at: [0, -0.24, 0], ...dark, seg: 14 }); for (const [x, z] of [[0.032, 0.02], [-0.032, 0.02], [0, -0.034]]) k.tube([[x * 0.8, -0.25, z], [x * 1.35, -0.285, z * 1.35], [x * 0.9, -0.325, z * 0.9]], [0.012, 0.013, 0.008], { ...blue, seg: 8 }); });
      on(k, 'leg' + s, () => { k.ball([0.075, 0.07, 0.08], { at: [0, -0.02, 0], ...dark, seg: 14, rows: 8 }); ribs(3, -0.09, 0.04, 0.056); k.loft([[-0.42, 0.075, 0.08], [-0.24, 0.085, 0.092], [-0.2, 0.07, 0.076]], { seg: 18, square: 3.4, ...shell }); });
      on(k, 'shin' + s, () => { k.can(0.055, 0.055, 0.15, { at: [0, 0, 0], rot: [0, 0, Math.PI / 2], ...orange, seg: 18 }); k.loft([[-0.38, 0.09, 0.1], [-0.12, 0.076, 0.082], [-0.05, 0.062, 0.066]], { seg: 20, square: 3.4, ...shell }); k.box(0.016, 0.16, 0.012, { at: [0, -0.21, 0.094], ...LIT, glow: 1.5, bevel: 0.004 }); k.box(0.17, 0.09, 0.28, { at: [d * 0.004, -0.425, 0.045], ...blue, bevel: 0.03, taper: [0.82, 0.76] }); k.box(0.172, 0.024, 0.284, { at: [d * 0.004, -0.458, 0.045], ...dark, bevel: 0.008 }); });
    }
    return k;
  } };

  /* A dinosaur pyjama: your face looks out of its mouth. */
  SUITS[24] = { bump: 0.7, tall: 2.0, hat: { at: [0, 0.135, 0], scale: 1.16 }, back: -0.09, make() {
    const k = new CS.Sculpt(), skin = '#4fae3c', fur = { rough: 0.9, paint: (x, y, z) => ({ color: skin, dim: Math.sin(x * 34 + 1) * Math.sin(y * 29) * Math.sin(z * 31 + 2) > 0.34 ? 0.68 : 1 }) }, belly = { color: '#f3e7a6', rough: 0.9 }, spike = { color: '#ff8a2a', rough: 0.8 }, claw = { color: '#fbf6e6', rough: 0.5 };
    figure(k, { top: fur, fat: 1.18, glove: { color: skin, rough: 0.9 }, boot: { color: skin, rough: 0.9 } });
    const fin = (y, z, h, a = 0) => k.place({ at: [0, y, z], rot: [a, 0, 0] }, () => k.slab([[-0.03, -h * 0.55], [h * 0.95, -h * 0.05], [-0.03, h * 0.55]], 0.036, { rot: [0, Math.PI / 2, 0], ...spike, bevel: 0.012 }));
    on(k, 'spine', () => {
      k.loft([[-0.06, 0.205, 0.165], [0.05, 0.226, 0.19], [0.18, 0.232, 0.194], [0.32, 0.222, 0.174], [0.43, 0.2, 0.14], [0.5, 0.15, 0.125]], { seg: 26, ...fur });
      k.ball([0.165, 0.27, 0.12], { at: [0, 0.17, 0.098], seg: 24, rows: 16, rough: 0.9, paint: (x, y) => ({ color: belly.color, dim: Math.abs(Math.sin(y * 44)) < 0.24 ? 0.78 : 1 }) });
      for (let i = 0; i < 4; i++) fin(0.02 + i * 0.125, -0.178 + (i === 3 ? 0.032 : 0), 0.095);
    });
    on(k, 'hips', () => { const p = [[0, 0.03, -0.08], [0, -0.04, -0.23], [0, -0.17, -0.38], [0.03, -0.31, -0.5], [0.1, -0.4, -0.63], [0.17, -0.41, -0.74]]; k.tube(p, [0.16, 0.135, 0.1, 0.07, 0.042, 0.006], { ...fur, seg: 16 }); [[0.105, -0.2, 0.082, 0.5], [0.0, -0.345, 0.072, 0.72], [-0.165, -0.47, 0.06, 0.8], [-0.29, -0.585, 0.046, 0.55]].forEach(([y, z, h, a], i) => k.place({ at: [i > 1 ? 0.03 + (i - 2) * 0.04 : 0, 0, 0] }, () => fin(y, z, h, a))); });
    on(k, 'head', () => {
      face(k, { z: 0.035 });
      /* The head of the animal, open in front, with teeth around you. */
      const p = [], t = [], n = 26, rows = [[-0.06, 0.13, 0.12, -0.02], [0.02, 0.15, 0.142, -0.022], [0.12, 0.16, 0.158, -0.022], [0.22, 0.15, 0.16, -0.012], [0.29, 0.122, 0.155, 0.014]], gap = 0.86;
      rows.forEach(([y, rx, rz, z], j) => { for (let i = 0; i <= n; i++) { const a = gap + (i / n) * (TAU - gap * 2); p.push(Math.sin(a) * rx, y, z + Math.cos(a) * rz); } if (j) for (let i = 0; i < n; i++) { const a = (j - 1) * (n + 1) + i, b = a + n + 1; t.push(a, a + 1, b + 1, a, b + 1, b); } }); k.raw(p, null, t, fur);
      k.ball([0.142, 0.092, 0.19], { at: [0, 0.29, 0.046], ...fur, seg: 24, rows: 14 }); k.ball([0.098, 0.05, 0.075], { at: [0, 0.268, 0.19], ...fur, seg: 18, rows: 10 });
      for (const s of [1, -1]) {
        k.ball([0.042, 0.046, 0.04], { at: [s * 0.084, 0.362, 0.052], color: skin, rough: 0.9, seg: 14, rows: 9 }); k.ball([0.032, 0.035, 0.024], { at: [s * 0.09, 0.366, 0.075], ...WHITE, seg: 14, rows: 9 }); k.ball([0.015, 0.021, 0.012], { at: [s * 0.088, 0.366, 0.094], ...INK, rough: 0.15, seg: 10, rows: 7 }); k.ball([0.011, 0.008, 0.008], { at: [s * 0.032, 0.296, 0.253], ...INK, seg: 8, rows: 5 });
        k.tube([[s * 0.116, 0.232, 0.085], [s * 0.112, 0.12, 0.092], [s * 0.095, 0.0, 0.09], [s * 0.04, -0.05, 0.098]], [0.016, 0.0165, 0.016, 0.014], { color: skin, rough: 0.9, dim: 0.85, seg: 8 });
        for (let i = 0; i < 3; i++) k.can(0.013, 0.001, 0.034, { at: [s * (0.097 - i * 0.004), 0.178 - i * 0.052, 0.102], rot: [0, 0, s * 1.45], ...claw, seg: 8 });
      }
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.33; k.can(0.001, 0.0145, 0.042, { at: [Math.sin(a) * 0.094, 0.212 + (Math.abs(i - 3) === 3 ? 0.006 : 0), 0.158 + Math.cos(a) * 0.072], ...claw, seg: 8 }); }
      for (let i = 0; i < 3; i++) fin(0.1 + i * 0.1, -0.168 + i * 0.022 + (i === 2 ? 0.05 : 0), 0.085, [0, -0.15, -0.6][i]);
    });
    for (const [s] of SIDES) { on(k, 'fore' + s, () => { for (let i = 0; i < 3; i++) k.can(0.0125, 0.001, 0.036, { at: [(i - 1) * 0.024, -0.327, 0.018], rot: [Math.PI, 0, 0], ...claw, seg: 7 }); }); on(k, 'shin' + s, () => { k.loft([[-0.47, 0.072, 0.13, 0, 0.05], [-0.42, 0.078, 0.134, 0, 0.05], [-0.36, 0.076, 0.096, 0, 0.02], [-0.24, 0.078, 0.084]], { seg: 16, ...fur }); for (let i = 0; i < 3; i++) k.ball([0.0155, 0.017, 0.028], { at: [(i - 1) * 0.044, -0.448, 0.176 - Math.abs(i - 1) * 0.012], ...claw, seg: 9, rows: 6 }); }); }
    return k;
  } };

  /* A superhero. The cape is a piece of its own, because it moves in the wind. */
  SUITS[25] = { bump: 0.16, back: -0.05, make() {
    const k = new CS.Sculpt(), blue = { color: '#1d49c0', rough: 0.45 }, red = { color: '#d81f2e', rough: 0.4 }, hair = { color: '#1a1412', rough: 0.45 };
    figure(k, { top: blue, low: blue, fore: red, glove: red, shin: red, boot: red, square: 2.2 });
    on(k, 'spine', () => {
      /* Muscles. */
      for (const s of [1, -1]) { k.ball([0.088, 0.062, 0.046], { at: [s * 0.08, 0.335, 0.1], ...blue, seg: 18, rows: 10 }); k.ball([0.06, 0.055, 0.075], { at: [s * 0.195, 0.43, 0], ...blue, seg: 14, rows: 9 }); for (let i = 0; i < 3; i++) k.ball([0.038, 0.03, 0.02], { at: [s * 0.04, 0.21 - i * 0.056, 0.115], ...blue, seg: 12, rows: 8 }); }
      k.slab([[-0.088, 0.058], [0.088, 0.058], [0.098, 0.018], [0, -0.092], [-0.098, 0.018]], 0.016, { at: [0, 0.345, 0.146], ...GOLD }); k.slab([[-0.076, 0.048], [0.076, 0.048], [0.084, 0.015], [0, -0.077], [-0.084, 0.015]], 0.022, { at: [0, 0.345, 0.146], ...red });
      /* The letter of the game: a small golden camera. */
      k.box(0.072, 0.044, 0.028, { at: [0, 0.35, 0.146], ...GOLD, bevel: 0.007 }); k.box(0.022, 0.012, 0.028, { at: [-0.014, 0.377, 0.146], ...GOLD, bevel: 0.004 }); k.can(0.0155, 0.0155, 0.034, { at: [0, 0.35, 0.146], rot: [Math.PI / 2, 0, 0], ...red, seg: 16 });
      strap(k, -0.025, 0.035, GOLD, 1.02); k.ball([0.04, 0.04, 0.02], { at: [0, 0.005, 0.124], ...GOLD, seg: 16, rows: 9 }); k.ball([0.024, 0.024, 0.016], { at: [0, 0.005, 0.135], ...red, seg: 14, rows: 8 });
      for (const s of [1, -1]) k.ball(0.022, { at: [s * 0.11, 0.462, 0.085], ...GOLD, seg: 12, rows: 8 }); k.loft([[0.44, 0.13, 0.108], [0.49, 0.115, 0.1], [0.525, 0.085, 0.085]], { seg: 20, open: true, ...red });
    });
    on(k, 'hips', () => k.loft([[-0.125, 0.106, 0.095], [-0.03, 0.17, 0.125], [0.05, 0.168, 0.124], [0.1, 0.16, 0.116]], { seg: 18, square: 2.3, ...red }));
    on(k, 'head', () => {
      face(k);
      for (const s of [1, -1]) k.ball([0.034, 0.028, 0.014], { at: [s * 0.036, 0.129, 0.0905], rot: [0, s * 0.3, 0], ...red, seg: 14, rows: 8 }); k.box(0.03, 0.018, 0.012, { at: [0, 0.133, 0.1], ...red, bevel: 0.005 });
      for (const s of [1, -1]) { k.ball([0.0185, 0.0165, 0.01], { at: [s * 0.036, 0.129, 0.101], ...WHITE, glow: 0.3, seg: 12, rows: 8 }); k.tube([[s * 0.064, 0.135, 0.078], [s * 0.088, 0.14, 0.03], [s * 0.09, 0.145, -0.03]], [0.013, 0.009, 0.007], { ...red, seg: 7 }); k.ball([0.012, 0.02, 0.014], { at: [s * 0.086, 0.11, 0], ...SKIN, seg: 8, rows: 6 }); }
      k.loft([[0.1, 0.07, 0.06, 0, -0.052], [0.16, 0.093, 0.09, 0, -0.026], [0.205, 0.09, 0.106, 0, -0.012], [0.245, 0.066, 0.084, 0, -0.012], [0.265, 0.02, 0.03, 0, -0.012]], { seg: 22, ...hair });
      k.tube([[-0.05, 0.22, 0.06], [0.0, 0.262, 0.075], [0.045, 0.25, 0.09], [0.05, 0.21, 0.105], [0.025, 0.195, 0.108]], [0.028, 0.034, 0.026, 0.014, 0.004], { ...hair, seg: 10 });
    });
    for (const [s] of SIDES) { on(k, 'arm' + s, () => k.ball([0.066, 0.085, 0.07], { at: [0, -0.12, 0.006], ...blue, seg: 14, rows: 9 })); on(k, 'fore' + s, () => k.loft([[-0.06, 0.066, 0.068], [-0.02, 0.058, 0.06]], { seg: 16, ...red })); on(k, 'shin' + s, () => k.loft([[-0.06, 0.084, 0.094], [0.02, 0.075, 0.085], [0.045, 0.05, 0.075, 0, 0.015]], { seg: 16, ...red })); }
    return k;
  }, cape: { bone: 'spine', at: [0, 0.455, -0.1], make(k) {
    const p = [], t = [], W = 14, H = 12, at = (i, j) => { const u = i / W - 0.5, v = j / H, w = 0.3 + 0.34 * v, fold = Math.cos(u * 22) * 0.02 * (0.3 + v); return [u * w * 1.25, -v * 1.02, -0.055 - v * 0.16 - Math.cos(u * 3) * 0.05 * (1 - v) + (1 - Math.cos(u * 3)) * 0.12 + fold]; };
    for (const side of [0, 1]) { const base = p.length / 3; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const [x, y, z] = at(i, j); p.push(x, y, z + side * 0.008); } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = base + j * (W + 1) + i, b = a + W + 1; if (side) t.push(a, b, b + 1, a, b + 1, a + 1); else t.push(a, b + 1, b, a, a + 1, b + 1); } }
    k.raw(p, null, t, { color: '#d81f2e', rough: 0.7 });
  }, move(m, t, b) { const v = Math.min(1, b.rushing || 0); m.rotation.x = 0.06 + v * 0.55 + Math.sin(t * (2.2 + v * 6)) * (0.03 + v * 0.06); m.rotation.z = Math.sin(t * 1.3) * 0.025; } } };

  /* The pirate stands on a wooden leg: the figure above gave that side a boot, so here is the pirate again without it. */
  const pirate = SUITS[20].make;
  SUITS[20].make = () => {
    const k = pirate(), bone = 11, keep = [], p = [], wood = { color: '#a8733c', rough: 0.7, paint: (x, y, z) => ({ dim: 0.82 + 0.2 * Math.sin(Math.atan2(x, z) * 7 + y * 30) }) };
    /* Throw away what belongs to that shin. */
    for (let i = 0; i < k.b.length; i++) { keep.push(k.b[i] === bone ? -1 : p.length); if (keep[i] >= 0) p.push(i); }
    const pick = (a, n) => p.flatMap((i) => a.slice(i * n, i * n + n)), tris = [];
    for (let i = 0; i < k.i.length; i += 3) if (keep[k.i[i]] >= 0) tris.push(keep[k.i[i]], keep[k.i[i + 1]], keep[k.i[i + 2]]);
    Object.assign(k, { n: pick(k.n, 3), c: pick(k.c, 3), s: pick(k.s, 4), b: pick(k.b, 1), i: tris }); k.p = pick(k.p, 3);
    on(k, 'shinR', () => { k.loft([[-0.13, 0.05, 0.052], [-0.06, 0.085, 0.092], [0.03, 0.082, 0.088]], { seg: 16, color: '#5a3a20', rough: 0.7 }); k.loft([[-0.47, 0.03, 0.03], [-0.44, 0.03, 0.03], [-0.2, 0.033, 0.033], [-0.11, 0.05, 0.05]], { seg: 14, ...wood }); k.loft([[-0.47, 0.035, 0.035], [-0.435, 0.035, 0.035]], { seg: 14, ...STEEL, dim: 0.6 }); k.loft([[-0.1, 0.07, 0.074], [-0.085, 0.074, 0.078]], { seg: 16, ...GOLD }); });
    return k;
  };
})();
