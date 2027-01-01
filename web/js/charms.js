/* Camera Shooter - charms, new in version 4.4: a little thing on a short chain that hangs from your gun and swings when you
   run, turn and shoot. Your friends see it too. Only for show.
   Every charm is drawn in centimetres, hanging down from the ring at (0, 0, 0), and its face looks to +z.                  */
(function () {
  const CS = window.CS, T = window.THREE, { sin, cos, abs, min, max, PI } = Math, TAU = PI * 2;
  const GOLD = { color: '#f0b32c', rough: 0.26, metal: 0.55 }, STEEL = { color: '#c3cacf', rough: 0.28, metal: 0.7 }, INK = { color: '#15161a', rough: 0.35 }, WHITE = { color: '#f6f3ea', rough: 0.4 };
  const ball = (k, r, at, o, more = {}) => k.ball(Array.isArray(r) ? r : [r, r, r], { at, seg: 16, rows: 11, ...o, ...more });
  const box = (k, w, h, d, at, o, more = {}) => k.box(w, h, d, { at, bevel: 0.12, ...o, ...more });
  const star = (r, q, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * PI) / n, l = i % 2 ? q : r; return [sin(a) * l, cos(a) * l]; });
  const eyes = (k, x, y, z, r = 0.26, shine = true) => { for (const s of [1, -1]) { ball(k, [r, r * 1.15, r * 0.6], [s * x, y, z], INK); if (shine) ball(k, r * 0.34, [s * x + r * 0.3, y + r * 0.45, z + r * 0.5], { color: '#ffffff', rough: 0.2, glow: 0.4 }, { seg: 8, rows: 6 }); } };
  const torus = (k, r, t, at, o, { from = 0, to = TAU, flat = false, n = 20, seg = 9 } = {}) => k.tube(Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return flat ? [at[0] + sin(a) * r, at[1], at[2] + cos(a) * r] : [at[0] + sin(a) * r, at[1] + cos(a) * r, at[2]]; }), t, { seg, ...o });

  /* A heart as an outline, without the crowd of corners at its tip. */
  CS.heartLine = (w, n = 30) => Array.from({ length: n + 1 }, (_, i) => (i / n) * TAU).filter((a) => abs(a - PI) > 0.45 && a < TAU - 0.01).concat(PI).sort((a, b) => a - b).map((a) => [w * sin(a) ** 3, w * (0.84 * cos(a) - 0.322 * cos(2 * a) - 0.132 * cos(3 * a) - 0.063 * cos(4 * a))]);

  CS.CHARMS = {
    duck(k) {
      const y = { color: '#ffd02e', rough: 0.35 };
      ball(k, [1.55, 1.25, 1.75], [0, -3.9, -0.1], y); ball(k, 1.16, [0, -2.1, 0.5], y); k.slab([[-0.5, -0.2], [0.5, -0.2], [0.35, 0.9], [0, 1.25], [-0.35, 0.9]], 0.5, { at: [0, -3.5, -1.65], rot: [-0.75, 0, 0], bevel: 0.14, ...y });
      for (const s of [1, -1]) ball(k, [0.3, 0.72, 1.05], [s * 1.45, -3.75, -0.2], { ...y, dim: 0.9 }); ball(k, [0.62, 0.24, 0.62], [0, -2.3, 1.55], { color: '#ff8a1c', rough: 0.35 }); ball(k, [0.5, 0.16, 0.48], [0, -2.52, 1.48], { color: '#e06a10', rough: 0.35 }); eyes(k, 0.5, -1.85, 1.42, 0.2);
    },
    star(k) { k.slab(star(2.35, 1.12), 1, { at: [0, -2.75, 0], bevel: 0.34, ...GOLD, glow: 0.12 }); eyes(k, 0.46, -2.5, 0.52, 0.22); torus(k, 0.42, 0.075, [0, -2.85, 0.52], INK, { from: PI * 0.62, to: PI * 1.38, n: 8 }); for (const s of [1, -1]) ball(k, [0.2, 0.12, 0.06], [s * 0.86, -2.92, 0.5], { color: '#ff7a5a', rough: 0.6 }); },
    dice(k) {
      k.place({ at: [0, -2.9, 0], rot: [0.5, 0.62, 0.16] }, () => {
        box(k, 2.7, 2.7, 2.7, [0, 0, 0], WHITE, { bevel: 0.36 }); const pip = (x, y, z, n) => ball(k, n[0] ? [0.08, 0.3, 0.3] : n[1] ? [0.3, 0.08, 0.3] : [0.3, 0.3, 0.08], [x, y, z], INK, { seg: 12, rows: 7 });
        for (const a of [1, -1]) for (const b of [1, -1]) { pip(a * 0.72, b * 0.72, 1.35, [0, 0, 1]); pip(a * 0.72, b * 0.72, -1.35, [0, 0, 1]); pip(1.35, a * 0.72, b * 0.72, [1, 0, 0]); pip(a * 0.72, -1.35, b * 0.72, [0, 1, 0]); } pip(0, 0, 1.35, [0, 0, 1]); for (const a of [1, 0, -1]) { pip(-1.35, a * 0.75, -a * 0.75, [1, 0, 0]); } for (const a of [1, -1]) { pip(1.35, 0, a * 0.72, [1, 0, 0]); } ball(k, [0.44, 0.08, 0.44], [0, 1.35, 0], { color: '#d8322a', rough: 0.4 });
      });
    },
    skull(k) {
      const b = { color: '#f1ead6', rough: 0.55 };
      ball(k, [1.62, 1.55, 1.7], [0, -2.25, 0], b); box(k, 1.9, 1.05, 1.5, [0, -3.75, 0.25], b, { bevel: 0.3 }); for (const s of [1, -1]) { ball(k, [0.55, 0.6, 0.42], [s * 0.66, -2.45, 1.32], INK); ball(k, 0.13, [s * 0.66, -2.45, 1.68], { color: '#ff3a2a', glow: 2.4, rough: 0.3 }, { seg: 8, rows: 6 }); ball(k, [0.4, 0.3, 0.3], [s * 1.2, -3.05, 0.95], b); }
      k.slab([[-0.24, -0.2], [0.24, -0.2], [0, 0.3]], 0.2, { at: [0, -3.1, 1.52], bevel: 0.04, ...INK }); for (let i = -2; i <= 2; i++) box(k, 0.07, 0.62, 0.1, [i * 0.33, -3.9, 0.99], INK, { bevel: 0.02 }); box(k, 1.7, 0.07, 0.1, [0, -3.84, 0.99], INK, { bevel: 0.02 });
    },
    heart(k) {
      const p = CS.heartLine(2.05);
      k.slab(p, 1.2, { at: [0, -2.45, 0], bevel: 0.34, color: '#e81c3c', rough: 0.22 }); ball(k, [0.5, 0.3, 0.12], [-0.9, -1.85, 0.56], { color: '#ffc4cc', rough: 0.2, glow: 0.25 }, { rot: [0, 0, 0.6] }); k.slab(p.map(([x, y]) => [x * 1.07, y * 1.07]), 0.34, { at: [0, -2.45, 0], bevel: 0.08, ...GOLD });
    },
    bell(k) {
      k.loft([[-4.05, 1.95, 1.95], [-3.9, 1.95, 1.95], [-3.55, 1.6, 1.6], [-2.6, 1.3, 1.3], [-1.6, 1.05, 1.05], [-1.0, 0.6, 0.6], [-0.75, 0.2, 0.2]], { seg: 22, ...GOLD }); torus(k, 1.66, 0.11, [0, -3.5, 0], GOLD, { flat: true }); torus(k, 1.22, 0.07, [0, -2.1, 0], GOLD, { flat: true }); ball(k, 0.46, [0, -4.35, 0], { color: '#b57a18', rough: 0.35, metal: 0.5 });
      for (const s of [1, -1]) { k.slab([[0, 0], [1.1, 0.55], [1.15, -0.5]], 0.5, { at: [0, -0.95, 0.75], rot: [0, s > 0 ? 0 : PI, 0], bevel: 0.14, color: '#d8322a', rough: 0.5 }); } ball(k, 0.34, [0, -0.95, 0.85], { color: '#b02018', rough: 0.5 });
    },
    donut(k) {
      torus(k, 1.35, 0.95, [0, -2.9, 0], { color: '#d99a4e', rough: 0.8 }, { n: 26, seg: 14 }); torus(k, 1.35, 0.9, [0, -2.9, 0.16], { color: '#ff7ab4', rough: 0.25 }, { n: 26, seg: 14 });
      const C = ['#ffe14a', '#5ad1ff', '#ffffff', '#8dff6a', '#ff4a3a']; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 1.35 + ((i * 7) % 5) * 0.17 - 0.34, z = 0.16 + Math.sqrt(max(0, 0.81 - (r - 1.35) ** 2)); k.can(0.07, 0.07, 0.36, { at: [sin(a) * r, -2.9 + cos(a) * r, z], rot: [0, 0, i * 1.9], seg: 7, color: C[i % 5], rough: 0.4 }); }
    },
    bomb(k) {
      ball(k, 1.75, [0, -3.2, 0], { color: '#23252b', rough: 0.25, metal: 0.3 }); k.can(0.6, 0.6, 0.5, { at: [0, -1.38, 0], seg: 16, color: '#3b3e46', rough: 0.35, metal: 0.5 }); k.tube([[0, -1.1, 0], [0.1, -0.75, 0.1], [0.5, -0.5, 0.25], [0.9, -0.62, 0.35]], 0.11, { color: '#d9c9a0', rough: 0.9, seg: 7 });
      ball(k, 0.34, [0.98, -0.66, 0.38], { color: '#ff9a2a', glow: 3.4 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; box(k, 0.07, 0.5, 0.07, [0.98 + cos(a) * 0.42, -0.66 + sin(a) * 0.42, 0.38], { color: '#ffe27a', glow: 2.6 }, { rot: [0, 0, a - PI / 2], bevel: 0.02 }); } eyes(k, 0.6, -3.05, 1.58, 0.3); torus(k, 0.5, 0.075, [0, -3.45, 1.66], WHITE, { from: PI * 0.65, to: PI * 1.35, n: 8 }); ball(k, [0.5, 0.28, 0.1], [-0.75, -2.15, 1.18], { color: '#8a919c', rough: 0.2 }, { rot: [-0.6, 0, 0.6] });
    },
    ghost(k) {
      const g = { color: '#f4f8ff', rough: 0.4, glow: 0.35 }; k.loft([[-4.6, 1.72, 1.5], [-3.9, 1.6, 1.4], [-2.8, 1.5, 1.35], [-1.9, 1.35, 1.25], [-1.2, 0.95, 0.9], [-0.8, 0.45, 0.42], [-0.68, 0.08, 0.08]], { seg: 20, ...g });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; ball(k, [0.52, 0.5, 0.5], [sin(a) * 1.25, -4.6, cos(a) * 1.05], g, { seg: 10, rows: 7 }); } for (const s of [1, -1]) { ball(k, [0.3, 0.55, 0.3], [s * 1.6, -3.1, 0.55], g, { rot: [0, 0, s * 0.7] }); ball(k, [0.26, 0.24, 0.1], [s * 0.85, -2.85, 1.22], { color: '#ff9ab0', rough: 0.6 }); } eyes(k, 0.5, -2.35, 1.2, 0.3); ball(k, [0.26, 0.36, 0.12], [0, -3.15, 1.34], { color: '#5a2a3a', rough: 0.5 });
    },
    dino(k) {
      const g = { color: '#57b946', rough: 0.5 }, y = { color: '#ffb52e', rough: 0.45 };
      ball(k, [1.25, 1.4, 1.2], [0, -4.1, -0.1], g); ball(k, [0.85, 1.05, 0.5], [0, -4.1, 0.72], { color: '#d9f0a2', rough: 0.6 }); ball(k, [1.15, 0.95, 1.05], [0, -2.15, 0.15], g); ball(k, [0.95, 0.62, 0.8], [0, -2.45, 0.95], g); eyes(k, 0.68, -1.85, 0.92, 0.27); for (const s of [1, -1]) { ball(k, 0.1, [s * 0.3, -2.2, 1.68], INK, { seg: 7, rows: 5 }); ball(k, [0.25, 0.45, 0.25], [s * 1.1, -3.6, 0.55], g, { rot: [-0.7, 0, s * 0.4] }); ball(k, [0.5, 0.36, 0.65], [s * 0.72, -5.25, 0.35], g); k.can(0.1, 0.01, 0.24, { at: [s * 0.35, -2.98, 1.42], rot: [PI, 0, 0], seg: 7, ...WHITE }); }
      /* The spikes: over the head and down the back. */
      for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.52, on = i < 3; k.place({ at: on ? [0, -2.15 + cos(a) * 0.86, 0.15 - sin(a) * 0.96] : [0, -3.25 - (i - 3) * 0.66, -0.98 - sin((i - 3) * 1.2) * 0.3], rot: [on ? -a : -1.6, 0, 0] }, () => k.slab([[-0.42, 0], [0.42, 0], [0, 0.72]], 0.24, { rot: [0, PI / 2, 0], bevel: 0.06, ...y })); }
      k.tube([[0, -4.6, -0.9], [0, -5.0, -1.7], [0.25, -4.85, -2.4], [0.5, -4.4, -2.8]], [0.62, 0.42, 0.24, 0.05], { ...g, seg: 10 });
    },
    cube(k) {
      const C = ['#e0322a', '#ffffff', '#2a66d8', '#ffc81e', '#22a84a', '#ff7a1c'];
      k.place({ at: [0, -3.0, 0], rot: [0.52, 0.72, 0] }, () => {
        box(k, 2.9, 2.9, 2.9, [0, 0, 0], INK, { bevel: 0.16 });
        for (let f = 0; f < 6; f++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = C[abs(f * 5 + a * 7 + b * 11 + ((a * b + f) % 3) * 2) % 6], q = f % 2 ? 1 : -1, at = f < 2 ? [a * 0.94, b * 0.94, q * 1.44] : f < 4 ? [q * 1.44, a * 0.94, b * 0.94] : [a * 0.94, q * 1.44, b * 0.94]; box(k, f > 1 && f < 4 ? 0.12 : 0.8, f > 3 ? 0.12 : 0.8, f < 2 ? 0.12 : 0.8, at, { color: c, rough: 0.28 }, { bevel: 0.05 }); }
      });
    },
    moon(k) {
      const p = []; for (let i = 0; i <= 14; i++) { const a = -0.42 + (i / 14) * (PI + 0.84) ; p.push([-sin(a) * 1.95, cos(a) * 1.95]); } for (let i = 1; i < 14; i++) { const a = PI + 0.42 - (i / 14) * (PI + 0.84); p.push([-sin(a) * 1.5 + 0.86, cos(a) * 1.42]); }
      k.slab(p, 0.7, { at: [0.2, -2.9, 0], bevel: 0.2, color: '#ffd96a', rough: 0.35, glow: 0.42 }); k.slab(star(0.78, 0.34), 0.34, { at: [0.95, -2.75, 0.15], bevel: 0.08, color: '#ffb81c', rough: 0.3, glow: 0.8 }); torus(k, 2.35, 0.09, [0, -2.9, 0], STEEL, { n: 34 }); for (const a of [0.9, 2.5, 4.4, 5.6]) ball(k, 0.15, [sin(a) * 2.35, -2.9 + cos(a) * 2.35, 0], { color: '#9fd8ff', glow: 2.2 }, { seg: 8, rows: 6 });
    },
    eye(k) {
      ball(k, 1.5, [0, -3, 0], { color: '#e85a08', rough: 0.12, glow: 0.4 }); ball(k, [0.95, 0.95, 0.3], [0, -3, 1.28], { color: '#ffb41c', rough: 0.15, glow: 0.7 }); ball(k, [0.2, 0.86, 0.14], [0, -3, 1.56], INK); ball(k, [0.16, 0.16, 0.06], [0.35, -2.55, 1.52], { color: '#ffffff', glow: 1.4 });
      for (let i = 0; i < 4; i++) { const a = i * (PI / 2) + PI / 4; k.tube([[sin(a) * 0.5, -0.95, cos(a) * 0.5], [sin(a) * 1.5, -1.55, cos(a) * 1.5], [sin(a) * 1.85, -2.85, cos(a) * 1.85], [sin(a) * 1.35, -4.2, cos(a) * 1.35]], [0.34, 0.36, 0.26, 0.03], { color: '#3a1f52', rough: 0.4, metal: 0.2, seg: 9 }); ball(k, 0.38, [sin(a) * 1.74, -2.1, cos(a) * 1.74], { color: '#4c2a6a', rough: 0.45 }, { seg: 9, rows: 7 }); } ball(k, [0.85, 0.5, 0.85], [0, -1.05, 0], { color: '#3a1f52', rough: 0.4 });
    },
    gem(k) {
      k.loft([[-4.9, 0.02, 0.02], [-2.75, 1.62, 1.62]], { seg: 6, crisp: true, color: '#7a5cff', rough: 0.05, glow: 1.5 }); k.loft([[-2.75, 1.62, 1.62], [-2.3, 1.62, 1.62]], { seg: 6, crisp: true, color: '#5ff0ff', rough: 0.05, glow: 2.1 }); k.loft([[-2.3, 1.62, 1.62], [-0.95, 0.02, 0.02]], { seg: 6, crisp: true, color: '#b6a4ff', rough: 0.05, glow: 1.3 });
      torus(k, 1.66, 0.13, [0, -2.52, 0], GOLD, { flat: true, n: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.tube([[sin(a) * 1.62, -2.5, cos(a) * 1.62], [sin(a) * 1.0, -1.45, cos(a) * 1.0], [0, -0.72, 0]], 0.09, { ...GOLD, seg: 6 }); ball(k, 0.2, [sin(a) * 1.66, -2.52, cos(a) * 1.66], GOLD, { seg: 9, rows: 6 }); } ball(k, 0.34, [0, -0.7, 0], GOLD);
    },
  };

  /* Where the chain is on every gun: on its left side, where you see it, high up and ahead of the trigger. In the metres of the gun itself. */
  CS.CHARM_SPOTS = {
    rifle: [-0.025, 0.045, -0.17], shotgun: [-0.018, 0.042, -0.17], sniper: [-0.016, 0.044, -0.17], pistol: [-0.015, 0.036, -0.13], revolver: [-0.008, 0.036, -0.17], rocket: [-0.05, 0.062, -0.2], uzi: [-0.023, 0.046, -0.14],
    crossbow: [-0.018, 0.034, -0.17], lmg: [-0.029, 0.05, -0.24], raygun: [-0.02, 0.05, -0.16], gold: [-0.008, 0.036, -0.17], arx: [-0.027, 0.047, -0.18], burst: [-0.026, 0.044, -0.17], double: [-0.034, 0.044, -0.18], flame: [-0.023, 0.044, -0.19],
    minigun: [-0.036, 0.06, -0.2], rail: [-0.029, 0.05, -0.17], twin: [-0.015, 0.036, -0.13], flare: [-0.025, 0.042, -0.18], bow: [-0.006, 0.11, -0.04], paintgun: [-0.029, 0.044, -0.18], lever: [-0.022, 0.044, -0.18],
    tommy: [-0.021, 0.052, -0.18], dragon: [-0.016, 0.042, -0.19], lobber: [-0.05, 0.034, -0.13], icegun: [-0.027, 0.046, -0.07], zapper: [-0.028, 0.046, -0.16],
  };
  /* long: how long the chain is, in centimetres. size: how big a centimetre is in your hand, and on the gun of somebody else. */
  const CHAIN = 1.5, SIZE = 0.0108, FAR = 0.0135, geos = new Map();
  CS.charmGeo = (id, size = SIZE) => {
    const name = String(id || '').slice(2), key = name + size; if (!CS.CHARMS[name]) return null;
    if (!geos.has(key)) {
      const k = new CS.Sculpt();
      k.place({ scale: size }, () => {
        /* A ring on the gun, links, and the ring of the charm. */
        ball(k, [0.34, 0.34, 0.34], [0.1, 0, 0], STEEL, { seg: 9, rows: 7 }); for (let i = 0; i < 3; i++) torus(k, 0.27, 0.07, [0, -0.32 - i * 0.42, 0], STEEL, { n: 10, seg: 6, ...(i % 2 ? {} : { flat: false }) }); torus(k, 0.34, 0.085, [0, -CHAIN - 0.15, 0], GOLD, { n: 12, seg: 7 });
        k.place({ at: [0, -CHAIN + 0.35, 0] }, () => CS.CHARMS[name](k));
      });
      geos.set(key, k.geometry());
    }
    return geos.get(key);
  };

  /* ---------- in your own hands: a little pendulum ---------- */
  const A = CS.Arms.prototype, { update, dispose } = A, LONG = 0.042, H = 1 / 240, down = new T.Vector3(0, -1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  Object.assign(A, {
    charmOn(id) { id = CS.CHARMS[String(id || '').slice(2)] ? id : ''; if (id === this.charm) return; this.charm = id; if (this.dangle) { this.scene.remove(this.dangle.mesh); this.dangle = null; } },
    update(s) {
      update.call(this, s);
      const g = this.now, spot = this.charm && g && CS.CHARM_SPOTS[g.id]; let d = this.dangle;
      if (!spot) { if (d) d.mesh.visible = false; return; }
      if (!d) { const mesh = new T.Mesh(CS.charmGeo(this.charm), this.plain); mesh.frustumCulled = false; this.scene.add(mesh); d = this.dangle = { mesh, at: new T.Vector3(), now: new T.Vector3(), was: new T.Vector3(), twist: 0, turn: 0, gun: '' }; }
      g.root.updateWorldMatrix(true, false); const at = v1.set(...spot).applyMatrix4(g.root.matrixWorld), p = s.player, dt = min(s.dt, 0.05);
      d.mesh.visible = g.root.visible;
      if (d.gun !== g.id || d.at.distanceToSquared(at) > 0.2) { d.gun = g.id; d.at.copy(at); d.now.copy(at); d.now.y -= LONG; d.was.copy(d.now); d.vel = null; d.left = 0; }
      /* It hangs down in the world, whichever way you look, and whatever pushes you pushes it too. */
      const c = cos(p.yaw || 0), n = sin(p.yaw || 0), vx = (p.vx || 0) * c - (p.vz || 0) * n, vz = (p.vx || 0) * n + (p.vz || 0) * c, vy = p.grounded ? 0 : p.vy || 0, vel = d.vel || [vx, vy, vz], calm = (a) => max(-14, min(14, a)), px = dt > 0 ? calm((vx - vel[0]) / dt) : 0, py = dt > 0 ? calm((vy - vel[1]) / dt) : 0, pz = dt > 0 ? calm((vz - vel[2]) / dt) : 0; d.vel = [vx, vy, vz];
      const pitch = p.pitch || 0, gx = -px * 0.5, gy = -9.8 * cos(pitch) - py * 0.35, gz = 9.8 * sin(pitch) - pz * 0.5;
      const steps = Math.floor(((d.left = (d.left || 0) + dt)) / H), from = v2.copy(d.at), ax = (at.x - d.at.x) / max(dt, 1e-3); d.left -= steps * H;
      for (let i = 1; i <= steps; i++) {
        d.at.lerpVectors(from, at, i / steps);
        const { now, was } = d, x = now.x, y = now.y, z = now.z; now.x += (x - was.x) * 0.9925 + gx * H * H; now.y += (y - was.y) * 0.9925 + gy * H * H; now.z += (z - was.z) * 0.9925 + gz * H * H; was.set(x, y, z);
        /* The gun itself is in the way on one side. */
        if (now.x > d.at.x - 0.019) { now.x = d.at.x - 0.019; was.x = now.x + (x - was.x) * 0.3; }
        const ox = now.x - d.at.x, oy = now.y - d.at.y, oz = now.z - d.at.z, far = Math.hypot(ox, oy, oz) || 1e-6, k = LONG / far; now.set(d.at.x + ox * k, d.at.y + oy * k, d.at.z + oz * k);
        d.turn += (-d.twist * 46 - d.turn * 2.6 + ax * 9) * H; d.twist += d.turn * H;
      }
      if (steps) d.at.copy(at);
      const { mesh } = d; mesh.position.copy(at); q1.setFromUnitVectors(down, v2.copy(d.now).sub(d.at).normalize()); mesh.quaternion.copy(q1).multiply(q2.setFromAxisAngle(up, -0.3 + max(-1.3, min(1.3, d.twist))));
    },
    dispose() { if (this.dangle) { this.scene.remove(this.dangle.mesh); this.dangle = null; } dispose.call(this); },
  });

  /* ---------- on the gun of somebody else, and on yours when you see yourself ---------- */
  const V = CS.View.prototype, { arm } = V; let plain = null;
  V.arm = function (b, o, act) { arm.call(this, b, o, act); CS.hangOn(b, CS.wornOf(this.game, o, 'charm')); };
  CS.hangOn = (b, charm) => {
    const on = charm && b.has && b.held && b.held[0] && CS.CHARM_SPOTS[b.has] ? charm : '', host = on ? b.held[0].children[0] : null;
    if (b.charmOf === host && b.charmIs === on) return;
    if (b.charmMesh) { b.charmMesh.removeFromParent(); b.charmMesh = null; }
    b.charmOf = host; b.charmIs = on; if (!on) return;
    const geo = CS.charmGeo(on, FAR), m = geo && (b.charmMesh = new T.Mesh(geo, plain || (plain = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c' })))); if (!m) return;
    m.position.set(...CS.CHARM_SPOTS[b.has]); m.castShadow = true; host.add(m);
  };

  /* ---------- pictures for the shop ---------- */
  CS.takeCharms = function (renderer, ids) {
    const W = 520, H2 = 230, out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H2, 0.05, 30), stuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c' }), key = new T.DirectionalLight('#fff4e2', 3.4), back = new T.DirectionalLight('#cfe2ea', 1.7), paper = document.createElement('canvas'), g = paper.getContext('2d');
    key.position.set(-2, 3, 3.4); back.position.set(2.5, 1, -3); scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.9)); paper.width = W; paper.height = H2; renderer.setPixelRatio(1); renderer.setSize(W, H2, false);
    for (const id of ids) {
      const geo = CS.charmGeo(id); if (!geo) continue; const m = new T.Mesh(geo, stuff); m.rotation.set(0.1, -0.42, 0.06); scene.add(m); m.updateMatrixWorld(true);
      cam.position.set(0, -0.037, 0.205); cam.lookAt(0, -0.0385, 0); renderer.clear(); renderer.render(scene, cam); g.clearRect(0, 0, W, H2); g.drawImage(renderer.domElement, 0, 0); out[id] = paper.toDataURL('image/png'); scene.remove(m);
    }
    stuff.dispose(); return out;
  };
})();
