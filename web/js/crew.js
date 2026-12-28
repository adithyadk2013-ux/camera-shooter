/* Camera Shooter - the ones that came later: the spitter, the shield zombie, the jumper,
   the target on the practice range, and what you look like once you have been caught.
   They use the same skeleton as the others in models.js.                                   */
(function () {
  const CS = window.CS, on = CS.onBone, { head, hand, legs, torn, GOO, BONE } = CS.flesh, rig = 'person', SIDES = [['L', 1], ['R', -1]];
  const STEEL = { color: '#6e7478', rough: 0.45, metal: 0.9, wear: 0.62 }, STRAP = { color: '#231d18', rough: 0.85 };

  /* ---------- the spitter: a belly full of something green ---------- */
  function spitter(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 53 + 9), seed = r() * 20, skin = ['#93a055', '#8a9a62', '#a0a35c'][look % 3], shirt = ['#6a4a3a', '#41505a', '#6b6a4c'][look % 3], ACID = '#b6ff2e';
    legs(k, rig, { pants: '#3b3a30', skin, seed, rip: 0.6 });
    on(k, rig, 'spine', () => {
      k.loft([[-0.04, 0.17, 0.12], [0.08, 0.19, 0.13], [0.2, 0.2, 0.13], [0.32, 0.2, 0.125], [0.42, 0.18, 0.11, 0, -0.006], [0.48, 0.12, 0.09], [0.52, 0.07, 0.07]], { seg: 16, rough: 0.8, square: 2.3, paint: torn(shirt, skin, 0.5, seed) });
      /* The belly has burst through the shirt. */
      k.ball([0.3, 0.27, 0.27], { at: [0, 0.03, 0.14], seg: 20, rows: 14, rough: 0.35, paint: (x, y, z) => { const n = Math.sin(x * 19 + seed) * Math.sin(y * 17 + seed * 2) + Math.sin(z * 23 + x * 9) * 0.4; return n > 0.62 ? { color: ACID, glow: 1.1 } : { color: skin, dim: 0.72 + 0.24 * Math.sin(y * 21 + x * 11) }; } });
      for (const [x, y, z, s] of [[0.13, 0.13, 0.36, 0.055], [-0.16, 0.06, 0.34, 0.046], [0.05, -0.08, 0.385, 0.06], [-0.07, 0.19, 0.31, 0.038], [0.22, -0.03, 0.27, 0.042], [-0.2, -0.1, 0.27, 0.036]]) { k.ball(s, { at: [x, y, z], color: ACID, glow: 1.7, rough: 0.15, seg: 9, rows: 6 }); k.ball([s * 1.25, s * 1.25, s * 0.6], { at: [x * 0.97, y, z - s * 0.4], color: skin, dim: 0.62, rough: 0.4, seg: 9, rows: 5 }); }
      for (const d of [1, -1]) k.tube([[d * 0.16, 0.36, 0.09], [d * 0.24, 0.2, 0.19], [d * 0.27, 0.02, 0.18]], [0.012, 0.016, 0.01], { color: ACID, glow: 0.7, seg: 5 });
      /* A swollen throat. */
      k.ball([0.1, 0.085, 0.09], { at: [0, 0.47, 0.07], color: skin, dim: 0.9, rough: 0.35, seg: 12, rows: 8 });
      k.ball([0.05, 0.045, 0.03], { at: [0, 0.46, 0.145], color: ACID, glow: 1.3, rough: 0.2, seg: 9, rows: 6 });
    });
    head(k, rig, { skin, eye: '#d8ff52', glow: 2.6, jawDrop: 0.55, size: 1.04, hair: (q) => { for (let i = 0; i < 5; i++) q.ball(0.014 + r() * 0.012, { at: [(r() - 0.5) * 0.13, 0.19 + r() * 0.04, (r() - 0.6) * 0.12], color: '#7c8a3e', rough: 0.4, seg: 7, rows: 5 }); } });
    on(k, rig, 'jaw', () => { k.ball([0.03, 0.03, 0.028], { at: [0, 0.012, 0.03], color: ACID, glow: 2.2, rough: 0.1, seg: 8, rows: 6 }); k.tube([[0.02, -0.02, 0.055], [0.024, -0.07, 0.06], [0.02, -0.12, 0.058]], [0.007, 0.006, 0.002], { color: ACID, glow: 1.6, seg: 5 }); });
    for (const [s] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.045, 0.05, 0.055], [0, 0.07, 0.072], [-0.1, 0.066, 0.068], [-0.29, 0.046, 0.048]], { seg: 10, color: skin, rough: 0.5, dim: 0.95 }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.047, 0.049], [-0.08, 0.05, 0.052], [-0.26, 0.029, 0.032]], { seg: 9, color: skin, dim: 0.88, rough: 0.5 }); hand(k, { skin }); });
    }
    return k;
  }

  /* ---------- the shield zombie: the plate faces +z and stands straight ---------- */
  function riot(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 71 + 3), seed = r() * 20, skin = ['#7d8f7a', '#8b9a72', '#76876a'][look % 3], suit = { color: '#23282e', rough: 0.8 }, pad = { color: '#15181b', rough: 0.45, metal: 0.25, wear: 0.25 }, sign = ['#a62f22', '#c99a24', '#2f5e86'][look % 3];
    legs(k, rig, { pants: '#22272d', skin, seed, rip: 0.3, shoe: '#121314' });
    for (const [s, d] of SIDES) on(k, rig, 'shin' + s, () => { k.slab([[-0.055, -0.3], [0.055, -0.3], [0.06, -0.04], [0, 0.05], [-0.06, -0.04]], 0.03, { at: [0, 0, 0.07], bevel: 0.01, ...pad, dim: d > 0 ? 1 : 1.3 }); });
    on(k, rig, 'hips', () => {
      /* The plate: a road sign, bent and bolted to a steel frame. It hangs on the hips, so it stays upright. */
      k.place({ at: [0, -0.09, 0.6], rot: [0.02, 0, 0] }, () => {
        k.box(0.92, 1.26, 0.035, { at: [0, 0, 0], bevel: 0.03, color: sign, rough: 0.5, metal: 0.5, wear: 0.55 });
        for (const x of [-0.45, 0.45]) k.box(0.06, 1.32, 0.06, { at: [x, 0, 0.004], bevel: 0.012, ...STEEL });
        for (const y of [-0.63, 0.63]) k.box(0.96, 0.06, 0.06, { at: [0, y, 0.004], bevel: 0.012, ...STEEL });
        k.box(0.86, 0.13, 0.012, { at: [0, 0.02, 0.022], bevel: 0.004, color: '#dcd8c8', rough: 0.6, wear: 0.4 });
        k.box(0.34, 0.075, 0.05, { at: [0, 0.46, 0.004], bevel: 0.008, color: '#0b0d0e', rough: 0.2 });
        for (const x of [-0.3, 0, 0.3]) for (const y of [-0.46, 0.3]) k.can(0.022, 0.022, 0.014, { at: [x, y, 0.024], rot: [Math.PI / 2, 0, 0], ...STEEL, seg: 8 });
        /* Dents and claw marks. */
        for (let i = 0; i < 3; i++) k.tube([[0.1 + i * 0.05, -0.12, 0.02], [0.14 + i * 0.05, -0.28, 0.021], [0.13 + i * 0.05, -0.4, 0.019]], [0.004, 0.007, 0.002], { color: '#c9ced1', metal: 0.9, rough: 0.3, seg: 4 });
        k.box(0.3, 0.05, 0.06, { at: [0.08, 0.06, -0.05], bevel: 0.01, ...STRAP });
        for (let i = 0; i < 4; i++) k.loft([[0, 0.02, 0.02], [0.11, 0.002, 0.002]], { at: [-0.33 + i * 0.22, 0.64, 0.004], ...STEEL, seg: 6 });
      });
    });
    on(k, rig, 'spine', () => {
      k.loft([[-0.04, 0.16, 0.12], [0.08, 0.165, 0.12], [0.2, 0.185, 0.128], [0.32, 0.205, 0.132], [0.42, 0.195, 0.115], [0.48, 0.12, 0.085], [0.52, 0.065, 0.065]], { seg: 16, square: 2.4, ...suit });
      k.loft([[0.04, 0.172, 0.142], [0.2, 0.192, 0.152], [0.34, 0.2, 0.152], [0.42, 0.165, 0.13]], { seg: 16, square: 2.8, ...pad });
      for (const y of [0.1, 0.2, 0.3]) k.loft([[y, 0.196, 0.156], [y + 0.012, 0.196, 0.156]], { seg: 16, square: 2.8, open: true, color: '#3a4148', rough: 0.5 });
      for (const d of [1, -1]) k.ball([0.085, 0.07, 0.09], { at: [d * 0.215, 0.42, 0], ...pad, seg: 11, rows: 7 });
    });
    head(k, rig, { skin, eye: '#ffc23a', glow: 2, jawDrop: 0.25, hair: (q) => {
      q.ball([0.118, 0.105, 0.135], { at: [0, 0.175, -0.012], ...pad, rough: 0.3, rows: 8, seg: 16 });
      q.loft([[0.14, 0.121, 0.138, 0, -0.012], [0.156, 0.122, 0.139, 0, -0.012]], { seg: 16, open: true, color: '#d6d6cc', rough: 0.5, wear: 0.4 });
      /* The visor hangs broken over one eye. */
      q.slab([[-0.1, -0.03], [0.02, -0.055], [0.06, -0.01], [0.1, 0.03], [-0.1, 0.03]], 0.008, { at: [0, 0.165, 0.122], rot: [0.12, 0, 0], color: '#28343b', rough: 0.08, metal: 0.4, bevel: 0.003 });
    } });
    for (const [s, d] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.045, 0.05, 0.056], [0, 0.068, 0.07], [-0.12, 0.06, 0.062], [-0.29, 0.05, 0.052]], { seg: 11, ...suit }));
      on(k, rig, 'fore' + s, () => {
        k.loft([[0.02, 0.05, 0.052], [-0.1, 0.048, 0.05], [-0.22, 0.036, 0.038]], { seg: 10, ...suit, dim: 0.9 });
        k.loft([[-0.03, 0.055, 0.057], [-0.17, 0.047, 0.049]], { seg: 10, open: true, ...pad });
        hand(k, { skin });
        if (d < 0) k.tube([[0, -0.3, -0.07], [0, -0.31, 0.12], [0, -0.32, 0.4]], [0.016, 0.017, 0.015], { color: '#101213', rough: 0.4, seg: 8 });
      });
    }
    return k;
  }

  /* ---------- the jumper: long arms, strong legs, low to the ground ---------- */
  function leaper(look) {
    const k = new CS.Sculpt(), r = CS.random(look * 37 + 21), seed = r() * 20, skin = ['#8b8aa2', '#9a8f9c', '#7f8f9c'][look % 3], rag = ['#41304f', '#2f3f4b', '#4c3038'][look % 3];
    legs(k, rig, { pants: rag, skin, seed, rip: 1.1, shoe: skin });
    for (const [s] of SIDES) {
      on(k, rig, 'leg' + s, () => k.ball([0.1, 0.17, 0.115], { at: [0, -0.15, 0.01], color: skin, dim: 0.9, rough: 0.5, seg: 12, rows: 9 }));
      on(k, rig, 'shin' + s, () => { k.ball([0.07, 0.12, 0.085], { at: [0, -0.12, -0.03], color: skin, dim: 0.85, rough: 0.5, seg: 10, rows: 8 }); for (const x of [-0.03, 0, 0.03]) k.tube([[x, -0.45, 0.13], [x * 1.2, -0.455, 0.19], [x * 1.25, -0.468, 0.215]], [0.013, 0.01, 0.001], { color: '#1a1710', rough: 0.3, seg: 5 }); });
    }
    on(k, rig, 'spine', () => {
      k.loft([[-0.03, 0.115, 0.085], [0.08, 0.108, 0.08], [0.19, 0.15, 0.118], [0.31, 0.185, 0.135], [0.41, 0.18, 0.11, 0, -0.01], [0.47, 0.11, 0.075, 0, -0.008], [0.51, 0.05, 0.05]], { seg: 15, rough: 0.5, square: 2.2, paint: (x, y, z) => ({ color: skin, dim: 0.7 + 0.3 * Math.pow(Math.abs(Math.sin(y * 36)), 0.7) - (Math.abs(x) < 0.012 && z > 0 ? 0.2 : 0) }) });
      /* A row of spikes down the back. */
      for (let i = 0; i < 6; i++) k.loft([[0, 0.016, 0.022], [0.075 + (i % 2) * 0.03, 0.002, 0.003, 0, -0.02]], { at: [0, 0.05 + i * 0.075, -0.08 - Math.sin(i * 0.65) * 0.045], rot: [-1.3, 0, 0], color: BONE, dim: 0.8, rough: 0.45, seg: 6 });
      k.loft([[0.42, 0.15, 0.13, 0, -0.03], [0.48, 0.13, 0.11, 0, -0.04], [0.53, 0.09, 0.07, 0, -0.05]], { seg: 14, color: rag, rough: 0.95 });
      for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5, x = Math.sin(a) * 0.17, z = -Math.cos(a) * 0.14; k.flat([x - 0.03, 0.42, z, x + 0.03, 0.42, z, x * 1.1, 0.24 - r() * 0.12, z * 1.15], [0, 1, 2, 0, 2, 1], { color: rag, dim: 0.8, rough: 0.95 }); }
    });
    head(k, rig, { skin, eye: '#c46bff', glow: 2.8, jawDrop: 0.7, size: 1.02, hair: (q) => { for (const s of [1, -1]) q.loft([[0, 0.02, 0.016], [0.09, 0.002, 0.002, s * 0.05, -0.02]], { at: [s * 0.075, 0.15, -0.02], rot: [0, 0, -s * 0.7], color: skin, dim: 0.8, rough: 0.5, seg: 6 }); } });
    for (const [s] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.04, 0.042, 0.046], [0, 0.058, 0.06], [-0.1, 0.05, 0.052], [-0.29, 0.034, 0.036]], { seg: 9, color: skin, rough: 0.5 }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.037, 0.038], [-0.08, 0.044, 0.046], [-0.26, 0.025, 0.027]], { seg: 9, color: skin, dim: 0.9, rough: 0.5 }); hand(k, { skin, claw: true, reach: 1.7 }); });
    }
    return k;
  }

  /* ---------- the target on the range: straw, a stick and a painted ring ---------- */
  function dummy() {
    const k = new CS.Sculpt(), straw = { color: '#b7934f', rough: 1 }, wood = { color: '#6d5238', rough: 0.9 }, face = (rad, z, color) => k.can(rad, rad, 0.012, { at: [0, 0.2, z], rot: [Math.PI / 2, 0, 0], color, rough: 0.7, seg: 26 });
    on(k, rig, 'hips', () => {
      k.can(0.055, 0.05, 0.95, { at: [0, -0.46, 0], ...wood, seg: 9 });
      for (const a of [0, Math.PI / 2]) k.box(0.7, 0.07, 0.1, { at: [0, -0.905, 0], rot: [0, a, 0], bevel: 0.015, ...wood, dim: 0.85 });
    });
    on(k, rig, 'spine', () => {
      k.loft([[-0.17, 0.16, 0.13], [-0.1, 0.24, 0.17], [0.1, 0.27, 0.19], [0.3, 0.27, 0.18], [0.42, 0.18, 0.13], [0.48, 0.07, 0.07]], { seg: 18, square: 2.3, ...straw, paint: (x, y, z) => ({ dim: 0.78 + 0.3 * Math.abs(Math.sin(y * 60 + Math.atan2(x, z) * 9)) }) });
      for (const y of [-0.06, 0.38]) k.loft([[y, 0.262 - (y > 0 ? 0.03 : 0), 0.185 - (y > 0 ? 0.02 : 0)], [y + 0.03, 0.262 - (y > 0 ? 0.03 : 0), 0.185 - (y > 0 ? 0.02 : 0)]], { seg: 18, square: 2.3, open: true, color: '#5b4530', rough: 0.9 });
      face(0.2, 0.182, '#e9e4d2'); face(0.15, 0.19, '#b8322a'); face(0.1, 0.198, '#e9e4d2'); face(0.05, 0.206, '#b8322a');
      k.can(0.03, 0.03, 0.86, { at: [0, 0.4, 0], rot: [0, 0, Math.PI / 2], ...wood, seg: 8 });
    });
    on(k, rig, 'head', () => { k.ball([0.135, 0.15, 0.14], { at: [0, 0.11, 0], ...straw, seg: 14, rows: 10, paint: (x, y) => ({ dim: 0.8 + 0.25 * Math.abs(Math.sin(y * 70 + x * 20)) }) }); k.can(0.06, 0.06, 0.012, { at: [0, 0.11, 0.137], rot: [Math.PI / 2, 0, 0], color: '#b8322a', rough: 0.7, seg: 18 }); k.can(0.028, 0.028, 0.012, { at: [0, 0.11, 0.144], rot: [Math.PI / 2, 0, 0], color: '#e9e4d2', rough: 0.7, seg: 14 }); });
    return k;
  }

  /* ---------- a player who has been caught: a jacket in rags, green skin and claws ---------- */
  function caught() {
    const k = new CS.Sculpt(), skin = '#86a04a', coat = CS.JACKETS[CS.TEAM.zed], seed = 4.2, cloth = '#4a4337', LIT = '#b6ff2e';
    legs(k, rig, { pants: '#2f3230', skin, seed, rip: 0.8 });
    on(k, rig, 'spine', () => {
      k.loft([[-0.05, 0.152, 0.112], [0.08, 0.155, 0.114], [0.2, 0.176, 0.125], [0.32, 0.198, 0.129], [0.42, 0.192, 0.115, 0, -0.006], [0.48, 0.12, 0.088], [0.52, 0.065, 0.066]], { seg: 16, square: 2.4, rough: 0.85, paint: torn(cloth, skin, 0.5, seed) });
      k.ball([0.075, 0.11, 0.03], { at: [-0.08, 0.21, 0.1], rot: [0, -0.4, 0], color: GOO, rough: 0.3, rows: 5, seg: 9 });
      for (let i = 0; i < 4; i++) k.tube([[-0.02, 0.135 + i * 0.045, 0.134], [-0.09, 0.128 + i * 0.045, 0.134], [-0.15, 0.142 + i * 0.045, 0.092]], [0.0075, 0.009, 0.006], { color: LIT, glow: 1.4, seg: 5 });
      k.loft([[0.42, 0.115, 0.1], [0.52, 0.085, 0.08]], { seg: 12, color: coat, rough: 0.9 });
    });
    head(k, rig, { skin, eye: LIT, glow: 3, jawDrop: 0.5, size: 1.05, hair: (q) => { for (let i = 0; i < 9; i++) { const a = -2 + i * 0.5; q.tube([[Math.sin(a) * 0.07, 0.21, -Math.cos(a) * 0.08], [Math.sin(a) * 0.1, 0.25, -Math.cos(a) * 0.12], [Math.sin(a) * 0.12, 0.23, -Math.cos(a) * 0.16]], [0.016, 0.012, 0.002], { color: '#20281a', rough: 0.95, seg: 4 }); } } });
    for (const [s] of SIDES) {
      on(k, rig, 'arm' + s, () => k.loft([[0.045, 0.05, 0.055], [0, 0.066, 0.068], [-0.11, 0.058, 0.06], [-0.29, 0.042, 0.044]], { seg: 10, rough: 0.8, paint: (x, y) => (y > -0.14 + Math.sin(x * 80) * 0.02 ? { color: cloth } : { color: skin, rough: 0.55 }) }));
      on(k, rig, 'fore' + s, () => { k.loft([[0.02, 0.043, 0.045], [-0.08, 0.045, 0.047], [-0.26, 0.027, 0.03]], { seg: 9, color: skin, rough: 0.55 }); hand(k, { skin, claw: true, reach: 1.35 }); });
    }
    return k;
  }

  CS.CREW = { spitter, riot, leaper, dummy, caught };

  /* ================= claws, for your own hands ================= */

  const { BUILD, SWINGS, TIME } = CS.forge;
  BUILD.claws = () => {
    const body = new CS.Sculpt(), left = new CS.Sculpt(), SKIN = { color: '#86a04a', rough: 0.55 }, NAIL = { color: '#17150f', rough: 0.25, metal: 0.2 };
    const one = (k, s) => k.place({ scale: [s, 1, 1] }, () => {
      k.ball([0.04, 0.047, 0.02], { at: [0, 0.0, 0.02], ...SKIN, seg: 12, rows: 8 });
      k.tube([[0.004, -0.035, 0.03], [0.02, -0.03, 0.06], [0.027, -0.014, 0.08]], [0.027, 0.028, 0.03], { ...SKIN, dim: 0.9, seg: 10 });
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.019, l = 1 - Math.abs(i - 1.4) * 0.09;
        k.tube([[x, 0.03, 0.02], [x * 1.25, 0.03 + 0.04 * l, 0.014], [x * 1.45, 0.03 + 0.072 * l, -0.012], [x * 1.5, 0.03 + 0.088 * l, -0.04]], [0.0115, 0.0105, 0.0095, 0.006], { ...SKIN, dim: 0.92, seg: 7 });
        k.ball(0.0112, { at: [x * 1.25, 0.03 + 0.042 * l, 0.018], ...SKIN, dim: 0.75, seg: 7, rows: 5 });
        k.tube([[x * 1.5, 0.03 + 0.085 * l, -0.036], [x * 1.55, 0.03 + 0.098 * l, -0.066], [x * 1.55, 0.03 + 0.096 * l, -0.094]], [0.007, 0.0055, 0.0008], { ...NAIL, seg: 6 });
      }
      k.tube([[-0.034, 0.0, 0.016], [-0.056, 0.022, 0.002], [-0.058, 0.044, -0.022]], [0.0125, 0.011, 0.007], { ...SKIN, dim: 0.9, seg: 7 });
      k.tube([[-0.058, 0.042, -0.02], [-0.056, 0.054, -0.044], [-0.05, 0.056, -0.064]], [0.007, 0.005, 0.0008], { ...NAIL, seg: 6 });
      k.tube([[0.012, -0.02, 0.041], [0.004, 0.012, 0.041], [0.008, 0.03, 0.036]], [0.0025, 0.0035, 0.0015], { color: '#b6ff2e', glow: 1.4, seg: 5 });
    });
    one(body, 1); one(left, -1);
    return { body, left, pair: true, blade: [0.05, 0.16], melee: true, wrists: [[0.027, -0.014, 0.07], [-0.027, -0.014, 0.07]], at: [0.17, -0.2, -0.36], lie: [-0.18, 0.86, -0.46], shine: [0.7, 0.95, 0.3], hands: [[1], [-1], [1, -1]] };
  };
  SWINGS.claws = [
    [[0.24, [0.32, 0.02, -0.28], [0.35, 0.92, 0.1]], [0.5, [0.05, -0.08, -0.5], [-0.35, 0.5, -0.8]], [0.7, [-0.2, -0.22, -0.36], [-0.8, -0.1, -0.6]]],
    [[0.24, [0.32, 0.02, -0.28], [0.35, 0.92, 0.1]], [0.5, [0.05, -0.08, -0.5], [-0.35, 0.5, -0.8]], [0.7, [-0.2, -0.22, -0.36], [-0.8, -0.1, -0.6]]],
    [[0.26, [0.2, 0.1, -0.3], [0.1, 0.95, 0.25]], [0.52, [0.08, -0.05, -0.54], [0, 0.35, -0.94]], [0.7, [0.1, -0.26, -0.42], [0, -0.6, -0.8]]],
  ];
  TIME.claws = 0.42;
})();
