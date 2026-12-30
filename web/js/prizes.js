/* Camera Shooter - prizes nobody can buy, new in version 3.8: two for the monster book (13 pages and all 26), and four for coming back
   (after 7, 14, 21 and 28 presents of the day). Who gets them is in progress.js, the wrapping paper is in arsenal.js. Only for show. */
(function () {
  const CS = window.CS, TAU = Math.PI * 2, { sin, cos, abs, PI } = Math, { on, figure, strap, face } = CS.TAILOR, { dome, brim } = CS.HATTER, SIDES = [['L', 1], ['R', -1]];
  const GOLD = { color: '#f2b52e', rough: 0.24, metal: 0.45, glow: 0.1 }, STEEL = { color: '#c3ccd1', rough: 0.24, metal: 0.65 }, WHITE = { color: '#f8f6ee', rough: 0.35 }, INK = { color: '#121316', rough: 0.2 };
  const star = (r, inner = 0.46) => { const p = []; for (let i = 0; i < 10; i++) { const a = -(i / 10) * TAU, w = i % 2 ? r * inner : r; p.push([sin(a) * w, cos(a) * w]); } return p; };
  /* A bow with two loops and two ends. */
  const bow = (k, o, s = 1) => {
    for (const d of [1, -1]) { const p = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU; p.push([d * (0.085 - cos(a) * 0.085) * s, (0.035 + sin(a) * 0.05 + (1 - cos(a)) * 0.022) * s, 0]); } k.tube(p, 0.021 * s, { ...o, seg: 7 }); const end = [[0, 0], [d * 0.12 * s, -0.045 * s], [d * 0.1 * s, -0.01 * s], [d * 0.13 * s, 0.018 * s]]; if (d < 0) end.reverse(); k.slab(end, 0.012 * s, { at: [0, 0.012 * s, 0.02 * s], ...o, dim: 0.86 }); }
    k.ball([0.034 * s, 0.032 * s, 0.032 * s], { at: [0, 0.03 * s, 0], ...o, seg: 11, rows: 8 });
  };

  /* ================= hats ================= */
  Object.assign(CS.HATS, {
    /* A woolly green monster that sits on your head and has all of its teeth. */
    ranger: { make(k) {
      const wool = { color: '#57b83a', rough: 0.98 }, tuft = (x, y, z, r, i) => k.ball([r, r * 1.1, r], { at: [x, y, z], ...wool, dim: 0.86 + (i % 4) * 0.07, seg: 8, rows: 6 });
      dome(k, wool, { top: 0.285, wide: 0.118 });
      for (let j = 0; j < 4; j++) { const n = [20, 18, 14, 8][j], y = [0.165, 0.2, 0.238, 0.268][j], r = [0.117, 0.113, 0.092, 0.055][j]; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; tuft(sin(a) * r, y, cos(a) * r * 1.12 - 0.012, 0.024, i + j); } }
      /* Teeth along the front. */
      for (let i = -4; i <= 4; i++) { const a = i * 0.24, w = i % 2 ? 0.011 : 0.014; k.slab([[-w, 0.012], [w, 0.012], [0, i % 2 ? -0.02 : -0.03]], 0.01, { at: [sin(a) * 0.128, 0.155, cos(a) * 0.143 - 0.012], rot: [0, a, 0], ...WHITE, bevel: 0.002 }); }
      /* Two eyes of different sizes. */
      for (const [x, y, r] of [[-0.043, 0.275, 0.043], [0.046, 0.262, 0.033]]) { k.ball(r, { at: [x, y, 0.082], ...WHITE, rough: 0.12, seg: 18, rows: 12 }); k.ball(r * 0.5, { at: [x * 0.93, y - r * 0.05, 0.082 + r * 0.66], ...INK, seg: 13, rows: 9 }); k.ball(r * 0.15, { at: [x * 0.93 + r * 0.22, y + r * 0.2, 0.082 + r * 1.06], color: '#ffffff', glow: 1.2, seg: 7, rows: 5 }); }
      for (const s of [1, -1]) k.tube([[s * 0.075, 0.25, -0.02], [s * 0.112, 0.3, -0.025], [s * 0.112, 0.352, -0.02], [s * 0.088, 0.385, -0.012]], [0.021, 0.017, 0.011, 0.003], { color: '#ffb52e', rough: 0.45, seg: 9 });
    } },
    /* Open it, and out jumps a star. */
    gift: { make(k) {
      const paper = { color: '#7a3fd0', rough: 0.35 }, rib = { color: '#ffd23c', rough: 0.3 };
      k.place({ at: [0, 0, -0.012] }, () => {
        k.box(0.262, 0.14, 0.286, { at: [0, 0.21, 0], ...paper, bevel: 0.014 }); k.box(0.052, 0.146, 0.291, { at: [0, 0.21, 0], ...rib, bevel: 0.004 }); k.box(0.267, 0.146, 0.052, { at: [0, 0.21, 0], ...rib, bevel: 0.004 });
        k.box(0.225, 0.012, 0.25, { at: [0, 0.279, 0], color: '#26114a', rough: 0.9, bevel: 0.004 });
        /* The lid hangs open at the back. */
        k.place({ at: [0, 0.285, -0.146], rot: [-1.05, 0, 0] }, () => { k.box(0.285, 0.045, 0.3, { at: [0, 0.02, 0.146], ...paper, dim: 1.12, bevel: 0.012 }); k.box(0.053, 0.05, 0.304, { at: [0, 0.02, 0.146], ...rib, bevel: 0.004 }); k.box(0.289, 0.05, 0.053, { at: [0, 0.02, 0.146], ...rib, bevel: 0.004 }); k.place({ at: [0, 0.046, 0.146] }, () => bow(k, { color: '#ff4f8b', rough: 0.35 }, 0.72)); });
        const coil = []; for (let i = 0; i <= 44; i++) { const a = (i / 44) * TAU * 5; coil.push([sin(a) * 0.03 + (i / 44) ** 2 * 0.018, 0.28 + i * 0.0035, cos(a) * 0.03 + 0.012]); } k.tube(coil, 0.0048, { ...STEEL, seg: 5 });
        k.slab(star(0.088, 0.5), 0.034, { at: [0.02, 0.5, 0.012], rot: [0, 0, -0.16], color: '#ffd23c', rough: 0.3, glow: 0.5, bevel: 0.012 });
        for (const s of [1, -1]) k.ball([0.0085, 0.012, 0.006], { at: [0.02 + s * 0.02, 0.51 - s * 0.003, 0.032], ...INK, seg: 8, rows: 6 }); k.tube([[-0.002, 0.485, 0.032], [0.016, 0.473, 0.033], [0.036, 0.479, 0.032]], 0.0035, { ...INK, seg: 5 });
      });
    } },
  });

  /* ================= a bunch of balloons on your back ================= */
  const TINTS = ['#ff3f5f', '#ffc928', '#2f9fff', '#7bd13a', '#b45cff', '#ff8a2a'], SPOTS = [[0, 0.98, -0.3], [-0.24, 0.8, -0.26], [0.25, 0.83, -0.24], [-0.13, 0.7, -0.45], [0.14, 0.68, -0.46], [0.0, 0.62, -0.16]];
  CS.PACKS.balloons = {
    make(k) { CS.packStraps(k, { color: '#3a4a9a', rough: 0.7 }); k.box(0.15, 0.12, 0.05, { at: [0, 0.3, -0.145], color: '#3a4a9a', rough: 0.7, bevel: 0.02 }); k.ball([0.04, 0.04, 0.02], { at: [0, 0.3, -0.172], ...GOLD, seg: 12, rows: 8 }); },
    /* Each one pulls at its own string. */
    parts: SPOTS.map(([x, y, z], i) => ({ at: [0, 0.31, -0.17], make(k) {
      const c = { color: TINTS[i], rough: 0.14 }, X = x, Y = y - 0.31, Z = z + 0.17; k.tube([[0, 0, 0], [X * 0.25, Y * 0.42, Z * 0.35], [X * 0.8, Y * 0.72, Z * 0.85], [X, Y - 0.155, Z]], 0.0028, { color: '#f4f1e8', rough: 0.9, seg: 4 });
      k.loft([[-0.15, 0.012, 0.012], [-0.135, 0.022, 0.022], [-0.1, 0.06, 0.06], [-0.04, 0.1, 0.1], [0.03, 0.118, 0.118], [0.09, 0.1, 0.1], [0.13, 0.055, 0.055], [0.146, 0.006, 0.006]], { at: [X, Y, Z], seg: 18, ...c, glow: 0.06 });
      k.can(0.016, 0.006, 0.02, { at: [X, Y - 0.156, Z], ...c, dim: 0.8, seg: 8 }); k.ball([0.018, 0.034, 0.01], { at: [X - 0.045, Y + 0.075, Z + 0.078], rot: [-0.55, -0.5, 0.4], color: '#ffffff', glow: 0.5, rough: 0.1, seg: 8, rows: 6 });
    }, move(m, t, b) { const fast = b.flying ? 0.24 : 0; m.rotation.x = -fast + sin(t * 1.3 + i * 1.1) * 0.045; m.rotation.z = sin(t * 1.05 + i * 1.7) * 0.06; } })),
  };

  /* ================= a treasure chest, open, and full to the top ================= */
  CS.PACKS.chest = {
    make(k) {
      const wood = { color: '#7a4a22', rough: 0.7, paint: (x, y, z) => ({ dim: 0.8 + 0.2 * sin(y * 90 + sin(x * 20) * 1.5) }) }, iron = { color: '#d9a634', rough: 0.25, metal: 0.95, wear: 0.15 };
      CS.packStraps(k, { color: '#4a2c14', rough: 0.7 });
      k.place({ at: [0, 0.13, -0.285] }, () => {
        k.box(0.372, 0.2, 0.24, { at: [0, 0.1, 0], ...wood, bevel: 0.012 }); for (const y of [0.05, 0.1, 0.15]) k.box(0.376, 0.005, 0.244, { at: [0, y, 0], color: '#3d2410', rough: 0.9, bevel: 0.001 });
        for (const x of [-0.165, -0.06, 0.06, 0.165]) k.box(0.03, 0.212, 0.252, { at: [x, 0.1, 0], ...iron, bevel: 0.005 }); for (const y of [0.012, 0.192]) k.box(0.384, 0.024, 0.254, { at: [0, y, 0], ...iron, bevel: 0.005 });
        for (const x of [-0.165, -0.06, 0.06, 0.165]) for (const y of [0.05, 0.1, 0.15]) k.ball(0.007, { at: [x, y, -0.128], ...iron, dim: 1.2, seg: 6, rows: 4 });
        k.box(0.07, 0.075, 0.02, { at: [0, 0.165, -0.132], ...iron, bevel: 0.008 }); k.can(0.011, 0.011, 0.006, { at: [0, 0.172, -0.144], rot: [PI / 2, 0, 0], seg: 10, ...INK }); k.box(0.008, 0.024, 0.006, { at: [0, 0.157, -0.144], bevel: 0.001, ...INK });
        /* A heap of coins with jewels and a crown in it. */
        k.ball([0.165, 0.075, 0.105], { at: [0, 0.195, 0], ...GOLD, seg: 18, rows: 10 }); const r = CS.random(17);
        for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.95, x = sin(a) * d * 0.155, z = cos(a) * d * 0.1, y = 0.197 + 0.074 * Math.sqrt(Math.max(0, 1 - d * d)); k.can(0.021, 0.021, 0.006, { at: [x, y, z], rot: [(r() - 0.5) * 1.6, 0, (r() - 0.5) * 1.6], seg: 12, ...GOLD, glow: 0.12 }); }
        for (const [x, y, z, c, s] of [[-0.1, 0.262, -0.04, '#ff3355', 0.026], [0.09, 0.262, -0.045, '#35c8ff', 0.028], [0.02, 0.27, -0.06, '#4dff8a', 0.021], [0.13, 0.235, 0.03, '#c06aff', 0.023]]) k.loft([[-s, 0.002, 0.002], [0, s, s], [s * 0.4, s * 0.72, s * 0.72], [s * 0.45, 0.002, 0.002]], { at: [x, y, z], rot: [0.5, 0, x * 3], seg: 8, flat: true, color: c, glow: 0.9, rough: 0.05 });
        k.place({ at: [-0.02, 0.272, 0.015], rot: [-0.25, 0.3, 0.22] }, () => { k.loft([[0, 0.052, 0.052], [0.028, 0.055, 0.055]], { seg: 18, open: true, ...GOLD }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.loft([[0.02, 0.018, 0.006], [0.062, 0.003, 0.003]], { at: [sin(a) * 0.053, 0, cos(a) * 0.053], rot: [0, a, 0], seg: 6, ...GOLD }); k.ball(0.007, { at: [sin(a) * 0.053, 0.066, cos(a) * 0.053], color: i % 2 ? '#ff3355' : '#35c8ff', glow: 1, seg: 7, rows: 5 }); } });
        for (let i = 0; i < 9; i++) k.ball(0.0095, { at: [0.09 + i * 0.012, 0.222 - i * i * 0.0016, -0.1 - i * 0.004], color: '#fbf4ea', rough: 0.15, seg: 7, rows: 5 });
      });
    },
    /* The lid is on hinges: it moves a little as you walk, and swings open when you fly. */
    parts: [{ at: [0, 0.335, -0.165], make(k) {
      const wood = { color: '#7a4a22', rough: 0.7, paint: (x, y) => ({ dim: 0.8 + 0.2 * sin(y * 90) }) }, iron = { color: '#d9a634', rough: 0.25, metal: 0.95 }, arch = (w, x, R, o) => { const pts = [[0, 0]]; for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI; pts.push([-0.12 + cos(a) * R, sin(a) * R * 0.75]); } k.slab(pts.slice(1), w, { at: [x, 0, 0], rot: [0, -PI / 2, 0], bevel: 0.004, ...o }); };
      arch(0.372, 0, 0.12, wood); for (const x of [-0.165, -0.06, 0.06, 0.165]) arch(0.03, x, 0.128, iron); k.box(0.384, 0.022, 0.254, { at: [0, 0.006, -0.12], ...iron, bevel: 0.005 }); k.box(0.33, 0.004, 0.21, { at: [0, -0.006, -0.12], color: '#8c1f2a', rough: 0.95, bevel: 0.001 });
    }, move(m, t, b) { m.rotation.x = 1.0 + sin(t * 2.1) * 0.04 + (b.flying ? 0.35 : 0); } }],
  };

  /* Cloth round a body that stands open in front. rows, from the bottom up: height, how wide, how deep, how far open. fold: how deep the folds are. */
  function sheet(k, rows, o, fold = 0, N = 40) {
    const p = [], n = [], t = [], R = rows.length;
    for (const side of [1, -1]) rows.forEach(([y, w, d, gap], j) => { for (let i = 0; i <= N; i++) { const a = gap + (i / N) * (TAU - gap * 2), f = 1 + (fold * (R - 1 - j) * cos(a * 9)) / (R - 1) - (side < 0 ? 0.05 : 0), l = Math.hypot(sin(a) / w, cos(a) / d); p.push(sin(a) * w * f, y, cos(a) * d * f); n.push((side * sin(a)) / w / l, 0, (side * cos(a)) / d / l); } });
    for (const s of [0, 1]) for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const a = s * R * (N + 1) + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (s) t.push(a, c, b, b, c, d); else t.push(a, b, c, b, d, c); }
    k.raw(p, n, t, { ...o, paint: (x, y, z) => ({ dim: 0.9 + 0.1 * cos(Math.atan2(x, z) * 9) * (fold ? 1 : 0.4) }) });
  }

  /* ================= outfits ================= */
  /* A long coat, a hat with a wide brim, and everything you need for a night in the haunted castle. */
  CS.SUITS[30] = { bump: 0.75, tall: 2.0, hat: { at: [0, 0.055, -0.004], scale: 1.1 }, back: -0.03, make() {
    const k = new CS.Sculpt(), hide = { color: '#4b2f1c', rough: 0.62 }, dark = { color: '#2a1c13', rough: 0.7 }, shirt = { color: '#d9d0bd', rough: 0.95 }, pants = { color: '#2c2c31', rough: 0.9 }, red = { color: '#a5141d', rough: 0.85 }, slime = { color: '#57ff5a', glow: 1.5, rough: 0.2 }, felt = { color: '#1f1b1a', rough: 0.95 };
    figure(k, { top: shirt, low: pants, arm: hide, fore: hide, shin: dark, boot: dark, glove: { color: '#17120f', rough: 0.7 }, fat: 1.02 });
    on(k, 'spine', () => {
      /* The coat stands open in front. */
      sheet(k, [[-0.075, 0.19, 0.147, 0.42], [0.02, 0.183, 0.14, 0.42], [0.1, 0.181, 0.138, 0.42], [0.2, 0.193, 0.143, 0.42], [0.3, 0.207, 0.146, 0.42], [0.39, 0.211, 0.143, 0.44], [0.45, 0.185, 0.126, 0.5], [0.492, 0.118, 0.1, 0.62]], hide);
      for (const s of [1, -1]) { k.tube([[s * 0.09, 0.47, 0.085], [s * 0.082, 0.36, 0.14], [s * 0.076, 0.2, 0.146], [s * 0.08, -0.05, 0.142]], [0.024, 0.021, 0.015, 0.012], { ...hide, dim: 0.72, seg: 8 }); const flap = [[0, 0.02], [s * 0.1, 0.07], [s * 0.115, -0.03], [s * 0.02, -0.09]]; if (s > 0) flap.reverse(); k.slab(flap, 0.016, { at: [s * 0.055, 0.42, 0.132], rot: [-0.18, s * 0.42, 0], ...hide, dim: 0.78, bevel: 0.004 }); }
      /* Belts: one round the middle, one across, with bottles that glow. */
      strap(k, 0.0, 0.055, dark, 1.06); k.box(0.075, 0.07, 0.016, { at: [0, 0.028, 0.144], ...STEEL, bevel: 0.008 }); k.box(0.043, 0.038, 0.02, { at: [0, 0.028, 0.1455], ...dark, bevel: 0.004 });
      const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([-0.155 + u * 0.3, 0.47 - u * 0.4, 0.06 + sin(u * PI) * 0.1]); } k.tube(p, 0.0175, { ...dark, seg: 7 });
      for (let i = 0; i < 4; i++) { const u = 0.24 + i * 0.17, x = -0.155 + u * 0.3, y = 0.47 - u * 0.4, z = 0.068 + sin(u * PI) * 0.108; k.place({ at: [x, y, z + 0.012], rot: [0, 0, 0.64] }, () => { k.can(0.0145, 0.0145, 0.052, { ...(i % 2 ? { color: '#ff8a1c', glow: 1.3, rough: 0.2 } : slime), seg: 10 }); k.can(0.0095, 0.0095, 0.018, { at: [0, 0.033, 0], color: '#8a6238', rough: 0.9, seg: 8 }); k.can(0.0165, 0.0165, 0.012, { at: [0, -0.012, 0], ...dark, seg: 10 }); }); }
      /* The scarf. */
      k.loft([[0.45, 0.115, 0.105, 0, 0.004], [0.49, 0.112, 0.107, 0, 0.012], [0.535, 0.088, 0.093, 0, 0.01]], { seg: 20, ...red, paint: (x, y, z) => ({ dim: 0.82 + 0.26 * abs(sin(Math.atan2(x, z) * 5 + y * 60)) }) });
      k.slab([[-0.03, 0], [0.034, 0], [0.045, -0.2], [0.012, -0.23], [-0.024, -0.19]], 0.014, { at: [-0.062, 0.46, 0.148], rot: [-0.05, 0, 0.12], ...red, dim: 0.86, bevel: 0.004 });
    });
    /* The tails of the coat, down to the knees. They hang from the hips, so they do not follow the legs. */
    on(k, 'hips', () => sheet(k, [[-0.36, 0.268, 0.226, 0.7], [-0.27, 0.247, 0.206, 0.68], [-0.17, 0.225, 0.184, 0.64], [-0.07, 0.206, 0.164, 0.58], [0.03, 0.193, 0.15, 0.5], [0.13, 0.187, 0.144, 0.42]], hide, 0.016));
    on(k, 'head', () => {
      face(k, { smile: false });
      k.loft([[-0.045, 0.082, 0.085, 0, 0.006], [0.03, 0.087, 0.1, 0, 0.008], [0.088, 0.092, 0.111, 0, 0.004]], { seg: 22, ...red, paint: (x, y, z) => ({ dim: 0.84 + 0.22 * abs(sin(y * 55 + x * 14)) }) });
      k.loft([[0.05, 0.09, 0.08, 0, -0.03], [0.17, 0.094, 0.094, 0, -0.024]], { seg: 18, color: '#2a1a10', rough: 0.95 });
      brim(k, 0.09, 0.225, 0.176, { ...felt, at: [0, 0, -0.012] }, { side: 0.03, nose: -0.022, thick: 0.011 });
      k.loft([[0.165, 0.108, 0.124], [0.215, 0.103, 0.118], [0.28, 0.092, 0.105], [0.305, 0.072, 0.082], [0.3, 0.02, 0.03]], { seg: 24, at: [0, 0, -0.012], ...felt }); k.loft([[0.18, 0.1115, 0.1275], [0.212, 0.1065, 0.1225]], { seg: 24, at: [0, 0, -0.012], open: true, ...red });
      k.box(0.042, 0.036, 0.008, { at: [0, 0.196, 0.113], ...STEEL, bevel: 0.005 });
      /* A tooth from every monster worth writing down. */
      for (const [a, l] of [[0.75, 0.036], [1.05, 0.046], [1.35, 0.034]]) k.can(0.0085, 0.001, l, { at: [sin(a) * 0.115, 0.215, cos(a) * 0.13 - 0.012], rot: [0.25, a, 0], ...WHITE, seg: 8 });
    });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => { k.ball([0.085, 0.062, 0.088], { at: [d * 0.012, 0.012, 0], ...hide, dim: 0.72, seg: 14, rows: 9 }); if (d > 0) { k.ball([0.088, 0.05, 0.09], { at: [0.022, 0.034, 0], ...STEEL, dim: 0.7, seg: 14, rows: 9 }); for (const a of [-0.6, 0.6]) k.can(0.013, 0.001, 0.05, { at: [0.048, 0.088, a * 0.06], rot: [a * 0.5, 0, -0.5], ...STEEL, seg: 8 }); } });
      on(k, 'fore' + s, () => { k.loft([[-0.215, 0.056, 0.058], [-0.12, 0.06, 0.063], [-0.1, 0.062, 0.065]], { seg: 13, open: true, ...dark }); for (const y of [-0.13, -0.18]) k.loft([[y - 0.007, 0.061, 0.063], [y + 0.007, 0.061, 0.063]], { seg: 13, open: true, ...GOLD, dim: 0.7 }); });
      on(k, 'shin' + s, () => { for (const y of [-0.13, -0.22, -0.31]) { k.loft([[y - 0.011, 0.066 + y * 0.012, 0.073 + y * 0.012, 0, -0.004], [y + 0.011, 0.066 + y * 0.012, 0.073 + y * 0.012, 0, -0.004]], { seg: 14, open: true, ...hide }); k.box(0.022, 0.026, 0.01, { at: [0, y, 0.066], ...STEEL, bevel: 0.003 }); } });
    }
    return k;
  } };

  /* The best present is you. */
  CS.SUITS[31] = { bump: 0.2, tall: 2.12, hat: { at: [0, 0.075, -0.004], scale: 1.18 }, back: -0.125, make() {
    const k = new CS.Sculpt(), paper = { color: '#e0243a', rough: 0.34 }, rib = { color: '#ffe27a', rough: 0.24, metal: 0.2 }, tights = { color: '#f4f1e8', rough: 0.85 }, green = { color: '#1f8f4a', rough: 0.4 };
    figure(k, { top: paper, low: tights, arm: tights, glove: green, boot: green });
    const W = 0.47, D = 0.4, H = 0.6, Y = 0.165;
    on(k, 'spine', () => {
      k.box(W, H, D, { at: [0, Y, 0], ...paper, bevel: 0.022 });
      /* Stars on the paper. */
      const put = (x, y, z, yaw, i) => k.slab(star(0.034 + (i % 3) * 0.007), 0.006, { at: [x, y, z], rot: [0, yaw, i], color: i % 2 ? '#ffffff' : '#ffd23c', rough: 0.3, glow: 0.12 });
      for (const [x, y, i] of [[-0.16, 0.38, 0], [0.15, 0.4, 1], [-0.13, 0.03, 2], [0.165, 0.0, 3], [-0.175, 0.2, 4], [0.13, 0.13, 5]]) { put(x, y, D / 2 + 0.003, 0, i); put(x, y - 0.03, -D / 2 - 0.003, PI, i + 1); }
      for (const [z, y, i] of [[-0.12, 0.34, 1], [0.12, 0.05, 2], [0.11, 0.3, 4], [-0.13, 0.0, 5]]) for (const s of [1, -1]) put(s * (W / 2 + 0.003), y, z, (s * PI) / 2, i);
      k.box(0.085, H + 0.012, D + 0.016, { at: [0, Y, 0], ...rib, bevel: 0.006 }); k.box(W + 0.016, 0.075, D + 0.016, { at: [0, 0.225, 0], ...rib, bevel: 0.006 });
      k.place({ at: [0, 0.215, D / 2 + 0.03], scale: 1.05 }, () => bow(k, green, 1));
      /* A card with your name on it. */
      k.box(0.085, 0.06, 0.006, { at: [0.135, 0.235, D / 2 + 0.016], rot: [0, 0, -0.2], ...WHITE, bevel: 0.004 }); for (const y of [0.244, 0.229]) k.box(0.055, 0.006, 0.003, { at: [0.135 + (y - 0.235) * 0.2, y, D / 2 + 0.0205], rot: [0, 0, -0.2], color: '#5a6062', rough: 0.8, bevel: 0.001 });
      k.loft([[0.45, 0.12, 0.11], [0.5, 0.1, 0.095], [0.53, 0.07, 0.072]], { seg: 18, ...green });
    });
    on(k, 'head', () => {
      face(k); k.loft([[0.05, 0.088, 0.082, 0, -0.03], [0.17, 0.097, 0.1, 0, -0.02]], { seg: 20, color: '#5a3416', rough: 0.95 });
      /* The lid. */
      k.box(0.35, 0.082, 0.35, { at: [0, 0.222, -0.006], rot: [0.05, 0, -0.07], ...paper, dim: 1.05, bevel: 0.016 }); k.box(0.066, 0.088, 0.356, { at: [0, 0.222, -0.006], rot: [0.05, 0, -0.07], ...rib, bevel: 0.005 }); k.box(0.356, 0.088, 0.066, { at: [0, 0.222, -0.006], rot: [0.05, 0, -0.07], ...rib, bevel: 0.005 });
      k.place({ at: [0.004, 0.266, -0.006], rot: [0, 0.35, -0.07] }, () => { bow(k, green, 1.02); k.place({ rot: [0, PI / 2, 0] }, () => bow(k, green, 0.8)); });
    });
    for (const [s] of SIDES) { on(k, 'arm' + s, () => { for (let i = 0; i < 4; i++) k.loft([[-0.09 - i * 0.06, 0.068 - i * 0.0035, 0.07 - i * 0.0035], [-0.068 - i * 0.06, 0.068 - i * 0.0035, 0.07 - i * 0.0035]], { seg: 14, open: true, ...paper }); }); on(k, 'leg' + s, () => { for (let i = 0; i < 4; i++) k.loft([[-0.14 - i * 0.09, 0.096 - i * 0.008, 0.106 - i * 0.009], [-0.108 - i * 0.09, 0.096 - i * 0.008, 0.106 - i * 0.009]], { seg: 14, open: true, ...paper }); }); on(k, 'shin' + s, () => { for (let i = 0; i < 2; i++) k.loft([[-0.1 - i * 0.09, 0.073 - i * 0.004, 0.081 - i * 0.004, 0, -0.008], [-0.068 - i * 0.09, 0.073 - i * 0.004, 0.081 - i * 0.004, 0, -0.008]], { seg: 14, open: true, ...paper }); k.ball(0.022, { at: [0, -0.4, 0.17], ...GOLD, seg: 10, rows: 7 }); }); }
    return k;
  } };
})();
