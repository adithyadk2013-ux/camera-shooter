/* Camera Shooter - how the traps look, their switches, what you are told about them, and the pictures for the tricks of the
   big ones from bosses4.js. The rules are in traps.js and rules.js. It adds to the view in view.js and to the app in main.js. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS, { shape, STEEL, DARK, WARN } = CS.SCENES, { SIDES } = CS.bigKit, Q = CS.TRAP, TAU = Math.PI * 2, { sin, cos, PI } = Math, X90 = [PI / 2, 0, 0];
  const rand = (a, b) => a + Math.random() * (b - a), ease = (k) => k * k * (3 - 2 * k), IRON = { color: '#4b5258', rough: 0.55, metal: 0.7, wear: 0.5 }, INK = { color: '#17181a', rough: 0.7 };

  /* ================= what a trap is made of ================= */

  const plate = (k, w, d) => { k.box(w, 0.05, d, { at: [0, 0.015, 0], bevel: 0.012, ...IRON }); for (const s of [1, -1]) { const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) k.slab([[-0.1, -0.05], [0.04, -0.05], [0.1, 0.05], [-0.04, 0.05]], 0.008, { at: [-w / 2 + (i + 0.5) * (w / n), 0.045, s * (d / 2 - 0.08)], rot: [-PI / 2, 0, 0], bevel: 0.001, ...WARN }); } };
  const ringOf = (k, r) => { k.can(r, r + 0.03, 0.05, { at: [0, 0.018, 0], seg: 36, ...IRON }); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; k.slab([[-0.1, -0.05], [0.04, -0.05], [0.1, 0.05], [-0.04, 0.05]], 0.008, { at: [sin(a) * (r - 0.1), 0.046, cos(a) * (r - 0.1)], rot: [-PI / 2, 0, a], bevel: 0.001, ...WARN }); } };
  /* What stands still. The long ones lie along x. */
  const BASE = {
    saw(k) { plate(k, 4.7, 1.35); for (const z of [-0.36, 0, 0.36]) k.box(4.3, 0.02, 0.1, { at: [0, 0.046, z], bevel: 0.004, ...INK }); for (const s of [1, -1]) { k.box(0.3, 0.16, 1.2, { at: [s * 2.32, 0.08, 0], bevel: 0.03, ...DARK }); for (const z of [-0.36, 0, 0.36]) k.ball(0.035, { at: [s * 2.32, 0.17, z], color: '#ff4a2a', glow: 1.4, seg: 8, rows: 5 }); } },
    zap(k) {
      plate(k, 4.9, 0.8);
      for (const s of [1, -1]) k.place({ at: [s * 2.3, 0, 0] }, () => { k.box(0.42, 0.34, 0.5, { at: [0, 0.17, 0], bevel: 0.05, ...DARK }); k.can(0.05, 0.05, 1.7, { at: [0, 1.15, 0], seg: 10, ...STEEL }); for (let i = 0; i < 7; i++) k.can(0.13 - i * 0.006, 0.13 - i * 0.006, 0.06, { at: [0, 0.52 + i * 0.2, 0], seg: 14, color: '#c98a4a', rough: 0.3, metal: 0.9 }); k.ball(0.17, { at: [0, 2.05, 0], ...STEEL, seg: 16, rows: 11 }); k.slab([[-0.02, 0.1], [0.06, 0.1], [0.015, 0.02], [0.06, 0.02], [-0.05, -0.11], [-0.01, -0.01], [-0.055, -0.01]], 0.012, { at: [0, 0.18, 0.256], bevel: 0.002, color: '#ffd23a', glow: 0.6 }); });
    },
    fire(k) { ringOf(k, 1.9); k.can(1.45, 1.45, 0.02, { at: [0, 0.045, 0], seg: 32, ...INK }); for (let i = -4; i <= 4; i++) k.box(Math.sqrt(1.42 * 1.42 - (i * 0.31) ** 2) * 2, 0.03, 0.05, { at: [0, 0.058, i * 0.31], bevel: 0.006, ...IRON }); for (const [x, z] of JETS) { k.can(0.13, 0.09, 0.09, { at: [x, 0.07, z], seg: 14, ...STEEL }); k.can(0.06, 0.06, 0.01, { at: [x, 0.118, z], seg: 12, color: '#ff8a2a', glow: 1.3 }); } },
    ice(k) { ringOf(k, 2.1); k.can(1.75, 1.75, 0.02, { at: [0, 0.045, 0], seg: 32, color: '#a9d8ee', rough: 0.12, glow: 0.12 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.can(0.17, 0.14, 0.07, { at: [sin(a) * 1.15, 0.07, cos(a) * 1.15], seg: 14, ...STEEL }); for (const u of [-0.06, 0, 0.06]) k.box(0.22, 0.012, 0.022, { at: [sin(a) * 1.15, 0.108, cos(a) * 1.15 + u], bevel: 0.002, ...INK }); for (let j = 0; j < 2; j++) k.loft([[0, 0.05, 0.05], [0.12 + j * 0.07, 0.035, 0.035], [0.18 + j * 0.09, 0.002, 0.002]], { at: [sin(a + 0.45 + j * 0.13) * 1.7, 0.03, cos(a + 0.45 + j * 0.13) * 1.7], rot: [cos(a) * 0.3, 0, -sin(a) * 0.3], seg: 5, flat: true, color: '#c4ecff', rough: 0.08, glow: 0.35 }); } k.can(0.4, 0.4, 0.05, { at: [0, 0.06, 0], seg: 20, ...IRON }); for (let i = 0; i < 3; i++) k.box(0.62, 0.02, 0.07, { at: [0, 0.095, 0], rot: [0, (i * PI) / 3, 0], bevel: 0.006, color: '#e6f7ff', glow: 0.8 }); },
    /* A mast at its left edge holds the arm that the hammer hangs from. */
    stamp(k) {
      ringOf(k, 1.8); for (const r of [1.15, 0.55]) k.loft([[0.045, r, r], [0.052, r, r]], { seg: 32, open: true, color: '#d8402c', rough: 0.6 }); k.can(1.15, 1.15, 0.012, { at: [0, 0.046, 0], seg: 32, color: '#e8e2d2', rough: 0.7 }); k.can(0.85, 0.85, 0.012, { at: [0, 0.05, 0], seg: 32, color: '#d8402c', rough: 0.7 }); k.can(0.45, 0.45, 0.012, { at: [0, 0.055, 0], seg: 28, color: '#e8e2d2', rough: 0.7 });
      k.box(0.5, 0.3, 0.6, { at: [-2.0, 0.15, 0], bevel: 0.05, ...DARK }); k.box(0.26, TOP + 0.5, 0.3, { at: [-2.0, (TOP + 0.5) / 2, 0], bevel: 0.03, ...WARN }); for (let i = 0; i < 6; i++) k.box(0.27, 0.14, 0.31, { at: [-2.0, 0.6 + i * 0.62, 0], bevel: 0.02, ...INK }); k.box(2.5, 0.26, 0.28, { at: [-0.9, TOP + 0.42, 0], bevel: 0.03, ...IRON }); k.tube([[-1.9, TOP - 0.5, 0], [-0.95, TOP + 0.3, 0]], 0.06, { seg: 8, ...IRON }); k.can(0.24, 0.24, 0.5, { at: [0, TOP + 0.42, 0], seg: 18, ...DARK });
    },
  };
  /* Where the parts are that stand up from the ground, along x: the test keeps those places free. */
  const JETS = [[0, 0], [0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85]], TOP = 3.5;
  /* What moves. */
  const blade = () => shape('trapblade', (k) => { const pts = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pts.push([sin(a) * 0.5, cos(a) * 0.5], [sin(a + 0.26) * 0.62, cos(a + 0.26) * 0.62]); } k.slab(pts, 0.03, { bevel: 0.008, color: '#cfd6db', rough: 0.22, metal: 0.95 }); k.can(0.16, 0.16, 0.07, { rot: X90, seg: 18, color: '#c23b22', rough: 0.4 }); k.can(0.06, 0.06, 0.1, { rot: X90, seg: 12, ...DARK }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.can(0.045, 0.045, 0.036, { at: [sin(a) * 0.31, cos(a) * 0.31, 0], rot: X90, seg: 10, ...INK }); } });
  const hammer = () => shape('traphammer', (k) => { k.can(0.95, 0.95, 0.62, { at: [0, 0.32, 0], seg: 28, color: '#5d656c', rough: 0.35, metal: 0.8, wear: 0.4 }); for (const y of [0.1, 0.54]) k.can(1.0, 1.0, 0.09, { at: [0, y, 0], seg: 28, ...WARN }); k.can(0.62, 0.86, 0.16, { at: [0, 0.7, 0], seg: 24, ...IRON }); k.can(0.12, 0.12, 1.0, { at: [0, 1.25, 0], seg: 14, ...STEEL }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.ball(0.05, { at: [sin(a) * 0.97, 0.32, cos(a) * 0.97], ...DARK, seg: 8, rows: 5 }); } });
  /* A small sign on top of the switch says which trap it is for. */
  const SIGN = {
    saw(k) { k.can(0.1, 0.1, 0.03, { rot: X90, seg: 9, color: '#e6ecf0', metal: 0.8, rough: 0.3 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.slab([[-0.03, 0], [0.03, 0], [0.03, 0.05]], 0.02, { at: [sin(a) * 0.09, cos(a) * 0.09, 0], rot: [0, 0, -a], bevel: 0.002, color: '#e6ecf0', metal: 0.8, rough: 0.3 }); } },
    zap(k) { k.slab([[-0.01, 0.14], [0.08, 0.14], [0.025, 0.03], [0.085, 0.03], [-0.06, -0.14], [-0.01, -0.015], [-0.075, -0.015]], 0.035, { bevel: 0.006, color: '#ffd23a', glow: 0.9 }); },
    fire(k) { k.loft([[-0.12, 0.03, 0.02], [-0.06, 0.085, 0.045], [0.02, 0.07, 0.04, 0.01], [0.1, 0.03, 0.02, -0.02], [0.16, 0.003, 0.003, -0.01]], { seg: 10, color: '#ff7a1c', glow: 1.1 }); k.loft([[-0.11, 0.02, 0.03], [-0.06, 0.045, 0.05], [0.04, 0.005, 0.03]], { seg: 8, color: '#ffe04a', glow: 1.4 }); },
    ice(k) { for (let i = 0; i < 3; i++) k.place({ rot: [0, 0, (i * PI) / 3] }, () => { k.box(0.025, 0.27, 0.025, { bevel: 0.004, color: '#dff6ff', glow: 1 }); for (const s of [1, -1]) for (const e of [1, -1]) k.box(0.018, 0.07, 0.02, { at: [e * 0.025, s * 0.085, 0], rot: [0, 0, s * e * -0.8], bevel: 0.003, color: '#dff6ff', glow: 1 }); }); },
    stamp(k) { k.box(0.2, 0.11, 0.11, { at: [0, 0.06, 0], bevel: 0.015, color: '#e6ecf0', metal: 0.7, rough: 0.3 }); k.can(0.02, 0.02, 0.2, { at: [0, -0.06, 0], seg: 8, color: '#b07a3a' }); },
  };
  const post = (k, kind) => {
    k.can(0.24, 0.2, 0.06, { at: [0, 0.03, 0], seg: 18, ...DARK }); k.can(0.055, 0.055, 0.95, { at: [0, 0.5, 0], seg: 12, ...WARN }); for (let i = 0; i < 4; i++) k.can(0.057, 0.057, 0.09, { at: [0, 0.2 + i * 0.2, 0], seg: 12, ...INK });
    k.can(0.17, 0.12, 0.07, { at: [0, 0.98, 0], seg: 18, ...DARK }); k.can(0.11, 0.17, 0.07, { at: [0, Q.tall + 0.18, 0], seg: 18, ...DARK }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.can(0.014, 0.014, 0.34, { at: [sin(a) * 0.155, Q.tall, cos(a) * 0.155], seg: 6, ...STEEL }); }
    k.place({ at: [0, Q.tall + 0.38, 0] }, () => { SIGN[kind](k); });
  };
  const lamp = () => shape('traplamp', (k) => { k.can(0.12, 0.12, 0.28, { seg: 18, color: '#ffffff' }); });
  /* All that stands still on one map: both traps, both switches and the cables between them. */
  const still = (game) => shape('traps:' + game.world, (k) => {
    for (const q of game.traps) {
      k.place({ at: [q.x, 0, q.z], rot: [0, q.turn, 0] }, () => BASE[q.kind](k)); k.place({ at: [q.sx, 0, q.sz] }, () => post(k, q.kind));
      const dx = q.x - q.sx, dz = q.z - q.sz, d = Math.hypot(dx, dz), stop = (CS.TRAPS[q.kind].round || 1) - 0.1, n = 9, pts = []; for (let i = 0; i <= n; i++) { const u = (i / n) * (1 - stop / d), w = sin(u * 9 + q.n) * 0.12 * sin((i / n) * PI); pts.push([q.sx + dx * u - (dz / d) * w, 0.02, q.sz + dz * u + (dx / d) * w]); } k.tube(pts, 0.022, { seg: 5, color: '#1b1c1e', rough: 0.8 });
    }
  });
  const LAMP = { ready: [0.25, 2.1, 0.5], on: [2.4, 1.5, 0.2], rest: [0.5, 0.06, 0.05] };

  /* ================= on the map ================= */

  /* White in the middle and nothing at the edge, so that many balls become one cloud. */
  const cloudy = () => new T.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying float vTo; void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vec3 k = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); vTo = abs(dot(k, normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float vTo; void main() { gl_FragColor = vec4(vec3(0.86, 0.89, 0.91), 0.62 * smoothstep(0.12, 0.95, vTo));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const V = CS.View.prototype, { stageThings, clearThings } = V, back = new T.Vector3(), M4 = new T.Matrix4(), E3 = new T.Euler(), Q4 = new T.Quaternion(), S3 = new T.Vector3(1, 1, 1);
  Object.assign(V, {
    clearThings() {
      clearThings.call(this);
      const s = this.trapSet; this.trapSet = null;
      if (s) for (const m of s.all) { if (m.parent) m.parent.remove(m); if (m.isInstancedMesh) m.dispose(); }
    },
    stageThings(dt) {
      stageThings.call(this, dt);
      this.steamJets();
      const { game } = this, list = game.traps;
      if (!list || !list.length) return;
      let s = this.trapSet;
      if (s && s.world !== game.world) { for (const m of s.all) m.parent && m.parent.remove(m); s = this.trapSet = null; }
      if (!s) s = this.trapSet = this.buildTraps(game);
      list.forEach((q, i) => this.moveTrap(q, s.parts[i], dt));
      for (const p of game.spills || []) this.puddle(p, dt);
    },
    /* Hot steam out of the floor: white clouds that climb, grow and are gone. All of them in one go. */
    steamJets() {
      const now = this.jets; this.jets = null; let m = this.jetMesh;
      if (!now) { if (m) m.visible = false; return; }
      const most = Math.round(480 * this.fx.many);
      if (!m) { m = this.jetMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), cloudy(), 480); m.frustumCulled = false; m.renderOrder = 3; }
      if (m.parent !== this.world.group) this.world.group.add(m);
      m.visible = true; let n = 0;
      now.rows.sort((a, b) => Math.abs(a[2] - this.eye.z) - Math.abs(b[2] - this.eye.z));
      for (const [i, [x0, x1, z]] of now.rows.entries()) {
        const near = i < 3, step = near ? 0.95 : 1.9, up = near ? 5 : 3;
        for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) for (let j = 0; j < up && n < most; j++) {
          const w = ((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1 + 1) % 1, p = (this.t * 1.7 + w + j / up) % 1, size = (0.14 + p * 0.6) * (p > 0.7 ? (1 - p) / 0.3 : 1) * now.k;
          M4.compose(back.set(x + sin(p * 6 + w * 9) * 0.22, 0.1 + p * 2.3, z + cos(p * 5 + w * 20) * 0.5 + (w - 0.5) * 0.9), Q4.identity(), S3.setScalar(Math.max(0.001, size))); m.setMatrixAt(n++, M4);
        }
      }
      S3.set(1, 1, 1); m.count = n; m.instanceMatrix.needsUpdate = true;
    },
    buildTraps(game) {
      const all = [], put = (m) => { this.world.group.add(m); all.push(m); return m; };
      const floor = put(this.solidMesh(still(game)));
      const parts = game.traps.map((q) => {
        const light = put(new T.Mesh(lamp(), new T.MeshBasicMaterial({ color: '#fff', fog: false, toneMapped: false }))); light.position.set(q.sx, Q.tall, q.sz);
        const p = { light, up: 0, turn: 0, at: 1 };
        if (q.kind === 'saw') { p.blades = put(new T.InstancedMesh(blade(), this.world.stuff, 3)); p.blades.frustumCulled = false; p.blades.castShadow = false; }
        if (q.kind === 'stamp') { p.head = put(this.solidMesh(hammer())); p.head.position.set(q.x, TOP - 0.75, q.z); }
        return p;
      });
      return { world: game.world, all, parts, floor };
    },
    /* q: the trap in the rules, p: its moving parts. */
    moveTrap(q, p, dt) {
      const { fx } = this, on = q.on > 0, d = CS.TRAPS[q.kind], ready = !on && !q.rest, far = Math.hypot(this.eye.x - q.x, this.eye.z - q.z);
      const blink = on ? (sin(this.t * 16) > 0 ? 1 : 0.35) : ready ? 0.75 + 0.25 * sin(this.t * 3.2) : 0.8, c = LAMP[on ? 'on' : ready ? 'ready' : 'rest'];
      p.light.material.color.setRGB(Math.min(1, c[0] * blink * 0.45), Math.min(1, c[1] * blink * 0.45), Math.min(1, c[2] * blink * 0.45));
      fx.glow(q.sx, Q.tall, q.sz, ready ? 0.75 : 0.6, c, 0.45 * blink);
      /* It fills up again from the bottom while it rests. */
      p.light.scale.y = q.rest ? 0.12 + 0.88 * clamp(1 - q.rest / Q.rest, 0, 1) : 1; p.light.position.y = Q.tall - 0.14 * (1 - p.light.scale.y);
      p.up = damp(p.up, on ? 1 : 0, on ? 9 : 5, dt);
      const cs = cos(q.turn), sn = sin(q.turn), at = (x, z) => [q.x + x * cs + z * sn, q.z - x * sn + z * cs], many = fx.many;
      if (p.blades) {
        p.turn += dt * 26 * p.up; p.blades.visible = p.up > 0.02;
        if (p.blades.visible) { for (let i = 0; i < 3; i++) { const slide = sin(this.t * 1.7 + i * 2.1) * 1.55 * p.up, [x, z] = at(slide, (i - 1) * 0.36); M4.compose(back.set(x, -0.62 + p.up * 0.78, z), Q4.setFromEuler(E3.set(0, q.turn, -p.turn * (i % 2 ? 1 : -1), 'YXZ')), S3); p.blades.setMatrixAt(i, M4); if (on && dt && Math.random() < 0.35 * many) fx.spark(x, 0.08, z, [rand(-0.4, 0.4), 0.8, rand(-0.4, 0.4)], 2, [2.6, 1.5, 0.5], 2.4); } p.blades.instanceMatrix.needsUpdate = true; }
        if (on && dt) this.sound.play('drill', { x: q.x, z: q.z, vol: 0.55, rate: 2.1, gap: 0.42, vary: 0.05, far: 24 });
      }
      if (p.head) {
        const since = d.every - q.tick, h = on ? (q.hits === 0 && q.tick > 0.13 ? 1 : q.tick < 0.13 ? q.tick / 0.13 : since < 0.28 ? 0 : ease(clamp((since - 0.28) / 0.95, 0, 1))) : null;
        p.at = h === null ? damp(p.at, 1, 2.2, dt) : h; p.head.position.y = 0.06 + p.at * (TOP - 1.15);
        if (on) fx.warn({ x: q.x, y: 0.04, z: q.z }, d.round, 1);
      }
      if (!on) { if (q.kind === 'zap' && ready && dt && Math.random() < 0.03) { const [x, z] = at(Math.random() < 0.5 ? 2.3 : -2.3, 0); fx.spark(x, 2.05, z, [0, 0.4, 0], 3, [0.7, 1.6, 3], 1.6); } return; }
      if (q.kind === 'zap') {
        const n = far > 18 ? 2 : 3; for (let j = 0; j < n; j++) { const y = 0.45 + j * 0.75; let was = null; for (let i = 0; i <= 7; i++) { const e = i === 0 || i === 7 ? 0 : 1, [x, z] = at(-2.2 + i * 0.63, e * rand(-0.26, 0.26)), now = [x, y + e * rand(-0.2, 0.2), z]; if (was) fx.ray(was, now, 0.02, [0.5, 1.3, 3], 0.85); was = now; } }
        for (const s of [1, -1]) { const [x, z] = at(s * 2.3, 0); fx.glow(x, 2.05, z, 1.1 + rand(0, 0.5), [0.4, 1, 2.6], 0.8); } fx.glow(q.x, 0.9, q.z, 3.4, [0.12, 0.35, 0.9], 0.5 + rand(0, 0.3));
      }
      if (q.kind === 'fire' && dt) { for (const [x0, z0] of JETS) { const [x, z] = at(x0, z0); for (let i = 0; i < 2; i++) if (Math.random() < 0.75 * many) fx.lit.add({ x: x + rand(-0.06, 0.06), y: 0.15, z: z + rand(-0.06, 0.06), vx: rand(-0.5, 0.5), vy: rand(3.4, 6), vz: rand(-0.5, 0.5), life: rand(0.25, 0.5), size: rand(0.2, 0.42), grow: 1.1, r: 2.4, g: rand(0.6, 1.1), b: 0.12, a: 0.75 }); } fx.glow(q.x, 0.8, q.z, 4, [1.6, 0.5, 0.08], 0.45); fx.hearth(q.x, 0.9, q.z, 1.2); this.sound.play('flame', { x: q.x, z: q.z, vol: 0.7, gap: 0.3, far: 26 }); }
      if (q.kind === 'ice' && dt) { for (let i = 0; i < 6; i++) if (Math.random() < 0.4 * many) { const a = (i / 6) * TAU, [x, z] = at(sin(a) * 1.15, cos(a) * 1.15); fx.puff(x, 0.15, z, [rand(-0.2, 0.2), 1, rand(-0.2, 0.2)], 1, [0.78, 0.9, 0.98], 0.32, 0.34, 1.7); } fx.glow(q.x, 0.4, q.z, 3.6, [0.12, 0.45, 0.8], 0.5); if (Math.random() < 0.5) fx.lit.add({ x: q.x + rand(-1.8, 1.8), y: rand(0.2, 1.6), z: q.z + rand(-1.8, 1.8), vx: 0, vy: -0.4, vz: 0, life: 0.7, size: 0.045, r: 1.4, g: 2, b: 2.6, a: 0.9, cell: 6 }); }
    },
    on_trapon({ trap: q }) { this.sound.play('clunk', { x: q.sx, z: q.sz, vol: 1, rate: 0.8, far: 30 }); this.sound.play('siren', { x: q.x, z: q.z, vol: 0.35, rate: 1.5, far: 26, gap: 0.5 }); this.fx.spark(q.sx, Q.tall, q.sz, [0, 0.8, 0], 14, [2.4, 1.6, 0.4], 3); },
    on_trapoff({ trap: q }) { this.sound.play('hush', { x: q.x, z: q.z, vol: 0.9, rate: 0.5, far: 26 }); this.fx.puff(q.x, 0.3, q.z, [0, 0.8, 0], 6, [0.6, 0.6, 0.62], 0.5, 0.4, 1); },
    on_trapready({ trap: q }) { this.sound.play('ping', { x: q.sx, z: q.sz, vol: 0.7, rate: 1.2, far: 16 }); this.fx.spark(q.sx, Q.tall, q.sz, [0, 0.8, 0], 8, [0.4, 2.4, 0.7], 2); },
    on_trapstroke({ trap: q }) {
      const o = { x: q.x, z: q.z, far: 30 };
      if (q.kind === 'zap') this.sound.play('zap', { ...o, vol: 0.6, rate: 0.7 + Math.random() * 0.3, gap: 0.1 });
      if (q.kind === 'ice') { this.fx.frost(q.x, 0.2, q.z, CS.TRAPS.ice.round); this.sound.play('freeze', { ...o, vol: 0.8, gap: 0.1 }); }
      if (q.kind === 'stamp') { this.fx.slam(q.x, q.z, CS.TRAPS.stamp.round, 0); this.sound.play('slam', { ...o, vol: 1.3, rate: 1.1, echo: true }); this.sound.play('clang', { ...o, vol: 0.8, rate: 0.5 }); this.fx.shakeAt(q.x, q.z, 0.5); }
    },

    /* ================= the tricks of the big ones ================= */

    puddle(p, dt) {
      const { fx } = this, m = fx.thing(p, 'puddle'), k = ease(clamp((p.full - p.t) * 4, 0, 1)) * ease(clamp(p.t * 1.2, 0, 1));
      m.position.set(p.x, p.y + 0.012, p.z); m.scale.set(p.r * k + 0.01, 1, p.r * k + 0.01); m.castShadow = false;
      fx.glow(p.x, p.y + 0.12, p.z, p.r * 2.2 * k, [0.16, 0.75, 0.1], 0.5);
      if (dt && Math.random() < 0.5 * fx.many) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * p.r * k; fx.lit.add({ x: p.x + sin(a) * r, y: p.y + 0.05, z: p.z + cos(a) * r, vx: 0, vy: rand(0.4, 1.1), vz: 0, life: rand(0.5, 1), size: rand(0.04, 0.09), r: 0.7, g: 2.2, b: 0.35, a: 0.8, spin: 0 }); }
    },
    /* Told the first few times only. */
    trickTip(f, text) { if (f.hint === f.n || !this.me || !this.me.alive) return; f.hint = f.n; const seen = (this.told = this.told || {}); seen[f.trick] = (seen[f.trick] || 0) + 1; if (seen[f.trick] <= 4) this.hud.tip(text, 1.8); },
    bossTrick(f, q, game, dt = 0) {
      const { fx } = this, h = clamp(f.t / q.at, 0, 1), sx = sin(f.yaw), sz = cos(f.yaw);
      if (f.trick === 'yoyo') {
        /* A lane as wide as the yo-yo is, then the yo-yo on its string. */
        if (f.t < q.at) { this.trickTip(f, 'Step aside! The yo-yo comes back'); for (let i = 1; i <= 13; i++) for (const e of [1, -1]) fx.dot(f.x + sx * i * h + sz * e * 0.75, f.up + 0.05, f.z + sz * i * h - sx * e * 0.75, 0.1, [2, 0.35, 0.12], 0.6 * h); return; }
        const b = game.yoyoAt(f, q); if (!b) return;
        const m = fx.thing('yoyo' + f.id, 'yoyo'); m.position.set(b.x, b.y, b.z); m.rotation.order = 'YXZ'; m.rotation.y = f.yaw; m.rotation.x = b.go / 0.6;
        const hand = [f.x + sx * 0.9 - sz * 0.75, f.up + 1.7, f.z + sz * 0.9 + sx * 0.75]; fx.ray(hand, [b.x, b.y, b.z], 0.014, [1.6, 1.5, 1.3], 0.8);
        fx.warn({ x: b.x, y: f.up, z: b.z }, 0.8, 1); if (Math.random() < 0.6) fx.puff(b.x, f.up + 0.08, b.z, [-b.d[0], 0.4, -b.d[2]], 1, this.world.soil || [0.5, 0.5, 0.5], 0.3, 0.3); this.sound.play('whirl', { x: b.x, z: b.z, vol: 0.9, rate: 2.2, gap: 0.6, far: 30 });
      }
      if (f.trick === 'steam') {
        const first = game.steamNow(f, q, q.at + 0.01), now = game.steamNow(f, q), part = f.t < q.at + q.puff ? 0 : 1, turn = part ? 3 - first : first, k = part ? clamp((f.t - q.at - q.puff + 0.35) / 0.5, 0, 1) : h;
        if (f.t > q.till + q.puff) return;
        if (f.t < q.at) this.trickTip(f, 'Hot steam! Stand between the orange lines');
        const a = game.steamRow(f.z - q.far, q), z1 = game.steamRow(f.z + q.far, q), rows = [];
        for (let r = a; r <= z1; r++) {
          if ((Math.abs(r) % 2 === 0) !== (turn === 1)) continue;
          const z = r * q.wide, wide = Math.sqrt(Math.max(0, q.far * q.far - (z - f.z) ** 2)), x0 = Math.max(-15.8, f.x - wide), x1 = Math.min(15.8, f.x + wide); if (Math.abs(z) > 16.6 || x1 < x0 + 0.5) continue;
          for (const e of [-1, 1]) fx.ray([x0, 0.05, z + e * q.wide * 0.46], [x1, 0.05, z + e * q.wide * 0.46], 0.03, [2.2, 0.75, 0.1], 0.75 * k);
          rows.push([x0, x1, z]);
        }
        if (now) this.jets = rows.length ? { rows, k: clamp((part ? f.t - q.till : f.t - q.at) / 0.12, 0, 1) * clamp(((part ? q.till : q.at) + q.puff - f.t) / 0.1, 0, 1) } : null;
        else for (let n = dt * 90 * k * (0.35 + 0.65 * fx.many); n > 0 && rows.length; n--) if (n >= 1 || Math.random() < n) { const [x0, x1, z] = rows[Math.floor(Math.random() * rows.length)]; fx.dull.add({ x: rand(x0, x1), y: 0.06, z: z + rand(-0.7, 0.7), vy: rand(0.5, 1.2), life: rand(0.4, 0.7), size: 0.2, grow: 0.5, drag: 2, r: 0.95, g: 0.96, b: 0.98, a: 0.4, turn: rand(-0.3, 0.3), cell: 1, fade: 1.3 }); }
      }
      if (f.trick === 'gust') {
        if (f.t < q.at) { this.trickTip(f, 'Hide behind something! A storm is coming'); for (let i = 0; i < 9; i++) for (const e of [1, -1]) { const a = f.yaw + e * q.half, r = 1.2 + i * 1.5 * h; fx.dot(f.x + sin(a) * r, f.up + 0.06, f.z + cos(a) * r, 0.1, [0.4, 1.3, 2], 0.6 * h); } return; }
        if (f.t > q.till) return;
        const n = Math.round(34 * (0.4 + 0.6 * fx.many));
        for (let i = 0; i < n; i++) { const a = f.yaw + (((i * 0.618) % 1) - 0.5) * 2 * q.half, y = f.up + 0.25 + ((i * 0.377) % 1) * 2.4, r = 0.8 + ((this.t * 13 + i * 3.71) % (q.far - 0.8)), w = 1 + (i % 3) * 0.6, k = Math.min(1, (r - 0.8) * 0.8) * clamp((q.far - r) / 4, 0, 1), bow = sin(r * 0.7 + i) * 0.12; fx.ray([f.x + sin(a) * r, y + bow, f.z + cos(a) * r], [f.x + sin(a) * (r + w), y - bow, f.z + cos(a) * (r + w)], 0.012 + (i % 3) * 0.006, [0.7, 1.15, 1.5], 0.5 * k); }
        if (Math.random() < 0.8) { const a = f.yaw + rand(-q.half, q.half), r = rand(1, q.far * 0.8); fx.puff(f.x + sin(a) * r, f.up + 0.15, f.z + cos(a) * r, [sin(a) * 6, 0.5, cos(a) * 6], 1, this.world.soil || [0.5, 0.5, 0.5], 0.35, 0.25, 0.6); }
        if (Math.random() < 0.3) { const a = f.yaw + rand(-q.half, q.half); fx.lit.add({ x: f.x + sin(a), y: f.up + rand(1, 2.6), z: f.z + cos(a), vx: sin(a) * 9, vy: rand(-1, 0.5), vz: cos(a) * 9, life: 1.2, size: 0.07, r: 0.5, g: 0.8, b: 1.6, a: 0.9 }); }
        if (f.gale && this.me && this.me.alive) fx.shake = Math.max(fx.shake, 0.16);
        this.sound.play('gale', { x: f.x, z: f.z, vol: 1.3, gap: 0.75, far: 45 });
      }
    },
    on_yoyo({ foe: f }) { this.sound.play('swish', { x: f.x, z: f.z, vol: 1.6, rate: 0.5, far: 40 }); this.sound.play('zip', { x: f.x, z: f.z, vol: 0.8, rate: 0.7, far: 40 }); },
    on_steam({ foe: f, now }) { this.sound.play('steam', { x: f.x, z: f.z, vol: 1.6, far: 50, gap: 0.2 }); if (now) this.fx.shakeAt(f.x, f.z, 0.3); },
    on_gust({ foe: f }) { this.sound.play('gale', { x: f.x, z: f.z, vol: 1.8, far: 50 }); this.sound.play('shriek', { x: f.x, z: f.z, vol: 1.2, rate: 0.55, far: 50 }); },
    on_spill({ x, z }) { this.sound.play('gurgle', { x, z, vol: 0.9, rate: 1.2, far: 26, gap: 0.1 }); },
  });

  /* What they throw. */
  Object.assign((CS.THINGS = CS.THINGS || {}), {
    yoyo(k) { for (const s of [1, -1]) { k.loft([[0.05, 0.16, 0.16], [0.12, 0.6, 0.6], [0.3, 0.62, 0.62], [0.42, 0.5, 0.5], [0.45, 0.3, 0.3]], { rot: [0, 0, -s * PI / 2], seg: 30, color: s > 0 ? '#e0483c' : '#ffd23a', rough: 0.18 }); k.place({ at: [s * 0.44, 0, 0], rot: [0, s * PI / 2, 0] }, () => { const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 0.14 : 0.34; pts.push([sin(a) * r, cos(a) * r]); } k.slab(pts, 0.03, { bevel: 0.006, color: s > 0 ? '#ffd23a' : '#e0483c', rough: 0.2 }); }); } k.can(0.13, 0.13, 0.12, { rot: [0, 0, PI / 2], seg: 16, color: '#f4efe2' }); },
    potion(k) { k.place({ scale: 1.9 }, () => { k.loft([[-0.16, 0.1, 0.1], [-0.13, 0.135, 0.135], [0.0, 0.125, 0.125], [0.07, 0.05, 0.05], [0.16, 0.05, 0.05]], { seg: 16, color: '#7dff5a', glow: 1.1, rough: 0.05 }); k.can(0.058, 0.055, 0.07, { at: [0, 0.18, 0], seg: 10, color: '#a8794a' }); k.box(0.13, 0.1, 0.01, { at: [0, -0.05, 0.131], bevel: 0.003, color: '#f2ead2' }); k.ball([0.028, 0.026, 0.01], { at: [0, -0.04, 0.138], color: '#17181a', seg: 9, rows: 5 }); }); },
    puddle(k) { const r = CS.random(8), rim = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU, q = 0.9 + 0.1 * sin(a * 5 + 1) + 0.05 * sin(a * 3); return [sin(a) * q, cos(a) * q]; }); k.slab(rim, 0.02, { rot: [-PI / 2, 0, 0], bevel: 0.006, color: '#4fd23a', glow: 0.45, rough: 0.05 }); for (let i = 0; i < 9; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.75, s = 0.04 + r() * 0.06; k.ball([s, 0.035, s], { at: [sin(a) * q, 0.012, cos(a) * q], color: '#a8ff7a', glow: 0.8, rough: 0.05, seg: 9, rows: 5 }); } },
    football(k) { k.ball(0.5, { color: '#f4f4f0', rough: 0.35, seg: 28, rows: 18 }); const g = (1 + Math.sqrt(5)) / 2, L = Math.hypot(1, g); for (const [a, b] of [[1, g], [-1, g], [1, -g], [-1, -g]]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const [x, y, z] = v.map((q) => q / L); k.place({ rot: [Math.asin(-y), Math.atan2(x, z), 0] }, () => k.loft([[0.45, 0.19, 0.19], [0.492, 0.165, 0.165], [0.503, 0.02, 0.02]], { rot: X90, seg: 5, flat: true, color: '#16181c', rough: 0.35 })); } },
  });

  /* ================= how they stand while they do it ================= */
  Object.assign(CS.STANCE, {
    /* Down and back, and then the arm shoots forward and stays there until it is home again. */
    yoyo(q, { a, h, on, t, f, o }) { const back2 = a * (1 - h), out = h * on, tug = f.t > (o.at + o.till) / 2 ? Math.max(0, sin(f.t * 9)) * 0.25 : 0; q.aR = lerp(lerp(q.aR, 1.0, back2), -1.3 - tug, out); q.fR = lerp(q.fR, -0.12, a * on); q.aL = lerp(q.aL, 0.35, a * on); q.oL += 0.35 * a * on; q.twist += (-0.4 * back2 + 0.3 * out) * on; q.bend += -0.1 * back2 + 0.24 * out; q.jaw = 0.5 * h * on; },
    /* One hand up at the cord of the whistle, and pull. */
    steam(q, { a, on, f, o }) { const pull = Math.max(...[o.at, o.till].map((w) => clamp((f.t - w + 0.1) / 0.12, 0, 1) * clamp((w + 0.55 - f.t) / 0.25, 0, 1))); q.aL = lerp(q.aL, -2.95 + pull * 0.35, a * on); q.fL = lerp(q.fL, -0.1 - pull * 1.5, a * on); q.oL = lerp(q.oL, 0.05, a * on); q.aR = lerp(q.aR, 0.15, a * on); q.fR = lerp(q.fR, -1.7, a * on); q.oR = lerp(q.oR, -0.7, a * on); q.bend += 0.22 * pull * on - 0.08 * a * on; q.nod -= 0.2 * a * on; q.jaw = 0.8 * pull * on; },
    /* The leg goes far back, and then right through the ball. */
    kick(q, { a, h, on, b, f, o }) { const back2 = a * (1 - h), out = h * clamp(1 - (f.t - o.at - 0.1) / 0.45, 0, 1); b.legR.rotation.x += 0.95 * back2 - 1.35 * out; b.shinR.rotation.x += 1.1 * back2; b.legL.rotation.x += -0.12 * a * on; b.shinL.rotation.x += 0.2 * a * on; q.aL = lerp(q.aL, -0.7, back2) + 0.9 * out; q.aR = lerp(q.aR, 0.6, back2) - 0.8 * out; q.oL += 0.75 * a * on; q.oR -= 0.75 * a * on; q.bend += 0.22 * back2 - 0.3 * out; q.twist += -0.25 * back2 + 0.35 * out; q.jaw = 0.6 * out; },
    /* Wings out wide, and flap. */
    gust(q, { a, on, f, o, t }) { const go = f.t > o.at && f.t < o.till ? 1 : 0, w = go ? sin(f.t * 11) : 0; q.oL = lerp(q.oL, 1.45 + w * 0.5, a * on); q.oR = -lerp(-q.oR, 1.45 + w * 0.5, a * on); q.aL = lerp(q.aL, -0.25 - go * 0.25 - w * 0.3, a * on); q.aR = lerp(q.aR, -0.25 - go * 0.25 - w * 0.3, a * on); q.fL = q.fR = lerp(-0.4, -0.05, a * on); q.bend += (0.3 * go - 0.15) * a * on; q.nod -= 0.25 * go * on; q.jaw = 0.9 * go * on; },
  });

  /* ================= what the app does ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    on_trapon({ trap: q, mine }) {
      if (this.idle || !this.me) return;
      const { name } = CS.TRAPS[q.kind];
      if (mine) { this.hud.tip(`${name}: on!`, 2); this.buzz(45); if (!this.training) { this.tally('levers'); this.missions(); } return; }
      const by = this.game.players.find((p) => p.id === q.by);
      if (by) this.hud.tip(`${by.name}: ${name.toLowerCase()} on!`, 2);
    },
    /* Near a switch for the first few times you are told what it is for. */
    trapHint() {
      const { game, me } = this;
      if (!game || !game.traps || !game.traps.length || !me || !me.alive || this.idle || (this.set.more.levers || 0) > 4 || game.time < (this.trapTold || 0)) return;
      const q = game.traps.find((t) => !t.on && !t.rest && Math.hypot(t.sx - me.x, t.sz - me.z) < 4.2);
      if (!q) { if (this.trapTold > game.time + 30) this.trapTold = 0; return; }
      this.trapTold = game.time + 16;
      this.hud.tip(`${CS.TRAPS[q.kind].name}: shoot the green lamp or walk up to it`, 3.2);
    },
  });
})();
