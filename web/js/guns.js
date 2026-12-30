/* Camera Shooter - the weapons in your hands and how they move.
   Gun space: -z is where the barrel points, y is up, x is right, 0 is the trigger. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp } = CS;
  const GUNMETAL = { color: '#565b5e', rough: 0.4, metal: 0.8, wear: 0.12 }, BLACK = { color: '#303335', rough: 0.55, metal: 0.4, wear: 0.03 }, POLY = { color: '#3a3c33', rough: 0.8, metal: 0.05 };
  const WOOD = { color: '#6f4526', rough: 0.5, metal: 0 }, TAPE = { color: '#4c4a3c', rough: 0.95, metal: 0 }, BRASS = { color: '#b98a3e', rough: 0.28, metal: 0.95 }, SILVER = { color: '#a6abad', rough: 0.24, metal: 0.95, wear: 0.06 };
  const GLOVE = { color: '#3a382f', rough: 0.85 }, PAD = { color: '#6d654e', rough: 0.9 };
  /* What paint sticks to. A wear of 2 or more tells the surface so: see PAINTS in arsenal.js. */
  const COATED = [GUNMETAL, POLY, WOOD], PLAIN = COATED.map((l) => l.wear);
  /* What paint for blades sticks to: spread it last. It is empty as long as there is no paint. */
  const KEEN = {};
  const keen = (edge, fn) => { const e = CS.EDGES[edge]; if (e) { KEEN.wear = 2; CS.forge.tone = '#' + new T.Color(...e.shine).getHexString(); } try { return fn(); } finally { delete KEEN.wear; CS.forge.tone = ''; } };
  const coat = (on, fn) => { COATED.forEach((l) => { if (on) l.wear = 2; }); try { return fn(); } finally { COATED.forEach((l, i) => { l.wear = PLAIN[i] || 0; }); } };
  let sleeve = '#c9762b', bare = false, cut = null;

  /* The sleeves of what you wear, cut out of the very model that everybody else sees: with its fur, its bones and its lights.
     The gloves of an outfit take their colour from its hands. An outfit starts at number 18, a jacket keeps the usual gloves. */
  const SHOULDER = 1.18, OWN = [{ ...GLOVE }, { ...PAD }], cuts = new Map();
  function sleeves(look) {
    if (cuts.has(look)) return cuts.get(look);
    const g = CS.buildModel('human', look), { position: P, normal: N, color: C, surf: S, skinIndex: B } = g.attributes, I = g.index.array, out = {}, hands = new Map(), at = (v) => new T.Vector3().fromBufferAttribute(P, v);
    for (const [side, bone, x0] of [['L', 5, 0.2], ['R', 7, -0.2]]) {
      const seat = new Map(), q = { p: [], n: [], c: [], s: [], i: [] };
      for (let t = 0; t < I.length; t += 3) {
        const tri = [I[t], I[t + 1], I[t + 2]];
        if (tri.some((v) => B.getX(v) !== bone)) continue;
        const y = tri.map((v) => P.getY(v) - SHOULDER);
        if (Math.max(...y) < -0.243) {
          /* The colour that covers the most of the hand, not its claws, bones or fur. */
          const v = tri[0], c = [C.getX(v), C.getY(v), C.getZ(v)], key = c.map((n) => Math.round(n * 12)).join(), a = at(v), big = at(tri[1]).sub(a).cross(at(tri[2]).sub(a)).length(), h = hands.get(key) || { big: 0, c, rough: S.getX(v), metal: S.getY(v) };
          h.big += big; hands.set(key, h);
          continue;
        }
        /* The fist of the model is not needed: there is a better one. */
        if (Math.min(...y) < -0.246) continue;
        for (const v of tri) {
          if (!seat.has(v)) { seat.set(v, q.p.length / 3); q.p.push(P.getX(v) - x0, P.getY(v) - SHOULDER, P.getZ(v)); q.n.push(N.getX(v), N.getY(v), N.getZ(v)); q.c.push(new T.Color().setRGB(C.getX(v), C.getY(v), C.getZ(v))); q.s.push([S.getX(v), S.getY(v), S.getZ(v), S.getW(v)]); }
          q.i.push(seat.get(v));
        }
      }
      out[side] = q;
    }
    const best = [...hands.values()].sort((a, b) => b.big - a.big)[0];
    if (CS.SUITS && CS.SUITS[look] && best) out.gloves = [1, Math.max(...best.c) < 0.05 ? 2.6 : 0.72].map((k) => ({ color: new T.Color().setRGB(...best.c.map((n) => n * k + (k > 1 ? 0.006 : 0))), rough: best.rough, metal: best.metal }));
    cuts.set(look, out);
    return out;
  }
  /* what: the number of an outfit, or just a colour. */
  function tailor(what) {
    cut = typeof what === 'number' ? sleeves(what % CS.BARE) : null;
    if (typeof what === 'string') sleeve = what;
    [GLOVE, PAD].forEach((l, i) => { delete l.metal; Object.assign(l, (cut && cut.gloves && cut.gloves[i]) || OWN[i]); });
  }

  /* Three directions into the turn that `place` wants. */
  const facing = (x, y, z) => { const e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z))); return [e.x, e.y, e.z]; };

  /* A gloved fist around a bar that runs along y. side 1 = right hand. */
  function fist(k, side, { thick = 0.02, trigger = false, open = 0 } = {}) {
    if (bare) return;
    k.place({ scale: [side, 1, 1] }, () => {
      const t = thick;
      k.ball([0.017, 0.044, 0.034], { at: [t + 0.011, 0.002, 0.012], ...GLOVE, seg: 9, rows: 6 });
      k.ball([0.011, 0.036, 0.026], { at: [t + 0.024, 0.004, 0.012], ...PAD, seg: 8, rows: 5 });
      for (let i = 0; i < 4; i++) {
        const y = 0.031 - i * 0.0195, r = 0.0102 - (i === 3 ? 0.0015 : 0), c = i % 2 ? GLOVE : { ...GLOVE, dim: 1.12 };
        if (!i && trigger) { k.tube([[t + 0.008, y + 0.006, -0.012], [t * 0.75, y + 0.012, -0.05], [t * 0.2, y + 0.012, -0.07]], [r, r, r * 0.85], { ...c, seg: 7 }); continue; }
        k.tube([[t + 0.012, y, -0.008], [t + 0.004, y, -t - 0.016], [-t * 0.35 - open * 0.02, y, -t - 0.017 - open * 0.03], [-t - 0.009 - open * 0.03, y, -0.004 - open * 0.04]], [r, r * 1.04, r, r * 0.86], { ...c, seg: 7 });
        k.ball([0.008, 0.0085, 0.009], { at: [t + 0.012, y, -t * 0.6 - 0.006], ...PAD, seg: 6, rows: 4 });
      }
      k.tube([[t + 0.006, 0.024, 0.03], [t * 0.2, 0.042, t + 0.017], [-t - 0.004, 0.044, 0.004]], [0.0135, 0.0125, 0.0095], { ...GLOVE, seg: 7 });
    });
  }
  /* Wrist to elbow, in gun space. */
  function arm(k, from, to) {
    if (bare) return;
    const m = (t) => [0, 1, 2].map((i) => lerp(from[i], to[i], t));
    k.tube([from, m(0.12), m(0.2)], [0.025, 0.03, 0.033], { ...GLOVE, seg: 10 });
    if (cut) {
      /* The cloth runs from the wrist to the elbow, with its front side up. */
      const q = to[0] >= from[0] ? cut.R : cut.L, y = new T.Vector3(...to).sub(new T.Vector3(...from)), long = y.length(), z = new T.Vector3(0, 1, 0);
      y.normalize(); z.addScaledVector(y, -z.dot(y)).normalize();
      const e = facing(y.clone().cross(z).toArray(), y.toArray(), z.toArray());
      k.place({ at: m(0.98), rot: e, scale: [1.02, (long * 0.81) / 0.235, 1.02] }, () => k.raw(q.p, q.n, q.i, { wear: 0, paint: (x, h, d, nx, ny, nz, v) => ({ color: q.c[v], rough: q.s[v][0], metal: q.s[v][1], glow: q.s[v][2], wear: q.s[v][3] }) }));
      return;
    }
    k.tube([m(0.17), m(0.2), m(0.5), m(0.8), to], [0.037, 0.04, 0.045, 0.051, 0.054], { color: sleeve, rough: 0.88, seg: 11 });
    k.tube([m(0.165), m(0.215)], 0.0415, { color: sleeve, dim: 0.62, rough: 0.9, seg: 11 });
  }

  const RIGHT = { at: [0, -0.05, 0.022], rot: [-0.3, 0, 0] };
  const rightHand = (k, trigger = true, thick = 0.017) => { k.place(RIGHT, () => fist(k, 1, { trigger, thick })); arm(k, [0.03, -0.062, 0.056], [0.13, -0.225, 0.4]); };
  const UNDER = facing([0, 1, 0], [0, 0, -1], [-1, 0, 0]);
  const leftUnder = (at, elbow = [-0.2, -0.22, 0.36], thick = 0.024) => (k) => { k.place({ at, rot: UNDER }, () => fist(k, -1, { thick })); arm(k, [at[0] - 0.012, at[1] - 0.04, at[2] + 0.052], elbow); };

  function grip(k, look, h = 0.105) { k.slab([[-0.018, 0.012], [0.024, 0.012], [0.031, -0.03], [0.044, -h], [0.002, -h - 0.008], [-0.01, -0.05]], 0.034, { rot: [0, -Math.PI / 2, 0], bevel: 0.009, ...look }); }
  function guard(k) { k.tube([[0, 0.004, -0.018], [0, -0.03, -0.024], [0, -0.034, -0.052], [0, -0.004, -0.064]], 0.0036, { ...GUNMETAL, seg: 5 }); k.tube([[0, 0.004, -0.036], [0, -0.014, -0.034], [0, -0.024, -0.04]], 0.003, { ...GUNMETAL, seg: 5 }); }
  const pipe = (k, r, z0, z1, y, look = GUNMETAL, r1 = r) => k.can(r, r1, Math.abs(z1 - z0), { at: [0, y, (z0 + z1) / 2], rot: [-Math.PI / 2, 0, 0], seg: 12, ...look });

  /* ================= the weapons ================= */

  const BUILD = {
    rifle() {
      const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt();
      body.box(0.044, 0.056, 0.215, { at: [0, 0.03, -0.05], bevel: 0.007, ...GUNMETAL });
      body.loft([[0, 0.019, 0.015], [0.2, 0.019, 0.015]], { at: [0, 0.058, 0.055], rot: [-Math.PI / 2, 0, 0], square: 3, seg: 12, ...GUNMETAL, dim: 1.15 });
      for (let i = 0; i < 6; i++) body.box(0.038, 0.004, 0.006, { at: [0, 0.074, 0.03 - i * 0.03], bevel: 0.001, ...BLACK });
      body.box(0.02, 0.012, 0.05, { at: [0.021, 0.042, -0.04], bevel: 0.003, ...BLACK });
      grip(body, POLY); guard(body);
      /* Wooden handguard with cooling slots, a wrap of tape, gas tube on top. */
      body.box(0.048, 0.05, 0.19, { at: [0, 0.03, -0.262], bevel: 0.013, ...WOOD });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) body.box(0.004, 0.012, 0.034, { at: [s * 0.0235, 0.036, -0.21 - i * 0.048], bevel: 0.002, color: '#1b130c', rough: 1 });
      body.loft([[0, 0.027, 0.028], [0.045, 0.027, 0.028]], { at: [0, 0.031, -0.32], rot: [-Math.PI / 2, 0, 0], square: 3.6, seg: 14, ...TAPE });
      pipe(body, 0.0085, -0.16, -0.4, 0.068, GUNMETAL);
      pipe(body, 0.0092, -0.16, -0.5, 0.036, GUNMETAL);
      body.box(0.026, 0.046, 0.026, { at: [0, 0.052, -0.405], bevel: 0.005, ...GUNMETAL });
      body.box(0.007, 0.062, 0.013, { at: [0, 0.069, -0.462], bevel: 0.002, ...GUNMETAL });
      for (const s of [1, -1]) body.box(0.004, 0.056, 0.013, { at: [s * 0.0095, 0.069, -0.462], bevel: 0.001, ...GUNMETAL });
      pipe(body, 0.0145, -0.49, -0.555, 0.036, GUNMETAL);
      for (let i = 0; i < 3; i++) body.box(0.032, 0.007, 0.007, { at: [0, 0.036, -0.506 - i * 0.017], bevel: 0.001, color: '#0b0c0c', rough: 0.9 });
      /* Red-dot sight. */
      body.box(0.03, 0.012, 0.062, { at: [0, 0.084, -0.05], bevel: 0.003, ...BLACK });
      for (const s of [1, -1]) body.box(0.005, 0.044, 0.036, { at: [s * 0.0175, 0.108, -0.058], bevel: 0.002, ...BLACK });
      body.box(0.04, 0.005, 0.036, { at: [0, 0.131, -0.058], bevel: 0.002, ...BLACK });
      body.ball(0.0017, { at: [0, 0.109, -0.062], color: '#ff2a12', glow: 5, seg: 6, rows: 4 });
      body.box(0.033, 0.07, 0.17, { at: [0, 0.008, 0.155], bevel: 0.012, ...WOOD, rot: [0.1, 0, 0] });
      body.tube([[-0.024, 0.02, 0.09], [-0.034, -0.03, -0.1], [-0.03, 0.01, -0.3]], 0.0045, { ...TAPE, seg: 5 });
      for (let i = 0; i < 5; i++) mag.box(0.03, 0.042, 0.06 - i * 0.001, { at: [0, -0.012 - i * 0.031, -0.098 - i * i * 0.0022], rot: [0.13 * i, 0, 0], bevel: 0.005, ...GUNMETAL, wear: 0.3 });
      mag.box(0.034, 0.013, 0.063, { at: [0, -0.155, -0.146], rot: [0.58, 0, 0], bevel: 0.004, ...BLACK });
      slide.box(0.034, 0.013, 0.02, { at: [0.022, 0.052, -0.1], bevel: 0.004, ...SILVER });
      rightHand(body);
      leftUnder([0, 0.004, -0.262])(left);
      return { body, mag, slide, left, at: [0.115, -0.15, -0.36], turn: [0.012, 0.035, 0], muzzle: [0, 0.036, -0.58], eject: [0.03, 0.05, -0.05], magAt: [0.0, -0.09, 0.14], kick: 0.022, climb: 0.035 };
    },

    shotgun() {
      const body = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), mag = new CS.Sculpt();
      body.box(0.046, 0.066, 0.2, { at: [0, 0.028, -0.045], bevel: 0.012, ...GUNMETAL, wear: 0.3 });
      body.box(0.004, 0.024, 0.066, { at: [0.0225, 0.036, -0.05], bevel: 0.001, color: '#0d0e0e', rough: 0.8 });
      guard(body);
      body.slab([[-0.02, 0.03], [0.05, 0.03], [0.1, 0.012], [0.24, 0.0], [0.24, -0.07], [0.11, -0.052], [0.055, -0.075], [0.02, -0.07], [0.012, -0.03]], 0.038, { rot: [0, -Math.PI / 2, 0], at: [0, 0.008, 0.03], bevel: 0.012, ...WOOD });
      pipe(body, 0.0135, -0.14, -0.6, 0.044, GUNMETAL);
      pipe(body, 0.0125, -0.14, -0.53, 0.013, GUNMETAL, 0.0125);
      pipe(body, 0.0155, -0.5, -0.53, 0.013, SILVER);
      body.box(0.03, 0.05, 0.014, { at: [0, 0.028, -0.49], bevel: 0.004, ...GUNMETAL });
      body.box(0.012, 0.005, 0.44, { at: [0, 0.061, -0.37], bevel: 0.001, ...GUNMETAL });
      body.ball(0.0042, { at: [0, 0.066, -0.59], ...BRASS, seg: 7, rows: 5 });
      /* Spare shells strapped to the side. */
      body.box(0.008, 0.04, 0.11, { at: [-0.026, 0.026, -0.04], bevel: 0.002, ...TAPE });
      for (let i = 0; i < 4; i++) { body.can(0.0095, 0.0095, 0.044, { at: [-0.037, 0.03, -0.004 - i * 0.024], color: '#8f221a', rough: 0.5, seg: 9 }); body.can(0.01, 0.01, 0.012, { at: [-0.037, 0.005, -0.004 - i * 0.024], ...BRASS, seg: 9 }); }
      slide.loft([[0, 0.026, 0.025], [0.15, 0.026, 0.025]], { at: [0, 0.017, -0.24], rot: [-Math.PI / 2, 0, 0], square: 2.6, seg: 14, crisp: true, ...WOOD });
      for (let i = 0; i < 6; i++) slide.loft([[0, 0.0275, 0.0265], [0.008, 0.0275, 0.0265]], { at: [0, 0.017, -0.258 - i * 0.021], rot: [-Math.PI / 2, 0, 0], square: 2.6, seg: 14, crisp: true, ...WOOD, dim: 0.6 });
      mag.can(0.0095, 0.0095, 0.05, { at: [0, -0.03, -0.09], rot: [-Math.PI / 2, 0, 0], color: '#8f221a', rough: 0.5, seg: 9 });
      mag.can(0.01, 0.01, 0.012, { at: [0, -0.03, -0.062], rot: [-Math.PI / 2, 0, 0], ...BRASS, seg: 9 });
      rightHand(body);
      leftUnder([0, -0.012, -0.315], [-0.2, -0.22, 0.32], 0.025)(left);
      return { body, mag, slide, left, at: [0.115, -0.142, -0.36], turn: [0.014, 0.035, 0], muzzle: [0, 0.044, -0.62], eject: [0.03, 0.04, -0.05], magAt: [0, -0.03, 0.22], kick: 0.07, climb: 0.14, shellByShell: true, pump: 0.085 };
    },

    sniper() {
      const body = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), mag = new CS.Sculpt(), OLIVE = { color: '#474a36', rough: 0.75, metal: 0.05, wear: 0 };
      body.slab([[-0.24, 0.022], [0.06, 0.022], [0.09, 0.008], [0.2, 0.014], [0.28, 0.02], [0.28, -0.085], [0.17, -0.055], [0.1, -0.045], [0.058, -0.098], [0.018, -0.09], [0.004, -0.03], [-0.1, -0.026], [-0.24, -0.018]], 0.046, { rot: [0, -Math.PI / 2, 0], bevel: 0.012, ...OLIVE });
      body.slab([[-0.44, 0.018], [-0.23, 0.022], [-0.23, -0.018], [-0.43, -0.008]], 0.042, { rot: [0, -Math.PI / 2, 0], bevel: 0.012, ...OLIVE });
      body.loft([[0, 0.0265, 0.028], [0.06, 0.0265, 0.027]], { at: [0, 0.002, -0.34], rot: [-Math.PI / 2, 0, 0], square: 3.2, seg: 14, ...TAPE });
      pipe(body, 0.0175, 0.02, -0.17, 0.036, GUNMETAL);
      pipe(body, 0.0135, -0.17, -0.7, 0.036, GUNMETAL, 0.0095);
      pipe(body, 0.016, -0.68, -0.76, 0.036, BLACK);
      guard(body);
      /* The scope. */
      const y = 0.094;
      for (const z of [-0.005, -0.12]) body.box(0.02, 0.05, 0.02, { at: [0, 0.066, z], bevel: 0.003, ...BLACK });
      pipe(body, 0.0165, 0.05, -0.17, y, BLACK);
      body.loft([[0, 0.0165, 0.0165], [0.03, 0.026, 0.026], [0.085, 0.027, 0.027]], { at: [0, y, -0.17], rot: [-Math.PI / 2, 0, 0], seg: 16, open: 'top', ...BLACK });
      body.loft([[0, 0.0165, 0.0165], [0.022, 0.022, 0.022], [0.05, 0.022, 0.022]], { at: [0, y, 0.05], rot: [Math.PI / 2, 0, 0], seg: 16, open: 'top', ...BLACK });
      body.can(0.02, 0.02, 0.004, { at: [0, y, 0.09], rot: [Math.PI / 2, 0, 0], color: '#16323a', rough: 0.05, metal: 0.6, seg: 16 });
      body.can(0.0245, 0.0245, 0.004, { at: [0, y, -0.245], rot: [Math.PI / 2, 0, 0], color: '#3a2350', rough: 0.05, metal: 0.6, seg: 16 });
      body.can(0.011, 0.011, 0.022, { at: [0, y + 0.024, -0.06], ...BLACK, seg: 10 });
      body.can(0.011, 0.011, 0.022, { at: [0.026, y, -0.06], rot: [0, 0, Math.PI / 2], ...BLACK, seg: 10 });
      for (const s of [1, -1]) body.tube([[s * 0.012, -0.012, -0.42], [s * 0.022, -0.026, -0.3]], 0.0055, { ...GUNMETAL, seg: 6 });
      slide.can(0.0075, 0.0075, 0.07, { at: [0, 0.05, 0.045], rot: [Math.PI / 2, 0, 0], ...SILVER, seg: 8 });
      slide.tube([[0.008, 0.046, 0.06], [0.04, 0.036, 0.062], [0.052, 0.024, 0.064]], 0.0052, { ...SILVER, seg: 7 });
      slide.ball(0.0115, { at: [0.056, 0.018, 0.065], ...BLACK, seg: 9, rows: 6 });
      mag.box(0.032, 0.05, 0.075, { at: [0, -0.045, -0.12], bevel: 0.005, ...BLACK });
      rightHand(body);
      leftUnder([0, -0.012, -0.3], [-0.2, -0.22, 0.34], 0.025)(left);
      return { body, mag, slide, left, at: [0.118, -0.165, -0.37], turn: [0.012, 0.03, 0], muzzle: [0, 0.036, -0.78], eject: [0.03, 0.05, -0.02], magAt: [0, -0.035, 0.18], kick: 0.075, climb: 0.13, boltAction: 0.075 };
    },

    pistol() {
      const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt();
      body.box(0.026, 0.022, 0.158, { at: [0, 0.014, -0.075], bevel: 0.005, ...POLY });
      grip(body, POLY, 0.1); guard(body);
      body.box(0.016, 0.014, 0.05, { at: [0, 0.001, -0.125], bevel: 0.003, ...BLACK });
      body.can(0.005, 0.005, 0.006, { at: [0, 0.001, -0.153], rot: [Math.PI / 2, 0, 0], color: '#fff3c8', glow: 1.4, seg: 8 });
      slide.box(0.028, 0.032, 0.188, { at: [0, 0.041, -0.068], bevel: 0.006, ...GUNMETAL });
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) slide.box(0.002, 0.022, 0.0035, { at: [s * 0.0145, 0.041, 0.018 - i * 0.0075], rot: [0.2, 0, 0], bevel: 0.0005, ...BLACK });
      slide.box(0.003, 0.016, 0.042, { at: [0.0135, 0.047, -0.062], bevel: 0.001, ...SILVER });
      slide.box(0.006, 0.01, 0.009, { at: [0, 0.061, -0.15], bevel: 0.001, ...BLACK });
      slide.ball(0.0019, { at: [0, 0.0645, -0.145], color: '#a8ff5a', glow: 3, seg: 6, rows: 4 });
      for (const s of [1, -1]) { slide.box(0.007, 0.01, 0.01, { at: [s * 0.0075, 0.061, 0.016], bevel: 0.001, ...BLACK }); slide.ball(0.0017, { at: [s * 0.0075, 0.0625, 0.0215], color: '#a8ff5a', glow: 3, seg: 6, rows: 4 }); }
      pipe(body, 0.0072, -0.13, -0.166, 0.043, SILVER);
      mag.box(0.022, 0.09, 0.034, { at: [0, -0.05, 0.022], rot: [-0.3, 0, 0], bevel: 0.004, ...GUNMETAL });
      mag.box(0.028, 0.012, 0.044, { at: [0, -0.108, 0.041], rot: [-0.3, 0, 0], bevel: 0.004, ...BLACK });
      rightHand(body);
      /* The other hand wraps the first one. */
      left.place({ at: [-0.012, -0.062, 0.012], rot: [-0.3, -0.35, 0] }, () => fist(left, -1, { thick: 0.027 }));
      arm(left, [-0.045, -0.078, 0.04], [-0.2, -0.24, 0.32]);
      return { body, mag, slide, left, at: [0.085, -0.118, -0.44], turn: [0.01, 0.02, 0], muzzle: [0, 0.043, -0.18], eject: [0.02, 0.055, -0.05], magAt: [0.01, -0.05, 0.03], kick: 0.035, climb: 0.13, slip: 0.034 };
    },

    /* The gold one is the same gun in better clothes. */
    revolver(STEEL = { color: '#8d9294', rough: 0.24, metal: 0.95, wear: 0.12 }, HANDLE = WOOD) {
      const body = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), mag = new CS.Sculpt();
      body.slab([[-0.09, 0.066], [0.018, 0.066], [0.028, 0.05], [0.03, 0.02], [0.012, 0.0], [-0.066, 0.0], [-0.09, 0.012]], 0.026, { rot: [0, -Math.PI / 2, 0], bevel: 0.005, ...STEEL });
      pipe(body, 0.0118, -0.085, -0.265, 0.049, STEEL);
      body.box(0.013, 0.014, 0.18, { at: [0, 0.065, -0.17], bevel: 0.003, ...STEEL });
      body.box(0.016, 0.02, 0.13, { at: [0, 0.029, -0.15], bevel: 0.006, ...STEEL });
      for (let i = 0; i < 4; i++) body.box(0.0135, 0.005, 0.016, { at: [0, 0.064, -0.1 - i * 0.036], bevel: 0.001, color: '#101112', rough: 0.8 });
      body.box(0.004, 0.013, 0.014, { at: [0, 0.078, -0.252], bevel: 0.001, color: '#c33a1a', rough: 0.5, glow: 0.3 });
      body.box(0.02, 0.008, 0.012, { at: [0, 0.071, 0.01], bevel: 0.002, ...BLACK });
      body.slab([[-0.012, 0.012], [0.024, 0.014], [0.034, -0.012], [0.03, -0.04], [0.052, -0.098], [0.016, -0.11], [-0.002, -0.05]], 0.036, { rot: [0, -Math.PI / 2, 0], bevel: 0.012, ...HANDLE });
      guard(body);
      /* Drum. */
      slide.loft([[-0.026, 0.0215, 0.0215], [-0.022, 0.0235, 0.0235], [0.022, 0.0235, 0.0235], [0.026, 0.0215, 0.0215]], { rot: [Math.PI / 2, 0, 0], seg: 18, crisp: true, ...STEEL });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; slide.can(0.0052, 0.0052, 0.002, { at: [Math.sin(a) * 0.0145, Math.cos(a) * 0.0145, 0.0268], rot: [Math.PI / 2, 0, 0], ...BRASS, seg: 8 }); slide.can(0.0046, 0.0046, 0.002, { at: [Math.sin(a) * 0.0145, Math.cos(a) * 0.0145, -0.0268], rot: [Math.PI / 2, 0, 0], color: '#0c0c0c', seg: 8 }); slide.box(0.007, 0.007, 0.034, { at: [Math.sin(a + 0.52) * 0.0235, Math.cos(a + 0.52) * 0.0235, -0.006], rot: [0, 0, -a - 0.52], bevel: 0.003, color: '#3c3f41', metal: 0.9, rough: 0.4 }); }
      mag.tube([[0, 0, 0], [0, 0.018, 0.008], [0, 0.026, 0.018]], [0.005, 0.0045, 0.0055], { at: [0, 0.05, 0.026], ...STEEL, seg: 6 });
      rightHand(body, true, 0.018);
      left.place({ at: [-0.012, -0.062, 0.012], rot: [-0.3, -0.35, 0] }, () => fist(left, -1, { thick: 0.028 }));
      arm(left, [-0.045, -0.078, 0.04], [-0.2, -0.24, 0.32]);
      return { body, mag, slide, left, at: [0.085, -0.122, -0.44], turn: [0.01, 0.02, 0], muzzle: [0, 0.049, -0.28], eject: null, magAt: [-0.03, 0.06, -0.03], kick: 0.05, climb: 0.3, drum: [0, 0.034, -0.036] };
    },

    katana() {
      const body = new CS.Sculpt(), n = 13, curve = (t) => t * t * 0.055, back = [], edge = [];
      for (let i = 0; i <= n; i++) { const t = i / n; back.push([0.011 + curve(t), 0.075 + t * 0.7]); edge.push([-0.014 + curve(t) + (t > 0.92 ? (t - 0.92) * 0.3 : 0), 0.075 + t * 0.69]); }
      body.slab([...back, ...edge.reverse()], 0.0062, { rot: [0, -Math.PI / 2, 0], bevel: 0.0024, color: '#c6cdd0', rough: 0.14, metal: 0.98, paint: (x) => ({ dim: x < -0.004 ? 1.35 : 0.85 }), ...KEEN });
      body.can(0.034, 0.034, 0.007, { at: [0, 0.068, 0], seg: 16, color: '#3a3126', rough: 0.4, metal: 0.8, wear: 0.3 });
      body.can(0.018, 0.017, 0.014, { at: [0, 0.079, 0], seg: 10, ...BRASS });
      body.loft([[-0.17, 0.0125, 0.0165], [0.062, 0.0125, 0.0165]], { seg: 12, color: '#1a1716', rough: 0.9 });
      for (let i = 0; i < 9; i++) body.box(0.0275, 0.009, 0.035, { at: [0, -0.155 + i * 0.026, 0], rot: [i % 2 ? 0.45 : -0.45, 0, 0], bevel: 0.003, color: '#6b1d18', rough: 0.85 });
      body.can(0.0165, 0.0165, 0.012, { at: [0, -0.174, 0], seg: 10, ...BRASS });
      body.place({ at: [0, 0.02, 0] }, () => fist(body, 1, { thick: 0.016 }));
      body.place({ at: [0, -0.105, 0] }, () => fist(body, -1, { thick: 0.016 }));
      return { body, blade: [0.09, 0.77], melee: true, wrists: [[0.028, 0.008, 0.05], [-0.028, -0.117, 0.05]], at: [0.15, -0.25, -0.44], lie: [-0.34, 0.78, -0.52] };
    },

    knife() {
      const body = new CS.Sculpt();
      body.slab([[0.013, 0.05], [0.013, 0.17], [0.006, 0.2], [-0.002, 0.222], [-0.012, 0.196], [-0.0165, 0.15], [-0.0165, 0.05]], 0.0055, { rot: [0, -Math.PI / 2, 0], bevel: 0.0024, color: '#aeb5b8', rough: 0.2, metal: 0.95, wear: 0.08, paint: (x) => ({ dim: x < -0.006 ? 1.3 : 0.7 }), ...KEEN });
      for (let i = 0; i < 5; i++) body.box(0.0065, 0.008, 0.006, { at: [0, 0.066 + i * 0.013, 0.0125], rot: [0.78, 0, 0], bevel: 0.001, color: '#2b2e30', metal: 0.8, rough: 0.5 });
      body.box(0.016, 0.009, 0.056, { at: [0, 0.047, 0], bevel: 0.003, ...GUNMETAL });
      body.loft([[-0.07, 0.013, 0.0155], [-0.03, 0.0125, 0.017], [0.01, 0.0125, 0.0155], [0.045, 0.0125, 0.016]], { seg: 12, color: '#3b2a1c', rough: 0.85 });
      for (let i = 0; i < 7; i++) body.loft([[0, 0.0136, 0.0178], [0.006, 0.0136, 0.0178]], { at: [0, -0.06 + i * 0.015, 0], seg: 12, ...TAPE, dim: 0.8 });
      body.can(0.015, 0.012, 0.014, { at: [0, -0.077, 0], seg: 10, ...GUNMETAL });
      fist(body, 1, { thick: 0.015 });
      return { body, blade: [0.05, 0.22], melee: true, wrists: [[0.027, -0.012, 0.05]], at: [0.17, -0.2, -0.4], lie: [-0.42, 0.66, -0.62] };
    },
  };

  /* The rocket launcher: tube, sights and grips. It is also what lies on the ground until you find it. */
  const TUBE = { color: '#4c5436', rough: 0.6, metal: 0.35, wear: 0.16 }, HOT = { color: '#c2571a', rough: 0.45, metal: 0.2, wear: 0.05 }, TUBE_Y = 0.07;
  CS.makeLauncher = (k) => {
    const ring = (z0, z1, r, look) => pipe(k, r, z0, z1, TUBE_Y, look);
    k.loft([[0, 0.043, 0.043], [0.66, 0.043, 0.043]], { at: [0, TUBE_Y, 0.2], rot: [-Math.PI / 2, 0, 0], seg: 20, open: true, ...TUBE });
    k.loft([[0, 0.036, 0.036], [0.66, 0.036, 0.036]], { at: [0, TUBE_Y, -0.46], rot: [Math.PI / 2, 0, 0], seg: 16, open: true, color: '#0b0b0a', rough: 0.95 });
    /* The bell at the back, where the fire comes out. */
    k.loft([[0, 0.044, 0.044], [0.05, 0.05, 0.05], [0.12, 0.068, 0.068]], { at: [0, TUBE_Y, 0.19], rot: [Math.PI / 2, 0, 0], seg: 20, open: true, ...GUNMETAL });
    k.loft([[0, 0.064, 0.064], [0.11, 0.036, 0.036]], { at: [0, TUBE_Y, 0.308], rot: [-Math.PI / 2, 0, 0], seg: 20, open: true, color: '#14100c', rough: 0.95 });
    ring(-0.44, -0.475, 0.049, GUNMETAL);
    ring(-0.385, -0.405, 0.0455, HOT);
    ring(-0.3, -0.31, 0.0455, HOT);
    ring(0.17, 0.205, 0.0485, GUNMETAL);
    k.loft([[0, 0.05, 0.05], [0.2, 0.05, 0.05]], { at: [0, TUBE_Y, 0.02], rot: [-Math.PI / 2, 0, 0], seg: 18, color: '#5d4a33', rough: 0.95 });
    for (let i = 0; i < 6; i++) ring(-0.005 - i * 0.032, -0.012 - i * 0.032, 0.0515, { color: '#483822', rough: 1 });
    k.box(0.034, 0.03, 0.12, { at: [0, 0.018, -0.015], bevel: 0.006, ...GUNMETAL });
    /* Sights, folded out to the left, and a strap. */
    k.box(0.03, 0.02, 0.07, { at: [-0.045, TUBE_Y + 0.032, -0.09], bevel: 0.004, ...BLACK });
    k.box(0.006, 0.055, 0.045, { at: [-0.052, TUBE_Y + 0.066, -0.1], bevel: 0.002, ...BLACK });
    for (const [y, z] of [[0.04, 0], [0.092, 0]]) k.box(0.034, 0.006, 0.006, { at: [-0.068, TUBE_Y + y, -0.1 + z], bevel: 0.001, ...BLACK });
    k.box(0.006, 0.056, 0.006, { at: [-0.085, TUBE_Y + 0.066, -0.1], bevel: 0.001, ...BLACK });
    k.box(0.004, 0.03, 0.006, { at: [0, TUBE_Y + 0.056, -0.42], bevel: 0.001, ...GUNMETAL });
    k.tube([[0.02, TUBE_Y - 0.046, 0.16], [0.03, -0.06, 0.02], [0.03, -0.045, -0.2], [0.012, TUBE_Y - 0.046, -0.36]], 0.006, { ...TAPE, seg: 5 });
    k.box(0.05, 0.002, 0.075, { at: [0.0425, TUBE_Y, -0.24], rot: [0, 0, Math.PI / 2], bevel: 0.0005, color: '#c9b13a', rough: 0.7 });
  };
  /* One rocket, nose towards -z. Its middle is 0. */
  CS.makeRocket = (k, fins = true) => {
    const lay = { rot: [-Math.PI / 2, 0, 0], seg: 16 };
    k.loft([[0, 0.031, 0.031], [0.2, 0.031, 0.031]], { at: [0, 0, 0.12], ...lay, color: '#6b7046', rough: 0.55, metal: 0.3, wear: 0.1 });
    k.loft([[0, 0.031, 0.031], [0.03, 0.046, 0.046], [0.09, 0.05, 0.05], [0.16, 0.036, 0.036], [0.21, 0.012, 0.012], [0.225, 0.009, 0.009]], { at: [0, 0, -0.08], ...lay, color: '#50592f', rough: 0.5, metal: 0.35, wear: 0.1 });
    k.loft([[0, 0.0475, 0.0475], [0.018, 0.0505, 0.0505]], { at: [0, 0, -0.118], ...lay, open: true, ...HOT });
    k.can(0.007, 0.004, 0.03, { at: [0, 0, -0.315], rot: [-Math.PI / 2, 0, 0], seg: 8, ...SILVER });
    k.can(0.022, 0.028, 0.03, { at: [0, 0, 0.135], rot: [-Math.PI / 2, 0, 0], seg: 12, ...BLACK });
    if (fins) for (let i = 0; i < 4; i++) k.place({ rot: [0, 0, (i * Math.PI) / 2 + 0.785] }, () => k.slab([[0.05, 0.03], [0.14, 0.03], [0.15, 0.085], [0.1, 0.085]], 0.004, { rot: [0, -Math.PI / 2, 0], bevel: 0.001, ...GUNMETAL }));
  };
  /* ---------- the ones you unlock ---------- */
  BUILD.gold = () => BUILD.revolver({ color: '#d9a021', rough: 0.2, metal: 0.95, wear: 0.05 }, { color: '#efe7d2', rough: 0.35 });

  BUILD.uzi = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt();
    body.box(0.04, 0.05, 0.25, { at: [0, 0.036, -0.055], bevel: 0.006, ...GUNMETAL, wear: 0.25 });
    body.box(0.034, 0.012, 0.24, { at: [0, 0.066, -0.055], bevel: 0.004, ...GUNMETAL, dim: 1.12 });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) body.box(0.003, 0.005, 0.15, { at: [s * 0.0205, 0.022 + i * 0.0095, -0.09], bevel: 0.001, ...BLACK }); body.box(0.006, 0.03, 0.016, { at: [s * 0.013, 0.083, 0.045], bevel: 0.002, ...BLACK }); body.box(0.005, 0.026, 0.012, { at: [s * 0.011, 0.082, -0.165], bevel: 0.002, ...BLACK }); }
    body.box(0.0035, 0.02, 0.005, { at: [0, 0.08, -0.165], bevel: 0.001, ...SILVER });
    body.box(0.003, 0.02, 0.05, { at: [0.021, 0.045, -0.045], bevel: 0.001, color: '#0c0d0d', rough: 0.85 });
    pipe(body, 0.016, -0.178, -0.206, 0.04, BLACK);
    pipe(body, 0.0088, -0.2, -0.262, 0.04, GUNMETAL);
    /* The magazine goes up through the handle. */
    body.box(0.034, 0.1, 0.05, { at: [0, -0.034, 0.016], rot: [-0.12, 0, 0], bevel: 0.009, ...POLY });
    for (let i = 0; i < 5; i++) body.box(0.0355, 0.004, 0.04, { at: [0, -0.02 - i * 0.012, 0.0155 + i * 0.0014], rot: [-0.12, 0, 0], bevel: 0.001, ...BLACK });
    guard(body);
    /* Folded metal stock. */
    for (const s of [1, -1]) body.box(0.004, 0.013, 0.2, { at: [s * 0.0225, 0.004, -0.02], bevel: 0.001, ...GUNMETAL, dim: 0.85 });
    body.box(0.05, 0.04, 0.007, { at: [0, 0.008, 0.083], bevel: 0.003, ...GUNMETAL, dim: 0.85 });
    mag.box(0.024, 0.19, 0.036, { at: [0, -0.11, 0.0255], rot: [-0.12, 0, 0], bevel: 0.004, ...GUNMETAL, wear: 0.3 });
    mag.box(0.03, 0.012, 0.043, { at: [0, -0.205, 0.037], rot: [-0.12, 0, 0], bevel: 0.004, ...BLACK });
    slide.can(0.009, 0.011, 0.018, { at: [0, 0.081, -0.085], seg: 10, ...BLACK });
    rightHand(body, true, 0.02);
    left.place({ at: [-0.012, -0.055, 0.004], rot: [-0.14, -0.35, 0] }, () => fist(left, -1, { thick: 0.03 }));
    arm(left, [-0.045, -0.072, 0.035], [-0.2, -0.24, 0.32]);
    return { body, mag, slide, left, at: [0.09, -0.125, -0.42], turn: [0.012, 0.03, 0], muzzle: [0, 0.04, -0.275], eject: [0.03, 0.05, -0.045], magAt: [0.01, -0.06, 0.03], kick: 0.016, climb: 0.04, slip: 0.035 };
  };

  BUILD.lmg = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), OLIVE = { color: '#565b3c', rough: 0.7, metal: 0.25, wear: 0.15 };
    body.box(0.056, 0.074, 0.3, { at: [0, 0.03, -0.09], bevel: 0.008, ...GUNMETAL, wear: 0.2 });
    body.box(0.06, 0.016, 0.17, { at: [0, 0.074, -0.1], rot: [0.02, 0, 0], bevel: 0.005, ...GUNMETAL, dim: 1.15 });
    grip(body, POLY); guard(body);
    /* Barrel in a jacket full of holes, legs folded underneath. */
    pipe(body, 0.0225, -0.235, -0.46, 0.04, GUNMETAL);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI * 1.3 - Math.PI * 0.65; body.ball([0.006, 0.006, 0.0095], { at: [Math.sin(a) * 0.0205, 0.04 + Math.cos(a) * 0.0205, -0.265 - i * 0.042], color: '#0b0c0c', rough: 0.95, seg: 7, rows: 5 }); }
    pipe(body, 0.0115, -0.45, -0.6, 0.04, GUNMETAL);
    pipe(body, 0.0175, -0.585, -0.645, 0.04, BLACK, 0.014);
    body.box(0.006, 0.05, 0.012, { at: [0, 0.075, -0.45], bevel: 0.002, ...GUNMETAL });
    for (const s of [1, -1]) body.tube([[s * 0.012, 0.014, -0.45], [s * 0.022, -0.002, -0.3], [s * 0.024, -0.004, -0.22]], 0.0058, { ...GUNMETAL, seg: 6 });
    /* Carrying handle. */
    body.tube([[0.012, 0.075, -0.2], [0.02, 0.118, -0.19], [0.02, 0.121, -0.1], [0.012, 0.08, -0.08]], 0.0062, { ...BLACK, seg: 7 });
    for (const s of [1, -1]) body.box(0.005, 0.03, 0.014, { at: [s * 0.012, 0.094, 0.03], bevel: 0.002, ...BLACK });
    body.slab([[0.05, 0.05], [0.24, 0.045], [0.25, -0.055], [0.2, -0.06], [0.14, -0.015], [0.05, -0.002]], 0.04, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...OLIVE });
    /* A box of bullets, and the belt climbing out of it. */
    mag.box(0.082, 0.1, 0.105, { at: [-0.012, -0.066, -0.13], bevel: 0.008, ...OLIVE });
    mag.box(0.085, 0.014, 0.108, { at: [-0.012, -0.02, -0.13], bevel: 0.004, ...OLIVE, dim: 0.8 });
    mag.box(0.03, 0.03, 0.003, { at: [-0.012, -0.066, -0.184], bevel: 0.001, color: '#d8c64a', rough: 0.8 });
    for (let i = 0; i < 6; i++) { const k = i / 5; mag.can(0.0062, 0.0062, 0.05, { at: [-0.06 + k * 0.032, -0.014 + k * 0.062, -0.13], rot: [Math.PI / 2, 0, 0], ...BRASS, seg: 8 }); mag.can(0.0045, 0.0014, 0.02, { at: [-0.06 + k * 0.032, -0.014 + k * 0.062, -0.163], rot: [-Math.PI / 2, 0, 0], color: '#a5552a', rough: 0.4, metal: 0.8, seg: 7 }); }
    slide.box(0.03, 0.011, 0.02, { at: [0.036, 0.046, -0.08], bevel: 0.004, ...SILVER });
    rightHand(body);
    leftUnder([0, 0.002, -0.3], [-0.2, -0.22, 0.32], 0.026)(left);
    return { body, mag, slide, left, at: [0.12, -0.16, -0.36], turn: [0.012, 0.035, 0], muzzle: [0, 0.04, -0.66], eject: [0.03, 0.04, -0.07], magAt: [-0.03, -0.1, 0.17], kick: 0.024, climb: 0.03 };
  };

  BUILD.crossbow = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), LIMB = { color: '#2b2f31', rough: 0.45, metal: 0.4, wear: 0.05 }, RED = { color: '#b02a1c', rough: 0.55 };
    body.box(0.036, 0.04, 0.42, { at: [0, 0.018, -0.2], bevel: 0.01, ...WOOD });
    body.box(0.03, 0.01, 0.4, { at: [0, 0.041, -0.2], bevel: 0.003, ...GUNMETAL });
    body.slab([[-0.02, 0.036], [0.06, 0.036], [0.25, 0.03], [0.25, -0.05], [0.13, -0.03], [0.05, -0.052], [0.018, -0.05], [0.01, -0.01]], 0.036, { rot: [0, -Math.PI / 2, 0], bevel: 0.011, ...WOOD });
    grip(body, WOOD); guard(body);
    /* The bow, bent back, with a wheel at each end and the string pulled to the trigger. */
    body.box(0.05, 0.036, 0.034, { at: [0, 0.028, -0.4], bevel: 0.006, ...GUNMETAL });
    for (const s of [1, -1]) {
      body.tube([[s * 0.02, 0.03, -0.405], [s * 0.09, 0.03, -0.412], [s * 0.155, 0.03, -0.385], [s * 0.205, 0.03, -0.325]], [0.0115, 0.0105, 0.0085, 0.006], { ...LIMB, seg: 8 });
      body.tube([[s * 0.075, 0.03, -0.4125], [s * 0.095, 0.03, -0.4115]], 0.0125, { ...RED, seg: 8 });
      body.can(0.017, 0.017, 0.008, { at: [s * 0.207, 0.03, -0.318], seg: 14, ...SILVER });
      body.tube([[s * 0.2, 0.034, -0.306], [s * 0.1, 0.045, -0.18], [s * 0.004, 0.053, -0.062]], 0.0019, { color: '#e4ddc8', rough: 0.8, seg: 5 });
    }
    body.box(0.022, 0.024, 0.03, { at: [0, 0.055, -0.045], bevel: 0.004, ...GUNMETAL });
    /* Foot loop and a small sight. */
    body.tube([[0.022, 0.02, -0.415], [0.03, -0.012, -0.455], [0, -0.022, -0.475], [-0.03, -0.012, -0.455], [-0.022, 0.02, -0.415]], 0.0048, { ...GUNMETAL, seg: 6 });
    for (const s of [1, -1]) body.box(0.004, 0.032, 0.02, { at: [s * 0.014, 0.084, -0.03], bevel: 0.001, ...BLACK });
    body.box(0.032, 0.004, 0.02, { at: [0, 0.101, -0.03], bevel: 0.001, ...BLACK });
    body.ball(0.0018, { at: [0, 0.084, -0.034], color: '#ff2a12', glow: 5, seg: 6, rows: 4 });
    /* The bolt. */
    pipe(mag, 0.0042, -0.075, -0.44, 0.053, { color: '#c9b48a', rough: 0.6 });
    mag.can(0.0085, 0.0008, 0.034, { at: [0, 0.053, -0.456], rot: [-Math.PI / 2, 0, 0], seg: 4, ...SILVER });
    for (let i = 0; i < 3; i++) mag.place({ at: [0, 0.053, 0], rot: [0, 0, (i * Math.PI * 2) / 3] }, () => mag.box(0.0016, 0.013, 0.05, { at: [0, 0.009, -0.11], bevel: 0.0005, ...RED }));
    slide.box(0.004, 0.012, 0.012, { at: [0, 0.071, -0.04], bevel: 0.001, ...SILVER });
    rightHand(body);
    leftUnder([0, -0.004, -0.25], [-0.2, -0.22, 0.32], 0.022)(left);
    return { body, mag, slide, left, at: [0.12, -0.15, -0.36], turn: [0.016, 0.035, 0], muzzle: [0, 0.053, -0.47], magAt: [0, 0.03, -0.2], kick: 0.04, climb: 0.07, tube: true, quiet: true };
  };

  const RAY = '#66ff9a';
  BUILD.raygun = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), SHELL = { color: '#c23b22', rough: 0.3, metal: 0.45, wear: 0.06 }, LIGHT = { color: RAY, glow: 2.6, rough: 0.4 };
    const lay = (y, z) => ({ at: [0, y, z], rot: [-Math.PI / 2, 0, 0], seg: 20 });
    /* A fat round body with a fin, like something out of an old comic. */
    body.loft([[0, 0.013, 0.013], [0.012, 0.021, 0.021], [0.05, 0.027, 0.027], [0.1, 0.029, 0.029], [0.15, 0.023, 0.023], [0.175, 0.015, 0.015]], { ...lay(0.046, 0.045), ...SHELL });
    /* A dial at the back, facing you. */
    body.can(0.0165, 0.0165, 0.008, { at: [0, 0.046, 0.046], rot: [Math.PI / 2, 0, 0], seg: 18, ...SILVER });
    body.can(0.0115, 0.0115, 0.004, { at: [0, 0.046, 0.0515], rot: [Math.PI / 2, 0, 0], seg: 16, ...LIGHT, glow: 1.5 });
    body.box(0.0018, 0.009, 0.002, { at: [0.002, 0.049, 0.0542], rot: [0, 0, -0.5], bevel: 0.0004, color: '#0d1210', rough: 0.6 });
    for (const z of [-0.02, -0.075]) body.loft([[0, 0.0305, 0.0305], [0.007, 0.0305, 0.0305]], { ...lay(0.046, z), ...SILVER });
    body.slab([[0.045, 0.02], [-0.02, 0.028], [-0.03, 0.0], [0.03, 0.0]], 0.006, { rot: [0, -Math.PI / 2, 0], at: [0, 0.071, -0.02], bevel: 0.002, ...SILVER });
    grip(body, { color: '#2e2c33', rough: 0.7 }); guard(body);
    pipe(body, 0.0095, -0.12, -0.235, 0.046, SILVER);
    for (let i = 0; i < 4; i++) { pipe(body, 0.024 - i * 0.0035, -0.14 - i * 0.024, -0.146 - i * 0.024, 0.046, SILVER); pipe(body, 0.0135, -0.149 - i * 0.024, -0.16 - i * 0.024, 0.046, LIGHT); }
    body.ball(0.0135, { at: [0, 0.046, -0.243], ...LIGHT, glow: 3.4, seg: 14, rows: 10 });
    for (const s of [1, -1]) { body.can(0.017, 0.017, 0.006, { at: [s * 0.028, 0.046, -0.047], rot: [0, 0, Math.PI / 2], seg: 16, ...SILVER }); body.can(0.011, 0.011, 0.009, { at: [s * 0.0285, 0.046, -0.045], rot: [0, 0, Math.PI / 2], seg: 14, ...LIGHT }); }
    /* A glass battery that you swap. */
    mag.can(0.0115, 0.0115, 0.056, { at: [0, 0.005, -0.082], seg: 14, ...LIGHT, glow: 1.6 });
    mag.can(0.014, 0.014, 0.01, { at: [0, -0.026, -0.082], seg: 14, ...SILVER });
    slide.box(0.008, 0.01, 0.014, { at: [0, 0.076, 0.02], bevel: 0.002, ...SILVER });
    rightHand(body, true, 0.018);
    left.place({ at: [-0.012, -0.062, 0.012], rot: [-0.3, -0.35, 0] }, () => fist(left, -1, { thick: 0.028 }));
    arm(left, [-0.045, -0.078, 0.04], [-0.2, -0.24, 0.32]);
    return { body, mag, slide, left, at: [0.1, -0.142, -0.42], turn: [0.045, 0.1, 0], muzzle: [0, 0.046, -0.26], magAt: [0, -0.04, -0.06], kick: 0.03, climb: 0.1, slip: 0.012, glow: RAY };
  };

  BUILD.rocket = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt();
    CS.makeLauncher(body);
    grip(body, WOOD); guard(body);
    mag.place({ at: [0, TUBE_Y, -0.41] }, () => CS.makeRocket(mag, false));
    slide.box(0.012, 0.024, 0.016, { at: [0, 0.03, 0.055], rot: [-0.5, 0, 0], bevel: 0.003, ...GUNMETAL });
    rightHand(body);
    leftUnder([0, 0.012, -0.24], [-0.2, -0.26, 0.2], 0.042)(left);
    return { body, mag, slide, left, at: [0.185, -0.195, -0.43], turn: [0.03, 0.045, 0], muzzle: [0, TUBE_Y, -0.62], magAt: [0, 0.01, -0.34], kick: 0.1, climb: 0.2, tube: true, aim: { x: 0.075, y: -TUBE_Y - 0.078, z: -0.42 } };
  };

  CS.makeGrenade = (k) => {
    k.with({ color: '#3f4a2c', rough: 0.6, metal: 0.4, wear: 0.24 }, () => {
      k.loft([[-0.04, 0.016, 0.016], [-0.032, 0.026, 0.026], [-0.008, 0.032, 0.032], [0.014, 0.0305, 0.0305], [0.032, 0.022, 0.022], [0.04, 0.014, 0.014]], { seg: 14 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.tube([[Math.sin(a) * 0.026, -0.03, Math.cos(a) * 0.026], [Math.sin(a) * 0.0335, -0.004, Math.cos(a) * 0.0335], [Math.sin(a) * 0.025, 0.028, Math.cos(a) * 0.025]], 0.0032, { dim: 0.7, seg: 4 }); }
    });
    k.can(0.012, 0.012, 0.02, { at: [0, 0.048, 0], seg: 10, ...GUNMETAL });
    k.slab([[-0.004, 0.0], [0.03, -0.008], [0.036, -0.05], [0.031, -0.05], [0.026, -0.013], [-0.004, -0.007]], 0.011, { at: [0, 0.062, 0], bevel: 0.0015, ...GUNMETAL });
    const ring = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.283; ring.push([-0.021 + Math.cos(a) * 0.011, 0.05 + Math.sin(a) * 0.011, 0.003]); }
    k.tube(ring, 0.0016, { ...SILVER, seg: 4 });
  };

  const KIT = {
    grenade() {
      const g = new CS.Sculpt(), hand = new CS.Sculpt();
      CS.makeGrenade(g);
      hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.03 }));
      return { item: g, hand, wrist: [-0.022, -0.01, 0.062] };
    },
    medkit() {
      const g = new CS.Sculpt(), hand = new CS.Sculpt();
      g.can(0.0155, 0.0155, 0.1, { seg: 12, color: '#d9d6c9', rough: 0.35 });
      g.can(0.0162, 0.0162, 0.044, { at: [0, 0.006, 0], seg: 12, color: '#3fae5a', glow: 0.5, rough: 0.15 });
      g.can(0.0175, 0.0175, 0.014, { at: [0, -0.05, 0], seg: 12, color: '#b0281d', rough: 0.4 });
      g.can(0.0105, 0.0085, 0.024, { at: [0, 0.062, 0], seg: 10, ...BLACK });
      g.can(0.0014, 0.0008, 0.032, { at: [0, 0.088, 0], seg: 6, ...SILVER });
      hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.0155 }));
      return { item: g, hand, wrist: [-0.012, -0.01, 0.055] };
    },
  };

  /* ================= moving them ================= */

  const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const bump = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));
  const v3 = (a) => new T.Vector3(...a);

  /* Swings: hand position and blade direction at a few moments. */
  const SWINGS = {
    katana: [
      [[0.16, [0.34, -0.08, -0.32], [0.82, 0.55, -0.05]], [0.42, [0.1, -0.1, -0.5], [0.02, 0.22, -1]], [0.6, [-0.27, -0.2, -0.4], [-0.95, -0.12, -0.28]]],
      [[0.16, [-0.24, -0.06, -0.34], [-0.85, 0.5, -0.1]], [0.42, [0.04, -0.12, -0.5], [0, 0.12, -1]], [0.6, [0.32, -0.22, -0.38], [0.92, -0.25, -0.3]]],
      [[0.18, [0.1, 0.1, -0.36], [0.12, 0.95, 0.3]], [0.42, [0.07, -0.06, -0.5], [-0.02, 0.2, -1]], [0.6, [0.02, -0.3, -0.42], [-0.12, -0.75, -0.65]]],
    ],
    knife: [
      [[0.2, [0.27, -0.1, -0.3], [0.5, 0.7, -0.4]], [0.5, [0.02, -0.1, -0.52], [-0.3, 0.25, -0.92]], [0.68, [-0.16, -0.17, -0.42], [-0.88, 0, -0.45]]],
      [[0.2, [0.16, -0.17, -0.27], [0, 0.35, -0.95]], [0.48, [0.05, -0.09, -0.6], [0, 0.12, -1]], [0.66, [0.08, -0.12, -0.52], [0, 0.2, -1]]],
    ],
  };

  /* ================= parts you can buy ================= */

  /* The magazines that get longer. */
  const LONGER = ['rifle', 'sniper', 'pistol', 'uzi', 'lmg', 'burst', 'arx', 'twin'];
  /* Puts a scope and a silencer on a gun that was just built. Gives back their shape, or nothing. */
  function addParts(id, b, on = {}) {
    if (!b.muzzle) return null;
    const k = new CS.Sculpt(), small = CS.WEAPONS[id].slot === 'secondary';
    let any = false;
    if (on.scope && !CS.WEAPONS[id].glass) {
      /* It sits on the highest spot above the trigger. */
      let top = 0.03;
      for (const part of [b.body, b.drum ? null : b.slide]) if (part) { const g = part.geometry(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.022 && p.getZ(i) > -0.13 && p.getZ(i) < 0.03) top = Math.max(top, p.getY(i)); g.dispose(); }
      const s = small ? 0.8 : 1, y = top + 0.026 * s, z = small ? -0.02 : -0.045;
      for (const q of [0.03, -0.045]) k.box(0.016 * s, 0.024 * s + 0.004, 0.016, { at: [0, y - 0.018 * s, z + q * s], bevel: 0.002, ...BLACK });
      pipe(k, 0.0125 * s, z + 0.06 * s, z - 0.075 * s, y, BLACK);
      k.loft([[0, 0.0125 * s, 0.0125 * s], [0.02 * s, 0.019 * s, 0.019 * s], [0.055 * s, 0.0195 * s, 0.0195 * s]], { at: [0, y, z - 0.075 * s], rot: [-Math.PI / 2, 0, 0], seg: 14, open: 'top', ...BLACK });
      k.loft([[0, 0.0125 * s, 0.0125 * s], [0.014 * s, 0.0165 * s, 0.0165 * s], [0.034 * s, 0.0165 * s, 0.0165 * s]], { at: [0, y, z + 0.06 * s], rot: [Math.PI / 2, 0, 0], seg: 14, open: 'top', ...BLACK });
      k.can(0.0175 * s, 0.0175 * s, 0.003, { at: [0, y, z - 0.122 * s], rot: [Math.PI / 2, 0, 0], color: '#8a2a1e', rough: 0.05, metal: 0.6, seg: 14 });
      k.can(0.0148 * s, 0.0148 * s, 0.003, { at: [0, y, z + 0.087 * s], rot: [Math.PI / 2, 0, 0], color: '#16323a', rough: 0.05, metal: 0.6, seg: 14 });
      k.can(0.008 * s, 0.008 * s, 0.014 * s, { at: [0, y + 0.017 * s, z - 0.01 * s], ...SILVER, seg: 9 });
      any = true;
    }
    if (on.quiet) {
      const [, y, z] = b.muzzle, r = small ? 0.0165 : id === 'shotgun' ? 0.0235 : 0.0195, len = small ? 0.12 : 0.17;
      for (const x of b.twin ? [0, b.twin] : [0]) k.place({ at: [x, 0, 0] }, () => {
        pipe(k, r, z + 0.022, z - len, y, BLACK);
        for (let i = 0; i < 4; i++) pipe(k, r * 1.05, z - len * (0.2 + i * 0.2), z - len * (0.2 + i * 0.2) - 0.006, y, { ...BLACK, dim: 0.6 });
        pipe(k, r * 0.5, z - len, z - len - 0.002, y, { color: '#070808', rough: 1 });
      });
      b.muzzle = [b.muzzle[0], y, z - len];
      b.quiet = b.hushed = true;
      any = true;
    }
    return any ? k : null;
  }

  /* How long one swing takes. */
  const TIME = { katana: 0.46, knife: 0.3 };
  /* Without gloves and sleeves. */
  const plain = (fn) => { bare = true; try { return fn(); } finally { bare = false; } };
  CS.forge = { plain, KEEN, BUILD, KIT, SWINGS, TIME, fist, arm, rightHand, leftUnder, grip, guard, pipe, GUNMETAL, BLACK, POLY, WOOD, TAPE, BRASS, SILVER };

  /* A picture of each weapon for the menus, taken with the real models. */
  CS.takePictures = function (renderer, ids = CS.WEAPON_IDS.filter((id) => !CS.WEAPONS[id].hidden), paint = '', parts = {}, edge = '', marks = {}) {
    const W = 520, H = 230, out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.05, 30), stuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c', ground: (edge ? (CS.EDGES[edge] || {}).look || '' : CS.PAINTS[paint] || '') + CS.MARKED });
    const key = new T.DirectionalLight('#fff4e2', 3.4), back = new T.DirectionalLight('#cfe2ea', 1.7), paper = document.createElement('canvas'), g = paper.getContext('2d');
    key.position.set(-2, 3, 2.4); back.position.set(2.5, 1, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.9));
    paper.width = W; paper.height = H;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    for (const id of ids) {
      bare = true; stuff.userData.own.uMark.value = marks[id] || 0;
      const kit = KIT[id], b = edge ? keen(edge, kit || BUILD[id]) : coat(paint, kit || BUILD[id]), root = new T.Group(), more = kit || !parts[id] ? null : addParts(id, b, parts[id]);
      bare = false;
      if (more) root.add(new T.Mesh(more.geometry(), stuff));
      for (const part of kit ? ['item'] : ['body', 'mag', 'slide']) if (b[part] && b[part].geometry) { const m = new T.Mesh(b[part].geometry(), stuff); if (part === 'mag' && parts[id] && parts[id].mag && LONGER.includes(id)) m.scale.y = 1 + 0.24 * parts[id].mag; if (id === 'bow' && part === 'mag') { m.scale.z = 0.6; m.position.z = 0.047; } if (part === 'slide' && b.drum) m.position.set(...b.drum); root.add(m); }
      /* Two of a kind lie next to each other. */
      if (b.pair) { const m = new T.Mesh(b.body.geometry(), stuff); m.position.set(0.075, -0.055, -0.02); m.rotation.z = -0.34; root.add(m); }
      const turn = new T.Group();
      turn.add(root);
      root.rotation.y = kit ? (id === 'portal' ? 2.2 : 0.5) : edge ? { katana: 1.2, knife: 1.1, axe: 1.1, daggers: 1.1 }[id] || 0.3 : b.melee ? 0.12 : Math.PI / 2 + (id === 'crossbow' ? 0.62 : id === 'bow' ? 0.7 : 0.2);
      if (id === 'crossbow') root.rotation.x = 0.35;
      turn.rotation.z = id === 'bow' ? 1.2 : kit ? (/medkit|shield/.test(id) ? -0.9 : -0.2) : b.melee ? 1.4 : 0.06;
      scene.add(turn);
      turn.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(turn), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3());
      const far = Math.max(size.x / (W / H), size.y) / (2 * Math.tan((10 * Math.PI) / 180)) * 0.98 + size.z * (id === 'crossbow' || id === 'bow' ? 0.05 : 0.35);
      cam.position.set(mid.x, mid.y, mid.z + far);
      cam.lookAt(mid);
      renderer.clear();
      renderer.render(scene, cam);
      g.clearRect(0, 0, W, H);
      g.drawImage(renderer.domElement, 0, 0);
      out[id] = paper.toDataURL('image/png');
      scene.remove(turn);
      turn.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    stuff.dispose();
    return out;
  };

  CS.Arms = class Arms {
    /* wear: the number of what you wear. parts: what is on each gun, such as { rifle: { scope: 1, mag: 2 } }. */
    constructor(wear, paint = '', parts = {}, edge = '') {
      tailor(wear);
      this.parts = parts;
      this.paint = CS.PAINTS[paint] ? paint : '';
      this.edge = CS.EDGES[edge] ? edge : '';
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(54, 1, 0.01, 6);
      this.hemi = new T.HemisphereLight('#ffffff', '#888888', 1);
      this.sun = new T.DirectionalLight('#ffffff', 1);
      this.pop = new T.PointLight('#ffb765', 0, 3, 1.4);
      this.scene.add(this.hemi, this.sun, this.sun.target, this.pop);
      this.root = new T.Group();
      this.scene.add(this.root);
      this.stuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#0e0f0f', ground: (CS.PAINTS[this.paint] || '') + CS.MARKED });
      /* Utilities and loose arms stay plain. */
      this.plain = CS.surface({ scale: 5.5, bump: 0.3, rim: '#0e0f0f' });
      this.keen = this.edge ? CS.surface({ scale: 5.5, bump: 0.3, rim: '#0e0f0f', ground: CS.EDGES[this.edge].look + CS.MARKED }) : this.stuff;
      this.guns = {};
      this.flashTex = CS.drawTexture(128, 128, (g) => {
        const r = CS.random(4), q = g.createRadialGradient(64, 64, 0, 64, 64, 50);
        q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,226,150,0.95)'); q.addColorStop(0.45, 'rgba(255,140,40,0.4)'); q.addColorStop(1, 'rgba(255,90,10,0)');
        g.fillStyle = q; g.fillRect(0, 0, 128, 128);
        g.translate(64, 64);
        for (let i = 0; i < 7; i++) { g.rotate(0.9 + r() * 0.12); const l = 34 + r() * 28, w = 7 + r() * 5, s = g.createLinearGradient(0, 0, l, 0); s.addColorStop(0, 'rgba(255,244,205,1)'); s.addColorStop(0.5, 'rgba(255,176,74,0.7)'); s.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * 0.6, -w * 0.4, l, 0); g.quadraticCurveTo(l * 0.6, w * 0.4, 0, w); g.fill(); }
      });
      this.flash = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: this.flashTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      this.flash.visible = false;
      this.root.add(this.flash);
      /* Two loose forearms for swings and throws: they always lead back to your shoulders. */
      this.limbs = [0, 1].map(() => { const k = new CS.Sculpt(); arm(k, [0, 0, 0], [0, 0, 0.42]); const m = new T.Mesh(k.geometry(), this.plain); m.frustumCulled = false; m.visible = false; this.scene.add(m); return m; });
      this.trail = this.makeTrail();
      this.scene.add(this.trail.mesh);
      this.kits = {};
      this.t = 0;
      this.kick = this.kickV = this.climb = this.climbV = 0;
      this.swayX = this.swayY = 0;
      this.raise = 0;
      this.swing = 9;
      this.swingN = 0;
      this.pop1 = 0;
      this.flick = 9;
      this.hold = 0;
      this.useT = 9;
      this.drumTurn = 0;
      this.tip = new T.Vector3();
      this.now = null;
    }

    gun(id) {
      if (this.guns[id]) return this.guns[id];
      const melee = CS.WEAPONS[id].slot === 'melee', b = melee ? keen(this.edge, BUILD[id]) : coat(this.paint, BUILD[id]), g = { id, spec: b, root: new T.Group(), parts: {} };
      if (melee && this.edge) b.shine = CS.EDGES[this.edge].shine;
      for (const part of ['body', 'mag', 'slide', 'left']) if (b[part]) { const m = new T.Mesh(b[part].geometry(), melee ? this.keen : this.stuff); m.frustumCulled = false; g.root.add(m); g.parts[part] = m; }
      if (b.drum) g.parts.slide.position.set(...b.drum);
      const on = this.parts[id], more = on && addParts(id, b, on);
      if (more) { const m = new T.Mesh(more.geometry(), this.stuff); m.frustumCulled = false; g.root.add(m); g.parts.more = m; }
      if (on && on.mag && g.parts.mag && LONGER.includes(id)) g.parts.mag.scale.y = 1 + 0.24 * on.mag;
      g.root.visible = false;
      this.root.add(g.root);
      return (this.guns[id] = g);
    }
    /* Where the gun goes when you look along it: [x, y, z, up or down, sideways]. The top of the
       sights is found on the model itself, so the line you look along just clears it.            */
    sights(g) {
      if (g.sights) return g.sights;
      const s = g.spec;
      let top = -1;
      for (const part of ['body', 'slide']) if (g.parts[part]) { const p = g.parts[part].geometry.attributes.position, off = part === 'slide' && s.drum ? s.drum : [0, 0, 0]; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) + off[0]) < 0.006) top = Math.max(top, p.getY(i) + off[1]); }
      const a = s.aim || {};
      return (g.sights = [a.x || 0, a.y === undefined ? -top - (a.under || 0) : a.y, a.z === undefined ? s.at[2] + 0.03 : a.z, a.up || 0, a.turn || 0]);
    }
    kit(id) {
      if (this.kits[id]) return this.kits[id];
      const b = KIT[id](), root = new T.Group();
      const item = new T.Mesh(b.item.geometry(), this.plain), hand = new T.Mesh(b.hand.geometry(), this.plain);
      item.frustumCulled = hand.frustumCulled = false;
      root.add(item, hand);
      root.visible = false;
      this.root.add(root);
      return (this.kits[id] = { root, item, hand, wrist: b.wrist });
    }

    reach(limb, wrist, from, elbow) {
      const m = this.limbs[limb], a = this.va || (this.va = new T.Vector3()), b = this.vb || (this.vb = new T.Vector3());
      a.set(...wrist).applyMatrix4(from.matrixWorld);
      m.visible = true;
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(this.back || (this.back = new T.Vector3(0, 0, 1)), b.set(...elbow).sub(a).normalize());
    }

    makeTrail() {
      const n = 14, g = new T.BufferGeometry(), idx = [];
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage));
      for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
      g.setIndex(idx);
      const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      mesh.frustumCulled = false;
      return { mesh, n, list: [] };
    }

    /* ---------- things that happen ---------- */
    fired(id, power = 1) {
      const s = this.gun(id).spec;
      if (s.melee) return;
      this.spec = s;
      this.kickV += s.kick * 26 * power;
      this.climbV += s.climb * 22 * power;
      this.pop1 = 1;
      this.flick = 0;
      this.drumTurn += Math.PI / 3;
      this.flash.rotation.z = Math.random() * 6.3;
      this.flashSize = (s.quiet ? 0 : { rocket: 0.5, shotgun: 0.34, sniper: 0.36, revolver: 0.27, gold: 0.3, lmg: 0.26, uzi: 0.15, arx: 0.22, burst: 0.22, double: 0.46, minigun: 0.24, rail: 0.42, twin: 0.18, flare: 0.3, lever: 0.32, tommy: 0.19, dragon: 0.5, lobber: 0.34, icegun: 0.09, zapper: 0.24 }[id] || 0.2) * (0.8 + Math.random() * 0.45);
      this.flash.material.color.set(s.glow || '#ffffff');
      this.pop.color.set(s.glow || '#ffb765');
      /* Two guns take turns. */
      if (s.twin) this.other = !this.other;
    }
    slashed(id) { this.swing = 0; this.swingN = (this.swingN + 1) % SWINGS[id].length; this.trail.list = []; }
    used(kind) { this.useT = 0; this.useKind = kind; }
    equipped() { this.raise = 0; }

    /* The end of the barrel in the big world, for tracers and light. */
    muzzleIn(camera, out) {
      const g = this.now;
      if (!g || !g.spec.muzzle) return out.set(0.12, -0.1, -0.7).applyMatrix4(camera.matrixWorld);
      out.set(g.spec.muzzle[0] + (g.spec.twin && this.other ? g.spec.twin : 0), g.spec.muzzle[1], g.spec.muzzle[2]).applyMatrix4(g.root.matrixWorld);
      /* The weapon is drawn through a different lens, so line it up on screen. */
      const k = Math.tan((camera.fov * Math.PI) / 360) / Math.tan((this.camera.fov * Math.PI) / 360);
      out.x *= k; out.y *= k;
      return out.applyMatrix4(camera.matrixWorld);
    }

    /* s: { player, dt, turnX, turnY, walked, speed, holding, aspect } */
    update(s) {
      const { player: p, dt } = s, id = p.gun.id, g = this.gun(id), spec = g.spec, t = (this.t += dt);
      if (this.now !== g) { if (this.now) this.now.root.visible = false; this.now = g; g.root.visible = true; this.raise = 0; this.swing = 9; }
      this.raise = Math.min(1, this.raise + dt / 0.3);
      const cam = this.camera, tall = s.aspect < 1;
      if (cam.aspect !== s.aspect) { cam.aspect = s.aspect; cam.fov = tall ? 66 : 54; cam.updateProjectionMatrix(); }

      /* Springs for recoil, and lag behind when you turn. */
      for (let left = Math.min(dt, 0.05); left > 1e-4;) { const h = Math.min(left, 0.008); left -= h; this.kickV += (-this.kick * 420 - this.kickV * 30) * h; this.kick += this.kickV * h; this.climbV += (-this.climb * 260 - this.climbV * 24) * h; this.climb += this.climbV * h; }
      this.swayX = damp(this.swayX, clamp(s.turnX * 0.012, -0.09, 0.09), 9, dt);
      this.swayY = damp(this.swayY, clamp(s.turnY * 0.012, -0.07, 0.07), 9, dt);
      const go = clamp(s.speed / 3.5, 0, 1), step = s.walked * 2.1, bobX = Math.sin(step) * 0.009 * go, bobY = -Math.abs(Math.cos(step)) * 0.011 * go, calm = Math.sin(t * 1.6) * 0.0022;
      const up = seg(this.raise, 0, 1), low = (1 - up) * 0.26 + (p.alive ? 0 : 0.35), narrow = clamp(s.aspect / 1.25, tall ? 0.34 : 0.62, 1);
      const root = g.root;
      /* Sprinting lowers the weapon a little, and it trails behind you in the air. */
      this.rush = damp(this.rush || 0, s.rush || 0, 9, dt);
      this.fly = damp(this.fly || 0, clamp((s.fly || 0) * 0.006, -0.05, 0.045), 9, dt);
      this.hold = damp(this.hold, s.holding ? 1 : 0, 12, dt);
      this.useT += dt;
      const busy = Math.max(this.hold, this.useT < 0.7 ? 1 - seg(this.useT, 0.45, 0.7) : 0);
      /* Aiming: up to your eye, sights in the middle. A real scope fills the screen instead. */
      const glass = p.scoped && p.gun.def.glass;
      this.eyeK = damp(this.eyeK || 0, p.scoped && !glass ? 1 : 0, 17, dt);
      root.visible = !glass;

      this.limbs[0].visible = this.limbs[1].visible = false;
      if (!spec.melee) { this.trail.mesh.visible = false; this.trail.list = []; }
      const reload = p.reloading > 0 && p.reloadFor ? 1 - p.reloading / p.reloadFor : 0;
      if (spec.melee) this.poseMelee(g, id, dt, { bobX, bobY, calm, low, narrow });
      else {
        let x = spec.at[0] * narrow, y = spec.at[1], z = spec.at[2] - (tall ? 0.07 : 0), rx = spec.turn[0], ry = spec.turn[1] * narrow, rz = 0;
        const P = g.parts, base = (m) => m && m.position.set(0, 0, 0);
        base(P.mag); base(P.left); if (!spec.drum) base(P.slide);
        if (P.mag) { P.mag.visible = !spec.shellByShell && !(spec.tube && p.gun.mag <= 0); P.mag.rotation.set(0, 0, 0); }
        if (P.left) P.left.visible = busy < 0.5 || Boolean(reload);
        this.flick += dt;

        if (P.slide && spec.breaks) P.slide.rotation.x = 0;
        if (reload && spec.breaks) {
          /* Break it open at the hinge, drop in new shells, snap it shut. */
          const open = bump(reload, 0.06, 0.2, 0.76, 0.9), come = 1 - seg(reload, 0.34, 0.62), reach = seg(reload, 0.18, 0.32) * (1 - seg(reload, 0.68, 0.84)), a = -0.62 * open, h = spec.breaks, c = Math.cos(a), s2 = Math.sin(a);
          P.slide.rotation.x = a;
          P.slide.position.set(0, h[1] - (h[1] * c - h[2] * s2), h[2] - (h[1] * s2 + h[2] * c));
          rz += 0.24 * open; rx += 0.26 * open; y += 0.012 * open; x -= 0.02 * open * narrow;
          P.mag.visible = reload > 0.3 && reload < 0.9;
          P.mag.position.set(-0.05 * come, -0.2 * come, 0.1 * come);
          P.left.position.set(spec.magAt[0] * reach - 0.05 * come * reach, spec.magAt[1] * reach - 0.2 * come * reach, spec.magAt[2] * reach + 0.1 * come * reach);
        } else if (reload && spec.twin) {
          /* Both drop out of sight and come back full. */
          const dip = bump(reload, 0.04, 0.24, 0.7, 0.96);
          y -= 0.24 * dip; rx += 0.7 * dip;
        } else if (reload && spec.motor) {
          /* The whole drum of bullets comes off and a new one goes on. */
          const tilt = bump(reload, 0.02, 0.12, 0.86, 0.97), out = seg(reload, 0.14, 0.3), back = seg(reload, 0.5, 0.72), drop = out * (1 - back), reach = seg(reload, 0.05, 0.14) * (1 - seg(reload, 0.74, 0.86));
          rz += 0.3 * tilt; y += 0.05 * tilt;
          P.mag.position.set(-0.08 * drop, -0.34 * drop, 0.05 * drop); P.mag.visible = !(out > 0.98 && back < 0.02);
          P.left.position.set(spec.magAt[0] * reach - 0.08 * drop, spec.magAt[1] * reach - 0.34 * drop, spec.magAt[2] * reach + 0.05 * drop);
        } else if (reload && spec.tube) {
          /* Tip the tube up and push the next rocket in from the front. */
          const tip = bump(reload, 0, 0.16, 0.8, 0.98), come = 1 - seg(reload, 0.18, 0.46), push = 1 - seg(reload, 0.5, 0.7), reach = seg(reload, 0.04, 0.16) * (1 - seg(reload, 0.76, 0.92));
          rx += 0.34 * tip; rz += 0.24 * tip; y -= 0.03 * tip; x -= 0.05 * tip * narrow; z += 0.04 * tip;
          P.mag.visible = reload > 0.16;
          P.mag.position.set(-0.07 * come, -0.34 * come, -0.24 * push + 0.12 * come);
          P.left.position.set((spec.magAt[0] - 0.07 * come) * reach, (spec.magAt[1] - 0.34 * come) * reach, (spec.magAt[2] - 0.24 * push + 0.12 * come) * reach);
        } else if (reload && spec.shellByShell) {
          /* One shell at a time, thumbed in from below. */
          const c = Math.sin(reload * Math.PI);
          rz += 0.42 * Math.min(1, p.reloadFor > 0 ? 1 : 0) * 1; rx += 0.16; y += 0.03; x -= 0.03 * narrow;
          P.mag.visible = reload < 0.72;
          P.mag.position.set(0, -0.1 * (1 - seg(reload, 0.05, 0.6)), 0.1 * (1 - seg(reload, 0.05, 0.6)) - 0.02 * seg(reload, 0.55, 0.72));
          P.left.position.set(0, -0.045 - 0.09 * (1 - seg(reload, 0.05, 0.6)) + 0.02 * c, 0.23 + 0.09 * (1 - seg(reload, 0.05, 0.6)));
          this.wasShells = true;
        } else if (reload && spec.drum) {
          /* Swing the drum out, tip the cases, refill, flick it shut. */
          const out = bump(reload, 0.08, 0.2, 0.8, 0.9), tip = bump(reload, 0.2, 0.3, 0.38, 0.5);
          P.slide.position.set(spec.drum[0] - 0.032 * out, spec.drum[1] - 0.012 * out, spec.drum[2]);
          rz += -0.35 * out; rx += 0.75 * tip + 0.12 * out; y += 0.03 * out;
          P.left.position.set(-0.02 * out, 0.04 * out - 0.12 * bump(reload, 0.34, 0.45, 0.5, 0.66), -0.03 * out);
          this.drumTurn += dt * 7 * bump(reload, 0.5, 0.6, 0.75, 0.85);
        } else if (reload) {
          const tilt = bump(reload, 0.02, 0.16, 0.78, 0.96), out = seg(reload, 0.16, 0.32), back = seg(reload, 0.36, 0.58), m = spec.magAt, drop = out * (1 - back);
          rz += 0.36 * tilt; rx += 0.13 * tilt; y += 0.018 * tilt; x -= 0.02 * tilt * narrow;
          P.mag.position.set(-0.02 * drop, -0.26 * drop, 0.05 * drop);
          P.mag.rotation.x = 0.5 * drop;
          P.mag.visible = !(out > 0.98 && back < 0.02);
          const reach = seg(reload, 0.04, 0.15) * (1 - seg(reload, 0.62, 0.7)), pull = bump(reload, 0.66, 0.73, 0.86, 0.95), tug = bump(reload, 0.73, 0.79, 0.8, 0.84);
          P.left.position.set(m[0] * reach + 0.035 * pull - 0.02 * drop, m[1] * reach - 0.26 * drop + 0.055 * pull, m[2] * reach + 0.05 * drop + (0.19 + 0.05 * tug) * pull);
          P.slide.position.z = 0.04 * tug;
          y -= 0.012 * bump(reload, 0.56, 0.59, 0.6, 0.66);
        }
        if (!reload) {
          const kick = clamp(this.flick / 0.09, 0, 1);
          if (spec.slip) P.slide.position.z = p.gun.mag <= 0 && !this.raiseHold ? spec.slip : spec.slip * Math.sin(kick * Math.PI);
          else if (!spec.pump && !spec.boltAction && !spec.drum && !spec.breaks && !spec.lever) P.slide.position.z = 0.035 * Math.sin(kick * Math.PI);
          if (spec.lever) {
            /* Flip the lever forward and back, round the pin at its front end. */
            const [turn, py, pz] = spec.lever, q = this.wasShells ? (this.pumpT = (this.pumpT || 0) + dt) : this.flick, w = bump(q, 0.1, 0.22, 0.27, 0.41), a = turn * w, c = Math.cos(a), s2 = Math.sin(a);
            P.slide.rotation.x = a; P.slide.position.set(0, py - (py * c - pz * s2), pz - (py * s2 + pz * c));
            rx += 0.09 * w; rz += 0.05 * w; y -= 0.008 * w;
            if (this.wasShells && q > 0.45) { this.wasShells = false; this.pumpT = 0; }
          }
          if (spec.pump) {
            const q = this.wasShells ? (this.pumpT = (this.pumpT || 0) + dt) : this.flick, w = bump(q, this.wasShells ? 0.05 : 0.22, this.wasShells ? 0.18 : 0.34, this.wasShells ? 0.24 : 0.4, this.wasShells ? 0.4 : 0.54);
            P.slide.position.z = spec.pump * w; P.left.position.z = spec.pump * w; rx += 0.05 * w; rz += 0.05 * w;
            if (this.wasShells && q > 0.45) { this.wasShells = false; this.pumpT = 0; }
          }
          if (spec.boltAction) { const w = bump(this.flick, 0.3, 0.5, 0.62, 0.85), lift = bump(this.flick, 0.2, 0.32, 0.8, 0.95); P.slide.position.set(0, 0.012 * lift, spec.boltAction * w); P.slide.rotation.z = 0.9 * lift; rz += 0.16 * lift; rx += 0.05 * lift; y -= 0.012 * lift; } else if (P.slide && !spec.drum) P.slide.rotation.z = 0;
        } else { this.pumpT = 0; if (P.slide && !spec.drum) P.slide.rotation.z = 0; if (spec.lever) { P.slide.rotation.x = 0; P.slide.position.set(0, 0, 0); } }
        if (spec.motor) { this.whirl = (this.whirl || 0) + (p.spun || 0) * 34 * dt; P.slide.rotation.z = this.whirl; P.slide.position.set(...spec.drum); } else if (spec.drum) { P.slide.rotation.z = damp(P.slide.rotation.z, this.drumTurn, 16, dt); if (!reload) P.slide.position.set(...spec.drum); }
        if (spec.breaks && !reload) P.mag.visible = false;
        /* A heavy motor makes your hands shake. */
        if (spec.motor && p.spun > 0.05) { x += Math.sin(t * 90) * 0.0011 * p.spun; y += Math.sin(t * 77) * 0.0013 * p.spun; }

        z += this.kick; rx += this.climb;
        /* Tuck the gun in while the other hand is busy. */
        x += 0.03 * busy * narrow; y -= 0.05 * busy; rz -= 0.22 * busy; rx -= 0.12 * busy;
        const run = this.rush * (1 - busy) * (reload ? 0.3 : 1);
        rx -= 0.16 * run; ry += 0.3 * run; y -= 0.03 * run; rx += this.fly * 0.8;
        /* Held at a slant while you slide. */
        const slant = (s.low || 0) * (1 - busy);
        rz += 0.34 * slant; x -= 0.02 * slant; y += 0.012 * slant;
        const eye = this.eyeK * (1 - busy) * up;
        if (eye > 0.002) {
          const to = this.sights(g), k = eye * eye * (3 - 2 * eye), calmer = 1 - 0.75 * k;
          x += (to[0] + (x - spec.at[0] * narrow) * 0.3 - x) * k; y += (to[1] - y) * k; z += (to[2] + this.kick * 0.6 - z) * k;
          rx += (to[3] + this.climb * 0.45 - rx) * k; ry += (to[4] - ry) * k; rz -= rz * 0.8 * k;
          root.position.set(x + bobX * calmer - this.swayX * 0.12 * calmer, y + bobY * calmer + calm * calmer - low, z);
          root.rotation.set(rx - low * 1.9 + this.swayY * 0.3 * calmer, ry + this.swayX * 0.35 * calmer, rz + bobX * calmer);
        } else {
        root.position.set(x + bobX * (1 + run) - this.swayX * 0.35, y + bobY * (1 + run) + calm - low + this.swayY * 0.3 - this.fly * 0.5, z);
        root.rotation.set(rx - low * 1.9 + this.swayY * 0.9, ry + this.swayX * 1.1, rz + this.swayX * 0.7 + bobX * 1.6);
        }
      }

      /* Muzzle flash. */
      this.pop1 = Math.max(0, this.pop1 - dt * 17);
      this.flash.visible = this.pop1 > 0 && !glass && Boolean(spec.muzzle) && !spec.quiet;
      if (this.flash.visible) {
        root.updateMatrixWorld();
        this.flash.position.set(spec.muzzle[0] + (spec.twin && this.other ? spec.twin : 0), spec.muzzle[1], spec.muzzle[2] - 0.02).applyMatrix4(root.matrix);
        this.flash.scale.setScalar(this.flashSize * (1 - 0.35 * this.eyeK) * (0.65 + this.pop1 * 0.45));
        this.flash.material.opacity = Math.min(1, this.pop1 * 1.6);
        this.pop.position.copy(this.flash.position);
      }
      this.pop.intensity = spec.quiet ? 0 : this.pop1 * 0.9;
      this.poseKit(p, dt, { narrow, tall });
      this.scene.updateMatrixWorld();
    }

    poseMelee(g, id, dt, { bobX, bobY, calm, low, narrow }) {
      const spec = g.spec, len = TIME[id] || 0.4, both = spec.pair;
      this.swing += dt;
      const now = this.swing / len, busy = both ? spec.hands[this.swingN] || [1] : [1];
      /* Where a blade is: up its own y, cutting edge along -z. side -1 is the left hand, the right one in a mirror. */
      const lay = (side) => {
        const q = busy.includes(side) ? now : 9, wide = narrow * side, turn = (a) => { const v = v3(a); v.x *= side; return v.normalize(); };
        const rest = { p: v3(spec.at), d: turn(spec.lie) };
        rest.p.x *= wide;
        const edge = new T.Vector3(-0.35 * side, -0.35, -1);
        let pos = rest.p, dir = rest.d;
        if (q < 1) {
          const keys = [[0, rest.p, rest.d], ...SWINGS[id][this.swingN % SWINGS[id].length].map(([k, a, b]) => [k, v3(a).setX(a[0] * wide), turn(b)]), [1, rest.p, rest.d]];
          const look = (k) => { let i = 0; while (i < keys.length - 2 && k > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], f = clamp((k - a[0]) / (b[0] - a[0]), 0, 1), e = i === keys.length - 2 || i === 0 ? f * f * (3 - 2 * f) : f; return { p: a[1].clone().lerp(b[1], e), d: a[2].clone().lerp(b[2], e).normalize() }; };
          const n = look(q), m = look(Math.max(0, q - 0.04)), move = n.d.clone().sub(m.d), w = bump(q, 0.1, 0.22, 0.62, 0.85);
          pos = n.p; dir = n.d;
          if (move.lengthSq() > 1e-6) edge.lerp(move.normalize(), w);
        }
        const Y = dir, Z = edge.multiplyScalar(-1);
        Z.addScaledVector(Y, -Z.dot(Y)).normalize();
        return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(Y, Z), Y, Z).setPosition(pos.x + bobX * (side < 0 ? 0.8 : 1) - this.swayX * 0.35, pos.y + bobY + calm - low + this.swayY * 0.3, pos.z);
      };
      const right = lay(1), other = both ? g.parts.left : null;
      right.decompose(g.root.position, g.root.quaternion, g.root.scale);
      if (other) { other.matrixAutoUpdate = false; other.matrix.copy(right).invert().multiply(lay(-1)); }
      g.root.updateMatrixWorld(true);
      spec.wrists.forEach((w, i) => this.reach(i, w, i && other ? other : g.root, i ? [-(other ? 0.36 : 0.3) * narrow, -0.5, other ? 0.05 : 0.02] : [0.36 * narrow, -0.5, 0.05]));
      const tr = this.trail, tip = other && !busy.includes(1) ? other : g.root;
      if (now > 0.12 && now < 0.72) tr.list.unshift([new T.Vector3(0, spec.blade[0] + (spec.blade[1] - spec.blade[0]) * 0.35, -0.012).applyMatrix4(tip.matrixWorld), new T.Vector3(0, spec.blade[1], -0.004).applyMatrix4(tip.matrixWorld)]);
      else if (tr.list.length) tr.list.pop();
      tr.list.length = Math.min(tr.list.length, tr.n);
      this.drawTrail();
    }

    drawTrail() {
      const { mesh, n, list } = this.trail, p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color;
      mesh.visible = list.length > 1;
      if (!mesh.visible) return;
      for (let i = 0; i < n; i++) {
        const s = list[Math.min(i, list.length - 1)], a = Math.max(0, 1 - i / Math.max(2, list.length - 1)), k = a * a * 0.3;
        p.setXYZ(i * 2, s[0].x, s[0].y, s[0].z); p.setXYZ(i * 2 + 1, s[1].x, s[1].y, s[1].z);
        const [r, gr, bl] = (this.now && this.now.spec.shine) || [0.85, 0.95, 1], m = this.now && this.now.spec.shine ? 2.6 : 1;
        c.setXYZ(i * 2, k * 0.12 * r * m, k * 0.12 * gr * m, k * 0.13 * bl * m); c.setXYZ(i * 2 + 1, k * r * m, k * gr * m, k * bl * m);
      }
      p.needsUpdate = c.needsUpdate = true;
    }

    poseKit(p, dt, o) {
      for (const id in this.kits) if (id !== p.kit.id) this.kits[id].root.visible = false;
      this.moveKit(p, o);
      const k = this.kit(p.kit.id);
      if (!k.root.visible) return;
      k.root.updateMatrixWorld(true);
      this.reach(1, k.wrist, k.root, [-0.34 * o.narrow, -0.52, -0.02]);
    }

    moveKit(p, { narrow, tall }) {
      const k = this.kit(p.kit.id), q = this.useT, z0 = tall ? -0.5 : -0.42;
      if (this.useKind && (this.useKind === 'grenade' || CS.WEAPONS[this.useKind].throws) && q < 0.45) {
        const f = seg(q, 0, 0.16), away = seg(q, 0.2, 0.45);
        k.root.visible = true; k.item.visible = q < 0.05;
        k.root.position.set((-0.15 + 0.12 * f) * narrow, -0.02 - 0.04 * f - 0.3 * away, z0 + 0.1 - 0.22 * f);
        k.root.rotation.set(0.5 - 1.5 * f, 0, 0.25);
        return;
      }
      if (this.useKind === 'shield' && q < 0.8) {
        /* Hold it up and press. */
        const f = bump(q, 0, 0.18, 0.55, 0.8), press = bump(q, 0.2, 0.28, 0.34, 0.44);
        k.root.visible = true; k.item.visible = true;
        k.root.position.set((-0.13 + 0.06 * f) * narrow, -0.08 - 0.28 * (1 - f) - 0.012 * press, z0 - 0.04 * f);
        k.root.rotation.set(0.1 + 0.12 * press, 0, 0.12);
        return;
      }
      if (this.useKind === 'mine' && q < 0.5) {
        const f = seg(q, 0, 0.2), away = seg(q, 0.26, 0.5);
        k.root.visible = true; k.item.visible = q < 0.2;
        k.root.position.set((-0.13 + 0.08 * f) * narrow, -0.06 - 0.24 * f - 0.2 * away, z0 + 0.05);
        k.root.rotation.set(0.5 - 1.1 * f, 0, 0.2);
        return;
      }
      if (this.useKind === 'medkit' && q < 0.8) {
        const f = bump(q, 0, 0.18, 0.55, 0.8), stab = bump(q, 0.2, 0.3, 0.5, 0.62);
        k.root.visible = true; k.item.visible = true;
        k.root.position.set((-0.15 + 0.05 * stab) * narrow, -0.1 - 0.28 * (1 - f) - 0.02 * stab, z0 + 0.05 * stab);
        k.root.rotation.set(0.2 + 0.5 * stab, 0, -0.5 - 0.7 * stab);
        return;
      }
      k.root.visible = this.hold > 0.03 && p.lobs && p.kit.count > 0;
      if (!k.root.visible) return;
      k.item.visible = true;
      const f = this.hold;
      k.root.position.set(-0.15 * narrow, -0.05 - 0.3 * (1 - f) + Math.sin(this.t * 2) * 0.002, z0 + 0.08);
      k.root.rotation.set(0.45 * f, 0.1, 0.22);
    }

    /* Same light on the gun as on the world around you. */
    light(world, fx, camera) {
      const n = world.now, real = world.real, k = 1 + (world.shine || 0) * 5;
      if (!this.inv) this.inv = new T.Matrix3();
      this.scene.environment = world.scene.environment;
      this.scene.environmentIntensity = world.scene.environmentIntensity * 1.9;
      this.hemi.color.copy(world.hemi.color); this.hemi.groundColor.copy(world.hemi.groundColor);
      this.hemi.intensity = world.hemi.intensity * 1.5 + (real ? 0 : n.torch * 1.1);
      this.sun.color.copy(world.sun.color);
      this.sun.intensity = world.sun.intensity * 0.95;
      const d = this.sun.position.copy(world.sun.position).sub(world.sun.target.position).normalize();
      d.transformDirection(camera.matrixWorldInverse);
      d.z = Math.max(d.z, 0.15);
      if (fx && fx.boom > 0) { this.hemi.intensity += fx.boom * 1.5 * k; }
    }

    dispose() { this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.stuff.dispose(); this.keen.dispose(); this.plain.dispose(); this.flashTex.dispose(); }
  };
})();
