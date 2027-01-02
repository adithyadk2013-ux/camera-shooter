/* Camera Shooter - how the Zombie restaurant looks: the diner at night with its neon lamps, the food on the counter and on your
   tray, guests who sit down and hit the table when nothing comes, and the bubbles that say what they want.
   The rules are in diner.js, what you are told is in tasks.js. See scenes.js too.                                            */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS, { MAKE, light, sides, turned, C, signs, NOISE, HASH, pools, mirrors, spots, GLASS } = CS.yard, { shape, STEEL } = CS.SCENES, D = CS.DINER, { BUILD, SWINGS, TIME, fist } = CS.forge;
  const { sin, cos, abs, max, min, PI, random } = Math, TAU = PI * 2, X90 = [PI / 2, 0, 0], rand = (a, b) => a + random() * (b - a);
  const CHROME = { color: '#cfd6da', rough: 0.16, metal: 0.95 }, RED = { color: '#c8202a', rough: 0.35 }, CREAM = { color: '#f3e7cf', rough: 0.5 }, TEAL = { color: '#2aa79b', rough: 0.45 }, INK = { color: '#17181c', rough: 0.5 };
  const HUES = ['#ffb02e', '#ff5a3c', '#ff8ad0', '#6ad4ff'];

  /* ================= something to eat ================= */

  /* All of them stand on the ground and are about 0.2 high and wide. */
  const FOOD = {
    burger(k) {
      const bun = { color: '#d8923f', rough: 0.55, paint: (x, y, z) => ({ dim: 0.9 + 0.16 * sin(x * 60) * sin(z * 50) }) };
      k.loft([[0, 0.075, 0.075], [0.012, 0.095, 0.095], [0.045, 0.1, 0.1], [0.052, 0.094, 0.094]], { seg: 20, ...bun });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.ball([0.03, 0.009, 0.022], { at: [sin(a) * 0.092, 0.058 + (i % 2) * 0.007, cos(a) * 0.092], rot: [0, a, 0], color: '#6cc04a', rough: 0.6, seg: 7, rows: 4 }); }
      k.can(0.098, 0.1, 0.03, { at: [0, 0.078, 0], seg: 18, color: '#5e2f1a', rough: 0.85 }); k.box(0.165, 0.008, 0.165, { at: [0, 0.097, 0], rot: [0, 0.5, 0], bevel: 0.002, color: '#ffc02e', rough: 0.4 }); for (const a of [0.5, 2.07, 3.64, 5.21]) k.slab([[-0.03, 0], [0.03, 0], [0, -0.032]], 0.006, { at: [sin(a + PI / 4) * 0.104, 0.1, cos(a + PI / 4) * 0.104], rot: [0, a + PI / 4, 0], bevel: 0.001, color: '#ffc02e', rough: 0.4 });
      k.can(0.085, 0.085, 0.014, { at: [0, 0.108, 0], seg: 18, color: '#d8402c', rough: 0.35 });
      k.loft([[0.114, 0.098, 0.098], [0.125, 0.104, 0.104], [0.155, 0.09, 0.09], [0.178, 0.058, 0.058], [0.186, 0.01, 0.01]], { seg: 22, ...bun });
      for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.012 + 0.066 * Math.sqrt(i / 22); k.ball([0.0055, 0.0035, 0.0085], { at: [sin(a) * r, 0.185 - r * r * 5.2, cos(a) * r], rot: [0, a * 3, 0], color: '#fff0cf', seg: 5, rows: 3 }); }
    },
    pizza(k) {
      k.place({ at: [0, 0.02, -0.01], rot: [-0.22, 0, 0] }, () => {
        k.slab([[-0.11, 0.09], [0.11, 0.09], [0.006, -0.15], [-0.006, -0.15]], 0.016, { at: [0, 0.01, 0], rot: [PI / 2, 0, 0], bevel: 0.004, color: '#e0a04e', rough: 0.8 }); k.slab([[-0.1, 0.082], [0.1, 0.082], [0.004, -0.137], [-0.004, -0.137]], 0.012, { at: [0, 0.022, 0], rot: [PI / 2, 0, 0], bevel: 0.004, color: '#ffcf4a', rough: 0.4, paint: (x, y, z) => ({ dim: 0.9 + 0.2 * sin(x * 70 + 2) * sin(z * 60) }) });
        k.tube([[-0.118, 0.022, 0.09], [-0.06, 0.03, 0.105], [0, 0.032, 0.109], [0.06, 0.03, 0.105], [0.118, 0.022, 0.09]], [0.018, 0.023, 0.022, 0.024, 0.018], { color: '#c07a34', rough: 0.8, seg: 9 });
        for (const [x, z] of [[-0.046, 0.05], [0.05, 0.045], [0.004, -0.005], [-0.012, -0.075]]) { k.can(0.026, 0.026, 0.008, { at: [x, 0.031, z], seg: 14, color: '#c23a22', rough: 0.5 }); k.ball([0.006, 0.003, 0.006], { at: [x + 0.008, 0.0355, z - 0.004], color: '#8a2414', seg: 5, rows: 3 }); }
        for (const [x, z, a] of [[0.0, 0.055, 0.4], [-0.03, 0.01, 2], [0.03, -0.02, 1.1], [0.07, 0.07, 2.6]]) k.ball([0.014, 0.003, 0.007], { at: [x, 0.0325, z], rot: [0, a, 0], color: '#3f9a3a', seg: 7, rows: 4 });
        /* Cheese that hangs down at the end. */
        for (const [x, z, h] of [[-0.05, -0.03, 0.03], [0.045, -0.045, 0.045], [0.02, -0.1, 0.03]]) k.loft([[-h, 0.004, 0.004], [-h * 0.6, 0.007, 0.006], [0, 0.011, 0.008]], { at: [x, 0.018, z], seg: 7, color: '#ffcf4a', rough: 0.35 });
      });
    },
    ice(k) {
      k.loft([[0, 0.006, 0.006], [0.1, 0.042, 0.042], [0.105, 0.047, 0.047], [0.122, 0.05, 0.05]], { seg: 16, color: '#d99a4e', rough: 0.8, paint: (x, y, z) => { const a = Math.atan2(x, z); return { dim: 0.78 + 0.34 * max(abs(sin(a * 5 + y * 60)), abs(sin(a * 5 - y * 60))) }; } });
      k.ball([0.058, 0.054, 0.058], { at: [0, 0.155, 0], color: '#ff9ac8', rough: 0.55, seg: 18, rows: 12, paint: (x, y, z) => ({ dim: 0.92 + 0.14 * sin(x * 130) * sin(y * 120 + z * 90) }) }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.ball([0.016, 0.014, 0.016], { at: [sin(a) * 0.05, 0.128 + (i % 2) * 0.006, cos(a) * 0.05], color: '#ff9ac8', rough: 0.55, seg: 7, rows: 5 }); }
      k.ball([0.05, 0.046, 0.05], { at: [0.006, 0.222, 0], color: '#fff3dc', rough: 0.55, seg: 18, rows: 12 }); k.loft([[0, 0.035, 0.035], [0.022, 0.05, 0.05], [0.045, 0.03, 0.03], [0.052, 0.006, 0.006]], { at: [0.006, 0.222, 0], seg: 16, color: '#5a2c16', rough: 0.25 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; k.loft([[-0.022 - (i % 3) * 0.008, 0.005, 0.005], [0.012, 0.011, 0.01]], { at: [0.006 + sin(a) * 0.047, 0.236, cos(a) * 0.047], seg: 6, color: '#5a2c16', rough: 0.25 }); }
      k.ball(0.019, { at: [0.008, 0.285, 0], color: '#e0142a', rough: 0.12, seg: 12, rows: 8 }); k.tube([[0.008, 0.3, 0], [0.018, 0.325, 0.004], [0.034, 0.336, 0.004]], 0.0025, { color: '#3f7a2a', seg: 4 });
    },
    shake(k) {
      k.can(0.05, 0.055, 0.012, { at: [0, 0.006, 0], seg: 18, color: '#dff4ff', rough: 0.05 }); k.loft([[0.012, 0.018, 0.018], [0.03, 0.034, 0.034], [0.08, 0.05, 0.05], [0.17, 0.062, 0.062], [0.178, 0.067, 0.067]], { seg: 20, color: '#ff7fb0', rough: 0.08, paint: (x, y) => ({ color: y > 0.15 ? '#ffe6f0' : '#ff7fb0', dim: 0.92 + 0.14 * clamp(y * 6, 0, 1) }) }); k.loft([[0.172, 0.0665, 0.0665], [0.182, 0.0665, 0.0665]], { seg: 20, open: true, color: '#eafaff', rough: 0.04 });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j * 3; i++) { const a = (i / (9 - j * 3)) * TAU + j, r = 0.045 - j * 0.018; k.ball([0.022, 0.018, 0.022], { at: [sin(a) * r, 0.188 + j * 0.02, cos(a) * r], color: '#fffdf6', rough: 0.6, seg: 8, rows: 6 }); } k.ball(0.02, { at: [0, 0.25, 0], color: '#e0142a', rough: 0.12, seg: 12, rows: 8 });
      for (let i = 0; i < 9; i++) k.tube([[0.03 + i * 0.0042, 0.16 + i * 0.018, -0.01], [0.0342 + i * 0.0042, 0.178 + i * 0.018, -0.01]], 0.0068, { color: i % 2 ? '#fff' : '#e0303c', rough: 0.3, seg: 7 });
    },
  };
  CS.makeFood = (k, id) => FOOD[id](k);
  CS.THINGS = CS.THINGS || {};
  for (const id in FOOD) CS.THINGS[id] = (k) => k.place({ at: [0, -0.15, 0], scale: 1.45 }, () => FOOD[id](k));
  const food = (id) => shape('food-' + id, (k) => FOOD[id](k));

  /* ================= what stands in the diner ================= */

  Object.assign(MAKE, {
    /* The counter: 16 wide. The cook stands at +z. */
    dinerbar(k) {
      k.box(16.2, 0.92, 0.72, { at: [0, 0.48, 0.05], bevel: 0.04, ...RED }); k.box(16.24, 0.13, 0.74, { at: [0, 0.07, 0.05], bevel: 0.02, ...INK }); k.box(16.5, 0.07, 0.98, { at: [0, 0.985, 0], bevel: 0.03, ...CREAM, rough: 0.18 }); k.box(16.56, 0.035, 1.03, { at: [0, 0.965, 0], bevel: 0.012, ...CHROME });
      /* Ribbed chrome, and checks along the side of the guests. */
      for (const y of [0.24, 0.3, 0.36, 0.72, 0.78]) k.box(16.26, 0.02, 0.76, { at: [0, y, 0.05], bevel: 0.006, ...CHROME }); for (let i = 0; i < 66; i++) for (let j = 0; j < 2; j++) k.block(0.246, 0.125, 0.02, { at: [-8 + i * 0.246, 0.475 + j * 0.125, -0.315], color: (i + j) % 2 ? '#f6f1e4' : '#17181c', rough: 0.25 });
      for (const s of [1, -1]) k.loft([[0, 0.38, 0.38], [0.95, 0.38, 0.38]], { at: [s * 8.05, 0.01, 0.05], seg: 20, ...RED });
      /* Napkins, sauce, and a bell. */
      for (const x of [-7.2, -3.2, 0.8, 4.8]) { k.box(0.16, 0.13, 0.11, { at: [x, 1.085, -0.12], bevel: 0.02, ...CHROME }); k.box(0.11, 0.05, 0.02, { at: [x, 1.14, -0.17], bevel: 0.004, color: '#fff', rough: 0.9 }); for (const [dx, c] of [[0.17, '#d6261c'], [0.26, '#f0b41e']]) k.loft([[0, 0.032, 0.032], [0.13, 0.03, 0.03], [0.16, 0.014, 0.014], [0.2, 0.005, 0.005]], { at: [x + dx, 1.02, -0.1], seg: 10, color: c, rough: 0.35 }); }
      k.loft([[0, 0.06, 0.06], [0.02, 0.06, 0.06], [0.055, 0.035, 0.035], [0.062, 0.008, 0.008]], { at: [0, 1.02, 0.25], seg: 16, color: '#e6b43c', rough: 0.15, metal: 0.9 });
      /* A plate under every dish. */
      D.spots.forEach((x, i) => { k.loft([[0, 0.16, 0.16], [0.02, 0.27, 0.27], [0.03, 0.27, 0.27], [0.018, 0.17, 0.17]], { at: [x, 1.02, 0], seg: 26, color: '#fbf9f2', rough: 0.08 }); k.tube(Array.from({ length: 27 }, (_, q) => [x + sin((q / 26) * TAU) * 0.262, 1.052, cos((q / 26) * TAU) * 0.262]), 0.008, { color: HUES[i], rough: 0.3, seg: 5 }); });
    },
    barstool(k) { k.can(0.24, 0.2, 0.05, { at: [0, 0.03, 0], seg: 18, ...CHROME }); k.can(0.045, 0.045, 0.5, { at: [0, 0.28, 0], seg: 10, ...CHROME }); k.can(0.22, 0.22, 0.05, { at: [0, 0.51, 0], seg: 20, ...CHROME }); k.loft([[0.53, 0.21, 0.21], [0.56, 0.235, 0.235], [0.6, 0.225, 0.225], [0.62, 0.17, 0.17]], { seg: 20, ...RED }); },
    /* A table, and behind it (at -z) a chair: whoever sits there looks at the cook. */
    booth(k, o, r) {
      k.can(0.28, 0.24, 0.05, { at: [0, 0.03, 0], seg: 16, ...CHROME }); k.can(0.05, 0.05, 0.68, { at: [0, 0.38, 0], seg: 9, ...CHROME }); k.box(1.24, 0.05, 0.82, { at: [0, 0.75, 0], bevel: 0.02, ...CREAM, rough: 0.16 }); k.box(1.28, 0.035, 0.86, { at: [0, 0.742, 0], bevel: 0.012, ...CHROME });
      for (const [dx, c] of [[0.4, '#d6261c'], [0.48, '#f0b41e']]) k.loft([[0, 0.03, 0.03], [0.12, 0.028, 0.028], [0.15, 0.012, 0.012], [0.18, 0.005, 0.005]], { at: [dx, 0.775, 0.18], seg: 9, color: c, rough: 0.35 }); k.box(0.3, 0.012, 0.22, { at: [-0.32, 0.782, 0.16], rot: [0, 0.3, 0], bevel: 0.003, color: ['#2aa79b', '#e0303c', '#3a6ad0'][(o.look || 0) % 3], rough: 0.6 }); k.box(0.24, 0.004, 0.16, { at: [-0.32, 0.79, 0.16], rot: [0, 0.3, 0], bevel: 0.001, color: '#fff6e0', rough: 0.7 });
      k.can(0.045, 0.045, 0.1, { at: [-0.02, 0.825, 0.22], seg: 14, color: '#dff4ff', rough: 0.05 });
      const seat = (o.look || 0) % 2 ? TEAL : RED;
      k.place({ at: [0, 0, -0.98] }, () => { k.box(1.0, 0.4, 0.5, { at: [0, 0.22, 0], bevel: 0.05, color: '#2b2c31', rough: 0.6 }); k.box(1.04, 0.1, 0.54, { at: [0, 0.43, 0], bevel: 0.045, ...seat }); for (let i = 0; i < 5; i++) k.loft([[0.42, 0.1, 0.075], [1.0, 0.1, 0.065], [1.06, 0.06, 0.03]], { at: [-0.42 + i * 0.21, 0, -0.27], seg: 10, square: 2.6, ...seat }); k.box(1.08, 0.05, 0.1, { at: [0, 1.06, -0.28], bevel: 0.02, ...CHROME }); });
    },
    jukebox(k) {
      const wood = { color: '#6a2f1a', rough: 0.35 };
      k.box(1.0, 1.15, 0.62, { at: [0, 0.6, 0], bevel: 0.06, ...wood }); k.slab([[-0.5, 0], [0.5, 0], [0.5, 0.2], [0.42, 0.42], [0.25, 0.55], [0, 0.6], [-0.25, 0.55], [-0.42, 0.42], [-0.5, 0.2]], 0.6, { at: [0, 1.15, 0], bevel: 0.03, ...wood });
      for (const [q, c] of [[0.46, '#ff9a2e'], [0.38, '#ff4a7a'], [0.3, '#4ac8ff']]) k.tube([[-q, 0.25, 0.33], [-q, 1.15, 0.33], [-q * 0.84, 1.15 + q * 0.85, 0.33], [-q * 0.45, 1.15 + q * 1.16, 0.33], [0, 1.15 + q * 1.26, 0.33], [q * 0.45, 1.15 + q * 1.16, 0.33], [q * 0.84, 1.15 + q * 0.85, 0.33], [q, 1.15, 0.33], [q, 0.25, 0.33]], 0.028, { color: c, glow: 1.3, rough: 0.3, seg: 7 });
      k.box(0.52, 0.5, 0.03, { at: [0, 1.12, 0.32], bevel: 0.02, color: '#fff0c4', glow: 0.7 }); for (let i = 0; i < 4; i++) k.box(0.4, 0.03, 0.02, { at: [0, 0.98 + i * 0.09, 0.34], bevel: 0.005, ...INK }); k.box(0.56, 0.4, 0.03, { at: [0, 0.5, 0.32], bevel: 0.02, ...INK }); for (let i = 0; i < 6; i++) k.box(0.5, 0.022, 0.03, { at: [0, 0.36 + i * 0.056, 0.335], bevel: 0.006, ...CHROME });
    },
    /* Against the wall behind the cook, looking at +z. look: 0 a hot plate with burgers, 1 an oven for pizza. */
    stove4(k, o) {
      k.box(2.55, 0.86, 0.86, { at: [0, 0.48, 0], bevel: 0.03, ...STEEL, color: '#aab2b6' }); k.box(2.6, 0.06, 0.92, { at: [0, 0.94, 0], bevel: 0.015, ...CHROME }); k.box(2.5, 0.08, 0.8, { at: [0, 0.05, 0], bevel: 0.01, ...INK }); for (const s of [1, -1]) { k.box(1.12, 0.5, 0.03, { at: [s * 0.62, 0.46, 0.43], bevel: 0.02, color: '#8d969b', rough: 0.3, metal: 0.7 }); k.box(0.9, 0.035, 0.05, { at: [s * 0.62, 0.66, 0.47], bevel: 0.012, ...CHROME }); k.box(0.7, 0.2, 0.01, { at: [s * 0.62, 0.43, 0.45], bevel: 0.004, color: '#ff8a2a', glow: 0.9 }); } for (let i = 0; i < 6; i++) k.can(0.032, 0.036, 0.04, { at: [-0.95 + i * 0.38, 0.83, 0.45], rot: X90, seg: 12, ...RED });
      if (!o.look) { k.box(2.3, 0.03, 0.7, { at: [0, 0.98, 0], bevel: 0.008, color: '#26282b', rough: 0.35, metal: 0.5 }); for (let i = 0; i < 8; i++) k.can(0.095, 0.095, 0.035, { at: [-0.9 + (i % 4) * 0.55, 1.01, i < 4 ? -0.16 : 0.16], seg: 14, color: '#6a351c', rough: 0.8 }); } else { k.box(2.3, 0.9, 0.78, { at: [0, 1.42, 0], bevel: 0.05, color: '#b5482e', rough: 0.9 }); k.slab([[-0.62, 0], [0.62, 0], [0.62, 0.22], [0.4, 0.44], [0, 0.52], [-0.4, 0.44], [-0.62, 0.22]], 0.03, { at: [0, 1.08, 0.4], bevel: 0.01, color: '#1a0c06', rough: 1 }); k.slab([[-0.5, 0], [0.5, 0], [0.3, 0.2], [0.14, 0.12], [0, 0.3], [-0.16, 0.13], [-0.3, 0.22]], 0.02, { at: [0, 1.09, 0.42], bevel: 0.004, color: '#ff7a1e', glow: 1.5 }); }
      k.slab([[-1.35, 0], [1.35, 0], [0.9, 0.5], [-0.9, 0.5]], 0.85, { at: [0, 2.35, 0], bevel: 0.03, ...STEEL, color: '#aab2b6' }); k.box(1.3, 1.2, 0.5, { at: [0, 3.4, -0.1], bevel: 0.03, ...STEEL, color: '#aab2b6' }); k.box(2.2, 0.03, 0.5, { at: [0, 2.34, 0.05], bevel: 0.01, color: '#fff2d0', glow: 1.3 });
    },
    coldbox(k) { k.box(1.26, 2.02, 0.86, { at: [0, 1.06, 0], bevel: 0.05, color: '#eef4f6', rough: 0.25 }); k.box(1.02, 1.5, 0.03, { at: [0, 1.2, 0.43], bevel: 0.02, color: '#7ad0ff', glow: 0.55, rough: 0.1 }); for (let j = 0; j < 4; j++) { k.box(1.0, 0.02, 0.04, { at: [0, 0.52 + j * 0.37, 0.45], bevel: 0.004, ...CHROME }); for (let i = 0; i < 6; i++) k.loft([[0, 0.05, 0.02], [0.16, 0.05, 0.02], [0.2, 0.03, 0.014], [0.25, 0.026, 0.012]], { at: [-0.41 + i * 0.164, 0.54 + j * 0.37, 0.455], seg: 9, color: ['#ff7fb0', '#fff3dc', '#8a4a2a', '#9fe08a'][(i + j) % 4], rough: 0.3 }); } k.box(0.04, 0.7, 0.05, { at: [0.55, 1.2, 0.47], bevel: 0.012, ...CHROME }); k.box(1.1, 0.16, 0.04, { at: [0, 2.02, 0.43], bevel: 0.02, color: '#ff8ad0', glow: 0.9 }); },
    pantry(k, o, r) { for (const s of [1, -1]) k.box(0.05, 1.95, 0.5, { at: [s * 1.05, 0.98, 0], bevel: 0.012, ...CHROME }); for (const y of [0.12, 0.72, 1.3, 1.86]) k.box(2.14, 0.04, 0.5, { at: [0, y, 0], bevel: 0.01, ...CHROME }); for (const y of [0.14, 0.74, 1.32]) for (let x = -0.9; x < 0.92; x += 0.24) { const w = r(); if (w < 0.35) k.can(0.085, 0.085, 0.22, { at: [x, y + 0.11, 0.05], seg: 12, color: ['#d6261c', '#2f7fd0', '#f0b41e', '#3fa45a'][Math.floor(r() * 4)], rough: 0.3, metal: 0.3 }); else if (w < 0.65) { k.loft([[0, 0.09, 0.09], [0.2, 0.1, 0.1], [0.27, 0.05, 0.05], [0.32, 0.08, 0.08]], { at: [x, y, 0.02], seg: 10, color: '#ead9b4', rough: 0.95 }); } else if (w < 0.9) k.box(0.18, 0.3, 0.24, { at: [x, y + 0.15, 0.03], bevel: 0.012, color: ['#e6c08a', '#fff', '#ffb02e'][Math.floor(r() * 3)], rough: 0.8 }); } },
    dinersign(k) { k.can(0.16, 0.14, 0.08, { at: [0, 0.05, 0], seg: 14, ...CHROME }); k.can(0.035, 0.035, 1.1, { at: [0, 0.6, 0], seg: 9, ...CHROME }); k.box(0.62, 0.86, 0.06, { at: [0, 1.5, 0], bevel: 0.03, ...RED }); k.box(0.52, 0.74, 0.07, { at: [0, 1.5, 0], bevel: 0.02, color: '#fff4da', rough: 0.7, glow: 0.15 }); k.place({ at: [0, 2.0, 0], scale: 1.6 }, () => FOOD.burger(k)); },
  });

  /* ================= the room ================= */

  const WORDS = [['DINER', '#fff4d8', '#15161c', '#ff3a5a'], ['OPEN ALL NIGHT', '#9af4ff', '#15161c', '#2ad0ff'], ['BURGERS', '#ffe2a8', '#241505', HUES[0]], ['PIZZA', '#ffd2c4', '#260c06', HUES[1]], ['ICE CREAM', '#ffdcf0', '#260a1c', HUES[2]], ['SHAKES', '#d2f2ff', '#071c28', HUES[3]], ['KITCHEN', '#2a2018', '#ffd98a', ''], ['FEED ME', '#c8ff9a', '#101a0a', '#7aff4a']];
  /* Three walls with windows on the street, and the kitchen behind the cook. Side 0 has the door. */
  const edge = (k, half, r) => sides(half, 2.25, [{ x: 0, wide: 1 }], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, w = b - a, kitchen = side === 2, in1 = side === 0 || side === 3 ? 1 : -1, gate = open && !kitchen;
    k.place({ at: place(mid, 0, 0.5), rot: turned(side) }, () => {
      const IN = in1 * (side % 2 ? 1 : 1);
      if (kitchen) { k.box(w, 4.3, 0.2, { at: [0, 2.15, 0], bevel: 0.01, ...CREAM, color: '#e8dcc4' }); for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) k.block(w / 6 - 0.02, 0.205, 0.02, { at: [-w / 2 + (x + 0.5) * (w / 6), 0.95 + y * 0.225, -0.11], color: (x + y * 2) % 7 ? '#f2f5f2' : '#2aa79b', rough: 0.12, dim: 0.92 + r() * 0.12 }); k.box(w, 0.1, 0.06, { at: [0, 3.05, -0.12], bevel: 0.015, ...RED }); return; }
      k.box(w, 0.5, 0.24, { at: [0, 3.55 + 0.35, 0], bevel: 0.02, ...RED }); k.box(w, 0.5, 0.2, { at: [0, 3.25, 0], bevel: 0.02, ...CREAM }); k.box(w, 0.04, 0.05, { at: [0, 3.42, 0.14 * IN], bevel: 0.01, ...light(side % 2 ? 'blue' : 'pink', 2.2) }); k.box(w, 0.04, 0.05, { at: [0, 3.06, 0.14 * IN], bevel: 0.01, ...light(side % 2 ? 'pink' : 'blue', 2.2) });
      if (gate) { for (const s of [1, -1]) { k.box(0.12, 3.0, 0.22, { at: [s * (w / 2 - 0.05), 1.5, 0], bevel: 0.02, ...CHROME }); k.place({ at: [s * (w / 2 - 0.1), 0, 0], rot: [0, s * 1.35 * -IN, 0] }, () => { k.box(0.07, 2.7, 0.06, { at: [-s * 0.04, 1.4, 0], bevel: 0.012, ...CHROME }); k.box(0.07, 2.7, 0.06, { at: [-s * 0.9, 1.4, 0], bevel: 0.012, ...CHROME }); for (const y of [0.1, 1.05, 2.72]) k.box(0.9, 0.09, 0.06, { at: [-s * 0.47, y, 0], bevel: 0.012, ...CHROME }); k.box(0.85, 0.85, 0.03, { at: [-s * 0.47, 0.57, 0], bevel: 0.01, ...RED }); }); } k.box(1.9, 0.02, 1.3, { at: [0, 0.012, 1.0 * IN], bevel: 0.006, color: '#3a1a1e', rough: 1 }); return; }
      k.box(w, 0.86, 0.22, { at: [0, 0.43, 0], bevel: 0.02, ...RED }); for (const y of [0.2, 0.28, 0.36]) k.box(w, 0.025, 0.25, { at: [0, y, 0], bevel: 0.006, ...CHROME }); k.box(w, 0.07, 0.34, { at: [0, 0.9, 0], bevel: 0.02, ...CHROME }); k.box(w, 0.07, 0.2, { at: [0, 2.98, 0], bevel: 0.02, ...CHROME }); k.box(0.09, 2.1, 0.16, { at: [-w / 2, 1.95, 0], bevel: 0.02, ...CHROME }); k.box(w, 0.035, 0.07, { at: [0, 2.3, 0], bevel: 0.01, ...CHROME });
    });
  });
  function outside(w, far, r) {
    const H = D.half + 0.5;
    /* The ceiling: panels, and lamps in it. */
    far.box(H * 2 + 0.6, 0.16, H * 2 + 0.6, { at: [0, 4.36, 0], bevel: 0.02, color: '#4a4650', rough: 0.9 }); for (let i = -5; i <= 5; i++) { far.box(0.05, 0.05, H * 2, { at: [i * 2.3, 4.26, 0], bevel: 0.01, ...CHROME, dim: 0.7 }); far.box(H * 2, 0.05, 0.05, { at: [0, 4.26, i * 2.3], bevel: 0.01, ...CHROME, dim: 0.7 }); }
    const lamps = [];
    for (const [x, z] of [[-6.9, 9.2], [0, 9.2], [6.9, 9.2], [-6.9, 0], [6.9, 0], [0, -8]]) { far.box(1.9, 0.05, 0.5, { at: [x, 4.24, z], bevel: 0.015, color: '#fff3d8', glow: 1.5 }); }
    /* A lamp over every table, and one over every dish. */
    const hang = (x, z, y, c, s = 1) => { far.can(0.012, 0.012, 4.25 - y - 0.3, { at: [x, (4.25 + y + 0.3) / 2, z], seg: 4, ...INK }); far.loft([[0, 0.3 * s, 0.3 * s], [0.06 * s, 0.29 * s, 0.29 * s], [0.2 * s, 0.14 * s, 0.14 * s], [0.3 * s, 0.05 * s, 0.05 * s]], { at: [x, y, z], seg: 20, open: 'bottom', color: c, rough: 0.3 }); far.ball(0.085 * s, { at: [x, y + 0.05, z], color: '#fff0c8', glow: 1.7, seg: 10, rows: 7 }); lamps.push([x, y + 0.02, z, 2.1 * s, '#ffd08a']); };
    for (const s of D.seats) if (!s.high) hang(s.x, s.z + 0.95, 2.62, '#c8202a');
    const list = [];
    D.spots.forEach((x, i) => { far.box(1.72, 0.46, 0.08, { at: [x, 3.1, D.bar - 1.7], bevel: 0.03, ...INK }); for (const s of [1, -1]) { far.can(0.012, 0.012, 1.1, { at: [x + s * 0.7, 3.8, D.bar - 1.7], seg: 4, ...CHROME }); list.push({ n: 2 + i, at: [x, 3.1, D.bar - 1.7 + s * 0.046], turn: s > 0 ? 0 : PI, wide: 1.62 }); } });
    list.push({ n: 0, at: [0, 3.66, -H + 0.3], turn: 0, wide: 3.4 }, { n: 1, at: [-H + 0.34, 3.66, 0], turn: PI / 2, wide: 3.2 }, { n: 7, at: [H - 0.34, 3.66, 0], turn: -PI / 2, wide: 3.0 }, { n: 6, at: [0, 3.7, H - 0.36], turn: PI, wide: 2.4 }, { n: 0, at: [0, 5.4, -H - 0.3], turn: PI, wide: 5 });
    /* The order slips over the kitchen window, and a clock that says almost midnight. */
    for (let i = 0; i < 11; i++) far.box(0.16, 0.24, 0.01, { at: [-7.6 + i * 0.26, 2.86, H - 0.2], rot: [0.06, 0, (r() - 0.5) * 0.2], bevel: 0.002, color: ['#fff7e0', '#ffe48a', '#c8f0ff'][i % 3], rough: 0.9 }); far.can(0.36, 0.36, 0.06, { at: [7.4, 3.55, H - 0.16], rot: X90, seg: 28, ...RED }); far.can(0.31, 0.31, 0.07, { at: [7.4, 3.55, H - 0.17], rot: X90, seg: 28, color: '#fffbe8', glow: 0.3 }); far.box(0.03, 0.24, 0.02, { at: [7.4, 3.66, H - 0.215], bevel: 0.004, ...INK }); far.box(0.03, 0.17, 0.02, { at: [7.43, 3.62, H - 0.215], rot: [0, 0, 0.3], bevel: 0.004, ...INK });
    /* The street at night: lamps, parked cars, houses with a light here and there. */
    for (const [x, z, rot, color] of [[-7.5, -18.2, 1.57, 'blue'], [6.6, -18.6, 1.57, 'rust'], [-19, -4, 0.1, 'rust'], [18.8, 3, 3.1, 'blue']]) CS.addProp(far, { kind: 'car', x, z, rot, color }); CS.addProp(far, { kind: 'bus', x: 19.5, z: -12, rot: 0.1 });
    for (const [x, z] of [[-13, -21], [13, -21], [-22, 8], [22, 10]]) { far.can(0.09, 0.07, 5, { at: [x, 2.5, z], seg: 8, ...INK }); far.tube([[x, 4.9, z], [x * 0.96, 5.2, z + 0.5], [x * 0.9, 5.1, z + 1.3]], 0.05, { ...INK, seg: 6 }); far.ball([0.3, 0.1, 0.16], { at: [x * 0.9, 5.02, z + 1.4], color: '#ffdca0', glow: 1.8, seg: 10, rows: 6 }); lamps.push([x * 0.9, 4.95, z + 1.4, 6, '#ffb45e']); }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + r() * 0.12, d = 36 + r() * 16, x = sin(a) * d, z = cos(a) * d, h = 7 + r() * 13, ww = 7 + r() * 5; far.place({ at: [x, 0, z], rot: [0, a + PI, 0] }, () => { far.box(ww, h, 6, { at: [0, h / 2, 0], bevel: 0.05, color: '#1a1c26', rough: 0.95 }); for (let y = 1.6; y < h - 1; y += 1.9) for (let q = -ww / 2 + 1; q < ww / 2 - 0.6; q += 1.5) if (r() < 0.34) far.box(0.75, 0.95, 0.05, { at: [q, y, 3.02], bevel: 0.01, color: r() < 0.7 ? '#ffc46a' : '#8ac8ff', glow: 0.8 }); }); }
    signs(w, WORDS, list, 1.1);
    const music = w.map.props.find((p) => p.kind === 'jukebox');
    w.glowLamps([...lamps, [music.x + 0.3, 1.3, music.z + 0.2, 3.4, '#ff7aa0'], ...D.spots.map((x, i) => [x, 3.1, D.bar - 1.7, 3, HUES[i]]), [0, 3.6, -H + 0.5, 6, '#ff3a5a'], [0, 5.4, -H - 0.5, 8, '#ff3a5a'], ...[-4.6, 0.2].map((x) => [x, 2.3, 11.2, 3.6, '#ffd8a0']), [4.6, 1.3, 11, 3, '#8ad8ff']]);
    /* Glass in the windows: you only see it where it shines. */
    const streak = CS.drawTexture(256, 128, (g, x, y) => { g.clearRect(0, 0, x, y); for (const [a, b] of [[20, 26], [70, 10], [150, 34], [200, 8]]) { const q = g.createLinearGradient(a, 0, a + b + 30, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(a + 40, 0); g.lineTo(a + b + 40, 0); g.lineTo(a + b, y); g.lineTo(a, y); g.fill(); } }); streak.wrapS = T.RepeatWrapping; streak.repeat.set(7, 1);
    const pane = new T.MeshBasicMaterial({ map: streak, color: '#8ab4d8', transparent: true, opacity: 0.11, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false });
    for (const [x, z, rot] of [[-H, 0, PI / 2], [H, 0, PI / 2]]) { const m = new T.Mesh(new T.PlaneGeometry(H * 2, 2), pane); m.position.set(x, 1.95, z); m.rotation.y = rot; w.group.add(m); } for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(H - 1.1, 2), pane); m.position.set(s * (H + 1.1) / 2, 1.95, -H); w.group.add(m); }
  }
  const floorLights = (map) => [...D.spots.map((x, i) => [x, D.bar + 1, HUES[i], 0.5, 2.9]), ...D.seats.filter((s) => !s.high).map((s) => [s.x, s.z + 0.9, '#ffb868', 0.75, 2.6]), [0, -12, '#ff3a5a', 1.1, 3.6], [-12.4, 0, '#3ac8ff', 0.8, 3.4], [12.4, 0, '#3ac8ff', 0.8, 3.4], [-11, -8.4, '#ff7aa0', 0.9, 1.3], [0, 9, '#ffe2b0', 0.5, 4.2]];
  const ground = (list) => `
    {
      ${NOISE}
      float in1 = 1.0 - step(13.05, max(abs(w.x), abs(w.y)));
      /* Black and white, polished. Red along the walls. Outside: a wet street. */
      vec2 cell = w / 1.05, id = floor(cell), f = fract(cell) - 0.5; float h = ${HASH('id')}, chk = mod(id.x + id.y, 2.0), joint = smoothstep(0.485, 0.495, max(abs(f.x), abs(f.y)));
      float vein = 1.0 - smoothstep(0.0, 0.04, abs(texture2D(uDetail, w * 0.2 + h * 3.0).g - 0.5));
      vec3 g = mix(vec3(0.035, 0.036, 0.045), vec3(0.6, 0.56, 0.48), chk) * (0.9 + 0.16 * h); g += vein * mix(0.03, -0.05, chk);
      float rim = smoothstep(11.55, 11.6, max(abs(w.x), abs(w.y))); g = mix(g, vec3(0.36, 0.03, 0.045) * (0.9 + 0.2 * h), rim);
      float dirt = smoothstep(0.48, 0.75, mix2 * 0.7 + fine * 0.3); g *= (1.0 - 0.2 * dirt) * (1.0 - 0.4 * joint);
      float walk = 1.0 - smoothstep(15.2, 15.3, max(abs(w.x), abs(w.y))); vec2 slabq = fract(w / 1.3) - 0.5; float crack = smoothstep(0.47, 0.49, max(abs(slabq.x), abs(slabq.y)));
      vec3 road = mix(vec3(0.05, 0.052, 0.06) * (0.75 + 0.5 * fine), vec3(0.2, 0.19, 0.18) * (0.8 + 0.35 * fine) * (1.0 - 0.45 * crack), walk);
      float line = (1.0 - walk) * step(abs(w.y + 22.5), 0.09) * step(0.45, fract(w.x * 0.16)); road = mix(road, vec3(0.62, 0.5, 0.2), line * 0.8);
      float wet = smoothstep(0.42, 0.62, mix2) * (1.0 - in1);
      g = mix(road * (1.0 - 0.4 * wet), g, in1);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(mix(0.85, 0.12, wet), mix(0.14 + 0.25 * dirt, 0.6, joint), in1); surfMetal = 0.1 * in1;
      slope *= mix(0.5 * (1.0 - wet), 0.05 + 0.25 * joint, in1);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.16)}
      vec3 ray3 = normalize(vec3(w.x, 0.0, w.y) - cameraPosition); vec2 flat2 = normalize(ray3.xz + 1e-4) + (vec2(fine, grit) - 0.5) * 0.03; float climb = max(0.02, -ray3.y) / max(0.05, length(ray3.xz));
      vec3 mirror = vec3(0.0);
        ${mirrors(list)}
      surfLight += mirror * uLamp * 0.3 * (1.0 - 0.7 * dirt) * (1.0 - joint) * mix(wet, 1.0, in1) * smoothstep(0.95, 0.35, -ray3.y);
      surfLight += glowing * (0.03 + 0.5 * dot(diffuseColor.rgb, vec3(0.6))) * uLamp * mix(0.4, 1.0, in1);
    }`;
  const NIGHT = { fog: C(0.03, 0.03, 0.055), thick: 0.009, low: 0.004, lie: 0.5, drift: 0.2, glow: C(0.14, 0.1, 0.24), sky: C(0.01, 0.012, 0.035), sunAt: [0.3, 0.86, 0.36], sun: C(1, 0.86, 0.68), power: 1.5, top: C(0.66, 0.6, 0.62), under: C(0.42, 0.26, 0.22), fill: 1.35, env: 0.42, wet: 0, torch: 0.1, rain: 0, motes: 0.2, lamp: 1 };
  CS.looks.diner = {
    moods: CS.moods({ day: NIGHT, dusk: { ...NIGHT, glow: C(0.3, 0.1, 0.24) }, storm: { ...NIGHT, power: 1.1, fill: 1.15 }, dawn: { ...NIGHT, glow: C(0.5, 0.3, 0.24), sky: C(0.06, 0.06, 0.13) } }),
    bump: 0.4, soil: [0.16, 0.15, 0.15], steps: ['step1', 'step2'], grass: 0, falls: ['motes'], bare: () => true, edge, outside, mist: 0, level: () => 0, land: () => 0,
    ground: (map, q) => ground(spots(map, q, floorLights(map))),
    bulbs: () => [{ at: [0, 3.3, 5.4], color: '#ffd8a0', power: 22, far: 12 }, { at: [0, 2.9, -4.4], color: '#ff9a7a', power: 18, far: 11 }],
  };

  /* ================= on your hand ================= */

  const SLOTS = [[0, 0, 0.005, 0], [-0.105, 0, 0.05, 0.6], [0.105, 0, 0.05, -0.5]];
  const plate = (k, s = 1) => { k.loft([[0, 0.15 * s, 0.115 * s], [0.006, 0.19 * s, 0.15 * s], [0.02, 0.205 * s, 0.163 * s], [0.027, 0.208 * s, 0.166 * s], [0.02, 0.196 * s, 0.155 * s], [0.008, 0.182 * s, 0.142 * s]], { seg: 30, square: 2.6, color: '#e4e8ea', rough: 0.3, metal: 0.45 }); k.loft([[0.007, 0.176 * s, 0.136 * s], [0.0085, 0.17 * s, 0.13 * s], [0.009, 0.01, 0.01]], { seg: 30, square: 2.6, color: '#b8282f', rough: 0.5 }); };
  BUILD.tray = () => {
    const body = new CS.Sculpt();
    body.place({ at: [-0.02, 0.05, -0.05] }, () => plate(body, 0.72)); body.place({ at: [0.055, -0.01, 0.03], rot: [1.45, 0, 0.3] }, () => fist(body, 1, { thick: 0.05, open: 1 }));
    return { body, blade: [0.1, 0.11], melee: true, wrists: [[0.03, -0.035, 0.055]], at: [0.2, -0.285, -0.56], lie: [0, 0.998, 0.06], shine: [1, 0.9, 0.7] };
  };
  SWINGS.tray = [
    [[0.2, [0.28, -0.17, -0.34], [0.2, 0.97, 0.15]], [0.45, [0.09, -0.15, -0.66], [-0.05, 0.9, -0.42]], [0.64, [0.13, -0.2, -0.58], [-0.05, 0.96, -0.25]]],
    [[0.2, [0.32, -0.12, -0.36], [0.4, 0.9, 0.15]], [0.46, [0.0, -0.13, -0.62], [-0.25, 0.9, -0.36]], [0.64, [-0.02, -0.18, -0.56], [-0.2, 0.95, -0.2]]],
  ];
  TIME.tray = 0.34;
  /* What lies on a tray: one shape for each of three places, and it changes with the dish. */
  const load = (root, stuff, s, h) => SLOTS.map(([x, , z, rot]) => { const m = new T.Mesh(food('burger'), stuff); m.position.set(x * s, h, z * s); m.rotation.y = rot; m.scale.setScalar(0.72 * s); m.visible = false; m.frustumCulled = false; root.add(m); return m; });
  const serve = (list, dish, n) => list.forEach((m, i) => { m.visible = dish >= 0 && i < n; if (m.visible) m.geometry = food(D.dishes[dish].id); });
  const A = CS.Arms.prototype, { update } = A;
  A.update = function (s) {
    update.call(this, s);
    const g = this.now;
    if (!g || g.id !== 'tray') return;
    if (!g.food) { const at = new T.Group(); at.position.set(-0.02, 0.059, -0.065); g.root.add(at); g.food = load(at, g.parts.body.material || g.parts.body.children[0].material, 0.72, 0); g.got = 0; }
    const me = s.me || this.me || (CS.app && CS.app.me); if (!me) return;
    serve(g.food, me.dish === undefined ? -1 : me.dish, me.plates || 0);
    /* Something new on it: the tray goes down a little. */
    const sum = (me.dish === undefined ? 0 : me.dish) * 10 + (me.plates || 0); if (sum !== g.sum) { if ((me.plates || 0) > ((g.sum || 0) % 10) || sum > (g.sum || 0) + 5) g.got = 1; g.sum = sum; }
    g.got = max(0, g.got - 0.07); g.root.position.y -= sin(g.got * PI) * 0.03; for (const [i, m] of g.food.entries()) m.scale.setScalar(0.56 * (1 + 0.35 * sin(g.got * PI) * (1 - i * 0.2)));
  };
  /* The same for everybody else. */
  const { hold } = CS.Body.prototype;
  CS.Body.prototype.hold = function (id, now, mark) {
    const had = this.held;
    hold.call(this, id, now, mark);
    if (this.held === had) return;
    this.food = null;
    if (this.has !== 'tray' || !this.held.length) return;
    const mesh = this.held[0].children[0] || this.held[0], at = new T.Group(); at.position.set(-0.02, 0.059, -0.065); mesh.add(at); this.food = load(at, mesh.material, 0.72, 0);
  };

  /* ================= guests ================= */

  /* Somebody who sits: the legs in front, the hands on the table. f.sits: 0 to 1, f.seatH: how high, f.fuss: how angry. */
  const { pose } = CS;
  CS.pose = function (body, f, t) {
    pose(body, f, t);
    const k = f.sits || 0; if (!(k > 0.01) || !body.bones.legL) return;
    const b = body.bones, size = body.size || 1, to = (q, x) => { q.rotation.x = lerp(q.rotation.x, x, k); }, bang = f.fuss > 0 ? max(0, sin(t * (7 + 6 * f.fuss))) * f.fuss : 0, c = (f.look % 7) * 0.9;
    for (const s of ['L', 'R']) { to(b['leg' + s], -1.5); to(b['shin' + s], 1.45); if (b['arm' + s]) { const up = s === 'L' ? bang : max(0, -sin(t * (7 + 6 * f.fuss))) * f.fuss; to(b['arm' + s], -0.72 - 0.5 * up - 0.06 * sin(t * 1.7 + c)); b['arm' + s].rotation.z = lerp(b['arm' + s].rotation.z, (s === 'L' ? 1 : -1) * 0.12, k); if (b['fore' + s]) to(b['fore' + s], -0.75 - 0.45 * up); } }
    if (b.spine) { to(b.spine, 0.06 + 0.05 * bang); } if (b.head) { b.head.rotation.y = lerp(b.head.rotation.y, 0.4 * sin(t * 0.7 + c), k); b.head.rotation.x = lerp(b.head.rotation.x, -0.05 + 0.12 * bang, k); }
    b.hips.position.y = lerp(b.hips.position.y, (f.seatH || 0.5) / size + 0.11, k);
  };

  const V = CS.View.prototype, { on_kill, on_pitched, on_splash, on_throw } = V;
  Object.assign(V, {
    stage_diner(q, s, dt, fresh) {
      const { fx, t, game, me } = this;
      if (fresh) {
        s.foods = D.spots.map((x, i) => { const m = this.prop(food(D.dishes[i].id), x, 1.06, D.bar, i); m.scale.setScalar(2); return m; });
        s.lids = D.spots.map((x) => this.prop(shape('lid', (k) => { k.loft([[0, 0.25, 0.25], [0.02, 0.255, 0.255], [0.12, 0.235, 0.235], [0.2, 0.16, 0.16], [0.235, 0.05, 0.05], [0.24, 0.01, 0.01]], { seg: 26, ...CHROME }); k.ball(0.035, { at: [0, 0.27, 0], ...CHROME, seg: 12, rows: 8 }); }), x, 1.045, D.bar));
        s.up = D.spots.map((_, i) => (i < q.open ? 1 : 0));
      }
      D.spots.forEach((x, i) => {
        const on = i < q.open ? 1 : 0, k = (s.up[i] = damp(s.up[i], on, 4, dt || 0)), m = s.foods[i], mine = me && me.alive && me.dish === i && me.plates > 0, near = q.spot0 === i && me && me.alive;
        m.visible = k > 0.05; m.rotation.y = t * 0.9 + i; m.scale.setScalar(2 * clamp(k * 1.05, 0, 1) * (near ? 1.08 : 1)); m.position.y = 1.06 + 0.035 * sin(t * 2 + i) * k;
        s.lids[i].position.y = 1.045 + 1.2 * k; s.lids[i].visible = k < 0.97; s.lids[i].scale.setScalar(clamp(1.3 - k * 1.3, 0.001, 1));
        if (on) { const q2 = new T.Color(HUES[i]); fx.glow(x, 1.2, D.bar, 1.5, [q2.r * 1.2, q2.g * 1.2, q2.b * 1.2], (near || mine ? 0.5 : 0.22) + 0.04 * sin(t * 3 + i)); if (near && q.hand > 0) for (let e = 0; e < 3; e++) { const a = t * 5 + e * 2.1; fx.glow(x + sin(a) * 0.35, 1.1, D.bar + cos(a) * 0.35, 0.2, [q2.r * 2, q2.g * 2, q2.b * 2], 0.9); } }
      });
      /* Who sits, who is angry. */
      for (const f of game.foes) {
        if (f.dead) continue;
        const g = q.guestOf(f), seat = g && g.mode === 'sit' ? (g.seat >= 0 ? D.seats[g.seat] : D.seats.reduce((a, b) => (Math.hypot(a.x - f.x, a.z - f.z) < Math.hypot(b.x - f.x, b.z - f.z) ? a : b))) : null;
        f.calmly = Boolean(g && g.mode !== 'mad' && g.mode !== 'boss');
        f.sits = damp(f.sits || 0, seat ? 1 : 0, 9, dt || 0); if (seat) f.seatH = seat.high ? 0.6 : 0.47; f.fuss = seat ? clamp((0.45 - g.left) / 0.45, 0, 1) : 0;
        if (!dt) continue;
        if (seat && f.fuss > 0 && random() < dt * (0.6 + 2.2 * f.fuss)) this.sound.play('whack', { x: f.x, z: f.z, vol: 0.12 + 0.2 * f.fuss, rate: 1.5, far: 16, gap: 0.12 });
        if (g && g.mode === 'mad' && random() < dt * 9 * fx.many) fx.puff(f.x + rand(-0.15, 0.15), f.y + CS.ENEMIES[f.kind].height + 0.05, f.z, [0, 1, 0], 1, [0.9, 0.3, 0.2], 0.16, 0.5, 0.7);
        if (g && g.mode === 'out' && random() < dt * 4 * fx.many) this.love(f.x, f.y + CS.ENEMIES[f.kind].height, f.z, 1);
      }
      /* What your friends carry. */
      for (const p of game.players) { const o = this.peers.get(p.id), b = o && o.body; if (b && b.food) serve(b.food, p.dish === undefined ? -1 : p.dish, p.plates || 0); }
      const own = this.double && this.double.body; if (own && own.food && me) serve(own.food, me.dish === undefined ? -1 : me.dish, me.plates || 0);
      /* Steam from the hot plate. */
      if (dt && random() < dt * 5 * fx.many) fx.puff(rand(-5.4, -3.8), 1.1, 11.3, [0, 1, 0], 1, [0.7, 0.66, 0.6], 0.25, 0.22, 0.8);
    },
    /* A few hearts. */
    love(x, y, z, n) { for (let i = 0; i < n; i++) this.fx.lit.add({ x: x + rand(-0.25, 0.25), y: y + rand(-0.1, 0.2), z: z + rand(-0.25, 0.25), vx: rand(-0.3, 0.3), vy: rand(0.6, 1.2), vz: rand(-0.3, 0.3), life: rand(0.6, 1.1), size: rand(0.05, 0.1), r: 2.4, g: 0.5, b: 1.0, a: 0.9, cell: 6, spin: 0 }); },
    scene_took(d) { const q = new T.Color(HUES[d.dish]); this.fx.spark(d.x, 1.25, d.z, [0, 1, 0], 9, [q.r * 2, q.g * 2, q.b * 2], 2.2); },
    scene_yum(d) { const f = this.game.foes.find((o) => o.id === d.foe), h = f ? CS.ENEMIES[f.kind].height * 0.9 : 1.6; this.love(d.x, h, d.z, d.done || d.big ? 12 : 5); this.sound.play('squelch', { x: d.x, z: d.z, vol: 0.9, rate: 1.5, far: 30 }); if (d.done) this.sound.play('coin', { x: d.x, z: d.z, vol: 0.9, far: 40 }); },
    scene_yuck(d) { this.fx.puff(d.x, 1.3, d.z, [0, 0.7, 0], 7, [0.42, 0.6, 0.2], 0.3, 0.5); this.sound.play('grunt', { x: d.x, z: d.z, vol: 0.9, rate: 1.5, far: 30 }); },
    scene_mad(d) { this.fx.spark(d.x, 1.6, d.z, [0, 1, 0], 18, [3, 0.5, 0.2], 4); this.fx.slam(d.x, d.z, 1.1); this.sound.play('snarl', { x: d.x, z: d.z, vol: 1.3, rate: 0.8, far: 44 }); },
    scene_ouch(d) { this.sound.play('whack', { x: d.x, z: d.z, vol: 0.7, far: 24 }); this.fx.spark(d.x, 1.3, d.z, [0, 1, 0], 5, [1.6, 1.5, 1.2], 2.5); },
    scene_full(d) { this.love(d.x, 2.6, d.z, 40); this.sound.play('clear', { vol: 1 }); },
    scene_opened() { this.sound.play('ding', { vol: 0.9 }); },

    /* A guest who went home only goes out of the picture. */
    on_kill(d) {
      const f = d.foe, fed = f.kind === 'boss' && this.game.quest && this.game.quest.id === 'diner';
      if (!fed && !(d.info && d.info.gone)) { on_kill.call(this, d); return; }
      const b = this.bodies.get(f); this.bodies.delete(f); if (!b) return;
      if (!fed) { this.store(b); return; }
      /* The giant is so full that he falls asleep. */
      this.dead.push({ body: b, kind: f.kind, t: 0, back: 1, spin: 1, y: f.y, x: f.x, z: f.z, foe: f }); this.sound.play('grunt', { x: f.x, z: f.z, vol: 1.4, rate: 0.5, far: 50 });
    },
    on_pitched(d) { if (!d || d.dish === undefined) { on_pitched.call(this, d); return; } this.arms.slashed('tray'); this.sound.play('swish', { vol: 0.6, rate: 1.1 }); },
    on_throw(d) { const { kind } = d.nade || {}; if (!CS.TOSS[kind] || !CS.TOSS[kind].food) { on_throw.call(this, d); return; } if (d.by !== (this.me && this.me.id)) this.sound.play('swish', { x: d.nade.x, z: d.nade.z, vol: 0.6, rate: 1.1 }); },
    on_splash(d) {
      const way = CS.TOSS[d.nade.kind];
      if (!way || !way.food) { on_splash.call(this, d); return; }
      const { x, y, z, kind } = d.nade, n = d.n || [0, 1, 0], bits = { burger: [[0.5, 0.3, 0.1], [0.3, 0.55, 0.15], [0.7, 0.12, 0.08]], pizza: [[0.9, 0.6, 0.12], [0.7, 0.15, 0.08]], ice: [[1, 0.5, 0.72], [0.95, 0.9, 0.8], [0.35, 0.15, 0.07]], shake: [[1, 0.45, 0.66], [1, 0.95, 0.95]] }[kind];
      for (let i = 0; i < 16 * this.fx.many; i++) { const c = bits[i % bits.length], a = rand(0, TAU), v = rand(0.6, 2.6); this.fx.dull.add({ x, y, z, vx: sin(a) * v + n[0] * 1.5, vy: rand(0.4, 2.6) + n[1], vz: cos(a) * v + n[2] * 1.5, life: rand(0.4, 0.8), size: rand(0.04, 0.1), r: c[0], g: c[1], b: c[2], a: 1, fall: 9, cell: CS.Fx.CELL.dot, spin: 0 }); }
      this.fx.puff(x, y, z, n, 3, bits[0], 0.16, 0.5, 0.6); this.sound.play('splash', { x, z, vol: 0.5, rate: 1.6, far: 26, gap: 0.05 });
    },
  });
  /* What a replay needs of the restaurant. */
  CS.QUESTS.diner.prototype.still = function () { const { stage, round, stars, spot0, hand, t, clock } = this; return { stage, round, stars, spot0, hand, t, clock, guests: new Map([...this.guests].map(([id, g]) => [id, { ...g }])) }; };

  const Fx = CS.Fx.prototype, { nades } = Fx;
  Fx.nades = function (list) {
    const eat = list.filter((n) => CS.TOSS[n.kind] && CS.TOSS[n.kind].food);
    if (!eat.length) { nades.call(this, list); return; }
    nades.call(this, list.filter((n) => !eat.includes(n)));
    for (const n of eat) { const m = this.thing(n, n.kind); m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin * 0.7, n.spin * 0.5, 0); }
  };

  /* ================= on the screen ================= */

  /* Small drawings of the food for the bubbles, made once. */
  const icons = {};
  const icon = (i) => icons[i] || (icons[i] = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#2a1a12';
    const path = (fill, fn) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); }, dot = (x, y, r, fill, line) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); if (line) g.stroke(); };
    if (i === 0) { path('#c98232', () => { g.roundRect(18, 84, 92, 22, 11); }); path('#6b3319', () => { g.roundRect(14, 68, 100, 18, 9); }); path('#5fbf45', () => { g.moveTo(12, 62); for (let q = 0; q < 6; q++) g.quadraticCurveTo(20 + q * 17.5, q % 2 ? 60 : 78, 29 + q * 17.5, 62); g.lineTo(116, 54); g.lineTo(12, 54); }); path('#e09a45', () => { g.moveTo(14, 56); g.bezierCurveTo(16, 6, 112, 6, 114, 56); }); g.fillStyle = '#fff3d4'; for (const [x, y] of [[44, 34], [64, 26], [84, 36], [58, 44], [76, 48]]) { g.beginPath(); g.ellipse(x, y, 5, 3, 0.4, 0, TAU); g.fill(); } }
    if (i === 1) { path('#ffcb45', () => { g.moveTo(16, 36); g.quadraticCurveTo(64, 18, 112, 36); g.lineTo(64, 118); }); path('#c97d34', () => { g.moveTo(10, 36); g.quadraticCurveTo(64, 2, 118, 36); g.quadraticCurveTo(116, 46, 108, 44); g.quadraticCurveTo(64, 22, 20, 44); g.quadraticCurveTo(10, 46, 10, 36); }); for (const [x, y] of [[46, 52], [80, 54], [62, 82]]) dot(x, y, 10, '#d23f26', true); g.fillStyle = '#3f9a3a'; for (const [x, y] of [[62, 54], [74, 74], [52, 70]]) { g.beginPath(); g.ellipse(x, y, 5, 3, 1, 0, TAU); g.fill(); } }
    if (i === 2) { path('#dd9c4c', () => { g.moveTo(38, 66); g.lineTo(90, 66); g.lineTo(64, 122); }); g.save(); g.lineWidth = 3; for (const q of [0, 1, 2]) { g.beginPath(); g.moveTo(44 + q * 14, 68); g.lineTo(54 + q * 8, 100 - q * 6); g.stroke(); } g.restore(); path('#ff94c6', () => { g.arc(64, 52, 30, 0, TAU); }); path('#fff1d8', () => { g.arc(64, 32, 22, 0, TAU); }); dot(66, 11, 8, '#e0142a', true); }
    if (i === 3) { g.save(); g.lineWidth = 9; g.beginPath(); g.moveTo(74, 46); g.lineTo(92, 6); g.stroke(); g.strokeStyle = '#ff4a5a'; g.lineWidth = 5; g.beginPath(); g.moveTo(74, 46); g.lineTo(92, 6); g.stroke(); g.restore(); path('#ff7fb0', () => { g.moveTo(32, 48); g.lineTo(96, 48); g.lineTo(82, 106); g.lineTo(46, 106); }); path('#fffdf6', () => { g.moveTo(28, 50); g.bezierCurveTo(24, 30, 44, 28, 48, 32); g.bezierCurveTo(52, 16, 76, 16, 80, 32); g.bezierCurveTo(90, 28, 106, 34, 100, 50); }); dot(62, 18, 9, '#e0142a', true); path('#cfeefc', () => { g.roundRect(42, 106, 44, 12, 5); }); }
    return c;
  })());
  CS.foodIcon = icon;
  const Hp = CS.Hud.prototype, { questMarks } = Hp;
  Object.assign(Hp, {
    questMarks(s, cx, cy, u) { questMarks.call(this, s, cx, cy, u); if (s.game.quest.id === 'diner') this.orders(s, cx, cy, u); },
    /* What everybody wants, in a bubble over their head, with a ring that gets shorter. */
    orders(s, cx, cy, u) {
      const { me, game, view } = s, q = game.quest, g = this.g, list = [], low = (this.w > this.h ? 74 : 150) * u;
      if (game.phase === 'over') return;
      for (const o of q.guests.values()) {
        if (o.mode === 'out' || o.want < 0) continue;
        const f = q.foeOf(o); if (!f) continue;
        const e = CS.ENEMIES[f.kind], h = e.height * (f.kind === 'boss' ? 0.96 : 1) + 0.42 - (f.sits || 0) * 0.42, at = view.place(f.x, f.y + h, f.z), dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz);
        list.push({ o, f, d, at, side: CS.wrap(Math.atan2(-dx, -dz) - me.yaw) > 0 ? -1 : 1 });
      }
      list.sort((a, b) => b.d - a.d);
      for (const { o, d, at, side } of list) {
        const mad = o.mode === 'mad', big = o.mode === 'boss', hot = mad || (o.mode === 'sit' && o.left < 0.3), seen = at && at.x > 24 * u && at.x < this.w - 24 * u;
        /* Out of the picture: only the ones that cannot wait, at the edge. */
        if (!seen && !hot && !big) continue;
        const R = (seen ? clamp(150 / (d + 3.5), 11.5, 19) * (big ? 1.5 : 1) : 13) * u, x = seen ? at.x : side > 0 ? this.w - 40 * u : 40 * u, y = seen ? clamp(at.y - R * 1.35, low, this.h * 0.7) : cy - 40 * u, want = me.alive && me.plates > 0 && me.dish === o.want, shake = hot ? sin(view.t * 34) * 1.6 * u : 0;
        g.save(); g.translate(x + shake, y);
        g.globalAlpha = o.mode === 'in' ? 0.72 : 1;
        if (want) { g.beginPath(); g.arc(0, 0, R + 7 * u, 0, TAU); g.fillStyle = 'rgba(120,255,120,.35)'; g.fill(); }
        g.beginPath(); g.arc(0, 0, R + 3.5 * u, 0, TAU); g.fillStyle = mad ? '#ff3b28' : 'rgba(14,16,20,.72)'; g.fill(); if (seen) { g.beginPath(); g.moveTo(-5 * u, R + 1.5 * u); g.lineTo(5 * u, R + 1.5 * u); g.lineTo(0, R + 10 * u); g.fill(); }
        g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = mad ? '#ffe1d8' : '#fffaf0'; g.fill();
        g.drawImage(icon(o.want), -R * 0.8, -R * 0.8, R * 1.6, R * 1.6);
        if (!mad) { const left = clamp(o.left, 0, 1); g.lineWidth = 3.4 * u; g.lineCap = 'round'; g.strokeStyle = left > 0.55 ? '#58e06a' : left > 0.28 ? '#ffc62e' : '#ff4a30'; g.beginPath(); g.arc(0, 0, R + 1.8 * u, -PI / 2, -PI / 2 + TAU * max(0.01, left)); g.stroke(); }
        g.restore();
        if (o.n > 1) this.write('x' + o.n, x + R * 0.95, y + R * 1.05, 13 * u, 800, '#fff');
        if (mad) this.write('!', x + R * 0.95, y - R * 0.55, 20 * u, 900, '#ffdf3a');
      }
    },
  });
})();
