/* Camera Shooter - the six guns of version 4.2 that you earn with missions: how they look, and how their bullets look.
   The cowboy rifle, the tommy gun, the dragon shotgun, the grenade launcher, the freeze ray and the lightning gun.
   What the bullets do is in bullets.js, the numbers are in data.js and the missions in progress.js.
   Gun space, as in guns.js: -z is where the barrel points, y is up, x is right, 0 is the trigger.                    */
(function () {
  const CS = window.CS, T = window.THREE, { BUILD, fist, arm, rightHand, leftUnder, grip, guard, pipe, GUNMETAL, BLACK, POLY, WOOD, TAPE, BRASS, SILVER } = CS.forge;
  const { sin, cos, PI, hypot, random } = Math, rand = (a, b) => a + (b - a) * random();
  const four = () => [new CS.Sculpt(), new CS.Sculpt(), new CS.Sculpt(), new CS.Sculpt()], SIDE = [0, -PI / 2, 0], DISC = [PI / 2, 0, 0], AHEAD = [-PI / 2, 0, 0];
  const GOLD = { color: '#d8a02c', rough: 0.26, metal: 0.95 };
  /* A hand round a handle that hangs down in front. */
  const front = (left, z, y = -0.052) => { left.place({ at: [0, y, z], rot: [-0.12, 0, 0] }, () => fist(left, -1, { thick: 0.019 })); arm(left, [-0.03, y - 0.012, z + 0.034], [-0.2, -0.24, 0.3]); };
  const both = (left) => { left.place({ at: [-0.012, -0.062, 0.012], rot: [-0.3, -0.35, 0] }, () => fist(left, -1, { thick: 0.028 })); arm(left, [-0.045, -0.078, 0.04], [-0.2, -0.24, 0.32]); };

  /* ================= the cowboy rifle ================= */
  BUILD.lever = () => {
    const [body, mag, slide, left] = four(), PLATE = { color: '#bb8f3c', rough: 0.32, metal: 0.92, wear: 0.05 };
    body.slab([[0.052, 0.058], [-0.128, 0.064], [-0.134, 0.004], [-0.06, -0.006], [0.03, -0.004], [0.056, 0.02]], 0.037, { rot: SIDE, bevel: 0.006, ...PLATE });
    /* The door for new bullets, two screws and a star. */
    body.box(0.003, 0.018, 0.044, { at: [0.0188, 0.026, -0.058], bevel: 0.001, color: '#2a2418', rough: 0.6, metal: 0.5 });
    for (const s of [1, -1]) for (const [y, z] of [[0.05, 0.02], [0.012, -0.112]]) body.can(0.004, 0.004, 0.003, { at: [s * 0.0188, y, z], rot: [0, 0, PI / 2], seg: 8, ...BRASS, dim: 0.6 });
    for (let i = 0; i < 5; i++) body.box(0.0026, 0.016, 0.0052, { at: [-0.0188, 0.031 + cos(i * 1.2566) * 0.0065, -0.045 + sin(i * 1.2566) * 0.0065], rot: [i * 1.2566, 0, 0], bevel: 0.0006, ...SILVER });
    body.slab([[-0.018, 0.034], [0.05, 0.03], [0.1, 0.008], [0.25, -0.008], [0.25, -0.086], [0.12, -0.058], [0.058, -0.074], [0.022, -0.068], [0.012, -0.024]], 0.036, { rot: SIDE, at: [0, 0.008, 0.03], bevel: 0.012, ...WOOD, color: '#7a4522' });
    body.slab([[0.248, -0.002], [0.258, -0.004], [0.258, -0.084], [0.248, -0.082]], 0.034, { rot: SIDE, at: [0, 0.004, 0.03], bevel: 0.004, ...PLATE });
    /* Eight sides, with the bullets lying in the pipe below. */
    body.can(0.0128, 0.0112, 0.5, { at: [0, 0.049, -0.38], rot: AHEAD, seg: 8, ...GUNMETAL });
    body.can(0.0045, 0.0045, 0.003, { at: [0, 0.049, -0.6305], rot: AHEAD, seg: 8, color: '#060707', rough: 1 });
    pipe(body, 0.0098, -0.13, -0.585, 0.0245, GUNMETAL); pipe(body, 0.0108, -0.575, -0.592, 0.0245, PLATE);
    body.loft([[0, 0.0225, 0.0235], [0.12, 0.022, 0.0235], [0.2, 0.0195, 0.021]], { at: [0, 0.0285, -0.133], rot: AHEAD, square: 2.7, seg: 14, ...WOOD, color: '#7a4522' });
    for (const [z, r] of [[-0.335, 0.0215], [-0.54, 0.0165]]) body.loft([[0, r, r + 0.003], [0.012, r, r + 0.003]], { at: [0, z < -0.5 ? 0.037 : 0.0295, z], rot: AHEAD, square: 2.5, seg: 14, crisp: true, ...PLATE });
    body.box(0.0032, 0.016, 0.014, { at: [0, 0.069, -0.612], bevel: 0.001, ...GUNMETAL }); body.ball(0.0034, { at: [0, 0.0775, -0.612], ...BRASS, seg: 8, rows: 6 });
    for (const s of [1, -1]) body.box(0.0035, 0.012, 0.007, { at: [s * 0.0055, 0.069, -0.17], rot: [0, 0, s * 0.35], bevel: 0.001, ...BLACK });
    body.tube([[0, 0.048, 0.044], [0, 0.066, 0.055], [0, 0.074, 0.067]], [0.0052, 0.0044, 0.0056], { ...GUNMETAL, seg: 7 });
    body.tube([[0, 0.004, -0.02], [0, -0.012, -0.018], [0, -0.022, -0.024]], 0.003, { ...GUNMETAL, seg: 5 });
    /* The lever: a loop for three fingers that turns round its front end. */
    slide.tube([[0, -0.002, -0.058], [0, -0.03, -0.062], [0, -0.042, -0.044], [0, -0.04, -0.008], [0, -0.05, 0.004], [0, -0.092, 0.012], [0, -0.118, 0.034], [0, -0.12, 0.06], [0, -0.098, 0.07], [0, -0.052, 0.05], [0, -0.012, 0.03]], 0.0042, { ...PLATE, seg: 7 });
    mag.can(0.0062, 0.0062, 0.04, { at: [0, -0.03, -0.09], rot: AHEAD, ...BRASS, seg: 9 }); mag.can(0.006, 0.0022, 0.015, { at: [0, -0.03, -0.117], rot: AHEAD, color: '#9a5a35', metal: 0.8, rough: 0.35, seg: 9 });
    rightHand(body); leftUnder([0, -0.002, -0.245], [-0.2, -0.22, 0.33], 0.024)(left);
    return { body, mag, slide, left, at: [0.112, -0.144, -0.36], turn: [0.014, 0.035, 0], muzzle: [0, 0.049, -0.65], eject: [0.02, 0.07, -0.03], magAt: [0, -0.03, 0.2], kick: 0.058, climb: 0.13, shellByShell: true, lever: [0.85, -0.002, -0.058] };
  };

  /* ================= the tommy gun ================= */
  BUILD.tommy = () => {
    const [body, mag, slide, left] = four(), OAK = { ...WOOD, color: '#7d4423' };
    body.slab([[0.082, 0.05], [0.07, 0.066], [-0.18, 0.066], [-0.19, 0.056], [-0.19, 0.014], [-0.15, 0.0], [0.05, 0.0], [0.082, 0.016]], 0.04, { rot: SIDE, bevel: 0.005, ...GUNMETAL, wear: 0.2 });
    body.box(0.003, 0.018, 0.06, { at: [0.0202, 0.046, -0.07], bevel: 0.001, color: '#0c0d0d', rough: 0.85 });
    for (const s of [1, -1]) { body.can(0.0055, 0.0055, 0.004, { at: [s * 0.0205, 0.02, 0.03], rot: [0, 0, PI / 2], seg: 10, ...SILVER }); body.box(0.004, 0.006, 0.02, { at: [s * 0.0215, 0.022, 0.02], rot: [0.5, 0, 0], bevel: 0.001, ...SILVER }); }
    /* A thin barrel with rings that keep it cool, and a nose with slots. */
    pipe(body, 0.0105, -0.185, -0.47, 0.043, GUNMETAL);
    for (let i = 0; i < 15; i++) pipe(body, 0.0178 - i * 0.00022, -0.2 - i * 0.0088, -0.2045 - i * 0.0088, 0.043, GUNMETAL);
    pipe(body, 0.0158, -0.455, -0.53, 0.043, BLACK);
    for (let i = 0; i < 4; i++) body.box(0.02, 0.006, 0.0062, { at: [0, 0.057, -0.473 - i * 0.0135], bevel: 0.001, color: '#050606', rough: 1 });
    body.can(0.0062, 0.0062, 0.003, { at: [0, 0.043, -0.531], rot: AHEAD, seg: 10, color: '#050606', rough: 1 });
    body.box(0.0036, 0.018, 0.013, { at: [0, 0.067, -0.455], bevel: 0.001, ...BLACK });
    for (const s of [1, -1]) body.box(0.003, 0.02, 0.018, { at: [s * 0.0085, 0.077, 0.052], bevel: 0.001, ...BLACK });
    body.box(0.02, 0.004, 0.018, { at: [0, 0.069, 0.052], bevel: 0.001, ...BLACK });
    body.place({ at: [0, 0.006, -0.262] }, () => { grip(body, OAK, 0.1); for (let i = 0; i < 3; i++) body.box(0.0355, 0.0035, 0.03, { at: [0, -0.032 - i * 0.019, 0.017 + i * 0.004], rot: [0.12, 0, 0], bevel: 0.001, ...OAK, dim: 0.5 }); });
    body.box(0.03, 0.014, 0.09, { at: [0, 0.018, -0.225], bevel: 0.004, ...OAK });
    body.slab([[0.075, 0.034], [0.13, 0.026], [0.27, 0.0], [0.275, -0.092], [0.16, -0.05], [0.075, 0.004]], 0.036, { rot: SIDE, bevel: 0.012, ...OAK });
    body.box(0.032, 0.084, 0.008, { at: [0, -0.046, 0.274], rot: [-0.05, 0, 0], bevel: 0.003, ...GUNMETAL });
    grip(body, OAK); guard(body);
    /* The drum. */
    mag.can(0.0615, 0.0615, 0.036, { at: [0, -0.056, -0.112], rot: DISC, seg: 30, ...GUNMETAL, wear: 0.25 });
    for (const s of [1, -1]) {
      mag.can(0.0545, 0.0545, 0.004, { at: [0, -0.056, -0.112 + s * 0.019], rot: DISC, seg: 28, ...GUNMETAL, dim: 0.8 }); mag.can(0.016, 0.016, 0.006, { at: [0, -0.056, -0.112 + s * 0.0215], rot: DISC, seg: 14, ...BRASS });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; mag.box(0.0055, 0.03, 0.004, { at: [sin(a) * 0.035, -0.056 + cos(a) * 0.035, -0.112 + s * 0.0215], rot: [0, 0, -a], bevel: 0.0015, ...GUNMETAL, dim: 1.25 }); }
    }
    mag.box(0.02, 0.02, 0.04, { at: [0, 0.004, -0.112], bevel: 0.003, ...BLACK });
    slide.can(0.0075, 0.009, 0.013, { at: [0, 0.074, -0.09], seg: 10, ...SILVER });
    rightHand(body, true, 0.02); front(left, -0.247);
    return { body, mag, slide, left, at: [0.112, -0.146, -0.36], turn: [0.012, 0.035, 0], muzzle: [0, 0.043, -0.545], eject: [0.03, 0.05, -0.07], magAt: [0.0, -0.085, 0.135], kick: 0.02, climb: 0.03, aim: { y: -0.088 } };
  };

  /* ================= the dragon shotgun ================= */
  BUILD.dragon = () => {
    const [body, mag, slide, left] = four(), RED = { color: '#9c1d17', rough: 0.3, metal: 0.25, wear: 0.02 }, DARK = { color: '#1d1a1c', rough: 0.4, metal: 0.4 }, BONE = { color: '#f3ead2', rough: 0.4 }, EYE = { color: '#ffb21e', glow: 3.2, rough: 0.3 };
    body.box(0.045, 0.066, 0.2, { at: [0, 0.028, -0.045], bevel: 0.013, ...RED });
    for (const s of [1, -1]) { body.tube([[s * 0.0235, 0.005, 0.03], [s * 0.0245, 0.03, 0.01], [s * 0.0245, 0.012, -0.03], [s * 0.0245, 0.042, -0.07], [s * 0.0245, 0.02, -0.11], [s * 0.0235, 0.04, -0.135]], [0.002, 0.0035, 0.004, 0.0036, 0.003, 0.0014], { ...GOLD, seg: 7 }); body.ball(0.004, { at: [s * 0.0245, 0.046, 0.02], ...GOLD, seg: 8, rows: 6 }); }
    guard(body);
    body.slab([[-0.02, 0.03], [0.05, 0.03], [0.1, 0.012], [0.24, 0.0], [0.24, -0.07], [0.11, -0.052], [0.055, -0.075], [0.02, -0.07], [0.012, -0.03]], 0.038, { rot: SIDE, at: [0, 0.008, 0.03], bevel: 0.012, ...DARK });
    body.slab([[0.222, 0.004], [0.252, 0.002], [0.252, -0.074], [0.222, -0.07]], 0.041, { rot: SIDE, at: [0, 0.008, 0.03], bevel: 0.01, ...GOLD });
    pipe(body, 0.0165, -0.14, -0.52, 0.044, RED); pipe(body, 0.0118, -0.14, -0.48, 0.013, DARK);
    for (const z of [-0.15, -0.32, -0.49]) pipe(body, 0.0185, z, z - 0.012, 0.044, GOLD);
    /* A row of scales along its back. */
    for (let i = 0; i < 11; i++) body.slab([[0.014, 0], [-0.012, 0], [0.01, 0.014 - Math.abs(i - 5) * 0.0011]], 0.0045, { at: [0, 0.058, -0.165 - i * 0.03], rot: SIDE, bevel: 0.0012, ...GOLD });
    /* The head: the fire comes out of its mouth. */
    body.place({ at: [0, 0.044, -0.5] }, () => {
      body.loft([[0, 0.02, 0.021], [0.03, 0.031, 0.031], [0.062, 0.032, 0.029]], { rot: AHEAD, seg: 16, ...RED });
      body.loft([[0, 0.0315, 0.0165], [0.035, 0.0265, 0.0125], [0.082, 0.0215, 0.0105], [0.1, 0.0165, 0.0085], [0.108, 0.006, 0.004]], { at: [0, 0.0145, -0.055], rot: [-PI / 2 - 0.1, 0, 0], seg: 16, square: 2.6, ...RED });
      body.loft([[0, 0.0285, 0.0105], [0.04, 0.0235, 0.0085], [0.076, 0.0165, 0.007], [0.09, 0.006, 0.003]], { at: [0, -0.0165, -0.05], rot: [-PI / 2 + 0.3, 0, 0], seg: 16, square: 2.6, ...RED, dim: 0.85 });
      body.can(0.0145, 0.0145, 0.03, { at: [0, 0, -0.063], rot: AHEAD, seg: 14, color: '#120606', rough: 1 }); body.can(0.0085, 0.0085, 0.004, { at: [0, 0, -0.08], rot: AHEAD, seg: 12, color: '#ff6a12', glow: 1.6 });
      for (const s of [1, -1]) {
        body.ball(0.0068, { at: [s * 0.0225, 0.0265, -0.072], ...EYE, seg: 10, rows: 8 }); body.box(0.003, 0.0115, 0.0025, { at: [s * 0.0285, 0.0268, -0.0745], bevel: 0.0008, color: '#150505' });
        body.tube([[s * 0.012, 0.037, -0.062], [s * 0.026, 0.0385, -0.078], [s * 0.0325, 0.032, -0.09]], [0.0045, 0.0042, 0.0015], { ...GOLD, seg: 7 });
        body.tube([[s * 0.018, 0.024, -0.03], [s * 0.03, 0.043, -0.006], [s * 0.032, 0.056, 0.03], [s * 0.026, 0.074, 0.056]], [0.0075, 0.0062, 0.0042, 0.0012], { ...GOLD, seg: 8 });
        body.slab([[0, 0.012], [0.05, 0.026], [0.032, 0.004], [0.052, -0.01], [0.024, -0.012], [0, -0.014]], 0.004, { at: [s * 0.0315, 0.002, -0.022], rot: [0, -PI / 2 + s * 0.35, 0], bevel: 0.0012, ...GOLD });
        body.ball(0.0042, { at: [s * 0.0085, 0.0315, -0.151], ...GOLD, seg: 8, rows: 6 });
        body.tube([[s * 0.0165, 0.021, -0.14], [s * 0.042, 0.017, -0.142], [s * 0.056, 0.0, -0.118], [s * 0.05, -0.018, -0.09]], [0.0022, 0.002, 0.0016, 0.0006], { ...GOLD, seg: 6 });
        for (let i = 0; i < 4; i++) { const f = i / 3, r = 0.0235 - f * 0.0085, z = -0.07 - f * 0.062; body.can(0.0036, 0.0002, 0.0145 - f * 0.003 + (i === 3 ? 0.008 : 0), { at: [s * r, 0.0035 + f * 0.0045, z], rot: [PI, 0, 0], seg: 6, ...BONE }); if (i < 3) body.can(0.0032, 0.0002, 0.0105, { at: [s * (r - 0.002), -0.0165 - f * 0.012, z + 0.004], seg: 6, ...BONE }); }
      }
    });
    slide.loft([[0, 0.027, 0.026], [0.15, 0.027, 0.026]], { at: [0, 0.017, -0.24], rot: AHEAD, square: 2.6, seg: 14, crisp: true, ...DARK });
    for (let i = 0; i < 5; i++) slide.loft([[0, 0.0285, 0.0275], [0.007, 0.0285, 0.0275]], { at: [0, 0.017, -0.258 - i * 0.026], rot: AHEAD, square: 2.6, seg: 14, crisp: true, ...GOLD });
    mag.can(0.0095, 0.0095, 0.05, { at: [0, -0.03, -0.09], rot: AHEAD, color: '#ff7a14', glow: 0.5, rough: 0.5, seg: 9 }); mag.can(0.01, 0.01, 0.012, { at: [0, -0.03, -0.062], rot: AHEAD, ...BRASS, seg: 9 });
    rightHand(body); leftUnder([0, -0.012, -0.315], [-0.2, -0.22, 0.32], 0.026)(left);
    return { body, mag, slide, left, at: [0.115, -0.146, -0.35], turn: [0.014, 0.035, 0], muzzle: [0, 0.042, -0.665], eject: [0.03, 0.04, -0.05], magAt: [0, -0.03, 0.22], kick: 0.075, climb: 0.15, shellByShell: true, pump: 0.075, glow: '#ff9a4a', aim: { y: -0.082 } };
  };

  /* ================= the grenade launcher ================= */
  BUILD.lobber = () => {
    const [body, mag, slide, left] = four(), OLIVE = { color: '#5b6239', rough: 0.6, metal: 0.2, wear: 0.08 }, WARN = { color: '#e2a81c', rough: 0.55 };
    /* A frame round the drum, open at the sides, so that you see it turn. */
    body.box(0.03, 0.014, 0.2, { at: [0, 0.076, -0.1], bevel: 0.004, ...GUNMETAL }); body.box(0.03, 0.012, 0.16, { at: [0, -0.052, -0.11], bevel: 0.004, ...GUNMETAL });
    body.slab([[-0.05, 0.08], [0.05, 0.08], [0.062, 0.03], [0.052, -0.046], [-0.052, -0.046], [-0.062, 0.03]], 0.024, { at: [0, 0, -0.026], bevel: 0.006, ...OLIVE });
    body.slab([[-0.042, 0.078], [0.042, 0.078], [0.052, 0.03], [0.044, -0.046], [-0.044, -0.046], [-0.052, 0.03]], 0.016, { at: [0, 0, -0.19], bevel: 0.005, ...OLIVE });
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) body.box(0.003, 0.02, 0.006, { at: [s * 0.0565, 0.03, -0.018 - i * 0.0075], rot: [0.5, 0, 0], bevel: 0.0008, ...WARN });
    pipe(body, 0.0275, -0.195, -0.405, 0.044, OLIVE); pipe(body, 0.0305, -0.385, -0.41, 0.044, GUNMETAL); pipe(body, 0.0305, -0.2, -0.215, 0.044, GUNMETAL); pipe(body, 0.0212, -0.405, -0.4115, 0.044, { color: '#060707', rough: 1 });
    pipe(body, 0.0282, -0.33, -0.342, 0.044, WARN);
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) body.box(0.006, 0.008, 0.024, { at: [s * 0.0265, 0.044, -0.235 - i * 0.03], bevel: 0.002, ...GUNMETAL });
    /* Sights, a handle in front and a folding stock. */
    for (const s of [1, -1]) body.box(0.004, 0.03, 0.02, { at: [s * 0.016, 0.099, -0.05], bevel: 0.0015, ...BLACK });
    body.box(0.036, 0.004, 0.02, { at: [0, 0.115, -0.05], bevel: 0.001, ...BLACK }); body.box(0.036, 0.005, 0.03, { at: [0, 0.085, -0.05], bevel: 0.001, ...BLACK });
    body.ball(0.0022, { at: [0, 0.1, -0.055], color: '#ff3a14', glow: 5, seg: 6, rows: 4 });
    body.box(0.022, 0.012, 0.12, { at: [0, 0.012, -0.26], bevel: 0.003, ...BLACK });
    body.place({ at: [0, 0.006, -0.285] }, () => grip(body, POLY, 0.1));
    for (const y of [0.05, 0.026]) pipe(body, 0.0065, -0.02, 0.19, y, GUNMETAL);
    body.slab([[0.178, 0.066], [0.206, 0.064], [0.208, -0.05], [0.188, -0.054], [0.178, 0.0]], 0.034, { rot: SIDE, bevel: 0.008, ...BLACK, rough: 0.9 });
    grip(body, POLY); body.place({ at: [0, 0.0, -0.004] }, () => guard(body));
    /* The drum with six of them in it. */
    slide.loft([[-0.066, 0.048, 0.048], [-0.06, 0.0515, 0.0515], [0.06, 0.0515, 0.0515], [0.066, 0.048, 0.048]], { rot: DISC, seg: 24, crisp: true, ...GUNMETAL, dim: 0.9 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI, x = sin(a) * 0.0325, y = cos(a) * 0.0325, b = a + PI / 6;
      slide.can(0.0142, 0.0142, 0.004, { at: [x, y, 0.066], rot: DISC, seg: 14, ...BRASS }); slide.can(0.0052, 0.0052, 0.003, { at: [x, y, 0.0685], rot: DISC, seg: 8, ...SILVER });
      slide.can(0.0145, 0.0145, 0.003, { at: [x, y, -0.0655], rot: DISC, seg: 14, color: '#0b0c0b', rough: 1 }); slide.ball(0.0118, { at: [x, y, -0.062], ...WARN, seg: 12, rows: 8 });
      slide.can(0.0085, 0.0085, 0.1, { at: [sin(b) * 0.0512, cos(b) * 0.0512, 0], rot: DISC, seg: 10, color: '#2c2f27', rough: 0.8 });
    }
    mag.tube([[0, 0.082, 0.004], [0, 0.092, 0.014], [0, 0.094, 0.026]], [0.005, 0.0045, 0.006], { ...SILVER, seg: 6 });
    rightHand(body); front(left, -0.27);
    return { body, mag, slide, left, at: [0.122, -0.158, -0.34], turn: [0.014, 0.035, 0], muzzle: [0, 0.044, -0.43], eject: null, magAt: [-0.03, 0.05, 0.12], kick: 0.06, climb: 0.16, drum: [0, 0.0115, -0.108], aim: { y: -0.1 } };
  };

  /* ================= the freeze ray ================= */
  BUILD.icegun = () => {
    const [body, mag, slide, left] = four(), SHELL = { color: '#dfe8ef', rough: 0.3, metal: 0.1 }, NAVY = { color: '#27415c', rough: 0.45, metal: 0.4 }, ICE = { color: '#bdeaff', glow: 0.55, rough: 0.12, metal: 0.1 }, BLUE = { color: '#39b8ff', glow: 2.4, rough: 0.3 };
    body.loft([[0, 0.02, 0.022], [0.012, 0.026, 0.03], [0.1, 0.0275, 0.031], [0.165, 0.021, 0.023], [0.175, 0.016, 0.018]], { at: [0, 0.045, 0.045], rot: AHEAD, seg: 18, square: 2.4, ...SHELL });
    for (const s of [1, -1]) { body.box(0.004, 0.012, 0.09, { at: [s * 0.0265, 0.046, -0.02], bevel: 0.0015, ...NAVY }); body.box(0.0035, 0.0045, 0.075, { at: [s * 0.0285, 0.046, -0.02], bevel: 0.001, ...BLUE }); }
    body.box(0.03, 0.02, 0.09, { at: [0, 0.012, -0.04], bevel: 0.006, ...NAVY });
    pipe(body, 0.0115, -0.12, -0.255, 0.045, SILVER);
    for (let i = 0; i < 4; i++) pipe(body, 0.0205 - i * 0.0014, -0.148 - i * 0.024, -0.155 - i * 0.024, 0.045, i % 2 ? NAVY : BLUE);
    body.loft([[0, 0.0125, 0.0125], [0.016, 0.022, 0.022], [0.03, 0.0245, 0.0245]], { at: [0, 0.045, -0.25], rot: AHEAD, seg: 16, open: 'top', ...SHELL }); body.can(0.0145, 0.0145, 0.004, { at: [0, 0.045, -0.262], rot: AHEAD, seg: 14, ...BLUE, glow: 3 });
    /* Ice has grown round the nose. */
    for (const [a, l, r, z, out] of [[0.3, 0.05, 0.0075, -0.262, 0.32], [1.35, 0.034, 0.006, -0.25, 0.5], [2.3, 0.03, 0.0052, -0.262, 0.45], [3.5, 0.042, 0.0066, -0.255, 0.4], [4.6, 0.028, 0.0052, -0.262, 0.6], [5.5, 0.044, 0.0068, -0.258, 0.35]]) body.place({ at: [sin(a) * 0.0215, 0.045 + cos(a) * 0.0215, z], rot: [0, 0, -a] }, () => body.can(r, 0.0004, l, { at: [0, sin(out) * l * 0.5, -cos(out) * l * 0.5], rot: [-PI / 2 + out, 0, 0], seg: 5, crisp: true, ...ICE }));
    for (const [x, z, l] of [[0.008, 0.01, 0.018], [-0.01, -0.02, 0.022], [0.004, -0.045, 0.015]]) body.can(0.005, 0.0004, l, { at: [x, 0.076 + l * 0.4, z], rot: [0.2, 0, x * -30], seg: 5, crisp: true, ...ICE });
    /* The bottle of cold it drinks from, and the hose to it. */
    mag.can(0.0195, 0.0195, 0.07, { at: [0, -0.036, -0.088], seg: 16, ...ICE, glow: 0.9 }); for (const y of [0.0, -0.036, -0.072]) mag.can(0.0212, 0.0212, 0.007, { at: [0, y, -0.088], seg: 16, ...SILVER }); mag.ball(0.019, { at: [0, -0.074, -0.088], ...NAVY, seg: 14, rows: 8 });
    body.tube([[-0.018, 0.004, -0.085], [-0.036, 0.01, -0.11], [-0.03, 0.04, -0.15], [-0.012, 0.045, -0.165]], 0.0042, { ...BLACK, seg: 7 });
    slide.box(0.012, 0.012, 0.03, { at: [0, 0.08, 0.02], bevel: 0.003, ...NAVY }); slide.box(0.004, 0.012, 0.006, { at: [0, 0.088, 0.02], bevel: 0.001, ...SILVER });
    grip(body, NAVY, 0.1); guard(body); rightHand(body, true, 0.018); both(left);
    return { body, mag, slide, left, at: [0.088, -0.124, -0.43], turn: [0.01, 0.022, 0], muzzle: [0, 0.045, -0.29], eject: null, magAt: [0.01, -0.06, -0.08], kick: 0.006, climb: 0.012, slip: 0.004, glow: '#9fe0ff' };
  };

  /* ================= the lightning gun ================= */
  BUILD.zapper = () => {
    const [body, mag, slide, left] = four(), COPPER = { color: '#c8713a', rough: 0.24, metal: 0.95 }, CLAY = { color: '#efe9dc', rough: 0.3 }, IRON = { color: '#33303d', rough: 0.45, metal: 0.6, wear: 0.05 }, VIOLET = { color: '#b48cff', glow: 3, rough: 0.2 };
    body.slab([[0.07, 0.06], [0.05, 0.074], [-0.15, 0.074], [-0.17, 0.058], [-0.165, 0.016], [-0.1, 0.0], [0.05, -0.002], [0.076, 0.02]], 0.05, { rot: SIDE, bevel: 0.011, ...IRON });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) body.box(0.003, 0.026, 0.0055, { at: [s * 0.0255, 0.038, -0.1 - i * 0.013], bevel: 0.001, ...VIOLET, glow: 1.6 }); body.box(0.004, 0.03, 0.05, { at: [s * 0.0255, 0.036, -0.02], bevel: 0.002, ...COPPER, dim: 0.8 }); body.can(0.0038, 0.0038, 0.003, { at: [s * 0.0272, 0.046, -0.036], rot: [0, 0, PI / 2], seg: 8, ...SILVER }); body.can(0.0038, 0.0038, 0.003, { at: [s * 0.0272, 0.026, -0.004], rot: [0, 0, PI / 2], seg: 8, ...SILVER }); }
    /* Copper wound round a rod of light, held by white rings. */
    pipe(body, 0.0085, -0.16, -0.43, 0.043, VIOLET); pipe(body, 0.024, -0.162, -0.18, 0.043, CLAY); pipe(body, 0.0205, -0.395, -0.41, 0.043, CLAY);
    { const turns = 9, pts = []; for (let i = 0; i <= turns * 9; i++) { const u = i / (turns * 9), a = u * turns * 2 * PI, r = 0.0265 - u * 0.0075; pts.push([sin(a) * r, 0.043 + cos(a) * r, -0.186 - u * 0.205]); } body.tube(pts, 0.0042, { ...COPPER, seg: 6 }); }
    /* The ball it all jumps from, between three fingers. */
    body.ball(0.0215, { at: [0, 0.043, -0.452], ...SILVER, seg: 18, rows: 12, rough: 0.12 }); body.ball(0.0232, { at: [0, 0.043, -0.4535], color: '#a97bff', glow: 0.9, seg: 18, rows: 12, rough: 0.2, scale: 1 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI, x = sin(a), y = cos(a); body.tube([[x * 0.018, 0.043 + y * 0.018, -0.4], [x * 0.04, 0.043 + y * 0.04, -0.425], [x * 0.043, 0.043 + y * 0.043, -0.46], [x * 0.03, 0.043 + y * 0.03, -0.5]], [0.0052, 0.005, 0.0044, 0.0014], { ...COPPER, seg: 7 }); }
    /* Two dials and a lamp on top. */
    for (const z of [-0.03, -0.075]) { body.can(0.0155, 0.0155, 0.012, { at: [0, 0.079, z], seg: 16, ...BRASS }); body.can(0.0125, 0.0125, 0.003, { at: [0, 0.0855, z], seg: 16, color: '#fff3d0', glow: 0.7 }); body.box(0.0016, 0.0015, 0.011, { at: [0.002, 0.0875, z - 0.003], rot: [0, z * 9, 0], bevel: 0.0004, color: '#c0281c' }); }
    body.box(0.022, 0.012, 0.09, { at: [0, 0.008, -0.225], bevel: 0.004, ...IRON }); body.box(0.018, 0.03, 0.014, { at: [0, 0.018, -0.268], bevel: 0.003, ...IRON });
    body.slab([[0.065, 0.054], [0.16, 0.05], [0.25, 0.052], [0.256, -0.06], [0.226, -0.062], [0.17, -0.012], [0.065, 0.004]], 0.036, { rot: SIDE, bevel: 0.01, ...IRON }); body.box(0.038, 0.114, 0.01, { at: [0, -0.004, 0.258], bevel: 0.004, ...BLACK, rough: 0.95 });
    body.tube([[-0.024, 0.02, 0.05], [-0.044, 0.0, 0.0], [-0.042, -0.012, -0.07], [-0.022, -0.02, -0.1]], 0.0052, { ...COPPER, dim: 0.7, seg: 7 });
    /* A battery. */
    mag.box(0.036, 0.078, 0.058, { at: [0, -0.04, -0.105], bevel: 0.006, ...IRON, dim: 0.8 }); for (const y of [-0.02, -0.058]) mag.box(0.038, 0.007, 0.06, { at: [0, y, -0.105], bevel: 0.002, ...COPPER }); for (const s of [1, -1]) mag.slab([[-0.006, 0.014], [0.004, 0.014], [0.001, 0.003], [0.008, 0.003], [-0.004, -0.015], [-0.001, -0.002], [-0.008, -0.002]], 0.002, { at: [s * 0.0188, -0.039, -0.105], rot: SIDE, bevel: 0.0004, color: '#ffe24a', glow: 1.4 });
    slide.box(0.012, 0.01, 0.03, { at: [0.03, 0.058, -0.06], bevel: 0.003, ...SILVER });
    grip(body, POLY); guard(body); rightHand(body); leftUnder([0, -0.012, -0.225], [-0.2, -0.22, 0.34])(left);
    return { body, mag, slide, left, at: [0.115, -0.152, -0.35], turn: [0.012, 0.035, 0], muzzle: [0, 0.043, -0.5], eject: null, magAt: [0, -0.07, 0.12], kick: 0.022, climb: 0.03, slip: 0.012, glow: '#c9a6ff', aim: { y: -0.1 } };
  };

  /* ================= what their bullets look like =================
     color: the flash at the end of the barrel. line: one bullet, for your own gun, your friends' and the replay.
     first: whether it is the first pellet of the shot. vol: how loud it is, if it is not as loud as the others.  */
  const { CELL } = CS.Fx, BLUE = [0.35, 1.25, 3], VIOLET = [1.25, 0.6, 3.2], AMBER = [2.8, 1.15, 0.25];
  const between = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = hypot(...d) || 1e-6; return { d, len, u: d.map((v) => v / len) }; };
  const stroke = (fx, a, b, size, color, alpha, life) => fx.lit.add({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, lx: b[0] - a[0], ly: b[1] - a[1], lz: b[2] - a[2], size, life, r: color[0], g: color[1], b: color[2], a: alpha, cell: CELL.line, spin: 0, fade: 1.4 });
  /* Lightning: a line with a hundred corners. */
  function zigzag(fx, from, to, strong = 1) {
    const { d, len } = between(from, to);
    if (len < 0.2) return;
    const n = Math.round(Math.min(18, Math.max(3, len / 0.55)));
    for (let layer = 0; layer < 2; layer++) {
      let was = from;
      for (let i = 1; i <= n; i++) {
        const k = i / n, off = i === n ? 0 : 0.055 + 0.1 * sin(k * PI) * Math.min(1, len / 5), p = [from[0] + d[0] * k + rand(-off, off), from[1] + d[1] * k + rand(-off, off), from[2] + d[2] * k + rand(-off, off)];
        stroke(fx, was, p, (layer ? 0.02 : 0.085) * strong, layer ? [2.6, 2.4, 3.4] : VIOLET, layer ? 1 : 0.42, layer ? 0.13 : 0.2);
        /* Now and then a branch that leads nowhere. */
        if (layer && i < n && random() < 0.28) { const e = 0.42; stroke(fx, p, [p[0] + d[0] / len * 0.3 + rand(-e, e), p[1] + rand(-e, e), p[2] + d[2] / len * 0.3 + rand(-e, e)], 0.013, VIOLET, 0.9, 0.1); }
        was = p;
      }
    }
    fx.dot(to[0], to[1], to[2], 0.42 * strong, VIOLET, 1, 'flash');
    fx.spark(to[0], to[1], to[2], [0, 0.6, 0], 7 * strong, [1.8, 1.4, 3.2], 4);
  }
  CS.SHOTS = {
    lever: { color: AMBER, line(v, from, to) { v.fx.tracer(from, to, [2.8, 2, 0.9], 0.026, 0.95); } },
    dragon: { color: [3, 1.2, 0.2], line(v, from, to, first) {
      const { fx } = v, { len, u } = between(from, to);
      fx.tracer(from, to, [3, 1.1, 0.2], 0.024, 0.75);
      /* Sparks that fall out of every pellet. */
      for (let i = 0; i < 3 * fx.many; i++) { const s = rand(9, 17); fx.lit.add({ x: from[0], y: from[1], z: from[2], vx: u[0] * s + rand(-1.4, 1.4), vy: u[1] * s + rand(-0.6, 1.8), vz: u[2] * s + rand(-1.4, 1.4), life: Math.min(rand(0.25, 0.6), len / s), size: 0.016, r: 3, g: 1.3, b: 0.25, drag: 1.2, fall: 7, streak: 0.022, cell: CELL.dot }); }
      if (!first) return;
      /* The breath of a dragon. */
      fx.hearth(from[0] + u[0] * 2, from[1] + u[1] * 2, from[2] + u[2] * 2, 1.4);
      for (let i = 0; i < 22 * fx.many; i++) { const s = rand(6, 18), life = Math.min(rand(0.2, 0.44), len / s + 0.05); fx.lit.add({ x: from[0], y: from[1], z: from[2], vx: u[0] * s + rand(-1.5, 1.5), vy: u[1] * s + rand(-0.9, 1.5), vz: u[2] * s + rand(-1.5, 1.5), life, size: 0.09, grow: rand(1.6, 3), drag: 1.6, r: 2.6, g: rand(0.6, 1.25), b: 0.18, a: 0.5, turn: rand(-3, 3), cell: CELL.smoke, fade: 1.3 }); }
      fx.puff(from[0] + u[0] * 1.6, from[1] + u[1] * 1.6 + 0.1, from[2] + u[2] * 1.6, u, 2, [0.12, 0.11, 0.1], 0.3, 0.2, 0.9);
    } },
    lobber: { color: [2.4, 1.5, 0.6], line(v, from, to) { const { u } = between(from, to); v.fx.puff(from[0] + u[0] * 0.2, from[1] + u[1] * 0.2, from[2] + u[2] * 0.2, u.map((q) => q * 2), 4, [0.62, 0.62, 0.58], 0.16, 0.4, 0.4); } },
    icegun: { color: BLUE, vol: 0.42, line(v, from, to) {
      const { fx } = v, { d, len } = between(from, to);
      if (len > 0.3) { stroke(fx, from, to, 0.1, BLUE, 0.42, 0.17); stroke(fx, from, to, 0.03, [1.7, 2.7, 3.4], 0.95, 0.13); }
      for (let i = 0; i < 4 * fx.many; i++) { const k = random(); fx.lit.add({ x: from[0] + d[0] * k + rand(-0.05, 0.05), y: from[1] + d[1] * k + rand(-0.05, 0.05), z: from[2] + d[2] * k + rand(-0.05, 0.05), vx: rand(-0.5, 0.5), vy: rand(-0.7, 0.3), vz: rand(-0.5, 0.5), life: rand(0.25, 0.6), size: rand(0.012, 0.03), r: 1, g: 1.8, b: 2.4, a: 0.9, cell: random() < 0.4 ? CELL.cross : CELL.dot }); }
      fx.dot(to[0], to[1], to[2], 0.34, BLUE, 0.9, 'flash');
      fx.puff(to[0], to[1], to[2], [0, 0.3, 0], 1, [0.75, 0.88, 1], 0.13, 0.3, 0.3);
    } },
    zapper: { color: VIOLET, vol: 0.8, line(v, from, to) { zigzag(v.fx, from, to); } },
  };

  /* A grenade from the launcher in the air, nose first, with a thin trail of smoke. */
  const F = CS.Fx.prototype, { nades, model } = F;
  F.model = function (kind) {
    if (this.models[kind] || kind !== 'lobshell') return model.call(this, kind);
    const k = new CS.Sculpt(), ring = { rot: DISC };
    k.can(0.03, 0.03, 0.05, { ...ring, at: [0, 0, -0.012], ...BRASS, seg: 14 }); k.can(0.031, 0.031, 0.008, { ...ring, at: [0, 0, 0.012], color: '#3d4427', rough: 0.7, seg: 14 });
    k.ball(0.0285, { at: [0, 0, 0.016], color: '#e2a81c', rough: 0.5, seg: 14, rows: 10 }); k.can(0.012, 0.012, 0.006, { ...ring, at: [0, 0, 0.044], ...SILVER, seg: 10 });
    return (this.models[kind] = k.geometry());
  };
  F.nades = function (list) {
    if (!list.some((n) => n.kind === 'shell')) { nades.call(this, list); return; }
    nades.call(this, list.filter((n) => n.kind !== 'shell'));
    for (const n of list) {
      if (n.kind !== 'shell') continue;
      const m = this.thing(n, 'lobshell');
      m.position.set(n.x, n.y, n.z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(n.vy, hypot(n.vx, n.vz)), Math.atan2(n.vx, n.vz), n.spin); m.scale.setScalar(1.7);
      this.glow(n.x, n.y, n.z, 0.3, [2, 1.1, 0.3], 0.6);
      if (random() < 0.8 * this.many) this.puff(n.x, n.y, n.z, [0, 0, 0], 1, [0.7, 0.7, 0.68], 0.07, 0.32, 0.1);
    }
  };

  const V = CS.View.prototype, { on_shot, on_foeshot } = V;
  Object.assign(V, {
    on_shot(d) {
      on_shot.call(this, d);
      const { me } = this;
      if (!me || d.by !== me.id) return;
      const later = (ms, fn) => setTimeout(() => { if (this.me === me && me.alive && me.gun.id === d.weapon) fn(); }, ms);
      /* Flip the lever: the empty one jumps out. */
      if (d.weapon === 'lever') later(190, () => { const s = sin(me.yaw), c = cos(me.yaw); this.sound.play('rack', { vol: 0.5, rate: 1.25 }); this.fx.shell(this.eye.x + c * 0.13 - s * 0.32, this.eye.y - 0.08, this.eye.z - s * 0.13 - c * 0.32, [c, -s], () => this.sound.play('ping', { vol: 0.08, rate: 1.4, vary: 0.3 })); });
      if (d.weapon === 'dragon') later(230, () => this.sound.play('rack', { vol: 0.5, rate: 0.85 }));
      if (d.weapon === 'lobber') later(150, () => this.sound.play('out', { vol: 0.35, rate: 1.5 }));
    },
    /* Lightning from a friend jumps on as well. It is worked out again here: only for show. */
    on_foeshot(d) {
      on_foeshot.call(this, d);
      if (d.weapon !== 'zapper' || !d.hit) return;
      const { game } = this, [most, far] = CS.WEAPONS.zapper.arcs, met = new Set();
      let at = d.to, f = null;
      for (const q of game.foes) if (!q.dead && q !== d.foe) { const m = game.midOf(q); if (hypot(m[0] - at[0], m[1] - at[1], m[2] - at[2]) < CS.ENEMIES[q.kind].height * 0.7 + 0.3) f = f || q; }
      if (!f || f.kind === 'human') return;
      for (let i = 0; i < most && f; i++) { met.add(f); f = game.nextArc(at, met, far); if (f) { const to = game.midOf(f); zigzag(this.fx, at, to, 0.8); at = to; } }
    },
    on_arced({ path }) {
      for (let i = 1; i < path.length; i++) zigzag(this.fx, path[i - 1], path[i], 0.85);
      this.sound.play('crackle', { x: path[1][0], z: path[1][2], vol: 0.55, vary: 0.2, gap: 0.05 });
    },
    /* Cold enough: ice all over. */
    on_frozen({ foe: f, ray }) {
      if (!ray) return;
      const tall = CS.ENEMIES[f.kind].height;
      this.fx.thaw(f.x, f.up === undefined ? f.y : f.up, f.z, tall);
      this.fx.puff(f.x, (f.up || 0) + tall * 0.5, f.z, [0, 0.3, 0], 6, [0.75, 0.88, 1], 0.4, 0.35, 0.4);
      this.sound.play('freeze', { x: f.x, z: f.z, vol: 0.55, rate: 1.35, gap: 0.12 });
    },
  });
})();
