/* Camera Shooter - how the jetpack, the boomerang, the portal gun and the black hole bomb of version 4.2 look and move.
   What they can do is in gadgets.js. It adds to the weapons in guns.js, to the view in view.js and to the game in main.js. */
(function () {
  const CS = window.CS, T = window.THREE, $ = (id) => document.getElementById(id), { clamp, lerp, damp, shared } = CS, { KEEN, BUILD, KIT, SWINGS, TIME, fist, grip, guard, GUNMETAL, BLACK, SILVER } = CS.forge;
  const { sin, cos, hypot, abs, min, max, random, PI } = Math, TAU = PI * 2, rand = (a, b) => a + random() * (b - a);
  const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SKY = new T.Vector3(0, 1, 0), LEAN = new T.Vector3();
  /* The first door is blue, the second one orange. For lamps, and for small lights. */
  const HUE = [[0.08, 0.42, 2.3], [2.5, 0.72, 0.06]], DYE = ['#2f8dff', '#ff8a1c'], VIOLET = [0.85, 0.3, 2.4];

  /* ================= the boomerang =================
     Made from one line: up from the end in your hand, round the bend, and on to the other end. z and y of a point at t, 0 to 1. */
  const NEAR = [0, -0.075], BEND = [0, 0.3], END = [-0.31, 0.392], TURN = 0.95, WIDE = 0.031;
  const at = (t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, k = 0.93; return [0, 1].map((i) => a * NEAR[i] + b * lerp(NEAR[i], BEND[i], k) + c * lerp(END[i], BEND[i], k) + d * END[i]); };
  function strip(from, to, more = 0) {
    const one = [], two = [], N = Math.max(3, Math.round((to - from) * 44));
    for (let i = 0; i <= N; i++) {
      const t = from + ((to - from) * i) / N, p = at(t), a = at(max(0, t - 0.01)), b = at(min(1, t + 0.01)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, e = min(t, 1 - t) / 0.05, w = WIDE * (e < 1 ? Math.sqrt(max(0.02, 1 - (1 - e) * (1 - e))) : 1) + more;
      one.push([p[0] + ((b[1] - a[1]) / l) * w, p[1] - ((b[0] - a[0]) / l) * w]); two.unshift([p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w]);
    }
    return [...one, ...two];
  }
  const WOODEN = { color: '#b9722f', rough: 0.42 }, CREAM = { color: '#f6e8c6', rough: 0.5 }, TEAL = { color: '#12968f', rough: 0.45 }, SCARLET = { color: '#cf3420', rough: 0.45 };
  CS.makeBoomerang = (k) => k.place({ rot: [0, TURN, 0] }, () => {
    const piece = (a, b, thick, look, more) => k.slab(strip(a, b, more), thick, { rot: [0, -PI / 2, 0], bevel: thick * 0.32, ...look });
    piece(0, 1, 0.0135, { ...WOODEN, ...KEEN });
    /* Painted rings, and a pattern of dots on the bend. */
    if (!KEEN.wear) { piece(0.8, 0.985, 0.0148, SCARLET, 0.0008); piece(0.3, 0.38, 0.0148, TEAL, 0.0008); piece(0.68, 0.74, 0.0148, TEAL, 0.0008); }
    for (const t of [0.285, 0.395, 0.665, 0.755, 0.79]) piece(t - 0.006, t + 0.006, 0.0152, CREAM, 0.0012);
    if (!KEEN.wear) for (let i = 0; i < 5; i++) { const [z, y] = at(0.44 + i * 0.045); for (const s of [1, -1]) k.can(0.0062, 0.0062, 0.002, { at: [s * 0.0072, y, z], rot: [0, 0, PI / 2], seg: 10, ...CREAM }); }
  });
  /* It swings like a blade, but it is really thrown: the piece called mag leaves your hand. */
  BUILD.boomerang = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt();
    CS.makeBoomerang(mag);
    body.place({ at: [0, 0, 0] }, () => fist(body, 1, { thick: 0.017 }));
    return { body, mag, blade: [0.2, 0.4], melee: true, wrists: [[0.028, -0.012, 0.05]], at: [0.215, -0.235, -0.5], lie: [-0.1, 0.95, -0.2], shine: [1, 0.86, 0.6] };
  };
  SWINGS.boomerang = [[[0.24, [0.38, 0.0, -0.28], [0.62, 0.74, 0.25]], [0.44, [0.16, -0.08, -0.62], [-0.3, 0.42, -0.86]], [0.62, [-0.06, -0.24, -0.52], [-0.78, -0.12, -0.62]]]];
  TIME.boomerang = 0.42;
  const LEAVES = 0.42;

  /* ================= the gadgets ================= */

  const inHand = (hand) => hand.place({ at: [0, -0.05, 0.022], rot: [-0.3, 0, 0] }, () => fist(hand, -1, { trigger: true, thick: 0.017 }));
  KIT.portal = () => {
    const g = new CS.Sculpt(), hand = new CS.Sculpt(), shell = { color: '#e8ecef', rough: 0.25 }, lay = (z) => ({ at: [0, 0.055, z], rot: [-PI / 2, 0, 0], seg: 20 });
    g.loft([[0, 0.012, 0.012], [0.014, 0.03, 0.031], [0.05, 0.041, 0.043], [0.1, 0.04, 0.041], [0.135, 0.03, 0.03]], { ...lay(0.062), ...shell });
    g.loft([[0, 0.0428, 0.0444], [0.012, 0.0428, 0.0444]], { ...lay(0.004), ...BLACK });
    g.loft([[0, 0.027, 0.027], [0.03, 0.024, 0.024], [0.1, 0.022, 0.022], [0.112, 0.027, 0.027], [0.12, 0.022, 0.022]], { ...lay(-0.068), ...GUNMETAL });
    /* One ring for each door. */
    for (const [i, z] of [[0, -0.098], [1, -0.132]]) g.loft([[0, 0.027, 0.027], [0.003, 0.0305, 0.0305], [0.011, 0.0305, 0.0305], [0.014, 0.027, 0.027]], { ...lay(z), color: DYE[i], glow: 2.1, rough: 0.3 });
    for (let i = 0; i < 3; i++) g.place({ at: [0, 0.055, 0], rot: [0, 0, (i * TAU) / 3] }, () => g.tube([[0, 0.036, -0.055], [0, 0.05, -0.1], [0, 0.047, -0.165], [0, 0.026, -0.2]], [0.0075, 0.0068, 0.0055, 0.003], { ...shell, seg: 9 }));
    g.ball(0.0135, { at: [0, 0.055, -0.186], color: '#ffffff', glow: 2.6, seg: 14, rows: 9 });
    g.ball([0.015, 0.012, 0.02], { at: [0, 0.099, 0.0], color: '#7ff2ff', glow: 1.4, seg: 14, rows: 9 });
    grip(g, { color: '#2b2f34', rough: 0.8 }); guard(g);
    inHand(hand);
    return { item: g, hand, wrist: [-0.03, -0.062, 0.056] };
  };

  const circle = (r, n = 26) => Array.from({ length: n + 1 }, (_, i) => [sin((i / n) * TAU) * r, 0, cos((i / n) * TAU) * r]);
  CS.makeHole = (k) => {
    k.ball(0.034, { color: '#07030f', rough: 0.05, metal: 0.4, seg: 22, rows: 14 });
    [[0.35, 0.2], [1.35, 0.6], [-0.75, 1.1]].forEach(([x, z], i) => k.place({ rot: [x, 0, z] }, () => k.tube(circle(0.0445 + i * 0.0022), i ? 0.0021 : 0.0034, i ? { color: '#c9a2ff', glow: 1.5, rough: 0.3, seg: 6 } : { ...SILVER, seg: 7 })));
    for (const s of [1, -1]) k.can(0.013, 0.016, 0.014, { at: [0, s * 0.047, 0], seg: 12, ...GUNMETAL });
    k.ball(0.0058, { at: [0, 0.058, 0], color: '#d9b8ff', glow: 3, seg: 9, rows: 6 });
  };
  KIT.blackhole = () => { const item = new CS.Sculpt(), hand = new CS.Sculpt(); item.place({ at: [0, 0.052, 0], scale: 1.12 }, () => CS.makeHole(item)); hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.03 })); return { item, hand, wrist: [-0.022, -0.01, 0.062] }; };
  Object.assign((CS.THINGS = CS.THINGS || {}), { blackhole: (k) => CS.makeHole(k) });

  /* You wear it, so there is nothing in your hand. In the shop you see it from behind, with its fire on. */
  KIT.jetpack = () => { const item = new CS.Sculpt(), { make, parts } = CS.PACKS.jet; item.place({ rot: [0.12, PI, 0] }, () => { make(item); for (const q of parts) item.place({ at: q.at, scale: [0.9, 0.62, 0.9] }, () => q.make(item)); }); return { item, hand: new CS.Sculpt(), wrist: [0, 0, 0] }; };

  /* ================= in your hands ================= */

  const A = CS.Arms.prototype, { update, moveKit } = A;
  Object.assign(A, {
    update(s) {
      const g = this.guns.boomerang, out = Boolean(s.player.rang), on = s.player.gun.id === 'boomerang';
      /* The empty hand goes down a little and waits. */
      if (g) { this.emptyK = damp(this.emptyK || 0, on && out && this.swing > TIME.boomerang * 0.7 ? 1 : 0, out ? 8 : 20, s.dt); g.spec.at[1] = -0.235 - 0.13 * this.emptyK; }
      update.call(this, s);
      if (!g || !this.now || this.now.id !== 'boomerang') return;
      this.trail.mesh.visible = false; this.trail.list.length = 0;
      g.parts.mag.visible = !out || this.swing < TIME.boomerang * LEAVES;
    },
    moveKit(p, o) {
      if (p.kit.def.jets) { this.kit(p.kit.id).root.visible = false; return; }
      if (!p.kit.def.doors) { moveKit.call(this, p, o); return; }
      const k = this.kit(p.kit.id), q = this.useT, z0 = o.tall ? -0.5 : -0.42, fired = this.useKind === 'portal' && q < 0.5, on = max(this.hold, fired ? 1 - seg(q, 0.3, 0.5) : 0);
      k.root.visible = on > 0.03;
      if (!k.root.visible) return;
      const kick = fired ? sin(clamp(q / 0.18, 0, 1) * PI) : 0;
      k.item.visible = true;
      k.root.position.set(-0.182 * o.narrow, -0.14 - 0.32 * (1 - on) + sin(this.t * 2) * 0.002, z0 - 0.07 + 0.06 * kick);
      k.root.rotation.set(0.05 + 0.24 * kick, -0.1 * o.narrow, 0.12);
    },
  });

  /* The flames on somebody's back: with a real jetpack only while it burns. A toy one glows whenever they are in the air. */
  for (const q of CS.PACKS.jet.parts) { const { move } = q; q.move = (m, t, b) => move(m, t, b.burns === undefined ? b : { flying: b.burns }); }

  /* ================= what floats in the air ================= */

  /* A door: a rim of cold or warm fire, and through it you see what is on the other side. That is a picture taken from over there,
     a few times a second, and turned so that it moves the way it should when you walk past. Slow phones only see a whirl.          */
  const FOV = 108, SEES = Math.tan((FOV * PI) / 360), SHOTS = { high: [512, 0.06], medium: [320, 0.14], low: [192, 0.45] };
  const doorStuff = () => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { uDetail: shared.uDetail, uTime: shared.uTime, uOpen: { value: 0 }, uWin: { value: 0 }, uPair: { value: 0 }, uGhost: { value: 0 }, uTint: { value: new T.Vector3() }, uOther: { value: new T.Vector3() }, uIn: { value: new T.Vector2(0, 1) }, uMid: { value: new T.Vector3() }, tSee: { value: null } },
    vertexShader: 'varying vec2 vP; varying vec3 vW; void main() { vP = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vP; varying vec3 vW; uniform sampler2D uDetail, tSee; uniform float uTime, uOpen, uWin, uPair, uGhost; uniform vec3 uTint, uOther, uMid; uniform vec2 uIn;
      void main() {
        vec2 q = vP / vec2(${CS.DOOR.wide.toFixed(3)}, ${(CS.DOOR.tall / 2).toFixed(4)}) / max(uOpen, 0.02);
        float r = length(q), a = atan(q.y, q.x);
        vec2 way = q / max(r, 0.001);
        float n1 = texture2D(uDetail, way * 0.31 + vec2(uTime * 0.09, -uTime * 0.13)).g, n2 = texture2D(uDetail, way * 0.62 - vec2(uTime * 0.21, uTime * 0.16)).g;
        float e = r - (n1 - 0.5) * 0.16 - (n2 - 0.5) * 0.08;
        float inside = smoothstep(1.0, 0.95, e), rim = exp(-pow((e - 0.985) / 0.05, 2.0)), halo = smoothstep(1.34, 0.96, r) * (1.0 - inside);
        /* The whirl: arms that turn, faster towards the middle. */
        float turn = a * 3.0 + 5.5 * log(r + 0.12) + uTime * (1.4 + 1.6 * uPair), arms = 0.5 + 0.5 * sin(turn + (n1 - 0.5) * 3.0), core = smoothstep(0.55, 0.0, r);
        vec3 deep = mix(uTint, uOther, uPair * smoothstep(0.75, 0.1, r)) * (0.07 + 0.34 * arms * arms * smoothstep(0.02, 0.5, r) + 0.5 * core * uPair);
        if (uWin > 0.0) {
          vec3 d = normalize(vW - cameraPosition), o = vW - uMid; vec2 right = vec2(-uIn.y, uIn.x);
          vec2 uv = 0.5 + 0.5 * (vec2(dot(d.xz, right), d.y) / max(dot(d.xz, uIn), 0.1) + vec2(dot(o.xz, right), o.y) / 6.0) / ${SEES.toFixed(4)};
          /* Like looking through hot air. */
          uv += (vec2(n1, n2) - 0.5) * 0.02 * smoothstep(0.5, 1.0, r);
          vec3 see = texture2D(tSee, clamp(uv, 0.004, 0.996)).rgb;
          deep = mix(deep, see * 1.05 + uTint * (0.01 + 0.3 * smoothstep(0.8, 1.0, r)), uWin * (1.0 - 0.75 * arms * smoothstep(0.5, 0.98, r)));
        }
        vec3 c = deep * inside + uTint * (rim * (1.3 + n2) + halo * 0.55) + vec3(1.0) * rim * rim * 0.55;
        float s = mix(inside, inside * (0.16 + 0.2 * arms), uGhost);
        float alpha = max(max(s, rim * mix(1.0, 0.75, uGhost)), halo * halo * 0.6);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(c, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  let doorGeo = null, core = null, disc = null, flat = null;
  const doorShape = () => doorGeo || (doorGeo = new T.PlaneGeometry(CS.DOOR.wide * 2.8, CS.DOOR.tall * 1.4));

  /* The black hole: a ball without light, a disc of fire around it, and arms on the ground that show how far it reaches. */
  const holeParts = () => {
    core = core || new T.SphereGeometry(1, 32, 20); disc = disc || new T.PlaneGeometry(2, 2); flat = flat || new T.PlaneGeometry(2, 2).rotateX(-PI / 2);
    const swirl = (arms, floor) => new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, ...(floor ? { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } : {}),
      uniforms: { uDetail: shared.uDetail, uK: { value: 0 }, uAge: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform sampler2D uDetail; uniform float uK, uAge;
        void main() {
          float r = length(vU), a = atan(vU.y, vU.x); if (r > 1.0) discard;
          float t = a * ${arms}.0 + ${floor ? '7.0' : '4.0'} * log(r + 0.05) + uAge * ${floor ? '5.0' : '11.0'}, w = 0.5 + 0.5 * sin(t);
          vec2 g = vec2(cos(t / ${arms}.0), sin(t / ${arms}.0)) * (0.3 + r * 0.5); float n = texture2D(uDetail, g + uAge * 0.05).g;
          ${floor ? 'float k = pow(w, 3.0) * (0.35 + n) * smoothstep(1.0, 0.75, r) * smoothstep(0.03, 0.25, r) * (0.75 - 0.35 * r) + smoothstep(0.03, 0.0, abs(r - 0.97)) * 0.5; vec3 c = mix(vec3(1.0, 0.45, 2.4), vec3(0.3, 0.12, 1.4), r);'
      : 'float k = smoothstep(0.3, 0.38, r) * pow(1.0 - r, 1.3) * (0.55 + 1.3 * w * n) * 2.4; vec3 c = mix(vec3(3.0, 2.2, 2.6), vec3(0.8, 0.16, 2.2), smoothstep(0.34, 0.9, r));'}
          gl_FragColor = vec4(c * k * uK, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const ball = new T.Mesh(core, new T.ShaderMaterial({
      uniforms: { uK: { value: 1 } }, vertexShader: 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 vN, vV; uniform float uK; void main() { float e = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), 4.0); gl_FragColor = vec4(vec3(1.5, 0.7, 2.8) * e * uK, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    })), ring = new T.Mesh(disc, swirl(3, false)), arms = new T.Mesh(flat, swirl(5, true));
    ring.renderOrder = 6; arms.renderOrder = 3;
    return { ball, ring, arms };
  };

  /* A boomerang that flies: the same model, but flat and turning around its middle. */
  let thrown = null, coat = null;
  const rangMesh = (view, mine) => {
    const own = mine && view.arms && !view.arms.gone ? view.arms.gun('boomerang') : null;
    if (!own && !thrown) { const k = new CS.Sculpt(); CS.makeBoomerang(k); thrown = k.geometry(); coat = CS.surface({ scale: 5.5, bump: 0.3, rim: '#1a1c1c' }); }
    const m = new T.Mesh(own ? own.parts.mag.geometry : thrown, own ? own.parts.mag.material : coat), pivot = new T.Group(), lean = new T.Group();
    m.quaternion.setFromEuler(new T.Euler(0, 0, PI / 2)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, -TURN, 0)));
    m.position.set(0.24, 0, 0.09); m.castShadow = true; m.frustumCulled = false;
    pivot.add(m); lean.add(pivot);
    return { root: lean, pivot };
  };

  const Fx = CS.Fx.prototype, { nades } = Fx;
  Fx.nades = function (list) {
    if (!list.some((n) => n.kind === 'hole')) { nades.call(this, list); return; }
    nades.call(this, list.filter((n) => n.kind !== 'hole'));
    for (const n of list) if (n.kind === 'hole') { const m = this.thing(n, 'blackhole'); m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin, n.spin * 0.6, 0); m.scale.setScalar(1.6); this.glow(n.x, n.y, n.z, 0.75, VIOLET, 0.8); }
  };

  const V = CS.View.prototype, old = { update: V.update, render: V.render, restart: V.restart, dispose: V.dispose, on_blast: V.on_blast, on_hurt: V.on_hurt }, W = new T.Vector3();
  Object.assign(V, {
    /* ---------- the doors ---------- */
    doorOf(key) {
      const all = this.doors || (this.doors = new Map());
      let d = all.get(key);
      if (!d) { d = { mesh: new T.Mesh(doorShape(), doorStuff()), born: this.t, seen: -9, shot: null, key }; d.mesh.renderOrder = 5; d.mesh.frustumCulled = false; all.set(key, d); this.scene.add(d.mesh); }
      return d;
    },
    dropDoor(d) { this.scene.remove(d.mesh); d.mesh.material.dispose(); if (d.shot) d.shot.dispose(); this.doors.delete(d.key); },
    stand(d, q, open) {
      const u = d.mesh.material.uniforms;
      d.mesh.position.set(q.x + sin(q.yaw) * 0.012, q.y + CS.DOOR.tall / 2 + 0.02, q.z + cos(q.yaw) * 0.012); d.mesh.rotation.y = q.yaw;
      u.uOpen.value = open; u.uMid.value.copy(d.mesh.position); u.uTint.value.set(...HUE[q.k]); u.uOther.value.set(...HUE[1 - q.k]);
      return u;
    },
    doorStep(dt) {
      const { game, fx, me } = this, list = game.portals || [], here = new Set();
      for (const q of list) {
        const key = q.by + '/' + q.k, d = this.doorOf(key), pair = list.find((p) => p.by === q.by && p.k !== q.k);
        here.add(key);
        /* Somebody put it somewhere else: it opens again. */
        if (d.at && hypot(d.at[0] - q.x, d.at[1] - q.y, d.at[2] - q.z) > 0.02) { d.born = this.t; d.seen = -9; }
        d.at = [q.x, q.y, q.z]; d.q = q; d.pair = pair || null;
        const age = this.t - d.born, k = seg(age, 0, 0.32), u = this.stand(d, q, k * (1 + 0.1 * sin(min(1, age / 0.5) * PI))), nx = sin(q.yaw), nz = cos(q.yaw), front = (this.eye.x - q.x) * nx + (this.eye.z - q.z) * nz > 0 ? -1 : 1;
        u.uIn.value.set(nx * front, nz * front); u.uGhost.value = 0;
        u.uPair.value = damp(u.uPair.value, pair ? 1 : 0, 6, dt); u.uWin.value = damp(u.uWin.value, pair && d.shot && d.seen > 0 ? 1 : 0, 7, dt);
        fx.glow(q.x + nx * 0.25, q.y + 0.1, q.z + nz * 0.25, 1.9, HUE[q.k], 0.16 * k);
        if (dt && random() < 0.35 * fx.many) { const a = rand(0, TAU), w = CS.DOOR.wide, h = CS.DOOR.tall / 2, x = cos(a) * w, y = sin(a) * h; fx.lit.add({ x: q.x + nz * x + nx * 0.03, y: q.y + h + y, z: q.z - nx * x + nz * 0.03, vx: nz * cos(a) * 0.5 + nx * rand(0, 0.5), vy: sin(a) * 0.5 + rand(0, 0.5), vz: -nx * cos(a) * 0.5 + nz * rand(0, 0.5), life: rand(0.25, 0.6), size: rand(0.02, 0.05), r: HUE[q.k][0], g: HUE[q.k][1], b: HUE[q.k][2], cell: 6 }); }
      }
      /* Where the next one would stand. */
      const g = me && me.ghost && game.time - me.ghost.t < 0.12 ? me.ghost : null;
      if (g) { const d = this.doorOf('ghost'), u = this.stand(d, g, 1); u.uGhost.value = 1; u.uIn.value.set(-sin(g.yaw), -cos(g.yaw)); here.add('ghost'); }
      for (const d of [...(this.doors || new Map()).values()]) if (!here.has(d.key)) this.dropDoor(d);
    },
    /* Take one of those pictures from the other side, if it is time for the next one. */
    peek() {
      const { game, renderer: r } = this, how = SHOTS[this.world.level];
      if (!how || !this.doors || this.world.real || this.indoors || !(game.portals || []).length) return;
      if (this.canPeek === undefined) this.canPeek = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType;
      const now = performance.now() / 1000, dir = this.camera.getWorldDirection(W), f = [dir.x, dir.z];
      let next = null;
      for (const d of this.doors.values()) {
        if (!d.pair || now - d.seen < how[1]) continue;
        const x = d.q.x - this.eye.x, z = d.q.z - this.eye.z, far = hypot(x, z);
        if (far > 30 || (far > 1.5 && (x * f[0] + z * f[1]) / far < 0.25)) continue;
        if (!next || d.seen < next.seen) next = d;
      }
      if (!next) return;
      const p = next.pair, nx = sin(p.yaw), nz = cos(p.yaw), cam = this.scout || (this.scout = new T.PerspectiveCamera(FOV, 1, 0.08, 230)), auto = r.shadowMap.autoUpdate, was = r.getRenderTarget(), hide = [...this.doors.values()].filter((d) => d.key === 'ghost' || d.q === p || d.pair === null);
      if (next.shot && next.shot.width !== how[0]) { next.shot.dispose(); next.shot = null; }
      next.shot = next.shot || new T.WebGLRenderTarget(how[0], how[0], { type: this.canPeek, stencilBuffer: false, generateMipmaps: false });
      next.mesh.material.uniforms.tSee.value = null;
      cam.position.set(p.x + nx * 0.1, p.y + CS.DOOR.tall / 2 + 0.02, p.z + nz * 0.1); cam.rotation.set(0, Math.atan2(-nx, -nz), 0);
      for (const d of hide) d.mesh.visible = false;
      const wins = [...this.doors.values()].map((d) => d.mesh.material.uniforms.uWin), kept = wins.map((u) => u.value);
      /* No door inside a door. */
      for (const u of wins) u.value = 0;
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(next.shot); r.clear(); r.render(this.scene, cam); r.setRenderTarget(was);
      r.shadowMap.autoUpdate = auto;
      wins.forEach((u, i) => { u.value = kept[i]; });
      for (const d of hide) d.mesh.visible = true;
      next.mesh.material.uniforms.tSee.value = next.shot.texture;
      next.seen = now;
    },
    render(withArms, vault) { if (!vault && this.doors && this.doors.size > 1) this.peek(); old.render.call(this, withArms, vault); },

    on_portal({ by, door: q }) {
      const mine = this.me && by === this.me.id, c = HUE[q.k], h = q.y + CS.DOOR.tall / 2;
      if (mine) { this.arms.used('portal'); const m = this.gunHand(); this.fx.tracer(m, [q.x, h, q.z], c.map((v) => v * 1.4), 0.05, 1); this.fx.glow(...m, 0.5, c, 1); }
      this.sound.play('portal', { x: q.x, z: q.z, vol: 1.2, far: 40, rate: q.k ? 0.84 : 1, vary: 0.02 });
      if (mine) this.sound.play('zap', { vol: 0.5, rate: q.k ? 0.85 : 1 });
      this.fx.spark(q.x, h, q.z, [q.n[0] * 0.6, 0.2, q.n[1] * 0.6], 18, c, 4);
      this.fx.lit.add({ x: q.x, y: h, z: q.z, size: 0.6, grow: 4, life: 0.35, r: c[0], g: c[1], b: c[2], a: 0.7, spin: 0, cell: 3 });
    },
    /* The nose of the portal gun, out in the world. */
    gunHand() {
      const k = this.arms.kits.portal, m = Math.tan((this.camera.fov * PI) / 360) / Math.tan((this.arms.camera.fov * PI) / 360), v = this.v.set(0, 0.055, -0.2);
      if (this.behind && this.double) return this.handOf(this.me.id, true);
      this.camera.updateMatrixWorld();
      if (k && k.root.visible) { v.applyMatrix4(k.root.matrixWorld); v.x *= m; v.y *= m; } else v.set(-0.16, -0.12, -0.6);
      v.applyMatrix4(this.camera.matrixWorld);
      return [v.x, v.y, v.z];
    },
    gush(q, n = 12) { const c = HUE[q.k], nx = sin(q.yaw), nz = cos(q.yaw); for (let i = 0; i < n * this.fx.many; i++) this.fx.lit.add({ x: q.x + nz * rand(-0.4, 0.4), y: q.y + rand(0.2, 1.9), z: q.z - nx * rand(-0.4, 0.4), vx: nx * rand(0.5, 3.5), vy: rand(-0.3, 0.8), vz: nz * rand(0.5, 3.5), life: rand(0.2, 0.5), size: rand(0.03, 0.08), drag: 3, r: c[0], g: c[1], b: c[2], cell: 0 }); },
    on_ported({ by, foe, a, b }) {
      const mine = !foe && this.me && by === this.me.id;
      this.gush(b, mine ? 8 : 14); this.gush(a, 8);
      if (mine) {
        this.sound.play('through', { vol: 0.9 });
        /* From behind it must not fly across the map with you. */
        this.backY = this.backFar = undefined;
        if (this.double) { this.double.px = this.me.x; this.double.pz = this.me.z; }
        this.fx.shake = max(this.fx.shake, 0.12);
        return;
      }
      this.sound.play('through', { x: b.x, z: b.z, vol: 0.8, rate: 1.15 });
      if (foe) this.sound.play('through', { x: a.x, z: a.z, vol: 0.5, rate: 0.9, gap: 0 });
    },
    on_whoosh({ a, b }) { this.gush(b, 10); this.gush(a, 6); this.sound.play('through', { x: b.x, z: b.z, vol: 0.7, rate: 1.4, gap: 0.05 }); },
    on_doorgone({ door: q }) { this.gush({ ...q }, 16); this.sound.play('portal', { x: q.x, z: q.z, vol: 0.8, rate: 0.6 }); },
    on_beyond({ from, end, wall, weapon }) {
      this.fx.tracer(from, end, weapon === 'raygun' ? [0.7, 2.8, 1.3] : [2.4, 1.6, 0.75]);
      if (wall) this.fx.impact(end, wall);
    },

    /* ---------- the boomerang ---------- */
    on_rang({ by, rang: r }) {
      const mine = this.me && by === this.me.id;
      if (mine) { this.arms.slashed('boomerang'); if (this.double) this.double.cut = this.game.time; }
      this.sound.play('swish', { ...(mine ? {} : { x: r.x, z: r.z }), vol: 0.8, rate: 0.8 });
    },
    on_caught({ by, home }) { if (!home || !this.me || by !== this.me.id) return; this.sound.play('caught', { vol: 0.8 }); if (this.me.gun.id === 'boomerang') this.arms.kick = max(this.arms.kick, 0.02); },
    on_rangclack({ x, y, z, n }) { this.sound.play('clack', { x, z, vol: 0.9 }); this.fx.spark(x, y, z, n, 7, [2, 1.6, 1], 3.5); },
    on_fetched({ drop: q }) { this.fx.spark(q.x, 0.5, q.z, [0, 1, 0], 8, [0.8, 1.8, 1.2], 3); },
    rangStep(dt) {
      const list = this.game.rangs || [], all = this.flyers || (this.flyers = new Map()), { fx } = this;
      for (const r of list) {
        let q = all.get(r);
        if (!q) { q = rangMesh(this, r.mine && this.me); all.set(r, q); this.scene.add(q.root); }
        /* In your hand until the arm is far enough forward. */
        const hidden = r.mine && this.me && r.age < TIME.boomerang * LEAVES * 0.5 && !this.behind;
        q.root.visible = !hidden;
        /* Lying flat you would only see its edge. So it leans towards whoever looks, and far away it is drawn a bit bigger. */
        const c = this.camera.position, away = hypot(c.x - r.x, c.y - r.y, c.z - r.z) || 1, big = 1 + clamp((away - 3) * 0.08, 0, 0.9);
        LEAN.set((c.x - r.x) / away, (c.y - r.y) / away + 0.75 + 0.2 * sin(r.age * 2.4), (c.z - r.z) / away).normalize();
        q.root.position.set(r.x, r.y, r.z); q.root.quaternion.setFromUnitVectors(SKY, LEAN); q.root.scale.setScalar(1.55 * big); q.pivot.rotation.y = -r.spin;
        if (!hidden) {
          /* A bright ribbon along the way it came, and a glow around the blades. Lights show up one picture later, so they are put one step ahead. */
          const l = q.last || r, dx = r.x - l.x, dy = r.y - l.y, dz = r.z - l.z, far = hypot(dx, dy, dz);
          if (dt && far > 0.02 && far < 6) for (const [wide, a] of [[0.05, 0.9], [0.16, 0.28]]) fx.lit.add({ x: r.x + dx * 0.4, y: r.y + dy * 0.4, z: r.z + dz * 0.4, lx: dx * 1.08, ly: dy * 1.08, lz: dz * 1.08, size: wide * big, life: 0.26, r: 2.3, g: 1.45, b: 0.5, a, cell: 5, spin: 0 });
          fx.dot(r.x + dx, r.y + dy, r.z + dz, 0.62 * big, [1.7, 1.1, 0.45], 0.12, 'ring');
        }
        q.last = { x: r.x, y: r.y, z: r.z };
        if (dt) this.sound.play('whir', { ...(r.mine && this.me ? { vol: 0.5 / (1 + hypot(r.x - this.eye.x, r.z - this.eye.z) * 0.1), x: r.x, z: r.z } : { x: r.x, z: r.z, vol: 0.6 }), gap: 0.13, vary: 0.05 });
      }
      for (const [r, q] of all) if (!list.includes(r)) { this.scene.remove(q.root); all.delete(r); }
      /* What is in the air is not in anybody's hand. */
      const gone = new Set(list.map((r) => (r.mine && !this.me ? 'you' : r.by)));
      const empty = (b, id) => { if (b && b.held) for (const m of b.held) m.visible = !(b.has === 'boomerang' && gone.has(id)); };
      if (this.anyRang || list.length) { for (const [id, q] of this.peers) empty(q.body, id); for (const [f, b] of this.bodies) if (f.kind === 'human') empty(b, f.id === 'rival' ? 'rival' : f.who || f.id); if (this.double && this.me) empty(this.double.body, this.me.id); }
      this.anyRang = list.length > 0;
    },

    /* ---------- the black hole ---------- */
    on_hole({ hole: q }) { this.sound.play('holein', { x: q.x, z: q.z, vol: 1.6, far: 46, echo: true, vary: 0 }); this.fx.lit.add({ x: q.x, y: q.y, z: q.z, size: 5, grow: -13, life: 0.36, r: 0.7, g: 0.3, b: 2, a: 0.8, spin: 0, cell: 3 }); },
    holeStep(dt) {
      const list = this.game.holes || [], all = this.pits || (this.pits = new Map()), { fx } = this, H = CS.HOLE;
      for (const q of list) {
        let p = all.get(q);
        if (!p) { p = holeParts(); all.set(q, p); this.scene.add(p.ball, p.ring, p.arms); }
        const on = seg(q.t, 0, 0.35), last = clamp((q.t - H.lasts + 0.35) / 0.35, 0, 1), size = (0.34 + 0.03 * sin(q.t * 23)) * on * (1 - 0.75 * last * last), k = on * (1 + 1.6 * last);
        p.ball.position.set(q.x, q.y, q.z); p.ball.scale.setScalar(max(0.01, size));
        p.ring.position.copy(p.ball.position); p.ring.rotation.set(-PI / 2 + 0.42, 0.16, 0); p.ring.scale.setScalar(max(0.01, size * 3.1));
        p.arms.position.set(q.x, q.floor + 0.035, q.z); p.arms.scale.setScalar(H.pull * (0.35 + 0.65 * on));
        for (const m of [p.ring, p.arms]) { m.material.uniforms.uK.value = k * (m === p.arms ? 0.8 - 0.6 * last : 1); m.material.uniforms.uAge.value = q.t; }
        fx.dot(q.x, q.y, q.z, size * 3.3, [1.3, 0.75, 2.6], 0.85 * on, 'ring'); fx.glow(q.x, q.y, q.z, 3.2 * on, VIOLET, 0.32 + 0.4 * last);
        /* Dust and sparks from all around fall into it. */
        if (dt) for (let i = 0; i < 3 * fx.many; i++) {
          const a = rand(0, TAU), far = rand(1.6, H.pull * 0.85), v = far / 0.55, y = q.floor + rand(0.05, 1.9), x = q.x + sin(a) * far, z = q.z + cos(a) * far, vx = -sin(a) * v + cos(a) * v * 0.55, vz = -cos(a) * v - sin(a) * v * 0.55;
          if (i % 3) fx.lit.add({ x, y, z, vx: vx * 0.7, vy: (q.y - y) / 0.6, vz: vz * 0.7, life: 0.5, size: 0.022, streak: 0.05, r: 1.5, g: 0.8, b: 2.8, a: 0.9, cell: 6 });
          else fx.dull.add({ x, y: q.floor + 0.1, z, vx: vx * 0.6, vy: (q.y - q.floor) / 0.8, vz: vz * 0.6, life: 0.6, size: 0.16, grow: -0.1, r: 0.2, g: 0.18, b: 0.22, a: 0.4, cell: 1 });
        }
        const near = 1 - hypot(q.x - this.eye.x, q.z - this.eye.z) / 13;
        if (near > 0) fx.shake = max(fx.shake, 0.07 * near * (1 + 2 * last));
      }
      for (const [q, p] of all) if (!list.includes(q)) { this.dropPit(p); all.delete(q); }
    },
    dropPit(p) { this.scene.remove(p.ball, p.ring, p.arms); for (const m of [p.ball, p.ring, p.arms]) m.material.dispose(); },
    on_blast(d) {
      if (d.kind !== 'hole') { old.on_blast.call(this, d); return; }
      const { fx } = this, { x, y, z, radius } = d;
      fx.lit.add({ x, y, z, size: radius * 2.1, life: 0.2, r: 1.5, g: 0.8, b: 2.8, a: 0.85, spin: 0, cell: 2 });
      for (const [grow, life, a] of [[15, 0.42, 0.9], [9, 0.6, 0.5]]) fx.lit.add({ x, y, z, size: 0.5, grow, life, r: 1, g: 0.45, b: 2.8, a, spin: 0, cell: 3 });
      fx.spark(x, y, z, [0, 0.35, 0], 46, [1.8, 0.9, 3.2], 13);
      for (let i = 0; i < 16 * fx.many; i++) { const a = rand(0, TAU), v = rand(2, 7); fx.dull.add({ x, y: y - 0.4, z, vx: sin(a) * v, vy: rand(0.2, 2.6), vz: cos(a) * v, drag: 3, life: rand(0.6, 1.3), size: rand(0.25, 0.5), grow: 0.9, r: 0.17, g: 0.12, b: 0.24, a: 0.55, cell: 1 }); }
      fx.shakeAt(x, z, 1.3);
      this.sound.play('boom', { x, z, vol: 1.6, far: 70, echo: true, gap: 0.05, rate: 0.72 }); this.sound.play('holeout', { x, z, vol: 1.3, far: 60, echo: true });
    },
    on_hurt(d) { old.on_hurt.call(this, d); if (d.info.weapon === 'boomerang') this.sound.play('whack', { x: d.foe.x, z: d.foe.z, vol: 0.9, rate: 1.25 }); },

    /* ---------- the jetpack ---------- */
    on_jet({ by, on }) { if (this.me && by === this.me.id) this.sound.play(on ? 'jetup' : 'jetout', { vol: on ? 0.8 : 0.55 }); },
    on_jetdry() { this.sound.play('jetout', { vol: 0.9, rate: 0.7, gap: 0 }); },
    fumes(x, y, z, yaw, mine, dt) {
      const { fx, game } = this, s = sin(yaw), c = cos(yaw);
      for (const e of [1, -1]) {
        const px = x - s * 0.24 + c * e * 0.11, pz = z - c * 0.24 - s * e * 0.11, py = y + 0.84;
        if (!mine || this.behind) fx.glow(px, py - 0.15, pz, 0.5, [2.2, 0.9, 0.25], 0.7);
        for (let i = 0; i < 2 * fx.many; i++) fx.lit.add({ x: px, y: py - 0.1, z: pz, vx: rand(-0.5, 0.5), vy: -rand(4, 7.5), vz: rand(-0.5, 0.5), life: rand(0.08, 0.2), size: rand(0.08, 0.15), grow: 0.35, r: 2.6, g: 1.15, b: 0.3, a: 0.75, cell: 0 });
        if (random() < 0.5 * fx.many) fx.dull.add({ x: px, y: py - 0.5, z: pz, vx: rand(-0.4, 0.4), vy: -rand(1, 2.4), vz: rand(-0.4, 0.4), drag: 1.6, life: rand(0.5, 1), size: rand(0.1, 0.18), grow: 0.55, r: 0.5, g: 0.49, b: 0.47, a: 0.22, cell: 1 });
      }
      const floor = game.floorAt(x, z, y + 0.1);
      if (y - floor < 2.4 && random() < 0.6 * fx.many) { const a = rand(0, TAU), v = rand(1.5, 3.2); fx.dull.add({ x: x + sin(a) * 0.3, y: floor + 0.08, z: z + cos(a) * 0.3, vx: sin(a) * v, vy: rand(0.1, 0.5), vz: cos(a) * v, drag: 2.4, life: rand(0.5, 0.9), size: rand(0.14, 0.26), grow: 0.7, r: 0.42, g: 0.39, b: 0.35, a: 0.3, cell: 1 }); }
      if (dt) this.sound.play('jet', { ...(mine ? {} : { x, z }), vol: mine ? 0.55 : 0.7, gap: 0.2, vary: 0.12 });
    },
    jetStep(dt) {
      const { me, game } = this;
      if (me && me.flying) { this.fumes(me.x, me.y, me.z, me.yaw + PI, true, dt); this.fx.shake = max(this.fx.shake, 0.035); }
      for (const p of game.players) if (!p.me && p.jet === 2 && p.alive && !p.away) this.fumes(p.x, p.y || 0, p.z, p.yaw + PI, false, dt);
    },

    update(dt, me, o) {
      old.update.call(this, dt, me, o);
      const { game } = this;
      if (this.doors || (game.portals || []).length || (me && me.ghost)) this.doorStep(dt);
      if ((this.flyers && this.flyers.size) || (game.rangs || []).length || this.anyRang) this.rangStep(dt);
      if ((this.pits && this.pits.size) || (game.holes || []).length) this.holeStep(dt);
      if (dt) this.jetStep(dt);
    },
    putDown() {
      for (const d of [...(this.doors || new Map()).values()]) this.dropDoor(d);
      for (const q of (this.flyers || new Map()).values()) this.scene.remove(q.root);
      for (const p of (this.pits || new Map()).values()) this.dropPit(p);
      this.doors = this.flyers = this.pits = null; this.anyRang = false;
    },
    restart(game) { this.putDown(); old.restart.call(this, game); },
    dispose() { this.putDown(); old.dispose.call(this); },
  });

  /* ================= in the game ================= */

  (CS.ADDONS = CS.ADDONS || []).push({
    on_jet({ by, on, first }) { if (by !== this.me.id || !on) return; this.buzz(18); if (first) { this.tally('flights'); this.missions(); } },
    on_jetdry() { if ((this.set.more.flights || 0) < 8) this.hud.tip('Empty. It fills up again on the ground', 2.2); this.buzz(40); },
    on_nodoor({ why }) { this.hud.tip(why, 1.8); this.sound.play('empty', { vol: 0.5, rate: 0.8 }); },
    on_portal({ by }) {
      if (by !== this.me.id) return;
      this.buzz(25);
      if (this.game.portals.filter((q) => q.by === by).length === 1 && (this.set.more.doors || 0) < 5) this.hud.tip('Now make the second one', 2.6);
      else if ((this.set.more.doors || 0) < 2) this.hud.tip('Walk in at one, come out at the other', 3);
    },
    on_ported({ by, foe, b }) {
      if (foe || by !== this.me.id) return;
      this.buzz(30); this.tally('doors'); this.missions();
      const w = $('warp');
      w.style.setProperty('--dye', DYE[b.k]);
      if (w.animate) w.animate([{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 480, easing: 'ease-out' });
    },
    on_fetched() { this.tally('fetched'); this.missions(); },
    on_caught({ by, home }) { if (home && by === this.me.id) this.buzz(14); },
    /* The first few times you are told how it works. */
    hintGadget(game) {
      const { me, set, input } = this, more = set.more, key = (id, word) => (input.isTouch || input.isPad ? word : input.label(id)), { def } = me.kit;
      const line = def.jets && (more.flights || 0) < 5 ? `Jetpack: hold ${key('jump', 'the jump button')} to fly` : def.doors && (more.doors || 0) < 4 ? `Portal gun: hold ${key('kit', 'its button')}, aim, let go. Do it twice`
        : def.throws === 'hole' && (more.blackhole || 0) < 5 ? 'Black hole: throw it where most of them are' : me.guns[2] && me.guns[2].def.comes && (more.boomerang || 0) < 3 ? 'Your boomerang is with your weapons. It always comes back' : '';
      if (line) setTimeout(() => { if (this.game === game && this.playing && me.alive) this.hud.tip(line, 5); }, 2600);
    },
  });
})();
