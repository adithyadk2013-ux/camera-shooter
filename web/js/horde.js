/* Camera Shooter - the enemies of version 2.8: the exploder, the ghost, the healer and the jelly.
   Built like the others in models.js and crew.js, on the skeleton of a person, and how they move.  */
(function () {
  const CS = window.CS, { clamp, lerp } = CS, on = CS.onBone, { head, hand, legs, torn, BONE } = CS.flesh, rig = 'person', SIDES = [['L', 1], ['R', -1]];

  /* ---------- the exploder: swollen, cracked open, with two tanks on its back ---------- */
  function exploder(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 61 + 17), seed = r() * 20, skin = ['#8d6a52', '#7c6a5c', '#95735a'][look % 3], HOT = '#ff7a1c', strap = { color: '#211a15', rough: 0.8 };
    legs(k, rig, { pants: ['#3a3029', '#2c2f35', '#40372a'][look % 3], skin, seed, rip: 0.7 });
    const cracks = (x, y, z) => { const n = Math.sin(x * 17 + seed) * Math.sin(y * 15 + seed * 2) + Math.sin(z * 19 + x * 8 + y * 6) * 0.45, d = Math.abs(n - 0.42); return d < 0.075 ? { color: HOT, glow: 1.15 } : d < 0.17 ? { color: '#5a2a14', rough: 0.6, glow: 0.25 } : { color: skin, dim: 0.72 + 0.22 * Math.sin(y * 23 + x * 12) }; };
    on(k, rig, 'spine', () => {
      k.loft([[-0.04, 0.17, 0.13], [0.08, 0.2, 0.15], [0.2, 0.215, 0.155], [0.32, 0.21, 0.14], [0.42, 0.185, 0.115], [0.48, 0.12, 0.09], [0.52, 0.07, 0.07]], { seg: 16, square: 2.3, rough: 0.7, paint: torn('#4d3b30', skin, 0.55, seed) });
      k.ball([0.345, 0.32, 0.32], { at: [0, 0.03, 0.05], seg: 24, rows: 18, rough: 0.42, paint: cracks });
      for (const [x, y, z, s] of [[0.17, 0.17, 0.28, 0.05], [-0.2, 0.1, 0.27, 0.06], [0.06, -0.14, 0.33, 0.045], [-0.09, 0.24, 0.27, 0.04], [0.29, -0.02, 0.16, 0.05]]) { k.ball(s, { at: [x, y, z], color: HOT, glow: 1.3, rough: 0.2, seg: 10, rows: 7 }); k.ball([s * 1.3, s * 1.3, s * 0.7], { at: [x * 0.96, y, z - s * 0.45], color: '#5a2a14', rough: 0.5, seg: 9, rows: 5 }); }
      /* Two tanks, strapped on, with a hose to the front and a lamp that blinks. */
      for (const [, d] of SIDES) {
        k.can(0.088, 0.088, 0.4, { at: [d * 0.1, 0.24, -0.29], color: '#b3261e', rough: 0.35, metal: 0.3, wear: 0.35, seg: 14 });
        k.ball([0.088, 0.05, 0.088], { at: [d * 0.1, 0.44, -0.29], color: '#b3261e', rough: 0.35, metal: 0.3, wear: 0.3, seg: 14, rows: 6 });
        k.can(0.09, 0.09, 0.05, { at: [d * 0.1, 0.27, -0.29], color: '#e8b92a', rough: 0.4, seg: 14 });
        k.can(0.02, 0.02, 0.06, { at: [d * 0.1, 0.5, -0.29], color: '#777d80', metal: 0.9, rough: 0.35, seg: 8 });
        k.tube([[d * 0.1, 0.53, -0.29], [d * 0.13, 0.555, -0.2], [d * 0.16, 0.54, -0.1], [d * 0.175, 0.495, 0.0], [d * 0.18, 0.43, 0.09], [d * 0.165, 0.365, 0.17], [d * 0.12, 0.31, 0.25], [d * 0.05, 0.28, 0.285]], [0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.011], { color: '#16181a', rough: 0.5, seg: 7 });
        k.tube([[d * 0.15, 0.47, -0.12], [d * 0.21, 0.44, 0.03], [d * 0.235, 0.36, 0.14], [d * 0.235, 0.24, 0.235], [d * 0.21, 0.12, 0.29], [d * 0.17, 0.0, 0.335]], [0.02, 0.021, 0.021, 0.021, 0.021, 0.02], { ...strap, seg: 6 });
      }
      k.box(0.1, 0.075, 0.05, { at: [0, 0.27, 0.29], rot: [-0.45, 0, 0], color: '#24282b', rough: 0.5, bevel: 0.01 });
      k.ball(0.021, { at: [0.022, 0.285, 0.318], color: '#ff2a1a', glow: 3.4, rough: 0.2, seg: 9, rows: 6 });
      k.box(0.03, 0.014, 0.01, { at: [-0.022, 0.285, 0.317], rot: [-0.45, 0, 0], color: '#ffd23a', glow: 1.4, bevel: 0.002 });
    });
    head(k, rig, { skin, eye: '#ffb03a', glow: 3, jawDrop: 0.5, hair: (q) => { q.ball([0.09, 0.012, 0.1], { at: [0, 0.236, -0.02], color: '#5a2a14', rough: 0.6, seg: 10, rows: 4 }); q.tube([[0.02, 0.24, 0.0], [0.05, 0.2, 0.07], [0.04, 0.16, 0.103]], [0.006, 0.008, 0.003], { color: HOT, glow: 1.9, seg: 5 }); } });
    on(k, rig, 'jaw', () => k.ball([0.03, 0.018, 0.028], { at: [0, 0.01, 0.03], color: HOT, glow: 2.4, rough: 0.2, seg: 8, rows: 6 }));
    for (const [s] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.045, 0.055, 0.06], [0, 0.078, 0.08], [-0.12, 0.072, 0.074], [-0.29, 0.05, 0.052]], { seg: 11, rough: 0.6, paint: cracks }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.051, 0.053], [-0.08, 0.056, 0.058], [-0.26, 0.032, 0.035]], { seg: 10, rough: 0.6, paint: cracks }); hand(k, { skin }); });
    }
    return k;
  }

  /* ---------- the ghost: a torn shroud with nothing underneath ---------- */
  function ghost(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 47 + 5), pale = ['#a9c4d6', '#b8c9cf', '#a3b8d8'][look % 3], deep = '#3d5468', EYE = '#7ff0ff', fold = (base) => (x, y, z) => ({ color: base, dim: 0.72 + 0.26 * Math.sin(Math.atan2(x, z) * 9 + y * 6) - (y < -0.35 ? 0.15 : 0), glow: 0.16 });
    on(k, rig, 'hips', () => {
      /* It narrows to rags that never touch the ground. */
      k.loft([[-0.62, 0.05, 0.05, 0, -0.2], [-0.48, 0.12, 0.1, 0, -0.14], [-0.3, 0.18, 0.15, 0, -0.06], [-0.1, 0.19, 0.15, 0, -0.01], [0.12, 0.165, 0.125]], { seg: 20, rough: 0.9, paint: fold(pale), open: true });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, x = Math.sin(a) * 0.14, z = Math.cos(a) * 0.12 - 0.09, l = 0.16 + r() * 0.26; k.tube([[x, -0.4, z], [x * 1.05, -0.4 - l * 0.5, z - 0.05], [x * 0.8, -0.4 - l, z - 0.13 - r() * 0.08]], [0.035, 0.024, 0.002], { color: pale, dim: 0.8, glow: 0.14, rough: 0.95, seg: 5 }); }
    });
    on(k, rig, 'spine', () => {
      k.loft([[-0.04, 0.165, 0.125], [0.1, 0.16, 0.12], [0.24, 0.185, 0.13], [0.36, 0.205, 0.135], [0.44, 0.17, 0.115, 0, -0.01], [0.52, 0.1, 0.09, 0, -0.01]], { seg: 20, rough: 0.9, paint: fold(pale) });
      for (let i = 0; i < 4; i++) k.tube([[0.03, 0.15 + i * 0.05, 0.134], [0.1, 0.14 + i * 0.05, 0.13], [0.15, 0.155 + i * 0.05, 0.09]], [0.006, 0.008, 0.005], { color: BONE, glow: 0.2, seg: 5 });
    });
    on(k, rig, 'head', () => {
      /* A hood, and a face in the dark of it. */
      k.loft([[-0.12, 0.15, 0.14, 0, -0.03], [0, 0.125, 0.14, 0, -0.02], [0.1, 0.13, 0.15, 0, -0.025], [0.2, 0.115, 0.13, 0, -0.03], [0.28, 0.06, 0.075, 0, -0.05], [0.33, 0.012, 0.016, 0, -0.08]], { seg: 18, rough: 0.9, paint: fold(pale) });
      k.ball([0.09, 0.115, 0.05], { at: [0, 0.1, 0.095], color: '#0c1218', rough: 1, seg: 14, rows: 9 });
      k.loft([[0.02, 0.036, 0.03, 0, 0.1], [0.06, 0.052, 0.04, 0, 0.105], [0.12, 0.062, 0.045, 0, 0.1], [0.17, 0.05, 0.03, 0, 0.095]], { seg: 12, color: deep, rough: 0.7, glow: 0.1 });
      for (const s of [1, -1]) { k.ball([0.021, 0.026, 0.012], { at: [s * 0.03, 0.12, 0.141], color: '#05080b', rough: 1, seg: 9, rows: 6 }); k.ball(0.011, { at: [s * 0.03, 0.119, 0.15], color: EYE, glow: 3.4, rough: 0.2, seg: 8, rows: 6 }); }
    });
    on(k, rig, 'jaw', () => k.ball([0.026, 0.045, 0.014], { at: [0, 0.012, 0.106], color: '#05080b', rough: 1, seg: 10, rows: 7 }));
    for (const [s] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.05, 0.05, 0.055], [0, 0.075, 0.075], [-0.15, 0.066, 0.068], [-0.29, 0.06, 0.066]], { seg: 11, rough: 0.9, paint: fold(pale) }));
      on(k, rig, 'fore' + s, () => {
        k.loft([[0.02, 0.058, 0.062], [-0.1, 0.07, 0.085, 0, -0.01], [-0.2, 0.08, 0.12, 0, -0.03]], { seg: 11, open: true, rough: 0.9, paint: fold(pale) });
        for (let i = 0; i < 4; i++) k.tube([[(i - 1.5) * 0.035, -0.18, -0.09], [(i - 1.5) * 0.04, -0.3, -0.1 - r() * 0.05], [(i - 1.5) * 0.03, -0.38 - r() * 0.08, -0.08]], [0.02, 0.013, 0.001], { color: pale, dim: 0.75, glow: 0.12, seg: 4 });
        k.loft([[-0.1, 0.02, 0.022], [-0.27, 0.016, 0.018]], { seg: 7, color: BONE, glow: 0.15 });
        hand(k, { skin: '#c9d6d2', claw: true, reach: 1.5 });
      });
    }
    return k;
  }

  /* ---------- the healer: a doctor who went on working ---------- */
  function medic(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 83 + 29), seed = r() * 20, skin = ['#8b9a72', '#7f8f80', '#96a07e'][look % 3], coat = '#d8d9d0', GREEN = '#38ff8a', dirt = (x, y, z) => { const n = Math.sin(x * 21 + seed) * Math.sin(y * 17 + seed * 1.6) * Math.sin(z * 19 + seed); return n > 0.42 ? { color: '#7e8468', rough: 0.8 } : { color: coat, dim: 0.86 + 0.1 * Math.sin(y * 33 + x * 8) }; };
    const cross = (s, at, rot, g = 1.8) => { k.box(s, s * 0.32, 0.012, { at, rot, color: GREEN, glow: g, bevel: 0.003 }); k.box(s * 0.32, s, 0.012, { at, rot, color: GREEN, glow: g, bevel: 0.003 }); };
    legs(k, rig, { pants: '#46655c', skin, seed, rip: 0.3, shoe: '#d5d5cc' });
    on(k, rig, 'hips', () => {
      /* The coat hangs open at the front. */
      const n = 15, p = [], t = [];
      for (let i = 0; i <= n; i++) { const a = 0.42 + (i / n) * (6.283 - 0.84), c = Math.cos(a), s = Math.sin(a), low = -0.42 - r() * 0.08; p.push(s * 0.175, 0.12, c * 0.13, s * 0.215, -0.14, c * 0.165, s * 0.255, low, c * 0.2); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; t.push(a, a + 1, b + 1, a, b + 1, b, a, b + 1, a + 1, a, b, b + 1); }
      k.flat(p, t, { color: coat, dim: 0.88, rough: 0.9 });
    });
    on(k, rig, 'spine', () => {
      k.loft([[-0.05, 0.172, 0.13], [0.08, 0.17, 0.125], [0.2, 0.185, 0.132], [0.32, 0.206, 0.136], [0.42, 0.198, 0.118, 0, -0.006], [0.48, 0.125, 0.09], [0.52, 0.07, 0.07]], { seg: 18, square: 2.4, rough: 0.88, paint: dirt });
      k.slab([[-0.045, 0.02], [0.045, 0.02], [0.08, 0.44], [-0.08, 0.44]], 0.01, { at: [0, 0, 0.13], rot: [-0.03, 0, 0], color: '#5f8f80', rough: 0.85, bevel: 0.003 });
      cross(0.12, [0.1, 0.3, 0.142], [0, 0.3, 0]);
      cross(0.2, [0, 0.28, -0.142], [0, 0, 0], 1.4);
      /* What it heals with. */
      k.can(0.066, 0.066, 0.28, { at: [0, 0.14, -0.2], color: GREEN, glow: 1.5, rough: 0.1, seg: 14 });
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; k.can(0.007, 0.007, 0.29, { at: [Math.sin(a) * 0.072, 0.14, -0.2 + Math.cos(a) * 0.072], color: '#9aa2a4', metal: 0.9, rough: 0.3, seg: 5 }); }
      for (const y of [0.0, 0.29]) k.can(0.077, 0.077, 0.04, { at: [0, y, -0.2], color: '#9aa2a4', metal: 0.9, rough: 0.3, seg: 14 });
      k.tube([[0, 0.31, -0.2], [-0.2, 0.42, -0.14], [-0.27, 0.3, 0.02]], [0.012, 0.013, 0.012], { color: GREEN, glow: 0.8, seg: 6 });
      k.tube([[0.07, 0.47, 0.08], [0.09, 0.36, 0.15], [0, 0.26, 0.16], [-0.09, 0.36, 0.15], [-0.07, 0.47, 0.08]], [0.008, 0.008, 0.008, 0.008, 0.008], { color: '#1c1f21', rough: 0.5, seg: 6 });
      k.can(0.022, 0.022, 0.014, { at: [0, 0.25, 0.168], rot: [Math.PI / 2, 0, 0], color: '#b9c0c2', metal: 0.9, rough: 0.25, seg: 10 });
    });
    head(k, rig, { skin, eye: '#8affc0', glow: 2.8, jawDrop: 0.15, hair: (q) => {
      /* A cap with a cross, and a mask that hangs off one ear. */
      q.loft([[0.165, 0.092, 0.112, 0, -0.006], [0.2, 0.1, 0.12, 0, -0.012], [0.255, 0.092, 0.108, 0, -0.02], [0.28, 0.04, 0.05, 0, -0.02]], { seg: 16, color: '#5f8f80', rough: 0.9 });
      q.box(0.052, 0.017, 0.01, { at: [0, 0.215, 0.108], color: GREEN, glow: 1.6, bevel: 0.002 }); q.box(0.017, 0.052, 0.01, { at: [0, 0.215, 0.108], color: GREEN, glow: 1.6, bevel: 0.002 });
      q.loft([[0.025, 0.06, 0.062, 0, 0.02], [0.06, 0.074, 0.085, 0, 0.02], [0.095, 0.082, 0.098, 0, 0.012]], { seg: 14, open: true, color: '#c4d4cd', rough: 0.9 });
      for (const s of [1, -1]) q.tube([[s * 0.075, 0.09, 0.05], [s * 0.088, 0.11, 0]], [0.004, 0.004], { color: '#c4d4cd', seg: 4 });
    } });
    for (const [s, d] of SIDES) {
      on(k, rig, 'arm' + s, () => { k.loft([[0.045, 0.054, 0.06], [0, 0.074, 0.076], [-0.12, 0.066, 0.068], [-0.29, 0.056, 0.058]], { seg: 12, rough: 0.88, paint: dirt }); if (d > 0) cross(0.07, [0.075, -0.08, 0], [0, Math.PI / 2, 0]); });
      on(k, rig, 'fore' + s, () => {
        k.loft([[0.02, 0.056, 0.058], [-0.1, 0.055, 0.057], [-0.18, 0.058, 0.06]], { seg: 11, open: true, rough: 0.88, paint: dirt });
        k.loft([[-0.12, 0.036, 0.038], [-0.27, 0.03, 0.033]], { seg: 9, color: '#7fb8a4', rough: 0.4 });
        hand(k, { skin: '#7fb8a4' });
        if (d < 0) {
          /* A syringe as long as your arm. */
          k.can(0.027, 0.027, 0.16, { at: [0, -0.31, 0.18], rot: [Math.PI / 2, 0, 0], color: GREEN, glow: 1.6, rough: 0.1, seg: 12 });
          for (const z of [0.09, 0.265]) k.can(0.032, 0.032, 0.02, { at: [0, -0.31, z], rot: [Math.PI / 2, 0, 0], color: '#dfe9e5', rough: 0.2, seg: 12 });
          k.can(0.0035, 0.0025, 0.16, { at: [0, -0.31, 0.34], rot: [Math.PI / 2, 0, 0], color: '#c9d0d2', metal: 0.95, rough: 0.2, seg: 6 });
          k.can(0.008, 0.008, 0.12, { at: [0, -0.31, 0.02], rot: [Math.PI / 2, 0, 0], color: '#8b9294', metal: 0.8, rough: 0.3, seg: 7 });
          k.can(0.03, 0.03, 0.012, { at: [0, -0.31, -0.04], rot: [Math.PI / 2, 0, 0], color: '#8b9294', metal: 0.8, rough: 0.3, seg: 10 });
        }
      });
    }
    return k;
  }

  /* ---------- the jelly: a lump that swallowed a few things ---------- */
  const JAM = [['#3fcf6a', '#9dffb0', '#1b7a3c'], ['#e2549a', '#ffb0d8', '#8f2259'], ['#3aa4e0', '#a6e4ff', '#1b5a94']];
  function jelly(look) {
    const k = new CS.Sculpt(), [body, lit, dark] = JAM[look % 3], r = CS.random((look % 3) * 19 + 7), seed = r() * 20;
    /* Light inside, darker at the bottom, with bubbles. */
    const wob = (x, y, z) => { const n = Math.sin(x * 15 + seed) * Math.sin(y * 13 + seed * 2) * Math.sin(z * 14 + seed * 0.7); return { color: n > 0.55 ? lit : body, dim: 0.62 + clamp(y + 0.35, 0, 0.7) * 0.4 + n * 0.22, glow: 0.16 + Math.max(0, n) * 0.2, rough: 0.07 }; };
    for (const [s, d] of SIDES) {
      on(k, rig, 'leg' + s, () => k.loft([[0.05, 0.12, 0.13], [-0.15, 0.13, 0.14, d * 0.02], [-0.4, 0.1, 0.11, d * 0.03]], { seg: 14, paint: wob }));
      on(k, rig, 'shin' + s, () => { k.loft([[0.04, 0.1, 0.11, d * 0.03], [-0.2, 0.11, 0.12, d * 0.04], [-0.38, 0.13, 0.16, d * 0.05, 0.03], [-0.46, 0.15, 0.19, d * 0.05, 0.04], [-0.475, 0.12, 0.15, d * 0.05, 0.04]], { seg: 14, paint: wob }); });
    }
    on(k, rig, 'hips', () => k.ball([0.45, 0.36, 0.42], { at: [0, -0.1, 0], seg: 26, rows: 18, paint: wob }));
    on(k, rig, 'spine', () => {
      k.ball([0.4, 0.4, 0.37], { at: [0, 0.12, 0.01], seg: 26, rows: 18, paint: wob });
      /* What is left of somebody's lunch. */
      k.tube([[-0.2, 0.05, 0.33], [-0.08, 0.02, 0.385], [0.02, 0.06, 0.38]], [0.018, 0.014, 0.018], { color: BONE, rough: 0.4, seg: 6 });
      for (const [x, y, z] of [[-0.21, 0.065, 0.325], [-0.205, 0.03, 0.33], [0.03, 0.08, 0.378], [0.03, 0.045, 0.38]]) k.ball(0.022, { at: [x, y, z], color: BONE, rough: 0.4, seg: 7, rows: 5 });
      k.can(0.1, 0.1, 0.022, { at: [0.25, 0.0, 0.27], rot: [1.2, 0.3, 0.7], color: '#d6d23a', metal: 0.4, rough: 0.5, wear: 0.4, seg: 14 });
      for (let i = 0; i < 9; i++) { const a = r() * 6.28, h = r() * 0.42 - 0.12, w = Math.sqrt(Math.max(0, 1 - ((h - 0.12) / 0.4) ** 2)); k.ball(0.022 + r() * 0.03, { at: [Math.sin(a) * 0.395 * w, h, Math.cos(a) * 0.365 * w], color: lit, glow: 1.1, rough: 0.05, seg: 9, rows: 6 }); }
    });
    on(k, rig, 'head', () => {
      /* The face looks out of the top. */
      k.ball([0.23, 0.2, 0.21], { at: [0, -0.02, 0.1], seg: 20, rows: 14, paint: wob });
      for (const s of [1, -1]) {
        k.ball([0.062, 0.072, 0.045], { at: [s * 0.082, 0.045, 0.27], color: '#f4f7ea', rough: 0.12, seg: 14, rows: 10, glow: 0.12 });
        k.ball([0.026, 0.034, 0.02], { at: [s * 0.074, 0.038, 0.307], color: '#101312', rough: 0.08, seg: 10, rows: 7 });
        k.ball(0.009, { at: [s * 0.082, 0.056, 0.323], color: '#ffffff', glow: 1.2, seg: 6, rows: 4 });
        k.box(0.1, 0.026, 0.05, { at: [s * 0.086, 0.118, 0.255], rot: [0.2, 0, s * 0.35], color: dark, rough: 0.12, bevel: 0.012 });
      }
      k.loft([[0.2, 0.02, 0.02, 0, 0.1], [0.28, 0.012, 0.012, 0.02, 0.09], [0.33, 0.024, 0.024, 0.03, 0.08], [0.36, 0.008, 0.008, 0.03, 0.08]], { seg: 9, color: lit, glow: 0.6, rough: 0.08 });
    });
    on(k, rig, 'jaw', () => { k.ball([0.125, 0.055, 0.05], { at: [0, -0.115, 0.262], color: '#10201a', rough: 0.2, seg: 16, rows: 9 }); for (let i = -2; i <= 2; i++) k.loft([[0, 0.014, 0.01], [-0.036, 0.002, 0.002]], { at: [i * 0.042, -0.082, 0.306 - Math.abs(i) * 0.014], color: '#f0ecd2', rough: 0.3, seg: 5 }); });
    for (const [s, d] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.06, 0.09, 0.09, d * 0.1], [-0.05, 0.1, 0.1, d * 0.15], [-0.29, 0.075, 0.078, d * 0.15]], { seg: 13, paint: wob }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.03, 0.074, 0.076, d * 0.15], [-0.16, 0.075, 0.078, d * 0.14], [-0.3, 0.1, 0.1, d * 0.13], [-0.38, 0.06, 0.06, d * 0.13]], { seg: 13, paint: wob }); for (const x of [-0.05, 0, 0.05]) k.ball([0.028, 0.05, 0.03], { at: [d * 0.13 + x, -0.385, 0.03], paint: wob, seg: 8, rows: 6 }); });
    }
    return k;
  }

  Object.assign(CS.CREW, { exploder, ghost, medic, splitter: jelly, mini: jelly });

  /* ================= how they move =================
     Each may change what CS.pose in models.js worked out so far. q holds the angles, b the bones, m the whole model. */
  const ease = (t) => t * t * (3 - 2 * t);
  CS.GAITS = {
    exploder(q, { f, t, def, seed, swing, go }) {
      const k = f.state === 'charge' ? clamp(f.t / def.charge, 0, 1) : 0;
      q.bend = 0.16 - 0.3 * k; q.nod = -0.1 - 0.35 * k; q.jaw = 0.4 + 0.5 * k;
      q.aL = -0.55 + swing * 0.55 * go; q.aR = -0.55 - swing * 0.55 * go; q.fL = q.fR = -0.75; q.oL = 0.42 + 0.9 * k; q.oR = -q.oL;
      if (k) { q.aL = lerp(q.aL, -0.5, k); q.aR = lerp(q.aR, -0.5, k); q.twist += Math.sin(t * 70) * 0.05 * k; }
      /* It swells, and the cracks light up faster and faster. */
      const beat = k ? 0.5 + 0.5 * Math.sin(k * k * 34) : 0;
      q.glow = 1 + Math.sin(t * 3 + seed) * 0.25 + k * (1.2 + 2.6 * beat); q.size = 1 + k * 0.1 + beat * 0.045;
    },
    ghost(q, { f, t, seed }) {
      q.float = 0.1 + Math.sin(t * 1.7 + seed) * 0.05; q.still = true;
      q.bend = 0.34; q.nod = -0.3 + Math.sin(t * 1.1 + seed) * 0.08; q.tilt = Math.sin(t * 1.2 + seed) * 0.1; q.jaw = 0.25 + Math.max(0, Math.sin(t * 0.9 + seed)) * 0.5;
      if (f.state === 'attack') return;
      q.aL = -1.25 + Math.sin(t * 1.4 + seed) * 0.16; q.aR = -1.1 + Math.sin(t * 1.2 + seed + 2) * 0.18; q.fL = q.fR = -0.35 + Math.sin(t * 2.1 + seed) * 0.12;
    },
    medic(q, { f, t, def }) {
      const k = f.state === 'charge' ? ease(clamp(f.t / def.charge, 0, 1)) : 0;
      if (!k) { if (f.state === 'move') { q.aR = -0.7; q.fR = -0.9; } return; }
      q.aL = lerp(q.aL, -2.8, k); q.aR = lerp(q.aR, -2.7, k); q.fL = q.fR = -0.2; q.oL = 0.35 * k; q.oR = -q.oL; q.bend = lerp(q.bend, -0.12, k); q.nod = lerp(q.nod, -0.35, k);
      q.glow = 1 + k * (1.6 + Math.sin(t * 26) * 0.6);
    },
    /* A walk like a pudding. */
    splitter(q, { f, t, seed, ph, go, stride }) {
      q.bend = 0.05; q.nod = 0; q.tilt = Math.sin(ph) * 0.1 * go; q.legs = 0.55;
      if (f.state !== 'attack') { q.aL = -0.5 + Math.sin(ph) * 0.3 * go; q.aR = -0.5 - Math.sin(ph) * 0.3 * go; q.fL = q.fR = -0.5; q.oL = 0.35; q.oR = -0.35; }
      const hit = f.flash > 0 ? 1 : 0, w = Math.sin(ph * 2) * 0.055 * go + Math.sin(t * 2.4 + seed) * 0.02 + hit * 0.06;
      q.wide = 1 + w; q.tall = 1 - w * 1.1; q.jaw = 0.12 + (f.state === 'attack' ? 0.4 : Math.max(0, Math.sin(t * 1.9 + seed)) * 0.16); q.glow = 1 + Math.sin(t * 2.2 + seed) * 0.2;
    },
  };
  CS.GAITS.mini = CS.GAITS.splitter;

  /* How they go. Returns false once there is nothing left to see, true while there is, and nothing at all for the ones that simply fall over. */
  CS.ENDINGS = {
    /* Up and away. */
    ghost(body, d, dt) { const k = clamp(d.t / 0.9, 0, 1), m = body.mesh; m.position.y += dt * 1.5; m.rotation.y += dt * 5 * d.spin; m.scale.setScalar(body.size * (1 - k * 0.35)); m.material.opacity = 0.75 * (1 - k); body.own.uGlow.value = 1 + 2 * (1 - k); return d.t < 0.9; },
    splitter(body, d) { const k = ease(clamp(d.t / 0.32, 0, 1)), m = body.mesh; m.scale.set(body.size * (1 + k * 0.75), body.size * (1 - k * 0.88), body.size * (1 + k * 0.75)); body.own.uGone.value = clamp((d.t - 0.4) / 0.55, 0, 1) * 1.05; return d.t < 0.95; },
  };
  CS.ENDINGS.mini = CS.ENDINGS.splitter;
})();
