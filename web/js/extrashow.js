/* Camera Shooter - how the umbrella, the jelly grenade and the invisible cloak of version 4.5 look and sound.
   What they can do is in extras.js. It adds to the weapons in guns.js, to the view in view.js and to the game in main.js. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp, shared } = CS, { KIT, fist, BLACK, SILVER } = CS.forge;
  const { sin, cos, hypot, abs, min, max, random, PI, exp } = Math, TAU = PI * 2, rand = (a, b) => a + random() * (b - a);
  const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ================= the umbrella =================
     A clear one with orange panels, so that you still see who is coming. It points up its own y; the cloth is one metre wide. */
  const RIBS = 8, CLOTH = 0.5, BOW = 1.12;
  const edge = (t) => { const a = t * BOW; return [(sin(a) / sin(BOW)) * CLOTH, -(1 - cos(a)) * CLOTH * 0.92]; };
  const canopy = (clear) => {
    const p = [], n = [], c = [], index = [], rows = 7, cols = 5, tone = new T.Color(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
    const spot = (t, rib, u, out) => {
      const { 0: r, 1: y } = edge(t), sag = 4 * u * (1 - u), turn = ((rib + u) / RIBS) * TAU, far = r * (1 - 0.055 * sag * t) * lerp(1, cos(PI / RIBS) / cos((u - 0.5) * (TAU / RIBS)), 0.35);
      return out.set(sin(turn) * far, y + 0.055 * sag * t ** 5 - 0.012 * sag * t, cos(turn) * far);
    };
    for (let rib = 0; rib < RIBS; rib++) {
      const base = p.length / 3, bright = rib % 2 === 0;
      for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++) {
        const t = (i / rows) ** 0.8, u = k / cols, hem = t > 0.9 ? 1 : 0, seam = k === 0 || k === cols ? 1 : 0;
        spot(t, rib, u, v); p.push(v.x, v.y, v.z);
        spot(min(1, t + 0.02), rib, u, a).sub(spot(max(0, t - 0.02), rib, u, b)); const q = b.set(cos(((rib + u) / RIBS) * TAU), 0, -sin(((rib + u) / RIBS) * TAU)); v.crossVectors(a, q).normalize(); if (v.y < 0) v.negate(); n.push(v.x, v.y, v.z);
        tone.set(hem ? '#ff7a12' : bright ? '#ff9a35' : '#f4fbff');
        c.push(tone.r, tone.g, tone.b, clear ? (hem ? 0.78 : bright ? 0.26 : 0.1) + seam * 0.16 : hem ? 1 : bright ? 0.95 : 0.9);
      }
      for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) { const q = base + i * (cols + 1) + k; index.push(q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(index);
    return g;
  };
  const ribsOf = (k) => {
    for (let i = 0; i < RIBS; i++) k.place({ rot: [0, (i / RIBS) * TAU, 0] }, () => {
      k.tube([0.02, 0.3, 0.55, 0.8, 1].map((t) => { const { 0: r, 1: y } = edge(t); return [0, y - 0.008, r]; }), 0.0042, { ...SILVER, seg: 5 });
      const { 0: r, 1: y } = edge(0.52); k.tube([[0, -0.3, 0.012], [0, y - 0.012, r]], 0.0032, { ...SILVER, seg: 4 });
      const { 0: er, 1: ey } = edge(1); k.ball(0.011, { at: [0, ey - 0.008, er + 0.004], color: '#ffffff', rough: 0.3, seg: 7, rows: 5 });
    });
    k.can(0.02, 0.017, 0.035, { at: [0, -0.3, 0], seg: 10, ...BLACK });
  };
  const shaftOf = (k) => {
    k.can(0.0085, 0.0085, 0.86, { at: [0, -0.39, 0], seg: 9, ...SILVER });
    k.loft([[0, 0.03, 0.03], [0.014, 0.022, 0.022], [0.03, 0.01, 0.01], [0.1, 0.004, 0.004]], { at: [0, -0.004, 0], seg: 12, color: '#ff7a12', rough: 0.35 });
    k.can(0.0165, 0.0145, 0.13, { at: [0, -0.83, 0], seg: 11, color: '#2b2622', rough: 0.55 });
    k.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI * 1.06; return [0, -0.89 - sin(a) * 0.055, 0.05 - cos(a) * 0.05]; }), 0.0145, { color: '#2b2622', rough: 0.55, seg: 9 });
  };
  let parts = null;
  const shapes = () => {
    if (parts) return parts;
    const ribs = new CS.Sculpt(), shaft = new CS.Sculpt(); ribsOf(ribs); shaftOf(shaft);
    return (parts = { clear: canopy(true), full: canopy(false), ribs: ribs.geometry(), shaft: shaft.geometry() });
  };
  const cloth = (fog) => { const m = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false }); return fog ? CS.fogged(m) : m; };
  /* One umbrella: top opens and closes, and wob is how hard it was just hit. */
  const makeUmbrella = (stuff, skin, clear) => {
    const s = shapes(), root = new T.Group(), top = new T.Group(), c = new T.Mesh(clear ? s.clear : s.full, skin), r = new T.Mesh(s.ribs, stuff), h = new T.Mesh(s.shaft, stuff);
    c.renderOrder = 4; if (!clear) c.castShadow = h.castShadow = true;
    for (const m of [c, r, h]) m.frustumCulled = false;
    top.add(c, r); root.add(top, h);
    return { root, top, cloth: c, k: 0 };
  };
  /* k: 0 is closed, 1 is open, below 0 it is inside out. */
  const spread = (u, k, wob = 0) => { const wide = lerp(0.13, 1, abs(k)) * (1 + 0.05 * wob); u.top.scale.set(wide, (k < 0 ? -0.55 : lerp(1.55, 1, k)) * (1 - 0.1 * wob), wide); };
  /* For the shop: open, and all of it solid. */
  KIT.umbrella = () => {
    const item = new CS.Sculpt(), g = canopy(false), q = g.attributes, list = [...q.position.array], dyes = q.color.array;
    item.place({ rot: [0.5, 0, 0.35] }, () => {
      const paint = (x, y, z, a, b, c, i) => ({ color: new T.Color(dyes[i * 4], dyes[i * 4 + 1], dyes[i * 4 + 2]) }), tris = [...g.index.array], back = tris.slice().reverse();
      item.raw(list, [...q.normal.array], tris, { paint, rough: 0.5 }); item.raw(list.map((v, i) => (i % 3 === 1 ? v - 0.004 : v * 0.992)), [...q.normal.array].map((v) => -v), back, { paint, rough: 0.6 });
      ribsOf(item); shaftOf(item);
    });
    g.dispose();
    const hand = new CS.Sculpt(); hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.017 }));
    return { item, hand, wrist: [-0.022, -0.01, 0.062] };
  };

  /* ================= the jelly ================= */
  /* Strawberry, lime, blueberry and orange. */
  const DYES = ['#ff3d63', '#5ddc3c', '#4d7dff', '#ffa01e'], LIGHT = [[2.2, 0.35, 0.6], [0.6, 2, 0.35], [0.4, 0.75, 2.4], [2.3, 1.1, 0.2]];
  const PUD = [[0, 1], [0.06, 1.035], [0.2, 1.0], [0.42, 0.93], [0.68, 0.84], [0.86, 0.75], [0.96, 0.64], [1, 0.48], [1.005, 0.25], [1, 0.02]];
  CS.makeJelly = (k, dye, r, h, o = {}) => {
    const S = o.seg || 48, p = [], t = [];
    for (const [y, w] of PUD) for (let s = 0; s < S; s++) { const a = (s / S) * TAU, f = 1 + 0.04 * cos(a * 12) * (1 - y ** 4); p.push(sin(a) * w * r * f, y * h, cos(a) * w * r * f); }
    for (let i = 0; i < PUD.length - 1; i++) for (let s = 0; s < S; s++) { const a = i * S + s, b = i * S + ((s + 1) % S); t.push(a, b, b + S, a, b + S, a + S); }
    k.raw(p, null, t, { color: dye, rough: 0.08, glow: 0.12, ...o.look });
  };
  /* What swims inside it. */
  const fruit = (k, r, h, n, seed) => { const rnd = CS.random(seed); for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.72, s = 0.05 + rnd() * 0.06; k.ball([s, s * 0.9, s], { at: [sin(a) * d, h * (0.2 + 0.55 * rnd()), cos(a) * d], color: ['#fff6d8', '#ffe25a', '#ffffff'][i % 3], rough: 0.2, glow: 0.25, seg: 9, rows: 6 }); } };
  CS.THINGS = CS.THINGS || {};
  CS.THINGS.jelly = (k) => { k.ball(0.062, { color: DYES[1], rough: 0.06, glow: 0.35, seg: 20, rows: 12 }); k.ball(0.024, { at: [0.012, 0.01, 0.02], color: '#f2ffd8', glow: 0.9, seg: 10, rows: 6 }); for (const s of [1, -1]) k.can(0.03, 0.022, 0.02, { at: [0, s * 0.062, 0], seg: 14, color: '#f5f5ee', rough: 0.35 }); k.tube([[-0.02, 0.072, 0], [-0.02, 0.1, 0], [0.02, 0.1, 0], [0.02, 0.072, 0]], 0.005, { ...SILVER, seg: 6 }); };
  KIT.jelly = () => { const item = new CS.Sculpt(), hand = new CS.Sculpt(); item.place({ at: [0, 0.03, 0], scale: 0.95 }, () => CS.THINGS.jelly(item)); hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.034 })); return { item, hand, wrist: [-0.022, -0.01, 0.062] }; };

  /* ================= the cloak ================= */
  KIT.cloak = () => {
    const item = new CS.Sculpt(), hand = new CS.Sculpt(), p = [], t = [], W = 22, H = 12;
    /* Cloth that hangs from one point in folds, with stars on it. */
    for (const s of [1, -1]) for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      const u = i / W, v = j / H, a = (u - 0.5) * 2.5, r = 0.035 + 0.17 * v ** 0.75, f = 1 + 0.16 * v * sin(u * TAU * 4.5 + v * 2);
      p.push(sin(a) * r * f * 1.15, 0.13 - 0.34 * v - 0.02 * sin(u * 9) * v, cos(a) * r * f * 0.55 - s * 0.0025);
    }
    const N = (W + 1) * (H + 1);
    for (const s of [0, 1]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = s * N + j * (W + 1) + i, b = a + 1, c = a + W + 1, d = c + 1; t.push(...(s ? [a, d, c, a, b, d] : [a, c, d, a, d, b])); }
    item.raw(p, null, t, { paint: (x, y, z, a, b, c, i) => ({ color: i >= N ? '#8a63e8' : y < -0.19 ? '#ffd45a' : '#3a1f86', glow: i >= N ? 0.25 : 0.06 }), rough: 0.55 });
    const r = CS.random(8);
    for (let i = 0; i < 17; i++) { const u = r(), v = 0.2 + r() * 0.68, a = (u - 0.5) * 2.3, q = (0.035 + 0.17 * v ** 0.75) * (1 + 0.16 * v * sin(u * TAU * 4.5 + v * 2)); item.ball([0.006, 0.006, 0.003], { at: [sin(a) * q * 1.15, 0.13 - 0.34 * v, cos(a) * q * 0.55 + 0.002], color: '#ffe9a0', glow: 2, seg: 6, rows: 4 }); }
    item.ball(0.017, { at: [0, 0.128, 0.035], color: '#ffc93c', metal: 0.9, rough: 0.25, seg: 12, rows: 8 });
    item.ball(0.008, { at: [0, 0.128, 0.05], color: '#9fe8ff', glow: 2, seg: 8, rows: 6 });
    hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.017 }));
    return { item, hand, wrist: [-0.022, -0.01, 0.062] };
  };
  /* What is left of somebody under it: a thin cold edge, like glass. */
  const glass = (k) => new T.ShaderMaterial({
    transparent: true, uniforms: { uTime: shared.uTime, uDetail: shared.uDetail, uK: { value: k } },
    vertexShader: `varying vec3 vN, vV, vP;
      #include <common>
      #include <skinning_pars_vertex>
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        vN = transformedNormal; vV = -mvPosition.xyz; vP = position;
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `varying vec3 vN, vV, vP; uniform sampler2D uDetail; uniform float uTime, uK;
      void main() {
        float e = 1.0 - abs(dot(normalize(vN), normalize(vV))), n = texture2D(uDetail, vP.xy * 0.55 + vec2(uTime * 0.11, -uTime * 0.17)).g;
        float band = smoothstep(0.86, 1.0, sin(vP.y * 9.0 - uTime * 3.2 + n * 5.0) * 0.5 + 0.5), a = (0.045 + 0.85 * e * e * (0.55 + 0.7 * n) + 0.13 * band) * uK;
        gl_FragColor = vec4(mix(vec3(0.42, 0.75, 1.15), vec3(1.0, 0.86, 1.3), n) * (0.55 + 0.9 * e), clamp(a, 0.0, 0.9));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  /* For you and your friends, for those who should not see you, and for your own hands. */
  CS.glass = glass;
  let glassy = null;
  const GLASS = () => glassy || (glassy = { ours: glass(1), theirs: glass(0.2), hands: glass(0.9) });

  /* ================= in your hands ================= */
  const A = CS.Arms.prototype, { moveKit, update } = A;
  Object.assign(A, {
    brolly() {
      if (this.rain) return this.rain;
      const k = this.kit('umbrella'), u = (this.rain = makeUmbrella(this.plain, cloth(false), true));
      k.item.visible = false; k.root.add(u.root);
      u.root.position.set(0, 0.8, 0);
      return u;
    },
    update(s) {
      const { player: me } = s, veil = me.veil > 0;
      if (me.kit.def.opens && this.rain) { this.struck = max(0, (this.struck || 0) - s.dt * 4); }
      update.call(this, s);
      /* Your own hands turn to glass as well. */
      this.scene.overrideMaterial = veil && !(this.useKind === 'cloak' && this.useT < 0.3) ? GLASS().hands : null;
      if (veil) this.trail.mesh.visible = false;
    },
    moveKit(p, o) {
      const { def } = p.kit, k = this.kit(p.kit.id), q = this.useT;
      if (def.opens) {
        const u = this.brolly(), now = p.shade, dt = this.dt || 0.016, torn = this.tornT !== undefined && (this.tornT += dt) < 0.9;
        u.k = damp(u.k, now ? 1 : 0, now ? 15 : 18, dt); if (now > 0 && u.k > 0.97) u.k = 1;
        u.up = damp(u.up || 0, now === 2 ? 1 : 0, 9, dt);
        if (!torn) this.tornT = undefined;
        k.root.visible = torn || u.k > 0.04; k.item.visible = false;
        if (!k.root.visible) return;
        const wob = (this.struck || 0) * sin(this.t * 60), open = torn ? 1 : u.k, away = torn ? seg(this.tornT, 0.25, 0.9) : 0, up = u.up;
        spread(u, torn ? (this.tornT < 0.12 ? 1 : -1) : u.k, wob);
        /* In front of you, or above your head. */
        k.root.position.set(lerp(-0.2, -0.16, up) * o.narrow, lerp(-0.2, -0.13, up) - 0.34 * (1 - open) - 0.5 * away + sin(this.t * 1.7) * 0.003, lerp(o.tall ? -0.36 : -0.3, -0.34, up) + 0.03 * abs(wob));
        k.root.rotation.set(lerp(-1.4, -0.1 + 0.06 * sin(this.t * 2.3), up) + 0.5 * (1 - open), 0, lerp(-0.16 * o.narrow, 0.04, up) + 0.05 * wob + away * 0.7);
        u.root.scale.setScalar(lerp(0.86, 1, up)); u.root.position.y = lerp(0.7, 0.8, up);
        return;
      }
      if (def.veils) {
        /* Up over your head with it, and it is gone. */
        k.root.visible = this.useKind === 'cloak' && q < 0.5;
        if (!k.root.visible) return;
        const f = seg(q, 0, 0.26), on = seg(q, 0.2, 0.5);
        k.item.visible = true;
        k.root.position.set((-0.16 + 0.14 * f) * o.narrow, -0.36 + 0.34 * f + 0.34 * on, (o.tall ? -0.5 : -0.44) + 0.12 * on);
        k.root.rotation.set(-0.5 * f, 0.5 * (1 - f), 0.3 * (1 - f)); k.item.scale.setScalar(1 + 0.9 * f + 0.9 * on);
        return;
      }
      moveKit.call(this, p, o);
    },
  });

  const Fx = CS.Fx.prototype, { nades } = Fx;
  Fx.nades = function (list) {
    if (!list.some((n) => n.kind === 'jelly')) { nades.call(this, list); return; }
    nades.call(this, list.filter((n) => n.kind !== 'jelly'));
    for (const n of list) if (n.kind === 'jelly') { const m = this.thing(n, 'jelly'), w = 1 + 0.14 * sin(n.spin * 9); m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin, n.spin * 0.6, 0); m.scale.set(1.8 * w, 1.8 / w, 1.8 * w); this.glow(n.x, n.y, n.z, 0.6, LIGHT[1], 0.5); }
  };

  /* ================= out in the world ================= */
  const V = CS.View.prototype, old = { update: V.update, restart: V.restart, dispose: V.dispose, borrow: V.borrow, store: V.store }, W = new T.Vector3(), HAND = new T.Vector3(0.01, -0.33, 0.02);
  const jellies = { shape: {}, stuff: {}, seeds: null };
  const jellyOf = (q) => {
    const n = q.dye % DYES.length, k = new CS.Sculpt(), s = new CS.Sculpt(), J = CS.JELLY;
    if (!jellies.shape[n]) { CS.makeJelly(k, DYES[n], 1, J.high); jellies.shape[n] = k.geometry(); }
    if (!jellies.seeds) { fruit(s, 0.9, J.high, 22, 5); jellies.seeds = s.geometry(); }
    if (!jellies.stuff.jelly) { jellies.stuff.jelly = CS.surface({ scale: 2, bump: 0.05, rim: '#8a8a8a', material: { transparent: true, opacity: 0.74 } }); jellies.stuff.seeds = CS.surface({ scale: 2, bump: 0.1 }); }
    const root = new T.Group(), m = new T.Mesh(jellies.shape[n], jellies.stuff.jelly), i = new T.Mesh(jellies.seeds, jellies.stuff.seeds);
    m.castShadow = true; m.renderOrder = 2; root.add(i, m);
    return { root, wob: 0 };
  };

  Object.assign(V, {
    /* ---------- a body with an umbrella, or under a cloak ---------- */
    shelter(b, who, dt) {
      const on = who.shade || 0;
      if (!on && !(b.rain && b.rain.k > 0.03)) { if (b.rain) b.rain.root.visible = false; return; }
      if (!b.rain) { b.rain = makeUmbrella(this.ribStuff || (this.ribStuff = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c' })), this.rainSkin || (this.rainSkin = cloth(true)), false); b.root.add(b.rain.root); b.rain.own = false; }
      const u = b.rain, mine = who === this.me;
      if (u.own !== mine) { u.own = mine; u.cloth.geometry = mine ? shapes().clear : shapes().full; }
      u.root.visible = true;
      u.k = damp(u.k, on ? 1 : 0, 15, dt); u.up = damp(u.up === undefined ? on - 1 : u.up, on === 2 ? 1 : 0, 9, dt); u.wob = max(0, (u.wob || 0) - dt * 4);
      spread(u, u.k, u.wob * sin(this.t * 55));
      /* The left arm holds it: out in front, or up. */
      const pitch = who.kind === 'human' ? 0 : clamp(who.pitch || 0, -0.5, 0.5), { armL, foreL, spine } = b.bones, q = u.k;
      armL.rotation.set(lerp(armL.rotation.x, lerp(-1.0, -1.5, u.up), q), 0, lerp(armL.rotation.z, lerp(-0.25, -0.1, u.up), q)); foreL.rotation.set(lerp(foreL.rotation.x, lerp(-0.55, -1.35, u.up), q), 0, 0);
      b.root.updateMatrixWorld(true);
      b.root.worldToLocal(W.copy(HAND).applyMatrix4(foreL.matrixWorld));
      const tip = lerp(PI / 2 - pitch, 0.06, u.up) - spine.rotation.x * 0, s = 1.25;
      u.root.scale.setScalar(s); u.root.rotation.set(tip, 0, lerp(0.1, 0.05 * sin(this.t * 2.3), u.up));
      /* The hand is on the handle, so the cloth is most of a metre further along. */
      u.root.position.set(W.x, W.y + cos(tip) * 0.8 * s, W.z + sin(tip) * 0.8 * s);
      if (!mine && on && dt && u.up > 0.5) this.drift(who, dt);
    },
    /* A bit of wind under somebody who floats. */
    drift(p, dt) { if (random() < 0.3 * this.fx.many && dt) this.fx.dull.add({ x: p.x + rand(-0.6, 0.6), y: (p.y || 0) + rand(0.2, 1.6), z: p.z + rand(-0.6, 0.6), vx: 0, vy: rand(1.4, 2.6), vz: 0, life: 0.6, size: 0.05, streak: 0.12, r: 0.75, g: 0.8, b: 0.82, a: 0.35, cell: 1 }); },
    unseen(b, who, ours, dt) {
      const on = who.veil > 0, { mesh } = b;
      if (!on) { if (b.solid) this.seen(b); return; }
      if (!b.solid) { b.solid = mesh.material; b.hid = new Set(); b.cast = mesh.castShadow; mesh.castShadow = false; }
      mesh.material = ours ? GLASS().ours : GLASS().theirs;
      b.root.traverse((m) => { if (m.isMesh && m !== mesh && m.visible && !(b.rain && m.parent && (m.parent === b.rain.root || m.parent === b.rain.top))) { m.visible = false; b.hid.add(m); } });
      if (dt && random() < (ours ? 0.25 : 0.06) * this.fx.many) this.fx.lit.add({ x: who.x + rand(-0.3, 0.3), y: (who.y || 0) + rand(0.2, 1.7), z: who.z + rand(-0.3, 0.3), vx: 0, vy: 0.25, vz: 0, life: 0.7, size: 0.045, r: 1, g: 1.1, b: 2, a: 0.8, cell: 6, spin: 1 });
    },
    seen(b) { b.mesh.material = b.solid; b.mesh.castShadow = b.cast; for (const m of b.hid) m.visible = true; b.solid = b.hid = null; },
    /* A body goes back into the cupboard without any of this. */
    strip(b) { if (b.solid) this.seen(b); if (b.rain) { b.root.remove(b.rain.root); b.rain = null; } },
    borrow(kind, look) { const b = old.borrow.call(this, kind, look); if (kind === 'human') this.strip(b); return b; },
    store(b) { if (b.kind === 'human') this.strip(b); old.store.call(this, b); },

    /* ---------- the jellies ---------- */
    jellyStep(dt) {
      const list = this.game.jellies || [], all = this.puddings || (this.puddings = new Map()), { fx, game } = this, J = CS.JELLY;
      for (const q of list) {
        let j = all.get(q);
        if (!j) { j = jellyOf(q); all.set(q, j); this.scene.add(j.root); }
        /* Friends bounce on their own phones. Here it only shakes when one of them comes down on it. */
        for (const p of game.players) if (!p.me && p.alive && !p.away && hypot(p.x - q.x, p.z - q.z) < q.r && (p.y || 0) - q.y < 0.45 && j.wob < 0.2) this.wobble(q, false);
        j.wob = max(0, j.wob - dt * 1.5); j.age = (j.age || 0) + dt;
        const grow = q.t < 0.5 ? 1 - exp(-q.t * 13) * cos(q.t * 21) : 1, last = clamp((J.lasts - q.t) / 0.5, 0, 1), w = j.wob * j.wob * sin(j.age * 24) * 0.42 + 0.018 * sin(this.t * 2.6 + q.x), flat = max(0.05, grow * last);
        j.root.position.set(q.x, q.y + 0.01, q.z); j.root.scale.set(q.r * max(0.05, lerp(1.25, 1, last) * (1 - w * 0.4) * min(1.15, grow)), flat * (1 + w), q.r * max(0.05, lerp(1.25, 1, last) * (1 - w * 0.4) * min(1.15, grow)));
        j.root.rotation.y = q.x * 3; j.root.rotation.z = 0.03 * j.wob * sin(j.age * 17);
        fx.glow(q.x, q.y + 0.45, q.z, q.r * 1.5, LIGHT[q.dye % 4], 0.1 * last);
      }
      for (const [q, j] of all) if (!list.includes(q)) { this.scene.remove(j.root); all.delete(q); }
    },
    wobble(q, loud = true) {
      const j = this.puddings && this.puddings.get(q), c = LIGHT[q.dye % 4], { fx } = this;
      if (j) { j.wob = 1; j.age = 0; }
      if (loud) this.sound.play('boing', { x: q.x, z: q.z, vol: 0.9, vary: 0.12, gap: 0.05 });
      for (let i = 0; i < 9 * fx.many; i++) { const a = rand(0, TAU); fx.lit.add({ x: q.x + sin(a) * q.r * 0.6, y: q.y + 0.5, z: q.z + cos(a) * q.r * 0.6, vx: sin(a) * rand(0.6, 2), vy: rand(1.2, 3.4), vz: cos(a) * rand(0.6, 2), g: c[1] * 0.5, r: c[0] * 0.5, b: c[2] * 0.5, a: 0.8, life: 0.6, size: rand(0.04, 0.09), fall: 9, cell: 3 }); }
    },
    on_jelly({ jelly: q }) { this.sound.play('plop', { x: q.x, z: q.z, vol: 1.3, far: 34 }); this.fx.spark(q.x, q.y + 0.3, q.z, [0, 1, 0], 22, LIGHT[q.dye % 4].map((v) => v * 0.7), 5); },
    on_jellygone({ jelly: q }) { this.sound.play('plop', { x: q.x, z: q.z, vol: 0.6, rate: 1.5 }); },
    on_boing({ foe, me, jelly: q }) { this.wobble(q); if (foe && foe.kind !== 'human') this.sound.play('snarl', { x: foe.x, z: foe.z, vol: 0.6, rate: 1.3 }); if (me) { this.arms.kick = max(this.arms.kick, 0.03); this.fx.shake = max(this.fx.shake, 0.12); } },
    on_plop({ foe: f }) { this.sound.play('thud', { x: f.x, z: f.z, vol: 1 }); this.fx.puff(f.x, f.up + 0.1, f.z, [0, 0.3, 0], 5, this.world.soil || [0.4, 0.38, 0.34], 0.3, 0.35); },

    /* ---------- your own ---------- */
    on_brolly({ by, on }) { if (this.me && by === this.me.id) this.sound.play(on ? 'unfold' : 'refold', { vol: on ? 0.9 : 0.6 }); },
    on_shaded({ n, x, z }) {
      const { me, fx } = this, a = Math.atan2(x - me.x, z - me.z), up = me.shade === 2 ? 1.2 : 0;
      this.arms.struck = 1; if (this.double && this.double.body.rain) this.double.body.rain.wob = 1;
      this.sound.play('ping', { vol: 0.5, rate: 0.55, vary: 0.2, gap: 0.03 }); this.sound.play('thud', { vol: 0.35, rate: 1.7, gap: 0.03 });
      fx.spark(me.x + sin(a) * 0.95, me.eye - 0.1 + up, me.z + cos(a) * 0.95, [sin(a), 0.3, cos(a)], min(12, 3 + n * 0.3), [2.2, 1.3, 0.4], 4); fx.shake = max(fx.shake, 0.06);
    },
    on_brollytorn() { this.arms.tornT = 0; this.sound.play('rip', { vol: 1, gap: 0 }); this.fx.shake = max(this.fx.shake, 0.25); },
    on_floating() { this.sound.play('unfold', { vol: 0.4, rate: 0.5 }); },
    on_veil({ by, on }) {
      if (!this.me || by !== this.me.id) return;
      if (on) this.arms.used('cloak');
      this.sound.play(on ? 'veilon' : 'veiloff', { vol: 0.8 });
      if (this.behind) this.fx.spark(this.me.x, this.me.y + 1, this.me.z, [0, 1, 0], 20, [1, 1.1, 2.2], 2.5);
    },

    update(dt, me, o) {
      old.update.call(this, dt, me, o);
      const { game } = this;
      this.arms.dt = dt;
      if ((this.puddings && this.puddings.size) || (game.jellies || []).length) this.jellyStep(dt);
      for (const [f, b] of this.bodies) if (f.kind === 'human' && (f.shade || f.veil || b.rain || b.solid)) { this.shelter(b, f, dt); this.unseen(b, f, false, dt); }
      for (const p of game.players) { const q = !p.me && this.peers.get(p.id); if (q && (p.shade || p.veil || q.body.rain || q.body.solid)) { this.shelter(q.body, p, dt); this.unseen(q.body, p, game.mode !== 'duel', dt); } }
      if (me && this.double && (me.shade || me.veil || this.double.body.rain || this.double.body.solid)) { this.shelter(this.double.body, me, dt); this.unseen(this.double.body, me, true, dt); }
      /* You hang under it, and the air rushes past. */
      if (me && me.alive && me.shade === 2) { if (dt) this.drift(me, dt); if (!this.world.real && !this.behind) this.camera.rotation.z += 0.012 * sin(this.t * 2.3); }
    },
    sweepUp() { for (const j of (this.puddings || new Map()).values()) this.scene.remove(j.root); this.puddings = null; },
    restart(game) { this.sweepUp(); old.restart.call(this, game); },
    dispose() { this.sweepUp(); old.dispose.call(this); },
  });

  /* ================= in the game ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    on_boing({ me }) { if (!me) return; this.buzz(30); this.tally('boings'); this.missions(); },
    on_shaded({ n }) { this.buzz(12); this.tally('shades', n); this.missions(); },
    on_brollytorn() { this.buzz(80); this.hud.tip('Your umbrella is broken. Wait a moment', 2.2); },
    on_brollyfixed() { if (this.me.kit.def.opens) this.hud.tip('Your umbrella is whole again', 1.6); },
    on_nobrolly({ left }) { this.hud.tip(`Broken. ${Math.ceil(left)} more seconds`, 1.4); this.sound.play('empty', { vol: 0.5, rate: 0.7 }); },
    on_veil({ by, on }) {
      if (by !== this.me.id) return;
      this.buzz(on ? 40 : 20);
      if (on) { this.tally('veils'); this.missions(); if ((this.set.more.veils || 0) < 4) this.hud.tip('Nobody sees you now. If you shoot, they do', 3); } else if (this.me.alive && (this.set.more.veils || 0) < 8) this.hud.tip('They can see you again', 1.6);
    },
    /* The first few times you are told how it works. */
    hintExtra(game) {
      const { me, set, input } = this, more = set.more, key = (id, word) => (input.isTouch || input.isPad ? word : input.label(id)), { def } = me.kit;
      const line = def.opens && (more.shades || 0) < 60 ? `Umbrella: ${key('kit', 'its button')} opens it. Jump from high up and you float` : def.throws === 'jelly' && (more.boings || 0) < 4 ? 'Jelly: throw it on the floor, then jump on it' : def.veils && (more.veils || 0) < 3 ? `Cloak: ${key('kit', 'its button')}, and nobody sees you for ${def.veils} seconds` : '';
      if (line) setTimeout(() => { if (this.game === game && this.playing && me.alive) this.hud.tip(line, 5); }, 2600);
    },
  });
})();
