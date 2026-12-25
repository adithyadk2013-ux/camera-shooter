/* Camera Shooter - the weapons in your hands and how they move.
   Gun space: -z is where the barrel points, y is up, x is right, 0 is the trigger. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp } = CS;
  const GUNMETAL = { color: '#565b5e', rough: 0.4, metal: 0.8, wear: 0.12 }, BLACK = { color: '#303335', rough: 0.55, metal: 0.4, wear: 0.03 }, POLY = { color: '#3a3c33', rough: 0.8, metal: 0.05 };
  const WOOD = { color: '#6f4526', rough: 0.5, metal: 0 }, TAPE = { color: '#4c4a3c', rough: 0.95, metal: 0 }, BRASS = { color: '#b98a3e', rough: 0.28, metal: 0.95 }, SILVER = { color: '#a6abad', rough: 0.24, metal: 0.95, wear: 0.06 };
  const GLOVE = { color: '#3a382f', rough: 0.85 }, PAD = { color: '#6d654e', rough: 0.9 };
  let sleeve = '#c9762b', bare = false;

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

  /* ================= the nine weapons ================= */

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

    revolver() {
      const body = new CS.Sculpt(), slide = new CS.Sculpt(), left = new CS.Sculpt(), mag = new CS.Sculpt();
      const STEEL = { color: '#8d9294', rough: 0.24, metal: 0.95, wear: 0.12 };
      body.slab([[-0.09, 0.066], [0.018, 0.066], [0.028, 0.05], [0.03, 0.02], [0.012, 0.0], [-0.066, 0.0], [-0.09, 0.012]], 0.026, { rot: [0, -Math.PI / 2, 0], bevel: 0.005, ...STEEL });
      pipe(body, 0.0118, -0.085, -0.265, 0.049, STEEL);
      body.box(0.013, 0.014, 0.18, { at: [0, 0.065, -0.17], bevel: 0.003, ...STEEL });
      body.box(0.016, 0.02, 0.13, { at: [0, 0.029, -0.15], bevel: 0.006, ...STEEL });
      for (let i = 0; i < 4; i++) body.box(0.0135, 0.005, 0.016, { at: [0, 0.064, -0.1 - i * 0.036], bevel: 0.001, color: '#101112', rough: 0.8 });
      body.box(0.004, 0.013, 0.014, { at: [0, 0.078, -0.252], bevel: 0.001, color: '#c33a1a', rough: 0.5, glow: 0.3 });
      body.box(0.02, 0.008, 0.012, { at: [0, 0.071, 0.01], bevel: 0.002, ...BLACK });
      body.slab([[-0.012, 0.012], [0.024, 0.014], [0.034, -0.012], [0.03, -0.04], [0.052, -0.098], [0.016, -0.11], [-0.002, -0.05]], 0.036, { rot: [0, -Math.PI / 2, 0], bevel: 0.012, ...WOOD });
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
      body.slab([...back, ...edge.reverse()], 0.0062, { rot: [0, -Math.PI / 2, 0], bevel: 0.0024, color: '#c6cdd0', rough: 0.14, metal: 0.98, paint: (x) => ({ dim: x < -0.004 ? 1.35 : 0.85 }) });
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
      body.slab([[0.013, 0.05], [0.013, 0.17], [0.006, 0.2], [-0.002, 0.222], [-0.012, 0.196], [-0.0165, 0.15], [-0.0165, 0.05]], 0.0055, { rot: [0, -Math.PI / 2, 0], bevel: 0.0024, color: '#aeb5b8', rough: 0.2, metal: 0.95, wear: 0.08, paint: (x) => ({ dim: x < -0.006 ? 1.3 : 0.7 }) });
      for (let i = 0; i < 5; i++) body.box(0.0065, 0.008, 0.006, { at: [0, 0.066 + i * 0.013, 0.0125], rot: [0.78, 0, 0], bevel: 0.001, color: '#2b2e30', metal: 0.8, rough: 0.5 });
      body.box(0.016, 0.009, 0.056, { at: [0, 0.047, 0], bevel: 0.003, ...GUNMETAL });
      body.loft([[-0.07, 0.013, 0.0155], [-0.03, 0.0125, 0.017], [0.01, 0.0125, 0.0155], [0.045, 0.0125, 0.016]], { seg: 12, color: '#3b2a1c', rough: 0.85 });
      for (let i = 0; i < 7; i++) body.loft([[0, 0.0136, 0.0178], [0.006, 0.0136, 0.0178]], { at: [0, -0.06 + i * 0.015, 0], seg: 12, ...TAPE, dim: 0.8 });
      body.can(0.015, 0.012, 0.014, { at: [0, -0.077, 0], seg: 10, ...GUNMETAL });
      fist(body, 1, { thick: 0.015 });
      return { body, blade: [0.05, 0.22], melee: true, wrists: [[0.027, -0.012, 0.05]], at: [0.17, -0.2, -0.4], lie: [-0.42, 0.66, -0.62] };
    },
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

  /* A picture of each weapon for the menus, taken with the real models. */
  CS.takePictures = function (renderer, ids = CS.WEAPON_IDS) {
    const W = 520, H = 230, out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.05, 30), stuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c' });
    const key = new T.DirectionalLight('#fff4e2', 3.4), back = new T.DirectionalLight('#cfe2ea', 1.7), paper = document.createElement('canvas'), g = paper.getContext('2d');
    key.position.set(-2, 3, 2.4); back.position.set(2.5, 1, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.9));
    paper.width = W; paper.height = H;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    for (const id of ids) {
      bare = true;
      const kit = KIT[id], b = (kit || BUILD[id])(), root = new T.Group();
      bare = false;
      for (const part of kit ? ['item'] : ['body', 'mag', 'slide']) if (b[part] && b[part].geometry) { const m = new T.Mesh(b[part].geometry(), stuff); if (part === 'slide' && b.drum) m.position.set(...b.drum); root.add(m); }
      const turn = new T.Group();
      turn.add(root);
      root.rotation.y = kit ? 0.5 : b.melee ? 0.12 : Math.PI / 2 + 0.2;
      turn.rotation.z = kit ? (id === 'medkit' ? -0.9 : -0.2) : b.melee ? 1.4 : 0.06;
      scene.add(turn);
      turn.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(turn), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3());
      const far = Math.max(size.x / (W / H), size.y) / (2 * Math.tan((10 * Math.PI) / 180)) * 0.98 + size.z * 0.35;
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
    constructor(color) {
      sleeve = color || sleeve;
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(54, 1, 0.01, 6);
      this.hemi = new T.HemisphereLight('#ffffff', '#888888', 1);
      this.sun = new T.DirectionalLight('#ffffff', 1);
      this.pop = new T.PointLight('#ffb765', 0, 3, 1.4);
      this.scene.add(this.hemi, this.sun, this.sun.target, this.pop);
      this.root = new T.Group();
      this.scene.add(this.root);
      this.stuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#0e0f0f' });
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
      this.limbs = [0, 1].map(() => { const k = new CS.Sculpt(); arm(k, [0, 0, 0], [0, 0, 0.42]); const m = new T.Mesh(k.geometry(), this.stuff); m.frustumCulled = false; m.visible = false; this.scene.add(m); return m; });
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
      const b = BUILD[id](), g = { id, spec: b, root: new T.Group(), parts: {} };
      for (const part of ['body', 'mag', 'slide', 'left']) if (b[part]) { const m = new T.Mesh(b[part].geometry(), this.stuff); m.frustumCulled = false; g.root.add(m); g.parts[part] = m; }
      if (b.drum) g.parts.slide.position.set(...b.drum);
      g.root.visible = false;
      this.root.add(g.root);
      return (this.guns[id] = g);
    }
    kit(id) {
      if (this.kits[id]) return this.kits[id];
      const b = KIT[id](), root = new T.Group();
      const item = new T.Mesh(b.item.geometry(), this.stuff), hand = new T.Mesh(b.hand.geometry(), this.stuff);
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
      this.kickV += s.kick * 26 * power;
      this.climbV += s.climb * 22 * power;
      this.pop1 = 1;
      this.flick = 0;
      this.drumTurn += Math.PI / 3;
      this.flash.rotation.z = Math.random() * 6.3;
      this.flashSize = (id === 'shotgun' ? 0.34 : id === 'sniper' ? 0.36 : id === 'revolver' ? 0.27 : 0.2) * (0.8 + Math.random() * 0.45);
    }
    slashed(id) { this.swing = 0; this.swingN = (this.swingN + 1) % SWINGS[id].length; this.trail.list = []; }
    used(kind) { this.useT = 0; this.useKind = kind; }
    equipped() { this.raise = 0; }

    /* The end of the barrel in the big world, for tracers and light. */
    muzzleIn(camera, out) {
      const g = this.now;
      if (!g || !g.spec.muzzle) return out.set(0.12, -0.1, -0.7).applyMatrix4(camera.matrixWorld);
      out.set(...g.spec.muzzle).applyMatrix4(g.root.matrixWorld);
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
      this.hold = damp(this.hold, s.holding ? 1 : 0, 12, dt);
      this.useT += dt;
      const busy = Math.max(this.hold, this.useT < 0.7 ? 1 - seg(this.useT, 0.45, 0.7) : 0);
      root.visible = !p.scoped;

      this.limbs[0].visible = this.limbs[1].visible = false;
      if (!spec.melee) { this.trail.mesh.visible = false; this.trail.list = []; }
      const reload = p.reloading > 0 && p.reloadFor ? 1 - p.reloading / p.reloadFor : 0;
      if (spec.melee) this.poseMelee(g, id, dt, { bobX, bobY, calm, low, narrow });
      else {
        let x = spec.at[0] * narrow, y = spec.at[1], z = spec.at[2] - (tall ? 0.07 : 0), rx = spec.turn[0], ry = spec.turn[1] * narrow, rz = 0;
        const P = g.parts, base = (m) => m && m.position.set(0, 0, 0);
        base(P.mag); base(P.left); if (!spec.drum) base(P.slide);
        if (P.mag) { P.mag.visible = !spec.shellByShell; P.mag.rotation.set(0, 0, 0); }
        if (P.left) P.left.visible = busy < 0.5 || Boolean(reload);
        this.flick += dt;

        if (reload && spec.shellByShell) {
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
          else if (!spec.pump && !spec.boltAction && !spec.drum) P.slide.position.z = 0.035 * Math.sin(kick * Math.PI);
          if (spec.pump) {
            const q = this.wasShells ? (this.pumpT = (this.pumpT || 0) + dt) : this.flick, w = bump(q, this.wasShells ? 0.05 : 0.22, this.wasShells ? 0.18 : 0.34, this.wasShells ? 0.24 : 0.4, this.wasShells ? 0.4 : 0.54);
            P.slide.position.z = spec.pump * w; P.left.position.z = spec.pump * w; rx += 0.05 * w; rz += 0.05 * w;
            if (this.wasShells && q > 0.45) { this.wasShells = false; this.pumpT = 0; }
          }
          if (spec.boltAction) { const w = bump(this.flick, 0.3, 0.5, 0.62, 0.85), lift = bump(this.flick, 0.2, 0.32, 0.8, 0.95); P.slide.position.set(0, 0.012 * lift, spec.boltAction * w); P.slide.rotation.z = 0.9 * lift; rz += 0.16 * lift; rx += 0.05 * lift; y -= 0.012 * lift; } else if (P.slide && !spec.drum) P.slide.rotation.z = 0;
        } else { this.pumpT = 0; if (P.slide && !spec.drum) P.slide.rotation.z = 0; }
        if (spec.drum) { P.slide.rotation.z = damp(P.slide.rotation.z, this.drumTurn, 16, dt); if (!reload) P.slide.position.set(...spec.drum); }

        z += this.kick; rx += this.climb;
        /* Tuck the gun in while the other hand is busy. */
        x += 0.03 * busy * narrow; y -= 0.05 * busy; rz -= 0.22 * busy; rx -= 0.12 * busy;
        root.position.set(x + bobX - this.swayX * 0.35, y + bobY + calm - low + this.swayY * 0.3, z);
        root.rotation.set(rx - low * 1.9 + this.swayY * 0.9, ry + this.swayX * 1.1, rz + this.swayX * 0.7 + bobX * 1.6);
      }

      /* Muzzle flash. */
      this.pop1 = Math.max(0, this.pop1 - dt * 17);
      this.flash.visible = this.pop1 > 0 && !p.scoped && Boolean(spec.muzzle);
      if (this.flash.visible) {
        root.updateMatrixWorld();
        this.flash.position.set(spec.muzzle[0], spec.muzzle[1], spec.muzzle[2] - 0.02).applyMatrix4(root.matrix);
        this.flash.scale.setScalar(this.flashSize * (0.65 + this.pop1 * 0.45));
        this.flash.material.opacity = Math.min(1, this.pop1 * 1.6);
        this.pop.position.copy(this.flash.position);
      }
      this.pop.intensity = this.pop1 * 0.9;
      this.poseKit(p, dt, { narrow, tall });
      this.scene.updateMatrixWorld();
    }

    poseMelee(g, id, dt, { bobX, bobY, calm, low, narrow }) {
      const spec = g.spec, len = id === 'katana' ? 0.46 : 0.3, at = v3(spec.at), lie = v3(spec.lie);
      at.x *= narrow;
      this.swing += dt;
      const q = this.swing / len, rest = { p: at.clone(), d: lie.clone().normalize() };
      let edge = new T.Vector3(-0.35, -0.35, -1), pos = rest.p, dir = rest.d;
      if (q < 1) {
        const keys = [[0, rest.p, rest.d], ...SWINGS[id][this.swingN].map(([k, a, b]) => [k, v3(a).setX(a[0] * narrow), v3(b).normalize()]), [1, rest.p, rest.d]];
        const look = (k) => { let i = 0; while (i < keys.length - 2 && k > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], f = clamp((k - a[0]) / (b[0] - a[0]), 0, 1), e = i === keys.length - 2 || i === 0 ? f * f * (3 - 2 * f) : f; return { p: a[1].clone().lerp(b[1], e), d: a[2].clone().lerp(b[2], e).normalize() }; };
        const n = look(q), m = look(Math.max(0, q - 0.04)), move = n.d.clone().sub(m.d), w = bump(q, 0.1, 0.22, 0.62, 0.85);
        pos = n.p; dir = n.d;
        if (move.lengthSq() > 1e-6) edge.lerp(move.normalize(), w);
      }
      /* Blade up its own y, cutting edge along -z. */
      const Y = dir, Z = edge.multiplyScalar(-1);
      Z.addScaledVector(Y, -Z.dot(Y)).normalize();
      const X = new T.Vector3().crossVectors(Y, Z);
      g.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
      g.root.position.set(pos.x + bobX - this.swayX * 0.35, pos.y + bobY + calm - low + this.swayY * 0.3, pos.z);
      g.root.updateMatrixWorld(true);
      spec.wrists.forEach((w, i) => this.reach(i, w, g.root, i ? [-0.3 * narrow, -0.5, 0.02] : [0.36 * narrow, -0.5, 0.05]));
      const tr = this.trail;
      if (q > 0.12 && q < 0.72) tr.list.unshift([new T.Vector3(0, spec.blade[0] + (spec.blade[1] - spec.blade[0]) * 0.35, -0.012).applyMatrix4(g.root.matrixWorld), new T.Vector3(0, spec.blade[1], -0.004).applyMatrix4(g.root.matrixWorld)]);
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
        c.setXYZ(i * 2, k * 0.1, k * 0.12, k * 0.13); c.setXYZ(i * 2 + 1, k * 0.85, k * 0.95, k);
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
      if (this.useKind === 'grenade' && q < 0.45) {
        const f = seg(q, 0, 0.16), away = seg(q, 0.2, 0.45);
        k.root.visible = true; k.item.visible = q < 0.05;
        k.root.position.set((-0.15 + 0.12 * f) * narrow, -0.02 - 0.04 * f - 0.3 * away, z0 + 0.1 - 0.22 * f);
        k.root.rotation.set(0.5 - 1.5 * f, 0, 0.25);
        return;
      }
      if (this.useKind === 'medkit' && q < 0.8) {
        const f = bump(q, 0, 0.18, 0.55, 0.8), stab = bump(q, 0.2, 0.3, 0.5, 0.62);
        k.root.visible = true; k.item.visible = true;
        k.root.position.set((-0.15 + 0.05 * stab) * narrow, -0.1 - 0.28 * (1 - f) - 0.02 * stab, z0 + 0.05 * stab);
        k.root.rotation.set(0.2 + 0.5 * stab, 0, -0.5 - 0.7 * stab);
        return;
      }
      k.root.visible = this.hold > 0.03 && p.kit.id === 'grenade' && p.kit.count > 0;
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

    dispose() { this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.stuff.dispose(); this.flashTex.dispose(); }
  };
})();
