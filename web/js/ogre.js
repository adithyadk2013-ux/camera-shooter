/* Camera Shooter - what the four modes of version 3.9 need to look at: the giant, a snowman, and what everybody has in their hands
   there: a tree for a club, snowballs, a gun full of paint, a ball of paint and a rock. They are used by crowd.js.                   */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, { on, figure } = CS.TAILOR, F = CS.forge, { BUILD, KIT, SWINGS, TIME, fist, grip, guard, rightHand, leftUnder, GUNMETAL, BLACK, SILVER } = F;
  const TAU = Math.PI * 2, { sin, cos, abs } = Math, SIDES = [['L', 1], ['R', -1]];
  const SKIN = { color: '#c78f68', rough: 0.72 }, FUR = { color: '#6b4527', rough: 1 }, PALE = { color: '#a87f52', rough: 1 }, HIDE = { color: '#5a3a22', rough: 0.85 }, DARK = { color: '#33231a', rough: 0.9 }, BEARD = { color: '#c4541c', rough: 0.95 }, IRON = { color: '#8d979d', rough: 0.35, metal: 0.8, wear: 0.4 }, HORN = { color: '#e9dfc6', rough: 0.5 }, GOLD = { color: '#e2a52c', rough: 0.3, metal: 0.6 };

  /* Tufts all around, one row over the other. at: how wide the ring is, long: how far they hang. */
  function tufts(k, y, rx, rz, n, long, look, { z = 0, out = 0.35, from = 0, to = TAU, r = 0.024 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = from + ((i + 0.5) / n) * (to - from), wild = 0.8 + 0.4 * abs(sin(i * 5.3 + y * 40)), s = sin(a), c = cos(a), l = long * wild;
      k.tube([[s * rx * 0.96, y, z + c * rz * 0.96], [s * (rx + l * out * 0.7), y - l * 0.55, z + c * (rz + l * out * 0.7)], [s * (rx + l * out * 0.55), y - l, z + c * (rz + l * out * 0.55)]], [r, r * 0.8, 0.002], { ...look, dim: 0.78 + 0.34 * abs(sin(i * 3.7 + y * 17)), seg: 5 });
    }
  }

  /* As tall as a house, with a tree in the hand. He is not a bad one, only very big. */
  CS.SUITS[CS.TEAM.troll] = { bump: 0.9, tall: 2.05, make() {
    const k = new CS.Sculpt(), pants = { color: '#4d5a3f', rough: 0.95, paint: (x, y) => ({ dim: 0.86 + 0.16 * abs(sin(x * 60) * sin(y * 60)) }) };
    figure(k, { top: SKIN, low: pants, arm: SKIN, fore: SKIN, shin: SKIN, boot: SKIN, glove: SKIN, fat: 1.12 });
    on(k, 'hips', () => {
      k.loft([[-0.15, 0.15, 0.12], [-0.06, 0.215, 0.165], [0.06, 0.225, 0.18], [0.12, 0.215, 0.17]], { seg: 20, square: 2.3, ...pants });
      /* A skirt of fur over the trousers. */
      tufts(k, 0.02, 0.222, 0.176, 18, 0.2, FUR, { out: 0.18, r: 0.034 }); tufts(k, 0.07, 0.224, 0.18, 16, 0.15, PALE, { out: 0.2, r: 0.03 });
    });
    on(k, 'spine', () => {
      /* A real belly. */
      k.loft([[-0.06, 0.2, 0.16, 0, 0.012], [0.03, 0.225, 0.2, 0, 0.032], [0.12, 0.232, 0.21, 0, 0.038], [0.22, 0.228, 0.19, 0, 0.022], [0.33, 0.235, 0.16, 0, 0.002], [0.43, 0.215, 0.135, 0, -0.008], [0.5, 0.13, 0.1, 0, -0.008], [0.55, 0.08, 0.08]], { seg: 24, ...SKIN });
      k.ball([0.014, 0.018, 0.008], { at: [0, 0.075, 0.236], ...SKIN, dim: 0.55, seg: 9, rows: 6 });
      /* The belt and its buckle. */
      k.loft([[-0.075, 0.214, 0.176, 0, 0.012], [0.0, 0.224, 0.194, 0, 0.026]], { seg: 24, ...DARK, open: true }); k.loft([[-0.075, 0.214, 0.176, 0, 0.012], [-0.074, 0.18, 0.14, 0, 0.012]], { seg: 24, ...DARK, open: true }); k.loft([[0.001, 0.19, 0.16, 0, 0.026], [0.0, 0.224, 0.194, 0, 0.026]], { seg: 24, ...DARK, open: true });
      k.place({ at: [0, -0.034, 0.212], rot: [-0.12, 0, 0] }, () => { k.can(0.056, 0.056, 0.022, { rot: [Math.PI / 2, 0, 0], seg: 20, ...GOLD }); k.can(0.038, 0.034, 0.012, { at: [0, 0, 0.014], rot: [Math.PI / 2, 0, 0], seg: 18, ...IRON }); for (let i = 0; i < 8; i++) k.ball(0.0065, { at: [sin((i / 8) * TAU) * 0.047, cos((i / 8) * TAU) * 0.047, 0.012], ...GOLD, dim: 0.75, seg: 7, rows: 5 }); });
      /* A vest of fur, open in front. */
      const rows = [[0.03, 0.236, 0.212, 0.034], [0.13, 0.243, 0.222, 0.04], [0.23, 0.241, 0.204, 0.024], [0.33, 0.25, 0.174, 0.002], [0.42, 0.232, 0.15, -0.008], [0.49, 0.15, 0.115, -0.008]], open = 0.55, n = 26, p = [], t = [];
      rows.forEach(([y, rx, rz, z], j) => { for (let i = 0; i <= n; i++) { const a = open + (i / n) * (TAU - open * 2); p.push(sin(a) * rx, y, z + cos(a) * rz); } if (j) for (let i = 0; i < n; i++) { const a = (j - 1) * (n + 1) + i, b = a + n + 1; t.push(a, a + 1, b + 1, a, b + 1, b); } });
      k.raw(p, null, t, HIDE);
      for (const [y, rx, rz, z, l] of [[0.06, 0.238, 0.214, 0.036, 0.1], [0.15, 0.243, 0.222, 0.04, 0.1], [0.24, 0.243, 0.204, 0.022, 0.1], [0.33, 0.25, 0.176, 0.002, 0.1]]) tufts(k, y, rx, rz, 17, l, FUR, { z, out: 0.24, from: open, to: TAU - open, r: 0.027 });
      for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const u = i / 6, y = 0.05 + u * 0.4, q = rows.findIndex((r) => r[0] >= y) || 1, a = rows[Math.max(0, q - 1)], b = rows[Math.max(1, q)], f = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), rx = a[1] + (b[1] - a[1]) * f, rz = a[2] + (b[2] - a[2]) * f, z = a[3] + (b[3] - a[3]) * f; k.ball([0.028, 0.034, 0.024], { at: [s * sin(open) * rx, y, z + cos(open) * rz], ...PALE, dim: 0.85 + 0.25 * abs(sin(i * 4)), seg: 8, rows: 6 }); }
      /* Fur around the neck, and three teeth on a string. */
      tufts(k, 0.5, 0.17, 0.125, 20, 0.11, PALE, { z: -0.008, out: 0.85, r: 0.032 }); tufts(k, 0.53, 0.13, 0.1, 15, 0.09, FUR, { z: -0.008, out: 1, r: 0.03 });
      for (const [x, l] of [[-0.05, 0.05], [0, 0.066], [0.05, 0.05]]) k.can(0.002, 0.013, l, { at: [x, 0.375 - (abs(x) < 0.01 ? 0.012 : 0), 0.172 - abs(x) * 0.25], rot: [0.18, 0, 0], ...HORN, seg: 8 });
      k.tube([[-0.12, 0.45, 0.11], [-0.05, 0.405, 0.163], [0, 0.395, 0.172], [0.05, 0.405, 0.163], [0.12, 0.45, 0.11]], 0.005, { ...DARK, seg: 5 });
    });
    on(k, 'head', () => {
      /* A small head on a thick neck. */
      k.loft([[-0.06, 0.075, 0.08, 0, 0], [0.01, 0.084, 0.088, 0, 0.008], [0.06, 0.098, 0.106, 0, 0.012], [0.12, 0.096, 0.108, 0, 0.004], [0.19, 0.086, 0.1, 0, -0.004], [0.235, 0.05, 0.06, 0, -0.008], [0.25, 0.01, 0.01, 0, -0.008]], { seg: 22, ...SKIN });
      k.ball([0.03, 0.028, 0.034], { at: [0, 0.098, 0.12], color: '#d98a68', rough: 0.6, seg: 14, rows: 9 }); for (const s of [1, -1]) k.ball([0.016, 0.014, 0.018], { at: [s * 0.024, 0.09, 0.113], color: '#d98a68', rough: 0.6, seg: 9, rows: 6 });
      for (const s of [1, -1]) {
        k.ball([0.019, 0.019, 0.012], { at: [s * 0.043, 0.135, 0.099], color: '#f6f4ee', rough: 0.3, seg: 12, rows: 8 }); k.ball([0.0095, 0.011, 0.007], { at: [s * 0.04, 0.133, 0.1085], color: '#2a5a86', rough: 0.15, seg: 9, rows: 6 }); k.ball([0.005, 0.006, 0.004], { at: [s * 0.0395, 0.133, 0.1145], color: '#101010', rough: 0.1, seg: 7, rows: 5 });
        k.tube([[s * 0.012, 0.158, 0.112], [s * 0.042, 0.168, 0.108], [s * 0.08, 0.152, 0.082]], [0.0125, 0.015, 0.005], { ...BEARD, seg: 7 });
        /* Ears with a ring. */
        k.ball([0.014, 0.032, 0.024], { at: [s * 0.102, 0.11, -0.004], rot: [0, s * 0.4, s * -0.15], ...SKIN, dim: 0.92, seg: 10, rows: 7 }); const r = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU; r.push([s * 0.106, 0.068 + cos(a) * 0.015, sin(a) * 0.015]); } k.tube(r, 0.0036, { ...GOLD, seg: 5 });
      }
      /* The beard: a big one, with two braids. */
      k.loft([[-0.12, 0.012, 0.012, 0, 0.115], [-0.07, 0.056, 0.036, 0, 0.1], [0.0, 0.092, 0.07, 0, 0.056], [0.05, 0.102, 0.094, 0, 0.026], [0.08, 0.1, 0.1, 0, 0.012]], { seg: 20, ...BEARD, paint: (x, y) => ({ dim: 0.74 + 0.4 * abs(sin(x * 95 + y * 22)) }) });
      for (const s of [1, -1]) {
        k.tube([[s * 0.006, 0.07, 0.126], [s * 0.04, 0.062, 0.124], [s * 0.085, 0.036, 0.09], [s * 0.1, 0.0, 0.07]], [0.018, 0.018, 0.013, 0.004], { ...BEARD, dim: 1.12, seg: 8 });
        for (let i = 0; i < 5; i++) k.ball([0.021 - i * 0.002, 0.02, 0.02 - i * 0.002], { at: [s * (0.046 + (i % 2) * 0.004), -0.06 - i * 0.03, 0.105 + i * 0.006], ...BEARD, dim: 0.85 + (i % 2) * 0.25, seg: 9, rows: 6 });
        k.can(0.017, 0.017, 0.016, { at: [s * 0.046, -0.2, 0.132], seg: 10, ...GOLD }); k.can(0.003, 0.014, 0.034, { at: [s * 0.046, -0.222, 0.133], ...BEARD, seg: 8 });
      }
      /* An iron helmet that is too small for him, with two horns. */
      k.loft([[0.165, 0.112, 0.124, 0, -0.004], [0.2, 0.108, 0.12, 0, -0.006], [0.25, 0.078, 0.088, 0, -0.008], [0.28, 0.03, 0.034, 0, -0.008], [0.286, 0.004, 0.004, 0, -0.008]], { seg: 24, ...IRON }); k.loft([[0.16, 0.117, 0.129, 0, -0.004], [0.192, 0.115, 0.127, 0, -0.005]], { seg: 24, ...GOLD, open: true });
      k.tube([[0, 0.19, 0.121], [0, 0.245, 0.09], [0, 0.288, 0.0], [0, 0.245, -0.1], [0, 0.19, -0.13]], 0.009, { ...GOLD, seg: 7 });
      for (const s of [1, -1]) { k.can(0.034, 0.028, 0.03, { at: [s * 0.112, 0.216, -0.004], rot: [0, 0, s * -1.25], ...GOLD, seg: 12 }); k.tube([[s * 0.12, 0.218, -0.004], [s * 0.19, 0.236, -0.004], [s * 0.232, 0.3, 0.006], [s * 0.222, 0.372, 0.03]], [0.027, 0.024, 0.0165, 0.002], { ...HORN, seg: 10 }); for (let i = 0; i < 8; i++) if (s > 0 || i < 8) k.ball(0.006, { at: [sin((i / 8) * TAU + 0.3) * 0.1165, 0.176, cos((i / 8) * TAU + 0.3) * 0.1285 - 0.004], ...IRON, seg: 6, rows: 4 }); }
    });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => { k.loft([[0.06, 0.07, 0.076], [0, 0.098, 0.1], [-0.12, 0.09, 0.094], [-0.27, 0.072, 0.076]], { seg: 14, ...SKIN }); if (d > 0) { k.ball([0.12, 0.08, 0.118], { at: [0.024, 0.04, 0], ...IRON, seg: 16, rows: 10 }); for (const a of [-0.7, 0, 0.7]) k.can(0.017, 0.001, 0.07, { at: [0.06 + (a ? 0 : 0.016), 0.118, a * 0.085], rot: [a * 0.7, 0, -0.6], ...HORN, seg: 8 }); } else tufts(k, 0.06, 0.082, 0.088, 14, 0.13, FUR, { out: 0.42, r: 0.03 }); });
      on(k, 'fore' + s, () => {
        k.loft([[0.03, 0.073, 0.076], [-0.08, 0.082, 0.086], [-0.22, 0.062, 0.066]], { seg: 14, ...SKIN });
        /* A big hand. */
        k.ball([0.062, 0.066, 0.054], { at: [0, -0.283, 0.006], ...SKIN, seg: 13, rows: 9 }); for (let i = 0; i < 4; i++) k.ball([0.017, 0.028, 0.02], { at: [d * 0.012, -0.315, 0.04 - i * 0.027], ...SKIN, dim: 0.94, seg: 8, rows: 6 }); k.ball([0.018, 0.034, 0.02], { at: [d * -0.044, -0.285, 0.036], rot: [0.5, 0, 0], ...SKIN, dim: 0.94, seg: 8, rows: 6 });
        k.loft([[-0.215, 0.074, 0.077], [-0.09, 0.09, 0.094]], { seg: 14, open: true, ...DARK }); for (const y of [-0.19, -0.12]) k.loft([[y - 0.01, 0.084 + (y + 0.19) * 0.12, 0.088 + (y + 0.19) * 0.12], [y + 0.01, 0.086 + (y + 0.19) * 0.12, 0.09 + (y + 0.19) * 0.12]], { seg: 14, open: true, ...IRON }); tufts(k, -0.08, 0.086, 0.09, 12, 0.045, PALE, { out: 0.7, r: 0.018 });
      });
      on(k, 'leg' + s, () => { k.loft([[0.05, 0.1, 0.112], [-0.08, 0.128, 0.138], [-0.24, 0.112, 0.12], [-0.42, 0.09, 0.096]], { seg: 15, ...pants }); if (d < 0) k.box(0.09, 0.09, 0.012, { at: [-0.02, -0.2, 0.112], rot: [-0.06, 0, 0.12], color: '#8a4a3a', rough: 0.95, bevel: 0.006 }); });
      on(k, 'shin' + s, () => {
        k.loft([[0.04, 0.094, 0.1], [-0.06, 0.098, 0.108, 0, -0.01], [-0.12, 0.092, 0.1, 0, -0.006]], { seg: 15, ...pants }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.can(0.002, 0.024, 0.05, { at: [sin(a) * 0.085, -0.135, cos(a) * 0.092 - 0.006], ...pants, dim: 0.85, seg: 5 }); }
        k.loft([[-0.1, 0.082, 0.09, 0, -0.006], [-0.3, 0.066, 0.072]], { seg: 14, ...SKIN });
        /* Fur boots without toes. */
        tufts(k, -0.23, 0.076, 0.082, 14, 0.12, FUR, { out: 0.3, r: 0.026 }); tufts(k, -0.32, 0.082, 0.09, 14, 0.11, PALE, { out: 0.32, r: 0.026 });
        k.loft([[-0.47, 0.082, 0.17, 0, 0.055], [-0.43, 0.09, 0.172, 0, 0.055], [-0.38, 0.08, 0.12, 0, 0.022], [-0.3, 0.074, 0.08]], { seg: 16, square: 2.5, ...HIDE }); for (let i = 0; i < 4; i++) k.ball([0.021 - i * 0.002, 0.021, 0.026], { at: [d * (0.05 - i * 0.034), -0.445, 0.222 - abs(i - 1) * 0.008], ...SKIN, seg: 9, rows: 6 });
      });
    }
    return k;
  } };

  /* ================= a snowman =================
     Three balls, a carrot, a hat and a scarf in the colour of the team. As tall as a person. */
  const snow = { color: '#eef5fa', rough: 0.9 };
  const snowman = (team) => {
    const k = new CS.Sculpt(), r = CS.random(5 + team), cloth = { color: team === 1 ? '#c62f28' : team === 0 ? '#2467c4' : '#3a8f4a', rough: 0.9 }, lump = (x, y, z) => ({ dim: 0.93 + 0.09 * abs(sin(x * 13 + y * 9) * cos(z * 11 - y * 5)) });
    k.ball([0.47, 0.42, 0.47], { at: [0, 0.35, 0], ...snow, paint: lump, seg: 26, rows: 16 }); k.ball([0.35, 0.33, 0.35], { at: [0, 0.9, 0], ...snow, paint: lump, seg: 24, rows: 15 }); k.ball([0.25, 0.25, 0.25], { at: [0, 1.36, 0], ...snow, paint: lump, seg: 22, rows: 14 });
    k.loft([[0, 0.62, 0.62], [0.05, 0.54, 0.54], [0.12, 0.42, 0.42]], { seg: 22, ...snow });
    const coal = { color: '#17181a', rough: 0.7 };
    for (const s of [1, -1]) k.ball([0.031, 0.036, 0.022], { at: [s * 0.088, 1.42, 0.224], ...coal, seg: 9, rows: 6 });
    for (let i = 0; i < 6; i++) { const a = -0.62 + i * 0.248; k.ball(0.0175, { at: [sin(a) * 0.17, 1.285 + (1 - cos(a)) * 0.2, 0.226 - abs(sin(a)) * 0.035], ...coal, seg: 7, rows: 5 }); }
    k.can(0.036, 0.003, 0.25, { at: [0, 1.365, 0.355], rot: [Math.PI / 2 - 0.06, 0, 0], color: '#f07a1c', rough: 0.7, seg: 12, paint: (x, y) => ({ dim: 0.88 + 0.14 * abs(sin(y * 90)) }) });
    for (let i = 0; i < 3; i++) k.ball([0.029, 0.029, 0.016], { at: [0, 0.78 + i * 0.12, 0.338 + (i === 1 ? 0.012 : 0)], ...coal, seg: 9, rows: 6 });
    /* Arms of wood. */
    for (const s of [1, -1]) { const up = s > 0 ? 0.24 : 0.08; k.tube([[s * 0.28, 0.98, 0.02], [s * 0.52, 1.02 + up * 0.5, 0.06], [s * 0.74, 1.04 + up, 0.05]], [0.022, 0.018, 0.011], { color: '#4a3524', rough: 0.95, seg: 7 }); for (const [a, b] of [[0.09, 0.08], [0.12, -0.01], [0.04, 0.11]]) k.tube([[s * 0.7, 1.03 + up * 0.92, 0.05], [s * (0.7 + a), 1.03 + up * 0.92 + b, 0.05 + b * 0.4]], [0.009, 0.004], { color: '#4a3524', rough: 0.95, seg: 5 }); }
    /* Scarf and hat. */
    k.loft([[1.1, 0.22, 0.22], [1.14, 0.262, 0.262], [1.19, 0.258, 0.258], [1.215, 0.21, 0.21]], { seg: 24, ...cloth, paint: (x, y, z) => ({ dim: 0.82 + 0.26 * abs(sin(Math.atan2(x, z) * 6)) }) });
    for (const [x, l, a] of [[0.1, 0.36, 0.12], [0.155, 0.27, -0.1]]) k.slab([[-0.05, 0], [0.05, 0], [0.058, -l], [-0.05, -l + 0.01]], 0.026, { at: [x, 1.16, 0.265], rot: [-0.28, x, a], ...cloth, bevel: 0.006 });
    k.place({ at: [0.02, 1.575, -0.02], rot: [-0.14, 0, -0.14] }, () => { const felt = { color: '#24262b', rough: 0.85 }; k.can(0.25, 0.25, 0.022, { ...felt, seg: 26 }); k.loft([[0.01, 0.165, 0.165], [0.16, 0.155, 0.155], [0.27, 0.168, 0.168]], { seg: 24, ...felt }); k.loft([[0.016, 0.169, 0.169], [0.066, 0.165, 0.165]], { seg: 24, open: true, ...cloth }); for (let i = 0; i < 6; i++) k.ball([0.05 + r() * 0.04, 0.018, 0.05 + r() * 0.04], { at: [sin(i * 1.05) * 0.18, 0.018, cos(i * 1.05) * 0.18], ...snow, seg: 9, rows: 5 }); });
    return k;
  };
  const made = {};
  CS.snowmanShape = (team = 0) => made[team] || (made[team] = snowman(team).geometry());

  /* ================= what you hold ================= */

  CS.makeSnowball = (k, r = 0.052) => { k.ball(r, { ...snow, seg: 16, rows: 11, paint: (x, y, z) => ({ dim: 0.9 + 0.12 * abs(sin(x * 160 + y * 90) * sin(z * 140)) }) }); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = -0.7 + i * 0.23, q = Math.sqrt(1 - y * y); k.ball(r * 0.34, { at: [sin(a) * q * r * 0.8, y * r * 0.8, cos(a) * q * r * 0.8], ...snow, dim: 0.96, seg: 7, rows: 5 }); } };
  CS.makePaintball = (k, color = '#35a4ff') => { k.ball(0.055, { color, rough: 0.12, glow: 0.16, seg: 20, rows: 14 }); k.loft([[-0.0085, 0.0562, 0.0562], [0.0085, 0.0562, 0.0562]], { seg: 22, open: true, color: '#f4f6f6', rough: 0.3 }); k.can(0.016, 0.014, 0.018, { at: [0, 0.058, 0], seg: 12, color: '#f4f6f6', rough: 0.4 }); k.can(0.008, 0.008, 0.014, { at: [0, 0.071, 0], seg: 10, ...SILVER }); };

  /* A ball of snow in the right hand, a spare one in the left. It is not really a blade, but it swings like one: see BUILD in guns.js. */
  BUILD.snowball = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt();
    mag.place({ at: [0, 0.052, -0.012] }, () => CS.makeSnowball(mag));
    body.place({ at: [0, 0.0, 0.012], rot: [0.95, 0, 0] }, () => fist(body, 1, { thick: 0.03, open: 1 }));
    return { body, mag, blade: [0.03, 0.1], melee: true, wrists: [[0.03, -0.035, 0.05]], at: [0.2, -0.235, -0.46], lie: [-0.12, 0.96, -0.26], shine: [0.7, 0.86, 1] };
  };
  SWINGS.snowball = [[[0.18, [0.33, -0.02, -0.3], [0.3, 0.9, 0.35]], [0.4, [0.17, -0.07, -0.62], [-0.05, 0.4, -0.92]], [0.62, [0.08, -0.32, -0.52], [-0.2, -0.5, -0.84]]]];
  TIME.snowball = 0.42;

  /* A young tree, more or less. */
  const club = (k) => {
    const wood = { color: '#6f4a2b', rough: 0.95 }, knot = (x, y, z) => ({ dim: 0.74 + 0.36 * abs(sin(Math.atan2(x, z) * 5 + sin(y * 9) * 1.3)) });
    k.loft([[-0.3, 0.04, 0.04], [-0.28, 0.048, 0.048], [-0.24, 0.034, 0.034], [0.06, 0.034, 0.036], [0.3, 0.052, 0.054, 0.006], [0.52, 0.088, 0.084, 0.01], [0.7, 0.106, 0.102, 0.004], [0.84, 0.096, 0.1, -0.004], [0.9, 0.06, 0.064, -0.006], [0.915, 0.02, 0.02, -0.006]], { seg: 18, ...wood, paint: knot });
    for (let i = 0; i < 6; i++) k.loft([[0, 0.0385, 0.0395], [0.022, 0.0385, 0.0395]], { at: [0, -0.21 + i * 0.042, 0], seg: 12, color: '#8a6a42', rough: 1 });
    for (const [y, q] of [[0.5, 0.09], [0.77, 0.106]]) { k.loft([[y, q, q], [y + 0.036, q + 0.004, q + 0.004]], { seg: 20, ...IRON }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + y; k.can(0.017, 0.002, 0.05, { at: [sin(a) * (q + 0.018), y + 0.018, cos(a) * (q + 0.018)], rot: [Math.PI / 2, 0, -a], ...IRON, seg: 8 }); } }
    /* Two short branches, one of them still with leaves. */
    k.tube([[0.07, 0.6, 0.03], [0.15, 0.66, 0.05], [0.19, 0.74, 0.05]], [0.028, 0.02, 0.012], { ...wood, seg: 8 }); k.tube([[-0.08, 0.66, -0.02], [-0.16, 0.69, -0.03]], [0.026, 0.018], { ...wood, seg: 8 });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; k.ball([0.03, 0.007, 0.016], { at: [0.19 + sin(a) * 0.03, 0.76 + (i % 2) * 0.02, 0.05 + cos(a) * 0.03], rot: [0.5 * cos(a), -a, 0.5 * sin(a)], color: i % 2 ? '#5f9a34' : '#79b43e', rough: 0.7, seg: 8, rows: 5 }); }
  };
  /* The giant's fists are bigger than yours, and nobody sewed gloves for them. */
  const paw = (k, side, thick) => k.place({ scale: [side, 1, 1] }, () => {
    k.ball([0.034, 0.062, 0.05], { at: [thick + 0.012, 0, 0.012], ...SKIN, seg: 12, rows: 8 });
    for (let i = 0; i < 4; i++) k.tube([[thick + 0.016, 0.042 - i * 0.028, -0.008], [thick, 0.042 - i * 0.028, -thick - 0.018], [-thick * 0.5, 0.042 - i * 0.028, -thick - 0.018], [-thick - 0.012, 0.042 - i * 0.028, -0.004]], [0.016, 0.0165, 0.016, 0.013], { ...SKIN, dim: 0.92 + (i % 2) * 0.08, seg: 9 });
    k.tube([[thick + 0.006, 0.034, 0.036], [0, 0.055, thick + 0.024], [-thick - 0.006, 0.056, 0.006]], [0.02, 0.019, 0.014], { ...SKIN, seg: 9 });
  });
  let holding = true;
  BUILD.club = () => {
    const body = new CS.Sculpt();
    club(body);
    if (holding) { body.place({ at: [0, 0.03, 0] }, () => paw(body, 1, 0.038)); body.place({ at: [0, -0.15, 0] }, () => paw(body, -1, 0.038)); }
    return { body, blade: [0.4, 0.9], melee: true, wrists: [[0.045, 0.02, 0.056], [-0.045, -0.16, 0.056]], at: [0.36, -0.5, -0.6], lie: [0.1, 0.62, -0.78], shine: [1, 0.8, 0.5] };
  };
  SWINGS.club = [
    [[0.3, [0.17, 0.04, -0.44], [0.14, 0.9, 0.42]], [0.48, [0.08, -0.06, -0.6], [0, 0.3, -0.95]], [0.62, [0.03, -0.34, -0.54], [-0.06, -0.55, -0.83]]],
    [[0.3, [0.42, -0.06, -0.34], [0.88, 0.45, 0.14]], [0.48, [0.07, -0.16, -0.6], [0.02, 0.08, -1]], [0.64, [-0.34, -0.18, -0.46], [-0.96, 0.02, -0.28]]],
  ];
  TIME.club = 0.8;
  /* In the hand of somebody else it is only the club, and not smaller because the hand is big already. */
  const { plain } = F;
  F.plain = (fn) => { holding = false; try { return plain(fn); } finally { holding = true; } };

  /* A gun full of paint: a clear tank on top, a wide nozzle, and drops down its side. */
  const PAINT = { color: '#1a63e6', rough: 0.2, glow: 0.12 };
  BUILD.paintgun = () => {
    const [body, mag, slide, left] = [0, 0, 0, 0].map(() => new CS.Sculpt()), shell = { color: '#e9ecec', rough: 0.4 }, lay = (y, z, x = 0) => ({ at: [x, y, z], rot: [-Math.PI / 2, 0, 0] });
    body.slab([[0.06, 0.066], [-0.2, 0.066], [-0.225, 0.04], [-0.225, 0.006], [0.03, 0.0], [0.06, 0.02]], 0.052, { rot: [0, -Math.PI / 2, 0], bevel: 0.013, ...shell });
    body.slab([[0.03, 0.056], [-0.19, 0.056], [-0.2, 0.034], [0.03, 0.03]], 0.0555, { rot: [0, -Math.PI / 2, 0], bevel: 0.004, ...PAINT });
    grip(body, { color: '#2d3034', rough: 0.8 }, 0.1); guard(body);
    body.loft([[0, 0.022, 0.022], [0.12, 0.022, 0.022], [0.13, 0.03, 0.03], [0.17, 0.034, 0.034], [0.176, 0.03, 0.03]], { ...lay(0.036, -0.215), seg: 20, ...shell, open: 'top' }); body.loft([[0, 0.02, 0.02], [0.16, 0.026, 0.026]], { ...lay(0.036, -0.227), seg: 16, ...PAINT });
    for (const z of [-0.25, -0.285, -0.32]) body.loft([[0, 0.0245, 0.0245], [0.012, 0.0245, 0.0245]], { ...lay(0.036, z), seg: 20, ...BLACK });
    body.can(0.014, 0.014, 0.05, { at: [0, 0.086, -0.075], seg: 12, ...BLACK });
    /* Drops that ran down. */
    for (const [x, y, z, l] of [[0.027, 0.03, -0.12, 0.03], [0.027, 0.03, -0.03, 0.018], [-0.027, 0.03, -0.07, 0.034], [-0.027, 0.03, -0.17, 0.02]]) { body.tube([[x, y, z], [x, y - l, z]], [0.0052, 0.0034], { ...PAINT, seg: 6 }); body.ball(0.0056, { at: [x, y - l, z], ...PAINT, seg: 8, rows: 6 }); }
    body.box(0.012, 0.02, 0.016, { at: [0, 0.078, 0.03], bevel: 0.003, ...BLACK }); body.box(0.005, 0.014, 0.01, { at: [0, 0.079, -0.21], bevel: 0.002, ...BLACK });
    /* The tank: glass, paint, and a lid. */
    const tank = { at: [0, 0, -0.075], seg: 20 };
    mag.loft([[0.098, 0.018, 0.018], [0.108, 0.034, 0.034], [0.15, 0.038, 0.038], [0.154, 0.036, 0.036]], { ...tank, ...PAINT }); mag.loft([[0.154, 0.0395, 0.0395], [0.168, 0.0395, 0.0395], [0.173, 0.024, 0.024]], { ...tank, ...BLACK }); for (const y of [0.118, 0.137]) mag.loft([[y, 0.0385, 0.0385], [y + 0.0022, 0.0385, 0.0385]], { ...tank, ...shell });
    slide.box(0.012, 0.016, 0.03, { at: [0.03, 0.05, 0.02], bevel: 0.003, ...GUNMETAL });
    rightHand(body); leftUnder([0, 0.0, -0.17])(left);
    return { body, mag, slide, left, at: [0.125, -0.185, -0.38], turn: [0.012, 0.04, 0], muzzle: [0, 0.036, -0.4], magAt: [0, 0.1, 0.04], kick: 0.012, climb: 0.018, quiet: true, glow: '#35a4ff', aim: { y: -0.088 } };
  };

  /* Balls to throw. */
  const held = (make, thick = 0.028) => () => { const item = new CS.Sculpt(), hand = new CS.Sculpt(); make(item); hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick })); return { item, hand, wrist: [-0.022, -0.01, 0.062] }; };
  KIT.paintbomb = held((k) => k.place({ at: [0, 0.04, 0] }, () => CS.makePaintball(k)));
  KIT.boulder = () => { const b = held((k) => k.place({ at: [0, 0.06, 0], scale: 0.24 }, () => CS.makeRock(k)))(); b.hand = new CS.Sculpt(); b.hand.place({ rot: [0, 0.4, 0] }, () => paw(b.hand, -1, 0.034)); return b; };
  CS.makeRock = (k) => { k.with({ color: '#6a5f52', rough: 0.95 }, () => k.loft([[-0.42, 0.16, 0.2], [-0.2, 0.42, 0.36], [0.12, 0.46, 0.44], [0.34, 0.3, 0.32], [0.44, 0.1, 0.1]], { seg: 7, flat: true })); for (const [x, y, z] of [[0.2, 0.32, 0.12], [-0.12, 0.36, 0.1], [0.1, 0.38, -0.12]]) k.ball([0.13, 0.05, 0.11], { at: [x, y, z], color: '#5c7a35', rough: 1, seg: 8, rows: 5 }); };

  /* No hats and no backpacks for him: he has a helmet. */
  const B = CS.Body.prototype, { wear } = B;
  B.wear = function (hat, look = 0, pack) { const his = this.kind === 'human' && look % CS.BARE === CS.TEAM.troll; wear.call(this, his ? '' : hat, look, his ? '' : pack); };

  /* The forearms of a giant: no sleeves. */
  const A = CS.Arms.prototype, { update } = A;
  let bare = null;
  A.update = function (s) {
    const big = Boolean(s.player.big);
    if (big !== Boolean(this.wasBig)) {
      this.wasBig = big;
      if (!bare) { const k = new CS.Sculpt(); k.tube([[0, 0, 0], [0, 0, 0.06], [0, 0, 0.2], [0, 0, 0.36], [0, 0, 0.42]], [0.036, 0.042, 0.056, 0.064, 0.062], { ...SKIN, seg: 13 }); k.tube([[0, 0, 0.045], [0, 0, 0.16]], [0.052, 0.066], { ...DARK, seg: 13 }); for (const z of [0.07, 0.13]) k.tube([[0, 0, z], [0, 0, z + 0.014]], 0.064, { ...IRON, seg: 13 }); bare = k.geometry(); }
      for (const m of this.limbs) { if (!m.userData.usual) m.userData.usual = m.geometry; m.geometry = big ? bare : m.userData.usual; }
    }
    update.call(this, s);
    /* Snow leaves no streak in the air. Once it is thrown the hand is empty, and then there is a new one in it. */
    const g = this.now;
    if (!g || g.id !== 'snowball') return;
    this.trail.mesh.visible = false; this.trail.list.length = 0;
    const q = this.swing / TIME.snowball, k = q < 0.4 ? 1 : clamp((q - 0.86) / 0.2, 0, 1);
    g.parts.mag.visible = k > 0; g.parts.mag.scale.setScalar(Math.max(0.01, k));
  };
})();
