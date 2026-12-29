/* Camera Shooter - the weapons from the shop and the ARX, and the paint you can put on any of them.
   Built with the tools from guns.js: -z is where the barrel points, y is up, x is right, 0 is the trigger. */
(function () {
  const CS = window.CS, { KEEN, BUILD, KIT, SWINGS, fist, arm, rightHand, leftUnder, grip, guard, pipe, GUNMETAL, BLACK, POLY, WOOD, TAPE, BRASS, SILVER } = CS.forge;
  const four = () => [new CS.Sculpt(), new CS.Sculpt(), new CS.Sculpt(), new CS.Sculpt()];
  const lay = (y, z, x = 0) => ({ at: [x, y, z], rot: [-Math.PI / 2, 0, 0] });
  const twoHands = (left) => { left.place({ at: [-0.012, -0.062, 0.012], rot: [-0.3, -0.35, 0] }, () => fist(left, -1, { thick: 0.028 })); arm(left, [-0.045, -0.078, 0.04], [-0.2, -0.24, 0.32]); };

  /* ================= guns ================= */

  /* The best gun there is: all smooth panels, a long rail, and a glowing line that says so. */
  BUILD.arx = () => {
    const [body, mag, slide, left] = four(), HOT = { color: '#ff7a1c', glow: 2.6, rough: 0.4 }, SAND = { ...GUNMETAL, color: '#4a4f52', rough: 0.5, metal: 0.35 };
    body.slab([[0.075, 0.066], [-0.2, 0.066], [-0.215, 0.05], [-0.2, 0.012], [-0.13, -0.002], [0.05, -0.002], [0.085, 0.018]], 0.05, { rot: [0, -Math.PI / 2, 0], bevel: 0.009, ...SAND });
    body.slab([[-0.195, 0.062], [-0.43, 0.058], [-0.45, 0.044], [-0.44, 0.018], [-0.4, 0.006], [-0.2, 0.01]], 0.05, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...SAND, dim: 0.86 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 5; i++) body.box(0.004, 0.022, 0.018, { at: [s * 0.0245, 0.036, -0.25 - i * 0.036], rot: [0.35, 0, 0], bevel: 0.002, color: '#121414', rough: 0.9 });
      body.box(0.0035, 0.0045, 0.21, { at: [s * 0.0262, 0.021, -0.31], bevel: 0.001, ...HOT });
      body.box(0.004, 0.02, 0.06, { at: [s * 0.0255, 0.045, -0.06], bevel: 0.002, ...BLACK });
      body.box(0.0035, 0.0045, 0.05, { at: [s * 0.0262, 0.022, -0.06], bevel: 0.001, ...HOT });
    }
    /* Rail along the whole top, with a wide sight. */
    body.box(0.022, 0.012, 0.49, { at: [0, 0.071, -0.185], bevel: 0.002, ...BLACK });
    for (let i = 0; i < 22; i++) body.box(0.025, 0.006, 0.011, { at: [0, 0.079, 0.045 - i * 0.022], bevel: 0.001, ...BLACK, dim: 1.2 });
    body.box(0.034, 0.014, 0.07, { at: [0, 0.088, -0.04], bevel: 0.004, ...BLACK });
    for (const s of [1, -1]) body.box(0.0045, 0.046, 0.04, { at: [s * 0.0225, 0.113, -0.05], bevel: 0.002, ...BLACK });
    body.box(0.0495, 0.0045, 0.04, { at: [0, 0.137, -0.05], bevel: 0.002, ...BLACK });
    body.ball(0.0018, { at: [0, 0.113, -0.055], color: '#ff5a12', glow: 6, seg: 6, rows: 4 });
    pipe(body, 0.0095, -0.43, -0.56, 0.036, GUNMETAL);
    pipe(body, 0.0155, -0.545, -0.62, 0.036, BLACK, 0.014);
    for (let i = 0; i < 4; i++) body.box(0.033, 0.0065, 0.0065, { at: [0, 0.036, -0.562 - i * 0.014], bevel: 0.001, color: '#0b0c0c', rough: 0.9 });
    /* Folding stock with a cheek rest. */
    body.slab([[0.08, 0.056], [0.2, 0.06], [0.262, 0.056], [0.268, -0.062], [0.238, -0.066], [0.2, -0.02], [0.08, 0.004]], 0.038, { rot: [0, -Math.PI / 2, 0], bevel: 0.009, ...POLY });
    body.box(0.03, 0.012, 0.1, { at: [0, 0.067, 0.17], bevel: 0.005, ...BLACK });
    body.box(0.04, 0.12, 0.012, { at: [0, -0.004, 0.272], bevel: 0.005, ...BLACK, rough: 0.95 });
    grip(body, POLY); guard(body);
    for (let i = 0; i < 5; i++) mag.box(0.03, 0.036, 0.06, { at: [0, -0.014 - i * 0.03, -0.1 - i * i * 0.002], rot: [0.11 * i, 0, 0], bevel: 0.005, ...SAND, dim: 0.8 });
    mag.box(0.004, 0.09, 0.012, { at: [0.0155, -0.06, -0.11], rot: [0.22, 0, 0], bevel: 0.001, ...HOT, glow: 1.4 });
    mag.box(0.036, 0.014, 0.066, { at: [0, -0.152, -0.142], rot: [0.5, 0, 0], bevel: 0.004, ...BLACK });
    slide.box(0.03, 0.011, 0.022, { at: [0.032, 0.052, -0.13], bevel: 0.004, ...SILVER });
    rightHand(body); leftUnder([0, 0.0, -0.28])(left);
    return { body, mag, slide, left, at: [0.115, -0.152, -0.36], turn: [0.012, 0.035, 0], muzzle: [0, 0.036, -0.63], eject: [0.03, 0.05, -0.06], magAt: [0, -0.09, 0.16], kick: 0.017, climb: 0.022 };
  };

  /* Short and strange: the magazine sits behind the handle, and a big handle runs along the top. */
  BUILD.burst = () => {
    const [body, mag, slide, left] = four();
    body.slab([[0.23, 0.07], [0.0, 0.07], [-0.21, 0.056], [-0.23, 0.044], [-0.22, 0.012], [-0.05, 0.004], [0.05, 0.0], [0.23, -0.05]], 0.05, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...POLY });
    body.box(0.044, 0.11, 0.014, { at: [0, 0.01, 0.235], bevel: 0.005, ...BLACK, rough: 0.95 });
    body.slab([[-0.215, 0.05], [-0.33, 0.048], [-0.34, 0.03], [-0.33, 0.014], [-0.215, 0.014]], 0.042, { rot: [0, -Math.PI / 2, 0], bevel: 0.008, ...GUNMETAL });
    /* The handle on top is also the sight. */
    body.slab([[0.06, 0.068], [0.05, 0.112], [-0.17, 0.112], [-0.2, 0.06], [-0.18, 0.06], [-0.155, 0.098], [0.036, 0.098], [0.044, 0.068]], 0.016, { rot: [0, -Math.PI / 2, 0], bevel: 0.004, ...GUNMETAL });
    for (const z of [0.045, -0.165]) for (const s of [1, -1]) body.box(0.0045, 0.02, 0.012, { at: [s * 0.0095, 0.12, z], bevel: 0.001, ...BLACK });
    body.ball(0.0018, { at: [0, 0.122, -0.165], color: '#9dff5a', glow: 4, seg: 6, rows: 4 });
    pipe(body, 0.0095, -0.33, -0.45, 0.034, GUNMETAL);
    pipe(body, 0.0145, -0.43, -0.49, 0.034, BLACK);
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) body.box(0.003, 0.026, 0.006, { at: [s * 0.0255, 0.036, -0.1 - i * 0.016], rot: [0.4, 0, 0], bevel: 0.001, ...BLACK }); body.box(0.004, 0.018, 0.05, { at: [s * 0.0245, 0.044, 0.1], bevel: 0.002, ...BLACK }); }
    grip(body, POLY); guard(body);
    for (let i = 0; i < 4; i++) mag.box(0.03, 0.04, 0.062, { at: [0, -0.04 - i * 0.03, 0.135 - i * i * 0.0016], rot: [0.09 * i, 0, 0], bevel: 0.005, ...GUNMETAL });
    mag.box(0.034, 0.012, 0.066, { at: [0, -0.146, 0.116], rot: [0.3, 0, 0], bevel: 0.004, ...BLACK });
    slide.box(0.012, 0.012, 0.026, { at: [0, 0.084, -0.06], bevel: 0.003, ...SILVER });
    rightHand(body); leftUnder([0, -0.002, -0.2])(left);
    return { body, mag, slide, left, at: [0.112, -0.152, -0.38], turn: [0.012, 0.035, 0], muzzle: [0, 0.034, -0.5], eject: [0.03, 0.05, 0.1], magAt: [-0.01, -0.12, 0.24], kick: 0.02, climb: 0.026 };
  };

  /* Two barrels side by side. It breaks open in the middle to take two new shells. */
  BUILD.double = () => {
    const [body, mag, slide, left] = four(), OAK = { ...WOOD, color: '#7c4a26' };
    body.box(0.05, 0.056, 0.115, { at: [0, 0.03, -0.02], bevel: 0.01, ...SILVER, rough: 0.34, dim: 0.82 });
    for (const s of [1, -1]) { body.tube([[s * 0.012, 0.056, 0.02], [s * 0.013, 0.078, 0.036], [s * 0.013, 0.08, 0.05]], 0.0052, { ...GUNMETAL, seg: 6 }); body.box(0.002, 0.03, 0.05, { at: [s * 0.0255, 0.03, -0.03], bevel: 0.0006, ...BRASS }); }
    body.slab([[0.03, 0.052], [0.1, 0.02], [0.27, 0.004], [0.275, -0.09], [0.13, -0.052], [0.065, -0.082], [0.026, -0.076], [0.018, -0.01]], 0.042, { rot: [0, -Math.PI / 2, 0], bevel: 0.013, ...OAK });
    guard(body);
    /* Everything in front of the hinge moves together. */
    for (const s of [1, -1]) {
      slide.loft([[0, 0.0172, 0.0172], [0.46, 0.0152, 0.0152]], { ...lay(0.042, -0.075, s * 0.0168), seg: 14, open: 'top', ...GUNMETAL });
      slide.can(0.012, 0.012, 0.01, { at: [s * 0.0168, 0.042, -0.531], rot: [Math.PI / 2, 0, 0], color: '#070808', rough: 1, seg: 12 });
    }
    slide.box(0.012, 0.007, 0.44, { at: [0, 0.057, -0.3], bevel: 0.002, ...GUNMETAL });
    slide.ball(0.0042, { at: [0, 0.064, -0.525], ...BRASS, seg: 7, rows: 5 });
    slide.slab([[-0.09, 0.028], [-0.28, 0.026], [-0.3, 0.016], [-0.27, -0.004], [-0.09, -0.004]], 0.052, { rot: [0, -Math.PI / 2, 0], bevel: 0.012, ...OAK });
    for (const s of [1, -1]) { mag.can(0.0118, 0.0118, 0.05, { at: [s * 0.0168, 0.042, -0.08], rot: [-Math.PI / 2, 0, 0], color: '#a5241b', rough: 0.45, seg: 10 }); mag.can(0.0128, 0.0128, 0.012, { at: [s * 0.0168, 0.042, -0.05], rot: [-Math.PI / 2, 0, 0], ...BRASS, seg: 10 }); }
    rightHand(body); leftUnder([0, -0.008, -0.2], [-0.2, -0.22, 0.34], 0.027)(left);
    return { body, mag, slide, left, at: [0.115, -0.142, -0.36], turn: [0.014, 0.035, 0], muzzle: [0, 0.042, -0.54], magAt: [0, 0.03, 0.13], kick: 0.095, climb: 0.2, breaks: [0, 0.014, -0.07] };
  };

  BUILD.flame = () => {
    const [body, mag, slide, left] = four(), RED = { ...GUNMETAL, color: '#a2301d', rough: 0.4, metal: 0.45 };
    pipe(body, 0.024, 0.07, -0.2, 0.034, GUNMETAL);
    pipe(body, 0.029, 0.03, -0.05, 0.034, BLACK);
    pipe(body, 0.0145, -0.2, -0.46, 0.036, GUNMETAL);
    for (let i = 0; i < 7; i++) pipe(body, 0.019, -0.27 - i * 0.022, -0.277 - i * 0.022, 0.036, BLACK);
    body.loft([[0, 0.017, 0.017], [0.03, 0.026, 0.026], [0.075, 0.03, 0.03]], { ...lay(0.036, -0.45), seg: 16, open: 'top', ...GUNMETAL, dim: 0.8 });
    body.loft([[0, 0.012, 0.012], [0.066, 0.026, 0.026]], { ...lay(0.036, -0.455), seg: 14, open: true, color: '#160c06', rough: 1 });
    /* The little flame that is always on. */
    body.tube([[0.02, 0.0, -0.2], [0.027, 0.0, -0.4], [0.02, 0.012, -0.52]], 0.0042, { ...BRASS, seg: 6 });
    body.ball([0.006, 0.012, 0.007], { at: [0.019, 0.02, -0.53], color: '#5ab4ff', glow: 4, seg: 8, rows: 6 });
    body.tube([[-0.02, 0.05, 0.03], [-0.052, 0.03, -0.02], [-0.05, -0.03, -0.09], [-0.02, -0.055, -0.14]], 0.0075, { ...TAPE, color: '#23211f', seg: 8 });
    body.tube([[0.0, 0.055, 0.04], [0, 0.1, 0.02], [0, 0.1, -0.08], [0, 0.055, -0.1]], 0.0075, { ...BLACK, seg: 8 });
    for (const s of [1, -1]) body.tube([[s * 0.012, 0.03, 0.07], [s * 0.014, 0.0, 0.2], [s * 0.012, -0.05, 0.25]], 0.006, { ...GUNMETAL, seg: 6 });
    body.box(0.036, 0.09, 0.012, { at: [0, -0.02, 0.256], bevel: 0.005, ...BLACK });
    grip(body, POLY); guard(body);
    /* The tank of fuel. */
    mag.loft([[0, 0.02, 0.02], [0.018, 0.042, 0.042], [0.15, 0.042, 0.042], [0.168, 0.02, 0.02]], { ...lay(-0.062, -0.09), seg: 18, ...RED });
    for (const z of [-0.12, -0.21]) mag.loft([[0, 0.0435, 0.0435], [0.009, 0.0435, 0.0435]], { ...lay(-0.062, z), seg: 18, ...SILVER });
    mag.box(0.03, 0.03, 0.002, { at: [0.0425, -0.058, -0.17], rot: [0, Math.PI / 2, 0], bevel: 0.0005, color: '#e0b13a', rough: 0.6 });
    mag.can(0.01, 0.01, 0.02, { at: [0, -0.024, -0.17], seg: 10, ...BRASS });
    slide.can(0.008, 0.008, 0.014, { at: [-0.029, 0.052, -0.02], rot: [0, 0, Math.PI / 2], seg: 10, color: '#d8c64a', rough: 0.5 });
    rightHand(body); leftUnder([0, 0.012, -0.3], [-0.2, -0.22, 0.32], 0.022)(left);
    return { body, mag, slide, left, at: [0.125, -0.15, -0.35], turn: [0.012, 0.035, 0], muzzle: [0, 0.036, -0.55], magAt: [-0.02, -0.1, 0.13], kick: 0.004, climb: 0.004, quiet: true, fire: true };
  };

  /* Six barrels and a motor, held low at the side. */
  BUILD.minigun = () => {
    const [body, mag, slide, left] = four();
    body.loft([[0, 0.05, 0.05], [0.02, 0.058, 0.058], [0.17, 0.058, 0.058], [0.2, 0.05, 0.05]], { ...lay(0.04, 0.04), seg: 20, ...GUNMETAL });
    for (const z of [0.0, -0.06, -0.12]) body.loft([[0, 0.0605, 0.0605], [0.01, 0.0605, 0.0605]], { ...lay(0.04, z), seg: 20, ...BLACK });
    body.box(0.05, 0.06, 0.12, { at: [0.045, 0.02, -0.03], bevel: 0.01, ...GUNMETAL, dim: 0.85 });
    body.box(0.03, 0.03, 0.1, { at: [0, 0.03, 0.09], bevel: 0.008, ...BLACK });
    /* Handle across the top, for the other hand. */
    body.tube([[0, 0.09, -0.01], [0, 0.14, -0.015], [0, 0.14, -0.13], [0, 0.09, -0.135]], 0.0085, { ...GUNMETAL, seg: 8 });
    body.tube([[0, 0.14, -0.03], [0, 0.14, -0.115]], 0.0135, { ...BLACK, rough: 0.9, seg: 10 });
    grip(body, POLY); guard(body);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.sin(a) * 0.031, y = Math.cos(a) * 0.031; slide.can(0.0098, 0.0092, 0.4, { at: [x, y, -0.2], rot: [-Math.PI / 2, 0, 0], seg: 9, ...GUNMETAL }); slide.can(0.0062, 0.0062, 0.004, { at: [x, y, -0.401], rot: [-Math.PI / 2, 0, 0], seg: 8, color: '#050505', rough: 1 }); }
    for (const z of [0, -0.17, -0.34]) slide.loft([[0, 0.0445, 0.0445], [0.016, 0.0445, 0.0445]], { at: [0, 0, z], rot: [-Math.PI / 2, 0, 0], seg: 18, ...BLACK });
    slide.can(0.012, 0.012, 0.4, { at: [0, 0, -0.19], rot: [-Math.PI / 2, 0, 0], seg: 10, ...BLACK });
    /* A drum of bullets, and the belt. */
    mag.can(0.075, 0.075, 0.085, { at: [-0.035, -0.055, -0.04], rot: [0, 0, Math.PI / 2], seg: 20, ...POLY });
    for (const s of [1, -1]) mag.can(0.078, 0.078, 0.01, { at: [-0.035 + s * 0.04, -0.055, -0.04], rot: [0, 0, Math.PI / 2], seg: 20, ...BLACK });
    for (let i = 0; i < 7; i++) { const k = i / 6; mag.can(0.0056, 0.0056, 0.045, { at: [-0.085 + k * 0.035, -0.01 + k * 0.05, -0.05], rot: [Math.PI / 2, 0, 0], ...BRASS, seg: 7 }); }
    rightHand(body);
    left.place({ at: [0, 0.14, -0.072], rot: [Math.PI / 2, 0, 0] }, () => fist(left, -1, { thick: 0.016 }));
    arm(left, [-0.028, 0.125, -0.03], [-0.24, -0.16, 0.32]);
    return { body, mag, slide, left, at: [0.15, -0.23, -0.34], turn: [0.035, 0.055, 0], muzzle: [0, 0.071, -0.6], eject: [0.05, 0.02, -0.05], magAt: [-0.08, -0.2, 0.04], kick: 0.011, climb: 0.008, drum: [0, 0.04, -0.16], motor: true, aim: { x: 0.035, y: -0.2, z: -0.33, up: 0.03, turn: 0.02 } };
  };

  /* Two long rails with lightning between them. */
  const BLUE = '#6cc4ff';
  BUILD.rail = () => {
    const [body, mag, slide, left] = four(), LIGHT = { color: BLUE, glow: 2.8, rough: 0.4 }, WHITE = { ...GUNMETAL, color: '#8f979b', rough: 0.35, metal: 0.5 };
    body.slab([[0.09, 0.07], [-0.17, 0.076], [-0.2, 0.06], [-0.19, 0.004], [-0.06, -0.004], [0.06, 0.0], [0.1, 0.02]], 0.056, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...WHITE });
    body.slab([[0.08, 0.05], [0.26, 0.046], [0.27, -0.07], [0.22, -0.074], [0.18, -0.02], [0.08, -0.004]], 0.04, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...POLY });
    for (const y of [0.063, 0.017]) { body.slab([[-0.18, y + 0.013], [-0.64, y + 0.009], [-0.67, y], [-0.64, y - 0.009], [-0.18, y - 0.013]], 0.03, { rot: [0, -Math.PI / 2, 0], bevel: 0.005, ...GUNMETAL }); body.box(0.009, 0.0022, 0.43, { at: [0, y + (y > 0.04 ? -0.0105 : 0.0105), -0.42], bevel: 0.0006, ...LIGHT }); }
    for (let i = 0; i < 6; i++) { const z = -0.22 - i * 0.068; body.box(0.04, 0.066, 0.014, { at: [0, 0.04, z], bevel: 0.004, ...BLACK }); body.box(0.043, 0.014, 0.005, { at: [0, 0.04, z], bevel: 0.001, ...LIGHT, glow: 1.7 }); }
    for (const s of [1, -1]) { body.can(0.018, 0.018, 0.006, { at: [s * 0.029, 0.036, -0.08], rot: [0, 0, Math.PI / 2], seg: 18, ...BLACK }); body.can(0.012, 0.012, 0.008, { at: [s * 0.0295, 0.036, -0.08], rot: [0, 0, Math.PI / 2], seg: 16, ...LIGHT }); }
    /* Holo sight. */
    body.box(0.03, 0.012, 0.06, { at: [0, 0.084, -0.03], bevel: 0.003, ...BLACK });
    for (const s of [1, -1]) body.box(0.004, 0.036, 0.03, { at: [s * 0.017, 0.106, -0.04], bevel: 0.0015, ...BLACK });
    body.box(0.038, 0.004, 0.03, { at: [0, 0.1245, -0.04], bevel: 0.0015, ...BLACK });
    body.ball(0.0018, { at: [0, 0.106, -0.045], color: BLUE, glow: 6, seg: 6, rows: 4 });
    grip(body, POLY); guard(body);
    mag.box(0.034, 0.075, 0.07, { at: [0, -0.04, -0.13], bevel: 0.008, ...BLACK });
    for (let i = 0; i < 3; i++) mag.box(0.037, 0.007, 0.05, { at: [0, -0.02 - i * 0.017, -0.13], bevel: 0.002, ...LIGHT, glow: 1.6 });
    slide.box(0.016, 0.012, 0.03, { at: [0.03, 0.058, -0.02], bevel: 0.003, ...SILVER });
    rightHand(body); leftUnder([0, -0.012, -0.25], [-0.2, -0.22, 0.34], 0.026)(left);
    return { body, mag, slide, left, at: [0.12, -0.155, -0.36], turn: [0.012, 0.032, 0], muzzle: [0, 0.04, -0.69], magAt: [0, -0.05, 0.13], kick: 0.085, climb: 0.14, glow: BLUE };
  };

  /* One in each hand. The left one is part of the left hand. */
  BUILD.twin = () => {
    const [body, mag, slide, left] = four(), GAP = -0.27, one = (k, side) => {
      k.box(0.027, 0.024, 0.17, { at: [0, 0.014, -0.08], bevel: 0.005, ...GUNMETAL });
      k.box(0.029, 0.03, 0.2, { at: [0, 0.041, -0.075], bevel: 0.006, ...SILVER, dim: 0.75 });
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) k.box(0.002, 0.02, 0.0035, { at: [s * 0.0148, 0.041, 0.012 - i * 0.008], rot: [0.2, 0, 0], bevel: 0.0005, ...BLACK });
      k.box(0.006, 0.01, 0.009, { at: [0, 0.06, -0.165], bevel: 0.001, ...BLACK });
      pipe(k, 0.0085, -0.17, -0.196, 0.042, BLACK);
      grip(k, { ...WOOD, color: '#6d2f22' }, 0.1); guard(k);
      k.box(0.026, 0.012, 0.042, { at: [0, -0.106, 0.04], rot: [-0.3, 0, 0], bevel: 0.004, ...BLACK });
      k.place({ at: [0, -0.05, 0.022], rot: [-0.3, 0, 0] }, () => fist(k, side, { trigger: true, thick: 0.017 }));
      arm(k, [side * 0.03, -0.062, 0.056], [side * 0.1, -0.24, 0.4]);
    };
    one(body, 1);
    left.place({ at: [GAP, 0, 0] }, () => one(left, -1));
    return { body, mag, slide, left, at: [0.135, -0.13, -0.43], turn: [0.01, 0.0, 0], muzzle: [0, 0.042, -0.2], magAt: [0, 0, 0], kick: 0.028, climb: 0.07, twin: GAP, aim: { x: -GAP / 2, under: 0.012, z: -0.41 } };
  };

  BUILD.flare = () => {
    const [body, mag, slide, left] = four(), ORANGE = { ...GUNMETAL, color: '#e2571b', rough: 0.45, metal: 0.31 };
    body.slab([[0.03, 0.062], [-0.06, 0.066], [-0.06, 0.0], [0.02, 0.0]], 0.036, { rot: [0, -Math.PI / 2, 0], bevel: 0.007, ...ORANGE });
    grip(body, ORANGE, 0.1); guard(body);
    body.tube([[0, 0.058, 0.024], [0, 0.078, 0.036], [0, 0.08, 0.05]], 0.0055, { ...GUNMETAL, seg: 6 });
    slide.loft([[0, 0.0245, 0.0245], [0.17, 0.0245, 0.0245], [0.178, 0.0275, 0.0275], [0.2, 0.0275, 0.0275]], { ...lay(0.036, -0.055), seg: 18, open: 'top', ...ORANGE });
    slide.loft([[0, 0.0195, 0.0195], [0.18, 0.0195, 0.0195]], { ...lay(0.036, -0.074), seg: 14, open: true, color: '#120c08', rough: 1 });
    for (const z of [-0.09, -0.2]) slide.loft([[0, 0.0256, 0.0256], [0.01, 0.0256, 0.0256]], { ...lay(0.036, z), seg: 18, ...BLACK });
    slide.box(0.005, 0.01, 0.01, { at: [0, 0.066, -0.235], bevel: 0.001, ...BLACK });
    mag.can(0.018, 0.018, 0.07, { at: [0, 0.036, -0.1], rot: [-Math.PI / 2, 0, 0], color: '#c81e1a', rough: 0.45, seg: 12 });
    mag.can(0.0195, 0.0195, 0.012, { at: [0, 0.036, -0.062], rot: [-Math.PI / 2, 0, 0], ...BRASS, seg: 12 });
    rightHand(body); twoHands(left);
    return { body, mag, slide, left, at: [0.088, -0.122, -0.44], turn: [0.01, 0.02, 0], muzzle: [0, 0.036, -0.27], magAt: [-0.02, 0.05, -0.03], kick: 0.05, climb: 0.24, breaks: [0, 0.01, -0.055], glow: '#ff7a3c' };
  };

  /* ================= blades ================= */

  BUILD.bat = () => {
    const body = new CS.Sculpt();
    body.loft([[-0.19, 0.019, 0.019], [-0.182, 0.021, 0.021], [-0.17, 0.0135, 0.0135], [0.06, 0.0135, 0.0135], [0.24, 0.02, 0.02], [0.42, 0.0305, 0.0305], [0.6, 0.0335, 0.0335], [0.655, 0.031, 0.031], [0.675, 0.018, 0.018]], { seg: 16, color: '#b98a52', metal: 0.31, rough: 0.45, paint: (x, y) => ({ dim: 0.9 + 0.1 * Math.sin(y * 60) }), ...KEEN });
    for (let i = 0; i < 9; i++) body.loft([[0, 0.0152, 0.0152], [0.014, 0.0152, 0.0152]], { at: [0, -0.16 + i * 0.022, 0], seg: 12, ...BLACK, rough: 0.95 });
    body.loft([[0.3, 0.0252, 0.0252], [0.32, 0.0265, 0.0265]], { seg: 16, color: '#8f221a', rough: 0.5, open: true });
    body.place({ at: [0, 0.0, 0] }, () => fist(body, 1, { thick: 0.016 }));
    body.place({ at: [0, -0.115, 0] }, () => fist(body, -1, { thick: 0.016 }));
    return { body, blade: [0.2, 0.66], melee: true, wrists: [[0.028, -0.012, 0.05], [-0.028, -0.127, 0.05]], at: [0.16, -0.26, -0.44], lie: [-0.3, 0.82, -0.46] };
  };

  BUILD.axe = () => {
    const body = new CS.Sculpt(), RED = { color: '#a8241a', rough: 0.42, metal: 0.31, wear: 0.08, ...KEEN };
    body.loft([[-0.2, 0.017, 0.024, 0, 0.012], [-0.16, 0.0135, 0.019, 0, 0.004], [0.05, 0.013, 0.018], [0.3, 0.013, 0.018, 0, -0.004], [0.54, 0.0135, 0.02]], { seg: 12, color: '#a9793f', rough: 0.55 });
    /* The head: a wide edge in front, a spike behind. */
    body.slab([[0.03, 0.55], [-0.03, 0.55], [-0.075, 0.575], [-0.125, 0.6], [-0.14, 0.5], [-0.125, 0.4], [-0.075, 0.44], [-0.03, 0.46], [0.03, 0.46]], 0.026, { rot: [0, -Math.PI / 2, 0], bevel: 0.01, ...RED });
    body.slab([[-0.11, 0.592], [-0.145, 0.612], [-0.158, 0.5], [-0.145, 0.388], [-0.11, 0.408], [-0.122, 0.5]], 0.012, { rot: [0, -Math.PI / 2, 0], bevel: 0.0045, ...SILVER, ...KEEN });
    body.slab([[0.03, 0.535], [0.1, 0.505], [0.108, 0.488], [0.03, 0.475]], 0.02, { rot: [0, -Math.PI / 2, 0], bevel: 0.006, ...RED });
    for (let i = 0; i < 5; i++) body.loft([[0, 0.0158, 0.0215], [0.02, 0.0158, 0.0215]], { at: [0, -0.02 + i * 0.024, 0], seg: 12, ...BLACK, rough: 0.95 });
    body.place({ at: [0, 0.09, 0] }, () => fist(body, 1, { thick: 0.017 }));
    body.place({ at: [0, -0.11, 0.002] }, () => fist(body, -1, { thick: 0.017 }));
    return { body, blade: [0.42, 0.6], melee: true, wrists: [[0.028, 0.078, 0.05], [-0.028, -0.122, 0.05]], at: [0.17, -0.3, -0.46], lie: [-0.3, 0.84, -0.42] };
  };

  BUILD.hammer = () => {
    const body = new CS.Sculpt(), STONE = { color: '#6d7376', rough: 0.5, metal: 0.75, wear: 0.3, ...KEEN };
    body.loft([[-0.24, 0.015, 0.015], [0.62, 0.016, 0.016]], { seg: 12, color: '#4a3220', rough: 0.7 });
    body.can(0.021, 0.021, 0.03, { at: [0, -0.24, 0], seg: 12, ...BRASS });
    for (let i = 0; i < 8; i++) body.loft([[0, 0.0178, 0.0178], [0.012, 0.0178, 0.0178]], { at: [0, -0.18 + i * 0.045, 0], seg: 12, color: '#2b1c12', rough: 0.95 });
    body.box(0.105, 0.115, 0.14, { at: [0, 0.6, 0], bevel: 0.016, ...STONE });
    for (const s of [1, -1]) { body.box(0.125, 0.135, 0.05, { at: [0, 0.6, s * 0.1], bevel: 0.018, ...STONE, dim: 0.9 }); body.box(0.108, 0.118, 0.014, { at: [0, 0.6, s * 0.129], bevel: 0.006, ...SILVER, ...KEEN, dim: 0.8 }); body.box(0.004, 0.05, 0.05, { at: [s * 0.0535, 0.6, 0], rot: [0.785, 0, 0], bevel: 0.0015, color: '#ffb347', glow: 1.6, rough: 0.5 }); }
    body.box(0.112, 0.022, 0.06, { at: [0, 0.667, 0], bevel: 0.006, ...BRASS });
    body.box(0.112, 0.022, 0.06, { at: [0, 0.533, 0], bevel: 0.006, ...BRASS });
    body.place({ at: [0, 0.12, 0] }, () => fist(body, 1, { thick: 0.018 }));
    body.place({ at: [0, -0.12, 0] }, () => fist(body, -1, { thick: 0.018 }));
    return { body, blade: [0.5, 0.68], melee: true, wrists: [[0.028, 0.108, 0.05], [-0.028, -0.132, 0.05]], at: [0.19, -0.34, -0.5], lie: [-0.26, 0.86, -0.42] };
  };

  /* A short blade in each hand. The left one moves by itself: see poseMelee. */
  BUILD.daggers = () => {
    const body = new CS.Sculpt(), left = new CS.Sculpt(), DARK = { color: '#59646b', rough: 0.2, metal: 0.95, wear: 0.1, ...KEEN }, EDGE = { color: '#dfe7ea', rough: 0.1, metal: 0.98, ...KEEN }, TEAL = { color: '#38d6c0', glow: 1.5, rough: 0.3 };
    const one = (k, side) => {
      /* The blade: a dark middle with two bright edges, and a line of light in it. */
      k.slab([[0.0165, 0.052], [0.0125, 0.075], [0.0165, 0.12], [0.0125, 0.2], [0, 0.262], [-0.0125, 0.2], [-0.0165, 0.12], [-0.0125, 0.075], [-0.0165, 0.052]], 0.0045, { rot: [0, -Math.PI / 2, 0], bevel: 0.002, ...EDGE });
      k.slab([[0.0095, 0.052], [0.0075, 0.12], [0.006, 0.19], [0, 0.23], [-0.006, 0.19], [-0.0075, 0.12], [-0.0095, 0.052]], 0.0072, { rot: [0, -Math.PI / 2, 0], bevel: 0.002, ...DARK });
      k.box(0.0084, 0.105, 0.0028, { at: [0, 0.118, 0], bevel: 0.0008, ...TEAL });
      /* Two little wings to keep the hand safe. */
      k.box(0.017, 0.011, 0.03, { at: [0, 0.046, 0], bevel: 0.003, ...BRASS });
      for (const s of [1, -1]) k.slab([[s * 0.012, 0.04], [s * 0.042, 0.058], [s * 0.05, 0.078], [s * 0.034, 0.064], [s * 0.012, 0.053]], 0.009, { rot: [0, -Math.PI / 2, 0], bevel: 0.0025, ...BRASS });
      k.loft([[-0.066, 0.0115, 0.014], [-0.025, 0.0125, 0.0155], [0.041, 0.0115, 0.014]], { seg: 12, color: '#1d2326', rough: 0.9 });
      for (let i = 0; i < 6; i++) k.loft([[0, 0.0128, 0.0162], [0.006, 0.0128, 0.0162]], { at: [0, -0.056 + i * 0.016, 0], seg: 12, color: '#2f6f69', rough: 0.85 });
      k.ball(0.0135, { at: [0, -0.074, 0], ...BRASS, seg: 10, rows: 7 });
      fist(k, side, { thick: 0.0145 });
    };
    one(body, 1); one(left, -1);
    return { body, left, pair: true, blade: [0.05, 0.26], melee: true, wrists: [[0.027, -0.012, 0.05], [-0.027, -0.012, 0.05]], at: [0.17, -0.2, -0.4], lie: [-0.38, 0.7, -0.6], shine: [0.4, 0.95, 0.9], hands: [[1], [-1], [1, -1]] };
  };

  const VIOLET = '#5affc8';
  BUILD.saber = () => {
    const body = new CS.Sculpt(), beam = CS.forge.tone || VIOLET;
    body.loft([[0.09, 0.0125, 0.0125], [0.7, 0.0125, 0.0125], [0.725, 0.008, 0.008], [0.735, 0.002, 0.002]], { seg: 14, color: beam, glow: KEEN.wear ? 0.5 : 2.4, rough: 0.3, ...KEEN });
    body.loft([[0.09, 0.006, 0.006], [0.72, 0.006, 0.006]], { seg: 10, color: '#ffffff', glow: 4, rough: 0.3 });
    body.loft([[-0.13, 0.016, 0.016], [0.07, 0.016, 0.016], [0.078, 0.021, 0.021], [0.095, 0.021, 0.021]], { seg: 16, crisp: true, ...SILVER });
    for (let i = 0; i < 6; i++) body.loft([[0, 0.0185, 0.0185], [0.011, 0.0185, 0.0185]], { at: [0, -0.115 + i * 0.019, 0], seg: 16, ...BLACK });
    body.box(0.012, 0.03, 0.012, { at: [0, 0.035, 0.016], bevel: 0.003, ...BRASS });
    body.ball(0.0055, { at: [0, 0.056, 0.017], color: '#ff3b28', glow: 3, seg: 8, rows: 6 });
    body.can(0.019, 0.017, 0.016, { at: [0, -0.137, 0], seg: 14, ...BLACK });
    body.place({ at: [0, 0.0, 0] }, () => fist(body, 1, { thick: 0.018 }));
    body.place({ at: [0, -0.095, 0] }, () => fist(body, -1, { thick: 0.018 }));
    return { body, blade: [0.12, 0.73], melee: true, wrists: [[0.028, -0.012, 0.05], [-0.028, -0.107, 0.05]], at: [0.15, -0.25, -0.44], lie: [-0.34, 0.78, -0.52], shine: [0.35, 1, 0.8] };
  };

  Object.assign(SWINGS, {
    bat: [
      [[0.2, [0.36, -0.06, -0.3], [0.86, 0.5, 0.1]], [0.45, [0.08, -0.12, -0.52], [0.05, 0.1, -1]], [0.64, [-0.28, -0.12, -0.4], [-0.95, 0.15, -0.28]]],
      [[0.2, [-0.26, -0.04, -0.34], [-0.86, 0.5, 0.1]], [0.45, [0.04, -0.12, -0.52], [0, 0.1, -1]], [0.64, [0.32, -0.12, -0.38], [0.94, 0.12, -0.3]]],
    ],
    axe: [
      [[0.26, [0.17, 0.03, -0.38], [0.16, 0.94, 0.32]], [0.46, [0.08, -0.08, -0.52], [-0.03, 0.25, -0.97]], [0.62, [0.02, -0.34, -0.44], [-0.12, -0.72, -0.68]]],
      [[0.26, [0.34, 0.02, -0.32], [0.72, 0.68, 0.12]], [0.46, [0.08, -0.1, -0.52], [0, 0.18, -1]], [0.62, [-0.24, -0.26, -0.42], [-0.8, -0.42, -0.42]]],
    ],
    hammer: [
      [[0.3, [0.15, 0.05, -0.4], [0.1, 0.92, 0.4]], [0.46, [0.07, -0.04, -0.54], [0, 0.34, -0.94]], [0.6, [0.03, -0.3, -0.48], [-0.06, -0.5, -0.86]]],
      [[0.3, [0.38, -0.04, -0.3], [0.9, 0.42, 0.14]], [0.48, [0.06, -0.14, -0.56], [0.02, 0.06, -1]], [0.64, [-0.3, -0.16, -0.42], [-0.96, 0.02, -0.28]]],
    ],
    saber: SWINGS.katana,
    /* Right, left, then both at once. The left hand does the same in a mirror. */
    daggers: [
      [[0.2, [0.3, -0.07, -0.3], [0.62, 0.72, -0.25]], [0.48, [0.03, -0.1, -0.54], [-0.2, 0.2, -0.95]], [0.68, [-0.14, -0.2, -0.44], [-0.88, -0.1, -0.45]]],
      [[0.2, [0.3, -0.07, -0.3], [0.62, 0.72, -0.25]], [0.48, [0.03, -0.1, -0.54], [-0.2, 0.2, -0.95]], [0.68, [-0.14, -0.2, -0.44], [-0.88, -0.1, -0.45]]],
      [[0.22, [0.27, -0.02, -0.32], [0.5, 0.85, -0.1]], [0.5, [0.08, -0.1, -0.57], [-0.12, 0.16, -0.98]], [0.7, [0.02, -0.24, -0.46], [-0.6, -0.45, -0.66]]],
    ],
  });
  Object.assign(CS.forge.TIME, { bat: 0.4, axe: 0.62, hammer: 0.86, saber: 0.38, daggers: 0.3 });

  /* ================= gadgets ================= */

  CS.makeBottle = (k) => {
    k.loft([[-0.055, 0.024, 0.024], [-0.05, 0.029, 0.029], [0.012, 0.029, 0.029], [0.034, 0.014, 0.014], [0.062, 0.0115, 0.0115], [0.066, 0.0135, 0.0135], [0.074, 0.0135, 0.0135]], { seg: 14, color: '#4f7a34', rough: 0.12, metal: 0.1 });
    k.loft([[-0.052, 0.0255, 0.0255], [-0.006, 0.0255, 0.0255]], { seg: 14, color: '#d98a22', glow: 0.5, rough: 0.3 });
    k.box(0.052, 0.03, 0.002, { at: [0, -0.02, 0.0285], bevel: 0.0005, color: '#e4ddc8', rough: 0.8 });
    k.tube([[0, 0.066, 0], [0.006, 0.09, 0.004], [0.02, 0.1, 0.006]], [0.0095, 0.011, 0.007], { color: '#d9cdb0', rough: 0.95, seg: 7 });
    k.ball([0.012, 0.024, 0.012], { at: [0.018, 0.12, 0.006], color: '#ff9a2c', glow: 4, seg: 9, rows: 6 });
    k.ball([0.0065, 0.013, 0.0065], { at: [0.018, 0.113, 0.006], color: '#fff2b0', glow: 5, seg: 8, rows: 5 });
  };
  CS.makeIce = (k) => {
    k.loft([[-0.046, 0.02, 0.02], [-0.038, 0.029, 0.029], [0.034, 0.029, 0.029], [0.044, 0.018, 0.018]], { seg: 14, color: '#c9d8df', rough: 0.3, metal: 0.6 });
    k.loft([[0, 0.0305, 0.0305], [0.026, 0.0305, 0.0305]], { at: [0, -0.012, 0], seg: 14, color: '#5fd0ff', glow: 2.2, rough: 0.3 });
    for (let i = 0; i < 4; i++) k.place({ rot: [0, (i * Math.PI) / 2, 0] }, () => k.box(0.007, 0.076, 0.009, { at: [0, 0, 0.0305], bevel: 0.002, color: '#3c4a52', rough: 0.5, metal: 0.6 }));
    k.can(0.011, 0.011, 0.02, { at: [0, 0.052, 0], seg: 10, ...GUNMETAL });
    k.slab([[-0.004, 0.0], [0.03, -0.008], [0.036, -0.05], [0.031, -0.05], [0.026, -0.013], [-0.004, -0.007]], 0.011, { at: [0, 0.064, 0], bevel: 0.0015, ...GUNMETAL });
  };
  CS.makeMine = (k) => {
    k.loft([[-0.022, 0.07, 0.07], [-0.012, 0.082, 0.082], [0.008, 0.082, 0.082], [0.022, 0.058, 0.058]], { seg: 20, color: '#5b6138', rough: 0.6, metal: 0.4, wear: 0.15 });
    k.can(0.034, 0.03, 0.014, { at: [0, 0.027, 0], seg: 18, ...BLACK });
    k.ball([0.013, 0.01, 0.013], { at: [0, 0.036, 0], color: '#ff2a18', glow: 3.4, seg: 12, rows: 6 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; k.tube([[Math.sin(a) * 0.02, 0.03, Math.cos(a) * 0.02], [Math.sin(a) * 0.052, 0.034, Math.cos(a) * 0.052], [Math.sin(a) * 0.066, 0.05, Math.cos(a) * 0.066]], 0.0032, { ...SILVER, seg: 5 }); k.box(0.02, 0.012, 0.024, { at: [Math.sin(a + 1) * 0.08, -0.016, Math.cos(a + 1) * 0.08], rot: [0, a + 1, 0], bevel: 0.003, ...BLACK }); }
  };
  const held = (make, scale = 1) => () => {
    const g = new CS.Sculpt(), hand = new CS.Sculpt();
    g.place({ scale }, () => make(g));
    hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.028 }));
    return { item: g, hand, wrist: [-0.022, -0.01, 0.062] };
  };
  KIT.firebomb = held((k) => k.place({ at: [0, 0.012, 0] }, () => CS.makeBottle(k)));
  KIT.icebomb = held(CS.makeIce);
  KIT.mine = held((k) => k.place({ rot: [1.35, 0, 0], at: [0.012, 0.03, -0.03], scale: 0.85 }, () => CS.makeMine(k)));
  KIT.shield = held((k) => {
    k.loft([[-0.06, 0.017, 0.017], [0.05, 0.017, 0.017]], { seg: 14, crisp: true, ...GUNMETAL });
    for (let i = 0; i < 4; i++) k.loft([[0, 0.0195, 0.0195], [0.008, 0.0195, 0.0195]], { at: [0, -0.045 + i * 0.017, 0], seg: 14, ...BLACK });
    k.loft([[0.05, 0.02, 0.02], [0.062, 0.034, 0.034], [0.074, 0.034, 0.034], [0.084, 0.02, 0.02]], { seg: 18, ...SILVER });
    k.ball([0.02, 0.013, 0.02], { at: [0, 0.086, 0], color: '#57b8ff', glow: 3.2, seg: 14, rows: 7 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(0.008, 0.005, 0.014, { at: [Math.sin(a) * 0.034, 0.068, Math.cos(a) * 0.034], rot: [0, a, 0], bevel: 0.001, color: '#57b8ff', glow: 2, rough: 0.4 }); }
  });

  /* A picture of somebody in each jacket, for the shop. */
  CS.takeLooks = function (renderer, looks) {
    const T = window.THREE, W = 520, H = 230, out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.1, 30), paper = document.createElement('canvas'), g = paper.getContext('2d');
    const key = new T.DirectionalLight('#fff4e2', 3.2), back = new T.DirectionalLight('#cfe2ea', 1.6);
    key.position.set(-2, 3, 3); back.position.set(2.5, 2, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8));
    paper.width = W; paper.height = H;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    for (const look of looks) {
      const b = new CS.Body('human', look);
      CS.pose(b, { kind: 'human', look: 0, pace: 0.2, speed: 0, state: 'move', t: 0, n: 0, pitch: 0 }, 0);
      b.root.rotation.y = 0.5;
      scene.add(b.root);
      b.root.updateMatrixWorld(true);
      cam.position.set(0, 1.5, 3); cam.lookAt(0, 1.36, 0);
      renderer.clear();
      renderer.render(scene, cam);
      g.clearRect(0, 0, W, H);
      g.drawImage(renderer.domElement, 0, 0);
      out[look] = paper.toDataURL('image/png');
      scene.remove(b.root);
      b.dispose();
    }
    return out;
  };

  /* ================= paint =================
     Every painted part has a wear of 2 or more, which is how the surface knows where the colour goes. */
  const cover = (code) => `
          if (vSurf.w > 1.5) {
            vec3 at = vRest * 2.6, wn = pow(abs(vRestN), vec3(4.0)); wn /= wn.x + wn.y + wn.z;
            vec4 big = texture2D(uDetail, at.zy) * wn.x + texture2D(uDetail, at.xz + 0.3) * wn.y + texture2D(uDetail, at.xy + 0.6) * wn.z;
            vec3 coat = vec3(0.5); float lit = 0.0;
            surfRough = 0.5; surfMetal = 0.15;
            ${code}
            diffuseColor.rgb = coat * mix(0.82, 1.12, dt.r) * mix(0.78, 1.0, clamp(vColor.r * 5.0, 0.0, 1.0));
            surfLight += coat * lit;
          }`;
  const blot = (a, b, c) => `coat = big.g > 0.56 ? vec3(${a}) : big.g > 0.42 ? vec3(${b}) : vec3(${c});`;
  CS.PAINTS = {
    'p-snow': cover(blot('0.78, 0.82, 0.86', '0.42, 0.47, 0.52', '0.12, 0.14, 0.17')),
    'p-leaf': cover(blot('0.09, 0.16, 0.045', '0.2, 0.24, 0.07', '0.05, 0.055, 0.03') + ' surfRough = 0.75; surfMetal = 0.0;'),
    'p-sea': cover('coat = mix(vec3(0.005, 0.05, 0.16), vec3(0.03, 0.42, 0.5), smoothstep(0.3, 0.72, big.g + 0.12 * sin(vRest.z * 60.0 + big.r * 9.0))); surfRough = 0.22; surfMetal = 0.5;'),
    'p-candy': cover('float s = step(0.5, fract((vRest.z + vRest.y) * 16.0)); coat = mix(vec3(0.88, 0.86, 0.84), vec3(0.8, 0.03, 0.12), s); surfRough = 0.2;'),
    'p-lava': cover('float v = abs(big.g - 0.5); coat = mix(vec3(1.0, 0.22, 0.02), vec3(0.03, 0.022, 0.02), smoothstep(0.012, 0.05, v)); lit = (1.0 - smoothstep(0.0, 0.05, v)) * (2.2 + sin(uTime * 2.4 + vRest.z * 14.0)); surfRough = 0.7;'),
    'p-neon': cover('float s = fract((vRest.z - vRest.y * 0.8) * 9.0 - uTime * 0.35); coat = mix(vec3(0.02, 0.015, 0.05), mix(vec3(1.0, 0.05, 0.62), vec3(0.05, 0.75, 1.0), 0.5 + 0.5 * sin(vRest.z * 11.0 + uTime)), smoothstep(0.16, 0.1, abs(s - 0.5))); lit = 1.7 * smoothstep(0.16, 0.1, abs(s - 0.5)); surfRough = 0.25;'),
    'p-gold': cover('coat = vec3(0.86, 0.5, 0.09); surfRough = 0.22 + 0.12 * big.r; surfMetal = 0.96;'),
    'p-tiger': cover('float s = sin(vRest.z * 62.0 + big.g * 9.0 + vRest.y * 16.0); coat = mix(vec3(0.86, 0.31, 0.03), vec3(0.02, 0.015, 0.012), smoothstep(0.1, 0.32, s)); surfRough = 0.42; surfMetal = 0.05;'),
    'p-galaxy': cover('float n = smoothstep(0.3, 0.72, big.g + 0.1 * sin(vRest.z * 21.0 + uTime * 0.4)); coat = mix(vec3(0.012, 0.01, 0.06), mix(vec3(0.42, 0.03, 0.55), vec3(0.03, 0.2, 0.75), big.r), n); vec3 c = fract(vRest * 46.0) - 0.5; float h = fract(sin(dot(floor(vRest * 46.0), vec3(12.9, 78.2, 37.7))) * 43758.5); float star = step(0.93, h) * smoothstep(0.24, 0.05, length(c)); coat = mix(coat, vec3(1.0, 0.95, 0.85), star); lit = n * 0.5 + star * (2.0 + 1.6 * sin(uTime * 3.0 + h * 90.0)); surfRough = 0.25; surfMetal = 0.4;'),
    'p-rainbow': cover('float h = fract(vRest.z * 2.4 + vRest.y * 0.9 - uTime * 0.12); coat = pow(clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0), vec3(1.4)) * 0.85 + 0.02; lit = 0.22; surfRough = 0.25; surfMetal = 0.35;'),
    /* From version 2.7.1. */
    'p-desert': cover(blot('0.62, 0.45, 0.24', '0.38, 0.24, 0.12', '0.16, 0.1, 0.055') + ' surfRough = 0.8; surfMetal = 0.0;'),
    'p-zebra': cover('float s = sin(vRest.z * 88.0 + big.g * 5.0 + vRest.y * 34.0); coat = mix(vec3(0.86, 0.85, 0.82), vec3(0.014, 0.014, 0.016), smoothstep(0.0, 0.2, s)); surfRough = 0.4; surfMetal = 0.05;'),
    'p-carbon': cover('vec2 c = vec2(vRest.z, vRest.y + vRest.x) * 105.0; float w = step(0.5, fract((floor(c.x) + floor(c.y)) * 0.5)); float f = mix(abs(fract(c.x) - 0.5), abs(fract(c.y) - 0.5), w) * 2.0; coat = mix(vec3(0.16, 0.17, 0.19), vec3(0.012, 0.013, 0.016), clamp(f * 0.8 + w * 0.35, 0.0, 1.0)); surfRough = 0.26; surfMetal = 0.55;'),
    'p-ice': cover('float v = abs(big.g - 0.5); coat = mix(vec3(0.84, 0.95, 1.0), mix(vec3(0.1, 0.42, 0.68), vec3(0.34, 0.68, 0.85), big.r), smoothstep(0.0, 0.1, v)); lit = 0.1 + 0.7 * (1.0 - smoothstep(0.0, 0.03, v)); surfRough = 0.12; surfMetal = 0.25;'),
    'p-slime': cover('float n = smoothstep(0.44, 0.52, big.g + 0.07 * sin(vRest.z * 34.0 + uTime * 0.7) + 0.06 * sin(vRest.y * 58.0 + big.r * 6.0 + uTime * 1.3)); coat = mix(vec3(0.028, 0.03, 0.034), vec3(0.13, 0.62, 0.02), n); lit = n * 0.3; surfRough = mix(0.7, 0.12, n);'),
    'p-sunset': cover('float h = 0.5 + 0.5 * sin(vRest.z * 5.5 + vRest.y * 7.0 + 0.6); coat = mix(mix(vec3(0.16, 0.025, 0.3), vec3(0.86, 0.09, 0.2), smoothstep(0.0, 0.5, h)), vec3(1.0, 0.52, 0.06), smoothstep(0.5, 1.0, h)); lit = 0.14; surfRough = 0.28; surfMetal = 0.3;'),
    'p-silver': cover('coat = mix(vec3(0.5, 0.53, 0.57), vec3(0.86, 0.89, 0.93), 0.5 + 0.5 * sin(vRest.y * 70.0 + vRest.z * 9.0 + big.r * 2.0)); lit = 0.1; surfRough = 0.16 + 0.1 * big.r; surfMetal = 0.5;'),
    'p-dragon': cover('vec2 q = vec2(vRest.z * 42.0, (vRest.y + vRest.x * 0.6) * 48.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float r = length(vec2(f.x, f.y - 0.16)) * 1.9; coat = mix(vec3(0.72, 0.045, 0.02), vec3(0.09, 0.004, 0.006), smoothstep(0.25, 0.95, r)); coat = mix(coat, vec3(1.0, 0.5, 0.06), smoothstep(0.96, 1.08, r)); lit = 0.08 + 0.5 * smoothstep(0.96, 1.08, r); surfRough = 0.3; surfMetal = 0.45;'),
    'p-diamond': cover('vec3 c = floor(vRest * 34.0 + 0.7 * sin(vRest.yzx * 40.0)); float h = fract(sin(dot(c, vec3(12.9, 78.2, 37.7))) * 43758.5), k = pow(0.5 + 0.5 * sin(uTime * 1.7 + h * 60.0), 9.0); coat = mix(vec3(0.24, 0.62, 0.86), vec3(0.93, 0.98, 1.0), h); lit = 0.16 + k * 1.5; surfRough = 0.06 + 0.1 * h; surfMetal = 0.45;'),
    'p-midnight': cover('float s = step(0.965, fract(sin(dot(floor(vRest.zy * 150.0), vec2(12.9898, 78.233))) * 43758.5453)), tw = 0.5 + 0.5 * sin(uTime * 3.0 + vRest.z * 40.0 + vRest.y * 60.0), b = smoothstep(0.62, 0.7, big.g + 0.12 * sin(vRest.z * 22.0)); coat = mix(mix(vec3(0.012, 0.014, 0.04), vec3(0.95, 0.62, 0.16), b), vec3(1.0, 0.86, 0.5), s); lit = s * tw * 1.6; surfRough = 0.24; surfMetal = 0.55;'),
    'p-aurora': cover('float w = sin(vRest.z * 12.0 + 2.2 * sin(vRest.z * 5.0 - uTime * 0.6) + vRest.y * 10.0 + uTime * 0.5), u = smoothstep(-0.25, 0.9, w); coat = mix(vec3(0.01, 0.018, 0.07), mix(vec3(0.03, 0.85, 0.42), vec3(0.45, 0.1, 0.9), 0.5 + 0.5 * sin(vRest.z * 8.0 - uTime * 0.4)), u); lit = u * 1.1; surfRough = 0.3; surfMetal = 0.3;'),
    'p-storm': cover('float v = abs(big.g - 0.5 + 0.03 * sin(vRest.z * 95.0)), p = pow(0.5 + 0.5 * sin(uTime * 2.4 + vRest.z * 10.0), 6.0), l = 1.0 - smoothstep(0.004, 0.028, v); coat = mix(mix(vec3(0.02, 0.026, 0.06), vec3(0.07, 0.08, 0.14), big.r), vec3(0.55, 0.75, 1.0), l); lit = l * (0.7 + 2.0 * p); surfRough = 0.4; surfMetal = 0.4;'),
    /* For ten secret places: gold coins on top of each other, with stones in between. */
    'p-treasure': cover('vec2 q = vec2(vRest.z * 27.0, (vRest.y + vRest.x * 0.6) * 27.0); vec3 pile = vec3(0.22, 0.1, 0.012); float sh = 0.0; for (int i = 0; i < 3; i++) { vec2 u = q + float(i) * vec2(0.37, 0.61); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 c = floor(u), f = fract(u) - 0.5; float h = fract(sin(dot(c + float(i) * 5.0, vec2(12.9898, 78.233))) * 43758.5453); f += (h - 0.5) * 0.2; float r = length(f), on = 1.0 - smoothstep(0.4, 0.43, r), rim = smoothstep(0.3, 0.33, r) * on, star = 1.0 - smoothstep(0.0, 0.03, r - 0.13 - 0.05 * cos(atan(f.y, f.x) * 5.0 + h * 6.0)); vec3 face = mix(vec3(0.98, 0.66, 0.1), vec3(0.74, 0.4, 0.03), smoothstep(0.3, -0.35, f.y + 0.3 * f.x)); face = mix(face, vec3(1.0, 0.86, 0.36), max(rim * 0.8, star * 0.7)); if (h > 0.9) { on = 1.0 - smoothstep(0.2, 0.23, r); face = h > 0.965 ? vec3(0.9, 0.02, 0.12) : h > 0.93 ? vec3(0.02, 0.62, 0.3) : vec3(0.05, 0.3, 0.95); face *= 0.7 + 0.9 * smoothstep(0.1, 0.0, length(f - vec2(-0.05, 0.07))); sh = mix(sh, 0.4, on); } pile = mix(pile * (1.0 - 0.45 * smoothstep(0.52, 0.4, r) * (1.0 - on)), face, on); } coat = pile; lit = 0.07 + sh * 0.5 + 0.8 * pow(0.5 + 0.5 * sin(uTime * 1.5 + vRest.z * 30.0 + vRest.y * 40.0), 24.0); surfRough = 0.24; surfMetal = 0.5;'),
    /* The last prizes of the reward roads in February, July, September and November. */
    'p-love': cover('vec2 q = vec2(vRest.z * 22.0, (vRest.y + vRest.x * 0.5) * 22.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = (fract(q) - 0.5) * 2.7; f.y -= 0.2; float a = f.x * f.x + f.y * f.y - 0.62, h = a * a * a - f.x * f.x * f.y * f.y * f.y, k = 1.0 - smoothstep(-0.02, 0.03, h), g = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453); coat = mix(mix(vec3(0.95, 0.42, 0.6), vec3(0.9, 0.3, 0.5), big.r), g > 0.5 ? vec3(0.82, 0.02, 0.12) : vec3(1.0, 0.92, 0.94), k); lit = 0.06 + 0.18 * k * (0.6 + 0.4 * sin(uTime * 3.0 + g * 20.0)); surfRough = 0.25; surfMetal = 0.1;'),
    'p-beach': cover('float u = vRest.z * 3.1 + vRest.y * 2.2 + vRest.x + 0.07 * sin(vRest.y * 42.0 + uTime * 0.9) + 0.03 * sin(vRest.y * 90.0 - uTime * 0.7), f = fract(u), sea = smoothstep(0.0, 0.02, f) * (1.0 - smoothstep(0.55, 0.57, f)), foam = smoothstep(0.045, 0.0, abs(f - 0.56)) + smoothstep(0.03, 0.0, min(f, 1.0 - f)); vec3 sand = mix(vec3(0.95, 0.74, 0.4), vec3(0.78, 0.52, 0.24), smoothstep(0.35, 0.65, big.g)), water = mix(vec3(0.0, 0.2, 0.46), vec3(0.02, 0.68, 0.72), smoothstep(0.1, 0.55, f)) + 0.05 * sin(u * 60.0 + uTime); vec2 d = vec2((f - 0.78) / 3.1, fract(vRest.y * 9.0) / 9.0 - 0.055); float a = atan(d.y, d.x), star = 1.0 - smoothstep(0.0, 0.003, length(d) - 0.013 - 0.007 * cos(a * 5.0)); coat = mix(mix(sand, vec3(1.0, 0.3, 0.16), star), water, sea); coat = mix(coat, vec3(1.0), min(1.0, foam)); lit = 0.05 + 0.08 * sea; surfRough = mix(0.7, 0.14, sea); surfMetal = 0.05;'),
    'p-comic': cover('vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.6), c = floor(vec2(q.x * 8.0 + q.y * 4.0, q.y * 8.0 - q.x * 3.0)); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); vec2 b = fract(vec2(q.x * 8.0 + q.y * 4.0, q.y * 8.0 - q.x * 3.0)), dq = vec2(q.x + q.y, q.y - q.x) * 62.0; float ink = 1.0 - smoothstep(0.03, 0.055, min(min(b.x, 1.0 - b.x), min(b.y, 1.0 - b.y))), dotp = 1.0 - smoothstep(0.26, 0.33, length(fract(dq) - 0.5)); vec3 one = h < 0.25 ? vec3(1.0, 0.78, 0.05) : h < 0.5 ? vec3(0.9, 0.06, 0.08) : h < 0.75 ? vec3(0.05, 0.42, 0.9) : vec3(0.95, 0.93, 0.86), two = h < 0.25 ? vec3(0.95, 0.35, 0.03) : h < 0.5 ? vec3(1.0, 0.7, 0.1) : h < 0.75 ? vec3(0.6, 0.85, 1.0) : vec3(0.9, 0.06, 0.08); coat = mix(mix(one, two, dotp), vec3(0.012), ink); lit = 0.05; surfRough = 0.4; surfMetal = 0.0;'),
    'p-autumn': cover('vec2 q = vec2(vRest.z * 17.0, (vRest.y + vRest.x * 0.6) * 17.0); vec3 leaf = vec3(0.16, 0.055, 0.02) + 0.05 * big.r; for (int i = 0; i < 3; i++) { vec2 u = q * (1.0 + float(i) * 0.28) + float(i) * vec2(3.7, 1.9), c = floor(u), f = fract(u) - 0.5; float h = fract(sin(dot(c + float(i) * 7.0, vec2(12.9898, 78.233))) * 43758.5453), a = h * 6.28, r, k; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; r = length(f); k = 0.27 + 0.13 * cos(atan(f.y, f.x) * 5.0) + 0.03 * cos(atan(f.y, f.x) * 15.0); float on = (1.0 - smoothstep(0.0, 0.04, r - k)) * step(0.18, h), vein = smoothstep(0.03, 0.0, abs(f.y)) * step(0.0, f.x + 0.3); leaf = mix(leaf, mix(h < 0.42 ? vec3(0.86, 0.12, 0.02) : h < 0.7 ? vec3(0.95, 0.42, 0.03) : vec3(0.98, 0.72, 0.1), vec3(0.4, 0.1, 0.02), vein * 0.7), on); } coat = leaf; lit = 0.06; surfRough = 0.5; surfMetal = 0.05;'),
    /* For holidays: roses, colour thrown at white, and the patterns people lay on the floor in front of their doors. */
    /* Wrapping paper: stars and dots on red, and a golden ribbon round it now and then. */
    'p-wrap': cover('vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.6) * 17.0; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q) - 0.5; float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), a = atan(f.y, f.x) + h * 6.28, r = length(f), st = 1.0 - smoothstep(0.0, 0.03, r - 0.2 * (1.0 + 0.62 * abs(fract(a / 1.2566) - 0.5) * 2.0 - 0.3)), dot1 = 1.0 - smoothstep(0.13, 0.16, r), m = h > 0.42 ? st : dot1, rib = 1.0 - smoothstep(0.016, 0.0185, abs(mod(vRest.z + 0.03, 0.26) - 0.13)), fold = 0.5 + 0.5 * sin(vRest.y * 190.0 + vRest.x * 90.0); coat = mix(mix(vec3(0.74, 0.02, 0.05), vec3(0.5, 0.0, 0.03), smoothstep(0.35, 0.6, abs(fract(q.y * 0.25) - 0.5) * 2.0) * 0.35), h > 0.71 ? vec3(0.95, 0.92, 0.84) : vec3(0.98, 0.6, 0.08), m); coat = mix(coat, vec3(0.93, 0.56, 0.1) * (0.8 + 0.25 * fold), rib); surfRough = mix(0.24, 0.3, rib); surfMetal = mix(0.12, 0.65, rib); lit = 0.05 * m;'),
    'p-roses': cover('vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.6) * 19.0; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), f = fract(q) - 0.5; float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); f += (vec2(h, fract(h * 7.3)) - 0.5) * 0.12; float r = length(f), a = atan(f.y, f.x) + h * 6.28, w = r + 0.022 * cos(a * 5.0), sp = fract(r * 7.5 - a / 6.2832), m = 1.0 - smoothstep(0.35, 0.375, w), lf = (1.0 - smoothstep(0.0, 0.04, r - 0.52 * pow(abs(cos(a * 1.5)), 0.7))); vec3 rose = mix(vec3(0.95, 0.03, 0.09), vec3(0.24, 0.0, 0.018), smoothstep(0.5, 1.0, sp) * 0.85 + 0.15 * smoothstep(0.1, 0.36, r)); if (h > 0.62) rose = rose.rgg * vec3(0.95, 0.42, 0.5) + vec3(0.02, 0.16, 0.2) * (1.0 - smoothstep(0.5, 1.0, sp)); coat = mix(mix(vec3(0.93, 0.85, 0.78), vec3(0.05, 0.24, 0.06), lf), rose, m); surfRough = 0.36; surfMetal = 0.05; lit = 0.06 * m;'),
    'p-holi': cover('vec3 q = vRest * 23.0; coat = vec3(0.9, 0.88, 0.84); for (int i = 0; i < 6; i++) { float k = float(i); vec3 u = q + vec3(k * 1.7, k * 2.9, k * 0.8); vec3 c = floor(u); vec3 e = fract(u) - 0.5; float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719)) + k) * 43758.5453), d = length(e) - (0.2 + 0.32 * h) + 0.34 * (big.g - 0.5) + 0.09 * sin(atan(e.y, e.z) * 7.0 + h * 9.0); vec3 t = k < 1.0 ? vec3(1.0, 0.015, 0.27) : k < 2.0 ? vec3(1.0, 0.45, 0.0) : k < 3.0 ? vec3(0.0, 0.47, 0.07) : k < 4.0 ? vec3(0.015, 0.27, 1.0) : k < 5.0 ? vec3(0.26, 0.03, 0.75) : vec3(1.0, 0.9, 0.02); coat = mix(coat, t, (1.0 - smoothstep(0.0, 0.05, d)) * step(0.3, h)); } surfRough = 0.75; surfMetal = 0.0; lit = 0.08;'),
    'p-rangoli': cover('vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.6) * 9.0; vec2 f = fract(q + 0.5) - 0.5; float r = length(f) * 2.0, a = atan(f.y, f.x), p8 = abs(cos(a * 4.0)), p16 = abs(cos(a * 8.0)), g = 0.0; coat = vec3(0.22, 0.012, 0.16); if (r < 1.0 + 0.1 * p16) coat = vec3(0.0, 0.33, 0.36); if (r < 0.92) coat = vec3(0.75, 0.02, 0.24); if (r < 0.66 + 0.2 * p8) coat = vec3(1.0, 0.33, 0.0); if (r < 0.42 + 0.17 * p16) coat = vec3(1.0, 0.72, 0.03); if (r < 0.36) coat = vec3(0.55, 0.01, 0.3); if (r < 0.14 + 0.16 * p8) coat = vec3(0.98, 0.95, 0.88); if (r < 0.1) coat = vec3(1.0, 0.42, 0.0); g = max(g, 1.0 - smoothstep(0.0, 0.022, abs(r - 0.92))); g = max(g, 1.0 - smoothstep(0.0, 0.022, abs(r - 0.66 - 0.2 * p8))); g = max(g, 1.0 - smoothstep(0.0, 0.02, abs(r - 0.36))); float da = (fract(a / 6.2832 * 24.0) - 0.5) * r * 0.2618; g = max(g, 1.0 - smoothstep(0.018, 0.032, length(vec2(da, r - 1.03)))); coat = mix(coat, vec3(1.0, 0.95, 0.84), g); lit = 0.1 + g * 0.35; surfRough = 0.6; surfMetal = 0.0;'),
  };
})();
