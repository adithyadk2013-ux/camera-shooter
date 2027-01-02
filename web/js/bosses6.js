/* Camera Shooter - the big ones of the places in lands4.js: King Bonesaurus of the museum, Old Molehead of the gold mine and
   Mega Glitch of the pixel world, and how their tricks look. The same places to hit as the others. The rules are in alive.js. */
(function () {
  const CS = window.CS, { clamp, lerp } = CS, { build, core, SIDES } = CS.bigKit, { cloth } = CS.yard, TAU = Math.PI * 2, { sin, cos, abs, PI, max, min, floor } = Math, rand = (a, b) => a + Math.random() * (b - a);
  const GOLD = { color: '#e0ac3a', rough: 0.25, metal: 0.95, wear: 0.1 }, INK = { color: '#15161a', rough: 0.3 }, IRON = { color: '#4a4f56', rough: 0.45, metal: 0.8, wear: 0.4 }, X90 = [PI / 2, 0, 0], Z90 = [0, 0, PI / 2];
  const BONE = { color: '#eadfbf', rough: 0.55, paint: (x, y, z) => ({ dim: 0.86 + 0.16 * sin(x * 31 + y * 17) * sin(z * 27 + y * 9) }) };
  const bone = (k, a, b, r, more) => { const m = a.map((v, i) => (v + b[i]) / 2); k.tube([a, a.map((v, i) => v + (m[i] - v) * 0.3), m, b.map((v, i) => v + (m[i] - v) * 0.3), b], [r * 1.5, r * 1.05, r * 0.8, r * 1.05, r * 1.5], { ...BONE, seg: 9, ...more }); };
  const vertebra = (k, at, r, rot = [0, 0, 0], up = 1) => k.place({ at, rot }, () => { k.ball([r, r * 0.8, r], { ...BONE, seg: 10, rows: 7 }); k.loft([[0, r * 0.4, r * 0.35], [r * 1.5 * up, r * 0.12, r * 0.16]], { at: [0, 0, -r * 0.5], rot: [-PI / 2 - 0.3, 0, 0], seg: 6, ...BONE }); for (const s of [1, -1]) k.box(r * 1.2, r * 0.34, r * 0.5, { at: [s * r * 1.05, 0, -r * 0.1], rot: [0, s * 0.3, 0], bevel: r * 0.1, ...BONE }); });

  /* ---------- King Bonesaurus of the museum ---------- */
  function bonesaurus() {
    const { k, part } = build({ bare: true, main: BONE }), red = { color: '#8a1426', rough: 0.9 }, fur = { color: '#f2eee4', rough: 1, paint: (x, y, z) => (sin(x * 46 + y * 11) * sin(z * 41 + y * 37) > 0.72 ? { color: '#1a1618' } : {}) };
    part('hips', () => {
      vertebra(k, [0, 0.06, -0.12], 0.1); for (const s of [1, -1]) { k.ball([0.16, 0.2, 0.09], { at: [s * 0.17, 0.02, -0.06], rot: [0.2, s * 0.5, s * 0.25], ...BONE, seg: 14, rows: 9 }); k.ball([0.07, 0.1, 0.05], { at: [s * 0.17, 0.0, 0.01], rot: [0.2, s * 0.5, 0], ...INK, seg: 10, rows: 7 }); k.ball(0.085, { at: [s * 0.24, 0, 0], ...BONE, seg: 12, rows: 8 }); } k.box(0.24, 0.1, 0.12, { at: [0, -0.06, 0.06], bevel: 0.04, ...BONE });
      /* A long tail: that is how you know what he was. */
      for (let i = 0; i < 11; i++) { const t = i / 10; vertebra(k, [sin(t * 2.2) * 0.1, 0.02 - sin(t * 1.9) * 0.42 + t * t * 0.3, -0.24 - t * 1.05], 0.082 - t * 0.06, [-0.6 + t * 1.1, 0, 0]); }
    });
    part('spine', () => {
      for (let i = 0; i < 7; i++) vertebra(k, [0, 0.06 + i * 0.115, -0.15 + sin(i * 0.5) * 0.035], 0.078); k.box(0.1, 0.44, 0.05, { at: [0, 0.48, 0.29], rot: [0.1, 0, 0], bevel: 0.025, ...BONE });
      for (let i = 0; i < 6; i++) { const y = 0.7 - i * 0.1, w = 0.34 + sin((i + 1) * 0.55) * 0.12, d = 0.28 + sin((i + 0.6) * 0.6) * 0.07, end = i < 4 ? [0.04, y - 0.05, d + 0.01] : [0.2, y - 0.1, d - 0.03]; for (const s of [1, -1]) k.tube([[s * 0.05, y, -0.13], [s * w * 0.8, y + 0.02, -0.08], [s * w, y - 0.04, 0.08], [s * w * 0.72, y - 0.07, d * 0.86], [s * end[0], end[1], end[2]]], [0.036, 0.04, 0.038, 0.034, 0.028], { ...BONE, seg: 8 }); }
      core(k, '#7fd8ff', GOLD, 0.15);
      for (const s of [1, -1]) { bone(k, [0, 0.79, 0.14], [s * 0.44, 0.76, 0.02], 0.045); k.slab([[0, 0], [s * 0.24, 0.05], [s * 0.1, -0.3]].slice()[s > 0 ? 'reverse' : 'slice'](), 0.035, { at: [s * 0.16, 0.72, -0.19], bevel: 0.01, ...BONE }); k.ball(0.1, { at: [s * 0.46, 0.72, 0], ...BONE, seg: 12, rows: 8 }); }
      /* A king's coat, and the white collar with black spots that every king has. */
      cloth(k, 20, 9, (u, v) => { const a = PI + (u - 0.5) * (2.5 - v * 0.5), R = 0.44 + v * 0.2 + 0.03 * sin(u * 34) * v; return [sin(a) * R, 0.82 - v * (1.5 + 0.1 * sin(u * 21)), cos(a) * R * 0.72 - 0.08 - v * 0.14]; }, { ...red, paint: (x, y) => ({ color: y < -0.58 ? '#d9a640' : '#8a1426', dim: 0.86 + 0.16 * sin(x * 21) }) });
      k.tube(Array.from({ length: 15 }, (_, i) => { const a = PI + (i / 14 - 0.5) * 4.6; return [sin(a) * 0.43, 0.84 - 0.06 * cos(a), cos(a) * 0.26 - 0.02]; }), [0.05, ...Array(13).fill(0.095), 0.05], { ...fur, seg: 11 }); for (const s of [1, -1]) k.ball(0.05, { at: [s * 0.33, 0.8, 0.18], ...GOLD, seg: 12, rows: 8 });
      for (let i = 0; i < 9; i++) { const a = -0.9 + (i / 8) * 1.8; k.ball([0.024, 0.024, 0.014], { at: [sin(a) * 0.3, 0.68 - cos(a) * 0.12, 0.2 + cos(a) * 0.1], ...GOLD, seg: 8, rows: 6 }); }
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      for (let i = 0; i < 2; i++) vertebra(k, [0, -0.13 + i * 0.07, -0.05], 0.05); k.loft([[-0.1, 0.07, 0.07], [-0.02, 0.115, 0.11], [0.1, 0.11, 0.1], [0.2, 0.082, 0.07], [0.34, 0.07, 0.058], [0.42, 0.04, 0.035]], { at: [0, 0.09, -0.02], rot: X90, seg: 16, square: 2.7, ...BONE });
      for (const s of [1, -1]) { k.ball([0.034, 0.04, 0.046], { at: [s * 0.099, 0.118, 0.07], ...INK, seg: 11, rows: 8 }); k.ball([0.018, 0.02, 0.02], { at: [s * 0.118, 0.118, 0.078], color: '#7fd8ff', glow: 3.2, seg: 9, rows: 6 }); k.ball([0.016, 0.03, 0.05], { at: [s * 0.088, 0.086, 0.19], ...INK, seg: 9, rows: 6 }); k.ball([0.011, 0.014, 0.02], { at: [s * 0.05, 0.13, 0.36], ...INK, seg: 7, rows: 5 }); k.tube([[s * 0.12, 0.166, 0.03], [s * 0.112, 0.185, 0.1], [s * 0.08, 0.158, 0.17]], [0.018, 0.026, 0.014], { ...BONE, seg: 8 }); for (let i = 0; i < 8; i++) k.loft([[0, 0.0125 - i * 0.0004, 0.011], [-0.052 - 0.018 * abs(sin(i * 2.2)), 0.0015, 0.0015]], { at: [s * (0.078 - i * 0.0045), 0.03, 0.1 + i * 0.038], rot: [0.12, 0, 0], seg: 6, color: '#fffaf0', rough: 0.25 }); }
      /* The crown sits a little to one side. Nobody dares to say so. */
      k.place({ at: [0.01, 0.195, -0.01], rot: [-0.12, 0, -0.14] }, () => { k.loft([[0, 0.088, 0.088], [0.045, 0.094, 0.094]], { seg: 20, ...GOLD }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.loft([[0.04, 0.03, 0.01], [0.085, 0.016, 0.008], [0.13, 0.002, 0.002]], { at: [sin(a) * 0.088, 0, cos(a) * 0.088], rot: [0, a, 0], seg: 6, ...GOLD }); k.ball(0.013, { at: [sin(a) * 0.09, 0.136, cos(a) * 0.09], ...GOLD, seg: 8, rows: 6 }); k.ball([0.012, 0.012, 0.007], { at: [sin(a) * 0.096, 0.024, cos(a) * 0.096], color: i % 2 ? '#ff3a5a' : '#4aa0ff', glow: 1, seg: 7, rows: 5 }); } k.ball([0.08, 0.06, 0.08], { at: [0, 0.04, 0], ...red, seg: 14, rows: 8 }); });
    }));
    part('jaw', () => { for (const s of [1, -1]) { k.tube([[s * 0.13, 0.05, -0.02], [s * 0.12, -0.03, 0.12], [s * 0.095, -0.03, 0.34], [s * 0.03, -0.01, 0.48]], [0.03, 0.036, 0.03, 0.022], { ...BONE, seg: 9 }); for (let i = 0; i < 7; i++) k.loft([[0, 0.014, 0.012], [0.05 + 0.012 * abs(sin(i * 1.7)), 0.002, 0.002]], { at: [s * (0.108 - i * 0.008), -0.005, 0.14 + i * 0.048], rot: [-0.1, 0, 0], seg: 6, color: '#fffaf0', rough: 0.25 }); } k.ball([0.04, 0.026, 0.04], { at: [0, -0.015, 0.47], ...BONE, seg: 10, rows: 7 }); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { k.ball(0.095, { at: [0, 0.02, 0], ...BONE, seg: 12, rows: 8 }); bone(k, [0, 0, 0], [d * 0.06, -0.52, 0], 0.062); k.loft([[0.04, 0.2, 0.19], [-0.06, 0.21, 0.2], [-0.12, 0.17, 0.17]], { at: [d * 0.02, 0.04, 0], seg: 18, open: true, ...fur }); });
      part('fore' + s, () => { k.ball(0.075, { ...BONE, seg: 12, rows: 8 }); bone(k, [0.035, 0, 0.0], [0.03, -0.44, 0.02], 0.038); bone(k, [-0.035, 0, 0.02], [-0.03, -0.44, 0.0], 0.034); k.loft([[-0.42, 0.075, 0.07], [-0.36, 0.085, 0.08]], { seg: 16, ...GOLD }); k.box(0.16, 0.13, 0.08, { at: [0, -0.49, 0.02], bevel: 0.03, ...BONE }); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.06; bone(k, [x, -0.54, 0.02], [x * 1.5, -0.66, 0.06], 0.022); k.loft([[0, 0.022, 0.024], [0.07, 0.016, 0.016, 0, 0.015], [0.15, 0.002, 0.002, 0, 0.06]], { at: [x * 1.5, -0.66, 0.06], rot: [PI, 0, 0], seg: 7, ...INK }); } });
      part('leg' + s, () => { k.ball(0.085, { ...BONE, seg: 12, rows: 8 }); bone(k, [0, 0, 0], [0, -0.48, 0.01], 0.074); }); part('shin' + s, () => { k.ball([0.085, 0.09, 0.08], { at: [0, 0, 0.02], ...BONE, seg: 12, rows: 8 }); bone(k, [0.03, 0, 0], [0.02, -0.4, -0.02], 0.05); bone(k, [-0.04, -0.02, -0.02], [-0.03, -0.4, -0.02], 0.03); k.box(0.14, 0.1, 0.16, { at: [0, -0.43, -0.01], bevel: 0.04, ...BONE }); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.085; bone(k, [x * 0.5, -0.46, 0.06], [x * 1.4, -0.48, 0.24 - abs(i - 1) * 0.03], 0.032); k.loft([[0, 0.026, 0.026], [0.12, 0.003, 0.003, 0, 0.03]], { at: [x * 1.45, -0.475, 0.25 - abs(i - 1) * 0.03], rot: [PI / 2 + 0.2, 0, 0], seg: 7, ...INK }); } });
    }
    /* A bone as long as you are. */
    part('foreR', () => k.place({ at: [0, -0.56, 0.06], rot: [PI / 2 - 0.2, 0, 0] }, () => { bone(k, [0, -0.35, 0], [0, 0.75, 0], 0.055); for (const y of [-0.4, 0.8]) for (const s of [1, -1]) k.ball(0.085, { at: [s * 0.06, y, 0], ...BONE, seg: 12, rows: 9 }); k.can(0.07, 0.07, 0.05, { at: [0, 0.5, 0], seg: 14, ...GOLD }); }));
    return k;
  }

  /* ---------- Old Molehead of the gold mine ---------- */
  function molehead() {
    const r = CS.random(11), fur = { color: '#4a3b34', rough: 1, paint: (x, y, z) => ({ dim: 0.78 + 0.3 * abs(sin(x * 41 + y * 17) * sin(z * 37 - y * 23)) }) }, pink = { color: '#e08a8a', rough: 0.5 }, blue = { color: '#3a5578', rough: 0.95, paint: (x, y, z) => ({ dim: 0.82 + 0.2 * sin(x * 90) * sin(y * 90) + (abs(sin(x * 7 + z * 5)) < 0.08 ? 0.15 : 0) }) }, claw = { color: '#f0e6cf', rough: 0.3 }, hat = { color: '#e8a51e', rough: 0.35, wear: 0.35 }, leather = { color: '#5f3a1e', rough: 0.7 };
    const { k, part } = build({ main: fur, low: blue, foot: { color: '#3a2a1e', rough: 0.6 }, hands: false, seg: 20, wide: 1.16, thick: 1.12 });
    const tuft = (x, y, z, a, len, w) => k.tube([[x, y + 0.02, z], [x + sin(a) * 0.05, y - len * 0.5, z + cos(a) * 0.05], [x + sin(a) * 0.04, y - len, z + cos(a) * 0.04]], [w, w * 0.8, 0.003], { ...fur, dim: 0.8 + r() * 0.5, seg: 4 });
    part('hips', () => { k.loft([[0.06, 0.41, 0.315], [0.15, 0.42, 0.33]], { seg: 20, square: 2.3, ...leather }); k.box(0.17, 0.13, 0.04, { at: [0, 0.105, 0.33], bevel: 0.02, ...GOLD }); /* A lamp, dynamite and a rope at his belt. */ k.place({ at: [0.4, -0.06, 0.12] }, () => { k.can(0.07, 0.07, 0.03, { at: [0, -0.1, 0], seg: 12, ...IRON }); k.can(0.055, 0.055, 0.14, { at: [0, -0.02, 0], seg: 12, color: '#ffb52e', glow: 1.9 }); k.can(0.04, 0.07, 0.05, { at: [0, 0.075, 0], seg: 12, ...IRON }); k.tube([[-0.06, 0.06, 0], [0, 0.17, 0], [0.06, 0.06, 0]], 0.008, { ...IRON, seg: 5 }); }); for (let i = 0; i < 3; i++) { k.can(0.032, 0.032, 0.2, { at: [-0.36 - i * 0.02, -0.04, 0.14 - i * 0.065], seg: 10, color: '#c8322a', rough: 0.6 }); k.tube([[-0.36 - i * 0.02, 0.06, 0.14 - i * 0.065], [-0.37, 0.11, 0.15 - i * 0.06]], 0.006, { ...INK, seg: 4 }); } });
    part('spine', () => {
      /* Overalls with a bib, and a belly that has seen many breakfasts. */
      k.loft([[-0.02, 0.38, 0.3, 0, 0.05], [0.14, 0.45, 0.4, 0, 0.08], [0.3, 0.46, 0.42, 0, 0.07], [0.42, 0.42, 0.36, 0, 0.06]], { seg: 22, square: 2.3, ...blue }); k.slab([[-0.24, 0.66], [-0.26, 0.28], [0.26, 0.28], [0.24, 0.66]].reverse(), 0.05, { at: [0, 0, 0.385], rot: [-0.14, 0, 0], bevel: 0.015, ...blue });
      core(k, '#ffb52e', { ...IRON }, 0.15); for (const s of [1, -1]) { k.tube([[s * 0.2, 0.62, 0.34], [s * 0.3, 0.8, 0.16], [s * 0.28, 0.82, -0.08], [s * 0.2, 0.5, -0.36]], 0.035, { ...blue, seg: 7 }); k.can(0.032, 0.032, 0.02, { at: [s * 0.2, 0.62, 0.375], rot: X90, seg: 14, ...GOLD }); }
      for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, y = 0.72 - (i % 3) * 0.1; tuft(sin(a) * (0.5 + (i % 3) * 0.05), y, cos(a) * (0.3 + (i % 3) * 0.03), a, 0.16, 0.04); }
      /* His pickaxe, and a sack full of gold. */
      k.place({ at: [-0.06, 0.5, -0.43], rot: [0, 0, 0.7] }, () => { k.can(0.028, 0.032, 1.25, { seg: 9, color: '#8a5a2e', rough: 0.8 }); k.tube([[-0.42, 0.4, 0], [-0.22, 0.54, 0], [0, 0.58, 0], [0.22, 0.54, 0], [0.42, 0.4, 0]], [0.008, 0.032, 0.05, 0.032, 0.008], { ...IRON, seg: 8 }); }); k.place({ at: [0.14, 0.4, -0.46] }, () => { k.ball([0.2, 0.22, 0.15], { color: '#a8844e', rough: 1, seg: 14, rows: 10 }); k.loft([[0.17, 0.06, 0.06], [0.23, 0.1, 0.09]], { seg: 12, color: '#a8844e', rough: 1 }); for (let i = 0; i < 6; i++) k.ball(0.04, { at: [sin(i * 2.3) * 0.07, 0.24 + (i % 2) * 0.03, cos(i * 2.3) * 0.05], ...GOLD, seg: 6, rows: 4 }); });
    });
    part('head', () => k.place({ scale: 1.36 }, () => {
      k.loft([[-0.14, 0.15, 0.14, 0, -0.02], [-0.04, 0.155, 0.15], [0.06, 0.135, 0.14], [0.14, 0.115, 0.12], [0.2, 0.05, 0.06]], { seg: 20, ...fur }); k.loft([[0, 0.1, 0.085], [0.1, 0.075, 0.065], [0.19, 0.05, 0.045]], { at: [0, 0.02, 0.06], rot: [PI / 2 + 0.1, 0, 0], seg: 16, ...fur, dim: 1.15 });
      /* A nose like a star: moles see with it. */
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; k.tube([[sin(a) * 0.02, 0.005 + cos(a) * 0.02, 0.25], [sin(a) * 0.052, 0.005 + cos(a) * 0.052, 0.275], [sin(a) * 0.078, 0.005 + cos(a) * 0.078, 0.268]], [0.016, 0.015, 0.008], { ...pink, seg: 6 }); } k.ball([0.034, 0.03, 0.024], { at: [0, 0.005, 0.262], ...pink, dim: 0.85, seg: 12, rows: 8 }); for (const s of [1, -1]) k.ball(0.008, { at: [s * 0.012, 0.003, 0.285], ...INK, seg: 6, rows: 4 });
      for (const s of [1, -1]) { /* Round goggles, for eyes that do not like the sun. */ k.can(0.05, 0.05, 0.04, { at: [s * 0.058, 0.082, 0.13], rot: [PI / 2 - 0.1, 0, s * -0.2], seg: 18, ...GOLD }); k.can(0.041, 0.041, 0.044, { at: [s * 0.058, 0.082, 0.132], rot: [PI / 2 - 0.1, 0, s * -0.2], seg: 18, color: '#ffc24a', glow: 1.7, rough: 0.05 }); k.can(0.014, 0.014, 0.048, { at: [s * 0.052, 0.078, 0.134], rot: [PI / 2 - 0.1, 0, s * -0.2], seg: 10, ...INK }); for (let i = 0; i < 3; i++) k.tube([[s * 0.05, 0.0 - i * 0.012, 0.19], [s * 0.15, 0.02 - i * 0.03, 0.2], [s * 0.22, 0.0 - i * 0.045, 0.18]], [0.004, 0.003, 0.001], { color: '#d8ccc0', seg: 4 }); k.ball([0.02, 0.034, 0.024], { at: [s * 0.15, 0.05, -0.01], ...pink, seg: 9, rows: 6 }); }
      k.tube([[0.09, 0.085, 0.11], [0.145, 0.09, 0], [0.09, 0.095, -0.13], [-0.09, 0.095, -0.13], [-0.145, 0.09, 0], [-0.09, 0.085, 0.11]], 0.014, { ...leather, seg: 6 });
      /* The helmet with its lamp. */
      k.loft([[0.1, 0.168, 0.178], [0.125, 0.15, 0.16], [0.17, 0.142, 0.15], [0.225, 0.1, 0.108], [0.25, 0.03, 0.035]], { seg: 24, ...hat }); k.loft([[0.098, 0.2, 0.225, 0, 0.01], [0.115, 0.15, 0.165]], { seg: 24, ...hat }); for (const x of [-0.045, 0, 0.045]) k.tube([[x, 0.15, 0.15], [x * 0.9, 0.235, 0.07], [x * 0.8, 0.255, -0.01], [x * 0.9, 0.2, -0.12]], 0.008, { ...hat, dim: 0.85, seg: 5 }); k.can(0.042, 0.036, 0.045, { at: [0, 0.17, 0.165], rot: [PI / 2 - 0.2, 0, 0], seg: 18, ...IRON }); k.can(0.034, 0.034, 0.05, { at: [0, 0.172, 0.168], rot: [PI / 2 - 0.2, 0, 0], seg: 18, color: '#fff2c0', glow: 3 });
    }));
    part('jaw', () => { k.loft([[-0.1, 0.05, 0.05, 0, 0.09], [-0.05, 0.1, 0.11, 0, 0.07], [0, 0.11, 0.12, 0, 0.06]], { seg: 16, ...fur }); for (const s of [1, -1]) k.box(0.034, 0.06, 0.018, { at: [s * 0.019, 0.03, 0.2], rot: [0.1, 0, 0], bevel: 0.006, color: '#fbf3dc', rough: 0.3 }); });
    for (const [s, d] of SIDES) {
      /* Hands like two shovels. */
      part('fore' + s, () => { k.loft([[-0.44, 0.13, 0.13], [-0.36, 0.145, 0.145]], { seg: 18, ...leather }); k.ball([0.2, 0.18, 0.085], { at: [0, -0.56, 0.03], ...pink, seg: 16, rows: 10 }); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.078; k.loft([[0, 0.034, 0.036], [0.13, 0.026, 0.026, x * 0.2, 0.02], [0.28 - abs(i - 2) * 0.035, 0.003, 0.003, x * 0.4, 0.09]], { at: [x, -0.66 + abs(i - 2) * 0.025, 0.05], rot: [PI, 0, 0], seg: 8, ...claw }); } for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; tuft(sin(a) * 0.125, -0.28, cos(a) * 0.125, a, 0.14, 0.03); } });
      part('arm' + s, () => { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; tuft(d * 0.02 + sin(a) * 0.18, -0.05 - (i % 2) * 0.16, cos(a) * 0.19, a, 0.17, 0.036); } }); part('shin' + s, () => { k.ball([0.12, 0.12, 0.05], { at: [0, 0.0, 0.13], ...leather, seg: 12, rows: 8 }); });
    }
    return k;
  }

  /* ---------- Mega Glitch of the pixel world ---------- */
  function glitch() {
    const { k, part } = build({ bare: true, main: {} }), r = CS.random(8), DARKB = '#241a4a', CYAN = '#3af0ff', PINK = '#ff3aa8', YEL = '#ffd83a', cube = (x, y, z, w, h, d, color, glow = 0) => k.block(w, h, d, { at: [x, y, z], color, glow, rough: 0.5 });
    /* A box made of little blocks: some stick out, and some have the wrong colour, as if the machine has a fault. */
    const skin = (x, y, z, w, h, d, q, colors, wrong = 0.045) => { const X = max(1, Math.round(w / q)), Y = max(1, Math.round(h / q)), Z = max(1, Math.round(d / q)); for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) for (let l = 0; l < Z; l++) { if (i && j && l && i < X - 1 && j < Y - 1 && l < Z - 1) continue; const bad = r() < wrong, c = bad ? [CYAN, PINK, YEL][floor(r() * 3)] : colors[floor(r() * colors.length)], out = bad ? 1.18 : 1; k.block((w / X) * out, (h / Y) * out, (d / Z) * out, { at: [x + (i + 0.5 - X / 2) * (w / X), y + (j + 0.5 - Y / 2) * (h / Y), z + (l + 0.5 - Z / 2) * (d / Z)], color: c, glow: bad ? 1.1 : 0, rough: 0.55 }); } };
    const BODY = ['#4a34a8', '#5540ba', '#3f2c94'], LIMB = ['#6a52d0', '#5e48c0'], HAND = ['#ff8a2a', '#f07a1c'];
    part('hips', () => { skin(0, 0.02, 0, 0.6, 0.24, 0.42, 0.12, ['#2c2260', '#35296f'], 0.04); cube(0, 0.1, 0.22, 0.2, 0.12, 0.05, YEL, 0.5); });
    part('spine', () => {
      skin(0, 0.42, 0, 0.94, 0.8, 0.56, 0.14, BODY, 0.06); cube(0, 0.42, 0.28, 0.5, 0.5, 0.08, DARKB); cube(0, 0.42, 0.31, 0.44, 0.44, 0.06, '#120c2c'); core(k, CYAN, { color: '#120c2c', rough: 0.4 }, 0.13); for (let i = 0; i < 8; i++) { const a = [[-1, 1], [0, 1.3], [1, 1], [1.3, 0], [1, -1], [0, -1.3], [-1, -1], [-1.3, 0]][i]; cube(a[0] * 0.15, 0.42 + a[1] * 0.15, 0.36, 0.05, 0.05, 0.05, i % 2 ? PINK : CYAN, 1.4); }
      for (const s of [1, -1]) { skin(s * 0.52, 0.72, 0, 0.3, 0.26, 0.4, 0.1, ['#ffb02e', '#ffc24a'], 0.06); cube(s * 0.3, 0.09, 0.29, 0.08, 0.08, 0.04, PINK, 1); } for (let i = 0; i < 4; i++) cube(-0.3 + i * 0.2, 0.5 + (i % 2) * 0.16, -0.32, 0.12, 0.3, 0.1, i % 2 ? '#35296f' : '#2c2260');
    });
    part('head', () => k.place({ scale: 1.34 }, () => {
      skin(0, 0.1, 0, 0.36, 0.3, 0.3, 0.06, ['#6a52d0', '#7460da', '#5e48c0'], 0.07); cube(0, 0.1, 0.152, 0.3, 0.22, 0.02, '#0e0a24');
      /* A face of little squares: two cross eyes and a mouth like a saw. */
      for (const s of [1, -1]) for (const [x, y] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) cube(s * 0.075 + x * 0.021, 0.135 + y * 0.021, 0.166, 0.02, 0.02, 0.012, s > 0 ? CYAN : PINK, 2.6); for (let i = 0; i < 9; i++) cube(-0.088 + i * 0.022, 0.045 + (i % 2) * 0.02, 0.166, 0.021, 0.021, 0.012, '#ffffff', 1.6);
      for (const s of [1, -1]) { for (let i = 0; i < 4; i++) cube(s * (0.2 + i * 0.03), 0.2 + i * 0.045, 0, 0.05, 0.05, 0.05, i === 3 ? PINK : '#ffb02e', i === 3 ? 1.8 : 0); cube(s * 0.2, 0.08, 0, 0.04, 0.12, 0.12, DARKB); } for (const [x, y, z, c] of [[-0.11, 0.3, 0.05, CYAN], [0.05, 0.33, -0.04, PINK], [0.13, 0.28, 0.08, YEL]]) cube(x, y, z, 0.045, 0.045, 0.045, c, 1.3);
    }));
    part('jaw', () => { skin(0, -0.07, 0.02, 0.36, 0.08, 0.34, 0.07, ['#5e48c0', '#503cae'], 0.05); for (let i = 0; i < 5; i++) cube(-0.11 + i * 0.055, -0.02, 0.19, 0.03, 0.035, 0.03, '#ffffff'); });
    for (const [s, d] of SIDES) {
      part('arm' + s, () => { skin(d * 0.03, -0.16, 0, 0.24, 0.3, 0.24, 0.08, LIMB); skin(d * 0.05, -0.43, 0, 0.18, 0.2, 0.18, 0.09, [DARKB, '#2c2260'], 0.1); }); part('fore' + s, () => { skin(0, -0.2, 0, 0.26, 0.38, 0.26, 0.087, LIMB); cube(0, -0.22, 0, 0.3, 0.08, 0.3, d > 0 ? CYAN : PINK, 1); skin(0, -0.56, 0.03, 0.36, 0.28, 0.36, 0.09, HAND, 0.06); cube(-d * 0.21, -0.52, 0.12, 0.1, 0.16, 0.12, '#f07a1c'); });
      part('leg' + s, () => skin(0, -0.24, 0, 0.27, 0.5, 0.28, 0.09, ['#2c2260', '#35296f'], 0.06)); part('shin' + s, () => { skin(0, -0.18, 0, 0.25, 0.36, 0.25, 0.085, LIMB, 0.05); skin(0, -0.43, 0.06, 0.34, 0.16, 0.46, 0.085, ['#ffb02e', '#ffc24a'], 0.05); });
    }
    k.blocks = true; return k;
  }

  Object.assign(CS.BIG, { museum: bonesaurus, mine: molehead, pixel: glitch });
  Object.assign(CS.GLOWS, { museum: { eyes: [0.35, 0.85, 1.3], core: [0.3, 0.75, 1.2] }, mine: { eyes: [1.3, 0.8, 0.15], core: [1.3, 0.72, 0.1] }, pixel: { eyes: [0.7, 0.6, 1.3], core: [0.15, 1.1, 1.3] } });

  /* ================= what they do ================= */
  Object.assign((CS.THINGS = CS.THINGS || {}), {
    /* A bone that comes out of the floor, point up. */
    bonespike: (k) => { k.loft([[-0.2, 0.17, 0.17], [0.3, 0.15, 0.15], [0.9, 0.1, 0.1, 0.03], [1.45, 0.006, 0.006, 0.08]], { seg: 10, ...BONE }); for (const [a, h, t] of [[0.6, 0.8, 0.45], [2.6, 0.95, 0.38], [4.5, 0.7, 0.5]]) k.loft([[-0.1, 0.085, 0.085], [h * 0.6, 0.055, 0.055], [h, 0.004, 0.004]], { at: [sin(a) * 0.2, 0, cos(a) * 0.2], rot: [cos(a) * t, 0, -sin(a) * t], seg: 8, ...BONE }); },
    /* The earth that moves when he is under it. */
    molehill: (k) => { const r = CS.random(4); k.loft([[0, 1.1, 1.1], [0.25, 0.85, 0.85], [0.5, 0.45, 0.45], [0.58, 0.1, 0.1]], { seg: 14, color: '#6a4a30', rough: 1, paint: (x, y, z) => ({ dim: 0.7 + 0.5 * abs(sin(x * 13 + z * 9) * sin(z * 15 - y * 7)) }) }); for (let i = 0; i < 22; i++) { const a = i * 2.4, R = 0.4 + r() * 0.75; k.ball([0.09 + r() * 0.1, 0.07 + r() * 0.07, 0.09 + r() * 0.1], { at: [sin(a) * R, 0.5 - R * 0.38, cos(a) * R], rot: [r() * 3, r() * 3, 0], color: i % 4 ? '#7a5636' : '#5a5650', rough: 1, seg: 6, rows: 4 }); } },
    snakehead: (k) => { k.blocks = true; k.block(0.78, 0.66, 0.78, { at: [0, 0.34, 0], color: '#7dff4a', glow: 0.5, rough: 0.5 }); k.block(0.6, 0.1, 0.02, { at: [0, 0.16, 0.395], color: '#123a10' }); for (const s of [1, -1]) { k.block(0.2, 0.2, 0.05, { at: [s * 0.2, 0.46, 0.39], color: '#ffffff', glow: 0.8 }); k.block(0.1, 0.12, 0.06, { at: [s * 0.18, 0.45, 0.4], color: '#101a10' }); } k.block(0.1, 0.04, 0.24, { at: [0, 0.14, 0.5], color: '#ff3a5a', glow: 1 }); },
    snakebody: (k) => { k.blocks = true; k.block(0.72, 0.58, 0.72, { at: [0, 0.3, 0], color: '#4fd83a', glow: 0.35, rough: 0.5 }); k.block(0.36, 0.06, 0.36, { at: [0, 0.6, 0], color: '#a8ff6a', glow: 0.5 }); },
  });
  Object.assign(CS.STANCE, {
    /* Both arms up, and then his bone hits the floor. */
    bones(q, { a, h, on, f, o }) { const up = a * (1 - h), down = h * on; q.aR = lerp(q.aR, -2.9, up) + (-0.85 - q.aR) * down; q.aL = lerp(q.aL, -2.5, up) + (-0.6 - q.aL) * down; q.fR = q.fL = -0.3; q.bend += -0.35 * up + 0.75 * down; q.nod -= 0.3 * up + 0.35 * down; q.jaw = 0.8 * max(up, down * (f.t < o.at + 1 ? 1 : 0.3)); },
    /* Digging with both hands, and jumping out with both up. */
    burrow(q, { a, f, o, t }) { const dig = f.t < o.at + 0.4 ? a : 0, out = clamp((f.t - o.till) / 0.12, 0, 1) * (1 - clamp((f.t - o.till - 0.3) / 0.5, 0, 1)); q.aL = lerp(q.aL, -1.3 + sin(t * 16) * 0.7, dig); q.aR = lerp(q.aR, -1.3 - sin(t * 16) * 0.7, dig); q.fL = q.fR = lerp(q.fL, -0.6, dig); q.bend += 0.75 * dig - 0.3 * out; q.nod -= 0.3 * dig; q.aL = lerp(q.aL, -2.7, out); q.aR = lerp(q.aR, -2.7, out); q.jaw = 0.7 * out; },
    /* One fist on his chest: the snake comes out of the screen. */
    snake(q, { a, h, on, t }) { q.aL = lerp(q.aL, -0.7, a * on); q.fL = lerp(q.fL, -1.9, a * on); q.aR = lerp(q.aR, h ? -1.6 : -0.7, a * on); q.fR = lerp(q.fR, h ? -0.1 : -1.9, a * on); q.bend += (0.25 * (1 - h) - 0.15 * h) * a * on; q.twist += Math.round(sin(t * 20)) * 0.06 * a * on; q.nod += Math.round(sin(t * 13)) * 0.06 * a * on; q.jaw = 0.5 * h * on; },
  });
  const V = CS.View.prototype, { bossTrick, eyes, update } = V, SOIL = [0.34, 0.24, 0.16];
  Object.assign(V, {
    eyes(b, f, d) { if (f.kind === 'boss' && this.game && this.game.dug && this.game.dug(f)) return; eyes.call(this, b, f, d); },
    update(dt, me, o) {
      update.call(this, dt, me, o);
      const g = this.game; if (!g || !g.spikes) return;
      if (g.spikes.length) this.showSpikes(g); if (g.snakes.length) this.showSnakes(g);
    },
    bossTrick(f, q, game, dt) {
      bossTrick.call(this, f, q, game, dt);
      const { fx } = this, h = clamp(f.t / q.at, 0, 1);
      if (f.trick === 'bones' && f.t < q.at) { this.trickTip(f, 'Bones! Stand between two rows'); for (let r = 0; r < q.rows; r++) { const a = f.yaw + (r - 1) * q.apart; for (let n = 0; n < q.n; n++) { const far = (1.7 + n * q.step) * h; fx.dot(f.x + sin(a) * far, f.up + 0.06, f.z + cos(a) * far, 0.1, [0.5, 1.4, 2.4], 0.6 * h); } } }
      if (f.trick === 'snake' && f.t < q.at) { this.trickTip(f, 'A snake! Run, or jump over it'); fx.glow(f.x + sin(f.yaw) * 0.6, f.up + 1.5, f.z + cos(f.yaw) * 0.6, 1 + h, [0.5, 1.8, 0.4], 0.6 * h); }
      if (f.trick === 'burrow') {
        const b = this.bodies.get(f), down = clamp((f.t - q.at) / 0.4, 0, 1) - clamp((f.t - q.till + 0.05) / 0.14, 0, 1);
        if (f.t < q.at) this.trickTip(f, 'He digs! Run away from the moving earth');
        if (b && down > 0) { b.root.position.y -= down * down * 3.3; if (down > 0.98) b.root.visible = false; }
        if (f.t > q.at - 0.4 && f.t < q.till + 0.1) {
          const m = fx.thing('hill' + f.id, 'molehill'), k = clamp((f.t - q.at + 0.4) / 0.4, 0, 1); m.position.set(f.x, f.up - 0.02, f.z); m.rotation.y = f.t * 5; m.scale.set(k, k * (0.85 + 0.15 * sin(f.t * 31)), k);
          if (dt && Math.random() < 0.8) fx.puff(f.x + rand(-0.8, 0.8), f.up + 0.15, f.z + rand(-0.8, 0.8), [0, rand(1, 2.4), 0], 2, SOIL, 0.35, 0.5, 1);
          this.sound.play('crumble', { x: f.x, z: f.z, vol: 0.9, rate: 0.7, gap: 0.5, far: 34 }); if (f.t > q.at + 0.4) { fx.warn({ x: f.x, y: f.up, z: f.z }, q.slam, clamp(1 - (q.till - f.t) / 1.1, 0.25, 1)); fx.shakeAt(f.x, f.z, 0.16); }
        }
      }
    },
    /* Ring, crack, bone. */
    showSpikes(game) {
      const { fx } = this;
      for (const s of game.spikes) {
        if (s.t > 0) { const k = 1 - s.t / s.full; if (k > 0.35) { fx.warn({ x: s.x, y: s.y, z: s.z }, s.r, k); fx.dot(s.x, s.y + 0.06, s.z, 0.3 * k, [0.5, 1.4, 2.4], 0.6 * k); } continue; }
        const up = clamp(-s.t / 0.07, 0, 1) * (1 - clamp((-s.t - 0.55) / 0.3, 0, 1)), m = fx.thing('bone' + s.row + '-' + s.i, 'bonespike'); m.position.set(s.x, s.y - 1.5 * (1 - up), s.z); m.rotation.set(0, s.a + s.i * 2.1, 0); m.scale.setScalar(1 + (s.i % 3) * 0.12);
      }
    },
    /* Every block goes on to where the one before it was. */
    showSnakes(game) {
      const { fx } = this, Q = CS.TRICKS.snake;
      game.snakes.forEach((s, n) => {
        const fade = clamp(s.left / 0.3, 0, 1), turn = [Math.atan2(s.dir[0], s.dir[1])];
        for (let i = s.cells.length - 1; i >= 0; i--) { const c = s.cells[i], b = s.cells[i + 1] || c, k = s.k, x = (b[0] + (c[0] - b[0]) * k) * Q.step, z = (b[1] + (c[1] - b[1]) * k) * Q.step; if (i && c[0] === b[0] && c[1] === b[1]) continue; const m = fx.thing('snake' + n + '-' + i, i ? 'snakebody' : 'snakehead'); m.position.set(x, s.y, z); m.rotation.y = i ? 0 : turn[0]; m.scale.setScalar(fade * (i ? 1 - i * 0.03 : 1) + 0.001); if (!i) fx.glow(x, s.y + 0.4, z, 1.5, [0.35, 1.3, 0.3], 0.5 * fade); }
      });
    },
    on_bones({ foe: f }) { this.fx.shakeAt(f.x, f.z, 0.9); this.sound.play('slam', { x: f.x, z: f.z, vol: 1.2, far: 60 }); this.sound.play('roar', { x: f.x, z: f.z, vol: 0.9, rate: 0.8, far: 60 }); },
    on_spike({ x, y, z, far }) { this.fx.puff(x, y + 0.1, z, [0, 1.6, 0], 4, [0.6, 0.56, 0.48], 0.4, 0.5, 1.2); this.fx.spark(x, y + 0.2, z, [0, 1, 0], 6, [0.6, 1.4, 2.4], 4); this.sound.play('crack', { x, z, vol: 0.9, rate: 0.8 + (far || 0) * 0.05, gap: 0.03, far: 30 }); },
    on_burrow({ foe: f }) { this.fx.puff(f.x, f.up + 0.2, f.z, [0, 2.5, 0], 16, SOIL, 0.6, 0.8, 2); this.sound.play('crumble', { x: f.x, z: f.z, vol: 1.3, far: 50 }); this.fx.shakeAt(f.x, f.z, 0.5); },
    on_burst({ foe: f }) { this.fx.puff(f.x, f.up + 0.2, f.z, [0, 4.5, 0], 26, SOIL, 0.8, 0.9, 3.4); this.fx.slam(f.x, f.z, CS.TRICKS.burrow.slam, f.up); this.sound.play('boom', { x: f.x, z: f.z, vol: 1, rate: 0.8, far: 60 }); this.sound.play('grunt', { x: f.x, z: f.z, vol: 1.2, far: 40 }); },
    on_snakeout({ foe: f }) { this.sound.play('coin', { x: f.x, z: f.z, vol: 1, rate: 0.6, far: 50 }); this.fx.spark(f.x, f.up + 1.4, f.z, [0, 1, 0], 24, [0.5, 2.2, 0.4], 6); },
    on_snakestep({ x, z }) { this.sound.play('beep', { x, z, vol: 0.5, rate: 0.55, gap: 0.1, far: 24 }); },
    on_snakebit({ snake: s }) { const { 0: x, 1: z } = s.cells[0]; this.fx.spark(x * 0.8, 0.6, z * 0.8, [0, 1, 0], 30, [0.6, 2.4, 0.4], 7); this.sound.play('clear', { vol: 0.5, rate: 0.5 }); },
  });
  void min; void Z90;
})();
