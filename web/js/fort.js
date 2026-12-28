/* Camera Shooter - how a base looks: the power core, walls, automatic guns, spikes and first aid, each in
   three steps, and the see-through one that shows where the next piece goes. It adds to the view in view.js. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp } = CS, { MAKE } = CS.yard, B = CS.BASE;
  const STEEL = { color: '#7b8287', rough: 0.42, metal: 0.8, wear: 0.4 }, DARK = { color: '#2a2e31', rough: 0.65, metal: 0.5, wear: 0.3 }, WARN = { color: '#d9a321', rough: 0.55, wear: 0.35 }, WHITE = { color: '#dfe3e2', rough: 0.5, wear: 0.25 };
  const BLUE = '#4cc4ff', GREEN = '#46e08a';

  Object.assign(MAKE, {
    /* Everything stands around this. The crystal turns and is a piece of its own. */
    basecore(k) {
      k.loft([[0, 0.82, 0.82], [0.05, 0.84, 0.84], [0.16, 0.8, 0.8], [0.2, 0.66, 0.66], [0.3, 0.62, 0.62], [0.32, 0.4, 0.4]], { seg: 8, ...DARK });
      k.loft([[0.17, 0.745, 0.745], [0.185, 0.75, 0.75], [0.2, 0.745, 0.745]], { seg: 28, open: true, color: BLUE, glow: 1.8 });
      for (let i = 0; i < 4; i++) k.place({ rot: [0, (i * Math.PI) / 2, 0] }, () => {
        k.box(0.17, 0.42, 0.26, { at: [0, 0.3, 0.6], bevel: 0.03, ...STEEL });
        k.tube([[0, 0.46, 0.63], [0, 0.95, 0.69], [0, 1.45, 0.58], [0, 1.74, 0.34]], [0.062, 0.05, 0.045, 0.04], { seg: 8, ...STEEL });
        k.box(0.05, 0.13, 0.012, { at: [0, 0.34, 0.735], bevel: 0.004, color: BLUE, glow: 1.5 });
        k.box(0.12, 0.04, 0.2, { at: [0.26, 0.225, 0.5], rot: [0, 0.5, 0], bevel: 0.008, ...WARN });
      });
      k.loft([[1.7, 0.36, 0.36], [1.74, 0.42, 0.42], [1.84, 0.4, 0.4], [1.9, 0.26, 0.26], [1.95, 0.1, 0.1]], { seg: 8, ...DARK });
      k.loft([[0.32, 0.27, 0.27], [0.4, 0.25, 0.25], [0.46, 0.12, 0.12]], { seg: 16, ...STEEL });
      k.loft([[1.52, 0.1, 0.1], [1.6, 0.22, 0.22], [1.71, 0.25, 0.25]], { seg: 16, ...STEEL });
    },
    /* Planks, then iron, then concrete with steel in it. */
    basewall(k, o, r) {
      const n = o.level || 0, h = 1.15;
      if (n === 0) {
        const wood = ['#8a6138', '#7a5530', '#94693f'];
        for (const s of [1, -1]) for (let i = 0; i < 5; i++) k.box(1.96 - r() * 0.05, 0.2, 0.045, { at: [(r() - 0.5) * 0.02, 0.13 + i * 0.222, s * 0.105], rot: [0, 0, (r() - 0.5) * 0.014], bevel: 0.008, color: wood[(i + (s > 0 ? 0 : 1)) % 3], rough: 0.95, dim: 0.85 + r() * 0.3 });
        for (const x of [-0.86, 0, 0.86]) { k.box(0.13, h, 0.15, { at: [x, h / 2, 0], bevel: 0.012, color: '#5f4326', rough: 0.95 }); for (const s of [1, -1]) for (const y of [0.13, 0.57, 1.02]) k.ball([0.013, 0.013, 0.008], { at: [x, y, s * 0.13], ...STEEL, seg: 6, rows: 4 }); }
        for (const s of [1, -1]) k.box(1.72, 0.12, 0.03, { at: [0, 0.57, s * 0.143], rot: [0, 0, s * 0.42], bevel: 0.008, color: '#6b4a2b', rough: 0.95 });
        return;
      }
      if (n === 1) {
        k.box(1.94, h - 0.1, 0.1, { at: [0, h / 2 - 0.02, 0], bevel: 0.01, color: '#6f7a80', rough: 0.55, metal: 0.65, wear: 0.65 });
        for (const s of [1, -1]) for (let i = 0; i < 12; i++) k.can(0.055, 0.055, h - 0.16, { at: [-0.88 + i * 0.16, h / 2 - 0.02, s * 0.055], seg: 8, color: i % 5 === 2 ? '#8b5a3b' : '#76828a', rough: 0.5, metal: 0.7, wear: 0.6 });
        for (const s of [1, -1]) { k.box(0.12, h, 0.3, { at: [s * 0.94, h / 2, 0], bevel: 0.02, ...STEEL }); for (const y of [0.1, 1.06]) k.box(1.84, 0.12, 0.05, { at: [0, y, s * 0.13], bevel: 0.012, ...DARK }); }
        for (let i = 0; i < 7; i++) for (const s of [1, -1]) k.slab([[-0.09, -0.045], [0.03, -0.045], [0.09, 0.045], [-0.03, 0.045]], 0.008, { at: [-0.75 + i * 0.25, 1.06, s * 0.156], rot: s < 0 ? [0, Math.PI, 0] : [0, 0, 0], bevel: 0.001, ...WARN });
        return;
      }
      k.box(2, 0.24, 0.34, { at: [0, 0.12, 0], bevel: 0.03, ...DARK });
      for (const x of [-0.67, 0, 0.67]) k.box(0.62, 0.8, 0.26, { at: [x, 0.62, 0], bevel: 0.035, color: '#a3a7a5', rough: 0.9, dim: 0.92 + r() * 0.12 });
      for (const x of [-0.98, -0.335, 0.335, 0.98]) k.box(x * x > 0.5 ? 0.09 : 0.075, 1.05, 0.32, { at: [x * 0.985, 0.56, 0], bevel: 0.015, ...STEEL });
      k.box(2, 0.13, 0.34, { at: [0, 1.085, 0], bevel: 0.025, ...STEEL });
      for (const s of [1, -1]) { k.box(1.86, 0.035, 0.012, { at: [0, 1.085, s * 0.173], bevel: 0.004, color: BLUE, glow: 2 }); for (const x of [-0.67, 0, 0.67]) for (const [a, b] of [[-0.24, 0.3], [0.24, 0.3], [-0.24, 0.94], [0.24, 0.94]]) k.ball([0.024, 0.024, 0.014], { at: [x + a, b, s * 0.13], ...STEEL, seg: 8, rows: 5 }); }
    },
    /* Only the stand. What turns is below. */
    basegun(k, o) {
      const n = o.level || 0;
      k.loft([[0, 0.42, 0.42], [0.04, 0.42, 0.42], [0.09, 0.36, 0.36], [0.1, 0.2, 0.2]], { seg: 20, ...DARK });
      for (let i = 0; i < 3 + n; i++) k.place({ rot: [0, (i * 6.2832) / (3 + n), 0] }, () => { k.tube([[0, 0.08, 0.34], [0, 0.42, 0.2], [0, 0.78, 0.08]], [0.045, 0.036, 0.034], { seg: 7, ...STEEL }); k.box(0.13, 0.05, 0.1, { at: [0, 0.075, 0.33], bevel: 0.012, ...WARN }); });
      k.can(0.075, 0.075, 0.7, { at: [0, 0.6, 0], seg: 14, ...DARK });
      k.can(0.16, 0.18, 0.08, { at: [0, 0.96, 0], seg: 20, ...STEEL });
      if (n > 1) k.loft([[0.995, 0.175, 0.175], [1.005, 0.18, 0.18], [1.015, 0.175, 0.175]], { seg: 20, open: true, color: BLUE, glow: 2 });
    },
    /* A plate with teeth. */
    basespikes(k, o, r) {
      const n = o.level || 0, teeth = [4, 5, 6][n], tip = n > 1 ? { color: '#d9e6ee', rough: 0.2, metal: 0.95 } : n ? STEEL : { color: '#8d8f8a', rough: 0.55, metal: 0.6, wear: 0.7 };
      k.box(1.6, 0.05, 1.6, { at: [0, 0.03, 0], bevel: 0.012, ...(n ? DARK : { color: '#6b4a2b', rough: 0.95 }) });
      for (const s of [1, -1]) { k.box(1.6, 0.07, 0.07, { at: [0, 0.045, s * 0.765], bevel: 0.012, ...(n > 1 ? { color: BLUE, glow: 1.2 } : n ? STEEL : DARK) }); k.box(0.07, 0.07, 1.6, { at: [s * 0.765, 0.045, 0], bevel: 0.012, ...(n ? STEEL : DARK) }); }
      for (let i = 0; i < teeth; i++) for (let j = 0; j < teeth; j++) { const at = 1.24 / (teeth - 1), h = (0.24 + r() * 0.06) * (1 + n * 0.12); k.can(0.035, 0.004, h, { at: [-0.62 + i * at, 0.05 + h / 2, -0.62 + j * at], rot: [(r() - 0.5) * 0.24, 0, (r() - 0.5) * 0.24], seg: 6, ...tip }); }
    },
    /* A cabinet with a green cross. */
    baseaid(k, o) {
      const n = o.level || 0;
      k.box(0.68, 0.1, 0.56, { at: [0, 0.05, 0], bevel: 0.02, ...DARK });
      k.box(0.6, 0.86, 0.48, { at: [0, 0.53, 0], bevel: 0.045, ...WHITE });
      k.box(0.66, 0.08, 0.54, { at: [0, 0.99, 0], bevel: 0.025, ...(n ? STEEL : WHITE) });
      for (const s of [1, -1]) k.place({ rot: [0, s > 0 ? 0 : Math.PI, 0] }, () => { for (const [w, h] of [[0.09, 0.3], [0.3, 0.09]]) k.box(w, h, 0.012, { at: [0, 0.62, 0.246], bevel: 0.004, color: GREEN, glow: 1.3 + n * 0.5 }); k.box(0.4, 0.02, 0.01, { at: [0, 0.34, 0.243], bevel: 0.003, ...DARK }); k.box(0.1, 0.035, 0.03, { at: [0, 0.27, 0.25], bevel: 0.008, ...STEEL }); });
      if (n) for (const s of [1, -1]) k.box(0.025, 0.7, 0.03, { at: [s * 0.3, 0.55, 0.23], bevel: 0.006, color: GREEN, glow: 1.6 });
      if (n > 1) { k.can(0.03, 0.03, 0.24, { at: [0.2, 1.13, -0.12], seg: 8, ...STEEL }); k.ball(0.045, { at: [0.2, 1.27, -0.12], color: GREEN, glow: 2.6, seg: 10, rows: 6 }); }
    },
  });

  /* The part of an automatic gun that turns. It looks along +z, with its middle at the top of the stand. */
  function head(n) {
    const k = new CS.Sculpt();
    k.box(0.26, 0.2, 0.42, { at: [0, 0.03, -0.05], bevel: 0.035, ...(n > 1 ? WHITE : { color: '#5f6e4a', rough: 0.6, metal: 0.3, wear: 0.4 }) });
    k.box(0.14, 0.09, 0.2, { at: [0, 0.16, -0.08], bevel: 0.02, ...DARK });
    k.ball([0.03, 0.03, 0.02], { at: [0, 0.165, 0.025], color: n > 1 ? BLUE : '#ff5a2a', glow: 2.6, seg: 10, rows: 6 });
    k.box(0.12, 0.17, 0.2, { at: [0.19, 0.01, -0.06], bevel: 0.018, ...WARN });
    const pipe = (x, y, r, l) => { k.can(r, r, l, { at: [x, y, 0.14 + l / 2], rot: [Math.PI / 2, 0, 0], seg: 10, ...DARK }); k.can(r * 1.5, r * 1.5, 0.07, { at: [x, y, 0.12 + l], rot: [Math.PI / 2, 0, 0], seg: 10, ...STEEL }); };
    if (n === 0) pipe(0, 0.03, 0.028, 0.4);
    if (n === 1) for (const s of [1, -1]) pipe(s * 0.07, 0.03, 0.026, 0.42);
    if (n > 1) { for (let i = 0; i < 6; i++) pipe(Math.sin(i * 1.047) * 0.062, 0.03 + Math.cos(i * 1.047) * 0.062, 0.017, 0.44); k.can(0.1, 0.1, 0.05, { at: [0, 0.03, 0.4], rot: [Math.PI / 2, 0, 0], seg: 16, ...STEEL }); }
    for (const s of [1, -1]) k.box(0.02, 0.22 + n * 0.05, 0.2, { at: [s * (n > 1 ? 0.27 : 0.15), 0.0, 0.0], rot: [0, s * 0.14, 0], bevel: 0.006, ...(n > 1 ? { color: BLUE, glow: 0.5, rough: 0.4 } : STEEL) });
    return k.geometry();
  }
  const shape = {}, own = (key, make) => shape[key] || (shape[key] = make());
  const stand = (id, level) => own(id + level, () => { const k = new CS.Sculpt(); CS.addProp(k, { kind: 'base' + id, x: 0, z: 0, y: 0, rot: 0, level }); return k.geometry(); });
  const crystal = () => own('crystal', () => { const k = new CS.Sculpt(); k.loft([[-0.5, 0.01, 0.01], [-0.18, 0.2, 0.2], [0.18, 0.2, 0.2], [0.5, 0.01, 0.01]], { seg: 6, flat: true, color: '#57c4ff', rough: 0.15, glow: 0.95 }); return k.geometry(); });
  CS.fortShape = { stand, head: (n) => own('head' + n, () => head(n)) };

  /* The one you are about to put down, and the ring around it. */
  function plan() {
    const mat = new T.MeshBasicMaterial({ color: '#46e08a', transparent: true, opacity: 0.42, depthWrite: false, fog: false });
    const ring = new T.Mesh(new T.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
    const body = new T.Mesh(undefined, mat), top = new T.Mesh(undefined, mat);
    for (const m of [body, top, ring]) m.renderOrder = 7;
    return { body, top, ring, mat };
  }

  const things = CS.View.prototype.stageThings, clear = CS.View.prototype.clearThings;
  Object.assign(CS.View.prototype, {
    clearThings() {
      clear.call(this);
      if (this.fort) { for (const [, q] of this.fort.parts) this.scene.remove(q.body, q.top || q.body); this.scene.remove(this.fort.core, this.fort.heart, this.fort.plan.body, this.fort.plan.top, this.fort.plan.ring); this.fort = null; }
      this.forge = null;
    },
    stageThings(dt) { things.call(this, dt); if (this.game.core) this.stageFort(dt); },
    solidMesh(geometry) { const m = new T.Mesh(geometry, this.world.stuff); m.castShadow = m.receiveShadow = true; return m; },
    stageFort(dt) {
      const { game, fx, t } = this, { core } = game;
      if (!this.fort) {
        this.fort = { parts: new Map(), core: this.solidMesh(stand('core', 0)), heart: this.solidMesh(crystal()), plan: plan() };
        this.fort.core.position.set(core.x, 0, core.z);
        this.scene.add(this.fort.core, this.fort.heart, this.fort.plan.body, this.fort.plan.top, this.fort.plan.ring);
      }
      const { parts, heart, plan: ghost } = this.fort, life = clamp(core.hp / core.max, 0, 1), bad = 1 - life;
      heart.visible = core.hp > 0;
      heart.position.set(core.x, 1.04 + Math.sin(t * 1.7) * 0.05, core.z); heart.rotation.y = t * (0.7 + bad * 2.4);
      const beat = 0.75 + 0.25 * Math.sin(t * (2 + bad * 9)), hot = core.flash > 0 ? 1 : 0;
      if (core.hp > 0) { fx.glow(core.x, 1.05, core.z, 2.2 + hot, [0.25 + bad * 2.2 + hot, 1.3 * life + 0.15, 2.3 * life + 0.05], 0.5 * beat); if (dt && life < 0.35 && Math.random() < 0.16) fx.puff(core.x + (Math.random() - 0.5) * 0.7, 1.7, core.z + (Math.random() - 0.5) * 0.7, [0, 1, 0], 1, [0.08, 0.08, 0.09], 0.4, 0.4, 1.2); }

      for (const p of game.parts) {
        const d = B.parts[p.n];
        let q = parts.get(p);
        if (!q || q.level !== p.level) {
          if (q) this.scene.remove(q.body, q.top || q.body);
          q = { level: p.level, body: this.solidMesh(stand(d.id, p.level)), top: d.id === 'gun' ? this.solidMesh(CS.fortShape.head(p.level)) : null, at: q ? t - 0.05 : t, kick: 0 };
          this.scene.add(q.body); if (q.top) this.scene.add(q.top);
          parts.set(p, q);
        }
        /* It comes up out of the ground, and shakes when it is hit. */
        const up = Math.min(1, (t - q.at) / 0.22), grow = up < 1 ? 0.25 + 0.75 * (1 - (1 - up) ** 3) + Math.sin(up * Math.PI) * 0.08 : 1, hit = clamp(1 - (t - (p.hitAt || -9)) * 6, 0, 1);
        q.body.position.set(p.x, 0, p.z); q.body.scale.set(1, grow, 1);
        q.body.rotation.set(Math.sin(t * 70) * 0.035 * hit, p.rot, Math.cos(t * 61) * 0.03 * hit);
        if (q.top) {
          q.kick = damp(q.kick, 0, 16, dt);
          q.top.rotation.order = 'YXZ';
          q.top.rotation.set(-(p.tip || 0), p.yaw, 0);
          q.top.position.set(p.x - Math.sin(p.yaw) * q.kick * 0.07, 1.1 * grow, p.z - Math.cos(p.yaw) * q.kick * 0.07);
          q.top.scale.setScalar(grow);
        }
        if (d.id === 'aid') {
          fx.glow(p.x, 0.7, p.z, 1.2, [0.15, 1.3, 0.6], 0.16 + 0.05 * Math.sin(t * 2.4 + p.id));
          if (dt && p.busy !== undefined && game.time - p.busy < 0.2 && Math.random() < 0.22) { fx.plus(this.me.x, this.me.y + 0.5, this.me.z, 1); this.sound.play('heal', { vol: 0.25, gap: 1.2, rate: 1.2 }); }
        }
        if (dt && p.hp < p.max * 0.35 && Math.random() < 0.05) fx.puff(p.x, d.h * 0.8, p.z, [0, 0.8, 0], 1, [0.1, 0.1, 0.1], 0.3, 0.35, 1.1);
      }
      for (const [p, q] of parts) if (p.gone) { this.scene.remove(q.body, q.top || q.body); parts.delete(p); }

      /* ---- where the next piece goes ---- */
      const f = this.forge, at = f && f.at, show = Boolean(at && this.me && this.me.alive);
      ghost.body.visible = ghost.top.visible = ghost.ring.visible = false;
      if (!show || (at.part && at.part.core)) return;
      const n = at.part ? at.part.n : f.n, level = at.part ? at.part.level : 0, d = B.parts[n], x = at.part ? at.part.x : at.x, z = at.part ? at.part.z : at.z, turn = at.part ? at.part.rot : (at.turn * Math.PI) / 4, ok = !at.why && game.metal >= d.cost, big = at.part ? 1.025 : 1;
      ghost.body.visible = true;
      ghost.body.geometry = stand(d.id, level);
      ghost.body.position.set(x, 0.01, z); ghost.body.rotation.y = turn; ghost.body.scale.setScalar(big);
      if (d.id === 'gun') { ghost.top.visible = true; ghost.top.geometry = CS.fortShape.head(level); ghost.top.rotation.order = 'YXZ'; ghost.top.rotation.set(at.part ? -(at.part.tip || 0) : 0, at.part ? at.part.yaw : turn, 0); ghost.top.position.set(x, 1.11, z); ghost.top.scale.setScalar(big); }
      ghost.mat.color.set(at.part ? '#ffd84a' : ok ? '#46e08a' : '#ff4a35');
      ghost.mat.opacity = at.part ? 0.2 + 0.08 * Math.sin(t * 6) : 0.42;
      if (d.far) { ghost.ring.visible = true; ghost.ring.position.set(x, 0.05, z); ghost.ring.scale.set(d.far[level], 1, d.far[level]); ghost.ring.material.color.set(d.id === 'aid' ? GREEN : '#ffffff'); }
    },
    on_built({ part: p }) { this.fx.puff(p.x, 0.2, p.z, [0, 0.4, 0], 6, [0.5, 0.47, 0.4], 0.5, 0.5); this.fx.spark(p.x, 0.5, p.z, [0, 0.8, 0], 8, [2.4, 1.8, 0.7], 3); this.sound.play('clunk', { x: p.x, z: p.z, vol: 1.1 }); this.sound.play('rack', { x: p.x, z: p.z, vol: 0.5, rate: 0.8 }); },
    on_partgone({ part: p, how }) {
      if (p.solid) this.fx.holes.clearOn(p.solid);
      if (how === 'sold') { this.fx.puff(p.x, 0.4, p.z, [0, 0.5, 0], 6, [0.5, 0.48, 0.44], 0.4, 0.45); this.sound.play('coin', { x: p.x, z: p.z, vol: 0.7 }); return; }
      this.fx.chips(p.x, 0.6, p.z, [0, 1, 0], 14, 0.07); this.fx.puff(p.x, 0.6, p.z, [0, 0.6, 0], 10, [0.34, 0.31, 0.27], 0.6, 0.6); this.fx.shakeAt(p.x, p.z, 0.3);
      this.sound.play('crash', { x: p.x, z: p.z, vol: 1.2, far: 45, echo: true });
    },
    on_worked({ part: p, what }) {
      const h = p.core ? 1 : 0.7;
      this.fx.spark(p.x, h, p.z, [0, 1, 0], what === 'up' ? 22 : 10, what === 'up' ? [1.2, 2.2, 3] : [2.4, 1.8, 0.7], 4);
      if (what === 'up') { this.fx.puff(p.x, h, p.z, [0, 0.5, 0], 6, [0.5, 0.5, 0.52], 0.45, 0.45); this.sound.play('level', { x: p.x, z: p.z, vol: 0.9 }); } else this.sound.play('clang', { x: p.x, z: p.z, vol: 0.7, rate: 1.4 });
    },
    on_parthit({ part: p }) {
      if (this.t - (p.hitAt || -9) < 0.12) return;
      p.hitAt = this.t;
      if (p.kind === 'spikes') return;
      this.sound.play(p.level || p.kind !== 'wall' ? 'clang' : 'thud', { x: p.x, z: p.z, vol: 0.7, rate: 0.7, gap: 0.12 });
      this.fx.spark(p.x, 0.8, p.z, [0, 0.6, 0], 4, p.level ? [2.4, 1.7, 0.7] : [0.8, 0.6, 0.35], 3);
    },
    on_gunfire({ part: p, from, to }) {
      const q = this.fort && this.fort.parts.get(p), far = Math.hypot(p.x - this.eye.x, p.z - this.eye.z);
      if (q) q.kick = 1;
      this.fx.tracer(from, to, p.level > 1 ? [0.8, 1.9, 3] : [2.4, 1.6, 0.7], 0.013, 0.7);
      if (far < 24) this.fx.glow(from[0], from[1], from[2], 0.55, p.level > 1 ? [0.8, 1.9, 3] : [3, 1.9, 0.8], 0.8);
      this.sound.play('uzi', { x: p.x, z: p.z, vol: 0.4, rate: 1.25 - p.level * 0.12, gap: 0.07 });
    },
    on_corehit({ x, z }) { const { core } = this.game; this.sound.play('clang', { x: core.x, z: core.z, vol: 1, rate: 0.5, gap: 0.15, far: 50 }); this.fx.spark(core.x + ((x || core.x) - core.x) * 0.5, 1, core.z + ((z || core.z) - core.z) * 0.5, [0, 0.7, 0], 10, [0.7, 2, 3.2], 4); },
    on_corefell() { const { core } = this.game; this.fx.blast(core.x, 1.1, core.z, 6); this.fx.spark(core.x, 1.2, core.z, [0, 1, 0], 50, [0.8, 2.2, 3.4], 9); this.fx.shake = 1; this.sound.play('boom', { vol: 1.8, echo: true }); this.sound.play('crash', { vol: 1, rate: 0.6 }); },
  });
})();
