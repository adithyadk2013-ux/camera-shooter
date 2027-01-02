/* Camera Shooter - what moves on every map: a lift, a hut with a door, boosters and a zip line.
   What stands still goes into the big model of the map. The platform and the door are pieces of their own,
   and follow the boxes in the rules.                                                                        */
(function () {
  const CS = window.CS, T = window.THREE, { MAKE } = CS.yard;
  const STEEL = { color: '#6a7074', rough: 0.48, metal: 0.85, wear: 0.5 }, DARK = { color: '#24282a', rough: 0.7, metal: 0.4, wear: 0.3 }, WARN = '#d9a321', INK = '#17181a';

  /* What a hut is made of, and the light on everything that moves, so that it fits in with the place. */
  const STYLE = {
    arena: { wall: '#7a4a34', rib: '#66402e', roof: '#5a5f60', door: '#8f9696', lamp: '#ffb04a', metal: 0.5, wear: 0.7 },
    station: { wall: '#6d3f31', rib: '#59342a', roof: '#dfe6ec', door: '#4e5b63', lamp: '#ffc470', metal: 0, wear: 0.2 },
    desert: { wall: '#b5905f', rib: '#8f6e45', roof: '#8a6b47', door: '#6e8a86', lamp: '#ffcf6a', metal: 0, wear: 0.15 },
    neon: { wall: '#2a2c38', rib: '#363a4a', roof: '#1f212b', door: '#3b4054', lamp: '#24d8ff', metal: 0.4, wear: 0.3 },
    moon: { wall: '#c9ced2', rib: '#a5abb0', roof: '#dfe3e6', door: '#e08a3a', lamp: '#6fdcff', metal: 0.3, wear: 0.15 },
    jungle: { wall: '#6f6245', rib: '#574c36', roof: '#5d6b3a', door: '#7d6a45', lamp: '#ffd36a', metal: 0, wear: 0.1 },
    ship: { wall: '#6b4a2c', rib: '#4f3620', roof: '#7a5533', door: '#7a2a22', lamp: '#ffb45e', metal: 0, wear: 0.15 },
    park: { wall: '#a83a44', rib: '#efe6cf', roof: '#7a2a3a', door: '#2c74a8', lamp: '#ffd23a', metal: 0, wear: 0.1 },
    volcano: { wall: '#5d5f63', rib: '#3a3b3f', roof: '#77797c', door: '#d2691e', lamp: '#ff8a2e', metal: 0.4, wear: 0.4 },
    castle: { wall: '#5f5f68', rib: '#46464f', roof: '#3f3a4a', door: '#5a3f28', lamp: '#b06aff', metal: 0, wear: 0.1 },
    candy: { wall: '#b0713a', rib: '#fff0f4', roof: '#ff9ac0', door: '#6a3a22', lamp: '#ff6aa8', metal: 0, wear: 0 },
    deep: { wall: '#3f6f7a', rib: '#2c525c', roof: '#587f86', door: '#d88a2a', lamp: '#5ff0ff', metal: 0.6, wear: 0.45 },
    mall: { wall: '#d9d4c8', rib: '#a7a294', roof: '#c6beb0', door: '#b03a4a', lamp: '#ffe2a6', metal: 0.1, wear: 0.05 },
    school: { wall: '#a4523a', rib: '#e6dcc4', roof: '#5a4a44', door: '#2f6a4a', lamp: '#ffd68a', metal: 0, wear: 0.15 },
    orbit: { wall: '#c4cad1', rib: '#8f98a3', roof: '#dde2e7', door: '#4f6fd0', lamp: '#8ab4ff', metal: 0.45, wear: 0.12 },
    bedroom: { wall: '#f2b632', rib: '#e0483c', roof: '#3f7fd8', door: '#4fae5a', lamp: '#ffe49a', metal: 0, wear: 0 },
    train: { wall: '#7a2a24', rib: '#c39a45', roof: '#2c3a35', door: '#2f5a48', lamp: '#ffc46a', metal: 0.3, wear: 0.3 },
    hospital: { wall: '#a9bfb6', rib: '#5f7a72', roof: '#d5ddd6', door: '#b0282a', lamp: '#9affc0', metal: 0.05, wear: 0.4 },
    stadium: { wall: '#f0f2f4', rib: '#2a62c8', roof: '#c8ced4', door: '#e0392f', lamp: '#ffffff', metal: 0.1, wear: 0.1 },
    den: { wall: '#6d4122', rib: '#3a2112', roof: '#7a4a28', door: '#a8713e', lamp: '#ffc27a', metal: 0, wear: 0.1 },
    house: { wall: '#7a2f3a', rib: '#e0ac3a', roof: '#4a2a1c', door: '#1f5f58', lamp: '#ffdf9a', metal: 0, wear: 0 },
    times: { wall: '#8a5f2e', rib: '#d8a84a', roof: '#3f4a52', door: '#2f5f6a', lamp: '#ffc24a', metal: 0.35, wear: 0.2 },
    museum: { wall: '#4a3a5a', rib: '#c39a45', roof: '#2f2a3c', door: '#7a2a34', lamp: '#8fb4ff', metal: 0, wear: 0.05 },
    mine: { wall: '#7a5230', rib: '#4f3520', roof: '#5f5a52', door: '#3f4f5a', lamp: '#ffb04a', metal: 0, wear: 0.4 },
    pixel: { wall: '#4f7fd8', rib: '#f4f0e0', roof: '#e0483c', door: '#f2b632', lamp: '#7affea', metal: 0, wear: 0 },
    islands: { wall: '#e6dcc6', rib: '#c9a85a', roof: '#4fa89a', door: '#8a5fc0', lamp: '#8affea', metal: 0, wear: 0.1 },
  };
  const now = () => STYLE[CS.theme] || STYLE.arena;
  CS.moverStyle = now;

  /* ---------- a lift: a mast with a rail, and a plate on the ground ---------- */
  MAKE.lift = (k, p) => {
    const up = p.up || 3, tall = up + 1.1, st = now();
    k.box(2.3, 0.05, 2.3, { at: [0, 0.012, 0], bevel: 0.01, ...DARK });
    for (let side = 0; side < 4; side++) k.place({ rot: [0, (side * Math.PI) / 2, 0] }, () => { for (let i = 0; i < 6; i++) k.slab([[-0.09, -0.05], [0.05, -0.05], [0.09, 0.05], [-0.05, 0.05]], 0.008, { at: [-0.85 + i * 0.34, 0.04, 1.08], rot: [-Math.PI / 2, 0, 0], bevel: 0.001, color: WARN, rough: 0.7 }); });
    for (const s of [1, -1]) { k.box(0.09, tall, 0.2, { at: [s * 0.2, tall / 2, -1.14], bevel: 0.015, ...STEEL }); k.box(0.03, tall - 0.2, 0.03, { at: [s * 0.2, tall / 2, -1.02], bevel: 0.005, color: '#b9bfc2', metal: 0.95, rough: 0.25 }); }
    const n = Math.round(tall / 0.55);
    for (let i = 0; i < n; i++) k.box(0.42, 0.035, 0.03, { at: [0, (i + 0.5) * (tall / n), -1.2], rot: [0, 0, i % 2 ? 0.7 : -0.7], bevel: 0.006, ...STEEL });
    k.box(0.56, 0.2, 0.34, { at: [0, tall + 0.06, -1.1], bevel: 0.03, color: WARN, rough: 0.5, wear: 0.35 });
    k.can(0.1, 0.1, 0.07, { at: [0, tall + 0.06, -0.93], rot: [Math.PI / 2, 0, 0], ...STEEL, seg: 14 });
    k.ball([0.06, 0.05, 0.06], { at: [0, tall + 0.2, -1.1], color: st.lamp, glow: 2.4, seg: 10, rows: 6 });
    /* Two arrows, so you know what it does. */
    for (const [y, d] of [[1.5, 1], [1.26, -1]]) k.slab([[-0.075, -0.05 * d], [0.075, -0.05 * d], [0, 0.07 * d]], 0.012, { at: [0, y, -1.03], bevel: 0.002, color: st.lamp, glow: 1.6 });
  };
  /* The platform. The top is at y = 0. */
  function deck(st) {
    const k = new CS.Sculpt();
    k.box(1.9, 0.13, 1.9, { at: [0, -0.095, 0], bevel: 0.02, ...STEEL });
    k.box(1.78, 0.03, 1.78, { at: [0, -0.015, 0], bevel: 0.008, color: '#3b4043', rough: 0.75, metal: 0.5, wear: 0.4 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.box(0.16, 0.012, 0.03, { at: [-0.7 + i * 0.28, 0.0, -0.7 + j * 0.28], rot: [0, (i + j) % 2 ? 0.8 : -0.8, 0], bevel: 0.003, color: '#6d7477', metal: 0.8, rough: 0.4 });
    for (let side = 0; side < 4; side++) k.place({ rot: [0, (side * Math.PI) / 2, 0] }, () => { k.box(1.92, 0.07, 0.03, { at: [0, -0.06, 0.95], bevel: 0.006, color: INK, rough: 0.6 }); for (let i = 0; i < 6; i++) k.slab([[-0.09, -0.034], [0.04, -0.034], [0.09, 0.034], [-0.04, 0.034]], 0.012, { at: [-0.8 + i * 0.32, -0.06, 0.962], bevel: 0.001, color: WARN, rough: 0.6 }); });
    for (const x of [1, -1]) for (const z of [1, -1]) k.ball([0.035, 0.02, 0.035], { at: [x * 0.86, 0.004, z * 0.86], color: st.lamp, glow: 2, seg: 8, rows: 5 });
    /* Two arms that hold on to the mast. */
    for (const s of [1, -1]) k.box(0.1, 0.12, 0.34, { at: [s * 0.2, -0.09, -1.0], bevel: 0.015, ...STEEL });
    return k;
  }

  /* ---------- for the map maker: two walls, a ramp and a platform ---------- */
  const skins = () => { const st = now(); return { wall: { color: st.wall, rough: 0.88, metal: st.metal, wear: st.wear }, rib: { color: st.rib, rough: 0.85, metal: st.metal, wear: st.wear }, top: { color: st.roof, rough: 0.85, metal: st.metal * 0.6, wear: st.wear * 0.6 }, st }; };
  const panel = (k, w, h, thick, r) => {
    const { wall, rib, top } = skins(), n = Math.max(2, Math.round(w / 0.42));
    k.box(w - 0.02, h - 0.1, thick * 0.72, { at: [0, h / 2 - 0.05, 0], bevel: 0.012, ...wall, dim: 0.92 + r() * 0.1 });
    for (const s of [1, -1]) {
      for (let i = 0; i <= n; i++) k.box(0.06, h - 0.1, thick * 0.16, { at: [-w / 2 + 0.04 + (i * (w - 0.08)) / n, h / 2 - 0.05, s * thick * 0.42], bevel: 0.01, ...rib });
      k.box(w, 0.14, thick * 0.2, { at: [0, 0.07, s * thick * 0.4], bevel: 0.015, ...DARK });
      if (h > 2) k.box(w, 0.1, thick * 0.18, { at: [0, h * 0.62, s * thick * 0.41], bevel: 0.012, ...rib });
    }
    for (const s of [1, -1]) k.box(0.14, h, thick, { at: [s * (w / 2 - 0.07), h / 2, 0], bevel: 0.018, ...STEEL });
    k.box(w, 0.1, thick, { at: [0, h - 0.05, 0], bevel: 0.018, ...top });
    /* In the dark places a line of light along the top. */
    if (['neon', 'moon', 'deep', 'orbit', 'hospital', 'museum', 'mine'].includes(CS.theme)) for (const s of [1, -1]) k.box(w - 0.34, 0.035, 0.03, { at: [0, h - 0.16, s * thick * 0.5], bevel: 0.006, color: skins().st.lamp, glow: 2.1 });
  };
  MAKE.board = (k, o, r) => panel(k, 4, 2.6, 0.3, r);
  MAKE.ledge = (k, o, r) => panel(k, 3, 1.05, 0.36, r);
  MAKE.ramp = (k, o, r) => {
    const { wall, rib, top, st } = skins(), n = 8, deep = 0.4, tall = 0.325, z0 = -1.6;
    for (let i = 0; i < n; i++) {
      const y = (i + 1) * tall, z = z0 + (i + 0.5) * deep;
      k.box(1.9, 0.07, deep + 0.03, { at: [0, y - 0.035, z], bevel: 0.012, ...top, dim: 0.9 + r() * 0.15 });
      k.box(1.8, tall, 0.03, { at: [0, y - tall / 2 - 0.02, z - deep / 2 + 0.02], bevel: 0.004, ...rib, dim: 0.8 });
      k.box(1.86, 0.035, 0.03, { at: [0, y - 0.02, z - deep / 2 - 0.012], bevel: 0.006, color: WARN, rough: 0.6, wear: 0.3 });
      for (const s of [1, -1]) k.box(0.05, y - 0.05, deep, { at: [s * 0.915, (y - 0.05) / 2, z], bevel: 0.004, ...wall });
    }
    k.box(1.88, n * tall - 0.05, 0.06, { at: [0, (n * tall - 0.05) / 2, 1.57], bevel: 0.01, ...wall });
    for (const s of [1, -1]) k.box(0.04, 0.04, 0.04, { at: [s * 0.8, 0.02, -1.62], bevel: 0.004, color: st.lamp, glow: 1.6 });
  };
  MAKE.deck = (k, o, r) => {
    const { rib, top, st } = skins();
    for (let i = 0; i < 8; i++) k.box(0.465, 0.09, 3.8, { at: [-1.662 + i * 0.475, 2.555, 0], bevel: 0.012, ...top, dim: 0.88 + r() * 0.2 });
    for (const s of [1, -1]) { k.box(3.84, 0.2, 0.09, { at: [0, 2.49, s * 1.875], bevel: 0.015, ...STEEL }); k.box(0.09, 0.2, 3.8, { at: [s * 1.875, 2.49, 0], bevel: 0.015, ...STEEL }); k.box(0.1, 0.12, 3.6, { at: [s * 0.7, 2.45, 0], bevel: 0.012, ...rib }); }
    for (const a of [1, -1]) for (const b of [1, -1]) {
      k.box(0.2, 2.42, 0.2, { at: [a * 1.72, 1.21, b * 1.72], bevel: 0.02, ...STEEL }); k.box(0.4, 0.06, 0.4, { at: [a * 1.72, 0.03, b * 1.72], bevel: 0.015, ...DARK });
      k.tube([[a * 1.72, 1.9, b * 1.72], [a * 1.15, 2.42, b * 1.72]], 0.04, { ...STEEL, seg: 5 }); k.tube([[a * 1.72, 1.9, b * 1.72], [a * 1.72, 2.42, b * 1.15]], 0.04, { ...STEEL, seg: 5 });
    }
    k.box(0.3, 0.05, 0.12, { at: [0, 2.37, 0], bevel: 0.01, ...DARK }); k.box(0.24, 0.02, 0.07, { at: [0, 2.34, 0], bevel: 0.004, color: st.lamp, glow: 2 });
  };

  /* ---------- a hut: one room, a flat roof you can stand on, and a shutter for a door ---------- */
  MAKE.hut = (k) => {
    const st = now(), wall = { color: st.wall, rough: 0.85, metal: st.metal, wear: st.wear }, rib = { color: st.rib, rough: 0.85, metal: st.metal, wear: st.wear }, inside = { color: st.rib, rough: 0.95, dim: 0.75 };
    const board = (w, h, x, y, z, turn) => k.place({ at: [x, y, z], rot: [0, turn, 0] }, () => {
      k.box(w, h, 0.12, { bevel: 0.012, ...wall });
      k.box(w - 0.02, h - 0.02, 0.02, { at: [0, 0, -0.068], bevel: 0.004, ...inside });
      const n = Math.max(1, Math.round(w / 0.32));
      for (let i = 0; i <= n; i++) k.box(0.05, h, 0.04, { at: [-w / 2 + 0.025 + (i * (w - 0.05)) / n, 0, 0.062], bevel: 0.01, ...rib });
    });
    /* Seen from outside: back, two sides, both sides of the door and over it. */
    /* The back and the sides can break, so they have a hole already: what fills it is a piece of its own (breachshow.js). */
    for (const [w, x, z, turn] of [[3.8, 0, -1.72, Math.PI], [3.4, -1.82, 0, -Math.PI / 2], [3.4, 1.82, 0, Math.PI / 2]]) k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => CS.hutWall(k, w, 2.9, st));
    board(1.05, 2.9, -1.375, 1.45, 1.72, 0); board(1.05, 2.9, 1.375, 1.45, 1.72, 0); board(1.7, 0.6, 0, 2.6, 1.72, 0);
    k.box(4.1, 0.16, 3.9, { at: [0, 2.99, 0], bevel: 0.025, color: st.roof, rough: 0.85, metal: st.metal * 0.6, wear: st.wear * 0.6 });
    for (const s of [1, -1]) { k.box(4.14, 0.06, 0.06, { at: [0, 3.07, s * 1.93], bevel: 0.01, ...rib }); k.box(0.06, 0.06, 3.9, { at: [s * 2.03, 3.07, 0], bevel: 0.01, ...rib }); }
    /* The frame of the door, a box for the shutter, and a lamp over it. */
    for (const s of [1, -1]) k.box(0.09, 2.34, 0.2, { at: [s * 0.86, 1.17, 1.73], bevel: 0.015, ...STEEL });
    k.box(1.86, 0.24, 0.26, { at: [0, 2.4, 1.78], bevel: 0.03, ...STEEL, dim: 0.85 });
    k.box(0.34, 0.07, 0.1, { at: [0, 2.68, 1.85], bevel: 0.015, ...DARK }); k.box(0.28, 0.035, 0.06, { at: [0, 2.645, 1.88], bevel: 0.008, color: st.lamp, glow: 2.4 });
    /* Inside: a floor, a lamp, shelves and a box. */
    k.box(3.5, 0.03, 3.3, { at: [0, 0.008, 0], bevel: 0.004, color: '#3a352d', rough: 0.95 });
    k.box(0.9, 0.05, 0.12, { at: [0, 2.86, 0], bevel: 0.01, ...DARK }); k.box(0.82, 0.02, 0.07, { at: [0, 2.83, 0], bevel: 0.004, color: '#fff1cf', glow: 2.6 });
    for (const y of [1.1, 1.6]) { k.box(2.2, 0.04, 0.3, { at: [0, y, -1.48], bevel: 0.008, ...rib }); for (let i = 0; i < 5; i++) k.can(0.055 + (i % 2) * 0.02, 0.055 + (i % 2) * 0.02, 0.16 + (i % 3) * 0.05, { at: [-0.85 + i * 0.42, y + 0.1 + (i % 3) * 0.025, -1.48], color: ['#8a3a2a', '#c0a24a', '#3f6b78', '#6d7a3c', '#a9a69a'][(i + (y > 1.3 ? 2 : 0)) % 5], rough: 0.5, metal: 0.3, seg: 10 }); }
  };
  /* The shutter, 1.7 wide and 2.3 high. The top stays where it is and it folds up. */
  function shutter(st) {
    const k = new CS.Sculpt();
    for (let i = 0; i < 12; i++) k.box(1.68, 0.18, 0.05, { at: [0, -0.1 - i * 0.191, 0], rot: [0.12, 0, 0], bevel: 0.012, color: st.door, rough: 0.55, metal: 0.5, wear: 0.4, dim: i % 2 ? 0.9 : 1.05 });
    k.box(1.7, 0.09, 0.08, { at: [0, -2.255, 0], bevel: 0.015, color: WARN, rough: 0.5, wear: 0.3 });
    k.box(0.3, 0.05, 0.05, { at: [0, -2.14, 0.05], bevel: 0.012, ...DARK });
    return k;
  }

  /* ---------- a booster: it throws you the way the arrows point (+z) ---------- */
  MAKE.booster = (k) => {
    const st = now();
    k.loft([[0, 0.84, 0.84], [0.05, 0.86, 0.86], [0.13, 0.78, 0.78], [0.16, 0.7, 0.7]], { seg: 26, crisp: true, ...DARK });
    k.loft([[0.12, 0.79, 0.79], [0.145, 0.77, 0.77]], { seg: 26, open: true, color: st.lamp, glow: 2 });
    k.can(0.66, 0.66, 0.04, { at: [0, 0.17, 0], seg: 26, color: '#3f4649', rough: 0.5, metal: 0.7, wear: 0.35 });
    for (let i = 0; i < 3; i++) k.slab([[-0.3, -0.1], [0, 0.1], [0.3, -0.1], [0.3, 0.02], [0, 0.22], [-0.3, 0.02]], 0.02, { at: [0, 0.196, -0.34 + i * 0.27], rot: [Math.PI / 2, 0, 0], bevel: 0.003, color: st.lamp, glow: 1.5 + i * 0.7 });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; k.can(0.05, 0.05, 0.05, { at: [Math.sin(a) * 0.73, 0.15, Math.cos(a) * 0.73], ...STEEL, seg: 8 }); }
  };

  /* ---------- a zip line: two posts and a wire that you hang on to ---------- */
  MAKE.zip = (k, p) => {
    if (!p.to) return;
    const st = now(), y0 = p.y || 0, h = CS.ZIP.hang, from = [0, h, 0], to = [p.to[0] - p.x, p.to[1] - y0 + h, p.to[2] - p.z], turn = Math.atan2(to[0], to[2]);
    for (const [e, end] of [[from, 0], [to, 1]]) {
      const top = e[1] + 0.24, low = -y0, back = end ? 1 : -1;
      k.can(0.085, 0.07, top - low, { at: [e[0], (top + low) / 2, e[2]], seg: 10, ...STEEL });
      k.place({ at: e, rot: [0, turn, 0] }, () => {
        k.box(0.16, 0.2, 0.16, { at: [0, 0.02, 0], bevel: 0.02, ...DARK });
        k.box(0.05, 0.12, 0.26, { at: [0, 0.2, back * 0.02], bevel: 0.012, color: WARN, rough: 0.5, wear: 0.3 });
        k.ball([0.05, 0.05, 0.05], { at: [0, 0.31, 0], color: end ? '#ff5a3a' : st.lamp, glow: 2.4, seg: 9, rows: 6 });
        /* A wheel with a handle waits at the start. */
        if (!end) { k.can(0.055, 0.055, 0.03, { at: [0, 0.035, 0.34], rot: [0, 0, Math.PI / 2], ...STEEL, seg: 12 }); for (const s of [1, -1]) k.box(0.012, 0.2, 0.05, { at: [s * 0.026, -0.05, 0.34], bevel: 0.004, ...DARK }); k.can(0.017, 0.017, 0.36, { at: [0, -0.16, 0.34], rot: [0, 0, Math.PI / 2], color: '#c2402a', rough: 0.6, seg: 9 }); }
      });
    }
    CS.addWire(k, from, to, 0.05, 0.016);
  };

  /* ---------- the pieces that move ---------- */
  CS.Movers = class Movers {
    constructor(world, game) {
      const st = now();
      this.list = [];
      const put = (s, i, k, y) => { const p = game.props[s.prop], m = new T.Mesh(k.geometry(), world.stuff); m.position.set(s.x, y, s.z); m.rotation.y = p.rot || 0; m.castShadow = m.receiveShadow = true; world.group.add(m); this.list.push({ i, m, lift: Boolean(s.lift), full: s.y1 - s.y0 }); };
      game.solids.forEach((s, i) => { if (s.lift) put(s, i, deck(st), s.y1); if (s.door) put(s, i, shutter(st), s.y1); });
      /* What shines: the arrows of the boosters. */
      this.spots = game.solids.filter((s) => s.fling).map((s) => ({ x: s.x, y: s.y1, z: s.z }));
      this.color = new T.Color(st.lamp);
    }
    update(game) {
      for (const { i, m, lift, full } of this.list) { const s = game.solids[i]; if (lift) m.position.y = s.y1; else m.scale.y = Math.max(0.05, (s.y1 - s.y0) / full); }
    }
  };
})();
