/* Camera Shooter - how the bow and the grappling hook of version 3.5 look and move. What they can do is in reach.js.
   It adds to the weapons in guns.js, to the view in view.js and to the game in main.js.                              */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp } = CS, { BUILD, KIT, fist, arm, WOOD, TAPE, SILVER, GUNMETAL } = CS.forge;
  const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  /* ================= the bow =================
     It is built twice, once at rest and once pulled, and everything in between is a blend of the two. */
  const NOCK = [0.118, 0.315], RED = { color: '#b5271b', rough: 0.6 }, LIMB = { ...WOOD, metal: 0.32 }, CORD = { color: '#efe6cf', rough: 0.8, glow: 0.1 };
  const REST = [[0, 0.098, -0.004], [0, 0.17, 0.018], [0, 0.25, 0.062], [0, 0.32, 0.108], [0, 0.362, 0.116], [0, 0.39, 0.092]];
  const FULL = [[0, 0.098, -0.004], [0, 0.168, 0.027], [0, 0.24, 0.083], [0, 0.3, 0.146], [0, 0.335, 0.169], [0, 0.366, 0.157]];
  function bend(full) {
    const k = new CS.Sculpt(), way = full ? FULL : REST, z = NOCK[full], tip = way[4];
    for (const s of [1, -1]) {
      const up = (p) => [p[0], p[1] * s, p[2]];
      Object.assign(LIMB, { wear: WOOD.wear });
      k.tube(way.map(up), [0.0135, 0.012, 0.0105, 0.009, 0.0075, 0.005], { ...LIMB, seg: 8 });
      k.tube([up(mix(way[0], way[1], 0.25)), up(mix(way[0], way[1], 0.6))], 0.0142, { ...RED, seg: 8 });
      k.tube([up(mix(way[3], way[4], 0.5)), up(tip)], 0.0098, { ...RED, seg: 8 });
      k.tube([up([tip[0], tip[1], tip[2] + 0.006]), [0, 0.02, z]], 0.0012, { ...CORD, seg: 5 });
    }
    k.tube([[0, 0.034, z], [0, 0.006, z]], 0.0026, { ...RED, seg: 5 });
    return k;
  }
  const limbs = () => ({ geometry() { const a = bend(0).geometry(), b = bend(1).geometry(); a.morphAttributes = { position: [b.attributes.position], normal: [b.attributes.normal] }; a.morphTargetsRelative = false; return a; } });

  function arrow(k, z = NOCK[0]) {
    k.can(0.0036, 0.0036, 0.6, { at: [0.012, 0.02, z - 0.3], rot: [-Math.PI / 2, 0, 0], seg: 7, color: '#c9b48a', rough: 0.6 });
    k.can(0.0095, 0.0006, 0.04, { at: [0.012, 0.02, z - 0.618], rot: [-Math.PI / 2, 0, 0], seg: 4, ...SILVER });
    k.can(0.0052, 0.0052, 0.012, { at: [0.012, 0.02, z - 0.593], rot: [-Math.PI / 2, 0, 0], seg: 7, ...GUNMETAL });
    k.can(0.0046, 0.0046, 0.014, { at: [0.012, 0.02, z - 0.004], rot: [-Math.PI / 2, 0, 0], seg: 7, ...RED });
    for (let i = 0; i < 3; i++) k.place({ at: [0.012, 0.02, z - 0.06], rot: [0, 0, (i * Math.PI * 2) / 3] }, () => k.slab([[-0.036, 0.002], [-0.028, 0.018], [0.03, 0.013], [0.04, 0.002]], 0.0014, { rot: [0, -Math.PI / 2, 0], bevel: 0.0004, ...(i ? { color: '#f2ead6', rough: 0.9 } : RED) }));
  }

  BUILD.bow = () => {
    const body = new CS.Sculpt(), mag = new CS.Sculpt(), left = new CS.Sculpt();
    /* The middle piece, thinner where the arrow rests, with a leather grip. */
    body.slab([[-0.018, -0.105], [0.01, -0.105], [0.02, -0.055], [0.026, 0], [0.018, 0.018], [0.006, 0.03], [0.012, 0.06], [0.01, 0.105], [-0.016, 0.105], [-0.024, 0.05], [-0.014, 0.02], [-0.02, -0.02], [-0.026, -0.055]], 0.026, { rot: [0, -Math.PI / 2, 0], bevel: 0.008, ...LIMB, wear: WOOD.wear });
    body.loft([[-0.05, 0.0165, 0.0215], [-0.02, 0.0175, 0.0235], [0.006, 0.0165, 0.021]], { at: [0, 0, 0.002], seg: 12, ...TAPE });
    for (let i = 0; i < 4; i++) body.loft([[-0.046 + i * 0.014, 0.0185, 0.0245], [-0.042 + i * 0.014, 0.0185, 0.0245]], { at: [0, 0, 0.002], seg: 12, ...TAPE, dim: 0.7 });
    for (const y of [0.082, -0.082]) body.box(0.03, 0.01, 0.034, { at: [0, y, -0.002], bevel: 0.003, ...SILVER });
    body.box(0.012, 0.006, 0.014, { at: [0.012, 0.012, -0.01], bevel: 0.002, ...GUNMETAL });
    body.place({ at: [0, -0.02, 0.004], rot: [0, 0, 0] }, () => fist(body, -1, { thick: 0.02 }));
    arm(body, [-0.034, -0.03, 0.046], [-0.17, -0.2, 0.42]);
    arrow(mag);
    /* The other hand, with its fingers on the string. */
    left.place({ at: [0.006, 0.02, NOCK[0] + 0.012], rot: [0, 0.35, 0.1] }, () => fist(left, 1, { thick: 0.012 }));
    arm(left, [0.036, 0.012, NOCK[0] + 0.05], [0.2, -0.13, NOCK[0] + 0.38]);
    return { body, mag, slide: limbs(), left, at: [-0.01, -0.115, -0.56], turn: [0.02, 0.02, 0], muzzle: [0.012, 0.02, -0.5], magAt: [0, 0, 0], kick: 0.012, climb: 0.02, quiet: true, string: true, aim: { x: -0.062, y: -0.098, z: -0.52 } };
  };

  /* ================= the grappling hook ================= */
  /* A thick pistol with a coil of rope on its side and the hook on its nose. */
  function claw(k, z = 0, big = 1) {
    k.place({ at: [0, 0, z], scale: big }, () => {
      k.can(0.0062, 0.0062, 0.07, { at: [0, 0, -0.035], rot: [-Math.PI / 2, 0, 0], seg: 8, ...SILVER });
      k.can(0.0095, 0.007, 0.018, { at: [0, 0, -0.072], rot: [-Math.PI / 2, 0, 0], seg: 8, ...GUNMETAL });
      for (let i = 0; i < 4; i++) k.place({ rot: [0, 0, (i * Math.PI) / 2] }, () => k.tube([[0, 0.004, -0.076], [0, 0.026, -0.09], [0, 0.047, -0.078], [0, 0.053, -0.052], [0, 0.05, -0.036]], [0.0058, 0.0056, 0.005, 0.0038, 0.0012], { ...SILVER, seg: 7 }));
    });
  }
  /* In your hand the claw is a piece of its own, because it flies off. */
  let loose = false;
  KIT.hook = () => {
    const g = new CS.Sculpt(), hand = new CS.Sculpt(), shell = { color: '#d0791f', rough: 0.45, metal: 0.2, wear: 0.05 };
    g.can(0.0185, 0.0185, 0.15, { at: [0, 0.052, -0.05], rot: [-Math.PI / 2, 0, 0], seg: 14, ...GUNMETAL });
    g.box(0.034, 0.03, 0.09, { at: [0, 0.046, 0.0], bevel: 0.008, ...shell });
    g.loft([[0, 0.0225, 0.0225], [0.014, 0.0225, 0.0225]], { at: [0, 0.052, -0.11], rot: [-Math.PI / 2, 0, 0], seg: 14, ...shell });
    for (const s of [1, -1]) g.can(0.03, 0.03, 0.005, { at: [s * 0.032, 0.05, 0.004], rot: [0, 0, Math.PI / 2], seg: 16, ...GUNMETAL });
    for (let i = 0; i < 5; i++) g.can(0.0245, 0.0245, 0.0085, { at: [-0.02 + i * 0.01, 0.05, 0.004], rot: [0, 0, Math.PI / 2], seg: 14, color: '#c7b489', rough: 0.95, dim: i % 2 ? 0.8 : 1 });
    CS.forge.grip(g, { color: '#2e3032', rough: 0.8 }); CS.forge.guard(g);
    if (!loose) g.place({ at: [0, 0.052, -0.12] }, () => claw(g));
    hand.place({ at: [0, -0.05, 0.022], rot: [-0.3, 0, 0] }, () => fist(hand, -1, { trigger: true, thick: 0.017 }));
    return { item: g, hand, wrist: [-0.03, -0.062, 0.056] };
  };

  /* ================= in your hands ================= */

  const A = CS.Arms.prototype, { update, moveKit, kit } = A;
  Object.assign(A, {
    kit(id) {
      if (id !== 'hook' || this.kits.hook) return kit.call(this, id);
      loose = true;
      try { kit.call(this, id); } finally { loose = false; }
      const k = this.kits.hook, c = new CS.Sculpt();
      claw(c);
      k.nose = new T.Mesh(c.geometry(), this.plain); k.nose.frustumCulled = false; k.nose.position.set(0, 0.052, -0.12);
      k.item.add(k.nose);
      return k;
    },
    update(s) {
      update.call(this, s);
      if (!this.now.spec.string) return;
      this.poseBow(this.now, s);
      this.scene.updateMatrixWorld();
    },
    /* The bow leans over to the right in front of you. When you pull, it comes closer and stands up straighter. */
    poseBow(g, { player: p, dt, aspect }) {
      const P = g.parts, tall = aspect < 1, back = p.reloading > 0 && p.reloadFor ? 1 - p.reloading / p.reloadFor : 1;
      /* After a shot the string springs forward and shivers. */
      if (this.wasTaut > 0.02 && !p.taut) { this.twang = this.wasTaut; this.twangT = 0; }
      this.wasTaut = p.taut;
      this.twangT = (this.twangT || 0) + dt;
      const ease = p.taut * (2 - p.taut), pull = ease || 0, shiver = p.taut ? 0 : (this.twang || 0) * Math.exp(-this.twangT * 11) * Math.sin(this.twangT * 95) * 0.16;
      this.held = damp(this.held || 0, pull, 22, dt);
      P.slide.position.set(0, 0, 0); P.slide.rotation.set(0, 0, 0);
      P.slide.morphTargetInfluences[0] = pull + shiver;
      const dz = (NOCK[1] - NOCK[0]) * pull, shake = p.taut >= 1 ? 1 : 0, up = 1 - this.eyeK, r = g.root;
      /* Down to the quiver for the next one, and up again. */
      const down = p.reloading > 0 ? Math.sin(clamp(back, 0, 1) * Math.PI) : 0, empty = p.gun.mag <= 0, has = !empty || back > 0.55;
      P.mag.visible = has; P.mag.rotation.set(0, 0, 0);
      P.mag.position.set(0.1 * (empty ? down : 0), -0.16 * (empty ? down : 0), dz + 0.12 * (empty ? down : 0));
      P.left.visible = true;
      P.left.position.set(0.12 * down, -0.26 * down, dz + 0.1 * down);
      const run = this.rush * (1 - pull);
      r.position.x += (-0.085 * this.held + 0.01 * run) * up; r.position.y += 0.012 * this.held * up + (tall ? 0.02 : 0); r.position.z += 0.03 * this.held * up + (tall ? -0.12 : 0);
      if (shake) { r.position.x += Math.sin(this.t * 41) * 0.0007; r.position.y += Math.sin(this.t * 53) * 0.0007; }
      r.rotation.z += lerp(-0.66, -0.12, this.held) * up - 0.1 * this.eyeK - 0.25 * run;
      r.rotation.y -= 0.02 * this.held * up; r.rotation.x -= 0.02 * this.held * up;
      r.rotation.x += 0.12 * down;
    },
    moveKit(p, o) {
      if (p.kit.id !== 'hook') { moveKit.call(this, p, o); return; }
      const k = this.kit('hook'), q = this.useT, z0 = o.tall ? -0.5 : -0.42, roped = p.zip && p.zip.rope, fired = this.useKind === 'hook' && q < 0.55;
      this.reachK = damp(this.reachK || 0, roped ? 1 : 0, 14, 1 / 60);
      const on = Math.max(this.hold, this.reachK, fired ? 1 - seg(q, 0.35, 0.55) : 0);
      k.root.visible = on > 0.03;
      if (!k.root.visible) return;
      k.item.visible = true; k.nose.visible = !this.roped;
      const kick = fired ? Math.sin(clamp(q / 0.16, 0, 1) * Math.PI) : 0;
      k.root.position.set((-0.135 + 0.03 * this.reachK) * o.narrow, -0.105 - 0.32 * (1 - on) + 0.04 * this.reachK + Math.sin(this.t * 2) * 0.002, z0 + 0.02 + 0.05 * kick - 0.06 * this.reachK);
      k.root.rotation.set(0.05 + 0.3 * kick + 0.3 * this.reachK, -0.1 * o.narrow, 0.12);
    },
  });

  /* A bow is held in the left hand. */
  const body = CS.Body.prototype, { hold } = body;
  body.hold = function (id, now) {
    const was = this.has;
    hold.call(this, id, now);
    if (id !== 'bow' || this.has !== 'bow' || was === 'bow' || !this.held.length) return;
    const m = this.held[0];
    m.parent.remove(m); this.bones.foreL.add(m);
    m.position.set(0.01, -0.285, 0.02);
    m.children[0].position.y = 0; m.children[0].rotation.set(0, Math.PI, 0.35);
  };

  /* ================= arrows and ropes in the world ================= */

  const V = CS.View.prototype, { on_shot, on_foeshot, on_reload, restart, dispose } = V, view = { update: V.update };
  const UP = new T.Vector3(0, 0, -1), MANY = 26;
  let shapes = null;
  const make = () => {
    if (shapes) return shapes;
    const a = new CS.Sculpt(), h = new CS.Sculpt(), c = new CS.Sculpt();
    c.tube([[0, 0, 0.5], [0, 0, -0.5]], 0.0085, { color: '#b39c69', rough: 0.95, seg: 7 });
    CS.forge.plain(() => { a.place({ at: [-0.012, -0.02, 0.48] }, () => arrow(a, 0)); claw(h, 0, 1.5); });
    return (shapes = { arrow: a.geometry(), hook: h.geometry(), rope: c.geometry(), stuff: CS.surface({ scale: 5.5, bump: 0.3, rim: '#1a1c1c' }) });
  };
  Object.assign(V, {
    on_shot(e) {
      if (e.weapon !== 'bow') { on_shot.call(this, e); return; }
      if (e.by !== (this.me && this.me.id)) return;
      const k = e.pull || 0, m = (this.arms.fired('bow', 0.4 + k), this.arms.muzzleIn(this.camera, this.v).clone()), l = e.lines[0];
      this.sound.play('bow', { vol: 0.55 + 0.6 * k, rate: 0.9 + 0.15 * k, vary: 0.06 });
      this.kickUp = (this.kickUp || 0) + 0.012 * k;
      this.fx.shake = Math.max(this.fx.shake, 0.04 * k);
      this.shootArrow([m.x, m.y, m.z], l.end, l.wall, k);
    },
    on_foeshot(e) {
      if (e.weapon !== 'bow') { on_foeshot.call(this, e); return; }
      const { from, to } = e, d = to.map((v, i) => v - from[i]), len = Math.hypot(...d) || 1;
      if (e.foe && e.foe.kick !== undefined) e.foe.kick = 1;
      this.sound.play('bow', { x: from[0], z: from[2], vol: 0.8 });
      this.shootArrow(from, to, e.hit ? null : this.game.rayWorld(from, d.map((v) => v / len), len + 0.3), 1);
      if (this.me && this.me.alive) { const q = this.eye, t = clamp(((q.x - from[0]) * d[0] + (q.z - from[2]) * d[2]) / (len * len), 0, 1); if (Math.hypot(from[0] + d[0] * t - q.x, from[2] + d[2] * t - q.z) < 1.2) this.sound.play('swish', { vol: 0.35, rate: 2 }); }
    },
    on_reload(e) { if (e.weapon !== 'bow') { on_reload.call(this, e); return; } setTimeout(() => { if (this.me && this.me.gun.id === 'bow' && this.me.alive) this.sound.play('nock', { vol: 0.5 }); }, e.time * 620); },
    on_draw({ by }) { if (this.me && by === this.me.id) this.sound.play('pull', { vol: 0.5, vary: 0.05 }); },
    on_drawn({ by }) { if (this.me && by === this.me.id) this.sound.play('taut', { vol: 0.35, vary: 0 }); },

    /* It flies, and it stays where it hits. wall: what it ends in, if anything. */
    shootArrow(from, to, wall, k) {
      const s = make(), list = this.arrows || (this.arrows = []), d = to.map((v, i) => v - from[i]), len = Math.hypot(...d) || 1;
      let q = list.length >= MANY ? list.shift() : null;
      if (!q) { q = { mesh: new T.Mesh(s.arrow, s.stuff) }; q.mesh.castShadow = true; q.mesh.frustumCulled = false; }
      list.push(q);
      this.scene.add(q.mesh);
      Object.assign(q, { from, to, d: d.map((v) => v / len), len, at: 0, wall: wall || null, k, stuck: false, age: 0 });
      q.mesh.quaternion.setFromUnitVectors(UP, this.w.set(...q.d));
      q.mesh.visible = true;
      q.mesh.position.set(...from);
    },
    arrowStep(dt) {
      for (const q of this.arrows || []) {
        if (!q.mesh.visible) continue;
        q.age += dt;
        if (q.stuck) {
          if (q.shiver > 0) { q.shiver -= dt * 2.6; const a = Math.sin(q.age * 70) * 0.09 * Math.max(0, q.shiver); q.mesh.rotateX(a - q.bent); q.bent = a; }
          if (q.age > 24 || (q.wall.solid && q.wall.solid.gone)) q.mesh.visible = false;
          continue;
        }
        const was = q.at;
        q.at = Math.min(q.len, q.at + 95 * dt);
        q.mesh.position.set(...q.from.map((v, i) => v + q.d[i] * q.at));
        const a = Math.max(0, was - 1.4), p = (t) => q.from.map((v, i) => v + q.d[i] * t);
        this.fx.tracer(p(a), p(q.at), [1.1, 1, 0.8], 0.012, 0.35);
        if (q.at < q.len) continue;
        if (!q.wall) { q.mesh.visible = false; continue; }
        this.fx.impact(q.to, q.wall);
        this.sound.play('stick', { x: q.to[0], z: q.to[2], vol: 0.7, vary: 0.2 });
        const deep = 0.05; q.mesh.position.set(...q.to.map((v, i) => v + q.d[i] * deep));
        Object.assign(q, { stuck: true, shiver: 1, bent: 0, age: 0 });
      }
    },

    /* ---------- the rope ---------- */
    on_hook({ by, on, at, up }) {
      const mine = this.me && by === this.me.id;
      if (on) {
        if (mine) this.arms.used('hook');
        this.rope(by, at);
        this.sound.play('hookshot', mine ? { vol: 0.8 } : { ...this.ropes.get(by).near, vol: 0.8 });
        return;
      }
      const r = this.ropes && this.ropes.get(by);
      if (r) r.back = 0.0001;
      if (mine && up) this.on_landed({ fast: 4 });
    },
    rope(by, at) {
      const all = this.ropes || (this.ropes = new Map()), s = make();
      let r = all.get(by);
      if (!r) { r = { cord: new T.Mesh(s.rope, s.stuff), hook: new T.Mesh(s.hook, s.stuff) }; r.cord.frustumCulled = r.hook.frustumCulled = false; r.hook.castShadow = true; all.set(by, r); }
      Object.assign(r, { at, t: 0, back: 0, bit: false, near: { x: at[0], z: at[2] } });
      this.scene.add(r.cord, r.hook);
    },
    ropeStep(dt) {
      this.arms.roped = Boolean(this.me) && this.ropes.has(this.me.id);
      for (const [by, r] of this.ropes || []) {
        const mine = this.me && by === this.me.id, from = this.handOf(by, mine);
        r.t += dt;
        const far = from && Math.hypot(...r.at.map((v, i) => v - from[i]));
        /* It flies out, holds, and comes back to you when you are there. A friend's one lets go by itself. */
        if (!mine && !r.back && (r.t > 2.2 || (far < 1.7 && r.t > 0.25))) r.back = 0.0001;
        if (r.back) r.back += dt / 0.16;
        if (!from || r.back >= 1) { this.scene.remove(r.cord, r.hook); this.ropes.delete(by); if (mine) this.arms.roped = false; continue; }
        const k = r.back ? 1 - r.back : Math.min(1, (r.t * CS.HOOK.flies) / Math.max(0.1, far)), tip = from.map((v, i) => lerp(v, r.at[i], k)), d = this.w.set(tip[0] - from[0], tip[1] - from[1], tip[2] - from[2]), len = Math.max(0.01, d.length());
        d.divideScalar(len);
        r.cord.quaternion.setFromUnitVectors(UP, d); r.hook.quaternion.copy(r.cord.quaternion);
        r.cord.position.set((from[0] + tip[0]) / 2, (from[1] + tip[1]) / 2, (from[2] + tip[2]) / 2); r.cord.scale.set(1, 1, len);
        r.hook.position.set(...tip);
        if (k >= 1 && !r.bit && !r.back) { r.bit = true; this.sound.play('hookbite', { ...(mine ? {} : r.near), vol: 0.75 }); if (mine) this.sound.play('reel', { vol: 0.5 }); this.fx.spark(...r.at, [0, 1, 0], 8, [2.2, 1.7, 1], 3); }
      }
    },
    handOf(by, mine) {
      if (mine) {
        const k = this.arms.kits.hook, m = Math.tan((this.camera.fov * Math.PI) / 360) / Math.tan((this.arms.camera.fov * Math.PI) / 360), v = this.v.set(0, 0.052, -0.13);
        if (k && k.root.visible && !(this.stage > 0.3)) { v.applyMatrix4(k.root.matrixWorld); v.x *= m; v.y *= m; } else v.set(-0.2, -0.25, -0.4);
        v.applyMatrix4(this.camera.matrixWorld);
        return [v.x, v.y, v.z];
      }
      const q = this.peers.get(by), b = q ? q.body : [...this.bodies].filter(([f]) => f.id === by || f.who === by).map((e) => e[1])[0];
      if (!b) return null;
      b.root.updateMatrixWorld(true);
      const v = this.v.set(0, -0.32, 0.05).applyMatrix4(b.bones.foreL.matrixWorld);
      return [v.x, v.y, v.z];
    },

    update(dt, me, o) { view.update.call(this, dt, me, o); if (this.arrows) this.arrowStep(dt); if (this.ropes && this.ropes.size) { this.camera.updateMatrixWorld(); this.ropeStep(dt); } },
    sweep() { this.arms.roped = false; for (const q of this.arrows || []) this.scene.remove(q.mesh); for (const r of (this.ropes || new Map()).values()) this.scene.remove(r.cord, r.hook); this.arrows = this.ropes = null; },
    restart(game) { this.sweep(); restart.call(this, game); },
    dispose() { this.sweep(); dispose.call(this); },
  });

  /* ================= in the game ================= */

  (CS.ADDONS = CS.ADDONS || []).push({
    on_nohold() { this.hud.tip('Nothing to hold on to there. Aim at a roof or a wall', 2.4); this.sound.play('empty', { vol: 0.5, rate: 0.8 }); },
    on_drawn({ by }) { if (by === this.me.id) this.buzz(12); },
    on_hook({ by, on, up }) {
      if (by !== this.me.id) return;
      this.buzz(on ? 30 : 15);
      if (!on && up) { this.tally('hooks'); this.missions(); }
    },
  });
})();
