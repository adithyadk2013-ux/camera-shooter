/* Camera Shooter - what glows in the dark, new in version 3.6: an outfit, a jacket, a hat, a backpack, two emotes and a win effect.
   Only the owner of the game has them. They are in progress.js with everything else, and how an account gets them is in account.js.
   Like all the other clothes they are only for show: nobody is harder or easier to hit in them.                                */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2, { sin, cos, min, max, abs, sqrt, floor, PI } = Math, { clamp } = CS;
  const LIME = '#00e84a', VIOLET = '#7a1cff', CYAN = '#00aef0', PINK = '#f5106e', STAR = '#4dff8c';
  const SUIT = 26, COAT = 27, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, part = (v) => ((v % 1) + 1) % 1;
  const RGB = { lime: [0.1, 1.5, 0.36], violet: [0.75, 0.2, 1.8], cyan: [0.08, 1, 1.7], pink: [1.8, 0.14, 0.75], white: [1.1, 1.6, 1.25], sun: [1.6, 1.25, 0.2] };

  /* ================= soft dots of light =================
     They always face you and only ever add light. Everything here that shines around somebody is made of them. */
  const ADD = { transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor };
  const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.a = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) * 0.7;';
  let light = null;
  const lightStuff = () => light || (light = new T.ShaderMaterial({ ...ADD,
    vertexShader: `attribute vec4 aPos, aTint; varying vec2 vAt; varying vec4 vTint;
      void main() { vec4 v = modelViewMatrix * vec4(aPos.xyz, 1.0); float grow = length(modelMatrix[1].xyz); vAt = position.xy * 2.0; vTint = aTint; vTint.a *= exp(v.z * 0.018); v.xy += position.xy * aPos.w * grow; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vAt; varying vec4 vTint;
      void main() { float d = max(0.0, 1.0 - length(vAt)); float a = (d * d * 0.55 + pow(d, 7.0)) * vTint.a; if (a < 0.003) discard; gl_FragColor = vec4(vTint.rgb * a, 1.0); ${OUT} }` }));
  class Dots {
    constructor(most) {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const make = (name) => { const a = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      this.pos = make('aPos'); this.tint = make('aTint'); this.most = most; this.n = 0;
      this.mesh = new T.Mesh(g, lightStuff());
      this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
      this.mesh.userData.away = () => g.dispose();
    }
    dot(x, y, z, size, c, a = 1) { if (this.n >= this.most || a <= 0.004) return; const i = this.n++ * 4, p = this.pos.array, t = this.tint.array; p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = size; t[i] = c[0]; t[i + 1] = c[1]; t[i + 2] = c[2]; t[i + 3] = a; }
    start() { this.n = 0; }
    done() { this.mesh.geometry.instanceCount = this.n; this.pos.needsUpdate = this.tint.needsUpdate = true; }
  }

  /* ================= the outfit =================
     Black from head to toe, with lines of light, and a mask with two crosses for eyes and a stitched smile. */
  const { figure, rim, on } = CS.TAILOR, SIDES = [['L', 1], ['R', -1]];
  const CROWN = [[-0.056, -0.036], [0.056, -0.036], [0.07, 0.032], [0.032, 0.004], [0, 0.05], [-0.032, 0.004], [-0.07, 0.032]];
  CS.SUITS[SUIT] = { bump: 0.35, tall: 1.96, hat: { at: [0, 0.035, -0.006], scale: 1.16 }, back: -0.03, make() {
    const k = new CS.Sculpt(), night = { color: '#0d0f14', rough: 0.85 }, deep = { color: '#1a1e27', rough: 0.55 }, lime = { color: LIME, glow: 0.95, rough: 0.6, seg: 7 }, vio = { color: VIOLET, glow: 1.5, rough: 0.6, seg: 7 };
    figure(k, { top: night, low: night, arm: night, boot: deep, glove: deep });
    on(k, 'spine', () => {
      for (const s of [1, -1]) {
        k.tube([[s * 0.13, 0.485, 0.035], [s * 0.13, 0.42, 0.115], [s * 0.112, 0.32, 0.138], [s * 0.125, 0.2, 0.124], [s * 0.1, 0.09, 0.121], [s * 0.118, -0.03, 0.104]], 0.0085, lime);
        k.tube([[s * 0.13, 0.48, -0.045], [s * 0.12, 0.38, -0.124], [s * 0.05, 0.27, -0.136], [s * 0.05, 0.1, -0.124], [s * 0.11, -0.03, -0.104]], 0.0085, lime);
        /* Strings of the hood, with a glowing end. */
        k.tube([[s * 0.045, 0.5, 0.09], [s * 0.05, 0.43, 0.13], [s * 0.046, 0.38, 0.139]], 0.0055, { color: '#2a303c', rough: 0.8, seg: 6 }); k.can(0.0085, 0.0085, 0.028, { at: [s * 0.046, 0.366, 0.14], ...vio, seg: 9 });
      }
      k.loft([[-0.022, 0.171, 0.128], [-0.006, 0.171, 0.128]], { seg: 22, square: 2.4, ...vio });
      /* The crown on the chest. */
      k.slab(CROWN, 0.012, { at: [0, 0.27, 0.138], rot: [-0.05, 0, 0], ...lime, bevel: 0.003 });
      for (const [x, y] of [[-0.07, 0.044], [0, 0.063], [0.07, 0.044]]) k.ball(0.0105, { at: [x, 0.27 + y, 0.14], ...vio, seg: 10, rows: 7 });
      for (const x of [-0.03, 0, 0.03]) k.ball([0.006, 0.006, 0.004], { at: [x, 0.247, 0.1465], ...vio, seg: 8, rows: 5 });
    });
    on(k, 'hips', () => { for (const s of [1, -1]) k.tube([[s * 0.118, 0.1, 0.092], [s * 0.15, 0.035, 0.07], [s * 0.171, -0.01, 0.02]], 0.007, lime); });
    /* A hood, and in it a shiny mask. */
    const at = (x, y, out = 0.004) => [x, y, 0.036 + 0.1 * sqrt(max(0, 1 - (x / 0.089) ** 2 - ((y - 0.108) / 0.112) ** 2)) + out];
    on(k, 'head', () => {
      k.loft([[-0.055, 0.1, 0.098, 0, -0.026], [0.02, 0.12, 0.122, 0, -0.032], [0.1, 0.128, 0.136, 0, -0.036], [0.18, 0.117, 0.13, 0, -0.036], [0.24, 0.082, 0.098, 0, -0.042], [0.275, 0.022, 0.034, 0, -0.06]], { seg: 26, ...night });
      k.ball([0.089, 0.112, 0.1], { at: [0, 0.108, 0.036], color: '#050608', rough: 0.16, seg: 26, rows: 18 });
      rim(k, 0.092, 0.117, 0.108, 0.093, 0.0088, lime, 0.036);
      for (const s of [1, -1]) for (const d of [1, -1]) k.tube([at(s * 0.036 - 0.0185, 0.133 - d * 0.0195), at(s * 0.036, 0.133), at(s * 0.036 + 0.0185, 0.133 + d * 0.0195)], 0.0052, lime);
      const smile = (x) => 0.056 + (x / 0.05) ** 2 * 0.027, line = []; for (let i = 0; i <= 10; i++) line.push(at(-0.05 + i * 0.01, smile(-0.05 + i * 0.01))); k.tube(line, 0.0046, lime);
      for (let i = 0; i < 5; i++) { const x = -0.036 + i * 0.018; k.tube([at(x, smile(x) - 0.0125), at(x, smile(x) + 0.0125)], 0.0036, lime); }
      k.tube([[0, 0.268, -0.05], [0, 0.225, -0.135], [0, 0.12, -0.171], [0, 0.0, -0.152]], 0.0075, vio);
    });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => k.tube([[d * 0.018, 0.052, 0], [d * 0.06, 0.03, 0], [d * 0.071, -0.03, 0], [d * 0.063, -0.12, 0], [d * 0.053, -0.285, 0]], 0.0085, lime));
      on(k, 'fore' + s, () => { k.tube([[d * 0.053, 0.0, 0], [d * 0.051, -0.1, 0], [d * 0.043, -0.2, 0]], 0.0085, lime); k.loft([[-0.228, 0.0465, 0.0485], [-0.206, 0.0475, 0.0495]], { ...vio, seg: 16 }); for (let i = 0; i < 4; i++) k.ball([0.0075, 0.01, 0.0075], { at: [d * 0.03, -0.302 + abs(i - 1.5) * 0.004, 0.024 - i * 0.013], ...lime, seg: 8, rows: 5 }); });
      on(k, 'leg' + s, () => k.tube([[d * 0.088, 0.045, 0], [d * 0.099, -0.06, 0], [d * 0.089, -0.2, 0], [d * 0.067, -0.44, 0]], 0.0085, lime));
      on(k, 'shin' + s, () => { k.tube([[d * 0.067, 0.02, 0], [d * 0.072, -0.08, -0.01], [d * 0.06, -0.255, 0]], 0.0085, lime); k.loft([[-0.276, 0.0625, 0.0675], [-0.257, 0.063, 0.068]], { ...vio, seg: 16 }); k.loft([[-0.476, 0.0545, 0.1315, 0, 0.052], [-0.452, 0.0565, 0.1325, 0, 0.052]], { ...lime, square: 2.6, seg: 18 }); k.tube([[-0.024, -0.375, 0.113], [0, -0.366, 0.111], [0.024, -0.375, 0.113]], 0.0045, vio); k.tube([[-0.028, -0.395, 0.14], [0, -0.386, 0.14], [0.028, -0.395, 0.14]], 0.0045, vio); });
    }
    return k;
  } };

  /* ================= the jacket =================
     A night sky, with the stars that children stick on the ceiling of their room. */
  const star = (r, inner = 0.46) => { const p = []; for (let i = 0; i < 10; i++) { const a = -(i / 10) * TAU, w = i % 2 ? r * inner : r; p.push([sin(a) * w, cos(a) * w]); } return p; };
  const moon = (r) => { const p = []; for (let i = 0; i <= 12; i++) { const a = 0.5 - (i / 12) * (PI + 1); p.push([sin(a) * r, cos(a) * r]); } for (let i = 1; i < 12; i++) { const a = 0.5 - PI - 1 + (i / 12) * (PI + 1); p.push([sin(a) * r * 0.74 + r * 0.42, cos(a) * r * 0.8 + r * 0.04]); } return p; };
  CS.starlight = (k) => {
    const pale = { color: STAR, glow: 0.75, rough: 0.6, bevel: 0.0015 }, stick = (poly, x, y, z, turn, yaw = 0, tip = 0) => k.slab(poly, 0.007, { at: [x, y, z], rot: [tip, yaw, turn], ...pale });
    on(k, 'spine', () => {
      stick(moon(0.05), 0.088, 0.315, 0.148, 0.2); stick(star(0.036), -0.085, 0.335, 0.147, 0.25); stick(star(0.021), -0.028, 0.29, 0.152, -0.3); stick(star(0.018), 0.018, 0.355, 0.148, 0.1); stick(star(0.024), -0.115, 0.238, 0.146, -0.2, -0.3); stick(star(0.017), 0.022, 0.225, 0.152, 0.4);
      for (const [i, r] of [[-1, 0.021], [0, 0.028], [1, 0.021]]) stick(star(r), i * 0.085, 0.13, 0.171, i * 0.3 + 0.1);
      stick(star(0.03), 0.1, 0.42, -0.112, 0.2, PI, -0.35); stick(star(0.024), -0.1, 0.41, -0.113, -0.3, PI, -0.35); stick(star(0.022), 0.14, 0.12, -0.112, 0.1, PI + 0.4); stick(star(0.026), -0.14, 0.14, -0.112, 0.3, PI - 0.4);
    });
    on(k, 'head', () => { stick(star(0.024), 0, 0.186, 0.105, 0.1, 0, -0.32); for (const s of [1, -1]) { stick(star(0.021), s * 0.1, 0.172, 0.018, 0.3, s * PI / 2, -0.1); stick(star(0.014), s * 0.088, 0.202, -0.03, -0.2, s * PI / 2, -0.3); stick(star(0.015), s * 0.05, 0.215, 0.076, 0.4, s * 0.5, -0.55); } });
    for (const [s, d] of SIDES) {
      on(k, 'arm' + s, () => { stick(star(0.03), d * 0.077, 0.005, 0.004, 0.2, d * PI / 2); stick(star(0.021), d * 0.0635, -0.082, 0.015, -0.2, d * PI / 2); stick(star(0.017), d * 0.03, -0.09, 0.057, 0.4, d * 0.5); stick(star(0.023), d * 0.0585, -0.2, -0.006, 0.3, d * PI / 2); });
      on(k, 'fore' + s, () => { stick(star(0.02), d * 0.0515, -0.05, 0, 0.1, d * PI / 2); stick(star(0.024), d * 0.047, -0.135, 0.004, -0.3, d * PI / 2); stick(star(0.014), 0, -0.1, 0.0515, 0.3); });
      on(k, 'leg' + s, () => { stick(star(0.026), d * 0.03, -0.09, 0.1, 0.2); stick(star(0.019), -d * 0.018, -0.19, 0.093, -0.3); stick(star(0.023), d * 0.024, -0.3, 0.083, 0.1); });
      on(k, 'shin' + s, () => { stick(star(0.021), d * 0.012, -0.13, 0.068, 0.2); stick(star(0.016), d * 0.063, -0.21, 0, 0.1, d * PI / 2); });
    }
  };

  /* ================= the hat ================= a crown of glow sticks that hangs over your head and turns ================= */
  const COLOURS = [LIME, PINK, CYAN, VIOLET];
  CS.HATS.glow = { at: [0, 0.295, -0.012], turn: 0.75, float: 0.012, make() {}, spin(k) {
    const N = 12, ring = (y, r, w, c) => { const p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * TAU; p.push([sin(a) * r, y, cos(a) * r]); } k.tube(p, w, { color: c, glow: 1, rough: 0.5, seg: 8 }); };
    ring(-0.028, 0.112, 0.0115, LIME); ring(0.004, 0.115, 0.0075, CYAN);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, tall = i % 2 ? 0.085 : 0.148, r0 = 0.115, r1 = 0.115 + tall * 0.34, c = COLOURS[floor(i / 2) % 4 + (i % 2)] || LIME, o = { color: i % 2 ? LIME : c, glow: 1.15, rough: 0.5, seg: 9 };
      const foot = [sin(a) * r0, 0.0, cos(a) * r0], tip = [sin(a) * r1, tall, cos(a) * r1];
      k.tube([foot, tip], 0.0095, o); k.ball(i % 2 ? 0.0115 : 0.0165, { at: tip, ...o, seg: 12, rows: 8 });
      k.ball([0.0125, 0.012, 0.0125], { at: foot, color: '#1a1e27', rough: 0.4, seg: 9, rows: 6 });
    }
  } };

  /* ================= the backpack ================= a big jar with fireflies in it, and a few that got out ================= */
  let pane = null;
  const glass = () => pane || (pane = new T.ShaderMaterial({ ...ADD, side: T.DoubleSide,
    vertexShader: 'varying vec3 vN, vV; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec3 vN, vV; void main() { float e = 1.0 - abs(dot(normalize(vN), normalize(vV))); float s = pow(max(0.0, dot(normalize(vN), normalize(vec3(-0.55, 0.35, 0.75)))), 30.0); gl_FragColor = vec4(vec3(0.16, 0.5, 0.34) * (0.05 + e * e * 0.75) + vec3(0.5, 0.65, 0.6) * s, 1.0); ${OUT} }` }));
  const JZ = -0.262, IN = 9, FREE = 4;
  CS.PACKS.glow = { make(k) {
    const dark = { color: '#171b23', rough: 0.45, metal: 0.3 }, at = (list) => list.map(([y, r]) => [y, r, r, 0, JZ]), lime = { color: LIME, glow: 0.95, rough: 0.6 };
    CS.packStraps(k, { color: '#171b23', rough: 0.8 });
    k.box(0.15, 0.24, 0.03, { at: [0, 0.29, -0.142], ...dark, bevel: 0.012 });
    k.loft(at([[0.085, 0.1], [0.095, 0.118], [0.118, 0.12], [0.126, 0.112]]), { seg: 28, ...dark }); k.loft(at([[0.44, 0.092], [0.448, 0.104], [0.492, 0.104], [0.5, 0.095]]), { seg: 28, ...dark }); k.loft(at([[0.463, 0.1065], [0.477, 0.1065]]), { seg: 28, open: true, ...lime });
    /* What is at the bottom, and the twig they sit on. */
    k.loft(at([[0.122, 0.104], [0.168, 0.106], [0.178, 0.09]]), { seg: 26, color: '#12803c', glow: 0.55, rough: 0.3 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.026; k.ball(0.007 + (i % 3) * 0.004, { at: [sin(a) * r, 0.178, JZ + cos(a) * r], ...lime, seg: 9, rows: 6 }); }
    const wood = { color: '#5a4028', rough: 0.9, seg: 7 }; k.tube([[-0.05, 0.17, JZ + 0.02], [-0.02, 0.26, JZ - 0.01], [0.035, 0.34, JZ + 0.015], [0.05, 0.41, JZ]], [0.011, 0.009, 0.007, 0.004], wood); k.tube([[-0.02, 0.26, JZ - 0.01], [-0.06, 0.32, JZ - 0.02], [-0.065, 0.375, JZ - 0.01]], [0.007, 0.005, 0.003], wood);
    for (const [x, y, a] of [[0.052, 0.405, -0.6], [0.02, 0.335, 0.9], [-0.066, 0.372, 0.5], [-0.045, 0.3, 1.5]]) k.ball([0.012, 0.027, 0.005], { at: [x, y, JZ], rot: [0.3, 0, a], color: '#2f9a4a', glow: 0.25, rough: 0.7, seg: 10, rows: 7 });
  }, parts: [
    { at: [0, 0.283, JZ], light: true, build() { const g = new T.CylinderGeometry(0.112, 0.114, 0.32, 30, 1, true), m = new T.Mesh(g, glass()); m.renderOrder = 7; m.userData.away = () => g.dispose(); return m; } },
    { at: [0, 0.283, JZ], light: true, build() { const d = new Dots(2 * (IN + FREE) + 1); d.mesh.userData.dots = d; return d.mesh; }, move(m, t) {
      const d = m.userData.dots; d.start(); d.dot(0, -0.03, 0, 0.62, RGB.lime, 0.2 + 0.04 * sin(t * 1.7));
      for (let i = 0; i < IN + FREE; i++) {
        const out = i >= IN, w = 0.5 + part(i * 0.618) * 0.9, a = t * w * (i % 2 ? 1 : -1) + i * 2.4, r = out ? 0.2 + 0.07 * sin(t * 0.9 + i * 2) : 0.03 + 0.055 * abs(sin(t * 0.63 * w + i)), y = out ? 0.06 + 0.2 * sin(t * 0.55 + i * 1.7) : 0.125 * sin(t * 0.7 * w + i * 1.9), c = i % 4 === 3 ? RGB.sun : RGB.lime, on1 = 0.35 + 0.65 * max(0, sin(t * (1.6 + w) + i * 1.3)) ** 0.7;
        const x = sin(a) * r * (out ? 1.25 : 1), z = cos(a) * r * (out ? 0.55 : 1) - (out ? 0.09 : 0);
        d.dot(x, y, z, 0.105, c, 0.8 * on1); d.dot(x, y, z, 0.032, RGB.white, 1.3 * on1);
      }
      d.done();
    } },
  ] };

  /* ================= the light around you ================= */
  const B = CS.Body.prototype, { wear, dispose } = B;
  Object.assign(B, {
    wear(hat = '', look = 0, pack = '') {
      wear.call(this, hat, look, pack);
      if (this.kind !== 'human') return;
      const jacket = look % CS.BARE, lit = jacket === SUIT ? 1 : jacket === COAT ? 0.45 : 0;
      if (Boolean(this.halo) !== lit > 0) { if (lit) { this.halo = new Dots(5); this.mesh.add(this.halo.mesh); } else this.dim(); }
      if (!lit) return;
      /* It breathes, and the darker it is where you are, the brighter it gets. */
      const t = performance.now() / 1000, beat = 0.5 + 0.5 * sin(t * 2.1), dark = clamp(CS.shared.uLamp.value, 0, 1), h = this.halo, a = lit * (0.075 + 0.04 * beat + 0.16 * dark) * (1 - this.own.uGone.value) * (1 - this.own.uIce.value * 0.7);
      this.own.uGlow.value = 0.85 + 0.2 * beat + 0.35 * dark;
      h.start(); const y = this.bones.hips.position.y - 0.94;
      h.dot(0, y + 1.35, 0, 1.5, RGB.lime, a); h.dot(0, y + 0.85, 0, 1.7, RGB.lime, a); h.dot(0, y + 0.3, 0, 1.3, RGB.lime, a * 0.8); if (jacket === SUIT) { h.dot(0, y + 1.62, 0.04, 0.8, RGB.violet, a * 0.8); h.dot(0, 0.03, 0, 1.5, RGB.lime, a * 0.7); }
      h.done();
    },
    dim() { if (this.halo) { this.mesh.remove(this.halo.mesh); this.halo.mesh.userData.away(); this.halo = null; this.own.uGlow.value = 1; } },
    dispose() { this.dim(); if (this.shine) { this.shine.away(); this.shine = null; } dispose.call(this); },
  });

  /* ================= the two emotes =================
     Where the hands were a moment ago is worked out again for every picture, so nothing has to be remembered. */
  const X0 = (y = 0, x = 0) => { const o = new T.Object3D(); o.position.set(x, y, 0); return o; };
  let doll = null;
  const { applyAct } = CS;
  const hands = (id, t) => {
    if (!doll) { const b = { hips: X0(0.94), spine: X0(0.1), armL: X0(0.42, 0.2), armR: X0(0.42, -0.2), foreL: X0(-0.28), foreR: X0(-0.28), head: X0(0.5), legL: X0(), legR: X0(), shinL: X0(), shinR: X0(), jaw: X0() }, mesh = X0(); mesh.add(b.hips); b.hips.add(b.spine); b.spine.add(b.armL, b.armR); b.armL.add(b.foreL); b.armR.add(b.foreR); doll = { bones: b, mesh }; }
    for (const n in doll.bones) doll.bones[n].quaternion.identity();
    doll.bones.hips.position.y = 0.94; doll.mesh.position.set(0, 0, 0); doll.mesh.rotation.set(0, 0, 0);
    applyAct(doll, { id, t }); doll.mesh.updateMatrixWorld(true);
    return ['foreL', 'foreR'].map((n) => doll.bones[n].localToWorld(new T.Vector3(0, -0.5, 0.01)));
  };

  /* A flame without heat around your whole body, and rings that run over the ground. */
  const FLAME = `
    varying vec3 vN, vV; varying vec2 vAt; uniform float uT, uPower;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p, float wrap) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, wrap), x1 = mod(i.x + 1.0, wrap); return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y); }`;
  const flame = () => new T.ShaderMaterial({ ...ADD, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uPower: { value: 0 } },
    vertexShader: `${FLAME}
      void main() { vAt = uv; vec3 p = position; float n = noise(vec2(uv.x * 9.0, uv.y * 2.6 - uT * 2.0), 9.0); p.xz *= 1.0 + (n - 0.5) * (0.3 + 0.7 * uv.y); p.y *= 0.55 + 0.45 * uPower + (n - 0.5) * 0.12; vec4 v = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${FLAME}
      void main() {
        float y = vAt.y, n = noise(vec2(vAt.x * 14.0, y * 3.2 - uT * 2.6), 14.0) * 0.62 + noise(vec2(vAt.x * 30.0, y * 7.0 - uT * 4.4), 30.0) * 0.38;
        float tongue = smoothstep(0.24 + y * 0.72, 0.5 + y * 0.72, n + 0.1 * (1.0 - y)) * smoothstep(0.0, 0.2, y);
        float edge = 1.0 - abs(dot(normalize(vN), normalize(vV))); edge *= edge * (1.0 - smoothstep(0.75, 1.0, edge) * 0.8);
        vec3 c = mix(mix(vec3(0.12, 1.7, 0.42), vec3(0.1, 0.95, 1.3), smoothstep(0.2, 0.6, y)), vec3(0.75, 0.2, 1.9), smoothstep(0.5, 0.95, y));
        gl_FragColor = vec4(c * tongue * (0.1 + edge * 0.85) * uPower, 1.0); ${OUT}
      }` });
  const floorRings = () => new T.ShaderMaterial({ ...ADD, uniforms: { uT: { value: 0 }, uPower: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uT, uPower;
      void main() { float r = length(vAt), q = fract(r * 2.2 - uT * 0.9), ring = pow(1.0 - abs(q * 2.0 - 1.0), 6.0), a = max(0.0, 1.0 - r); vec3 c = mix(vec3(0.12, 1.6, 0.4), vec3(0.65, 0.2, 1.7), r); gl_FragColor = vec4(c * (ring * a * 0.9 + a * a * a * 0.8) * uPower, 1.0); ${OUT} }` });
  /* What goes up over your head: more and more of it. */
  const signs = {}, SAY = [[0.9, '+100'], [2.35, '+1,000'], [3.8, '+10,000'], [5.35, '+1,000,000 aura']];
  const sign = (text) => signs[text] || (signs[text] = (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '900 74px Archivo, "Arial Black", Arial, sans-serif';
    c.height = 110; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 40; g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
    g.lineWidth = 16; g.strokeStyle = '#06130b'; g.strokeText(text, c.width / 2, 57); g.fillStyle = '#7dffa9'; g.fillText(text, c.width / 2, 57);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return { map, wide: c.width / c.height };
  })());

  class Shine {
    constructor(body) {
      this.body = body; this.group = new T.Group(); this.dots = new Dots(230); this.group.add(this.dots.mesh); body.root.add(this.group); this.free = [this.dots.mesh.userData.away];
    }
    sticks() {
      if (this.pair) return this.pair;
      const g = new T.CapsuleGeometry(0.0145, 0.2, 5, 12), make = (c) => { const m = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.5), fog: false }); this.free.push(() => m.dispose()); return m; };
      this.free.push(() => g.dispose());
      return (this.pair = ['L', 'R'].map((s, i) => { const m = new T.Mesh(g, make([LIME, PINK][i])); m.position.set(0, -0.36, 0.012); this.body.bones['fore' + s].add(m); return m; }));
    }
    fire() {
      if (this.flame) return this.flame;
      const line = [[0.5, 0.0], [0.62, 0.18], [0.68, 0.5], [0.66, 0.95], [0.57, 1.45], [0.42, 1.95], [0.24, 2.4], [0.05, 2.75]].map(([x, y]) => new T.Vector2(x, y)), g = new T.LatheGeometry(line, 40), m = flame(), g2 = new T.PlaneGeometry(3.4, 3.4), m2 = floorRings(), body = new T.Mesh(g, m), ring = new T.Mesh(g2, m2), text = new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false });
      /* The lathe counts its rings by number; the flame wants to know how high it is. */
      const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / 2.75);
      ring.rotation.x = -PI / 2; ring.position.y = 0.035; body.renderOrder = 5; ring.renderOrder = 4; body.frustumCulled = false;
      const words = new T.Sprite(text); words.renderOrder = 8; words.visible = false;
      this.group.add(ring, body, words); this.free.push(() => { for (const q of [g, m, g2, m2, text]) q.dispose(); });
      return (this.flame = { body, ring, words, all: [m, m2] });
    }
    show(id, t) {
      const { dots: d } = this, all = CS.actTime(id), glow = id === 'glow';
      this.group.visible = true; d.start();
      if (glow || this.pair) for (const m of this.sticks()) m.visible = glow;
      if (!glow || this.flame) { const f = this.fire(); f.body.visible = f.ring.visible = !glow; f.words.visible = false; }
      if (glow) {
        /* What the sticks leave behind in the air, for half a second. */
        const N = 74, LONG = 0.6, k = ease(t * 4) * ease((all - t) * 4);
        for (let i = 0; i < N; i++) { const at = t - (i / N) * LONG; if (at < 0.02) break; const f = 1 - i / N, [l, r] = hands(id, at), a = k * f * f * 0.7, s = 0.07 + 0.095 * f; d.dot(l.x, l.y, l.z, s, i % 74 < 40 ? RGB.lime : RGB.cyan, a); d.dot(r.x, r.y, r.z, s, i % 74 < 40 ? RGB.pink : RGB.violet, a); }
        const [l, r] = hands(id, t); d.dot(l.x, l.y, l.z, 0.42, RGB.lime, 0.42 * k); d.dot(r.x, r.y, r.z, 0.42, RGB.pink, 0.42 * k); d.dot(0, 0.06, 0, 2.3, RGB.lime, 0.12 * k);
      } else {
        const f = this.fire(), up = ease((t - 4.4) / 1.3) * ease((all - t) * 2), p = (0.42 * ease((t - 0.5) / 1.6) + 0.22 * ease((t - 2.4) / 1.2)) * (1 - up) * ease((all - t) * 2) + up;
        f.body.position.y = up * 0.42; for (const m of f.all) { m.uniforms.uT.value = t; m.uniforms.uPower.value = p; }
        /* Little lights that rise from the ground, faster and faster. */
        for (let i = 0; i < 46; i++) { const h = part(i * 0.618), q = part(t * (0.28 + 0.34 * h) + i * 0.377), a = i * 2.4 + t * 0.5, r = 0.42 + 0.42 * part(i * 0.755) - q * 0.16; d.dot(sin(a) * r, 0.03 + q * 2.7, cos(a) * r, 0.05 + 0.05 * h, [RGB.lime, RGB.cyan, RGB.violet][i % 3], p * sin(q * PI) * 1.15); }
        d.dot(0, 0.9 + up * 0.5, 0, 3.1, RGB.lime, 0.11 * p); d.dot(0, 1.5 + up * 0.5, 0, 2.2, RGB.violet, 0.12 * up);
        const now = SAY.filter(([at]) => t >= at).pop();
        if (now) { const w = t - now[0], last = now[1] === SAY[3][1], long = last ? all - now[0] - 0.15 : 1.35, a = ease(w * 6) * ease((long - w) * 4); if (a > 0.01) { const s = sign(now[1]), h = (last ? 0.3 : 0.2) * (1 + 0.25 * (1 - ease(w * 5))); f.words.visible = true; if (f.words.material.map !== s.map) { f.words.material.map = s.map; f.words.material.needsUpdate = true; } f.words.material.opacity = a; f.words.scale.set(h * s.wide, h, 1); f.words.position.set(0, last ? 0.58 : 2.12 + min(0.25, w * 0.16), last ? 0.45 : 0); } }
      }
      d.done();
    }
    hide() { this.group.visible = false; for (const m of this.pair || []) m.visible = false; }
    away() { this.group.removeFromParent(); for (const m of this.pair || []) m.removeFromParent(); for (const fn of this.free) fn(); }
  }
  const LIT = { glow: true, aura: true }, { pose } = CS;
  CS.pose = function (body, f, t) {
    pose(body, f, t);
    if (body.kind !== 'human') return;
    if (f.act && LIT[f.act.id]) (body.shine || (body.shine = new Shine(body))).show(f.act.id, f.act.t); else if (body.shine && body.shine.group.visible) body.shine.hide();
  };

  /* ================= the win effect ================= the lights go out, and then there is glowing paint everywhere ================= */
  const crown = (() => { const p = [], line = [[-1, 0], [1, 0], [1.22, 1.05], [0.56, 0.52], [0, 1.4], [-0.56, 0.52], [-1.22, 1.05], [-1, 0]]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1); for (let j = 0; j < n; j++) p.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return p; })();
  CS.glowSplash = function (show, x, y, z, say) {
    const CELL = CS.WIN_CELL, rand = (a, b) => a + Math.random() * (b - a), mid = y + 1.1, all = [[0.06, 1.5, 0.3], [0.75, 0.12, 1.9], [0.04, 0.85, 1.6], [1.8, 0.08, 0.65]], n = (v) => Math.round(v * show.many), any = () => all[floor(Math.random() * 4)];
    say('charge', { rate: 1.5, vol: 0.6 });
    /* Everything is drawn into one dark spot … */
    show.during(0.26, (k) => { show.solid.add({ x, y: mid, z, size: 2.5 * (1 - k * 0.75), r: 0, g: 0.004, b: 0.002, a: 0.85, life: 0, cell: CELL.dot, spin: 0 }); show.glow.add({ x, y: mid, z, size: 2.9 * (1 - k * 0.75), r: 0.15, g: 2.2, b: 0.5, life: 0, cell: CELL.ring, spin: 0 }); });
    /* … and bursts. */
    show.later(0.26, () => {
      say('splash', { vol: 1.1, rate: 0.8 }); say('squelch', { vol: 0.8 }); say('twinkle', { vol: 0.7, rate: 0.9 });
      show.glow.add({ x, y: mid, z, size: 0.5, grow: 13, life: 0.4, r: 0.2, g: 2, b: 0.55, cell: CELL.ring, spin: 0 }); show.glow.add({ x, y: mid, z, size: 5, life: 0.5, r: 0.15, g: 1.3, b: 0.4, cell: CELL.glow });
      for (let i = 0; i < n(58); i++) { const a = rand(0, TAU), v = rand(1.2, 5.4), c = any(); show.glow.add({ x, y: mid, z, vx: sin(a) * v, vy: rand(1.4, 6.2), vz: cos(a) * v, fall: 9, drag: 0.5, streak: 0.045, life: rand(0.7, 1.15), size: rand(0.1, 0.22), r: c[0], g: c[1], b: c[2], cell: CELL.dot, fade: 0.25 }); }
      /* Where it lands it stays for a while. */
      for (let i = 0; i < n(26); i++) { const a = rand(0, TAU), d = sqrt(Math.random()) * 2.6, c = any(), s = rand(0.16, 0.5); show.later(0.2 + d * 0.16, () => { show.glow.add({ x: x + sin(a) * d, y: y + 0.07, z: z + cos(a) * d, life: rand(2.2, 3.1), size: s, r: c[0] * 0.8, g: c[1] * 0.8, b: c[2] * 0.8, cell: CELL.dot, spin: 0, fade: 0.35 }); show.glow.add({ x: x + sin(a) * d, y: y + 0.1, z: z + cos(a) * d, life: 2.4, size: s * 3, r: c[0] * 0.25, g: c[1] * 0.25, b: c[2] * 0.25, cell: CELL.glow, spin: 0, fade: 0.4 }); }); }
    });
    /* A crown made of light rises out of it. */
    show.during(1.55, (k) => {
      const { fx } = show, dx = fx.eyeX - x, dz = fx.eyeZ - z, d = Math.hypot(dx, dz) || 1, rx = dz / d, rz = -dx / d, u = ease(k * 2.6), s = 0.52 * u * (1 + 0.05 * sin(k * 22)), h = y + 1.3 + 0.85 * u, a = min(1, (1 - k) * 7);
      crown.forEach(([px, py], i) => { const hot = (i / crown.length + k * 1.6) % 1 < 0.16; show.glow.add({ x: x + rx * px * s, y: h + py * s, z: z + rz * px * s, size: hot ? 0.24 : 0.15, r: hot ? 0.9 : 0.02, g: hot ? 1.3 : 0.6, b: hot ? 1 : 0.13, a, life: 0, cell: CELL.dot, spin: 0 }); });
      for (const [px, py] of [[-1.22, 1.05], [0, 1.4], [1.22, 1.05]]) show.glow.add({ x: x + rx * px * s, y: h + (py + 0.12) * s, z: z + rz * px * s, size: 0.42, r: 1.2, g: 0.3, b: 2.6, a, life: 0, cell: CELL.star, spin: 0 });
      show.glow.add({ x, y: h + 0.35, z, size: 3, r: 0.1, g: 0.9, b: 0.25, a: a * 0.5, life: 0, cell: CELL.glow, spin: 0 });
    }, 0.34);
    show.later(1.89, () => { for (let i = 0; i < n(34); i++) { const q = crown[floor(Math.random() * crown.length)], a = rand(0, TAU), c = any(); show.glow.add({ x: x + q[0] * 0.4 * cos(a), y: y + 2.15 + q[1] * 0.52, z: z + q[0] * 0.4 * sin(a), vx: rand(-1.2, 1.2), vy: rand(-0.2, 1.8), vz: rand(-1.2, 1.2), fall: 2.4, drag: 1.2, life: rand(0.6, 1.2), size: 0.11, r: c[0], g: c[1], b: c[2], cell: CELL.star, turn: 0.4, spark: rand(14, 28), fade: 0.6 }); } });
  };
})();
