/* Camera Shooter - backpacks, new in version 3.5, and how they hang on somebody's back. Without one everybody carries the plain
   grey bag. Outfits can bring a piece that moves by itself, such as a cape, and that hangs here as well. Only for show.       */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2;
  const GOLD = { color: '#f0b32c', rough: 0.26, metal: 0.5 }, STEEL = { color: '#aeb6bb', rough: 0.3, metal: 0.6 }, INK = { color: '#17181c', rough: 0.6 }, WHITE = { color: '#f6f4ee', rough: 0.4 }, BELT = { color: '#2b2f33', rough: 0.85 };
  /* Over the shoulders and under the arms, for everything with straps. */
  const straps = CS.packStraps = (k, o = BELT, w = 0.105) => { for (const s of [1, -1]) k.tube([[s * w, 0.44, -0.13], [s * w * 1.06, 0.497, -0.03], [s * w * 1.08, 0.46, 0.1], [s * w * 1.12, 0.32, 0.156], [s * w * 1.35, 0.14, 0.132], [s * w * 1.72, 0.07, 0.02], [s * w * 1.35, 0.08, -0.12]], 0.0165, { ...o, seg: 8 }); };

  /* A plain bag, or two bottles of air on a space suit. */
  const plain = (space) => (k) => {
    k.box(0.26, 0.34, 0.13, { at: [0, 0.27, -0.18], color: space ? '#c9cdd0' : '#4a4a3a', rough: 0.9, bevel: 0.035 });
    if (space) for (const d of [1, -1]) k.can(0.045, 0.045, 0.36, { at: [d * 0.075, 0.3, -0.25], color: '#eef0f1', rough: 0.4, seg: 12 });
    k.can(0.055, 0.055, 0.3, { at: [0, 0.46, -0.19], rot: [0, 0, Math.PI / 2], color: '#6b6448', rough: 0.95, seg: 10 });
  };

  /* Feathers or skin between bones: one wing, from the shoulder outwards. d: 1 is the left one. */
  function feathers(k, d, [far, near, tip] = ['#dfe7f4', '#f2f5fb', '#ffffff']) {
    const row = (n, len, wide, z, y0, lift, look) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), x = 0.03 + u * 0.37, y = y0 + Math.sin(u * 2.5) * lift, l = len * (0.6 + 0.55 * u); k.slab([[-wide * 0.7, 0.02], [-wide, -l * 0.4], [-wide * 0.95, -l * 0.75], [-wide * 0.55, -l * 0.94], [0, -l], [wide * 0.55, -l * 0.94], [wide * 0.95, -l * 0.75], [wide, -l * 0.4], [wide * 0.7, 0.02]], 0.01, { at: [d * x, y, z - (i % 2) * 0.007], rot: [0.1, 0, d * (0.02 + u ** 1.3 * 0.95)], ...look, dim: 0.8 + (i % 2) * 0.18, bevel: 0.004 }); } };
    row(10, 0.52, 0.034, 0, 0.06, 0.18, { color: far, rough: 0.85 }); for (const s of [1, -1]) { row(8, 0.33, 0.035, s * 0.017, 0.07, 0.18, { color: near, rough: 0.85 }); row(7, 0.18, 0.034, s * 0.03, 0.08, 0.175, { color: tip, rough: 0.85, glow: 0.05 }); }
    k.tube([[0, 0.0, 0], [d * 0.08, 0.135, 0], [d * 0.2, 0.25, 0], [d * 0.32, 0.245, 0], [d * 0.41, 0.165, 0]], [0.034, 0.042, 0.042, 0.036, 0.014], { color: tip, rough: 0.85, seg: 10 });
  }
  function leather(k, d, skin = { color: '#7d1420', rough: 0.55 }, bone = { color: '#33121a', rough: 0.5 }) {
    const tips = [[0.74, 0.0, -0.1], [0.62, -0.3, -0.07], [0.4, -0.42, -0.04], [0.15, -0.36, -0.01]], hand = [0.36, 0.3, -0.04];
    k.tube([[0, 0.02, 0], [d * 0.14, 0.15, -0.01], [d * hand[0], hand[1], hand[2]]], [0.034, 0.028, 0.026], { ...bone, seg: 9 });
    tips.forEach(([x, y, z], i) => k.tube([[d * hand[0], hand[1], hand[2]], [d * (hand[0] * 0.45 + x * 0.55 + (i ? 0.02 : 0)), hand[1] * 0.45 + y * 0.55 + 0.055, (hand[2] + z) / 2 - 0.02], [d * x, y, z]], [0.02, 0.014, 0.004], { ...bone, seg: 7 }));
    k.can(0.013, 0.001, 0.06, { at: [d * hand[0], hand[1] + 0.035, hand[2]], ...WHITE, seg: 8 });
    /* The skin hangs between the fingers in bows. */
    const fan = [...tips, [0.0, -0.16, 0]], p = [], t = [], N = 6;
    for (let f = 0; f < fan.length - 1; f++) { const a = fan[f], b = fan[f + 1], base = p.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, e = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * u), sag = Math.sin(u * Math.PI) * 0.075 * v; p.push(d * (hand[0] + (e[0] - hand[0]) * v), hand[1] + (e[1] + sag - hand[1]) * v, hand[2] + (e[2] - hand[2]) * v - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.035); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i, r = q + N + 1; t.push(q, r, r + 1, q, r + 1, q + 1); } }
    const back = t.slice(); for (let i = 0; i < t.length; i += 3) back.push(t[i], t[i + 2], t[i + 1]);
    /* Seen from both sides, so it is there twice. */
    const n = p.length / 3, q = [...p, ...p.map((v, i) => (i % 3 === 2 ? v - 0.004 : v))]; k.raw(q, null, [...t, ...t.flatMap((_, i) => (i % 3 ? [] : [t[i] + n, t[i + 2] + n, t[i + 1] + n]))], { ...skin, paint: (x, y) => ({ dim: 0.75 + 0.35 * Math.abs(Math.sin(x * 21 + y * 17)) }) });
  }

  /* make: what stays still. parts: what moves, each with its own place and a move(mesh, seconds, body). */
  CS.PACKER = { feathers, leather };
  CS.PACKS = {
    /* The prize for three clan battles: a flag on a pole that waves in the wind. */
    banner: { make(k) {
      straps(k); k.box(0.2, 0.2, 0.09, { at: [0, 0.25, -0.165], color: '#5a3a22', rough: 0.7, bevel: 0.03 }); k.can(0.02, 0.02, 0.24, { at: [0, 0.27, -0.23], ...GOLD, seg: 12 }); k.can(0.0125, 0.0125, 0.98, { at: [0, 0.64, -0.23], color: '#7b5230', rough: 0.6, seg: 10 });
      k.ball([0.03, 0.034, 0.03], { at: [0, 1.15, -0.23], ...GOLD, seg: 14, rows: 9 }); k.can(0.017, 0.001, 0.08, { at: [0, 1.21, -0.23], ...GOLD, seg: 10 }); for (const y of [1.09, 0.68]) k.can(0.019, 0.019, 0.025, { at: [0, y, -0.23], ...GOLD, seg: 12 });
    }, parts: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: [0, 0.88, -0.23], make(k) {
      /* Eight strips: each one swings a little later than the one before it. */
      const w = 0.085, bolt = [[0.02, 0.15], [0.075, 0.15], [0.035, 0.035], [0.085, 0.035], [-0.045, -0.155], [-0.012, -0.02], [-0.065, -0.02]];
      k.box(0.007, 0.4, w + 0.006, { at: [0, 0, -w / 2], color: i % 4 < 2 ? '#5a2ea6' : '#4a2391', rough: 0.85, bevel: 0.002 }); for (const s of [1, -1]) k.box(0.01, 0.022, w + 0.006, { at: [0, s * 0.187, -w / 2], ...GOLD, bevel: 0.002 });
      if (i === 7) k.box(0.01, 0.32, 0.02, { at: [0, 0, -w], ...GOLD, bevel: 0.002 });
      if (i === 3) k.slab(bolt, 0.026, { at: [0, 0, -w * 0.6], rot: [0, Math.PI / 2, 0], ...GOLD, glow: 0.2, bevel: 0.004 });
    }, move(m, t, b) {
      const run = b.rushing || 0, sway = (n) => Math.sin(t * (4.2 + run * 3) - n * 0.85) * (0.07 + n * 0.022) * (1 - run * 0.3), lean = 0.95 - run * 0.8; let x = 0, z = 0, a = 0;
      for (let n = 0; n <= i; n++) { a = lean + sway(n) * 1.6; if (n < i) { x += Math.sin(a) * 0.085; z -= Math.cos(a) * 0.085; } }
      m.position.set(x, 0.88 - Math.max(0, 1 - run) * i * i * 0.0007, -0.23 + z); m.rotation.y = -a;
    } })) },
    school: { make(k) {
      const red = { color: '#e0392f', rough: 0.8 }, blue = { color: '#2a62c8', rough: 0.8 };
      straps(k, blue); k.box(0.29, 0.36, 0.14, { at: [0, 0.265, -0.195], ...red, bevel: 0.05 }); k.box(0.3, 0.13, 0.155, { at: [0, 0.4, -0.197], ...blue, bevel: 0.05 }); k.box(0.21, 0.15, 0.05, { at: [0, 0.19, -0.275], ...red, dim: 0.85, bevel: 0.024 }); k.box(0.2, 0.012, 0.012, { at: [0, 0.24, -0.298], ...GOLD });
      k.tube([[-0.035, 0.462, -0.19], [-0.03, 0.51, -0.19], [0.03, 0.51, -0.19], [0.035, 0.462, -0.19]], 0.01, { ...blue, seg: 7 });
      const p = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 0.017 : 0.04; p.push([Math.sin(a) * r, Math.cos(a) * r]); } k.slab(p.reverse(), 0.01, { at: [0, 0.4, -0.279], color: '#ffd23c', rough: 0.4 });
      /* A bottle and a ruler. */
      k.can(0.033, 0.033, 0.15, { at: [0.18, 0.2, -0.2], color: '#5fd0ff', rough: 0.15, seg: 16 }); k.can(0.022, 0.022, 0.03, { at: [0.18, 0.29, -0.2], ...WHITE, seg: 14 }); k.box(0.03, 0.26, 0.006, { at: [-0.12, 0.47, -0.2], rot: [0, 0, 0.12], color: '#ffd23c', rough: 0.5, bevel: 0.002 });
    } },
    teddy: { make(k) {
      const fur = { color: '#b9803f', rough: 0.95, paint: (x, y, z) => ({ dim: 0.88 + 0.14 * Math.sin(x * 160) * Math.sin(y * 150) * Math.sin(z * 170) }) }, pale = { color: '#efd2a1', rough: 0.95 };
      k.ball([0.12, 0.145, 0.095], { at: [0, 0.23, -0.21], ...fur, seg: 24, rows: 15 }); k.ball([0.105, 0.1, 0.095], { at: [0, 0.445, -0.22], ...fur, seg: 24, rows: 15 });
      for (const s of [1, -1]) { k.ball([0.037, 0.037, 0.022], { at: [s * 0.08, 0.53, -0.22], ...fur, seg: 14, rows: 9 }); k.ball([0.023, 0.023, 0.014], { at: [s * 0.08, 0.53, -0.237], ...pale, seg: 12, rows: 8 }); k.ball(0.0135, { at: [s * 0.038, 0.465, -0.308], ...INK, rough: 0.1, seg: 10, rows: 7 });
        /* It holds on to your shoulders and your hips. */
        k.tube([[s * 0.09, 0.31, -0.2], [s * 0.15, 0.43, -0.16], [s * 0.145, 0.5, -0.06], [s * 0.125, 0.475, 0.07]], [0.036, 0.034, 0.032, 0.036], { ...fur, seg: 12 }); k.tube([[s * 0.07, 0.14, -0.21], [s * 0.16, 0.08, -0.17], [s * 0.2, 0.07, -0.05], [s * 0.18, 0.07, 0.06]], [0.045, 0.042, 0.04, 0.045], { ...fur, seg: 12 }); k.ball([0.03, 0.034, 0.012], { at: [s * 0.172, 0.07, 0.103], ...pale, seg: 11, rows: 7 }); }
      k.ball([0.048, 0.038, 0.034], { at: [0, 0.425, -0.302], ...pale, seg: 16, rows: 10 }); k.ball([0.016, 0.011, 0.01], { at: [0, 0.443, -0.335], ...INK, rough: 0.2, seg: 10, rows: 6 }); k.ball([0.075, 0.09, 0.03], { at: [0, 0.225, -0.286], ...pale, seg: 18, rows: 11 });
      for (const s of [1, -1]) k.ball([0.042, 0.027, 0.018], { at: [s * 0.036, 0.345, -0.302], rot: [0, 0, s * 0.3], color: '#e0392f', rough: 0.6, seg: 12, rows: 8 }); k.ball(0.016, { at: [0, 0.345, -0.312], color: '#b8241c', rough: 0.6, seg: 9, rows: 7 });
    } },
    guitar: { make(k) {
      const red = { color: '#d0202a', rough: 0.18, metal: 0.1 };
      k.tube([[0.16, 0.5, -0.1], [0.1, 0.47, 0.09], [-0.02, 0.3, 0.165], [-0.16, 0.1, 0.13], [-0.2, 0.04, -0.05]], 0.016, { ...INK, seg: 8 });
      k.place({ at: [-0.04, 0.2, -0.19], rot: [0, Math.PI, 0.52] }, () => {
        const one = [[0, 0.13], [0.05, 0.14], [0.085, 0.2], [0.115, 0.215], [0.125, 0.16], [0.105, 0.08], [0.11, 0.0], [0.15, -0.09], [0.135, -0.165], [0.06, -0.2], [-0.05, -0.195], [-0.13, -0.155], [-0.14, -0.08], [-0.1, 0.0], [-0.1, 0.07], [-0.135, 0.13], [-0.12, 0.18], [-0.06, 0.155]];
        k.slab(one, 0.05, { ...red, bevel: 0.012 }); k.slab(one.map(([x, y]) => [x * 0.62 + 0.03, y * 0.66 - 0.05]), 0.056, { ...WHITE, bevel: 0.003 });
        k.box(0.036, 0.6, 0.026, { at: [0, 0.36, 0.034], color: '#7a4a24', rough: 0.4, bevel: 0.006 }); for (let i = 0; i < 9; i++) k.box(0.037, 0.004, 0.004, { at: [0, 0.17 + i * 0.052, 0.048], ...STEEL, bevel: 0.001 }); k.slab([[-0.02, 0], [0.024, 0], [0.05, 0.13], [0.02, 0.15], [-0.03, 0.09]], 0.022, { at: [0, 0.655, 0.03], ...red });
        for (const y of [0.05, -0.02, -0.08]) k.box(0.075, 0.022, 0.014, { at: [0, y, 0.031], ...INK, bevel: 0.004 }); k.box(0.07, 0.026, 0.018, { at: [0, -0.125, 0.033], ...STEEL, bevel: 0.004 }); for (const [x, y] of [[0.07, -0.08], [0.09, -0.12]]) k.can(0.011, 0.011, 0.016, { at: [x, y, 0.035], rot: [Math.PI / 2, 0, 0], ...GOLD, seg: 12 });
        for (let i = 0; i < 5; i++) k.tube([[(i - 2) * 0.0066, -0.12, 0.046], [(i - 2) * 0.0058, 0.66, 0.05]], 0.0009, { ...STEEL, glow: 0.2, seg: 4 }); for (let i = 0; i < 3; i++) for (const s of [1, -1]) k.ball([0.012, 0.007, 0.006], { at: [s * 0.042 + 0.012, 0.69 + i * 0.03, 0.03], ...STEEL, seg: 7, rows: 5 });
      });
    } },
    shell: { make(k) {
      const p = [], t = [], N = 14, M = 30, HEX = [[0, 0], [0, 0.56], [0, -0.56], [0.52, 0.29], [-0.52, 0.29], [0.52, -0.29], [-0.52, -0.29]];
      straps(k, { color: '#8a5a2c', rough: 0.8 });
      for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const r = Math.sin((j / N) * Math.PI / 2), a = (i / M) * TAU; p.push(Math.sin(a) * r * 0.205, Math.cos(a) * r * 0.265, -Math.cos((j / N) * Math.PI / 2) * 0.15); }
      for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; t.push(a, b, b + 1, a, b + 1, a + 1); }
      k.raw(p, null, t, { at: [0, 0.255, -0.135], rough: 0.4, paint: (x, y) => { const u = x / 0.205, v = y / 0.265; let one = 9, two = 9; for (const [a, b] of HEX) { const q = Math.hypot((u - a) * 1, v - b); if (q < one) { two = one; one = q; } else if (q < two) two = q; } const edge = two - one < 0.085 || Math.hypot(u, v) > 0.93; return { color: edge ? '#1f4a1c' : '#4f9a2e', dim: edge ? 1 : 0.85 + 0.35 * (0.3 - one) }; } });
      k.tube(Array.from({ length: 37 }, (_, i) => [Math.sin((i / 36) * TAU) * 0.207, 0.255 + Math.cos((i / 36) * TAU) * 0.267, -0.135]), 0.017, { seg: 8, color: '#e8d79a', rough: 0.6 }); k.ball([0.2, 0.26, 0.03], { at: [0, 0.255, -0.128], seg: 28, rows: 8, color: '#e8d79a', rough: 0.6 });
    } },
    boom: { make(k) {
      const box = { color: '#22252c', rough: 0.5 };
      straps(k); k.box(0.5, 0.29, 0.14, { at: [0, 0.3, -0.21], ...box, bevel: 0.03 }); k.box(0.51, 0.02, 0.145, { at: [0, 0.405, -0.21], color: '#ff2fa8', glow: 1.6, bevel: 0.006 }); k.tube([[-0.2, 0.44, -0.21], [-0.18, 0.52, -0.21], [0.18, 0.52, -0.21], [0.2, 0.44, -0.21]], 0.013, { ...STEEL, seg: 8 });
      k.box(0.11, 0.06, 0.012, { at: [0, 0.345, -0.283], color: '#0e2a33', rough: 0.15, bevel: 0.006 }); for (let i = 0; i < 6; i++) k.box(0.01, 0.012 + ((i * 7) % 5) * 0.007, 0.008, { at: [-0.04 + i * 0.016, 0.33, -0.289], color: '#24d8ff', glow: 2.2, bevel: 0.002 }); for (let i = 0; i < 4; i++) k.can(0.011, 0.011, 0.02, { at: [-0.042 + i * 0.028, 0.275, -0.285], rot: [Math.PI / 2, 0, 0], ...(i ? STEEL : { color: '#ff5a3a', glow: 1.5 }), seg: 12 }); k.box(0.1, 0.045, 0.01, { at: [0, 0.215, -0.282], color: '#33373f', rough: 0.3, bevel: 0.006 });
      for (const s of [1, -1]) k.loft([[0, 0.098, 0.098], [0.012, 0.1, 0.1], [0.016, 0.09, 0.09]], { at: [s * 0.155, 0.285, -0.278], rot: [-Math.PI / 2, 0, 0], seg: 28, ...STEEL });
    }, parts: [1, -1].map((s) => ({ at: [s * 0.155, 0.285, -0.28], make(k) { k.loft([[0, 0.086, 0.086], [-0.018, 0.05, 0.05], [-0.014, 0.034, 0.034]], { rot: [-Math.PI / 2, 0, 0], seg: 24, color: '#3a3f49', rough: 0.7 }); k.ball([0.034, 0.034, 0.018], { at: [0, 0, 0.008], color: '#24d8ff', glow: 0.8, rough: 0.2, seg: 16, rows: 9 }); }, move(m, t) { const q = 1 + 0.09 * Math.exp(-((t * 2.1) % 1) * 5); m.scale.set(q, q, 1); m.position.z = -0.28 - (q - 1) * 0.12; } })) },
    tank: { make(k) {
      straps(k, { color: '#1f6d8c', rough: 0.7 }); const rimmed = { color: '#33566b', rough: 0.4, metal: 0.3 };
      k.box(0.34, 0.035, 0.2, { at: [0, 0.09, -0.225], ...rimmed, bevel: 0.012 }); k.box(0.34, 0.03, 0.2, { at: [0, 0.435, -0.225], ...rimmed, bevel: 0.01 }); for (const x of [1, -1]) for (const z of [1, -1]) k.box(0.012, 0.33, 0.012, { at: [x * 0.162, 0.26, -0.225 + z * 0.092], ...rimmed, bevel: 0.003 });
      /* The water, with the light coming through it, sand, plants and a small castle. */
      k.box(0.318, 0.27, 0.012, { at: [0, 0.235, -0.139], color: '#1b86c4', glow: 0.5, rough: 0.1, bevel: 0.002 }); k.box(0.012, 0.27, 0.16, { at: [0.15, 0.235, -0.222], color: '#2a9ad8', glow: 0.32, rough: 0.1, bevel: 0.002 }); k.box(0.012, 0.27, 0.16, { at: [-0.15, 0.235, -0.222], color: '#2a9ad8', glow: 0.32, rough: 0.1, bevel: 0.002 });
      k.box(0.3, 0.035, 0.165, { at: [0, 0.122, -0.225], color: '#ecd08a', rough: 0.95, bevel: 0.012 }); for (let i = 0; i < 5; i++) k.ball([0.013, 0.01, 0.012], { at: [-0.12 + i * 0.06, 0.143, -0.29 + (i % 2) * 0.03], color: ['#ff7ab8', '#ffffff', '#ffd23c', '#7ee0ff', '#ff8a4a'][i], seg: 8, rows: 5 });
      for (const [x, h] of [[-0.115, 0.17], [-0.09, 0.12], [0.12, 0.15]]) k.tube([[x, 0.13, -0.2], [x + 0.014, 0.13 + h * 0.4, -0.2], [x - 0.012, 0.13 + h * 0.75, -0.2], [x + 0.006, 0.13 + h, -0.2]], [0.012, 0.012, 0.009, 0.002], { color: '#37b84a', glow: 0.15, seg: 7 });
      k.box(0.05, 0.06, 0.04, { at: [0.045, 0.165, -0.19], color: '#a7a9b8', rough: 0.9, bevel: 0.004 }); for (const x of [0.02, 0.07]) { k.can(0.014, 0.014, 0.09, { at: [x, 0.18, -0.19], color: '#b9bbca', rough: 0.9, seg: 10 }); k.can(0.018, 0.001, 0.03, { at: [x, 0.24, -0.19], color: '#d8485a', rough: 0.7, seg: 10 }); }
    }, parts: [['#ff7a1c', 0.26, 1, 0], ['#ffd23c', 0.32, -0.8, 2.1], ['#ff5fb0', 0.215, 1.25, 4]].map(([color, y, speed, start]) => ({ at: [0, y, -0.245], make(k) { k.ball([0.034, 0.02, 0.012], { color, rough: 0.35, glow: 0.35, seg: 14, rows: 9 }); k.slab([[-0.026, 0], [-0.056, 0.021], [-0.05, 0], [-0.056, -0.021]], 0.006, { color, glow: 0.35, rough: 0.4 }); k.slab([[-0.012, 0.014], [0.012, 0.014], [-0.008, 0.032]], 0.005, { color, glow: 0.35, dim: 0.85 }); for (const s of [1, -1]) { k.ball(0.0062, { at: [0.021, 0.005, s * 0.0095], ...WHITE, seg: 8, rows: 6 }); k.ball(0.0034, { at: [0.0225, 0.005, s * 0.014], ...INK, seg: 6, rows: 5 }); } }, move(m, t) { const a = t * speed + start; m.position.set(Math.sin(a) * 0.098, y + Math.sin(t * 1.7 + start) * 0.012, -0.262 + Math.cos(a) * 0.028); m.rotation.y = Math.cos(a) * speed > 0 ? 0 : Math.PI; m.rotation.z = Math.sin(t * 9 + start) * 0.06; } })) },
    jet: { make(k) {
      const shell = { color: '#f0f3f5', rough: 0.25, metal: 0.2 }, red = { color: '#e2332b', rough: 0.3 };
      straps(k, INK); k.box(0.16, 0.3, 0.07, { at: [0, 0.27, -0.165], ...INK, bevel: 0.02 }); k.box(0.07, 0.07, 0.03, { at: [0, 0.34, -0.207], ...GOLD, bevel: 0.01 }); k.ball([0.022, 0.022, 0.012], { at: [0, 0.34, -0.224], color: '#5dfcff', glow: 2.2, seg: 14, rows: 7 });
      for (const s of [1, -1]) {
        k.loft([[0.03, 0.062, 0.062], [0.08, 0.078, 0.078], [0.36, 0.078, 0.078], [0.45, 0.058, 0.058], [0.52, 0.006, 0.006]], { at: [s * 0.105, 0, -0.225], seg: 24, ...shell, paint: (x, y) => ({ color: y > 0.4 ? red.color : y > 0.14 && y < 0.18 ? red.color : shell.color }) });
        k.loft([[-0.035, 0.066, 0.066], [0.0, 0.05, 0.05], [0.035, 0.044, 0.044]], { at: [s * 0.105, 0, -0.225], seg: 20, ...STEEL, open: 'bottom' }); k.can(0.056, 0.056, 0.006, { at: [s * 0.105, -0.022, -0.225], color: '#ff7a1c', glow: 2.4, seg: 18 });
        k.slab([[0, 0.12], [0.1, -0.02], [0.1, -0.07], [0, -0.02]], 0.012, { at: [s * 0.175, 0.14, -0.225], rot: [0, s > 0 ? 0 : Math.PI, 0], ...red }); for (let i = 0; i < 3; i++) k.box(0.05, 0.006, 0.01, { at: [s * 0.105, 0.24 + i * 0.022, -0.302], ...INK, bevel: 0.002 });
      }
    }, parts: [1, -1].map((s) => ({ at: [s * 0.105, -0.035, -0.225], light: true, make(k) { k.loft([[0, 0.044, 0.044], [-0.07, 0.05, 0.05], [-0.2, 0.024, 0.024], [-0.3, 0.001, 0.001]], { seg: 14, color: '#ff8a1c', glow: 1.7, rough: 1 }); k.loft([[0.002, 0.028, 0.028], [-0.06, 0.031, 0.031], [-0.15, 0.001, 0.001]], { seg: 12, color: '#ffe9a8', glow: 2.4, rough: 1 }); }, move(m, t, b) { const h = b.flying ? 1.25 : 0.42; m.lit = m.lit === undefined ? h : m.lit + (h - m.lit) * 0.18; const f = m.lit * (0.85 + 0.2 * Math.sin(t * 31 + s) + 0.12 * Math.sin(t * 53)); m.scale.set(0.75 + 0.25 * m.lit, f, 0.75 + 0.25 * m.lit); } })) },
    wings: { make(k) { straps(k, WHITE); k.box(0.13, 0.17, 0.035, { at: [0, 0.33, -0.142], ...GOLD, bevel: 0.016 }); }, parts: [1, -1].map((s) => ({ at: [s * 0.045, 0.33, -0.17], make(k) { feathers(k, s); }, move(m, t, b) { const v = b.flying ? 1 : 0; m.rotation.y = s * (0.42 + Math.sin(t * (1.7 + v * 11)) * (0.13 + v * 0.35)); m.rotation.z = s * (0.05 + Math.sin(t * (1.7 + v * 11) + 0.7) * 0.05); } })) },
    drake: { make(k) { straps(k, { color: '#33121a', rough: 0.6 }); k.box(0.13, 0.2, 0.04, { at: [0, 0.32, -0.142], color: '#33121a', rough: 0.5, bevel: 0.018 }); for (let i = 0; i < 4; i++) k.can(0.02, 0.001, 0.055, { at: [0, 0.4 - i * 0.052, -0.18], rot: [-Math.PI / 2, 0, 0], color: '#ff8a2a', glow: 0.6, rough: 0.4, seg: 9 }); }, parts: [1, -1].map((s) => ({ at: [s * 0.05, 0.33, -0.17], make(k) { leather(k, s); }, move(m, t, b) { const v = b.flying ? 1 : 0; m.rotation.y = s * (0.4 + Math.sin(t * (1.4 + v * 9)) * (0.16 + v * 0.36)); m.rotation.z = s * (0.04 + Math.sin(t * (1.4 + v * 9) + 0.8) * 0.06); } })) },
  };

  /* ================= on somebody's back ================= */

  const shapes = {}, shape = (key, make) => (shapes[key] = shapes[key] || (() => { const k = new CS.Sculpt(); make(k); return k.geometry(); })());
  const B = CS.Body.prototype, { wear, dispose } = B;
  Object.assign(B, {
    /* hat, look and pack: what somebody has on. Asked in every frame, so it only works when something changed. */
    wear(hat = '', look = 0, pack = '') {
      wear.call(this, hat, look);
      if (this.kind !== 'human') return;
      const jacket = look % CS.BARE, suit = CS.SUITS[jacket], want = `${jacket}/${pack}`;
      if (this.gearOn === want) return;
      this.strip(); this.gearOn = want;
      if (jacket === CS.TEAM.zed) return;
      const def = CS.PACKS[pack.slice(2)], own = CS.PACKS[pack.slice(2)] ? pack : '', list = [];
      if (def) { list.push({ key: own, bone: 'spine', make: def.make }); (def.parts || []).forEach((q, i) => list.push({ key: own + i, bone: 'spine', ...q })); } else if (!suit) list.push({ key: jacket === 12 ? 'space' : 'plain', bone: 'spine', make: plain(jacket === 12) });
      const out = def && suit ? suit.back || 0 : 0;
      if (suit && suit.cape) list.push({ key: 'cape' + jacket, ...suit.cape, still: true });
      const stuff = (this.gearStuff = CS.surface({ scale: 5, bump: 0.35, rim: '#404640' }));
      for (const q of ['uGone', 'uIce', 'uFlash']) stuff.userData.own[q] = this.own[q];
      this.gear = list.map((q) => {
        const m = q.build ? q.build() : new T.Mesh(shape(q.key, q.make), stuff), root = new T.Group();
        m.castShadow = !q.light;
        if (q.at) m.position.set(...q.at);
        if (q.move) { const body = this; q.move(m, 0, body); m.onBeforeRender = () => q.move(m, performance.now() / 1000, body); }
        root.position.z = q.still ? 0 : out;
        root.add(m); this.bones[q.bone].add(root);
        return root;
      });
    },
    strip() { for (const g of this.gear || []) { g.parent.remove(g); g.children.forEach((m) => m.userData.away && m.userData.away()); } this.gear = null; this.gearOn = ''; if (this.gearStuff) { this.gearStuff.dispose(); this.gearStuff = null; } },
    dispose() { this.strip(); dispose.call(this); },
  });
  /* How fast somebody runs, and whether they are in the air: wings, flames and capes want to know. */
  const { pose } = CS;
  CS.pose = function (body, f, t) { if (body.kind === 'human') { body.rushing = Math.min(1, (f.speed || 0) / 4.5); body.flying = Boolean(f.flying); } pose(body, f, t); };
})();
