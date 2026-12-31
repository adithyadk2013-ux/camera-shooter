/* Camera Shooter - what the clan house looks like from the inside, new in version 4.3: a warm hall made of wood, with a stage,
   a dance floor, a gallery with a zip line, and all the trophies of the clan along the walls. Its colour, its name, its people and
   its trophies come from CS.den, which clanhouse.js fills in before the hall is built.                                       */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2, { sin, cos, abs, PI, min, max, floor } = Math, { at } = CS;
  const { MAKE, light, world, pools, NOISE, glsl, C, HASH, cloth, piece, signs, star, ring, X90, Z90 } = CS.yard;
  const WOOD = { color: '#6d4122', rough: 0.55, wear: 0.15 }, DARK = { color: '#3a2112', rough: 0.5, wear: 0.2 }, PALE = { color: '#a8713e', rough: 0.55 }, WALL = { color: '#d9c6a2', rough: 0.95 }, IRON = { color: '#26282c', rough: 0.5, metal: 0.6, wear: 0.2 };
  const GOLD = { color: '#e0a93a', metal: 0.88, rough: 0.24 }, SILVER = { color: '#cdd3da', metal: 0.88, rough: 0.24 }, BRONZE = { color: '#b9713a', metal: 0.85, rough: 0.32 }, STONE = { color: '#77736b', rough: 0.9 }, INK = { color: '#15161a', rough: 0.35 };
  const DEN = CS.DEN, den = () => CS.den || DEN.nobody, paint = () => (CS.CLAN_COLOURS[den().colour] || CS.CLAN_COLOURS[10])[1];
  /* The colour of the clan as cloth or lacquer. Black and grey ones still have to be seen. */
  const dye = (more) => ({ color: paint(), rough: 0.6, ...more });

  /* ================= things that stand in the hall ================= */

  MAKE.denstage = (k) => {
    const [w, d, h] = DEN.stage;
    k.box(w, h - 0.03, d, { at: [0, (h - 0.03) / 2, 0], bevel: 0.03, ...DARK });
    for (let i = 0; i < 18; i++) k.box(w - 0.1, 0.03, d / 18 - 0.012, { at: [0, h - 0.015, -d / 2 + (i + 0.5) * (d / 18)], bevel: 0.006, color: i % 2 ? '#8a5730' : '#7d4d29', rough: 0.35 });
    k.box(w + 0.06, 0.05, 0.09, { at: [0, h - 0.02, d / 2], bevel: 0.015, ...GOLD });
    for (let i = 0; i < 25; i++) k.ball(0.045, { at: [-w / 2 + 0.26 + i * ((w - 0.52) / 24), h * 0.45, d / 2 + 0.02], color: '#ffe2a0', glow: 2, seg: 8, rows: 5 });
  };
  /* Three places for the best ones of the clan. The numbers are on the front. */
  MAKE.denstand = (k) => {
    for (const [n, x, h] of DEN.steps) {
      k.box(1.56, h, 1.4, { at: [x, h / 2, 0], bevel: 0.04, ...dye({ rough: 0.4 }) }); k.box(1.6, 0.05, 1.44, { at: [x, h - 0.01, 0], bevel: 0.015, ...[GOLD, SILVER, BRONZE][n] });
      k.box(1.6, 0.06, 1.44, { at: [x, 0.03, 0], bevel: 0.015, ...DARK });
    }
  };
  MAKE.gallery = (k) => {
    const [w, d] = DEN.gallery, y = DEN.up;
    k.box(w, 0.2, d, { at: [0, y - 0.12, 0], bevel: 0.03, ...WOOD }); for (let i = 0; i < 12; i++) k.box(w - 0.04, 0.03, d / 12 - 0.012, { at: [0, y - 0.015, -d / 2 + (i + 0.5) * (d / 12)], bevel: 0.006, color: i % 2 ? '#8a5a34' : '#7b4e2c', rough: 0.5 });
    k.box(w, 0.34, 0.16, { at: [0, y - 0.18, -d / 2 + 0.06], bevel: 0.03, ...DARK }); k.box(w, 0.05, 0.18, { at: [0, y - 0.36, -d / 2 + 0.06], bevel: 0.015, ...GOLD });
    for (const [x, wide] of DEN.rails) {
      k.box(wide, 0.09, 0.13, { at: [x, y + 0.92, -d / 2 + 0.12], bevel: 0.03, ...PALE }); k.box(wide, 0.06, 0.08, { at: [x, y + 0.1, -d / 2 + 0.12], bevel: 0.015, ...DARK });
      const n = Math.round(wide / 0.3); for (let i = 0; i <= n; i++) k.loft([[y + 0.1, 0.028, 0.028], [y + 0.3, 0.045, 0.045], [y + 0.5, 0.022, 0.022], [y + 0.72, 0.04, 0.04], [y + 0.9, 0.026, 0.026]], { at: [x - wide / 2 + 0.06 + i * ((wide - 0.12) / n), 0, -d / 2 + 0.12], seg: 7, ...(i % n ? WOOD : DARK) });
      for (const s of [1, -1]) k.box(0.15, 1.08, 0.15, { at: [x + s * (wide / 2 - 0.07), y + 0.52, -d / 2 + 0.12], bevel: 0.03, ...DARK });
    }
    for (const x of DEN.posts) { k.box(0.3, y - 0.2, 0.3, { at: [x, (y - 0.2) / 2, -d / 2 + 0.25], bevel: 0.05, ...WOOD }); k.box(0.42, 0.2, 0.42, { at: [x, 0.1, -d / 2 + 0.25], bevel: 0.05, ...DARK }); for (const s of [1, -1]) k.box(0.13, 0.86, 0.13, { at: [x + s * 0.34, y - 0.58, -d / 2 + 0.25], rot: [0, 0, -s * 0.78], bevel: 0.03, ...DARK }); }
  };
  MAKE.denstairs = (k) => {
    const n = DEN.stairs.length, z0 = -(n * 0.4) / 2;
    for (let i = 0; i < n; i++) { const y = (i + 1) * 0.28; k.box(1.66, 0.06, 0.45, { at: [0, y - 0.03, z0 + i * 0.4 + 0.2], bevel: 0.02, ...PALE }); k.box(1.56, y, 0.38, { at: [0, y / 2 - 0.03, z0 + i * 0.4 + 0.21], bevel: 0.01, ...WOOD, dim: 0.85 }); k.box(1.0, 0.012, 0.4, { at: [0, y + 0.004, z0 + i * 0.4 + 0.2], bevel: 0.003, ...dye({ rough: 1 }) }); }
    k.place({ at: [0.8, 0.28, z0] }, () => { k.tube([[0, 0.95, 0.1], [0, 3.55, 3.86]], 0.045, { ...PALE, seg: 8 }); for (let i = 0; i < n; i++) k.can(0.025, 0.025, 0.95, { at: [0, i * 0.28 + 0.5, 0.2 + i * 0.4], seg: 7, ...DARK }); k.box(0.13, 1.1, 0.13, { at: [0, 0.4, 0.06], bevel: 0.03, ...DARK }); });
  };
  /* A soft seat that throws you up. Its front looks along +x. */
  MAKE.couch = (k) => {
    const c = dye({ rough: 0.9 }); k.box(1.02, 0.3, 2.16, { at: [0.02, 0.21, 0], bevel: 0.07, ...c, dim: 0.8 }); for (const s of [1, -1]) { k.box(0.84, 0.2, 0.92, { at: [0.1, 0.42, s * 0.47], bevel: 0.08, ...c }); k.box(0.26, 0.56, 0.92, { at: [-0.36, 0.7, s * 0.47], rot: [0, 0, 0.14], bevel: 0.1, ...c }); k.box(1.04, 0.62, 0.24, { at: [0.02, 0.36, s * 1.0], bevel: 0.1, ...c, dim: 0.9 }); k.box(0.13, 0.36, 0.38, { at: [-0.14, 0.7, s * 0.62], rot: [0, s * 0.3, 0.3], bevel: 0.06, color: '#f0dfb8', rough: 1 }); }
    for (const x of [-0.4, 0.44]) for (const z of [-0.95, 0.95]) k.can(0.04, 0.03, 0.08, { at: [x, 0.04, z], seg: 8, ...GOLD });
  };
  MAKE.lowtable = (k) => { k.can(0.62, 0.62, 0.06, { at: [0, 0.39, 0], seg: 28, ...PALE, rough: 0.3 }); k.can(0.09, 0.09, 0.34, { at: [0, 0.2, 0], seg: 10, ...DARK }); k.loft([[0, 0.34, 0.34], [0.05, 0.3, 0.3], [0.09, 0.09, 0.09]], { seg: 18, ...DARK }); for (const [x, z, c] of [[0.2, 0.18, '#e0483c'], [-0.24, 0.1, '#f2b632'], [0.05, -0.27, '#4fae5a']]) { k.can(0.055, 0.045, 0.12, { at: [x, 0.48, z], seg: 12, color: c, rough: 0.3 }); k.tube([[x, 0.5, z], [x + 0.03, 0.64, z]], 0.007, { color: '#ffffff', seg: 4 }); } k.loft([[0, 0.06, 0.06], [0.05, 0.15, 0.15], [0.08, 0.16, 0.16]], { at: [-0.02, 0.42, 0.02], seg: 14, color: '#efe6d2' }); for (let i = 0; i < 9; i++) k.ball(0.036, { at: [sin(i * 2.4) * 0.075, 0.5 + (i % 3) * 0.015, cos(i * 2.4) * 0.075], color: ['#f4d58a', '#fff0c0'][i % 2], seg: 7, rows: 5 }); };
  /* The fire itself is drawn in tick(). Looks along +z. */
  MAKE.hearth = (k, o, r) => {
    for (let y = 0; y < 7; y++) for (const s of [1, -1]) k.box(0.62, 0.23, 0.8, { at: [s * (1.02 + (y % 2) * 0.015), 0.12 + y * 0.24, 0], bevel: 0.05, ...STONE, dim: 0.72 + r() * 0.4 });
    for (let i = 0; i < 5; i++) k.box(0.56, 0.36, 0.82, { at: [-1.06 + i * 0.53, 1.84, 0], bevel: 0.06, ...STONE, dim: 0.75 + r() * 0.35 });
    k.box(3.0, 0.15, 1.02, { at: [0, 2.1, 0.04], bevel: 0.04, ...DARK }); k.box(1.5, 1.66, 0.1, { at: [0, 0.83, -0.34], bevel: 0.01, color: '#120d0b', rough: 1 }); k.box(3.0, 0.1, 1.24, { at: [0, 0.05, 0.12], bevel: 0.03, ...STONE, dim: 0.6 });
    for (let y = 0; y < 9; y++) for (let i = 0; i < 3; i++) if (y < 9) k.box(0.6, 0.42, 0.5, { at: [-0.61 + i * 0.61 + (y % 2) * 0.03, 2.4 + y * 0.44, -0.12], bevel: 0.06, ...STONE, dim: 0.7 + r() * 0.4 });
    for (const [x, a, z] of [[-0.2, 0.3, 0.05], [0.2, -0.35, 0.02], [0, 0.05, 0.16]]) k.can(0.09, 0.1, 0.95, { at: [x, 0.2 + (z > 0.1 ? 0.12 : 0), z], rot: [PI / 2 - 0.05, 0, PI / 2 + a], seg: 9, color: '#4a2c18', rough: 1 });
    /* A photo of friends and two candles on the shelf. */
    k.box(0.5, 0.38, 0.04, { at: [-0.7, 2.38, 0.12], rot: [-0.12, 0.2, 0], bevel: 0.01, ...GOLD }); k.box(0.42, 0.3, 0.05, { at: [-0.7, 2.38, 0.125], rot: [-0.12, 0.2, 0], bevel: 0.004, color: '#8ab8d0', rough: 0.3 }); for (const [x, c] of [[-0.12, '#c8a030'], [0, '#3f7fd8'], [0.12, '#c02a2c']]) k.ball([0.05, 0.075, 0.02], { at: [-0.7 + x, 2.35, 0.16], color: c, seg: 9, rows: 6 });
    for (const x of [0.5, 0.95]) { k.can(0.045, 0.05, 0.26, { at: [x, 2.3, 0.14], seg: 10, color: '#f6ecd4' }); k.ball([0.022, 0.05, 0.022], { at: [x, 2.48, 0.14], color: '#ffc45a', glow: 3, seg: 7, rows: 5 }); }
  };
  /* A desk with two records on it. Looks along +z, so whoever plays stands behind it. */
  MAKE.deck = (k) => { k.box(2.1, 0.96, 0.7, { at: [0, 0.5, 0], bevel: 0.05, ...INK }); k.box(2.2, 0.07, 0.86, { at: [0, 1.0, 0], bevel: 0.02, ...DARK }); for (let i = 0; i < 12; i++) k.box(0.11, 0.1 + 0.48 * abs(sin(i * 1.7 + 0.6)), 0.02, { at: [-0.85 + i * 0.155, 0.2 + 0.24 * abs(sin(i * 1.7 + 0.6)), 0.355], bevel: 0.006, color: ['#ff4fa0', '#ffb52e', '#38d0ff'][i % 3], glow: 1.4 }); for (const s of [1, -1]) { k.can(0.29, 0.29, 0.03, { at: [s * 0.62, 1.05, 0], seg: 28, ...IRON }); k.can(0.26, 0.26, 0.03, { at: [s * 0.62, 1.07, 0], seg: 28, ...INK }); k.can(0.085, 0.085, 0.035, { at: [s * 0.62, 1.072, 0], seg: 16, ...dye({ rough: 0.4 }) }); k.tube([[s * 0.62 + 0.27, 1.12, -0.24], [s * 0.62 + 0.24, 1.13, 0.05], [s * 0.62 + 0.14, 1.1, 0.12]], 0.012, { ...SILVER, seg: 5 }); } k.box(0.36, 0.05, 0.5, { at: [0, 1.06, 0], bevel: 0.01, ...IRON }); for (let i = 0; i < 9; i++) k.can(0.022, 0.022, 0.04, { at: [-0.11 + (i % 3) * 0.11, 1.095, -0.14 + floor(i / 3) * 0.13], seg: 8, color: ['#ff6a4a', '#6aff9a', '#ffd84a'][i % 3], glow: 0.9 }); };
  MAKE.speaker = (k) => { k.box(0.94, 2.0, 0.8, { at: [0, 1.0, 0], bevel: 0.05, ...INK }); for (const [y, R] of [[0.52, 0.36], [1.24, 0.27], [1.72, 0.12]]) { k.loft([[0, R, R], [0.04, R * 0.94, R * 0.94], [0.02, R * 0.8, R * 0.8]], { at: [0, y, 0.4], rot: X90, seg: 24, ...SILVER }); k.loft([[0.0, R * 0.78, R * 0.78], [-0.06, R * 0.3, R * 0.3], [-0.02, R * 0.26, R * 0.26], [0.0, 0.01, 0.01]], { at: [0, y, 0.43], rot: X90, seg: 22, color: '#2c2e33', rough: 0.7 }); } };

  /* ================= the trophies ================= */

  /* A cup with two ears. o: its metal. */
  const cup = (k, o, big = 1) => { const s = big; k.loft([[0, 0.17 * s, 0.17 * s], [0.04 * s, 0.16 * s, 0.16 * s], [0.08 * s, 0.05 * s, 0.05 * s], [0.18 * s, 0.045 * s, 0.045 * s], [0.22 * s, 0.09 * s, 0.09 * s], [0.4 * s, 0.2 * s, 0.2 * s], [0.62 * s, 0.24 * s, 0.24 * s], [0.65 * s, 0.26 * s, 0.26 * s]], { seg: 26, open: 'top', ...o }); k.loft([[0.65 * s, 0.24 * s, 0.24 * s], [0.4 * s, 0.17 * s, 0.17 * s], [0.3 * s, 0.02 * s, 0.02 * s]], { seg: 22, ...o, dim: 0.6 }); for (const q of [1, -1]) k.tube([[q * 0.22 * s, 0.56 * s, 0], [q * 0.38 * s, 0.58 * s, 0], [q * 0.4 * s, 0.42 * s, 0], [q * 0.18 * s, 0.32 * s, 0]], 0.022 * s, { ...o, seg: 7 }); };
  /* One shape for each trophy in DEN.trophies, standing on y 0, about 0.8 high. p(o): its colour, or a dark shape until you have it. */
  const SHAPES = {
    key: (k, p) => { k.tube(ring(0.17, 0, 20).map(([x, , z]) => [x, 0.6 + z, 0]), 0.045, { ...p(GOLD), seg: 9 }); k.can(0.045, 0.045, 0.44, { at: [0, 0.22, 0], seg: 10, ...p(GOLD) }); for (const [y, w] of [[0.05, 0.17], [0.16, 0.13]]) k.box(w, 0.06, 0.05, { at: [w / 2 + 0.02, y, 0], bevel: 0.01, ...p(GOLD) }); k.ball(0.07, { at: [0, 0.6, 0], ...p({ ...dye({ rough: 0.2 }), glow: 0.4 }), seg: 14, rows: 9 }); },
    five: (k, p) => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.52, big = i === 2 ? 0.2 : 0.14; k.slab(star(big), 0.06, { at: [sin(a) * 0.42, 0.24 + cos(a) * 0.36, 0], rot: [0, 0, -a], bevel: 0.012, ...p(GOLD) }); k.tube([[0, 0, 0], [sin(a) * 0.2, 0.16, 0], [sin(a) * 0.38, 0.18 + cos(a) * 0.28, 0]], 0.014, { ...p(SILVER), seg: 5 }); } },
    ten: (k, p) => { const edge = [[0, -0.4], [0.2, -0.22], [0.3, 0.04], [0.3, 0.34], [0, 0.42], [-0.3, 0.34], [-0.3, 0.04], [-0.2, -0.22]]; k.slab(edge, 0.07, { at: [0, 0.42, 0], bevel: 0.02, ...p(SILVER) }); k.slab(edge.map(([x, y]) => [x * 0.82, y * 0.82]), 0.09, { at: [0, 0.42, 0], bevel: 0.01, ...p(dye({ rough: 0.35 })) }); k.slab(star(0.15), 0.11, { at: [0, 0.46, 0], bevel: 0.01, ...p(GOLD) }); },
    full: (k, p) => { k.box(0.5, 0.36, 0.4, { at: [0, 0.2, 0], bevel: 0.02, ...p(GOLD) }); for (const s of [1, -1]) k.box(0.42, 0.05, 0.5, { at: [s * 0.15, 0.5, 0], rot: [0, 0, -s * 0.72], bevel: 0.012, ...p(dye({ rough: 0.35 })) }); k.slab([[-0.24, 0], [0, 0.24], [0.24, 0]], 0.38, { at: [0, 0.37, 0], bevel: 0.01, ...p(GOLD) }); k.box(0.08, 0.2, 0.08, { at: [0.17, 0.62, -0.05], bevel: 0.01, ...p(SILVER) }); k.box(0.12, 0.2, 0.42, { at: [0, 0.12, 0], bevel: 0.01, ...p(DARK) }); for (const s of [1, -1]) k.box(0.1, 0.1, 0.42, { at: [s * 0.16, 0.25, 0], bevel: 0.01, ...p({ color: '#ffe2a0', glow: 1.6 }) }); },
    bronze: (k, p) => cup(k, p(BRONZE), 1), silver: (k, p) => cup(k, p(SILVER), 1.1), gold: (k, p) => cup(k, p(GOLD), 1.22),
    diamond: (k, p) => { k.loft([[0, 0.2, 0.2], [0.05, 0.19, 0.19], [0.1, 0.05, 0.05], [0.2, 0.05, 0.05], [0.24, 0.1, 0.1]], { seg: 20, ...p(GOLD) }); k.loft([[0.22, 0.01, 0.01], [0.56, 0.3, 0.3], [0.68, 0.25, 0.25], [0.72, 0.17, 0.17], [0.725, 0.01, 0.01]], { seg: 8, flat: true, ...p({ color: '#9feaff', rough: 0.04, metal: 0.1, glow: 0.7 }) }); },
    robots: (k, p) => { k.box(0.46, 0.38, 0.38, { at: [0, 0.36, 0], bevel: 0.05, ...p(SILVER) }); k.box(0.36, 0.13, 0.04, { at: [0, 0.4, 0.19], bevel: 0.02, ...p(INK) }); for (const s of [1, -1]) { k.ball(0.045, { at: [s * 0.09, 0.4, 0.21], ...p({ color: '#ff4a3a', glow: 2.6 }), seg: 10, rows: 7 }); k.can(0.06, 0.06, 0.05, { at: [s * 0.25, 0.36, 0], rot: Z90, seg: 12, ...p(BRONZE) }); } for (let i = 0; i < 4; i++) k.box(0.05, 0.07, 0.03, { at: [-0.12 + i * 0.08, 0.24, 0.19], bevel: 0.008, ...p(INK) }); k.can(0.012, 0.012, 0.18, { at: [0, 0.63, 0], seg: 6, ...p(SILVER) }); k.ball(0.04, { at: [0, 0.74, 0], ...p({ color: '#ffd23a', glow: 1.4 }), seg: 9, rows: 6 }); k.can(0.1, 0.14, 0.18, { at: [0, 0.09, 0], seg: 14, ...p(IRON) }); },
    swords: (k, p) => { for (const s of [1, -1]) k.place({ at: [s * 0.0, 0.42, s * 0.03], rot: [0, 0, s * 0.62] }, () => { k.slab([[-0.035, -0.18], [0.035, -0.18], [0.035, 0.42], [0, 0.5], [-0.035, 0.42]], 0.02, { bevel: 0.006, ...p(SILVER) }); k.box(0.22, 0.045, 0.05, { at: [0, -0.19, 0], bevel: 0.012, ...p(GOLD) }); k.can(0.024, 0.024, 0.16, { at: [0, -0.29, 0], seg: 8, ...p(DARK) }); k.ball(0.036, { at: [0, -0.385, 0], ...p(GOLD), seg: 9, rows: 6 }); }); k.box(0.34, 0.07, 0.2, { at: [0, 0.035, 0], bevel: 0.02, ...p(GOLD) }); },
    crown: (k, p) => { k.loft([[0, 0.25, 0.25], [0.12, 0.26, 0.26], [0.13, 0.235, 0.235], [0.01, 0.225, 0.225]], { at: [0, 0.2, 0], seg: 30, ...p(GOLD) }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.place({ at: [sin(a) * 0.255, 0.32, cos(a) * 0.255], rot: [0, a, 0] }, () => { k.slab([[-0.13, 0], [0, 0.24], [0.13, 0]], 0.022, { rot: [-0.14, 0, 0], bevel: 0.006, ...p(GOLD) }); k.ball(0.035, { at: [0, 0.25, 0.035], ...p(GOLD), seg: 9, rows: 6 }); k.ball([0.04, 0.05, 0.03], { at: [0, -0.06, 0.012], ...p({ color: ['#e0243a', '#2f86ff', '#2fc46a'][i % 3], rough: 0.08, glow: 0.5 }), seg: 9, rows: 6 }); }); } k.box(0.5, 0.18, 0.5, { at: [0, 0.09, 0], bevel: 0.08, ...p(dye({ rough: 1 })) }); },
    champion: (k, p) => { k.box(0.42, 0.1, 0.42, { at: [0, 0.05, 0], bevel: 0.02, ...p(INK) }); k.box(0.32, 0.1, 0.32, { at: [0, 0.14, 0], bevel: 0.02, ...p(INK) }); k.loft([[0.19, 0.1, 0.1], [0.3, 0.04, 0.04], [0.42, 0.05, 0.05], [0.56, 0.17, 0.17]], { seg: 18, ...p(GOLD) }); k.ball(0.19, { at: [0, 0.68, 0], ...p({ color: '#3f8fd8', rough: 0.25 }), seg: 22, rows: 14 }); for (const [a, b] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) k.tube(ring(0.194, 0, 26), 0.012, { at: [0, 0.68, 0], rot: [a, b, 0], ...p(GOLD), seg: 5 }); k.slab(star(0.12), 0.04, { at: [0, 0.96, 0], bevel: 0.01, ...p(GOLD) }); },
  };
  CS.DEN_SHAPES = SHAPES;
  const SHADOW = { color: '#1d1e22', rough: 0.9 };
  MAKE.plinth = (k, o) => {
    const q = DEN.trophies[o.look || 0], on = Boolean(den().won[q.id]);
    k.box(0.86, 0.12, 0.86, { at: [0, 0.06, 0], bevel: 0.03, ...DARK }); k.box(0.7, 0.78, 0.7, { at: [0, 0.5, 0], bevel: 0.03, ...WOOD }); k.box(0.84, 0.09, 0.84, { at: [0, 0.93, 0], bevel: 0.03, ...DARK });
    k.box(0.44, 0.2, 0.02, { at: [0, 0.6, 0.355], bevel: 0.006, ...(on ? GOLD : IRON) }); if (on) k.loft([[0.975, 0.36, 0.36], [0.985, 0.34, 0.34]], { seg: 28, open: true, color: '#ffe2a0', glow: 1.6 });
    k.place({ at: [0, 0.98, 0], scale: 1.12 }, () => SHAPES[q.id](k, (c) => (on ? { ...c, glow: c.glow || 0.2 } : SHADOW)));
  };

  /* ================= the hall round it ================= */

  const planks = (list) => { const c = new T.Color(paint()); return `
    {
      ${NOISE}
      float row = floor(w.x / 0.21), off = ${HASH('vec2(row, 3.0)')}; vec2 pf = vec2(fract(w.x / 0.21), fract(w.y / 2.3 + off)); float ph = ${HASH('vec2(row, floor(w.y / 2.3 + off))')};
      float grain = texture2D(uDetail, vec2(w.x * 2.6 + ph * 7.0, w.y * 0.14 + ph * 3.0)).g;
      vec3 g = mix(vec3(0.19, 0.088, 0.036), vec3(0.34, 0.18, 0.08), ph) * (0.62 + 0.62 * grain);
      float gap = max(smoothstep(0.46, 0.5, abs(pf.x - 0.5)), smoothstep(0.494, 0.499, abs(pf.y - 0.5))); g *= 1.0 - 0.7 * gap;
      /* A long carpet in the colour of the clan, from the door to the stage. */
      float ax = abs(w.x), run = (1.0 - step(1.5, ax)) * step(${glsl(DEN.dance + 0.3)}, abs(w.y)), band = smoothstep(1.2, 1.22, ax) * (1.0 - smoothstep(1.34, 1.36, ax)), dots = band * step(0.5, fract(w.y * 1.6));
      vec3 rug = vec3(${glsl(c.r)}, ${glsl(c.g)}, ${glsl(c.b)}) * (0.62 + 0.5 * fine) * (0.9 + 0.1 * sin(w.y * 40.0)); rug = mix(rug, vec3(0.75, 0.48, 0.12) * (0.7 + 0.4 * fine), mix(band * 0.75, 1.0, dots * 0.6) * band);
      g = mix(g, rug, run);
      float sq = max(abs(w.x), abs(w.y)); g *= 1.0 - 0.4 * smoothstep(10.5, 12.4, sq);
      diffuseColor.rgb = g * vColor.rgb; surfRough = mix(mix(0.34, 0.8, gap), 1.0, run); surfMetal = 0.0; slope *= step(0.5, vRestN.y) * 0.2;
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.16)}
      surfLight += glowing * (0.03 + 1.0 * dot(diffuseColor.rgb, vec3(0.6))) * uLamp;
    }`; };

  const S = DEN.half + 0.35, TALL = 6.2, TOP = 9.6;
  /* A board with words on it that is drawn once. at, turn: where it hangs. */
  const board = (w, W, H, wide, at, turn, draw, bright = 0.92) => {
    const m = new T.Mesh(new T.PlaneGeometry(wide, (wide * H) / W), CS.fogged(new T.MeshBasicMaterial({ map: CS.drawTexture(W, H, draw), color: new T.Color(bright, bright, bright) })));
    m.position.set(...at); m.rotation.y = turn; w.group.add(m); return m;
  };
  const font = (g, size, weight = 800) => { g.font = `${weight} ${size}px Archivo, Arial, sans-serif`; };
  const fit = (g, text, size, most, weight = 800) => { do { font(g, size, weight); size -= 2; } while (g.measureText(text).width > most && size > 12); };
  const paper = (g, W, H, title, more) => {
    g.fillStyle = '#f0e4c8'; g.fillRect(0, 0, W, H); g.fillStyle = paint(); g.fillRect(0, 0, W, 118); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 112, W, 6);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = den().colour === 2 ? '#241a08' : '#ffffff'; font(g, 66, 900); g.fillText(title, 36, 62); if (more) { font(g, 40, 700); g.textAlign = 'right'; g.fillText(more, W - 36, 64); }
    g.fillStyle = '#33261a';
  };
  const num = (n) => (+n || 0).toLocaleString('en');
  function memberBoard(g, W, H) {
    const { list } = den(); paper(g, W, H, 'Members', `${list.length} of ${DEN.most}`);
    const two = list.length > 10, rows = two ? 10 : max(6, list.length), step = min(78, (H - 150) / rows), wide = two ? W / 2 : W;
    list.slice(0, 20).forEach((p, i) => { const x = two ? floor(i / 10) * wide : 0, y = 164 + (i % 10) * step; if (i % 2 === (two && i > 9 ? 1 : 0)) { g.fillStyle = 'rgba(120,80,30,.1)'; g.fillRect(x + 20, y - step / 2, wide - 40, step); } g.fillStyle = i < 3 ? ['#b07a10', '#6f7a84', '#9a5a26'][i] : '#8a7a62'; g.textAlign = 'left'; font(g, step * 0.48, 900); g.fillText(i + 1, x + 38, y); g.fillStyle = '#33261a'; fit(g, p.name, step * 0.5, two ? 190 : 480); g.fillText(p.name, x + (two ? 88 : 110), y); g.textAlign = 'right'; font(g, step * (two ? 0.4 : 0.46), 600); g.fillText(p.score ? num(p.score) : '-', x + wide - 40, y); });
  }
  function battleBoard(g, W, H) {
    const { war, won, wins } = den(), have = DEN.trophies.filter((q) => won[q.id]).length;
    if (war) {
      paper(g, W, H, 'Clan battle', war.left); const [a, b] = war.sides;
      [a, b].forEach((s, i) => { const x = i ? W - 40 : 40; g.textAlign = i ? 'right' : 'left'; g.fillStyle = (CS.CLAN_COLOURS[s.colour] || CS.CLAN_COLOURS[10])[1]; fit(g, s.name, 58, W / 2 - 70); g.fillText(s.name, x, 190); g.fillStyle = '#33261a'; font(g, 84, 900); g.fillText(num(s.sum), x, 276); });
      const all = a.sum + b.sum, at1 = all ? a.sum / all : 0.5; g.fillStyle = (CS.CLAN_COLOURS[b.colour] || CS.CLAN_COLOURS[10])[1]; g.fillRect(40, 336, W - 80, 44); g.fillStyle = (CS.CLAN_COLOURS[a.colour] || CS.CLAN_COLOURS[10])[1]; g.fillRect(40, 336, (W - 80) * at1, 44); g.fillStyle = '#f0e4c8'; g.fillRect(40 + (W - 80) * at1 - 3, 330, 6, 56);
      a.list.slice(0, 5).forEach((p, i) => { const y = 442 + i * 58; g.fillStyle = '#33261a'; g.textAlign = 'left'; fit(g, p.name, 40, 460, 700); g.fillText(p.name, 60, y); g.textAlign = 'right'; font(g, 40, 600); g.fillText(num(p.score), W - 60, y); });
      if (!a.list.length) { g.textAlign = 'center'; g.fillStyle = '#6a5a44'; font(g, 40, 600); g.fillText('Nobody has played for your clan yet', W / 2, 480); }
    } else {
      paper(g, W, H, 'Clan battles'); g.textAlign = 'center'; font(g, 150, 900); g.fillStyle = '#b07a10'; g.fillText(wins, W / 2, 262); g.fillStyle = '#33261a'; font(g, 46, 700); g.fillText(wins === 1 ? 'battle won' : 'battles won', W / 2, 366);
      font(g, 38, 600); g.fillStyle = '#6a5a44'; g.fillText('No battle at the moment. The leader of', W / 2, 452); g.fillText('the clan can start one on the clan page.', W / 2, 502);
    }
    g.textAlign = 'center'; font(g, 40, 800); g.fillStyle = '#b07a10'; g.fillText(`${have} of ${DEN.trophies.length} trophies`, W / 2, H - 38);
  }
  /* A cloth with the first letter of the clan in a ring of stars. */
  const crest = (g, W, H) => {
    const c = paint(), pale = den().colour === 2 ? '#3a2a08' : '#fff6de'; g.fillStyle = c; g.fillRect(0, 0, W, H); const shade = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 6; i++) shade.addColorStop(i / 6, i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.2)'); g.fillStyle = shade; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e8b84a'; g.lineWidth = 12; g.strokeRect(16, -20, W - 32, H - 6); g.lineWidth = 7; g.beginPath(); g.arc(W / 2, H * 0.4, W * 0.3, 0, 7); g.stroke();
    g.fillStyle = pale; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, W * 0.44, 900); g.fillText(den().name[0].toUpperCase(), W / 2, H * 0.408);
    g.fillStyle = '#e8b84a'; for (let i = 0; i < 5; i++) { const x = W / 2 + (i - 2) * W * 0.13, y = H * 0.68 + abs(i - 2) * -8, R = i === 2 ? 17 : 12; g.beginPath(); for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU, r = q % 2 ? R * 0.45 : R; g.lineTo(x + sin(a) * r, y - cos(a) * r); } g.fill(); }
    font(g, W * 0.1, 800); fit(g, den().name, W * 0.13, W * 0.74); g.fillStyle = pale; g.fillText(den().name, W / 2, H * 0.8);
  };

  function outsideHall(w, far, r) {
    /* Four walls: panels below, plaster above, posts and beams, tall windows with the evening behind them. */
    for (let side = 0; side < 4; side++) far.place({ rot: [0, side * (PI / 2), 0] }, () => {
      far.block(S * 2 + 1, 1.32, 0.3, { at: [0, 0.66, -S - 0.13], ...WOOD, dim: 0.8 }); far.block(S * 2 + 1, TALL - 1.3, 0.3, { at: [0, 1.3 + (TALL - 1.3) / 2, -S - 0.17], ...WALL });
      for (let i = 0; i < 24; i++) far.box(0.86, 0.96, 0.05, { at: [-S + 0.52 + i * 1.026, 0.68, -S + 0.02], bevel: 0.02, ...WOOD, dim: 0.86 + r() * 0.24 });
      far.box(S * 2, 0.12, 0.16, { at: [0, 1.32, -S + 0.06], bevel: 0.03, ...DARK }); far.box(S * 2, 0.2, 0.12, { at: [0, 0.1, -S + 0.05], bevel: 0.03, ...DARK }); far.box(S * 2, 0.36, 0.4, { at: [0, TALL - 0.1, -S + 0.12], bevel: 0.05, ...DARK });
      for (let i = 0; i < 7; i++) far.box(0.34, TALL, 0.26, { at: [-S + 0.17 + i * ((S * 2 - 0.34) / 6), TALL / 2, -S + 0.06], bevel: 0.04, ...DARK });
      /* Windows on the two long sides. */
      if (side % 2) for (let i = 0; i < 3; i++) { const x = (i - 1) * 8.23; far.box(2.3, 3.2, 0.16, { at: [x, 3.62, -S + 0.04], bevel: 0.06, ...DARK }); far.box(2.02, 2.92, 0.18, { at: [x, 3.62, -S + 0.045], bevel: 0.02, color: side === 1 ? '#ffb768' : '#ff9a62', glow: 0.75, rough: 0.2 }); for (const q of [-0.5, 0, 0.5]) far.box(0.05, 2.92, 0.22, { at: [x + q * 1.0, 3.62, -S + 0.05], bevel: 0.01, ...DARK }); for (const q of [-0.7, 0, 0.7]) far.box(2.02, 0.05, 0.22, { at: [x, 3.62 + q, -S + 0.05], bevel: 0.01, ...DARK }); far.box(2.6, 0.12, 0.42, { at: [x, 1.98, -S + 0.14], bevel: 0.03, ...PALE }); }
    });
    /* The gables, and a roof with beams across. */
    for (const s of [1, -1]) far.slab([[-S - 0.3, 0], [0, TOP - TALL + 0.05], [S + 0.3, 0]], 0.3, { at: [0, TALL, s * (S + 0.16)], bevel: 0.01, ...WALL, dim: 0.9 });
    const lean = Math.atan2(TOP - TALL, S), long = Math.hypot(TOP - TALL, S) + 0.6; for (const s of [1, -1]) for (let i = 0; i < 12; i++) far.box(long / 12 - 0.015, 0.1, S * 2 + 0.8, { at: [s * (S + 0.25 - cos(lean) * (i + 0.5) * (long / 12)), TALL - 0.06 + sin(lean) * (i + 0.5) * (long / 12), 0], rot: [0, 0, -s * lean], bevel: 0.01, color: i % 2 ? '#6b4326' : '#5c3820', rough: 0.8 });
    for (const z of [-8.2, -2.75, 2.75, 8.2]) { far.box(S * 2, 0.34, 0.3, { at: [0, TALL + 0.05, z], bevel: 0.05, ...DARK }); far.box(0.28, TOP - TALL - 0.2, 0.26, { at: [0, (TOP + TALL) / 2, z], bevel: 0.04, ...DARK }); for (const s of [1, -1]) { far.box(long - 0.5, 0.26, 0.26, { at: [s * S * 0.5, (TALL + TOP) / 2 - 0.2, z], rot: [0, 0, -s * lean], bevel: 0.04, ...DARK }); far.box(3.3, 0.18, 0.2, { at: [s * 3.6, TALL + 0.98, z], rot: [0, 0, s * 0.42], bevel: 0.03, ...DARK }); } }
    /* A curtain behind the stage, with folds and a golden edge. */
    const fold = (x0, x1, y0, y1, n, z, dim) => cloth(far, n * 4, 4, (u, v) => [x0 + (x1 - x0) * u, y1 - (y1 - y0) * v, z + sin(u * n * TAU) * (0.1 + 0.05 * v)], { ...dye({ rough: 0.9 }), paint: (x, y, zz) => ({ dim: dim * (0.62 + 0.5 * min(1, max(0, (zz - z) / 0.3 + 0.5))) }) });
    fold(-6.6, 6.6, 0.3, 5.9, 22, -S + 0.42, 0.8); for (const s of [1, -1]) fold(s * 6.9, s * 5.4, 0.3, 5.9, 5, -S + 0.78, 1); fold(-6.9, 6.9, 5.1, 6.1, 26, -S + 0.98, 1.05); far.box(13.9, 0.12, 0.2, { at: [0, 5.08, -S + 1.0], bevel: 0.03, ...GOLD }); far.can(0.06, 0.06, 14.2, { at: [0, 6.06, -S + 0.8], rot: Z90, seg: 9, ...GOLD });
    /* The big door that you came in by. */
    far.box(3.5, 2.5, 0.2, { at: [0, 1.25, S - 0.08], bevel: 0.05, ...DARK }); for (const s of [1, -1]) { far.box(1.5, 2.3, 0.24, { at: [s * 0.77, 1.17, S - 0.1], bevel: 0.03, ...PALE, dim: 0.85 }); for (const y of [0.6, 1.72]) far.box(1.14, 0.86, 0.28, { at: [s * 0.77, y, S - 0.1], bevel: 0.05, ...WOOD }); far.tube(ring(0.1, 0, 14).map(([x, , z]) => [s * 0.17 + x, 1.14 + z, S - 0.27]), 0.018, { ...GOLD, seg: 6 }); }
    /* The name of the clan above the stage, over the door and over the names on the stand. */
    const { name, best } = den(), ink = den().colour === 2 ? '#2a1c04' : '#fff6de', tags = best.slice(0, 3);
    signs(w, [[name, ink, paint(), ''], [name, '#fff0c8', '#2a180c', ''], ['Trophies', '#fff0c8', '#2a180c', ''], ['Dance floor', '#fff0c8', '#2a180c', ''], ...tags.map((p) => [p.name, '#33261a', '#f0e4c8', ''])],
      [{ n: 0, at: [0, 4.35, -S + 1.16], turn: 0, wide: 7.4 }, { n: 1, at: [0, 2.42, 12 - DEN.gallery[1] - 0.24], turn: PI, wide: 3.4 }, ...[1, -1].map((s) => ({ n: 2, at: [s * (S - 0.12), 2.55, -2.3], turn: -s * PI / 2, wide: 1.7 })),
        ...tags.map((p, i) => { const [, x, h] = DEN.steps[i]; return { n: 4 + i, at: [x, DEN.stage[2] + h - 0.2, DEN.standZ + 0.715], turn: 0, wide: 1.36 }; })], 0.95);
    /* Two boards beside the stage: who is in the clan, and how the battle goes. */
    for (const [x, draw] of [[-9.42, memberBoard], [9.42, battleBoard]]) { far.box(4.5, 3.44, 0.16, { at: [x, 3.0, -S + 0.24], bevel: 0.05, ...DARK }); far.box(4.6, 0.1, 0.26, { at: [x, 1.26, -S + 0.28], bevel: 0.02, ...GOLD }); board(w, 1024, 768, 4.3, [x, 3.0, -S + 0.34], 0, (g) => draw(g, 1024, 768)); }
    /* Banners between the windows. They move a little. */
    const tex = CS.drawTexture(256, 512, (g) => crest(g, 256, 512)), sheets = []; for (const [x, z, turn] of [[-S + 0.42, -4.1, PI / 2], [-S + 0.42, 4.1, PI / 2], [S - 0.42, -4.1, -PI / 2], [S - 0.42, 4.1, -PI / 2]]) {
      const g = new T.PlaneGeometry(1.5, 3, 6, 10), m = new T.Mesh(g, CS.fogged(new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, color: new T.Color(0.78, 0.74, 0.7) }))); m.position.set(x, 4.35, z); m.rotation.y = turn; w.group.add(m); sheets.push({ g, was: g.attributes.position.array.slice() }); far.place({ at: [x, 5.88, z], rot: [0, turn, 0] }, () => { far.can(0.035, 0.035, 1.8, { rot: Z90, seg: 8, ...GOLD }); for (const s of [1, -1]) far.ball(0.07, { at: [s * 0.92, 0, 0], ...GOLD, seg: 10, rows: 7 }); });
    }
    /* Lamps like wheels, on chains. */
    const wheels = [[-6.4, -4.6], [6.4, -4.6], [-6.4, 5], [6.4, 5]], halos = [];
    for (const [x, z] of wheels) { const y = 4.7; far.tube(ring(0.8, y, 24).map(([a, b, c]) => [a + x, b, c + z]), 0.06, { ...DARK, seg: 7 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; far.tube([[x + sin(a) * 0.8, y, z + cos(a) * 0.8], [x - sin(a) * 0.8, y, z - cos(a) * 0.8]], 0.03, { ...DARK, seg: 5 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, X = x + sin(a) * 0.8, Z = z + cos(a) * 0.8; far.can(0.05, 0.06, 0.16, { at: [X, y + 0.12, Z], seg: 9, color: '#f6ecd4' }); far.ball([0.045, 0.09, 0.045], { at: [X, y + 0.27, Z], color: '#ffd27a', glow: 3, seg: 9, rows: 6 }); if (i % 2) far.tube([[X, y, Z], [x, y + 1.3, z]], 0.012, { ...IRON, seg: 4 }); } far.can(0.02, 0.02, 2.2, { at: [x, y + 2.4, z], seg: 5, ...IRON }); halos.push([x, y + 0.2, z, 5.2, '#ffc27a']); }
    /* The spots over the stage. */
    for (const x of [-3.6, 0, 3.6]) { far.place({ at: [x, 5.7, -7.3], rot: [0.75, 0, 0] }, () => { far.can(0.17, 0.13, 0.42, { rot: X90, seg: 14, ...IRON }); far.can(0.14, 0.14, 0.03, { at: [0, 0, -0.22], rot: X90, seg: 14, color: '#fff0c8', glow: 3 }); }); halos.push([x, 5.6, -7.5, 2.2, '#fff0c8']); } far.can(0.04, 0.04, 9, { at: [0, 5.92, -7.2], rot: Z90, seg: 7, ...IRON });
    const fire = w.map.props.find((p) => p.kind === 'hearth'), [hx, , hz] = fire ? world(fire, 0, 0, 0.1) : [0, 0, 0];
    w.glowLamps([...halos, [hx, 0.8, hz, 4, '#ff9a4a'], ...w.map.props.filter((p) => p.kind === 'plinth' && den().won[DEN.trophies[p.look].id]).map((p) => [p.x, 1.5, p.z, 2.1, '#ffd890'])]);

    /* ---- what moves: the dance floor, the mirror ball, the fire and the cloths ---- */
    const N = 8, wide = (DEN.dance * 2) / N, tiles = new T.InstancedMesh(new T.BoxGeometry(wide - 0.05, 0.05, wide - 0.05), CS.fogged(new T.MeshBasicMaterial({ color: '#ffffff' })), N * N), M = new T.Matrix4(), tone = new T.Color(), own = new T.Color(paint()), hsl = own.getHSL({});
    for (let i = 0; i < N * N; i++) { tiles.setMatrixAt(i, M.makeTranslation(-DEN.dance + ((i % N) + 0.5) * wide, 0.02, -DEN.dance + (floor(i / N) + 0.5) * wide)); tiles.setColorAt(i, tone.set('#333333')); }
    tiles.frustumCulled = false; w.group.add(tiles); { const k = new CS.Sculpt(), R = DEN.dance + 0.12; k.box(R * 2, 0.03, R * 2, { at: [0, 0.006, 0], bevel: 0.004, ...INK }); for (const [x, z, a, b] of [[0, R, R * 2 + 0.2, 0.2], [0, -R, R * 2 + 0.2, 0.2], [R, 0, 0.2, R * 2], [-R, 0, 0.2, R * 2]]) k.box(a, 0.06, b, { at: [x, 0.03, z], bevel: 0.015, ...GOLD }); piece(w, k, false); }
    const ball = (() => { const k = new CS.Sculpt(); for (let y = 0; y < 9; y++) { const v = (y + 0.5) / 9 * PI, n = max(5, Math.round(sin(v) * 20)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.place({ rot: [0, a, 0] }, () => k.box(min(0.157, (sin(v) * PI) / n * 0.92), 0.155, 0.03, { at: [0, cos(v) * 0.5, sin(v) * 0.5], rot: [v - PI / 2, 0, 0], bevel: 0.004, color: (i * 7 + y * 3) % 5 ? '#c9d2dc' : '#ffffff', metal: 0.9, rough: 0.08, glow: (i * 7 + y * 3) % 5 ? 0.1 : 0.9 })); } } k.ball(0.49, { ...SILVER, seg: 20, rows: 12 }); return piece(w, k, false); })();
    ball.position.set(0, 5.1, 0); far.can(0.02, 0.02, 3.6, { at: [0, 7.3, 0], seg: 5, ...IRON });
    /* Spots of light that wander over the floor and the walls. */
    const dots = Array.from({ length: 22 }, (_, i) => { const s = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), new T.MeshBasicMaterial({ map: w.haloTex, color: ['#ffd27a', '#8fd8ff', '#ff9ad0', '#ffffff'][i % 4], blending: T.AdditiveBlending, transparent: true, opacity: 0.4, depthWrite: false, fog: false })); s.rotation.order = 'YXZ'; w.group.add(s); return s; });
    const flames = Array.from({ length: 12 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: w.haloTex, color: ['#ff6a1e', '#ffb03a', '#ff8a2a'][i % 3], blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.8 })); w.group.add(s); return s; });
    let next = 0;
    w.beat = 0;
    w.tick = (dt, t) => {
      ball.rotation.y = t * 0.5;
      /* The floor changes with the beat of the tune: denTune in clanhouse.js is as fast. */
      if ((next -= dt) <= 0) {
        next = 0.11; const beat = floor(t * DEN.bpm / 60), show = (floor(beat / 16) + 1) % 4;
        for (let i = 0; i < N * N; i++) {
          const x = i % N, z = floor(i / N), X = x - 3.5, Z = z - 3.5, d = Math.hypot(X, Z); let h = hsl.h, l = 0.12, s = max(0.25, hsl.s);
          if (show === 0) { l = (x + z + beat) % 2 ? 0.5 : 0.08; } else if (show === 1) { h = (d * 0.09 - t * 0.35 + 9) % 1; s = 0.85; l = 0.3 + 0.22 * sin(d * 1.6 - t * 5); } else if (show === 2) { h = ((x + beat) % 8) / 8; s = 0.85; l = (z + beat) % 4 === 0 ? 0.56 : 0.2; } else { h = ((i * 37 + beat * 11) % 17) / 17; s = 0.8; l = (i * 13 + beat * 5) % 3 ? 0.14 : 0.52; }
          tiles.setColorAt(i, tone.setHSL(h, s, l));
        }
        /* White under the feet of whoever stands on it. */
        for (const [px, pz] of w.feet || []) { const x = floor((px + DEN.dance) / wide), z = floor((pz + DEN.dance) / wide); if (x >= 0 && z >= 0 && x < N && z < N) tiles.setColorAt(z * N + x, tone.setRGB(1.25, 1.2, 1.05)); }
        tiles.instanceColor.needsUpdate = true;
      }
      dots.forEach((s, i) => { const a = i * 2.399 + t * 0.21, R = 3.6 + (i % 5) * 1.75, x = sin(a) * R, z = cos(a) * R; if (i % 3) { s.position.set(x * 0.95, 0.075, z * 0.95); s.rotation.set(-PI / 2, 0, 0); } else { const q = i % 2 ? 1 : -1; s.position.set(q * (S - 0.16), 2.2 + 2.6 * abs(sin(a * 0.7)), z * 0.9); s.rotation.set(0, -q * PI / 2, 0); } });
      flames.forEach((s, i) => { const u = (t * (0.9 + i * 0.13) + i * 0.37) % 1; const n = world(fire || { x: 0, z: 0, rot: 0 }, sin(i * 2.3) * 0.38 * (1 - u * 0.6), 0.3 + u * 0.9, 0.12); s.position.set(...n); s.scale.set((1.5 - u * 1.1) * (0.9 + 0.2 * sin(t * 17 + i)), 1.7 - u * 0.9, 1); s.material.opacity = (1 - u) * min(1, u * 6); });
      sheets.forEach(({ g, was }, i) => { const p = g.attributes.position; for (let q = 0; q < p.count; q++) { const x = was[q * 3], y = was[q * 3 + 1]; p.setZ(q, sin(x * 3 + t * 1.1 + i) * 0.05 * (1.5 - y) * 0.6 + 0.02); } p.needsUpdate = true; });
    };
  }

  /* An evening that never ends. */
  const EVENING = { fog: C(0.2, 0.115, 0.06), thick: 0.004, low: 0, lie: 0.5, drift: 0.2, glow: C(0.95, 0.55, 0.28), sky: C(0.3, 0.17, 0.1), sunAt: [0.42, 0.8, 0.42], sun: C(1, 0.8, 0.56), power: 2.5, top: C(0.66, 0.5, 0.36), under: C(0.34, 0.22, 0.14), fill: 1.35, env: 0.42, wet: 0, torch: 0, rain: 0, motes: 0.6, lamp: 0.85 };
  CS.looks.den = {
    moods: CS.moods({ day: EVENING, dusk: { ...EVENING }, storm: { ...EVENING }, party: { ...EVENING } }), bump: 0.35, soil: [0.4, 0.28, 0.18], steps: ['step1', 'step2'], grass: 0, falls: ['motes'], bare: () => true, edge: () => {}, outside: outsideHall, mist: 0, level: () => 0, land: () => 0,
    ground: (map) => planks([[-6.4, -4.6, '#ffc27a', 0.9], [6.4, -4.6, '#ffc27a', 0.9], [-6.4, 5, '#ffc27a', 0.9], [6.4, 5, '#ffc27a', 0.9], [0, -7, '#ffe8c0', 0.8], [9.6, 5.9, '#ff8a3a', 1.6]]),
    bulbs: () => [{ at: [0, 5, -6.6], color: '#ffe8c0', power: 34, far: 13 }, { at: [6.4, 4.3, 3], color: '#ffc27a', power: 26, far: 14 }, { at: [-6.4, 4.3, 0], color: '#ffc27a', power: 26, far: 14 }],
  };

  /* ================= the best three on the stand ================= */
  const V = CS.View.prototype, { render, empty, dispose } = V, ACTS = ['strong', 'cheer', 'clap'];
  Object.assign(V, {
    /* They wear what they really wear, with a golden light round them, and they are glad to be there. */
    heroes(dt) {
      const { best } = den(), t = this.t, up = DEN.stage[2];
      if (!this.stars3) this.stars3 = best.slice(0, 3).map((p, i) => { const look = p.look || 0, b = this.borrow('human', look + CS.BARE); b.wear(p.hat || '', look, p.pack || ''); b.hold(''); b.rim0 = b.rim0 || b.own.uRim.value.clone(); b.own.uRim.value.setRGB(0.5, 0.33, 0.1); return { b, p, i, look }; });
      for (const { b, i, look } of this.stars3) {
        const [, x, h] = DEN.steps[i], long = 7 + i * 1.7, u = (t + i * 2.6) % long, time = CS.actTime(ACTS[i]), act = u < time ? { id: ACTS[i], t: u } : { id: 'stand', t };
        b.burns = undefined; CS.pose(b, { kind: 'human', look, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0, act }, t);
        b.root.position.set(x, up + h + 0.01, DEN.standZ); b.root.rotation.y = 0; b.root.visible = true;
      }
    },
    heroesOff() { for (const { b } of this.stars3 || []) { if (b.rim0) b.own.uRim.value.copy(b.rim0); this.store(b); } this.stars3 = null; },
    render(withArms, vault) {
      if (this.game && this.game.calm) this.heroes(); else if (this.stars3) this.heroesOff();
      render.call(this, withArms, vault);
    },
    empty() { this.heroesOff(); empty.call(this); },
    dispose() { this.heroesOff(); dispose.call(this); },
  });
})();
