/* Camera Shooter - the enemies and the players: how they are built and how they move.
   Every character faces +z and stands on y = 0. The body parts line up with the
   zones in data.js, so what you see is what you can hit.                          */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp } = CS;

  /* ---------- skeletons: name, parent, position from the parent ---------- */
  const BONES = {
    person: [
      ['hips', null, [0, 0.94, 0]], ['spine', 'hips', [0, 0.1, 0]], ['head', 'spine', [0, 0.5, 0.02]], ['jaw', 'head', [0, 0.05, 0.04]],
      ['armL', 'spine', [0.2, 0.42, 0]], ['foreL', 'armL', [0, -0.28, 0]], ['armR', 'spine', [-0.2, 0.42, 0]], ['foreR', 'armR', [0, -0.28, 0]],
      ['legL', 'hips', [0.1, -0.03, 0]], ['shinL', 'legL', [0, -0.44, 0]], ['legR', 'hips', [-0.1, -0.03, 0]], ['shinR', 'legR', [0, -0.44, 0]],
    ],
    heavy: [
      ['hips', null, [0, 1.02, 0]], ['spine', 'hips', [0, 0.1, 0]], ['head', 'spine', [0, 0.86, 0.2]], ['jaw', 'head', [0, 0, 0.05]],
      ['armL', 'spine', [0.6, 0.66, 0]], ['foreL', 'armL', [0.06, -0.52, 0]], ['armR', 'spine', [-0.6, 0.66, 0]], ['foreR', 'armR', [-0.06, -0.52, 0]],
      ['legL', 'hips', [0.24, -0.02, 0]], ['shinL', 'legL', [0, -0.48, 0]], ['legR', 'hips', [-0.24, -0.02, 0]], ['shinR', 'legR', [0, -0.48, 0]],
    ],
    drone: [['body', null, [0, 0, 0]], ['r0', 'body', [0.38, 0.08, 0.33]], ['r1', 'body', [-0.38, 0.08, 0.33]], ['r2', 'body', [0.38, 0.08, -0.33]], ['r3', 'body', [-0.38, 0.08, -0.33]], ['eye', 'body', [0, -0.02, 0.17]]],
  };
  const index = (rig, name) => BONES[rig].findIndex((b) => b[0] === name);
  const restOf = (rig, name) => {
    const b = BONES[rig][index(rig, name)], up = b[1] ? restOf(rig, b[1]) : [0, 0, 0];
    return [up[0] + b[2][0], up[1] + b[2][1], up[2] + b[2][2]];
  };
  /* Work on one bone, in that bone's own space. */
  const on = (k, rig, name, fn) => k.place({ at: restOf(rig, name) }, () => k.with({ bone: index(rig, name) }, fn));

  /* ---------- painting tricks ---------- */
  const rnd = CS.random;
  /* Tears and dirt: patches where another colour shows through. */
  const torn = (cloth, under, amount, seed) => (x, y, z) => {
    const n = Math.sin(x * 23 + seed) * Math.sin(y * 19 + seed * 1.7) * Math.sin(z * 21 + seed * 0.6) + Math.sin(y * 41 + x * 13 + seed) * 0.35;
    return n > 1 - amount * 1.5 ? { color: under, rough: 0.55 } : { color: cloth, dim: 0.86 + 0.14 * Math.sin(y * 37 + seed) };
  };

  /* For the other big ones, in bosses.js. */
  CS.onBone = on;

  /* ================= zombies ================= */

  const SKINS = ['#8b9a72', '#7d8f7a', '#99a07c', '#76876a'];
  const SHIRTS = ['#8a5a2c', '#59302b', '#3d5550', '#3b475c', '#877f69', '#4f5a34'];
  const PANTS = ['#3a332b', '#2e353d', '#4a4335', '#33302f'];
  const GOO = '#3d4a1c', BONE = '#cfc6a4';

  function head(k, rig, { skin, eye, glow, size = 1, hair, jawDrop = 0 }) {
    on(k, rig, 'head', () => k.place({ scale: size }, () => {
      k.loft([[-0.09, 0.05, 0.052, 0, -0.01], [0.0, 0.052, 0.056, 0, -0.012]], { color: skin, rough: 0.6, seg: 9 });
      /* Skull: narrow cheeks, heavy brow, flat back. */
      k.loft([[0.012, 0.045, 0.05, 0, 0.012], [0.05, 0.066, 0.075, 0, 0.012], [0.095, 0.08, 0.094, 0, 0.006], [0.125, 0.082, 0.1, 0, 0.004], [0.165, 0.086, 0.106, 0, -0.004], [0.205, 0.078, 0.095, 0, -0.012], [0.235, 0.052, 0.064, 0, -0.018], [0.25, 0.015, 0.02, 0, -0.02]], {
        seg: 14, rough: 0.58, square: 2.3,
        paint: (x, y, z) => ({ color: skin, dim: z > 0.05 && y > 0.09 && y < 0.15 && Math.abs(x) > 0.012 ? 0.34 : y < 0.07 && z > 0.05 ? 0.6 : 1 }),
      });
      for (const s of [1, -1]) {
        k.ball([0.021, 0.016, 0.012], { at: [s * 0.034, 0.121, 0.092], color: '#15130d', rough: 0.9, rows: 4, seg: 7 });
        k.ball(0.0125, { at: [s * 0.034, 0.121, 0.1], color: eye, glow, rough: 0.4, rows: 4, seg: 7 });
        k.box(0.05, 0.016, 0.03, { at: [s * 0.036, 0.146, 0.094], rot: [0.3, 0, s * 0.22], color: skin, dim: 0.8, bevel: 0.007 });
        k.ball([0.012, 0.026, 0.018], { at: [s * 0.084, 0.115, -0.005], color: skin, dim: 0.75, rows: 4, seg: 6 });
        k.ball([0.018, 0.012, 0.014], { at: [s * 0.045, 0.088, 0.082], color: skin, dim: 0.9, rows: 4, seg: 6 });
      }
      k.box(0.018, 0.03, 0.02, { at: [0, 0.1, 0.104], rot: [-0.3, 0, 0], color: '#2a2a1c', bevel: 0.006 });
      for (let i = -2; i <= 2; i++) k.box(0.0105, 0.014, 0.008, { at: [i * 0.0125, 0.058 + Math.abs(i) * 0.002, 0.089 - Math.abs(i) * 0.005], color: BONE, rough: 0.4, bevel: 0.002 });
      if (hair) hair(k);
    }));
    on(k, rig, 'jaw', () => k.place({ scale: size, rot: [jawDrop, 0, 0] }, () => {
      k.loft([[-0.045, 0.024, 0.02, 0, 0.034], [-0.028, 0.046, 0.05, 0, 0.012], [0.0, 0.058, 0.062, 0, -0.002]], { seg: 10, color: skin, dim: 0.85, rough: 0.6 });
      k.ball([0.036, 0.008, 0.034], { at: [0, 0.0, 0.016], color: '#231a10', rows: 3, seg: 8 });
      for (let i = -2; i <= 2; i++) k.box(0.0095, 0.012, 0.007, { at: [i * 0.0115, 0.006, 0.05 - Math.abs(i) * 0.005], color: BONE, rough: 0.4, bevel: 0.002 });
    }));
  }

  function hand(k, { skin, claw, reach = 1 }) {
    k.ball([0.034, 0.042, 0.02], { at: [0, -0.29, 0.005], color: skin, rough: 0.6, rows: 5, seg: 7 });
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.018, l = (0.07 - Math.abs(i - 1.4) * 0.008) * reach;
      k.tube([[x, -0.32, 0.006], [x * 1.25, -0.32 - l * 0.5, 0.016], [x * 1.35, -0.32 - l, 0.042]], [0.0105, 0.009, 0.004], { color: skin, dim: 0.85, rough: 0.6, seg: 5 });
      if (claw) k.tube([[x * 1.35, -0.32 - l, 0.042], [x * 1.4, -0.335 - l, 0.066]], [0.006, 0.001], { color: '#1d1a12', rough: 0.3, seg: 4 });
    }
    k.tube([[0.026, -0.285, 0.01], [0.046, -0.31, 0.026], [0.044, -0.335, 0.045]], [0.012, 0.01, 0.004], { color: skin, dim: 0.85, seg: 5 });
  }

  function legs(k, rig, { pants, skin, seed, shoe = '#241f1a', rip = 0.5 }) {
    on(k, rig, 'hips', () => {
      k.loft([[-0.12, 0.1, 0.09], [-0.04, 0.165, 0.118], [0.04, 0.162, 0.115], [0.115, 0.148, 0.102]], { seg: 14, rough: 0.9, square: 2.4, paint: torn(pants, skin, 0.1, seed) });
      k.loft([[0.07, 0.158, 0.112], [0.105, 0.158, 0.112]], { seg: 14, color: '#211a14', rough: 0.6, square: 2.4 });
      k.box(0.045, 0.036, 0.014, { at: [0, 0.088, 0.113], color: '#a89c7d', rough: 0.35, metal: 0.9, wear: 0.4 });
    });
    for (const s of ['L', 'R']) {
      const side = s === 'L' ? 1 : -1;
      on(k, rig, 'leg' + s, () => k.loft([[0.05, 0.07, 0.085], [-0.06, 0.09, 0.1], [-0.2, 0.08, 0.088], [-0.36, 0.064, 0.07], [-0.45, 0.058, 0.064, 0, 0.004]], { seg: 11, rough: 0.92, paint: torn(pants, skin, rip * 0.5, seed + side) }));
      on(k, rig, 'shin' + s, () => {
        k.loft([[0.03, 0.058, 0.064, 0, 0.004], [-0.08, 0.063, 0.074, 0, -0.012], [-0.2, 0.06, 0.066, 0, -0.012], [-0.31, 0.056, 0.06, 0, -0.004]], { seg: 11, rough: 0.92, paint: torn(pants, skin, rip, seed * 1.3 + side) });
        k.loft([[-0.29, 0.034, 0.038], [-0.4, 0.038, 0.042]], { seg: 8, color: side > 0 ? skin : '#6a6250', rough: 0.7 });
        k.loft([[-0.46, 0.046, 0.11, 0, 0.052], [-0.435, 0.047, 0.115, 0, 0.054], [-0.4, 0.044, 0.08, 0, 0.024], [-0.355, 0.043, 0.05, 0, 0]], { seg: 11, color: shoe, rough: 0.55, square: 2.6 });
        k.loft([[-0.472, 0.05, 0.118, 0, 0.053], [-0.452, 0.05, 0.118, 0, 0.053]], { seg: 11, color: '#0f0e0c', rough: 0.9, square: 2.6 });
      });
    }
  }

  function zombie(look) {
    const k = new CS.Sculpt(), rig = 'person', r = rnd(look * 977 + 5), pick = (list) => list[Math.floor(r() * list.length)];
    const skin = pick(SKINS), shirt = pick(SHIRTS), pants = pick(PANTS), seed = r() * 30, outfit = look % 4;
    legs(k, rig, { pants, skin, seed });
    on(k, rig, 'spine', () => {
      /* Belly and ribs. */
      k.loft([[-0.03, 0.142, 0.1], [0.08, 0.148, 0.108], [0.2, 0.17, 0.118], [0.32, 0.192, 0.122], [0.42, 0.188, 0.11, 0, -0.006], [0.475, 0.12, 0.08, 0, -0.008], [0.51, 0.06, 0.058, 0, 0]], { seg: 16, rough: 0.9, square: 2.35, paint: torn(shirt, skin, 0.42, seed) });
      /* A ragged hem that hangs lower in places. */
      const hem = [];
      for (let i = 0; i < 16; i++) hem.push(-0.05 - r() * 0.1);
      const p = [], t = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, c = Math.cos(a), s = Math.sin(a); p.push(s * 0.154, 0.02, c * 0.114, s * 0.172, hem[i], c * 0.132); }
      for (let i = 0; i < 16; i++) { const a = i * 2, b = ((i + 1) % 16) * 2; t.push(a, a + 1, b + 1, a, b + 1, b, a, b + 1, a + 1, a, b, b + 1); }
      k.flat(p, t, { color: shirt, dim: 0.75, rough: 0.95 });
      /* Bare ribs on one side. */
      const s = r() < 0.5 ? 1 : -1;
      k.ball([0.062, 0.095, 0.03], { at: [s * 0.095, 0.2, 0.09], rot: [0, s * 0.5, 0], color: GOO, rough: 0.35, rows: 5, seg: 9 });
      for (let i = 0; i < 4; i++) k.tube([[s * 0.03, 0.135 + i * 0.04, 0.128], [s * 0.09, 0.128 + i * 0.04, 0.128], [s * 0.145, 0.142 + i * 0.04, 0.088]], [0.0075, 0.0085, 0.006], { color: BONE, rough: 0.5, seg: 5 });
      if (outfit === 0) {
        /* Road-worker vest with reflective bands. */
        k.loft([[0.05, 0.166, 0.124], [0.2, 0.184, 0.132], [0.32, 0.204, 0.134], [0.43, 0.194, 0.118, 0, -0.006]], { seg: 16, square: 2.4, open: true, rough: 0.8, paint: (x, y, z) => ({ color: Math.abs(x) < 0.03 && z > 0 ? shirt : '#c8551f', dim: 0.7 + 0.2 * Math.sin(y * 50 + x * 20) }) });
        for (const y of [0.12, 0.26]) k.loft([[y, 0.18 + (y - 0.12) * 0.16, 0.131], [y + 0.034, 0.184 + (y - 0.12) * 0.16, 0.134]], { seg: 16, square: 2.4, open: true, color: '#d9d6c4', rough: 0.25, metal: 0.4, glow: 0.12 });
      }
      if (outfit === 1) k.slab([[-0.018, 0], [0.018, 0], [0.03, -0.2], [0, -0.25], [-0.026, -0.2]], 0.008, { at: [0.012, 0.44, 0.128], rot: [-0.06, 0, 0.16], color: '#6b2420', rough: 0.7 });
      if (outfit === 2) k.loft([[0.4, 0.13, 0.12, 0, -0.03], [0.46, 0.13, 0.115, 0, -0.045], [0.52, 0.1, 0.075, 0, -0.06]], { seg: 14, color: shirt, dim: 0.7, rough: 0.95 });
    });
    const hats = [
      /* hard hat */ (q) => { q.ball([0.105, 0.085, 0.122], { at: [0, 0.19, -0.004], color: '#d0a02c', rough: 0.4, wear: 0.15, rows: 6, seg: 14 }); q.loft([[0.183, 0.116, 0.14, 0, 0.012], [0.193, 0.112, 0.136, 0, 0.012]], { color: '#d0a02c', dim: 0.8, rough: 0.4, seg: 14 }); q.box(0.024, 0.022, 0.13, { at: [0, 0.268, -0.006], color: '#d0a02c', rough: 0.4 }); },
      /* thin hair */ (q) => { for (let i = 0; i < 14; i++) { const a = -2.3 + r() * 4.6, y = 0.17 + r() * 0.06; q.tube([[Math.sin(a) * 0.074, y, -Math.cos(a) * 0.09 - 0.004], [Math.sin(a) * 0.098, y - 0.03, -Math.cos(a) * 0.115], [Math.sin(a) * 0.1, y - 0.1 - r() * 0.06, -Math.cos(a) * 0.112]], [0.013, 0.01, 0.002], { color: '#2a241c', rough: 0.9, seg: 4 }); } },
      /* hood */ (q) => q.loft([[-0.02, 0.09, 0.09, 0, -0.03], [0.06, 0.105, 0.115, 0, -0.024], [0.15, 0.108, 0.122, 0, -0.022], [0.23, 0.09, 0.1, 0, -0.03], [0.275, 0.03, 0.035, 0, -0.04]], { seg: 14, rough: 0.95, paint: (x, y, z) => ({ color: shirt, dim: z > 0.045 ? 0.35 : 0.8 }), scale: [1, 1, 0.9], at: [0, 0, -0.014] }),
      null,
    ];
    head(k, rig, { skin, eye: '#ffc23a', glow: 2, jawDrop: 0.32, hair: hats[outfit] });
    for (const s of ['L', 'R']) {
      const side = s === 'L' ? 1 : -1, bare = r() < 0.4;
      on(k, rig, 'arm' + s, () => {
        k.loft([[0.045, 0.045, 0.05], [0.0, 0.062, 0.064], [-0.09, 0.056, 0.058], [-0.2, 0.047, 0.05], [-0.29, 0.04, 0.042]], { seg: 10, rough: 0.9, paint: bare ? () => ({ color: skin, rough: 0.6 }) : torn(shirt, skin, 0.4, seed + side * 2) });
      });
      on(k, rig, 'fore' + s, () => {
        const sleeve = !bare && r() < 0.6;
        k.loft([[0.02, 0.041, 0.043], [-0.06, 0.043, 0.045], [-0.17, 0.033, 0.036], [-0.26, 0.025, 0.028]], { seg: 9, rough: 0.65, paint: (x, y) => (sleeve && y > -0.12 + Math.sin(x * 90) * 0.02 ? { color: shirt, dim: 0.8, rough: 0.95 } : { color: skin, dim: 0.95 }) });
        hand(k, { skin });
      });
    }
    return k;
  }

  /* ---------- runner: thin, bare, bent double ---------- */
  function runner(look) {
    const k = new CS.Sculpt(), rig = 'person', r = rnd(look * 31 + 77), seed = r() * 20, skin = ['#a08a78', '#94806f', '#a5937f'][look % 3];
    legs(k, rig, { pants: '#3a2f2a', skin, seed, rip: 0.95, shoe: skin });
    on(k, rig, 'spine', () => {
      k.loft([[-0.03, 0.108, 0.08], [0.08, 0.1, 0.075], [0.19, 0.138, 0.112], [0.31, 0.162, 0.122], [0.41, 0.16, 0.1, 0, -0.01], [0.47, 0.1, 0.07, 0, -0.008], [0.51, 0.048, 0.05]], { seg: 15, rough: 0.55, square: 2.2, paint: (x, y, z) => ({ color: skin, dim: 0.72 + 0.28 * Math.pow(Math.abs(Math.sin(y * 38)), 0.7) - (Math.abs(x) < 0.012 && z > 0 ? 0.2 : 0) }) });
      for (let i = 0; i < 6; i++) k.ball([0.012, 0.018, 0.016], { at: [0, 0.05 + i * 0.07, -0.082 - Math.sin(i * 0.7) * 0.03], color: BONE, dim: 0.8, rows: 4, seg: 6 });
      k.tube([[0.12, 0.44, 0.06], [0.02, 0.3, 0.132], [-0.13, 0.12, 0.08]], [0.018, 0.02, 0.018], { color: '#4e2a24', rough: 0.8, seg: 6 });
    });
    head(k, rig, { skin, eye: '#ff7a18', glow: 2.4, jawDrop: 0.6, size: 0.98, hair: (q) => { for (let i = 0; i < 9; i++) { const a = -2 + i * 0.5; q.tube([[Math.sin(a) * 0.072, 0.21, -Math.cos(a) * 0.08], [Math.sin(a) * 0.1, 0.15, -Math.cos(a) * 0.13], [Math.sin(a) * 0.085, 0.03, -Math.cos(a) * 0.14]], [0.016, 0.012, 0.002], { color: '#1d1714', rough: 0.95, seg: 4 }); } } });
    for (const s of ['L', 'R']) {
      on(k, rig, 'arm' + s, () => k.loft([[0.04, 0.034, 0.038], [0, 0.047, 0.05], [-0.1, 0.04, 0.042], [-0.29, 0.03, 0.032]], { seg: 9, color: skin, rough: 0.55 }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.032, 0.033], [-0.08, 0.035, 0.036], [-0.26, 0.021, 0.023]], { seg: 9, color: skin, dim: 0.9, rough: 0.55 }); hand(k, { skin, claw: true, reach: 1.45 }); });
    }
    return k;
  }

  /* ---------- brute, and the Titan built from it ---------- */
  function heavy(look, titan) {
    const k = new CS.Sculpt(), rig = 'heavy', skin = titan ? '#5d5148' : ['#7a5c74', '#6f5a6c', '#80636f'][look % 3], cloth = '#2c2824';
    const steel = { color: titan ? '#7d8285' : '#6e7274', rough: 0.45, metal: 0.95, wear: titan ? 0.75 : 0.6 }, car = { color: ['#8f3a26', '#39566b', '#5d6b3c'][look % 3], rough: 0.4, metal: 0.4, wear: 0.62 };
    on(k, rig, 'hips', () => {
      k.loft([[-0.16, 0.2, 0.17], [-0.04, 0.32, 0.24], [0.08, 0.33, 0.25], [0.18, 0.31, 0.235]], { seg: 15, color: cloth, rough: 0.92, square: 2.5 });
      k.loft([[0.06, 0.345, 0.262], [0.14, 0.345, 0.262]], { seg: 15, color: '#1b1613', rough: 0.6, square: 2.5 });
      for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.32; k.tube([0, 1, 2, 3, 4, 5].map((j) => [Math.sin(a) * 0.34 + Math.cos(j * 1.57) * 0.022, 0.07 - Math.sin(i * 0.35) * 0.05 + Math.sin(j * 1.57) * 0.026, Math.cos(a) * 0.262 + 0.014]), 0.009, { ...steel, seg: 4 }); }
    });
    on(k, rig, 'spine', () => {
      k.loft([[-0.04, 0.3, 0.23], [0.1, 0.36, 0.3, 0, 0.03], [0.24, 0.43, 0.35, 0, 0.045], [0.42, 0.5, 0.37, 0, 0.03], [0.58, 0.54, 0.35, 0, 0], [0.7, 0.5, 0.31, 0, -0.03], [0.8, 0.36, 0.25, 0, -0.02], [0.88, 0.19, 0.17, 0, 0.06]], { seg: 18, rough: 0.5, square: 2.3, paint: (x, y, z) => ({ color: skin, dim: 0.78 + 0.22 * Math.sin(y * 17 + Math.abs(x) * 6) - (z > 0.2 && Math.abs(x) < 0.02 ? 0.25 : 0) }) });
      /* Veins that glow faintly through the skin. */
      for (const s of [1, -1]) k.tube([[s * 0.1, 0.12, 0.33], [s * 0.2, 0.26, 0.38], [s * 0.17, 0.42, 0.392], [s * 0.3, 0.55, 0.335]], [0.006, 0.011, 0.009, 0.004], { color: titan ? '#ff7a1e' : '#b8d944', glow: titan ? 2.6 : 0.9, seg: 4 });
      /* Car-door armour, strapped on. */
      const door = [[-0.24, -0.2], [0.22, -0.2], [0.25, 0.02], [0.16, 0.23], [-0.2, 0.23], [-0.26, 0.04]];
      k.slab(door, 0.05, { at: [-0.3, 0.44, 0.33], rot: [0.05, -0.55, 0.12], bevel: 0.016, ...car });
      k.slab([[-0.15, 0.02], [0.14, 0.02], [0.1, 0.19], [-0.13, 0.19]], 0.058, { at: [-0.3, 0.44, 0.333], rot: [0.05, -0.55, 0.12], color: '#0e1113', rough: 0.12, metal: 0.2 });
      k.tube([[-0.5, 0.7, 0.05], [-0.2, 0.62, 0.36], [0.18, 0.4, 0.42], [0.42, 0.2, 0.24]], 0.024, { color: '#231c16', rough: 0.8, seg: 6 });
      for (let i = 0; i < 6; i++) { const y = 0.12 + i * 0.12, z = -0.27 - Math.sin(i * 0.62) * 0.08; k.loft([[0, 0.032, 0.045], [0.15 + (i % 2) * 0.05, 0.004, 0.006, 0, -0.03]], { at: [0, y, z], rot: [-1.35, 0, 0], color: BONE, dim: 0.75, rough: 0.5, seg: 6 }); }
      if (titan) {
        k.can(0.215, 0.235, 0.12, { at: [0, 0.42, 0.37], rot: [Math.PI / 2, 0, 0], ...steel, seg: 16 });
        k.ball([0.165, 0.165, 0.09], { at: [0, 0.42, 0.425], color: '#ff6a12', glow: 2.6, rough: 0.2, seg: 14, rows: 7 });
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.box(0.034, 0.12, 0.03, { at: [Math.sin(a) * 0.17, 0.42 + Math.cos(a) * 0.17, 0.475], rot: [0, 0, -a], ...steel }); }
        for (const s of [1, -1]) for (let i = 0; i < 2; i++) k.can(0.06, 0.05, 0.5, { at: [s * (0.2 + i * 0.15), 0.86 - i * 0.06, -0.3], rot: [-0.45, 0, s * 0.12], ...steel, seg: 10 });
      }
    });
    on(k, rig, 'head', () => k.place({ scale: 1.32 }, () => {
      k.loft([[-0.1, 0.1, 0.11, 0, -0.06], [-0.02, 0.09, 0.1, 0, -0.03]], { color: skin, rough: 0.5, seg: 10 });
      k.loft([[-0.03, 0.06, 0.07, 0, 0.02], [0.02, 0.086, 0.1, 0, 0.015], [0.065, 0.092, 0.108, 0, 0.005], [0.115, 0.084, 0.1, 0, -0.006], [0.155, 0.058, 0.07, 0, -0.014], [0.175, 0.012, 0.016, 0, -0.016]], { seg: 14, color: skin, rough: 0.5, square: 2.5 });
      k.box(0.17, 0.034, 0.06, { at: [0, 0.092, 0.088], rot: [0.25, 0, 0], color: skin, dim: 0.75, bevel: 0.014 });
      for (const s of [1, -1]) { k.ball([0.024, 0.017, 0.014], { at: [s * 0.04, 0.062, 0.1], color: '#120d0d', rows: 4, seg: 7 }); k.ball(0.014, { at: [s * 0.04, 0.062, 0.109], color: titan ? '#ff5a1e' : '#ff2a14', glow: 2.6, rows: 4, seg: 7 }); }
      if (look % 2 || titan) {
        /* Welded face plate. */
        k.loft([[0.005, 0.098, 0.116, 0, 0.012], [0.05, 0.102, 0.12, 0, 0.008]], { seg: 14, open: true, square: 2.6, ...steel });
        k.loft([[0.085, 0.1, 0.118, 0, 0.004], [0.13, 0.092, 0.11, 0, -0.006], [0.168, 0.06, 0.074, 0, -0.014], [0.186, 0.012, 0.016, 0, -0.016]], { seg: 14, square: 2.5, ...steel });
      } else for (let i = 0; i < 5; i++) k.box(0.02, 0.012, 0.012, { at: [(i - 2) * 0.026, 0.15, 0.02], ...steel });
    }));
    on(k, rig, 'jaw', () => {
      k.loft([[-0.085, 0.05, 0.05, 0, 0.055], [-0.05, 0.092, 0.095, 0, 0.03], [0, 0.104, 0.106, 0, 0.01]], { seg: 11, color: skin, dim: 0.85, rough: 0.5, square: 2.6 });
      for (const s of [1, -1]) k.loft([[0, 0.016, 0.016], [0.075, 0.003, 0.003, s * 0.012, 0.01]], { at: [s * 0.062, -0.012, 0.115], color: BONE, rough: 0.35, seg: 6 });
      for (let i = -2; i <= 2; i++) k.box(0.02, 0.022, 0.012, { at: [i * 0.022, 0.004, 0.118 - Math.abs(i) * 0.006], color: BONE, rough: 0.4, bevel: 0.004 });
    });
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? 1 : -1;
      on(k, rig, 'arm' + s, () => {
        k.loft([[0.14, 0.09, 0.1], [0.05, 0.19, 0.2], [-0.1, 0.185, 0.19, d * 0.02], [-0.3, 0.15, 0.155, d * 0.04], [-0.54, 0.115, 0.12, d * 0.06]], { seg: 13, color: skin, rough: 0.5 });
        if (d > 0 || titan) {
          /* A tyre for a shoulder pad. */
          const ring = [];
          for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.283; ring.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0]); }
          k.tube(ring, 0.062, { at: [d * 0.05, 0.06, 0], rot: [0, 0.2, 0], scale: [1, 1, 1.5], color: '#17171a', rough: 0.88, seg: 8 });
        }
        if (d < 0) for (let i = 0; i < 3; i++) k.loft([[0, 0.05, 0.05], [0.2 - i * 0.03, 0.004, 0.004]], { at: [-0.06 - i * 0.05, 0.12 - i * 0.09, -0.02 + i * 0.03], rot: [0, 0, 0.45 + i * 0.35], ...steel, seg: 7 });
      });
      on(k, rig, 'fore' + s, () => {
        k.loft([[0.05, 0.118, 0.12], [-0.1, 0.15, 0.155], [-0.28, 0.135, 0.14], [-0.42, 0.105, 0.11]], { seg: 13, color: skin, dim: 0.92, rough: 0.5 });
        k.loft([[-0.3, 0.155, 0.16], [-0.2, 0.16, 0.165]], { seg: 13, open: true, ...steel });
        k.box(0.2, 0.17, 0.2, { at: [0, -0.5, 0.015], color: skin, dim: 0.85, rough: 0.55, bevel: 0.05 });
        for (let i = 0; i < 4; i++) k.box(0.052, 0.09, 0.075, { at: [(i - 1.5) * 0.054, -0.585, 0.05], color: skin, dim: 0.75, rough: 0.55, bevel: 0.02 });
        k.box(0.055, 0.1, 0.07, { at: [-d * 0.11, -0.52, 0.09], rot: [0, 0, d * 0.4], color: skin, dim: 0.75, bevel: 0.02 });
        if (titan) k.box(0.27, 0.1, 0.26, { at: [0, -0.47, 0.01], ...car, bevel: 0.02 });
      });
      on(k, rig, 'leg' + s, () => k.loft([[0.06, 0.15, 0.16], [-0.1, 0.185, 0.195], [-0.3, 0.155, 0.165], [-0.5, 0.125, 0.135]], { seg: 13, color: cloth, rough: 0.92 }));
      on(k, rig, 'shin' + s, () => {
        k.loft([[0.05, 0.125, 0.135], [-0.12, 0.145, 0.155, 0, -0.015], [-0.34, 0.12, 0.125]], { seg: 13, color: cloth, dim: 0.85, rough: 0.92 });
        k.slab([[-0.1, -0.16], [0.1, -0.16], [0.115, 0.1], [0, 0.15], [-0.115, 0.1]], 0.04, { at: [0, -0.12, 0.15], rot: [0.06, 0, 0], bevel: 0.012, ...(d > 0 ? steel : car) });
        k.loft([[-0.5, 0.125, 0.21, 0, 0.07], [-0.45, 0.13, 0.215, 0, 0.07], [-0.36, 0.115, 0.15, 0, 0.02], [-0.28, 0.112, 0.12]], { seg: 12, color: '#1c1815', rough: 0.6, square: 2.7 });
      });
    }
    return k;
  }

  /* ---------- drone ---------- */
  function drone(look) {
    const k = new CS.Sculpt(), rig = 'drone', shell = ['#c9cdc6', '#59645f', '#a8472c'][look % 3], dark = { color: '#1b1e20', rough: 0.5, metal: 0.6 };
    on(k, rig, 'body', () => {
      k.loft([[-0.13, 0.05, 0.06], [-0.1, 0.13, 0.15], [-0.02, 0.185, 0.215], [0.06, 0.17, 0.2], [0.11, 0.1, 0.13], [0.125, 0.02, 0.03]], { seg: 18, square: 2.8, color: shell, rough: 0.38, metal: 0.25, wear: 0.32 });
      k.loft([[-0.035, 0.192, 0.222], [-0.012, 0.194, 0.224]], { seg: 18, square: 2.8, open: true, ...dark });
      k.can(0.12, 0.13, 0.09, { at: [0, -0.02, 0.17], rot: [Math.PI / 2, 0, 0], ...dark, seg: 16 });
      k.box(0.05, 0.05, 0.24, { at: [0, -0.15, 0.1], ...dark });
      k.can(0.022, 0.022, 0.2, { at: [0, -0.155, 0.29], rot: [Math.PI / 2, 0, 0], color: '#3a3d40', metal: 0.9, rough: 0.35, seg: 10 });
      k.can(0.03, 0.026, 0.05, { at: [0, -0.155, 0.38], rot: [Math.PI / 2, 0, 0], ...dark, seg: 10 });
      for (const s of [1, -1]) {
        k.tube([[s * 0.09, 0.11, -0.12], [s * 0.12, 0.24, -0.17], [s * 0.13, 0.33, -0.2]], [0.007, 0.005, 0.002], { ...dark, seg: 5 });
        k.box(0.045, 0.014, 0.012, { at: [s * 0.12, 0.05, 0.178], rot: [0, s * 0.6, 0], color: '#ff4a2a', glow: 2.5, bevel: 0.003 });
        for (const z of [1, -1]) {
          k.tube([[s * 0.14, 0.02, z * 0.12], [s * 0.27, 0.06, z * 0.24], [s * 0.38, 0.05, z * 0.33]], [0.032, 0.022, 0.026], { color: shell, rough: 0.4, metal: 0.25, wear: 0.4, seg: 8 });
          const ring = [];
          for (let i = 0; i <= 18; i++) { const a = (i / 18) * 6.283; ring.push([s * 0.38 + Math.cos(a) * 0.185, 0.07, z * 0.33 + Math.sin(a) * 0.185]); }
          k.tube(ring, 0.017, { ...dark, seg: 6 });
          k.can(0.034, 0.03, 0.07, { at: [s * 0.38, 0.05, z * 0.33], ...dark, seg: 10 });
        }
        k.tube([[s * 0.1, -0.11, -0.06], [s * 0.16, -0.21, -0.07], [s * 0.16, -0.22, 0.09]], 0.009, { ...dark, seg: 5 });
      }
    });
    for (let i = 0; i < 4; i++) on(k, rig, 'r' + i, () => { for (let b = 0; b < 3; b++) k.box(0.31, 0.005, 0.03, { rot: [0.18, (b * Math.PI) / 3, 0], color: '#2b2f31', rough: 0.5, bevel: 0.002 }); k.can(0.018, 0.012, 0.03, { color: '#777', metal: 0.9, rough: 0.3, seg: 8 }); });
    on(k, rig, 'eye', () => {
      k.ball([0.088, 0.088, 0.07], { at: [0, 0, 0.018], color: '#101214', rough: 0.08, metal: 0.4, seg: 14, rows: 7 });
      k.ball(0.042, { at: [0, 0, 0.066], color: '#18c4ff', glow: 2.6, rough: 0.2, seg: 12, rows: 6 });
      k.loft([[0, 0.075, 0.075], [0.012, 0.07, 0.07]], { at: [0, 0, 0.05], rot: [Math.PI / 2, 0, 0], open: true, seg: 14, color: '#2fd6ff', glow: 1.4 });
    });
    return k;
  }

  /* ---------- a person with a gun: friends, rivals and bots ---------- */
  CS.JACKETS = ['#c9762b', '#3f7d86', '#8c9a3c', '#8a4a6b', '#4c6fa5', '#b9b2a0', '#a23b32', '#5a5f66',
    /* From the shop: camouflage, ice, fire, neon, a space suit and gold. */
    '#6b7046', '#a9d3e6', '#8f2a14', '#1d1a2b', '#dfe2e4', '#d9a021',
    /* What you look like once you are a zombie yourself. Never for sale. */
    '#7f9a3c',
    /* From the shop of the day: tiger, galaxy and rainbow. */
    '#dd8424', '#2c2358', '#cf4f98',
    /* The sleeves of the full outfits in suits.js: banana, ninja, pirate, skeleton, knight, robot, dinosaur, superhero. */
    '#2b2a33', '#33363f', '#1f3f73', '#16171c', '#8f979d', '#dfe5e8', '#4fae3c', '#c61d2b',
    /* For the owner of the game: a suit and a jacket that glow in the dark (glow.js). */
    '#0d0f14', '#141c38',
    /* For holidays: a shirt full of colours, and the sleeves of Santa (treats.js). */
    '#f4f1ea', '#c4161f',
    /* Version 3.8. */
    '#4b2f1c', '#f4f1e8',
    /* The giant of version 3.9 (ogre.js). Never for sale: whoever is the giant looks like this. */
    '#7a4a2c'];
  const camo = (a, b, c) => (x, y, z) => { const n = Math.sin(x * 31 + y * 9) * Math.sin(y * 23 + 1.7) + Math.sin(z * 27 + y * 14); return { color: n > 0.45 ? a : n < -0.5 ? b : c }; };
  const STYLE = {
    8: { cloth: { paint: camo('#4a5530', '#2d3322', '#7d7a4e') }, legs: '#4f5636', cap: '#4a5233' },
    9: { cloth: { rough: 0.35 }, trim: '#6fdcff', legs: '#5f7f92', cap: '#cfe8f2' },
    10: { cloth: { paint: (x, y) => ({ color: y < 0.02 ? '#ff8a1c' : y < 0.14 ? '#d9481a' : '#5a1b12' }) }, trim: '#ff7a1c', legs: '#2b1a16', cap: '#3a1712' },
    11: { cloth: { rough: 0.4 }, trim: '#ff2fa8', trim2: '#24d8ff', legs: '#16141f', cap: '#17151f' },
    12: { cloth: { rough: 0.55 }, legs: '#d5d8da', cap: '#e9ebec', suit: true, trim: '#ff9a3c' },
    13: { cloth: { rough: 0.24, metal: 0.95 }, legs: '#b9851a', cap: '#d9a021', shine: { rough: 0.24, metal: 0.95 } },
    15: { cloth: { paint: (x, y, z) => ({ color: Math.sin(y * 74 + Math.sin(x * 19 + z * 11) * 1.7) > 0.35 ? '#17120e' : '#e2872a' }) }, legs: '#2b2119', cap: '#c97320', trim: '#ffd23c' },
    16: { cloth: { rough: 0.35, paint: (x, y, z) => { const n = Math.sin(x * 17 + y * 13) + Math.sin(z * 21 - y * 9 + 1.3); return n > 0.75 ? { color: '#c04fd8', glow: 0.5 } : n < -0.8 ? { color: '#2f6fe0', glow: 0.35 } : { color: '#231a4a' }; } }, legs: '#171230', cap: '#2a1f5c', trim: '#a06bff', trim2: '#5ad8ff' },
    17: { cloth: { paint: (x, y) => ({ color: ['#e23b3b', '#f08a24', '#f2d02c', '#45b04a', '#2f7fe0', '#7a45cf'][Math.min(5, Math.max(0, Math.floor((0.46 - y) / 0.09)))] }) }, legs: '#3a3550', cap: '#d9438c', trim: '#ffffff' },
    27: { cloth: { rough: 0.7 }, legs: '#10131f', cap: '#18213f', trim: '#00e84a', lit: 1, more: (k) => CS.starlight(k) },
    28: { cloth: { paint: (x, y, z) => CS.powdered(x, y, z) }, legs: '#e9e5da', cap: '#f4f1ea', shine: { paint: (x, y, z) => CS.powdered(x + 3, y, z) }, more: (k) => CS.garland(k) },
  };
  /* What is in the hands comes from held.js. */
  function human(look) {
    const k = new CS.Sculpt(), rig = 'person', coat = CS.JACKETS[look % CS.JACKETS.length], st = STYLE[look % CS.JACKETS.length] || {}, cloth = { color: coat, rough: 0.85, ...st.cloth }, legs = { color: st.legs || '#3b3a32', rough: 0.9, ...st.shine }, eye = st.trim2 || st.trim || coat;
    const band = (list, o) => { if (st.trim) k.loft(list, { seg: 16, open: true, color: st.trim, glow: st.suit ? 0.5 : st.lit || 2.2, ...o }); };
    const kit = { color: '#2a2d2b', rough: 0.75 };
    on(k, rig, 'hips', () => { k.loft([[-0.12, 0.1, 0.09], [-0.03, 0.165, 0.12], [0.05, 0.162, 0.118], [0.115, 0.15, 0.106]], { seg: 14, color: '#35342e', rough: 0.9, square: 2.4 }); k.loft([[0.06, 0.168, 0.124], [0.11, 0.168, 0.124]], { seg: 14, ...kit, square: 2.4 }); for (const s of [1, -1]) k.box(0.05, 0.08, 0.05, { at: [s * 0.15, 0.03, 0.07], rot: [0, s * 0.6, 0], ...kit }); });
    on(k, rig, 'spine', () => {
      k.loft([[-0.05, 0.158, 0.116], [0.08, 0.158, 0.116], [0.2, 0.178, 0.126], [0.32, 0.2, 0.13], [0.42, 0.194, 0.116, 0, -0.006], [0.48, 0.12, 0.09, 0, -0.006], [0.52, 0.07, 0.072]], { seg: 16, ...cloth, square: 2.4 });
      band([[0.395, 0.205, 0.128, 0, -0.002], [0.412, 0.204, 0.126, 0, -0.002]], { square: 2.4 });
      if (st.trim2) for (const d of [1, -1]) k.box(0.012, 0.3, 0.006, { at: [d * 0.12, 0.24, 0.146], color: st.trim2, glow: 2.4, bevel: 0.002 });
      k.loft([[0.06, 0.17, 0.134], [0.2, 0.186, 0.145], [0.33, 0.19, 0.146], [0.4, 0.16, 0.128]], { seg: 16, ...kit, square: 2.8 });
      for (let i = -1; i <= 1; i++) k.box(0.07, 0.1, 0.035, { at: [i * 0.085, 0.13, 0.15], ...kit, dim: 1.5 });
      /* The bag on the back is in packs.js. */
      k.loft([[0.45, 0.095, 0.095], [0.53, 0.085, 0.085]], { seg: 12, color: coat, dim: 0.7, rough: 0.95 });
    });
    on(k, rig, 'head', () => {
      k.loft([[-0.05, 0.05, 0.055], [0.03, 0.062, 0.07, 0, 0.01], [0.08, 0.075, 0.09, 0, 0.008], [0.14, 0.082, 0.1], [0.2, 0.074, 0.09, 0, -0.006], [0.23, 0.03, 0.04, 0, -0.01]], { seg: 14, color: '#b98d68', rough: 0.6 });
      k.loft([[0.105, 0.098, 0.115, 0, -0.012], [0.16, 0.102, 0.122, 0, -0.01], [0.215, 0.085, 0.102, 0, -0.014], [0.25, 0.045, 0.055, 0, -0.016], [0.262, 0.008, 0.01, 0, -0.016]], { seg: 16, color: st.cap || '#3a4038', rough: 0.6, wear: st.cap ? 0 : 0.1, ...st.shine });
      if (st.suit) { k.ball([0.15, 0.158, 0.158], { at: [0, 0.1, 0.0], color: '#f2f4f5', rough: 0.3, seg: 20, rows: 12 }); k.ball([0.122, 0.098, 0.09], { at: [0, 0.108, 0.082], color: '#c98a1e', rough: 0.08, metal: 0.95, seg: 18, rows: 10 }); return; }
      k.box(0.15, 0.052, 0.05, { at: [0, 0.112, 0.082], color: '#0c1416', rough: 0.08, metal: 0.5, bevel: 0.018 });
      k.box(0.128, 0.01, 0.052, { at: [0, 0.113, 0.0835], color: eye, glow: st.lit || 2.2, bevel: 0.003 });
      k.loft([[0.0, 0.064, 0.07, 0, 0.016], [0.075, 0.076, 0.092, 0, 0.012]], { seg: 12, color: '#24261f', rough: 0.95 });
    });
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? 1 : -1;
      on(k, rig, 'arm' + s, () => { k.loft([[0.045, 0.05, 0.056], [0, 0.068, 0.07], [-0.12, 0.06, 0.062], [-0.29, 0.05, 0.052]], { seg: 11, ...cloth }); band([[-0.13, 0.062, 0.064], [-0.145, 0.061, 0.063]], { seg: 11, ...(st.trim2 ? { color: st.trim2 } : {}) }); k.ball([0.06, 0.05, 0.065], { at: [d * 0.014, 0.0, 0], ...kit, rows: 5, seg: 9 }); });
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.05, 0.052], [-0.1, 0.048, 0.05], [-0.23, 0.038, 0.04]], { seg: 11, ...cloth, dim: 0.92 }); band([[-0.19, 0.045, 0.047], [-0.203, 0.044, 0.046]], { seg: 11 }); k.ball([0.042, 0.055, 0.036], { at: [0, -0.275, 0.006], ...kit, rows: 5, seg: 9 }); });
      on(k, rig, 'leg' + s, () => { k.loft([[0.05, 0.076, 0.09], [-0.06, 0.094, 0.104], [-0.2, 0.084, 0.092], [-0.45, 0.062, 0.068]], { seg: 12, ...legs }); k.box(0.045, 0.13, 0.09, { at: [d * 0.085, -0.17, 0], ...kit, bevel: 0.015 }); });
      on(k, rig, 'shin' + s, () => {
        k.loft([[0.03, 0.062, 0.068], [-0.08, 0.068, 0.078, 0, -0.01], [-0.3, 0.055, 0.06]], { seg: 12, ...legs, dim: 0.9 }); band([[-0.2, 0.063, 0.071], [-0.214, 0.062, 0.069]], { seg: 12, ...(st.trim2 ? { color: st.trim2 } : {}) });
        k.ball([0.055, 0.06, 0.03], { at: [0, 0.01, 0.055], ...kit, rows: 5, seg: 9 });
        k.loft([[-0.47, 0.05, 0.125, 0, 0.052], [-0.43, 0.052, 0.125, 0, 0.052], [-0.38, 0.05, 0.085, 0, 0.02], [-0.26, 0.056, 0.062]], { seg: 12, color: '#1e1b17', rough: 0.6, square: 2.6 });
      });
    }
    if (st.more) st.more(k);
    return k;
  }

  /* For the ones in crew.js. */
  CS.flesh = { head, hand, legs, torn, SKINS, GOO, BONE };

  /* ================= putting a character on screen ================= */

  /* How the big ones stand during their tricks, for the ones that came later (trapshow.js). */
  CS.STANCE = {};
  /* The light of each big one, for the glow around it. */
  CS.GLOWS = {
    arena: { eyes: [1.7, 0.4, 0.12], core: [1.7, 0.6, 0.12] }, station: { eyes: [0.15, 0.45, 0.7], core: [0.12, 0.42, 0.75] }, desert: { eyes: [0.18, 0.7, 0.16], core: [0.18, 0.7, 0.14] },
    neon: { eyes: [1.4, 0.2, 0.9], core: [0.12, 0.8, 1.1] }, moon: { eyes: [0.9, 1, 0.2], core: [0.8, 0.25, 1.3] }, jungle: { eyes: [0.8, 0.62, 0.12], core: [0.8, 0.62, 0.12] },
    ship: { eyes: [0.2, 0.9, 0.25], core: [0.2, 0.85, 0.24] }, park: { eyes: [1, 0.8, 0.15], core: [1.3, 0.25, 0.9] }, volcano: { eyes: [1.7, 0.7, 0.1], core: [1.9, 0.6, 0.06] }, castle: { eyes: [0.7, 0.3, 1.4], core: [0.7, 0.25, 1.4] }, candy: { eyes: [0.9, 0.8, 0.4], core: [1.2, 0.95, 0.15] },
    deep: { eyes: [1.6, 0.9, 0.12], core: [0.12, 0.9, 1] }, mall: { eyes: [1.5, 0.25, 0.15], core: [0.2, 0.4, 1.4] }, school: { eyes: [0.4, 1.2, 0.5], core: [0.75, 0.3, 1.3] }, orbit: { eyes: [1.3, 0.3, 1.2], core: [1.3, 0.3, 0.9] },
  };
  const MAKE = {
    zombie: (n) => zombie(n % 8), runner: (n) => runner(n % 3), brute: (n) => heavy(n % 4, false), boss: (n) => (n ? CS.BIG[CS.PLACES[n]]() : heavy(0, true)), drone: (n) => drone(n % 3), human: (n) => (n % CS.BARE === CS.TEAM.zed ? CS.CREW.caught() : CS.SUITS && CS.SUITS[n] ? CS.SUITS[n].make() : human(n)),
    spitter: (n) => CS.CREW.spitter(n), riot: (n) => CS.CREW.riot(n), leaper: (n) => CS.CREW.leaper(n), dummy: () => CS.CREW.dummy(),
    exploder: (n) => CS.CREW.exploder(n), ghost: (n) => CS.CREW.ghost(n), medic: (n) => CS.CREW.medic(n), splitter: (n) => CS.CREW.splitter(n), mini: (n) => CS.CREW.mini(n),
  };
  const LOOKS = { zombie: 8, runner: 3, brute: 4, boss: CS.PLACES.length, drone: 3, human: CS.JACKETS.length, spitter: 3, riot: 3, leaper: 3, dummy: 1, exploder: 3, ghost: 3, medic: 3, splitter: 3, mini: 3 };
  const RIG = { zombie: 'person', runner: 'person', brute: 'heavy', boss: 'heavy', drone: 'drone', human: 'person', spitter: 'person', riot: 'person', leaper: 'person', dummy: 'person', exploder: 'person', ghost: 'person', medic: 'person', splitter: 'person', mini: 'person' };
  const RIM = { zombie: '#39422c', runner: '#523422', brute: '#4a3036', boss: '#5c3a1e', drone: '#2c4650', human: '#404640', spitter: '#3f5420', riot: '#333c46', leaper: '#4a3a5a', dummy: '#40403a', exploder: '#6a3014', ghost: '#5f93b8', medic: '#3c5c4a', splitter: '#6a7a72', mini: '#6a7a72' };
  const SCALE = { zombie: 2.4, runner: 2.6, brute: 1.5, boss: 1.1, drone: 2.6, human: 2.4, spitter: 2.4, riot: 2.4, leaper: 2.6, dummy: 2.4, exploder: 2.4, ghost: 2, medic: 2.4, splitter: 1.2, mini: 1.2 };
  const cache = {};
  /* Add this to the look of a person and they put the gun away. */
  CS.BARE = 64;

  CS.buildModel = function (kind, look) {
    const n = kind === 'human' ? (look % CS.BARE) % LOOKS.human : look % LOOKS[kind], key = kind + n;
    if (!cache[key]) { cache[key] = MAKE[kind](n).geometry(); cache[key].computeBoundingSphere(); }
    return cache[key];
  };

  CS.Body = class Body {
    constructor(kind, look = 0) {
      this.kind = kind;
      this.rig = RIG[kind];
      const geo = CS.buildModel(kind, look), mat = CS.surface({ scale: SCALE[kind], rim: RIM[kind], bump: kind === 'splitter' || kind === 'mini' ? 0.35 : kind === 'human' && CS.SUITS && CS.SUITS[look % CS.BARE] ? CS.SUITS[look % CS.BARE].bump : 1.2 });
      /* You look through this one. */
      if (kind === 'ghost') mat.transparent = true;
      const mesh = (this.mesh = new T.SkinnedMesh(geo, mat)), made = {}, list = [];
      for (const [name, parent, at] of BONES[this.rig]) {
        const b = new T.Bone();
        b.position.set(...at);
        (parent ? made[parent] : mesh).add(b);
        made[name] = b;
        list.push(b);
      }
      mesh.bind(new T.Skeleton(list), new T.Matrix4());
      /* The skeleton was laid out in the same pose the model was sculpted in. */
      mesh.updateMatrixWorld(true);
      mesh.skeleton.calculateInverses();
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, geo.boundingSphere.center.y, 0), geo.boundingSphere.radius * 1.5);
      mesh.castShadow = kind !== 'ghost';
      mesh.receiveShadow = true;
      this.bones = made;
      this.own = mat.userData.own;
      this.root = new T.Group();
      this.root.add(mesh);
      this.size = CS.ENEMIES[kind].scale || 1;
      mesh.scale.setScalar(this.size);
      this.lean = 0;
      this.hips = made.hips ? made.hips.position.y : 0;
    }
    dispose() { this.mesh.material.dispose(); this.mesh.skeleton.dispose(); }
  };

  /* ================= movement ================= */

  const ease = (t) => t * t * (3 - 2 * t);
  const set = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);

  /* f: the enemy from the rules. t: the clock. Everything is worked out afresh each
     frame from the enemy's own state, so every phone shows the same thing.          */
  CS.pose = function (body, f, t) {
    const b = body.bones, seed = (f.look % 100) * 0.13, m = body.mesh;
    if (f.kind === 'drone') {
      const spin = t * 46 + seed;
      b.r0.rotation.y = b.r3.rotation.y = spin;
      b.r1.rotation.y = b.r2.rotation.y = -spin;
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw), fwd = (f.vx || 0) * s + (f.vz || 0) * c, across = (f.vx || 0) * c - (f.vz || 0) * s, charge = f.state === 'charge' ? clamp(f.t / 0.75, 0, 1) : 0;
      set(b.body, clamp(fwd * 0.16, -0.4, 0.4) + Math.sin(t * 2.3 + seed) * 0.04 - charge * 0.12, 0, clamp(-across * 0.16, -0.4, 0.4) + Math.sin(t * 1.9 + seed) * 0.05);
      b.body.position.set(charge ? Math.sin(t * 90) * 0.012 * charge : 0, 0, -charge * 0.08);
      set(b.eye, Math.sin(t * 1.3 + seed) * 0.2 * (1 - charge), Math.sin(t * 0.9 + seed) * 0.35 * (1 - charge));
      body.own.uGlow.value = 1 + charge * 3.5 + (charge ? Math.sin(t * 50) * 0.6 : 0);
      return;
    }
    if (f.kind === 'dummy') {
      /* A target on a stick: it rocks when you hit it. */
      const hit = f.flash > 0 ? 1 : 0, k = (body.rock = (body.rock || 0) * 0.9 + hit * 0.02);
      for (const n in b) b[n].rotation.set(0, 0, 0);
      m.rotation.x = -k * Math.sin(t * 22); m.position.y = 0; body.own.uGlow.value = 1;
      return;
    }
    const def = CS.ENEMIES[f.kind], zed = f.kind === 'human' && f.look === CS.TEAM.zed, crawl = f.kind === 'leaper', big = f.kind === 'brute' || f.kind === 'boss', run = f.kind === 'runner' || crawl, man = f.kind === 'human';
    const step = big ? 1.5 * body.size : run ? 1.9 : man ? 1.7 : 1.15, ph = (f.pace / step) * Math.PI * 2 + seed, go = clamp((f.speed || 0) / (big ? 0.5 : run ? 1.6 : man ? 1.2 : 0.7), 0, 1);
    const swing = Math.sin(ph), lift = Math.cos(ph), idle = Math.sin(t * 1.4 + seed);
    const stride = (big ? 0.42 : run ? 0.85 : man ? 0.6 : 0.42) * go;

    /* Legs. */
    set(b.legL, -swing * stride - (run ? 0.55 : 0.04), 0, big ? 0.05 : 0);
    set(b.legR, swing * stride - (run ? 0.55 : 0.04), 0, big ? -0.05 : 0);
    b.shinL.rotation.x = Math.max(0, lift) * stride * 1.5 + (run ? 0.75 : 0.08);
    b.shinR.rotation.x = Math.max(0, -lift) * stride * (f.kind === 'zombie' ? 0.8 : 1.5) + (run ? 0.75 : 0.08);
    if (crawl) { b.legL.rotation.x -= 0.5; b.legR.rotation.x -= 0.5; b.shinL.rotation.x += 0.8; b.shinR.rotation.x += 0.8; b.legL.rotation.z = 0.22; b.legR.rotation.z = -0.22; }
    /* Sliding: one leg out in front, the other folded under, leaning back. */
    const low = man ? f.low || 0 : 0;
    if (low) {
      set(b.legR, lerp(b.legR.rotation.x, -1.42, low), 0, -0.06 * low); b.shinR.rotation.x = lerp(b.shinR.rotation.x, 0.16, low);
      set(b.legL, lerp(b.legL.rotation.x, -1.3, low), 0, 0.62 * low); b.shinL.rotation.x = lerp(b.shinL.rotation.x, 1.9, low);
    }

    /* Spine, head and arms. */
    let bend = big ? 0.2 : run ? 0.78 : man ? lerp(0.08, -0.62, low) : 0.25, twist = swing * (big ? 0.12 : 0.1) * go, tilt = big ? -swing * 0.05 * go : run ? 0 : Math.sin(ph * 0.5 + seed) * 0.08;
    let nod = -bend * 0.75 + idle * 0.05, look = Math.sin(t * 0.8 + seed * 3) * 0.12;
    let round = 0, aL, aR, fL, fR, oL = 0.08, oR = -0.08, jaw = 0.1 + Math.max(0, Math.sin(t * 2.2 + seed * 5)) * 0.15;
    if (big) { aL = swing * 0.45 * go - 0.12; aR = -swing * 0.45 * go - 0.12; fL = fR = -0.42; oL = 0.2; oR = -0.2; }
    else if (crawl) { bend = 0.96; nod = -0.62 + idle * 0.05; aL = swing * 0.5 * go - bend - 0.12; aR = -swing * 0.5 * go - bend - 0.12; fL = fR = -0.12; oL = 0.2; oR = -0.2; }
    else if (f.kind === 'spitter') { bend = 0.2; nod = -0.05 + idle * 0.05; aL = swing * 0.3 * go - 0.3; aR = -swing * 0.3 * go - 0.3; fL = fR = -0.25; oL = 0.24; oR = -0.24; }
    /* The left arm holds the plate, the right one a stick. */
    else if (f.kind === 'riot') { bend = 0.18; nod = -0.1 + idle * 0.03; aL = -0.85; fL = -0.5; oL = 0.1; aR = -0.55 - swing * 0.15 * go; fR = -0.85; oR = -0.12; }
    else if (run) { aL = swing * 0.8 * go - 0.95; aR = -swing * 0.8 * go - 0.95; fL = fR = -0.55; oL = 0.18; oR = -0.18; }
    else if (man) {
      /* Holding the rifle at the shoulder. Zombies reach out for you. */
      const up = -(f.pitch || 0), cut = f.swipe >= 0 && f.swipe < 0.36 ? f.swipe / 0.36 : -1;
      if (zed) { aL = -1.3 - bend * 0.5 + Math.sin(t * 1.9 + seed) * 0.12; aR = -1.2 - bend * 0.5 + Math.sin(t * 1.6 + seed + 2) * 0.12; fL = -0.3; fR = -0.35; oL = 0.04; oR = -0.04; nod = up - bend * 0.6; look = 0; jaw = 0.35; } else {
      aR = -0.62 - bend + up; fR = -0.92; oR = 0.16; aL = -1.16 - bend + up; fL = -0.42; oL = -0.42; nod = -bend + up; look = 0; jaw = 0; }
      /* Nothing in your hands, on your way through your own house: the arms swing along. */
      if (f.easy && !zed) { aL = swing * 0.75 * go + 0.03 + idle * 0.02; aR = -swing * 0.75 * go + 0.03 - idle * 0.02; fL = fR = -0.24 - 0.42 * go; oL = 0.13; oR = -0.13; bend = lerp(0.02 + 0.09 * go, -0.62, low); nod = up * 0.7 - bend * 0.7; if (f.flying) { aL = aR = -0.5; oL = 0.75; oR = -0.75; } }
      /* A blade or claws: up over the shoulder and down. */
      if (cut >= 0) { const u = ease(clamp(cut / 0.35, 0, 1)) * (1 - ease(clamp((cut - 0.35) / 0.3, 0, 1))), d = ease(clamp((cut - 0.35) / 0.3, 0, 1)) * (1 - ease(clamp((cut - 0.7) / 0.3, 0, 1))); aR = lerp(aR, -2.5, u) + (-0.8 - aR) * d; fR = lerp(fR, -0.5, u + d); twist += (u - d) * 0.45; bend += 0.25 * d; if (zed) aL = lerp(aL, -2.1, u) + (-0.9 - aL) * d; }
      /* Won the round: arms up. */
      if (f.cheer !== undefined) { aL = -2.75 + Math.sin(t * 9) * 0.22; aR = -2.6 + Math.sin(t * 9 + 1) * 0.2; fL = fR = -0.35; oL = 0.35; oR = -0.35; nod = -0.25; }
    } else {
      /* Arms out in front, never quite level. */
      aL = -1.12 - bend * 0.4 + Math.sin(t * 1.7 + seed) * 0.1; aR = -1.0 - bend * 0.4 + Math.sin(t * 1.5 + seed + 2) * 0.12; fL = -0.26; fR = -0.36 + (f.look % 3) * 0.1; oL = -0.03; oR = 0.03;
      if (f.look % 5 === 4) { aR = -0.15 + swing * 0.2; fR = -0.1; }
    }

    if (f.state === 'attack') {
      const a = clamp(f.t / def.windup, 0, 1), hit = clamp((f.t - def.windup) / 0.14, 0, 1), back = ease(clamp((f.t - def.windup - 0.25) / Math.max(0.1, def.swing - def.windup - 0.25), 0, 1));
      const up = ease(a) * (1 - hit), down = hit * (1 - back);
      if (big) { aL = aR = lerp(aL, -2.75, up) + (-1.0 - aL) * down; fL = fR = -0.3 - up * 0.4; oL = 0.12; oR = -0.12; bend += -0.3 * up + 0.75 * down; nod += 0.2 * up - 0.4 * down; b.legL.rotation.x -= down * 0.3; b.legR.rotation.x -= down * 0.3; b.shinL.rotation.x += down * 0.6; b.shinR.rotation.x += down * 0.6; }
      else { aL = lerp(aL, -2.35, up) + (-0.95 - aL) * down; aR = lerp(aR, -2.1, up * (run ? 0.6 : 1)) + (-1.15 - aR) * down; bend += -0.18 * up + 0.42 * down; twist += (up - down) * 0.3 * (f.n % 2 ? 1 : -1); }
      jaw = 0.55;
    }
    if (f.state === 'stun') { const k = Math.sin(clamp(f.t / 0.5, 0, 1) * Math.PI); bend -= 0.55 * k; twist += 0.35 * k; nod -= 0.3 * k; aL += 0.5 * k; aR += 0.7 * k; }
    /* It draws back, the belly glows, and out it comes. */
    if (f.kind === 'spitter' && f.state === 'charge') { const k = ease(clamp(f.t / def.charge, 0, 1)); bend -= 0.5 * k; nod -= 0.35 * k; aL += 0.7 * k; aR += 0.7 * k; oL += 0.3 * k; oR -= 0.3 * k; jaw = 0.3 + 0.6 * k; }
    if (f.kind === 'spitter' && f.state === 'move' && f.next > def.pause * 0.92) { const k = clamp((f.next / def.pause - 0.92) / 0.4, 0, 1); bend += 0.4 * k; jaw = 0.9; }
    if (crawl && f.state === 'charge') { const k = ease(clamp(f.t / def.charge, 0, 1)); aL += 1.1 * k; aR += 1.1 * k; b.legL.rotation.x -= 0.45 * k; b.legR.rotation.x -= 0.45 * k; b.shinL.rotation.x += 0.65 * k; b.shinR.rotation.x += 0.65 * k; nod -= 0.3 * k; jaw = 0.6 * k; }
    if (crawl && f.state === 'throw') { bend = 0.7; nod = -0.55; aL = -2.3; aR = -2.45; fL = fR = -0.15; oL = 0.25; oR = -0.25; jaw = 0.8; set(b.legL, 0.35, 0, 0.12); set(b.legR, 0.1, 0, -0.12); b.shinL.rotation.x = 0.5; b.shinR.rotation.x = 0.9; }
    else if (f.state === 'throw' && ['curse', 'laser', 'leap', 'quake', 'meteor', 'charge', 'whirl', 'flash', 'books', 'spin'].includes(f.trick)) {
      const q = CS.TRICKS[f.trick], a = ease(clamp(f.t / q.at, 0, 1)), h = clamp((f.t - q.at) / 0.14, 0, 1), off = ease(clamp((f.t - (q.till || q.at) - 0.35) / Math.max(0.1, q.takes - (q.till || q.at) - 0.35), 0, 1)), on = 1 - off;
      /* Both hands out, palms up. */
      if (f.trick === 'curse') { aL = lerp(aL, -1.5 - h * 0.25, a * on); aR = lerp(aR, -1.5 - h * 0.25, a * on); fL = fR = -0.2; oL = 0.08 + 0.55 * a * on; oR = -oL; bend -= 0.25 * a * on; jaw = 0.7 * a * on; }
      /* Planted, fists down, looking right at you. */
      if (f.trick === 'laser') { aL = lerp(aL, 0.35, a * on); aR = lerp(aR, 0.35, a * on); fL = fR = -1.2; bend = lerp(bend, 0.32, a * on); nod = lerp(nod, -0.3 + Math.sin(t * 60) * 0.015 * h * on, a * on); }
      if (f.trick === 'quake') { const up = a * (1 - h), down = h * on; aL = aR = lerp(aL, -2.95, up) + (-0.75 - aL) * down; fL = fR = -0.25; bend += -0.4 * up + 1.0 * down; nod -= 0.4 * down; b.legL.rotation.x -= down * 0.6; b.legR.rotation.x -= down * 0.6; b.shinL.rotation.x += down * 1.1; b.shinR.rotation.x += down * 1.1; }
      /* Both arms to the sky, until the last one has come down. */
      if (f.trick === 'meteor') { aL = lerp(aL, -2.85 + Math.sin(t * 9) * 0.1, a * on); aR = lerp(aR, -2.85 - Math.sin(t * 9) * 0.1, a * on); fL = fR = -0.15; oL = 0.35 * a * on; oR = -oL; bend -= 0.3 * a * on; nod -= 0.35 * a * on; jaw = 0.8 * a * on; }
      /* Arms wide, stirring the water, and then both fists down. */
      if (f.trick === 'whirl') { const slam = clamp((f.t - q.till) / 0.14, 0, 1) * on, stir = a * (f.t < q.till ? 1 : 0), w = f.t > q.at ? t * 7 : t * 3; aL = lerp(aL, -1.75 + Math.sin(w) * 0.35, stir); aR = lerp(aR, -1.75 - Math.sin(w) * 0.35, stir); oL = lerp(0.2, 1.05 + Math.cos(w) * 0.3, stir); oR = -oL; fL = fR = -0.35; bend -= 0.2 * stir; twist += Math.sin(w * 0.5) * 0.3 * stir; jaw = 0.8 * stir; if (slam) { aL = aR = -0.8; oL = 0.15; oR = -0.15; fL = fR = -0.2; bend += 0.85 * slam; nod -= 0.4 * slam; b.legL.rotation.x -= slam * 0.5; b.legR.rotation.x -= slam * 0.5; b.shinL.rotation.x += slam * 0.95; b.shinR.rotation.x += slam * 0.95; } }
      /* The lamp up in front of you, the other hand on the hip. */
      if (f.trick === 'flash') { aR = lerp(aR, -1.62 + Math.sin(t * 50) * 0.02 * a * (1 - h), a * on); fR = lerp(fR, -0.12, a * on); oR = 0.05; aL = lerp(aL, 0.25, a * on); fL = lerp(fL, -1.5, a * on); oL = 0.75 * a * on + 0.1; bend -= 0.12 * a * on - 0.1 * h * on; nod += 0.05 * a * on; }
      /* Reading from the big one, a finger in the air. Then: go. */
      if (f.trick === 'books') { aL = lerp(aL, -0.95, a * on); fL = lerp(fL, -1.1, a * on); oL = -0.05; aR = lerp(aR, h ? -1.5 : -2.75, a * on); fR = h ? -0.1 : -0.35; oR = h ? 0.1 : -0.2 * a; nod = lerp(nod, h ? -0.1 : 0.25, a * on); bend += 0.25 * h * on; jaw = 0.6 * a * on; }
      /* Down on one knee's height, hands low and wide, and round he goes with his beams. */
      if (f.trick === 'spin') { const go2 = clamp(f.t - q.at, 0, q.till - q.at); aL = lerp(aL, -0.15, a * on); aR = lerp(aR, -0.15, a * on); oL = lerp(0.2, 1.15, a * on); oR = -oL; fL = fR = lerp(-0.4, -0.05, a * on); round = go2 * q.fast; bend = lerp(bend, 0.12, a * on); for (const [leg, shin] of [[b.legL, b.shinL], [b.legR, b.shinR]]) { leg.rotation.x -= 0.45 * a * on; shin.rotation.x += 0.8 * a * on; } }
      /* Head down, one foot scraping, and off. */
      if (f.trick === 'charge') { const wait = f.t < q.at ? a : 0, run2 = f.t >= q.at && f.t < q.till ? 1 : 0; bend += 0.45 * wait + 0.62 * run2; nod -= 0.4 * wait + 0.45 * run2; aL = lerp(aL, 0.5, wait); aR = lerp(aR, 0.5, wait); if (wait) { b.legR.rotation.x += Math.sin(t * 9) * 0.4 * wait; b.shinR.rotation.x += 0.4 * wait; } if (run2) { aL = -1.15; aR = -1.15; fL = fR = -1.1; } }
      if (f.trick === 'leap') {
        const air = clamp((f.t - q.at) / (q.till - q.at), 0, 1), crouch = f.t < q.at ? a : 0, land = f.t >= q.till ? Math.exp(-(f.t - q.till) * 4) : 0, low2 = Math.max(crouch, land), fly = air > 0 && air < 1 ? Math.sin(air * Math.PI) : 0;
        aL = lerp(aL, 0.7, crouch); aR = lerp(aR, 0.7, crouch); aL = aR = lerp(aL, -2.7, fly); aL = aR = lerp(aL, -0.7, land); fL = fR = -0.5; bend += 0.55 * low2 - 0.1 * fly; nod -= 0.5 * low2; jaw = 0.7 * Math.max(fly, land);
        for (const [leg, shin] of [[b.legL, b.shinL], [b.legR, b.shinR]]) { leg.rotation.x += -0.95 * low2 - 0.7 * fly; shin.rotation.x += 1.6 * low2 + 1.2 * fly; }
      }
    } else if (f.state === 'throw' && CS.STANCE[f.trick]) {
      const o = CS.TRICKS[f.trick], q = { bend, twist, nod, jaw, aL, aR, fL, fR, oL, oR }, end = o.till || o.at;
      CS.STANCE[f.trick](q, { f, t, b, o, a: ease(clamp(f.t / o.at, 0, 1)), h: clamp((f.t - o.at) / 0.14, 0, 1), on: 1 - ease(clamp((f.t - end - 0.35) / Math.max(0.1, o.takes - end - 0.35), 0, 1)) });
      ({ bend, twist, nod, jaw, aL, aR, fL, fR, oL, oR } = q);
    } else if (f.state === 'throw') { const k = clamp(f.t / 0.95, 0, 1), h = clamp((f.t - 0.95) / 0.15, 0, 1); aR = lerp(aR, -3, ease(k)) + h * 1.9; twist += -0.5 * k + h * 0.9; bend += -0.2 * k + 0.5 * h; }
    if (f.state === 'roar') { const k = Math.sin(clamp(f.t / 1.6, 0, 1) * Math.PI); bend -= 0.45 * k; nod -= 0.35 * k; aL -= 0.4 * k; aR -= 0.4 * k; oL += 0.9 * k; oR -= 0.9 * k; jaw = 0.8 * k; twist += Math.sin(t * 40) * 0.03 * k; }
    if (f.state === 'rise' && !big && !man) { const k = 1 - clamp(f.t / def.rise, 0, 1); aL = lerp(aL, -2.9, k); aR = lerp(aR, -2.6, k); twist += Math.sin(f.t * 14) * 0.18 * k; bend *= 1 - k * 0.6; }
    if (f.state === 'rise' && big) { const k = f.done ? Math.exp(-(f.t - def.rise * 0.62) * 5) : 0.5; bend += 0.35 * k; b.legL.rotation.x -= 0.6 * k; b.legR.rotation.x -= 0.6 * k; b.shinL.rotation.x += 1.1 * k; b.shinR.rotation.x += 1.1 * k; oL += 0.4 * k; oR -= 0.4 * k; }

    /* The ones in horde.js have ways of their own. */
    const own = CS.GAITS[f.kind], q = own && { bend, twist, tilt, nod, jaw, aL, aR, fL, fR, oL, oR, glow: 1, size: 1, wide: 1, tall: 1, float: 0, legs: 1, still: false };
    if (own) {
      own(q, { f, t, def, seed, swing, go, ph, stride });
      ({ bend, twist, tilt, nod, jaw, aL, aR, fL, fR, oL, oR } = q);
      if (q.still || q.legs < 1) for (const n of ['legL', 'legR', 'shinL', 'shinR']) b[n].rotation.x *= q.still ? 0 : q.legs;
      m.scale.set(body.size * q.size * q.wide, body.size * q.size * q.tall, body.size * q.size * q.wide);
    }

    /* Keep the lower foot on the ground. This also gives the walk its bob. */
    const thigh = big ? 0.48 : 0.44, calf = big ? 0.5 : 0.465, toe = big ? 0.24 : 0.15, joint = big ? 0.02 : 0.03;
    const foot = (leg, shin) => { const a = leg.rotation.x + shin.rotation.x; return -joint - thigh * Math.cos(leg.rotation.x) - calf * Math.cos(a) - (Math.sin(a) > 0 ? toe : -0.05) * Math.sin(a); };
    b.hips.position.y = crawl && f.state === 'throw' ? 0.62 : -Math.min(foot(b.legL, b.shinL), foot(b.legR, b.shinR));
    if (low) b.hips.position.y = lerp(b.hips.position.y, 0.2, low);
    if (own) b.hips.position.y += q.float;
    /* The legs go where you are going, the arms where you aim. */
    const lean = low ? low * (f.lean || 0) : 0;
    twist -= lean * 0.9;
    set(b.hips, 0, lean + round, tilt * 0.5);
    set(b.spine, bend, twist, tilt);
    set(b.head, nod, look - twist * 0.7, -tilt + (f.kind === 'zombie' ? ((f.look % 7) - 3) * 0.05 : 0));
    set(b.jaw, jaw);
    set(b.armL, aL, 0, oL);
    set(b.armR, aR, 0, oR);
    set(b.foreL, fL);
    set(b.foreR, fR);
    body.own.uGlow.value = own ? q.glow : f.kind === 'spitter' && f.state === 'charge' ? 1 + 0.9 * clamp(f.t / def.charge, 0, 1) : f.kind === 'boss' ? 1 + Math.sin(t * 4) * 0.35 + (f.state === 'move' ? 0 : 1) : 1;
    m.rotation.set(0, 0, 0);
    m.position.set(0, 0, 0);
    if (f.act) CS.applyAct(body, f.act);
  };

  /* Falling: away from the shot, then turning to ash that blows off in the wind.
     Returns false once there is nothing left to see.                              */
  CS.poseDead = function (body, d, dt) {
    d.t += dt;
    const b = body.bones, m = body.mesh, own = CS.ENDINGS[d.kind];
    if (own) return own(body, d, dt);
    if (d.kind === 'drone') {
      d.vy = (d.vy || 1.5) - 11 * dt;
      m.position.y += d.vy * dt;
      m.rotation.z += dt * 7 * d.spin;
      m.rotation.x += dt * 4;
      if (d.y + m.position.y < 0.14) { m.position.y = 0.14 - d.y; if (d.vy < -1) { d.vy *= -0.35; d.landed = true; } else d.vy = 0; m.rotation.x *= 0.9; }
      body.own.uGone.value = clamp((d.t - 1.1) / 0.9, 0, 1) * 1.05;
      return d.t < 2.1;
    }
    const big = d.kind === 'brute' || d.kind === 'boss', T1 = big ? 0.85 : 0.55, k = clamp(d.t / T1, 0, 1), fall = k * k;
    const bounce = k >= 1 ? Math.sin(clamp((d.t - T1) / 0.22, 0, 1) * Math.PI) * 0.06 : 0;
    m.rotation.x = d.back * (fall * 1.5 - bounce);
    m.position.y = 0.12 * fall * body.size;
    const go = 1 - Math.exp(-dt * 7);
    b.spine.rotation.x += (-0.15 * -d.back - b.spine.rotation.x) * go;
    b.head.rotation.x += (0.4 * d.back - b.head.rotation.x) * go;
    b.armL.rotation.x += (-0.5 * (1 + d.back) - b.armL.rotation.x) * go;
    b.armR.rotation.x += (-0.4 * (1 + d.back) - b.armR.rotation.x) * go;
    b.armL.rotation.z += (1.1 - b.armL.rotation.z) * go;
    b.armR.rotation.z += (-0.9 - b.armR.rotation.z) * go;
    b.legL.rotation.x += (-0.12 - b.legL.rotation.x) * go;
    b.legR.rotation.x += (0.15 - b.legR.rotation.x) * go;
    b.shinL.rotation.x += (0.3 - b.shinL.rotation.x) * go;
    b.shinR.rotation.x += (0.1 - b.shinR.rotation.x) * go;
    body.own.uGlow.value = Math.max(0, 1 - d.t * 1.6);
    const wait = big ? 1.5 : 1.0, burn = big ? 1.5 : 1.1;
    body.own.uGone.value = clamp((d.t - wait) / burn, 0, 1) * 1.05;
    return d.t < wait + burn;
  };
})();
