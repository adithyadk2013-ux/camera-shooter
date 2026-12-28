/* Camera Shooter - three more places: a neon city at night, a base on the moon, and a jungle temple.
   Each has its own things to stand behind, its own ground, its own light and its own scenery. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, { MAKE, wheel, PAINT, STEEL, GLASS } = CS.yard, C = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace);
  Object.assign(PAINT, { taxi: '#c79a1c', pink: '#a53f72', teal: '#2f7f80' });

  const NEON = { pink: '#ff2f8e', blue: '#25c4ff', violet: '#9a4bff', green: '#3dffa2', amber: '#ffae2e', red: '#ff3a2a', white: '#e8f4ff' };
  /* Not too bright, or the colour burns out to white. */
  const light = (c, glow = 2.6) => ({ color: NEON[c] || c, glow: glow * 0.55, rough: 0.4 });
  /* From a prop's own space into the world. */
  const world = (p, x, y, z) => { const c = Math.cos(p.rot), s = Math.sin(p.rot); return [p.x + x * c + z * s, (p.y || 0) + y, p.z - x * s + z * c]; };
  const glsl = (n) => n.toFixed(2);
  /* Coloured pools on the ground under everything that shines. list: [x, z, colour, strength] */
  const pools = (list, fall = 0.2) => list.map(([x, z, c, k = 1]) => { const q = new T.Color(c); return `glowing += vec3(${glsl(q.r * k)}, ${glsl(q.g * k)}, ${glsl(q.b * k)}) * exp(-${fall.toFixed(2)} * dot(w - vec2(${glsl(x)}, ${glsl(z)}), w - vec2(${glsl(x)}, ${glsl(z)})));`; }).join('\n        ');
  /* The lights themselves, drawn long and shaky in wet ground. list: [x, z, colour, height] */
  const mirrors = (list) => list.map(([x, z, c, , h = 2.5]) => { const q = new T.Color(c); return `{ vec2 l = vec2(${glsl(x)}, ${glsl(z)}) - w; float go = dot(l, flat2), off2 = l.x * flat2.y - l.y * flat2.x, up2 = go * climb - ${glsl(h)}; mirror += vec3(${glsl(q.r)}, ${glsl(q.g)}, ${glsl(q.b)}) * step(0.0, go) * exp(-off2 * off2 * 9.0 - up2 * up2 * 0.28); }`; }).join('\n        ');
  const NOISE = 'vec2 w = vRest.xz;\n      float big = texture2D(uDetail, w * 0.021).g, mix2 = texture2D(uDetail, w * 0.083 + 0.4).g, fine = texture2D(uDetail, w * 0.9).r, grit = texture2D(uDetail, w * 0.31 + 0.13).r;';

  /* ================= neon city ================= */

  /* The shapes over the doors, bent from glass tube. Drawn on the front of a wall, about 1 wide. */
  const SIGNS = [
    (k) => { /* a bowl of noodles */
      const red = light('red'), y = light('amber');
      k.tube([[-0.42, 0.02, 0], [-0.36, -0.2, 0], [-0.18, -0.34, 0], [0.18, -0.34, 0], [0.36, -0.2, 0], [0.42, 0.02, 0], [-0.42, 0.02, 0]], 0.019, { ...red, seg: 6 });
      for (const x of [-0.2, 0, 0.2]) k.tube([[x, 0.08, 0], [x + 0.05, 0.17, 0], [x - 0.04, 0.26, 0], [x + 0.03, 0.36, 0]], 0.014, { ...y, seg: 5 });
      k.tube([[0.12, 0.04, 0.02], [0.52, 0.4, 0.02]], 0.014, { ...light('white'), seg: 5 });
    },
    (k) => { /* a cocktail glass */
      const p = light('pink'), b = light('blue');
      k.tube([[-0.34, 0.32, 0], [0.34, 0.32, 0], [0, -0.06, 0], [-0.34, 0.32, 0]], 0.019, { ...b, seg: 6 });
      k.tube([[0, -0.06, 0], [0, -0.36, 0]], 0.018, { ...b, seg: 6 }); k.tube([[-0.18, -0.37, 0], [0.18, -0.37, 0]], 0.018, { ...b, seg: 6 });
      k.tube([[-0.2, 0.17, 0.01], [0.2, 0.17, 0.01]], 0.016, { ...p, seg: 5 }); k.ball(0.06, { at: [0.27, 0.42, 0], ...light('red'), seg: 8, rows: 5 });
    },
    (k) => { /* a joystick */
      const g = light('green'), p = light('pink');
      k.tube([[-0.36, -0.36, 0], [-0.36, -0.12, 0], [0.36, -0.12, 0], [0.36, -0.36, 0], [-0.36, -0.36, 0]], 0.019, { ...g, seg: 6 });
      k.tube([[-0.1, -0.12, 0], [-0.02, 0.2, 0]], 0.019, { ...g, seg: 6 }); k.ball(0.11, { at: [0, 0.29, 0], ...p, seg: 10, rows: 6 });
      for (const x of [0.1, 0.24]) k.ball(0.035, { at: [x, -0.24, 0], ...p, seg: 7, rows: 4 });
    },
    (k) => { /* music */
      const v = light('violet'), b = light('blue');
      k.tube([[-0.2, -0.24, 0], [-0.2, 0.3, 0], [0.26, 0.4, 0], [0.26, -0.14, 0]], 0.02, { ...v, seg: 6 }); k.tube([[-0.2, 0.17, 0], [0.26, 0.27, 0]], 0.018, { ...v, seg: 6 });
      for (const [x, y] of [[-0.29, -0.26], [0.17, -0.16]]) k.ball([0.1, 0.075, 0.03], { at: [x, y, 0], ...b, seg: 10, rows: 5 });
    },
  ];
  const SHADE = [['#7a2f2a', '#d5b48a', 'red'], ['#3a2a5c', '#c9a6d8', 'pink'], ['#1f4d4a', '#b9d8c8', 'green'], ['#2b3566', '#a7b4e0', 'violet']];

  MAKE.bar = (k, o, r) => {
    const look = (o.look || 0) % 4, [dark, pale, lit] = SHADE[look], W = 2.5, D = 2, H = 3, wall = { color: ['#3a3234', '#2e2b38', '#2a3436', '#30303c'][look], rough: 0.8 }, edge = { color: '#17181c', rough: 0.6, metal: 0.4 };
    k.block(W * 2 - 0.06, H - 0.1, D * 2 - 0.06, { at: [0, H / 2 - 0.05, 0], ...wall });
    /* Big tiles on every side. */
    for (const s of [1, -1]) {
      for (let y = 0; y < 5; y++) for (let i = 0; i < 6; i++) { if (s < 0) k.box(0.8, 0.55, 0.04, { at: [-2.05 + i * 0.82, 0.32 + y * 0.58, -D + 0.01], bevel: 0.01, ...wall, dim: 0.75 + r() * 0.5 }); if (i < 5) k.box(0.04, 0.55, 0.76, { at: [s * (W - 0.01), 0.32 + y * 0.58, -1.58 + i * 0.79], bevel: 0.01, ...wall, dim: 0.75 + r() * 0.5 }); }
      for (const z of [1, -1]) { k.box(0.13, H, 0.13, { at: [s * (W - 0.05), H / 2, z * (D - 0.05)], bevel: 0.02, ...edge }); k.box(0.03, H - 0.5, 0.03, { at: [s * (W + 0.02), H / 2, z * (D + 0.02)], bevel: 0.008, ...light(z > 0 ? lit : 'blue', 2) }); }
      /* A cooler, pipes and posters on the sides. */
      k.box(0.24, 0.5, 0.7, { at: [s * (W + 0.1), 2.1, -0.7], bevel: 0.03, color: '#8d9390', rough: 0.6, metal: 0.4, wear: 0.3 });
      k.can(0.19, 0.19, 0.02, { at: [s * (W + 0.225), 2.1, -0.7], rot: [0, 0, Math.PI / 2], seg: 14, color: '#22272a', rough: 0.7 });
      k.tube([[s * (W + 0.05), 0, 0.5], [s * (W + 0.05), 1.7, 0.5], [s * (W + 0.05), 2.0, 0.2], [s * (W + 0.05), 2.9, 0.2]], 0.035, { ...STEEL, seg: 7 });
      for (let i = 0; i < 2; i++) { const c = ['#c24a6d', '#3f8fb0', '#c9a23c', '#5fae7a'][(look + i + (s > 0 ? 1 : 0)) % 4]; k.box(0.012, 0.72, 0.5, { at: [s * (W + 0.018), 1.25 + i * 0.1, 0.95 + i * 0.58], bevel: 0.002, color: c, rough: 0.6, glow: 0.12 }); k.box(0.014, 0.2, 0.36, { at: [s * (W + 0.02), 1.4 + i * 0.1, 0.95 + i * 0.58], bevel: 0.002, color: '#e9e4d6', rough: 0.6, glow: 0.12 }); }
    }
    /* The front: a door, a big warm window and a striped awning. */
    k.block(W * 2 - 0.2, 1.95, 0.04, { at: [0, 1.0, D - 0.005], color: dark, rough: 0.7 });
    k.box(0.92, 2.0, 0.05, { at: [-0.3, 1.0, D + 0.01], bevel: 0.01, ...edge }); k.box(0.66, 1.1, 0.03, { at: [-0.3, 1.35, D + 0.03], bevel: 0.01, color: '#ffb46a', glow: 0.9, rough: 0.3 }); k.box(0.03, 0.4, 0.05, { at: [0.02, 1.0, D + 0.05], bevel: 0.008, ...STEEL });
    k.box(1.75, 1.15, 0.05, { at: [1.38, 1.35, D + 0.005], bevel: 0.015, ...edge }); k.box(1.6, 1.0, 0.03, { at: [1.38, 1.35, D + 0.025], bevel: 0.005, color: '#ffa85a', glow: 1.05, rough: 0.25 });
    for (const x of [0.98, 1.78]) k.box(0.04, 1.02, 0.05, { at: [x, 1.35, D + 0.035], bevel: 0.005, ...edge });
    /* Somebody is still sitting in there. */
    for (const x of [0.86, 1.5]) { k.slab([[-0.2, 0], [0.2, 0], [0.17, 0.32], [0.07, 0.4], [-0.07, 0.4], [-0.17, 0.32]], 0.008, { at: [x, 0.86, D + 0.044], bevel: 0.002, color: '#1a0e08', rough: 1 }); k.ball([0.1, 0.12, 0.01], { at: [x, 1.36, D + 0.044], color: '#1a0e08', rough: 1, seg: 10, rows: 6 }); }
    for (let i = 0; i < 12; i++) k.box(0.4, 0.02, 0.52, { at: [-2.2 + i * 0.4, 2.08, D + 0.22], rot: [0.36, 0, 0], bevel: 0.004, color: i % 2 ? pale : dark, rough: 0.85, glow: 0.06 });
    k.place({ at: [1.72, 2.62, D + 0.1], scale: 0.8 }, () => SIGNS[look](k));
    k.box(0.05, 0.03, 0.05, { at: [1.72, 2.2, D + 0.05], ...edge });
    /* Roof: a rim, ducts you can step over, and light along the edge. */
    k.box(W * 2, 0.1, D * 2, { at: [0, H - 0.05, 0], bevel: 0.02, color: '#26282c', rough: 0.9 });
    for (const s of [1, -1]) { k.box(W * 2, 0.035, 0.03, { at: [0, H - 0.05, s * (D + 0.015)], bevel: 0.01, ...light(lit, 2.2) }); k.box(0.03, 0.035, D * 2, { at: [s * (W + 0.015), H - 0.05, 0], bevel: 0.01, ...light(lit, 2.2) }); }
    for (let i = 0; i < 3; i++) k.box(0.6, 0.03, 0.6, { at: [-1.5 + i * 1.4, H + 0.005, -0.8 + (i % 2) * 1.2], bevel: 0.006, ...STEEL, dim: 0.7 });
    /* The cooling unit is the way up. */
    k.box(1.3, 1.45, 1, { at: [-1.75, 0.725, 2.5], bevel: 0.05, color: '#868d8c', rough: 0.55, metal: 0.45, wear: 0.42 });
    k.can(0.4, 0.4, 0.03, { at: [-1.75, 0.82, 3.0], rot: [Math.PI / 2, 0, 0], seg: 20, color: '#15191b', rough: 0.8 });
    for (let i = 0; i < 5; i++) k.box(0.75, 0.1, 0.02, { at: [-1.75, 0.82, 3.02], rot: [0.3, 0, (i * Math.PI) / 5], bevel: 0.004, ...STEEL });
    for (let i = 0; i < 5; i++) k.box(0.02, 0.08, 0.7, { at: [-2.405, 0.4 + i * 0.16, 2.5], bevel: 0.004, color: '#2b3133', rough: 0.7 });
    k.box(0.16, 0.05, 0.012, { at: [-1.35, 1.32, 3.003], bevel: 0.003, ...light('green', 2) });
  };

  MAKE.kiosk = (k, o, r) => {
    const look = (o.look || 0) % 2, lit = look ? 'blue' : 'amber', W = 1.55, D = 0.85, H = 2.35, skin = { color: look ? '#3c5f74' : '#8a3d2c', rough: 0.5, metal: 0.25, wear: 0.3 }, dark = { color: '#1a1b1f', rough: 0.7, metal: 0.3 };
    k.box(W * 2 - 0.02, 1.0, D * 2 - 0.02, { at: [0, 0.5, 0], bevel: 0.04, ...skin });
    k.box(W * 2, 0.07, D * 2 + 0.16, { at: [0, 1.03, 0.08], bevel: 0.02, color: '#b8bfc0', rough: 0.3, metal: 0.7 });
    k.block(W * 2 - 0.2, 1.1, D * 2 - 0.5, { at: [0, 1.6, -0.1], color: '#1b1310', rough: 1 });
    k.block(W * 2 - 0.3, 0.95, 0.02, { at: [0, 1.62, D - 0.33], color: '#ff9e4a', glow: 0.85, rough: 0.6 });
    /* Cups, bottles and a menu, all lit from behind. */
    for (let i = 0; i < 9; i++) k.can(0.05, 0.045, 0.2 + (i % 3) * 0.05, { at: [-1.2 + i * 0.3, 1.18 + (i % 3) * 0.02, D - 0.22], seg: 8, color: ['#2e1a12', '#40211a', '#22303a'][i % 3], rough: 0.4 });
    for (const s of [1, -1]) { k.box(0.1, 1.28, D * 2 - 0.02, { at: [s * (W - 0.05), 1.68, 0], bevel: 0.02, ...skin }); k.box(0.02, 0.75, 1.0, { at: [s * (W + 0.005), 1.6, 0], bevel: 0.005, ...light(look ? 'violet' : 'pink', 0.7) }); k.box(0.026, 0.12, 0.8, { at: [s * (W + 0.006), 1.75, 0], bevel: 0.004, color: '#f4efe2', glow: 0.9 }); k.box(0.026, 0.06, 0.55, { at: [s * (W + 0.006), 1.5, 0], bevel: 0.004, color: '#f4efe2', glow: 0.9 }); }
    k.box(W * 2 - 0.1, 1.28, 0.06, { at: [0, 1.68, -D + 0.04], bevel: 0.01, ...skin });
    k.box(W * 2, 0.14, D * 2, { at: [0, H - 0.07, 0], bevel: 0.03, ...dark });
    k.box(W * 2 - 0.2, 0.3, 0.05, { at: [0, 2.12, D + 0.02], bevel: 0.01, ...light(lit, 1.5) });
    for (let i = 0; i < 7; i++) k.box(0.2, 0.13 + (i % 3) * 0.03, 0.02, { at: [-1.05 + i * 0.35, 2.12, D + 0.05], bevel: 0.004, ...dark });
    /* Paper lanterns. */
    for (const x of [-1.35, -0.45, 0.45, 1.35]) { k.ball([0.11, 0.14, 0.11], { at: [x, 1.82, D + 0.16], ...light(look ? 'pink' : 'red', 1.5), seg: 10, rows: 6 }); k.can(0.045, 0.045, 0.03, { at: [x, 1.965, D + 0.16], seg: 8, ...dark }); }
    /* Boxes beside it: the way up. */
    k.box(0.9, 0.58, 1, { at: [2, 0.29, 0.1], bevel: 0.03, color: '#3f6d5a', rough: 0.6 });
    k.box(0.84, 0.55, 0.94, { at: [2, 0.86, 0.1], rot: [0, 0.05, 0], bevel: 0.03, color: '#8a5a2c', rough: 0.7 });
    for (const y of [0.29, 0.86]) k.box(0.5, 0.16, 0.012, { at: [2, y, 0.605], bevel: 0.003, color: '#d9d2bd', rough: 0.8 });
  };

  MAKE.vending = (k, o, r) => {
    const c = ['#a8242c', '#2456a8', '#2b8a63'][(o.look || 0) % 3], can = ['#e24b4b', '#4bb0e2', '#e2c04b', '#5ee28a', '#d96be2'];
    k.box(1, 1.9, 0.8, { at: [0, 0.95, 0], bevel: 0.04, color: c, rough: 0.35, metal: 0.2, wear: 0.2 });
    k.box(0.72, 1.12, 0.03, { at: [-0.09, 1.2, 0.395], bevel: 0.01, color: '#dff2ff', glow: 1.15, rough: 0.2 });
    for (let y = 0; y < 4; y++) { k.box(0.7, 0.02, 0.05, { at: [-0.09, 0.74 + y * 0.27, 0.42], bevel: 0.004, color: '#222', rough: 0.6 }); for (let i = 0; i < 5; i++) k.can(0.045, 0.045, 0.16, { at: [-0.37 + i * 0.14, 0.84 + y * 0.27, 0.42], seg: 8, color: can[(i + y * 2) % 5], glow: 0.5, rough: 0.3 }); }
    k.box(0.14, 0.4, 0.02, { at: [0.39, 1.3, 0.4], bevel: 0.005, color: '#14171a', rough: 0.5 }); k.box(0.09, 0.05, 0.012, { at: [0.39, 1.42, 0.414], bevel: 0.002, ...light('green', 2) });
    k.box(0.6, 0.18, 0.02, { at: [-0.09, 0.34, 0.4], bevel: 0.008, color: '#101214', rough: 0.6 });
    k.box(0.96, 0.1, 0.02, { at: [0, 1.82, 0.4], bevel: 0.005, ...light(['red', 'blue', 'green'][(o.look || 0) % 3], 1.8) });
  };

  MAKE.dumpster = (k, o, r) => {
    const skin = { color: '#2f5a45', rough: 0.6, metal: 0.4, wear: 0.55 };
    k.box(1.96, 0.95, 1.08, { at: [0, 0.6, 0], bevel: 0.03, ...skin });
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) k.box(0.07, 0.85, 0.05, { at: [-0.85 + i * 0.34, 0.6, s * 0.55], bevel: 0.012, ...skin, dim: 0.8 });
    for (const s of [1, -1]) { k.box(0.98, 0.07, 1.14, { at: [s * 0.495, 1.2, 0], rot: [0, 0, s * -0.02], bevel: 0.025, color: '#1d2422', rough: 0.8 }); k.box(0.08, 0.1, 0.8, { at: [s * 1.0, 0.85, 0], bevel: 0.02, ...STEEL }); for (const z of [0.42, -0.42]) k.can(0.09, 0.09, 0.06, { at: [s * 0.8, 0.09, z], rot: [0, 0, Math.PI / 2], seg: 10, color: '#141414', rough: 0.9 }); }
    k.box(0.5, 0.34, 0.012, { at: [0.2, 0.7, 0.582], bevel: 0.003, color: '#c9c3ad', rough: 0.8, wear: 0.4 });
    for (let i = 0; i < 3; i++) k.ball([0.2, 0.17, 0.2], { at: [-1.2 - r() * 0.2, 0.15, -0.3 + i * 0.35], seg: 8, rows: 5, color: '#15171b', rough: 0.35 });
  };

  /* Leaves: small folded blades scattered over a ball, lit as one soft shape. */
  function leaves(k, [cx, cy, cz], [rx, ry, rz], n, size, colors, r, o = {}) {
    const p = [], q = [], t = [], hue = [];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, u = r() * 2 - 1, s = Math.sqrt(1 - u * u), d = [Math.sin(a) * s, u, Math.cos(a) * s], deep = 0.55 + 0.45 * Math.cbrt(r()), at = [cx + d[0] * rx * deep, cy + d[1] * ry * deep, cz + d[2] * rz * deep];
      const b = r() * 6.283, dip = -0.35 - r() * 0.7, dir = [Math.sin(b) * Math.cos(dip), Math.sin(dip) * (o.droop || 0.6), Math.cos(b) * Math.cos(dip)], side = [dir[2], (r() - 0.5) * 0.7, -dir[0]], l = size * (0.7 + r() * 0.7), w = l * (o.wide || 0.36), base = p.length / 3;
      p.push(...at, ...at.map((v, j) => v + dir[j] * l * 0.45 + side[j] * w), ...at.map((v, j) => v + dir[j] * l), ...at.map((v, j) => v + dir[j] * l * 0.45 - side[j] * w));
      const nn = [d[0], d[1] + 0.7, d[2]], len = Math.hypot(...nn), c = colors[Math.floor(r() * colors.length)], dim = (0.55 + 0.45 * (u * 0.5 + 0.5)) * (0.65 + 0.5 * deep) * (0.8 + r() * 0.4);
      for (let j = 0; j < 4; j++) { q.push(...nn.map((v) => v / len)); hue.push([c, j === 2 ? dim * 1.2 : dim]); }
      t.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 2, base + 1, base, base + 3, base + 2);
    }
    k.raw(p, q, t, { rough: 0.7, ...o, paint: (x, y, z, nx, ny, nz, i) => ({ color: hue[i][0], dim: hue[i][1] }) });
  }

  MAKE.planter = (k, o, r) => {
    k.box(0.75, 0.56, 2.4, { at: [0, 0.28, 0], bevel: 0.04, color: '#4a4d55', rough: 0.85 });
    for (const s of [1, -1]) { k.box(0.02, 0.03, 2.2, { at: [s * 0.378, 0.1, 0], bevel: 0.006, ...light('blue', 2) }); k.box(0.1, 0.09, 2.4, { at: [s * 0.325, 0.6, 0], bevel: 0.02, color: '#5c6069', rough: 0.8 }); }
    k.block(0.6, 0.04, 2.2, { at: [0, 0.58, 0], color: '#20170f', rough: 1 });
    for (let i = 0; i < 4; i++) leaves(k, [0, 0.66, -0.85 + i * 0.57], [0.26, 0.16, 0.3], 26, 0.2, ['#3f7a4a', '#2f6640', '#5a8f4c'], r);
    if (r() < 2) for (let i = 0; i < 6; i++) k.ball(0.035, { at: [(r() - 0.5) * 0.4, 0.78, -1 + i * 0.4], seg: 6, rows: 4, color: '#ff7ab8', glow: 0.6 });
  };

  /* The floating picture above it is drawn in the world, because it turns. */
  MAKE.holo = (k) => {
    k.loft([[0, 0.95, 0.95], [0.1, 0.95, 0.95], [0.16, 0.88, 0.88], [0.52, 0.8, 0.8], [0.62, 0.92, 0.92], [0.75, 0.92, 0.92]], { seg: 28, crisp: true, color: '#33363e', rough: 0.4, metal: 0.6, wear: 0.15 });
    k.loft([[0.3, 0.862, 0.862], [0.36, 0.852, 0.852]], { seg: 28, open: true, ...light('blue', 2.4) });
    k.loft([[0.67, 0.932, 0.932], [0.7, 0.932, 0.932]], { seg: 28, open: true, ...light('pink', 2.4) });
    k.can(0.6, 0.6, 0.012, { at: [0, 0.752, 0], seg: 26, color: '#0f1a22', rough: 0.15, metal: 0.4 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.box(0.05, 0.012, 0.16, { at: [Math.sin(a) * 0.72, 0.755, Math.cos(a) * 0.72], rot: [0, a, 0], bevel: 0.003, ...light('blue', 2.2) }); }
  };

  MAKE.streetlight = (k, o) => {
    const c = o.color || 'pink', iron = { color: '#23262d', rough: 0.45, metal: 0.6 };
    k.can(0.17, 0.12, 0.35, { at: [0, 0.17, 0], seg: 10, ...iron });
    k.can(0.075, 0.06, 4.1, { at: [0, 2.05, 0], seg: 10, ...iron });
    for (const y of [1.1, 1.35, 1.6]) k.loft([[y, 0.082, 0.082], [y + 0.07, 0.081, 0.081]], { seg: 12, open: true, ...light(c, 2.2) });
    k.tube([[0, 3.95, 0], [0, 4.2, -0.12], [0, 4.26, -0.5], [0, 4.26, -1.3]], 0.04, { ...iron, seg: 7 });
    k.box(0.16, 0.06, 0.95, { at: [0, 4.24, -0.9], bevel: 0.02, ...iron });
    k.box(0.09, 0.03, 0.86, { at: [0, 4.2, -0.9], bevel: 0.01, ...light(c, 3) });
    k.box(0.42, 0.5, 0.03, { at: [0.26, 2.7, 0], bevel: 0.006, color: '#d8dade', rough: 0.4, wear: 0.2 }); k.box(0.24, 0.08, 0.034, { at: [0.26, 2.76, 0], bevel: 0.003, color: '#b3261c', rough: 0.5 });
  };

  /* A launch plate: stand on it and it throws you up. */
  MAKE.pad = (k) => {
    k.loft([[0, 0.62, 0.62], [0.12, 0.62, 0.62], [0.3, 0.55, 0.55], [0.4, 0.5, 0.5]], { seg: 24, crisp: true, color: '#31353b', rough: 0.45, metal: 0.6, wear: 0.15 });
    k.loft([[0.05, 0.628, 0.628], [0.1, 0.628, 0.628]], { seg: 24, open: true, ...light('green', 2.6) });
    k.can(0.42, 0.42, 0.012, { at: [0, 0.402, 0], seg: 24, color: '#10262a', rough: 0.3 });
    k.loft([[0.4, 0.47, 0.47], [0.412, 0.43, 0.43]], { seg: 24, open: true, ...light('green', 2.6) });
    for (let i = 0; i < 3; i++) k.place({ at: [0, 0.41, 0.17 - i * 0.16], rot: [-Math.PI / 2, 0, 0] }, () => k.slab([[-0.17, -0.06], [0, 0.05], [0.17, -0.06], [0.17, 0], [0, 0.11], [-0.17, 0]], 0.01, { bevel: 0.002, ...light('green', 2.2) }));
  };

  /* ================= moon base ================= */

  const WHITE = { color: '#c9cdd0', rough: 0.5, metal: 0.1, wear: 0.12 }, ORANGE = { color: '#d2691e', rough: 0.5, metal: 0.1, wear: 0.15 }, IRON = { color: '#3a3f45', rough: 0.5, metal: 0.7, wear: 0.2 }, FOIL = { color: '#c08a2a', rough: 0.3, metal: 0.95 }, WARM = { color: '#ffc27a', glow: 1.5, rough: 0.3 };

  /* A round living module lying on its side. Its door is at +z. */
  MAKE.hab = (k, o, r) => {
    const L = 3.3, R = 1.33, band = [ORANGE, { ...ORANGE, color: '#2c6f9e' }, { ...ORANGE, color: '#4c8a4a' }][(o.look || 0) % 3];
    k.place({ at: [0, 1.38, 0], rot: [Math.PI / 2, 0, 0] }, () => {
      k.loft([[-L, R * 0.72, R * 0.72], [-L + 0.22, R * 0.95, R * 0.95], [-L + 0.4, R, R], [L - 0.4, R, R], [L - 0.22, R * 0.95, R * 0.95], [L, R * 0.72, R * 0.72]], { seg: 26, square: 2.5, ...WHITE });
      for (const y of [-2.2, -0.74, 0.74, 2.2]) k.loft([[y - 0.07, R + 0.05, R + 0.05], [y + 0.07, R + 0.05, R + 0.05]], { seg: 26, square: 2.5, ...IRON });
      k.loft([[-0.4, R + 0.012, R + 0.012], [0.4, R + 0.012, R + 0.012]], { seg: 26, square: 2.5, open: true, ...band });
    });
    /* Round windows, still lit. */
    for (const s of [1, -1]) for (const z of [-1.45, 1.45]) { k.can(0.31, 0.31, 0.08, { at: [s * (R + 0.0), 1.55, z], rot: [0, 0, Math.PI / 2], seg: 18, ...IRON }); k.can(0.23, 0.23, 0.1, { at: [s * (R + 0.0), 1.55, z], rot: [0, 0, Math.PI / 2], seg: 18, ...(z * s > 0 || r() < 0.6 ? WARM : GLASS) }); }
    /* Skids and boxes of machinery fill the bottom corners. */
    for (const s of [1, -1]) { k.box(0.3, 0.34, 6.1, { at: [s * 1.22, 0.17, 0], bevel: 0.05, ...IRON }); for (let i = 0; i < 4; i++) k.box(0.34, 0.62, 0.7, { at: [s * 1.24, 0.42, -2.3 + i * 1.53], bevel: 0.05, ...WHITE, dim: 0.8 }); k.tube([[s * 1.28, 0.8, -2.9], [s * 1.36, 0.95, -1], [s * 1.36, 0.95, 1], [s * 1.28, 0.8, 2.9]], 0.05, { ...FOIL, seg: 7 }); }
    for (const e of [1, -1]) {
      k.box(1.5, 2.0, 0.24, { at: [0, 1.12, e * (L - 0.1)], bevel: 0.1, ...IRON });
      k.box(1.2, 1.75, 0.08, { at: [0, 1.06, e * (L + 0.02)], bevel: 0.08, ...WHITE });
      k.can(0.2, 0.2, 0.05, { at: [0, 1.4, e * (L + 0.05)], rot: [Math.PI / 2, 0, 0], seg: 16, ...WARM });
      k.box(0.5, 0.05, 0.06, { at: [0, 0.9, e * (L + 0.08)], bevel: 0.015, ...ORANGE });
      k.box(1.0, 0.05, 0.03, { at: [0, 2.03, e * (L + 0.03)], bevel: 0.01, color: '#ff4a2a', glow: 1.8 });
    }
    k.box(1.7, 0.05, 5.4, { at: [0, 2.68, 0], bevel: 0.015, color: '#8f9498', rough: 0.7, metal: 0.3 });
    for (let i = 0; i < 12; i++) k.box(1.6, 0.02, 0.04, { at: [0, 2.71, -2.5 + i * 0.45], bevel: 0.004, ...IRON });
  };

  /* What brought everybody here. */
  MAKE.lander = (k, o, r) => {
    const cut = (w, h) => [[-w, -h], [w, -h]];
    k.place({ at: [0, 1.82, 0], rot: [0, 0, 0] }, () => {
      k.loft([[-0.87, 1.42, 1.42], [-0.8, 1.52, 1.52], [0.8, 1.52, 1.52], [0.87, 1.42, 1.42]], { seg: 8, twist: 0.5, square: 5, flat: true, ...FOIL });
      for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { k.box(1.1, 1.1, 0.06, { at: [0, 0, 1.53], bevel: 0.02, ...(s % 2 ? WHITE : { ...FOIL, color: '#8a6420' }) }); k.box(0.86, 0.1, 0.02, { at: [0, 0.34, 1.565], bevel: 0.004, ...IRON }); if (s === 0) { k.box(0.6, 0.35, 0.02, { at: [0, -0.1, 1.565], bevel: 0.004, color: '#c8ccd0', rough: 0.6 }); k.box(0.6, 0.1, 0.024, { at: [0, -0.02, 1.565], bevel: 0.003, ...ORANGE }); } });
    });
    k.place({ at: [0, 3.27, 0] }, () => {
      k.loft([[-0.58, 0.95, 0.95], [-0.2, 0.95, 0.95], [0.3, 0.82, 0.82], [0.55, 0.5, 0.5]], { seg: 8, twist: 0.5, flat: true, square: 3.2, ...WHITE });
      for (const s of [1, -1]) k.slab([[-0.2, -0.16], [0.2, -0.16], [0, 0.2]], 0.05, { at: [s * 0.4, 0.02, 0.9], rot: [-0.18, 0, 0], bevel: 0.01, ...WARM });
      k.can(0.3, 0.3, 0.06, { at: [0, 0.56, 0], seg: 14, ...IRON });
      k.tube([[0.5, 0.4, -0.4], [0.7, 0.85, -0.5]], 0.02, { ...IRON, seg: 5 }); k.loft([[0, 0.05, 0.05], [0.12, 0.26, 0.26]], { at: [0.7, 0.85, -0.5], rot: [0.7, 0, -0.5], seg: 14, open: 'top', ...WHITE });
      for (const s of [1, -1]) k.ball(0.05, { at: [s * 0.88, -0.35, 0], color: s > 0 ? '#ff3b28' : '#3dff7a', glow: 3, seg: 8, rows: 5 });
    });
    /* The engine and four legs. */
    k.loft([[0.4, 0.5, 0.5], [0.75, 0.3, 0.3], [0.96, 0.22, 0.22]], { seg: 18, open: 'bottom', ...IRON });
    for (const a of [1, -1]) for (const b of [1, -1]) {
      k.tube([[a * 1.2, 1.7, b * 1.2], [a * 1.75, 0.12, b * 1.75]], 0.07, { ...STEEL, wear: 0.1, seg: 7 });
      k.tube([[a * 1.42, 0.98, b * 0.7], [a * 1.7, 0.4, b * 1.7]], 0.035, { ...STEEL, wear: 0.1, seg: 5 }); k.tube([[a * 0.7, 0.98, b * 1.42], [a * 1.7, 0.4, b * 1.7]], 0.035, { ...STEEL, wear: 0.1, seg: 5 });
      k.box(0.34, 0.5, 0.34, { at: [a * 1.72, 0.6, b * 1.72], bevel: 0.05, ...FOIL }); k.can(0.28, 0.2, 0.09, { at: [a * 1.75, 0.045, b * 1.75], seg: 14, ...WHITE });
    }
    for (let i = 0; i < 7; i++) k.box(0.5, 0.035, 0.05, { at: [0, 0.25 + i * 0.27, 1.72 - i * 0.02], bevel: 0.008, ...STEEL, wear: 0 });
    for (const s of [1, -1]) k.tube([[s * 0.26, 0.1, 1.74], [s * 0.26, 1.95, 1.58]], 0.02, { ...STEEL, wear: 0, seg: 5 });
  };

  MAKE.rover = (k, o, r) => {
    k.box(1.3, 0.34, 3.2, { at: [0, 0.62, 0], bevel: 0.06, ...WHITE });
    k.box(1.6, 0.1, 2.6, { at: [0, 0.84, 0], bevel: 0.03, ...IRON });
    k.box(1.3, 0.3, 0.8, { at: [0, 0.95, 1.18], bevel: 0.05, ...FOIL }); k.box(1.2, 0.2, 0.55, { at: [0, 0.93, -1.3], bevel: 0.05, ...ORANGE });
    for (const s of [1, -1]) {
      for (const z of [-1.12, 0, 1.12]) k.place({ at: [s * 0.79, 0.4, z], rot: [0, 0, Math.PI / 2] }, () => { k.loft([[-0.13, 0.34, 0.34], [-0.1, 0.4, 0.4], [0.1, 0.4, 0.4], [0.13, 0.34, 0.34]], { seg: 16, color: '#6b6f73', rough: 0.6, metal: 0.6 }); k.can(0.19, 0.19, 0.29, { seg: 12, ...ORANGE }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.box(0.05, 0.22, 0.03, { at: [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], rot: [0, a, 0], bevel: 0.006, ...IRON }); } });
      k.box(0.32, 0.03, 2.9, { at: [s * 0.79, 0.86, 0], bevel: 0.01, ...WHITE });
      /* Two seats. */
      k.box(0.52, 0.12, 0.5, { at: [s * 0.36, 1.0, -0.35], bevel: 0.04, color: '#2f3a44', rough: 0.9 }); k.box(0.52, 0.6, 0.12, { at: [s * 0.36, 1.33, 0.02], rot: [0.16, 0, 0], bevel: 0.05, color: '#2f3a44', rough: 0.9 });
      k.tube([[s * 0.72, 0.88, 0.3], [s * 0.72, 1.62, 0.22], [s * 0.72, 1.62, -0.6], [s * 0.72, 0.88, -1.0]], 0.032, { ...STEEL, wear: 0, seg: 7 });
      k.can(0.09, 0.09, 0.06, { at: [s * 0.5, 0.72, -1.63], rot: [Math.PI / 2, 0, 0], seg: 12, color: '#fff3d4', glow: 2.6 });
    }
    k.tube([[-0.72, 1.62, -0.6], [0.72, 1.62, -0.6]], 0.03, { ...STEEL, wear: 0, seg: 7 }); k.tube([[-0.72, 1.62, 0.22], [0.72, 1.62, 0.22]], 0.03, { ...STEEL, wear: 0, seg: 7 });
    k.box(0.9, 0.24, 0.08, { at: [0, 1.12, -0.92], rot: [-0.4, 0, 0], bevel: 0.02, ...IRON }); k.box(0.3, 0.13, 0.02, { at: [0.15, 1.14, -0.88], rot: [-0.4, 0, 0], bevel: 0.004, ...light('green', 1.3) });
    k.tube([[0.5, 1.1, 1.3], [0.5, 1.75, 1.3]], 0.02, { ...IRON, seg: 5 }); k.loft([[0, 0.04, 0.04], [0.1, 0.24, 0.24]], { at: [0.5, 1.75, 1.3], rot: [-0.7, 0, 0], seg: 14, open: 'top', ...WHITE });
  };

  MAKE.solar = (k, o, r) => {
    k.box(3.0, 0.6, 0.9, { at: [0, 0.32, 0], bevel: 0.05, ...WHITE, dim: 0.85 });
    for (let i = 0; i < 4; i++) { k.box(0.6, 0.42, 0.03, { at: [-1.1 + i * 0.73, 0.34, 0.46], bevel: 0.01, ...IRON }); k.box(0.1, 0.04, 0.02, { at: [-1.25 + i * 0.73, 0.47, 0.48], bevel: 0.003, ...light(i % 3 ? 'green' : 'amber', 2) }); }
    for (const s of [1, -1]) k.tube([[s * 1.2, 0.6, 0], [s * 1.2, 0.9, 0]], 0.06, { ...IRON, seg: 7 });
    k.place({ at: [0, 0.93, 0], rot: [0.12, 0, 0] }, () => {
      k.box(3.4, 0.07, 1.5, { bevel: 0.015, ...WHITE });
      for (let x = 0; x < 8; x++) for (let z = 0; z < 3; z++) k.box(0.39, 0.02, 0.45, { at: [-1.47 + x * 0.42, 0.04, -0.48 + z * 0.48], bevel: 0.004, color: '#101f4a', rough: 0.14, metal: 0.55, dim: 0.8 + r() * 0.5 });
    });
  };

  MAKE.tank = (k, o, r) => {
    k.loft([[0.12, 0.55, 0.55], [0.3, 0.78, 0.78], [0.45, 0.85, 0.85], [1.72, 0.85, 0.85], [1.95, 0.72, 0.72], [2.12, 0.42, 0.42], [2.18, 0.15, 0.15]], { seg: 24, ...WHITE });
    for (const y of [0.6, 1.55]) k.loft([[y, 0.862, 0.862], [y + 0.08, 0.862, 0.862]], { seg: 24, open: true, ...IRON });
    k.loft([[0.95, 0.858, 0.858], [1.25, 0.858, 0.858]], { seg: 24, open: true, ...ORANGE });
    k.can(0.62, 0.62, 0.14, { at: [0, 0.07, 0], seg: 18, ...IRON }); k.can(0.12, 0.12, 0.1, { at: [0, 2.17, 0], seg: 10, ...FOIL });
    k.tube([[0.6, 0.2, 0.62], [0.68, 1.0, 0.66], [0.5, 1.9, 0.5]], 0.035, { ...FOIL, seg: 6 });
    for (let i = 0; i < 6; i++) k.box(0.34, 0.03, 0.04, { at: [-0.62, 0.45 + i * 0.26, 0.64], rot: [0, -0.77, 0], bevel: 0.006, ...IRON });
  };

  /* A boulder with a chipped skin. */
  function boulder(k, w, h, color, r, seg = 13) {
    const rows = 6, p = [], t = [], off = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) off.push(0.86 + r() * 0.24);
    for (let j = 0; j <= rows; j++) { const u = j / rows, R = Math.cos(Math.max(0, u - 0.1) * 1.55) * 0.75 + 0.27, y = Math.sin(u * 1.57) * h - (j ? 0 : 0.15); for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.283, q = R * w * off[j * seg + i]; p.push(Math.sin(a) * q, Math.min(h, y * (0.94 + off[j * seg + ((i + 3) % seg)] * 0.07)), Math.cos(a) * q); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
    const top = p.length / 3; p.push(0, h, 0);
    for (let i = 0; i < seg; i++) t.push(top, rows * seg + i, rows * seg + ((i + 1) % seg));
    k.flat(p, t, { rough: 1, paint: (x, y, z) => ({ color, dim: 0.72 + 0.3 * (y / h) + 0.12 * Math.sin(x * 9 + z * 5) }) });
  }
  MAKE.rock = (k, o, r) => { boulder(k, 1.02, 0.95, '#6f6e6c', r); for (let i = 0; i < 6; i++) { const a = r() * 6.283, d = 1.15 + r() * 0.5; k.place({ at: [Math.sin(a) * d, 0, Math.cos(a) * d], scale: 0.12 + r() * 0.13 }, () => boulder(k, 1, 0.8, '#74726f', r, 7)); } };

  MAKE.case = (k, o, r) => {
    const c = [ORANGE, { ...ORANGE, color: '#3b6f96' }, WHITE][(o.look || 0) % 3];
    k.box(0.94, 0.94, 0.94, { at: [0, 0.5, 0], bevel: 0.03, ...c });
    for (const x of [1, -1]) for (const z of [1, -1]) { k.box(0.13, 1, 0.13, { at: [x * 0.435, 0.5, z * 0.435], bevel: 0.02, ...IRON }); }
    for (const y of [0.06, 0.94]) for (const s of [1, -1]) { k.box(0.8, 0.12, 0.08, { at: [0, y, s * 0.46], bevel: 0.02, ...IRON }); k.box(0.08, 0.12, 0.8, { at: [s * 0.46, y, 0], bevel: 0.02, ...IRON }); }
    for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { k.box(0.5, 0.3, 0.02, { at: [0, 0.56, 0.475], bevel: 0.006, color: '#e4e6e8', rough: 0.6 }); k.box(0.36, 0.05, 0.024, { at: [0, 0.62, 0.476], bevel: 0.003, ...IRON }); k.box(0.24, 0.05, 0.024, { at: [-0.06, 0.52, 0.476], bevel: 0.003, ...IRON }); k.box(0.08, 0.03, 0.02, { at: [0.3, 0.3, 0.478], bevel: 0.003, ...light(s ? 'green' : 'amber', 2) }); });
    k.box(0.6, 0.02, 0.6, { at: [0, 0.985, 0], bevel: 0.006, ...c, dim: 0.8 });
  };

  MAKE.plate = (k, o, r) => {
    k.box(0.3, 1.0, 2.36, { at: [0, 0.53, 0], bevel: 0.06, ...WHITE });
    k.box(0.4, 0.16, 2.4, { at: [0, 0.08, 0], bevel: 0.04, ...IRON }); k.box(0.36, 0.1, 2.4, { at: [0, 1.0, 0], bevel: 0.03, ...ORANGE });
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) k.slab([[-0.17, -0.12], [0.03, -0.12], [0.17, 0.12], [-0.03, 0.12]], 0.014, { at: [s * 0.152, 0.66, -0.95 + i * 0.38], rot: [0, (s * Math.PI) / 2, 0], bevel: 0.002, color: i % 2 ? '#1d1f22' : '#d99a1c', rough: 0.6 }); k.box(0.02, 0.03, 2.1, { at: [s * 0.155, 0.36, 0], bevel: 0.005, ...light('blue', 1.8) }); }
  };

  MAKE.mast = (k, o) => {
    k.can(0.3, 0.22, 0.14, { at: [0, 0.07, 0], seg: 12, ...IRON }); k.can(0.085, 0.06, 4.5, { at: [0, 2.3, 0], seg: 9, ...WHITE });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.tube([[Math.sin(a) * 0.05, 1.0, Math.cos(a) * 0.05], [Math.sin(a) * 0.42, 0.02, Math.cos(a) * 0.42]], 0.025, { ...IRON, seg: 5 }); }
    k.box(0.22, 0.34, 0.16, { at: [0, 1.4, 0.12], bevel: 0.03, ...ORANGE });
    if (o.look) { k.loft([[0, 0.08, 0.08], [0.1, 0.4, 0.4], [0.2, 0.6, 0.6]], { at: [0, 4.25, 0.1], rot: [1.0, 0, 0], seg: 20, open: 'top', ...WHITE }); k.tube([[0, 4.3, 0.15], [0, 4.7, 0.75]], 0.018, { ...IRON, seg: 5 }); k.ball(0.06, { at: [0, 4.6, 0], color: '#ff3020', glow: 3.4, seg: 8, rows: 5 }); return; }
    k.box(1.1, 0.08, 0.1, { at: [0, 4.5, 0], bevel: 0.02, ...IRON });
    for (const s of [1, -1]) { k.box(0.42, 0.28, 0.16, { at: [s * 0.36, 4.62, 0.05], rot: [0.55, 0, 0], bevel: 0.03, ...IRON }); k.box(0.36, 0.22, 0.03, { at: [s * 0.36, 4.58, 0.14], rot: [0.55, 0, 0], bevel: 0.008, color: '#dcecff', glow: 3, rough: 0.3 }); }
  };

  /* ================= jungle temple ================= */

  const STONE = ['#75766a', '#6a6d60', '#7f7c6c', '#636858'], MOSS = '#4d6b33', LEAF = ['#3f6b2c', '#33592a', '#4f7a30', '#5d8536', '#2c5030'];
  /* A wall face of cut stones: x wide, y high, facing +z. The top rows are green. */
  function stones(k, w, h, r, rowH = 0.47, green = 0.4, plain = false) {
    const rows = Math.max(1, Math.round(h / rowH)), y0 = h / rows;
    for (let y = 0; y < rows; y++) { const n = Math.max(1, Math.round(w / (0.62 + (y % 2) * 0.12))), s = w / n; for (let i = 0; i < n; i++) { const g = y === rows - 1 && r() < green; k[plain ? 'block' : 'box'](s - 0.02, y0 - 0.02, 0.1, { at: [-w / 2 + (i + 0.5) * s, (y + 0.5) * y0, -0.05 + (r() - 0.6) * 0.03], bevel: 0.028, color: g ? MOSS : STONE[Math.floor(r() * 4)], rough: 1, dim: 0.72 + r() * 0.42 }); } }
  }
  /* Moss lying on something flat. */
  const moss = (k, w, d, y, n, r) => { for (let i = 0; i < n; i++) { const a = 0.14 + r() * 0.34; k.loft([[-0.02, a, a * (0.6 + r() * 0.6)], [0.018, a * 0.7, a * 0.5]], { at: [(r() - 0.5) * (w - 0.5), y, (r() - 0.5) * (d - 0.5)], rot: [0, r() * 6, 0], seg: 9, color: r() < 0.6 ? MOSS : '#5d7a35', rough: 1, dim: 0.8 + r() * 0.4 }); } };
  const vine = (k, x, y, z, len, r, lean = 0) => { const pts = []; for (let i = 0; i <= 5; i++) pts.push([x + Math.sin(i * 1.3 + x) * 0.05 + lean * i * 0.04, y - (len * i) / 5, z + Math.cos(i * 1.1) * 0.03]); k.tube(pts, 0.014, { color: '#3d5226', rough: 1, seg: 4 }); leaves(k, [x, y - len / 2, z], [0.1, len / 2, 0.08], Math.round(len * 11), 0.14, LEAF, r, { wide: 0.45 }); };

  MAKE.temple = (k, o, r) => {
    CS.PROPS.temple.boxes.forEach(([, , w, d, h, y], i) => {
      k.block(w - 0.2, h - 0.02, d - 0.2, { at: [0, y + h / 2, 0], color: '#4a4c42', rough: 1 });
      for (let s = 0; s < 4; s++) k.place({ at: [0, y, 0], rot: [0, (s * Math.PI) / 2, 0] }, () => k.place({ at: [0, 0, d / 2] }, () => stones(k, w, h, r, 0.475, 0.45)));
      k.box(w + 0.06, 0.1, d + 0.06, { at: [0, y + h - 0.05, 0], bevel: 0.03, color: STONE[i % 3], rough: 1, dim: 0.95 });
      moss(k, w, d, y + h, 16 - i * 4, r);
    });
    /* Steps drawn up the front, and a carved sun on the top step. */
    for (let i = 0; i < 9; i++) k.box(1.6, 0.05, 0.1, { at: [0, 0.16 + (i % 3) * 0.3 + Math.floor(i / 3) * 0.95, 3.5 - Math.floor(i / 3) + 0.03], bevel: 0.015, color: '#8a8776', rough: 1 });
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) k.place({ at: [s * (3.1 - i), 0.95 + i * 0.95, 3.1 - i] }, () => { k.loft([[0, 0.16, 0.16], [0.08, 0.2, 0.2], [0.16, 0.13, 0.13]], { seg: 10, color: '#6f6c5c', rough: 1 }); });
    k.can(0.55, 0.55, 0.04, { at: [0, 2.35, 1.5], rot: [Math.PI / 2, 0, 0], seg: 20, color: '#8a8570', rough: 1 }); k.can(0.3, 0.3, 0.06, { at: [0, 2.35, 1.5], rot: [Math.PI / 2, 0, 0], seg: 18, ...light('#5dffb0', 1.1) });
    for (let i = 0; i < 12; i++) k.box(0.05, 0.16, 0.05, { at: [Math.sin(i * 0.5236) * 0.43, 2.35 + Math.cos(i * 0.5236) * 0.43, 1.52], rot: [0, 0, -i * 0.5236], bevel: 0.01, color: '#a19a80', rough: 1 });
    for (const [x, z, l] of [[-3.45, 1.2, 0.8], [3.45, -1.6, 0.85], [-1.6, 3.5, 0.75], [2.45, 2.5, 0.8]]) vine(k, x, Math.abs(x) > 3 || z > 3 ? 0.98 : 1.93, z + 0.02, l, r);
  };

  MAKE.shrine = (k, o, r) => {
    const W = 2.2, D = 1.9, H = 2.8;
    k.block(W * 2 - 0.2, H - 0.05, D * 2 - 0.2, { at: [0, H / 2, 0], color: '#45483f', rough: 1 });
    for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => k.place({ at: [0, 0, s % 2 ? W : D] }, () => stones(k, s % 2 ? D * 2 : W * 2, H - 0.3, r, 0.42, 0.3)));
    k.box(W * 2, 0.3, D * 2, { at: [0, H - 0.15, 0], bevel: 0.05, color: '#7d7a69', rough: 1 });
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.box(0.3, 0.16, 0.05, { at: [-1.9 + i * 0.475, H - 0.15, s * (D + 0.01)], bevel: 0.015, color: i % 2 ? '#8f8a74' : '#5f6252', rough: 1 });
    /* The doorway glows green: nobody knows why. */
    k.box(1.5, 2.15, 0.1, { at: [-0.45, 1.07, D + 0.02], bevel: 0.03, color: '#86826f', rough: 1 }); k.box(1.0, 1.75, 0.06, { at: [-0.45, 0.88, D + 0.055], bevel: 0.01, color: '#0d1a12', rough: 1 });
    for (const [w, h] of [[0.7, 1.4], [0.42, 1.0]]) for (const s of [1, -1]) k.box(0.025, h, 0.02, { at: [-0.45 + (s * w) / 2, h / 2 + 0.05, D + 0.09], bevel: 0.004, ...light('#5dffb0', 1.7) });
    for (const [w, h] of [[0.7, 1.4], [0.42, 1.0]]) k.box(w, 0.025, 0.02, { at: [-0.45, h + 0.05, D + 0.09], bevel: 0.004, ...light('#5dffb0', 1.7) });
    k.box(0.5, 0.26, 0.08, { at: [-0.45, 1.97, D + 0.08], bevel: 0.03, color: '#a09a82', rough: 1 });
    /* A big cut stone: the way up. */
    k.box(1.3, 0.72, 1, { at: [1.5, 0.36, 2.4], bevel: 0.05, color: '#6f7062', rough: 1 }); k.box(1.24, 0.68, 0.95, { at: [1.5, 1.06, 2.4], rot: [0, 0.03, 0], bevel: 0.05, color: '#7f7d6b', rough: 1 });
    k.place({ at: [1.5, 0, 2.4] }, () => moss(k, 1.5, 1.2, 1.4, 5, r));
    moss(k, W * 2, D * 2, H, 14, r);
    for (const [x, z, l] of [[-W, 0.9, 1.6], [W, -0.8, 1.9], [0.85, D, 1.2], [-1.75, D, 1.7], [0.6, -D, 1.6]]) vine(k, x * 1.015, H, z * 1.015, l, r);
  };

  MAKE.ruin = (k, o, r) => {
    for (const [x, z, w, d, h] of CS.PROPS.ruin.boxes) {
      k.block(w - 0.2, h - 0.04, d, { at: [x, h / 2, z], color: '#4a4c42', rough: 1 });
      for (const s of [1, -1]) k.place({ at: [x + s * (w / 2), 0, z], rot: [0, (s * Math.PI) / 2, 0] }, () => stones(k, d, h, r, 0.38, 0.6));
      for (const s of [1, -1]) k.box(w - 0.06, h - 0.05, 0.06, { at: [x, h / 2 - 0.02, z + s * (d / 2 - 0.03)], bevel: 0.02, color: STONE[2], rough: 1, dim: 0.8 });
      k.box(w, 0.06, d, { at: [x, h - 0.03, z], bevel: 0.02, color: r() < 0.6 ? MOSS : STONE[1], rough: 1 });
    }
    for (let i = 0; i < 8; i++) k.box(0.2 + r() * 0.2, 0.16, 0.18 + r() * 0.2, { at: [(r() < 0.5 ? 1 : -1) * (0.45 + r() * 0.5), 0.06, (r() - 0.5) * 5.2], rot: [r() * 0.4, r() * 6, r() * 0.4], bevel: 0.03, color: STONE[i % 4], rough: 1 });
    vine(k, 0.32, 2.25, -2.4, 1.8, r); vine(k, -0.32, 1.85, 2.3, 1.4, r); vine(k, 0.32, 1.45, -1.3, 1.1, r);
  };

  MAKE.trunk = (k, o, r) => {
    const bark = { rough: 1, seg: 16, crisp: true };
    k.place({ at: [0, 0.47, 0], rot: [Math.PI / 2, 0.4, 0] }, () => k.loft([[-2.5, 0.46, 0.46], [-2.42, 0.5, 0.48], [-1.2, 0.48, 0.47], [0, 0.5, 0.48], [1.3, 0.47, 0.47], [2.42, 0.5, 0.48], [2.5, 0.45, 0.45]], { ...bark, paint: (x, y, z) => (Math.abs(y) > 2.48 ? { color: Math.hypot(x, z) < 0.26 ? '#8a6a42' : '#6d5232' } : { color: '#4b3a28', dim: 0.7 + 0.5 * Math.abs(Math.sin(Math.atan2(x, z) * 9 + y * 2)) }) }));
    k.place({ at: [0, 0.02, 0] }, () => moss(k, 0.9, 4.9, 0.95, 16, r));
    for (const [x, z, a] of [[0.42, -1.4, 0.9], [-0.42, 0.8, -0.9]]) k.tube([[x * 0.8, 0.6, z], [x * 1.4, 0.95, z + 0.12], [x * 1.7, 1.35, z + 0.1]], [0.1, 0.075, 0.03], { color: '#4b3a28', rough: 1, seg: 7 });
    for (let i = 0; i < 7; i++) { const s = r() < 0.5 ? 1 : -1; k.loft([[0, 0.13, 0.1], [0.035, 0.1, 0.075]], { at: [s * 0.5, 0.35 + r() * 0.35, -2 + r() * 4], seg: 9, color: '#c98a4a', rough: 0.8 }); }
    for (const z of [-2.2, 1.8]) leaves(k, [0.55, 0.2, z], [0.2, 0.16, 0.3], 20, 0.28, LEAF, r);
  };

  /* An old stone face. It looks along +z. */
  MAKE.idol = (k, o, r) => {
    const s = { color: '#74766a', rough: 1 }, d = { color: '#5a5d51', rough: 1 };
    k.box(1.4, 0.3, 1.3, { at: [0, 0.15, 0], bevel: 0.05, ...d });
    k.box(1.18, 1.5, 1.06, { at: [0, 1.05, 0], bevel: 0.14, ...s }); k.box(1.36, 0.34, 1.24, { at: [0, 1.86, 0], bevel: 0.08, ...d }); k.box(1.0, 0.28, 0.9, { at: [0, 2.15, 0], bevel: 0.08, ...s });
    for (let i = 0; i < 5; i++) k.box(0.17, 0.24, 0.06, { at: [-0.5 + i * 0.25, 1.87, 0.62], bevel: 0.02, ...s, dim: 1.15 });
    k.box(1.0, 0.13, 0.16, { at: [0, 1.55, 0.53], rot: [0.25, 0, 0], bevel: 0.05, ...s, dim: 1.05 });
    k.box(0.26, 0.5, 0.24, { at: [0, 1.22, 0.58], taper: [0.55, 0.5], bevel: 0.05, ...s, dim: 1.08 });
    for (const q of [1, -1]) { k.box(0.32, 0.16, 0.05, { at: [q * 0.31, 1.36, 0.525], bevel: 0.02, color: '#101510', rough: 1 }); k.box(0.2, 0.075, 0.03, { at: [q * 0.31, 1.36, 0.555], bevel: 0.01, ...light(o.look === 2 ? '#ffb13c' : '#5dffb0', 1.8) }); k.box(0.2, 0.62, 0.42, { at: [q * 0.64, 1.18, 0], bevel: 0.06, ...d }); }
    k.box(0.72, 0.2, 0.12, { at: [0, 0.79, 0.52], bevel: 0.05, ...s }); k.box(0.56, 0.055, 0.05, { at: [0, 0.79, 0.575], bevel: 0.01, color: '#161a15', rough: 1 });
    moss(k, 1.2, 1.1, 2.29, 6, r); vine(k, 0.6, 2.2, 0.5, 1.3, r);
  };

  /* A giant of the forest. Its roots are taller than you are. */
  MAKE.bigtree = (k, o, r) => {
    const far = o.far, tall = far ? 9 + r() * 5 : 8.5, seg = far ? 7 : 12, bark = { color: '#4a4030', rough: 1, seg, paint: (x, y, z) => ({ dim: 0.65 + 0.35 * Math.abs(Math.sin(Math.atan2(x, z) * 5 + y * 0.6)) + (y < 1.2 ? 0.1 : 0) }) }, top = [(r() - 0.5) * 0.8, tall, (r() - 0.5) * 0.8];
    k.tube([[0, -0.1, 0], [0, 1.2, 0], [0, 3.2, 0], [top[0] * 0.5, tall * 0.7, top[2] * 0.5], top], [0.44, 0.4, 0.37, 0.3, 0.2], bark);
    for (let i = 0; i < (far ? 4 : 7); i++) { const a = (i / (far ? 4 : 7)) * 6.283 + r() * 0.3, s = Math.sin(a), c = Math.cos(a), l = 0.75 + r() * 0.4; k.tube([[s * 0.2, 1.3, c * 0.2], [s * 0.38, 0.55, c * 0.38], [s * l * 0.8, 0.12, c * l * 0.8], [s * l * 1.2, -0.05, c * l * 1.2]], [0.1, 0.13, 0.1, 0.03], { ...bark, seg: 5 }); }
    const n = far ? 4 : 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(), s = Math.sin(a), c = Math.cos(a), y = tall * (0.62 + r() * 0.3), l = 1.7 + r() * 1.2; k.tube([[top[0] * 0.5, y - 0.9, top[2] * 0.5], [s * l * 0.5, y, c * l * 0.5], [s * l, y + 0.6, c * l]], [0.16, 0.1, 0.05], { ...bark, seg: 5 }); leaves(k, [s * l, y + 0.8, c * l], [1.7, 0.9, 1.7], far ? 34 : 62, far ? 1.15 : 0.8, LEAF, r, { wide: 0.42 }); }
    leaves(k, [top[0], tall + 0.7, top[2]], [2.2, 1.2, 2.2], far ? 42 : 80, far ? 1.2 : 0.85, LEAF, r, { wide: 0.42 });
    if (!far) for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = 1.1 + r() * 1.1; vine(k, Math.sin(a) * d, tall * 0.72, Math.cos(a) * d, 2.6 + r() * 1.2, r); }
  };

  MAKE.torch = (k) => {
    const iron = { color: '#2c2a26', rough: 0.7, metal: 0.5 };
    k.can(0.2, 0.15, 0.16, { at: [0, 0.08, 0], seg: 9, color: '#6a6d60', rough: 1 }); k.can(0.055, 0.045, 1.5, { at: [0, 0.8, 0], seg: 8, color: '#4b3a28', rough: 1 });
    for (const y of [0.5, 1.05]) k.can(0.065, 0.065, 0.05, { at: [0, y, 0], seg: 8, ...iron });
    k.loft([[1.48, 0.07, 0.07], [1.62, 0.2, 0.2], [1.74, 0.22, 0.22]], { seg: 14, open: 'top', ...iron });
    k.loft([[1.62, 0.17, 0.17], [1.78, 0.15, 0.15], [1.95, 0.09, 0.09], [2.12, 0.015, 0.015]], { seg: 9, color: '#ff8a24', glow: 2.6, rough: 1 }); k.loft([[1.64, 0.1, 0.1], [1.8, 0.08, 0.08], [1.96, 0.01, 0.01]], { seg: 7, color: '#fff0a8', glow: 3.4, rough: 1 });
  };

  /* It glows, and it is very springy. */
  MAKE.mushroom = (k, o, r) => {
    k.loft([[0, 0.2, 0.2], [0.12, 0.15, 0.15], [0.36, 0.14, 0.14]], { seg: 12, color: '#d9cfae', rough: 0.8 });
    k.loft([[0.3, 0.6, 0.6], [0.34, 0.62, 0.62], [0.46, 0.52, 0.52], [0.57, 0.32, 0.32], [0.62, 0.08, 0.08]], { seg: 20, color: '#1f9a86', rough: 0.4, glow: 0.45 });
    k.loft([[0.24, 0.16, 0.16], [0.31, 0.58, 0.58]], { seg: 20, open: true, scale: [-1, 1, 1], color: '#7dffd8', glow: 1.3 }); k.loft([[0.24, 0.16, 0.16], [0.305, 0.58, 0.58]], { seg: 20, open: true, color: '#7dffd8', glow: 1.3 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.12 + (i / 9) * 0.38; k.ball([0.055, 0.02, 0.055], { at: [Math.sin(a) * d, 0.615 - d * d * 0.55, Math.cos(a) * d], seg: 8, rows: 4, color: '#c8fff0', glow: 1.6 }); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), d = 0.72; k.place({ at: [Math.sin(a) * d, 0, Math.cos(a) * d], scale: 0.24 }, () => { k.can(0.16, 0.12, 0.4, { at: [0, 0.2, 0], seg: 8, color: '#d9cfae' }); k.loft([[0.35, 0.5, 0.5], [0.6, 0.3, 0.3], [0.7, 0.05, 0.05]], { seg: 10, color: '#1f9a86', glow: 0.8 }); }); }
  };

  MAKE.fern = (k, o, r) => {
    const n = o.far ? 7 : 11, size = o.far ? 1.7 : 1.05;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 * 2 + r() * 0.4, len = size * (0.75 + r() * 0.5), up = 0.75 + r() * 0.5, s = Math.sin(a), c = Math.cos(a), m = o.far ? 5 : 8, p = [], t = [], spine = (u) => [s * len * u * 0.85, len * (up * u - u * u * 0.85), c * len * u * 0.85];
      for (let j = 0; j < m; j++) for (const q of [1, -1]) { const u = 0.1 + (j / m) * 0.88, P = spine(u), Q = spine(u + 0.72 / m), E = spine(Math.min(1.06, u + 0.17)), w = len * 0.3 * Math.sin(Math.min(1, u + 0.18) * 2.7) + 0.02, b = p.length / 3; p.push(...P, ...Q, E[0] + c * q * w, E[1] - w * 0.3, E[2] - s * q * w); t.push(b, b + 1, b + 2, b, b + 2, b + 1); }
      k.flat(p, t, { color: LEAF[i % 5], rough: 0.8, dim: 0.75 + r() * 0.5 });
    }
  };

  /* ================= the ground ================= */

  const cityGround = (list) => `
    {
      ${NOISE}
      float mid = w.x, side = abs(mid), rough1 = (mix2 - 0.5) * 0.12;
      float road = 1.0 - smoothstep(4.25, 4.32, side);
      vec3 tar = vec3(0.03, 0.031, 0.036) * (0.6 + fine * 0.6 + big * 0.5);
      float crack = 1.0 - smoothstep(0.004, 0.016, abs(texture2D(uDetail, w * 0.12 + 0.2).g - 0.5));
      tar *= 1.0 - 0.5 * crack;
      /* Lane marks and two zebra crossings. */
      float paintIt = step(fract(w.y / 3.2), 0.5) * (1.0 - smoothstep(0.06, 0.075, side));
      float zebra = step(fract(mid / 1.05 + 0.25), 0.5) * step(side, 3.9);
      paintIt = max(paintIt * step(1.5, abs(w.y - 0.9)) * step(1.5, abs(w.y + 11.6)), zebra * (step(abs(w.y - 0.9), 1.25) + step(abs(w.y + 11.6), 1.25)));
      paintIt = max(paintIt, 1.0 - smoothstep(0.05, 0.07, abs(side - 4.05)));
      tar = mix(tar, vec3(0.32, 0.32, 0.34), paintIt * smoothstep(0.3, 0.52, grit * 0.6 + mix2 * 0.4) * 0.85);
      /* Paving with a dark line between the stones. */
      vec2 tile = w * vec2(1.05, 1.05) + vec2(step(1.0, mod(w.y * 1.05, 2.0)) * 0.5, 0.0), f = abs(fract(tile) - 0.5), id = floor(tile);
      float joint = smoothstep(0.455, 0.485, max(f.x, f.y)), h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5);
      vec3 pave = vec3(0.075, 0.074, 0.085) * (0.7 + 0.45 * h + 0.35 * fine) * (1.0 - 0.6 * joint);
      float kerb = smoothstep(4.3, 4.34, side) * (1.0 - smoothstep(4.52, 4.56, side));
      vec3 g = mix(mix(pave, tar, road), vec3(0.16, 0.16, 0.17), kerb);
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2, pool = smoothstep(0.6 - uWet * 0.08, 0.635 - uWet * 0.08, dip) * (1.0 - kerb) * step(length(w), 46.0);
      g = mix(g * (1.0 - 0.3 * uWet), vec3(0.3, 0.31, 0.35), pool);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(0.5 + 0.3 * fine, 0.05, pool);
      surfMetal = pool * 0.9;
      vec2 wave = texture2D(uDetail, w * 0.22 + uTime * vec2(0.021, 0.013)).ba + texture2D(uDetail, w * 0.31 - uTime * vec2(0.017, 0.024)).ba - 1.0;
      slope = mix(slope * 0.4 * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * (0.05 + 0.1 * uWet), pool);
      #ifdef RIPPLES
        if (pool > 0.1) {
          for (int i = 0; i < 2; i++) {
            vec2 q = w * (1.6 + float(i)) + float(i) * 3.7, cell = floor(q), fr = fract(q) - 0.5;
            float hh = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), age = fract(uTime * 1.3 + hh), d = length(fr), ring = (1.0 - age) * smoothstep(0.06, 0.0, abs(d - age * 0.45));
            slope.xz += (d > 0.001 ? fr / d : vec2(0.0)) * ring * 0.5;
          }
        }
      #endif
      /* What all the signs throw on the street. Wet places give more of it back. */
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.17)}
      vec3 ray = normalize(vec3(w.x, 0.0, w.y) - cameraPosition);
      vec2 flat2 = normalize(ray.xz + 1e-4) + wave * 0.12;
      float climb = max(0.02, -ray.y) / max(0.05, length(ray.xz)) * (1.0 + (grit - 0.5) * 0.5);
      vec3 mirror = vec3(0.0);
        ${mirrors(list)}
      surfLight += mirror * uLamp * (0.1 + 0.16 * uWet + 0.75 * pool) * (1.0 - kerb * 0.7) * smoothstep(0.9, 0.35, -ray.y);
      surfLight += glowing * (0.05 + 0.5 * dot(diffuseColor.rgb, vec3(0.6)) + 0.3 * pool * (0.75 + 2.2 * (wave.x + wave.y)) + 0.05 * grit) * uLamp;
    }`;

  const moonGround = (list, spot) => `
    {
      ${NOISE}
      vec3 g = mix(vec3(0.115, 0.113, 0.11), vec3(0.235, 0.23, 0.222), clamp(big * 0.7 + fine * 0.35 + (mix2 - 0.5) * 0.4, 0.0, 1.0));
      /* Craters of three sizes, one in each square that has one. */
      vec3 dig = vec3(0.0);
      for (int l = 0; l < 3; l++) {
        float s = l == 0 ? 7.3 : l == 1 ? 2.7 : 0.95;
        vec2 q = w / s + float(l) * 5.3, cell = floor(q);
        float h1 = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), h2 = fract(h1 * 91.7), h3 = fract(h1 * 517.3);
        if (h3 < 0.35) continue;
        float rad = 0.12 + 0.2 * h2;
        vec2 to = fract(q) - vec2(0.36 + 0.28 * h1, 0.36 + 0.28 * h3);
        float d = length(to) / rad + (grit - 0.5) * 0.16;
        vec2 dir = to / max(length(to), 1e-3);
        float bowl = smoothstep(1.0, 0.75, d) * d, rim = smoothstep(0.8, 1.0, d) * smoothstep(1.55, 1.05, d);
        dig.xz += dir * (bowl * 0.85 - rim * 0.5) * (l == 0 ? 0.8 : 1.0);
        g *= 1.0 - 0.22 * smoothstep(1.0, 0.5, d) + 0.24 * rim;
      }
      /* Footprints and wheel tracks where people work. */
      float path = (1.0 - smoothstep(0.7, 2.4, abs(w.x - 0.5 - sin(w.y * 0.23) * 0.9) + (mix2 - 0.5) * 2.0)) * (1.0 - smoothstep(15.0, 19.0, abs(w.y)));
      vec2 st = w * vec2(3.1, 2.3) + vec2(mix2 * 2.0, step(1.0, mod(w.x * 3.1, 2.0)) * 0.5), sf = (fract(st) - 0.5) * vec2(1.7, 1.0);
      float sole = path * smoothstep(0.3, 0.24, length(sf)) * step(0.42, fract(sin(dot(floor(st), vec2(12.9, 78.2))) * 43758.5));
      g *= 1.0 - 0.36 * sole * (0.6 + 0.4 * step(0.5, fract(sf.y * 9.0)));
      float turn = w.x + 2.2 - sin(w.y * 0.12) * 3.2, rut = (1.0 - smoothstep(0.13, 0.2, abs(abs(turn) - 0.79))) * smoothstep(0.35, 0.5, mix2 * 0.5 + big * 0.5);
      g *= 1.0 - 0.3 * rut * (0.55 + 0.45 * step(0.5, fract(w.y * 5.0)));
      /* Burnt by the engine, with a painted ring around it. */
      float at = length(w - vec2(${spot.map(glsl).join(', ')}));
      g *= 1.0 - 0.6 * smoothstep(3.4, 0.4, at + (mix2 - 0.5) * 2.2);
      g = mix(g, vec3(0.75, 0.24, 0.03), (1.0 - smoothstep(0.06, 0.1, abs(at - 3.6))) * smoothstep(0.35, 0.5, grit) * 0.8);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = 1.0;
      surfMetal = 0.0;
      slope = (slope * 0.8 + dig) * step(0.5, vRestN.y);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.13)}
      surfLight += diffuseColor.rgb * glowing * uLamp * 1.5;
    }`;

  const jungleGround = (list) => `
    {
      ${NOISE}
      vec3 soil = mix(vec3(0.05, 0.036, 0.02), vec3(0.115, 0.08, 0.045), fine * 0.7 + mix2 * 0.45);
      vec3 moss = mix(vec3(0.045, 0.075, 0.018), vec3(0.12, 0.17, 0.045), fine * 0.7 + grit * 0.4);
      vec3 earth = mix(soil, moss, smoothstep(0.38, 0.6, big * 0.5 + mix2 * 0.5 + (grit - 0.5) * 0.4));
      /* Fallen leaves. */
      vec2 lf = w * 5.3 + mix2 * 3.0, lc = floor(lf); float lh = fract(sin(dot(lc, vec2(127.1, 311.7))) * 43758.5);
      vec2 lp = fract(lf) - 0.5; float la = lh * 6.283; lp = mat2(cos(la), sin(la), -sin(la), cos(la)) * lp;
      float leaf = step(0.62, lh) * smoothstep(0.2, 0.15, length(lp * vec2(1.0, 2.3)));
      earth = mix(earth, mix(vec3(0.2, 0.1, 0.025), vec3(0.17, 0.19, 0.04), fract(lh * 7.7)), leaf * 0.85);
      /* An old paved way through the middle, half of it swallowed. */
      float side = abs(w.x - sin(w.y * 0.13) * 0.8), way = 1.0 - smoothstep(1.9, 2.7, side + (mix2 - 0.5) * 1.6);
      vec2 tile = w * vec2(0.95, 1.2) + vec2(step(1.0, mod(w.y * 1.2, 2.0)) * 0.5, 0.0) + (texture2D(uDetail, w * 0.2).rg - 0.5) * 0.16, f = abs(fract(tile) - 0.5), id = floor(tile);
      float h = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5), slab = way * step(0.2, h) * (1.0 - smoothstep(0.4, 0.45, max(f.x, f.y) + (grit - 0.5) * 0.08));
      vec3 stone = mix(vec3(0.13, 0.13, 0.105), vec3(0.24, 0.235, 0.19), fine * 0.5 + h * 0.5) * (1.0 - 0.45 * smoothstep(0.5, 0.65, mix2 * 0.6 + grit * 0.4));
      vec3 g = mix(earth, stone, slab);
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2, pool = smoothstep(0.66 - uWet * 0.1, 0.69 - uWet * 0.1, dip) * (1.0 - slab) * step(length(w), 40.0);
      g = mix(g * (1.0 - 0.3 * uWet * smoothstep(0.4, 0.7, dip)), vec3(0.2, 0.25, 0.18), pool);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(mix(0.95, 0.8, slab), 0.06, pool);
      surfMetal = pool * 0.85;
      vec2 wave = texture2D(uDetail, w * 0.22 + uTime * vec2(0.021, 0.013)).ba + texture2D(uDetail, w * 0.31 - uTime * vec2(0.017, 0.024)).ba - 1.0;
      slope = mix(slope * mix(1.2, 0.7, slab) * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * 0.06, pool);
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.16)}
      surfLight += (diffuseColor.rgb + pool * 0.05) * glowing * uLamp * (0.9 + 0.1 * sin(uTime * 11.0) * sin(uTime * 7.3));
    }`;

  /* ================= light ================= */

  /* Always night: after the rain, a pink haze, then a downpour. */
  const CITY = CS.moods({
    day: { fog: C(0.052, 0.04, 0.094), thick: 0.013, low: 0.026, lie: 0.5, drift: 0.7, glow: C(0.42, 0.1, 0.34), sky: C(0.012, 0.012, 0.034), sunAt: [-0.35, 0.52, -0.7], sun: C(0.62, 0.62, 1), power: 1.25, top: C(0.3, 0.26, 0.58), under: C(0.3, 0.13, 0.24), fill: 1.65, env: 0.5, wet: 0.55, torch: 0.25, rain: 0, motes: 0, lamp: 1 },
    dusk: { fog: C(0.115, 0.035, 0.1), thick: 0.016, low: 0.03, lie: 0.5, drift: 0.8, glow: C(0.75, 0.16, 0.3), sky: C(0.03, 0.01, 0.05), sunAt: [0.5, 0.45, -0.75], sun: C(1, 0.55, 0.85), power: 1.2, top: C(0.46, 0.2, 0.5), under: C(0.16, 0.15, 0.34), fill: 1.55, env: 0.48, wet: 0.7, torch: 0.25, rain: 0.3, motes: 0, lamp: 1 },
    storm: { fog: C(0.018, 0.04, 0.06), thick: 0.019, low: 0.036, lie: 0.5, drift: 0.8, glow: C(0.06, 0.26, 0.36), sky: C(0.006, 0.014, 0.024), sunAt: [-0.4, 0.6, -0.6], sun: C(0.5, 0.85, 1), power: 0.9, top: C(0.14, 0.3, 0.46), under: C(0.26, 0.1, 0.26), fill: 1.4, env: 0.42, wet: 1, torch: 0.8, rain: 1, motes: 0, lamp: 1 },
  });
  /* No air, so no haze: a hard sun, a low sun, then only the light of the Earth. */
  const EARTH = [-0.46, 0.4, -0.79], SPACE = CS.moods({
    day: { fog: C(0.012, 0.012, 0.014), thick: 0.0018, low: 0.001, lie: 0.5, drift: 0.2, glow: C(0.03, 0.03, 0.034), sky: C(0.0012, 0.0014, 0.003), sunAt: [0.62, 0.55, -0.42], sun: C(1, 0.97, 0.92), power: 4.4, top: C(0.17, 0.19, 0.25), under: C(0.27, 0.26, 0.25), fill: 0.95, env: 0.3, wet: 0, torch: 0, rain: 0, motes: 0.18, moon: 1, lamp: 0.35 },
    dusk: { fog: C(0.011, 0.01, 0.013), thick: 0.0018, low: 0.001, lie: 0.5, drift: 0.2, glow: C(0.04, 0.03, 0.022), sky: C(0.0012, 0.0012, 0.003), sunAt: [0.72, 0.2, -0.6], sun: C(1, 0.8, 0.56), power: 4.2, top: C(0.15, 0.17, 0.27), under: C(0.22, 0.17, 0.13), fill: 0.95, env: 0.26, wet: 0, torch: 0, rain: 0, motes: 0.25, moon: 1, lamp: 0.8 },
    storm: { fog: C(0.004, 0.006, 0.011), thick: 0.003, low: 0.001, lie: 0.5, drift: 0.2, glow: C(0.012, 0.02, 0.036), sky: C(0.001, 0.0016, 0.004), sunAt: EARTH, sun: C(0.42, 0.62, 1), power: 1.15, top: C(0.1, 0.16, 0.28), under: C(0.07, 0.08, 0.1), fill: 0.85, env: 0.16, wet: 0, torch: 0.7, rain: 0, motes: 0.2, moon: 0, lamp: 1.1 },
  });
  /* Green light, a golden evening full of fireflies, then rain in the dark. */
  const GREEN = CS.moods({
    day: { fog: C(0.23, 0.31, 0.19), thick: 0.013, low: 0.034, lie: 0.5, drift: 0.85, glow: C(0.85, 0.86, 0.5), sky: C(0.14, 0.24, 0.22), sunAt: [0.42, 0.66, -0.62], sun: C(1, 0.94, 0.7), power: 3.1, top: C(0.42, 0.56, 0.44), under: C(0.17, 0.16, 0.08), fill: 0.95, env: 0.42, wet: 0.3, torch: 0, rain: 0, motes: 0.7, lamp: 0.35 },
    dusk: { fog: C(0.2, 0.15, 0.065), thick: 0.015, low: 0.036, lie: 0.5, drift: 0.85, glow: C(1.0, 0.52, 0.16), sky: C(0.07, 0.075, 0.07), sunAt: [-0.42, 0.22, -0.88], sun: C(1, 0.6, 0.26), power: 3.2, top: C(0.32, 0.36, 0.36), under: C(0.2, 0.14, 0.06), fill: 0.95, env: 0.36, wet: 0.3, torch: 0, rain: 0, motes: 1.4, lamp: 0.8 },
    storm: { fog: C(0.017, 0.034, 0.028), thick: 0.019, low: 0.042, lie: 0.5, drift: 0.8, glow: C(0.045, 0.1, 0.08), sky: C(0.006, 0.014, 0.014), sunAt: [-0.3, 0.7, 0.4], sun: C(0.5, 0.8, 0.85), power: 0.8, top: C(0.14, 0.26, 0.26), under: C(0.06, 0.07, 0.05), fill: 0.85, env: 0.2, wet: 1, torch: 0.9, rain: 0.85, motes: 0, lamp: 1.1 },
  });

  /* ================= what goes around the edge ================= */

  /* Walks along all four sides. fn(place, u0, u1, side, open) with place(u, y, out) in world space. */
  function sides(half, step, gaps, fn) {
    const n = Math.round((half * 2) / step), gap = (half * 2) / n;
    for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
      const u0 = -half + i * gap, mid = (u0 + gap / 2) * (side ? -1 : 1), place = (u, y, out) => { const a = [u, half + out], b = [[a[0], -a[1]], [a[1], a[0]], [-a[0], a[1]], [-a[1], -a[0]]][side]; return [b[0], y, b[1]]; };
      fn(place, u0, u0 + gap, side, side % 2 === 0 && gaps.some((g) => Math.abs(mid - g.x) < g.wide), i);
    }
  }
  const turned = (side) => [0, side % 2 ? Math.PI / 2 : 0, 0];

  const cityEdge = (k, half, r) => sides(half, 2.75, [{ x: 0, wide: 4.4 }], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, c = side % 2 ? 'blue' : 'pink';
    if (open) { k.place({ at: place(mid, 0, 0.6), rot: turned(side) }, () => { k.box(2.5, 0.8, 0.34, { at: [0, 0.42, 0], bevel: 0.05, color: '#3a3d45', rough: 0.8 }); for (let q = 0; q < 5; q++) k.slab([[-0.22, -0.12], [0.02, -0.12], [0.22, 0.12], [-0.02, 0.12]], 0.02, { at: [-1 + q * 0.5, 0.55, side ? -0.18 : 0.18], bevel: 0.003, ...light(q % 2 ? 'amber' : 'red', 1.1) }); }); return; }
    k.place({ at: place(mid, 0, 0.55), rot: turned(side) }, () => { k.box(b - a, 0.5, 0.4, { at: [0, 0.25, 0], bevel: 0.05, color: '#2e3138', rough: 0.8, dim: 0.85 + r() * 0.3 }); for (const y of [0.95, 1.45, 1.95]) k.box(b - a - 0.1, 0.028, 0.028, { at: [0, y, 0], bevel: 0.008, ...light(c, r() < 0.12 ? 0.1 : 1.9) }); });
    k.place({ at: place(a, 0, 0.55), rot: turned(side) }, () => { k.box(0.14, 2.3, 0.16, { at: [0, 1.15, 0], bevel: 0.03, color: '#1c1e23', rough: 0.5, metal: 0.5 }); k.box(0.1, 0.06, 0.12, { at: [0, 2.33, 0], bevel: 0.02, ...light(c, 2.6) }); });
  });
  const moonEdge = (k, half, r) => sides(half, 3.28, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, off = r() < 0.14;
    k.place({ at: place(a, 0, 0.5), rot: turned(side) }, () => { k.can(0.3, 0.24, 0.12, { at: [0, 0.06, 0], seg: 10, ...IRON }); k.box(0.2, 1.7, 0.2, { at: [0, 0.9, 0], bevel: 0.05, ...WHITE }); k.box(0.21, 0.22, 0.21, { at: [0, 1.35, 0], bevel: 0.05, ...ORANGE }); k.ball([0.1, 0.09, 0.1], { at: [0, 1.82, 0], ...light('blue', 2.6), seg: 10, rows: 6 }); });
    if (!off) k.place({ at: place(mid, 0, 0.5), rot: turned(side) }, () => { for (const y of [0.45, 0.9, 1.6]) k.box(b - a - 0.2, 0.018, 0.018, { at: [0, y, 0], bevel: 0.005, ...light('blue', 1.7) }); });
  });
  const jungleEdge = (k, half, r) => sides(half, 1.64, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, h = 0.7 + r() * r() * 2.1;
    k.place({ at: place(mid, 0, 0.6), rot: [0, turned(side)[1] + (side === 0 ? 0 : side === 2 ? Math.PI : side === 1 ? Math.PI : 0), 0] }, () => {
      k.block(b - a, h - 0.05, 0.5, { at: [0, h / 2, -0.12], color: '#42463b', rough: 1 });
      k.place({ at: [0, 0, 0.18] }, () => stones(k, b - a, h, r, 0.42, 0.7, true));
      k.box(b - a, 0.1, 0.66, { at: [0, h, -0.08], bevel: 0.03, color: r() < 0.6 ? MOSS : STONE[1], rough: 1 });
      if (i % 3 === 0) vine(k, (r() - 0.5) * 0.8, h + 0.05, 0.2, h * 0.85, r);
    });
    if (r() < 0.55) k.place({ at: place(mid + r(), 0, 1.5 + r() * 0.8), rot: [0, r() * 6, 0] }, () => MAKE.fern(k, { far: true }, r));
  });

  /* ================= beyond the edge ================= */

  /* Lit boards with words on them. All of them share one picture. */
  const WORDS = [['NOODLES', 'red'], ['LAST DRINK', 'pink'], ['ARCADE', 'green'], ['KARAOKE', 'violet'], ['HOTEL', 'blue'], ['OPEN 24 H', 'amber'], ['ROBOT REPAIR', 'blue'], ['NO WAY OUT', 'red']];
  function boards(w, list) {
    const tex = CS.drawTexture(1024, 1024, (g) => {
      g.fillStyle = '#07070c'; g.fillRect(0, 0, 1024, 1024);
      WORDS.forEach(([text, c], i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 256, col = NEON[c];
        g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip();
        g.strokeStyle = col; g.shadowColor = col; g.lineWidth = 9; g.shadowBlur = 30; g.strokeRect(x + 24, y + 40, 464, 176);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowBlur = 36;
        let size = 96; do { g.font = `800 ${size}px Archivo, Arial, sans-serif`; size -= 4; } while (g.measureText(text).width > 410);
        for (let q = 0; q < 3; q++) g.fillText(text, x + 256, y + 132);
        g.lineWidth = 3; g.strokeText(text, x + 256, y + 132);
        g.restore();
      });
    });
    const pos = [], uv = [], idx = [];
    for (const { at: [x, y, z], turn, wide, n } of list) {
      const b = pos.length / 3, h = wide / 2, c = Math.cos(turn), s = Math.sin(turn), u = (n % 2) / 2, v = 1 - Math.floor(n / 2) / 4;
      for (const [q, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + (q * wide * c) / 2, y + (e * h) / 2, z - (q * wide * s) / 2); uv.push(u + (q > 0 ? 0.5 : 0), v - (e > 0 ? 0 : 0.25)); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new T.Mesh(g, CS.fogged(new T.MeshBasicMaterial({ map: tex, color: new T.Color().setRGB(1.7, 1.7, 1.7) })));
    w.group.add(m);
  }

  function outsideCity(w, far, r) {
    /* Towers with lights in some of their windows. */
    const tex = CS.drawTexture(256, 256, (g) => {
      g.fillStyle = '#0b0b14'; g.fillRect(0, 0, 256, 256);
      const q = CS.random(12), LIT = ['#ffcf8a', '#ffe3b8', '#8fd6ff', '#ff9ad0', '#c6b2ff'];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const on = q() < 0.42; g.globalAlpha = on ? 0.35 + q() * 0.65 : 1; g.fillStyle = on ? LIT[Math.floor(q() * q() * 5)] : '#12131f'; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 17); g.globalAlpha = 1; }
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    const pos = [], uv = [], idx = [], col = [], signs = [];
    const tower = (x, z, wide, deep, tall, n) => {
      const u0 = Math.floor(r() * 8) / 8, v0 = Math.floor(r() * 8) / 8, tone = 0.55 + r() * 0.6;
      [[0, 1, wide, deep], [1, 0, deep, wide], [0, -1, wide, deep], [-1, 0, deep, wide]].forEach(([nx, nz, a, b]) => {
        const c = pos.length / 3;
        for (const [q, e] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x + (nx * b) / 2 + (nz * q * a) / 2, e * tall, z + (nz * b) / 2 - (nx * q * a) / 2); uv.push(u0 + (q > 0 ? Math.round(a / 1.9) / 8 : 0), v0 + (e * Math.round(tall / 2.2)) / 8); col.push(tone, tone, tone); }
        idx.push(c, c + 1, c + 2, c, c + 2, c + 3);
      });
      const c = ['pink', 'blue', 'violet', 'amber', 'green', 'red'][n % 6];
      k0.box(wide + 0.3, 0.5, deep + 0.3, { at: [x, tall + 0.2, z], bevel: 0.05, color: '#14151c', rough: 0.9 });
      if (n % 2) k0.box(wide + 0.36, 0.12, deep + 0.36, { at: [x, tall + 0.3, z], bevel: 0.03, ...light(c, 1.8) });
      if (n % 3 === 0) for (const s of [1, -1]) k0.box(0.14, tall * 0.7, 0.14, { at: [x + (s * wide) / 2, tall * 0.6, z + (z < 0 ? deep / 2 : -deep / 2)], bevel: 0.03, ...light(c, 1.8) });
      if (n % 4 === 1) { k0.can(0.08, 0.04, 5, { at: [x, tall + 2.7, z], seg: 5, color: '#22242c' }); k0.ball(0.2, { at: [x, tall + 5.2, z], ...light('red', 3.4), seg: 7, rows: 5 }); }
      if (n < 14 && n % 4 === 2) { const front = Math.abs(x) > Math.abs(z); signs.push({ at: front ? [x - Math.sign(x) * (wide / 2 + 0.9), 5.5 + r() * 3, z * 0.9] : [x * 0.86, 5.5 + r() * 3, z - Math.sign(z) * (deep / 2 + 0.9)], turn: front ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : z > 0 ? Math.PI : 0, wide: Math.min(5.4, (front ? deep : wide) * 0.68), n: n % 8 }); }
    }, k0 = far;
    let n = 0;
    /* A first row close by, then taller ones behind. */
    for (const [d, gap, lo, hi] of [[24.5, 9.5, 8, 17], [38, 13, 18, 34], [58, 19, 30, 58]]) for (let side = 0; side < 4; side++) for (let u = -d; u < d - 1; u += gap) {
      const along = u + gap / 2, [x, z] = [[along, -d], [d, along], [-along, d], [-d, -along]][side], wide = gap * (0.72 + r() * 0.18), deep = gap * (0.6 + r() * 0.25);
      if (side % 2 === 0 && Math.abs(x) < 6 + wide / 2) continue;
      tower(x, z, side % 2 ? deep : wide, side % 2 ? wide : deep, lo + r() * (hi - lo), n++);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    w.group.add(new T.Mesh(g, CS.fogged(new T.MeshBasicMaterial({ map: tex, vertexColors: true }))));
    /* The street goes on: parked cars, lights over the road, and a railway across it. */
    for (const p of [{ kind: 'car', x: -2.6, z: -22, rot: 0.1, color: 'blue' }, { kind: 'car', x: 2.7, z: -28, rot: 3.1, color: 'taxi' }, { kind: 'van', x: -2.8, z: -35, rot: 0 }, { kind: 'car', x: 2.4, z: 22.5, rot: 3.0, color: 'white' }, { kind: 'streetlight', x: -4.7, z: -24, rot: -Math.PI / 2, color: 'blue' }, { kind: 'streetlight', x: 4.7, z: -31, rot: Math.PI / 2, color: 'pink' }, { kind: 'streetlight', x: -4.7, z: -38, rot: -Math.PI / 2, color: 'violet' }]) CS.addProp(far, p);
    k0.box(120, 0.9, 3.4, { at: [0, 9.2, -44], bevel: 0.1, color: '#23252e', rough: 0.8 });
    for (const x of [-26, -8, 8, 26]) k0.box(1.3, 9, 1.6, { at: [x, 4.5, -44], bevel: 0.1, color: '#23252e', rough: 0.8 });
    k0.box(120, 0.1, 0.1, { at: [0, 9.7, -42.3], bevel: 0.03, ...light('blue', 1.7) });
    for (let i = 0; i < 9; i++) CS.addWire(far, [-20 + i * 0.6, 8 + (i % 3), -19 - i * 3], [20 - i * 0.7, 9 - (i % 2), -20 - i * 3], 1.6, 0.02);
    /* Words over the doors, and on some of the towers. */
    for (const p of w.map.props) if (p.kind === 'bar') signs.push({ at: world(p, -0.55, 2.56, 2.09), turn: p.rot, wide: 2.0, n: p.look });
    signs.push({ at: [0, 6.6, -19.5], turn: 0, wide: 7.6, n: 7 }, { at: [0, 7.2, 21], turn: Math.PI, wide: 7, n: 4 });
    for (const s of [1, -1]) for (const z of [-19.6, 21.1]) k0.box(0.2, 7.6, 0.2, { at: [s * 3.9, 3.8, z], bevel: 0.03, color: '#1d1f27', rough: 0.6, metal: 0.5 });
    boards(w, signs);

    /* A globe of light turning above the plinth. */
    const spot = w.map.props.find((p) => p.kind === 'holo'), wire = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(0.62, 2)), new T.LineBasicMaterial({ color: new T.Color().setRGB(0.35, 1.3, 1.9), transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    const ring = new T.Mesh(new T.TorusGeometry(0.92, 0.012, 5, 48), new T.MeshBasicMaterial({ color: new T.Color().setRGB(1.9, 0.35, 1.2), transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    /* A map that somebody made has no plinth. */
    if (spot) { wire.position.set(spot.x, 1.72, spot.z); ring.position.copy(wire.position); ring.rotation.x = 1.3; w.group.add(wire, ring); }
    w.glowLamps([
      ...w.map.props.filter((p) => p.kind === 'streetlight').map((p) => [...world(p, 0, 4.15, -0.9), 3, NEON[p.color]]),
      ...w.map.props.filter((p) => p.kind === 'bar').map((p) => [...world(p, 1.4, 1.9, 2.6), 3.4, NEON[SHADE[p.look][2]]]),
      ...(spot ? [[spot.x, 1.7, spot.z, 2.6, '#3aa8ff']] : []),
    ]);
    /* Traffic in the air. */
    const cars = Array.from({ length: 12 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: w.haloTex, color: i % 2 ? '#ff4a3a' : '#dff0ff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(0.9 + (i % 3) * 0.3); w.group.add(s); return { s, v: 7 + (i % 5) * 2.2, y: 15 + ((i * 7) % 5) * 2.7, z: -26 - ((i * 5) % 7) * 6, off: i * 17.3, way: i % 2 ? 1 : -1 }; });
    w.tick = (dt, t) => {
      wire.rotation.y = t * 0.5; ring.rotation.z = -t * 0.8; wire.material.opacity = 0.4 + Math.sin(t * 13) * 0.04 + (Math.sin(t * 2.1) > 0.985 ? -0.3 : 0);
      for (const c of cars) c.s.position.set(c.way * ((((t * c.v + c.off) % 140) + 140) % 140 - 70), c.y + Math.sin(t * 0.4 + c.off) * 0.5, c.z);
    };
  }

  function outsideMoon(w, far, r) {
    /* Grey mountains with a hard edge against the stars. */
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + r() * 0.3 + ring * 0.2, d = ring ? 105 + r() * 30 : 48 + r() * 20, s = ring ? 26 + r() * 22 : 8 + r() * 10; far.place({ at: [Math.sin(a) * d, -1.5, Math.cos(a) * d], scale: [s, s * (0.3 + r() * 0.36), s] }, () => boulder(far, 1.25, 1, ring ? '#66645f' : '#73716c', r, 17)); }
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 20 + r() * r() * 34; far.place({ at: [Math.sin(a) * d * 1.05, -0.1, Math.cos(a) * d * 1.05], scale: 0.35 + r() * r() * 2.4 }, () => boulder(far, 1, 0.85, '#6f6d69', r, 10)); }
    /* Glass domes with green inside. */
    for (const [x, z, s] of [[-27, -30, 7.5], [-39, -19, 5], [30, 22, 6.5]]) {
      far.place({ at: [x, 0, z], scale: s }, () => { far.can(1.05, 1.02, 0.16, { at: [0, 0.08, 0], seg: 26, ...WHITE }); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, pts = []; for (let q = 0; q <= 10; q++) { const b = (q / 10) * Math.PI; pts.push([Math.cos(b) * Math.sin(a), Math.sin(b) * 0.9 + 0.1, Math.cos(b) * Math.cos(a)]); } far.tube(pts, 0.012, { ...WHITE, seg: 4 }); } for (const y of [0.45, 0.75]) far.loft([[0.1 + y * 0.9, Math.sqrt(1 - y * y), Math.sqrt(1 - y * y)], [0.12 + y * 0.9, Math.sqrt(1 - y * y), Math.sqrt(1 - y * y)]], { seg: 26, open: true, ...WHITE }); leaves(far, [0, 0.35, 0], [0.7, 0.3, 0.7], 90, 0.28, LEAF, r, { glow: 0.5 }); });
      const dome = new T.Mesh(new T.SphereGeometry(s, 24, 12, 0, 6.283, 0, 1.57), new T.MeshStandardMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.2, depthWrite: false, fog: false }));
      dome.position.set(x, s * 0.1, z); dome.scale.y = 0.9; w.group.add(dome);
    }
    /* A rocket on its tower, ready to leave without you. */
    far.place({ at: [17, 0, -42], scale: 1.25 }, () => {
      far.loft([[1.2, 1.5, 1.5], [2, 1.7, 1.7], [13, 1.7, 1.7], [16, 1.35, 1.35], [18.6, 0.6, 0.6], [19.6, 0.06, 0.06]], { seg: 22, ...WHITE });
      for (const y of [4.4, 9.2]) far.loft([[y, 1.72, 1.72], [y + 0.9, 1.72, 1.72]], { seg: 22, open: true, ...ORANGE });
      for (let i = 0; i < 3; i++) far.can(0.24, 0.24, 0.12, { at: [0, 11 + i * 1.1, 1.66], rot: [Math.PI / 2, 0, 0], seg: 14, ...WARM });
      for (let i = 0; i < 4; i++) far.place({ rot: [0, (i * Math.PI) / 2 + 0.78, 0] }, () => { far.slab([[1.5, 4.6], [3.3, 1.6], [3.3, 0], [1.5, 1.4]], 0.16, { bevel: 0.03, ...ORANGE }); });
      far.loft([[0.2, 1.1, 1.1], [1.3, 0.7, 0.7]], { seg: 18, open: 'bottom', ...IRON });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) far.tube([[4.2 + a * 0.8, 0, b * 0.8], [4.2 + a * 0.8, 17, b * 0.8]], 0.09, { ...ORANGE, seg: 4 });
      for (let y = 0; y < 17; y += 1.7) for (const s of [1, -1]) { far.tube([[3.4, y, s * 0.8], [5, y + 1.7, s * 0.8]], 0.05, { ...IRON, seg: 4 }); far.tube([[4.2 + s * 0.8, y, -0.8], [4.2 + s * 0.8, y + 1.7, 0.8]], 0.05, { ...IRON, seg: 4 }); }
      for (const y of [7, 13]) far.box(2.0, 0.3, 0.7, { at: [2.6, y, 0], bevel: 0.05, ...IRON });
      far.ball(0.22, { at: [4.2, 17.4, 0], ...light('red', 3.4), seg: 8, rows: 5 });
    });
    /* More of the base. */
    for (const p of [{ kind: 'hab', x: -13, z: -24, rot: 0.4, look: 2 }, { kind: 'hab', x: 24, z: -12, rot: -0.7, look: 0 }, { kind: 'hab', x: -24, z: 6, rot: 1.2, look: 1 }, { kind: 'rover', x: 4, z: -22, rot: 0.6 }, { kind: 'tank', x: -20.5, z: -10 }, { kind: 'tank', x: -20.5, z: -7.6 }, { kind: 'lander', x: -8, z: 27, rot: 0.3 }, { kind: 'mast', x: 9, z: -21, look: 1 }, { kind: 'mast', x: -7, z: -20, look: 0 }]) CS.addProp(far, { rot: 0, ...p });
    for (let i = 0; i < 6; i++) CS.addProp(far, { kind: 'solar', x: 22 + (i % 2) * 4.4, z: 2 + Math.floor(i / 2) * 2.7, rot: 0.1, size: 1.1 });
    w.glowLamps([
      ...w.map.props.filter((p) => p.kind === 'mast').map((p) => (p.look ? [p.x, 4.6, p.z, 1.2, '#ff4a34'] : [p.x, 4.6, p.z + 0.15, 3, '#bfe0ff'])),
      ...w.map.props.filter((p) => p.kind === 'hab').map((p) => [...world(p, 0, 1.5, 3.7), 2.2, '#ffb45e']),
      [22.25, 21.8, -42, 4, '#ff4a34'],
    ]);
  }

  function outsideJungle(w, far, r) {
    /* The great temple, seen over the trees from everywhere. */
    far.place({ at: [-15, 0, -47], rot: [0, 0.16, 0] }, () => {
      for (let i = 0; i < 8; i++) { const s = 27 - i * 3.1, y = i * 2.4; far.box(s, 2.4, s, { at: [0, y + 1.2, 0], bevel: 0.25, taper: [0.985, 0.985], color: STONE[i % 4], rough: 1, dim: 0.8 + (i % 3) * 0.1 }); far.box(s + 0.3, 0.35, s + 0.3, { at: [0, y + 2.3, 0], bevel: 0.1, color: i % 2 ? MOSS : '#5c6a40', rough: 1 }); }
      far.box(5.6, 1, 26, { at: [0, 9.2, 7.2], rot: [0.99, 0, 0], bevel: 0.1, color: '#7f7c6c', rough: 1 });
      far.box(5, 4, 5, { at: [0, 21, 0], bevel: 0.2, color: '#74766a', rough: 1 }); far.box(1.7, 2.7, 0.2, { at: [0, 20.4, 2.5], bevel: 0.03, ...light('#5dffb0', 1.3) }); far.box(5.8, 0.9, 5.8, { at: [0, 23.4, 0], bevel: 0.2, color: '#5c6a40', rough: 1 });
    });
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * 6.283 + r() * 0.12, d = 20.5 + r() * r() * 26, x = Math.sin(a) * d * 1.08, z = Math.cos(a) * d * 1.08;
      if (Math.abs(x) < 4.4 && z < 0) continue;
      CS.addProp(far, { kind: 'bigtree', x, z, far: true, rot: r() * 6, size: 0.9 + r() * 0.6, look: i });
    }
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = 18.6 + r() * r() * 14; CS.addProp(far, { kind: 'fern', x: Math.sin(a) * d * 1.12, z: Math.cos(a) * d * 1.12, far: true, rot: r() * 6, size: 0.9 + r() * 0.9, look: i }); }
    for (const p of [{ kind: 'pillar', x: -3, z: -20.5, look: 1, color: 'moss' }, { kind: 'pillar', x: 3.2, z: -20.8, look: 2, color: 'moss' }, { kind: 'pillar', x: -3.1, z: -25.5, look: 3, color: 'moss' }, { kind: 'pillar', x: 3.3, z: -25.7, look: 5, color: 'moss' }, { kind: 'idol', x: 6.4, z: -21, rot: -0.3, look: 0, size: 1.8 }, { kind: 'idol', x: -6.6, z: -21.5, rot: 0.3, look: 1, size: 1.8 }, { kind: 'torch', x: -2, z: -18.6 }, { kind: 'torch', x: 2.2, z: -18.6 }]) CS.addProp(far, { rot: 0, ...p });
    const fire = '#ff9a3c';
    w.glowLamps([...w.map.props.filter((p) => p.kind === 'torch').map((p) => [p.x, 1.9, p.z, 2.6, fire]), [-2, 1.9, -18.6, 2.4, fire], [2.2, 1.9, -18.6, 2.4, fire], ...w.map.props.filter((p) => p.kind === 'shrine').map((p) => [...world(p, -0.45, 1, 2.3), 2.4, '#5dffb0']), ...w.map.props.filter((p) => p.kind === 'mushroom').map((p) => [p.x, 0.5, p.z, 1.8, '#5dffd0'])]);
    w.flicker = true;
  }

  /* ================= all together ================= */

  const spots = (map, q, list) => (q.shadow < 1024 ? list.slice(0, 9) : list);
  /* For the places in places2.js. */
  Object.assign(CS.yard, { NEON, light, world, pools, mirrors, NOISE, glsl, sides, turned, leaves, boulder, stones, vine, spots, C });
  Object.assign(CS.looks, {
    neon: {
      moods: CITY, soil: [0.1, 0.1, 0.13], steps: ['step1', 'step2'], grass: 0, falls: ['rain'], level: () => 0, bare: () => true, edge: cityEdge, outside: outsideCity,
      ground: (map, q) => (q.shadow >= 2048 ? '\n#define RIPPLES\n' : '') + cityGround(spots(map, q, [
        ...map.props.filter((p) => p.kind === 'streetlight').map((p) => { const [x, , z] = world(p, 0, 0, -0.9); return [x, z, NEON[p.color], 1, 4.2]; }),
        ...map.props.filter((p) => p.kind === 'bar').map((p) => { const [x, , z] = world(p, 1.2, 0, 2.7); return [x, z, p.look % 2 ? '#ff7a6a' : '#ff9a4a', 0.9, 1.4]; }),
        ...map.props.filter((p) => p.kind === 'holo').map((p) => [p.x, p.z, '#2aa0ff', 0.7, 1.7]), ...map.props.filter((p) => p.kind === 'kiosk').map((p) => { const [x, , z] = world(p, 0, 0, 1.5); return [x, z, p.look ? '#6ab8ff' : '#ff8a4a', 0.8, 1.6]; }),
        [-13, 4, '#9ad8ff', 0.6, 1.2], [5.5, -12.8, '#8affc8', 0.5, 1.2], [0, -19.5, '#ff3a2a', 0.3, 6.4], [0, 21, '#25c4ff', 0.3, 7],
      ])),
      bulbs: (map) => map.props.filter((p) => p.kind === 'streetlight').slice(0, 3).map((p) => ({ at: world(p, 0, 3.9, -0.9), color: NEON[p.color], power: 30, far: 13 })),
    },
    moon: {
      moods: SPACE, soil: [0.24, 0.235, 0.23], steps: ['sand1', 'sand2'], grass: 0, falls: ['motes'], bare: () => true, edge: moonEdge, outside: outsideMoon, space: EARTH,
      level: (x) => 1.4 + 0.8 * Math.sin(x * 0.13), mist: 0,
      ground: (map, q) => { const l = map.props.find((p) => p.kind === 'lander'); return moonGround(spots(map, q, [...map.props.filter((p) => p.kind === 'mast' && !p.look).map((p) => [p.x, p.z + 0.8, '#bcd8ff', 1.2]), ...map.props.filter((p) => p.kind === 'hab').map((p) => { const [x, , z] = world(p, 0, 0, 4.2); return [x, z, '#ffb060', 1.2]; }), ...map.props.filter((p) => p.kind === 'pad').map((p) => [p.x, p.z, '#3dffa2', 0.35])]), l ? [l.x, l.z] : [40, 40]); },
      bulbs: (map) => map.props.filter((p) => p.kind === 'mast' && !p.look).slice(0, 2).map((p) => ({ at: [p.x, 4.4, p.z + 0.4], color: '#cfe2ff', power: 26, far: 14 })),
    },
    jungle: {
      moods: GREEN, soil: [0.13, 0.1, 0.06], steps: ['step1', 'step2'], grass: 1.5, falls: ['rain', 'motes'], edge: jungleEdge, outside: outsideJungle, hues: ['#5f8a3a', '#4b7530', '#77943f', '#3d6430', '#8a9a46'],
      level: (x) => 0.5 + clamp((Math.abs(x) - 5) / 10, 0, 1),
      bare: (x, z) => Math.abs(x - Math.sin(z * 0.13) * 0.8) < 2.3,
      ground: (map, q) => jungleGround(spots(map, q, [...map.props.filter((p) => p.kind === 'torch').map((p) => [p.x, p.z, '#ff8a2e', 2.4]), ...map.props.filter((p) => p.kind === 'shrine').map((p) => { const [x, , z] = world(p, -0.45, 0, 2.6); return [x, z, '#3dff9a', 1.3]; })])),
      bulbs: (map) => map.props.filter((p) => p.kind === 'torch').slice(0, 3).map((p) => ({ at: [p.x, 2.1, p.z], color: '#ff9a40', power: 22, far: 10, fire: true })),
    },
  });
})();
