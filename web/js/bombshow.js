/* Camera Shooter - how Hot bomb and Guard the king of version 4.5 look and sound: the bomb with its burning fuse, the boxing
   gloves, the golden sceptre, and the crown on a king's head. It adds to the weapons in guns.js, to what people hold in held.js
   and to the view in view.js. The rules are in hotbomb.js and king.js, and what the screen says is in party4.js.              */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, { BUILD, SWINGS, TIME, fist, BRASS, SILVER } = CS.forge, F = CS.forge;
  const { sin, cos, max, random, PI } = Math, TAU = PI * 2, rand = (a, b) => a + random() * (b - a);

  /* ================= what you hold ================= */

  const IRON = { color: '#1b1e22', rough: 0.34, metal: 0.55 }, GOLD = { color: '#f0b63a', rough: 0.24, metal: 0.9 };
  /* The fuse leaves the cap and bends over. Its end burns. */
  const FUSE = [[0, 1.16, 0], [0.05, 1.42, 0.02], [0.24, 1.6, 0.03], [0.4, 1.52, 0.01]];
  /* The bomb, r wide, in the middle of its own place. */
  const shell = (k, r) => {
    k.ball(r, { ...IRON, seg: 26, rows: 18 });
    k.loft([[0.9 * r, 0.4 * r, 0.4 * r], [1.14 * r, 0.37 * r, 0.37 * r], [1.18 * r, 0.3 * r, 0.3 * r]], { seg: 18, ...BRASS });
    k.tube(FUSE.map(([x, y, z]) => [x * r, y * r, z * r]), 0.055 * r, { color: '#cbb98c', rough: 0.9, seg: 7 });
    /* A face that does not like you, on both sides: two eyes and some teeth. */
    for (const turn of [0, PI]) k.place({ rot: [0, turn, 0] }, () => {
      const on = (a, b, fn) => k.place({ rot: [-b, a, 0] }, () => k.place({ at: [0, 0, r * 0.985] }, fn));
      for (const s of [1, -1]) on(s * 0.36, 0.3, () => k.ball([0.2 * r, 0.24 * r, 0.05 * r], { color: '#f4f1e6', rough: 0.5, seg: 12, rows: 8 }));
      for (const s of [1, -1]) on(s * 0.31, 0.27, () => k.ball([0.09 * r, 0.12 * r, 0.085 * r], { color: '#17110d', rough: 0.3, seg: 10, rows: 7 }));
      for (const s of [1, -1]) on(s * 0.36, 0.56, () => k.box(0.42 * r, 0.09 * r, 0.1 * r, { rot: [0, 0, s * 0.42], bevel: 0.02 * r, ...IRON }));
      for (let i = -2; i <= 2; i++) on(i * 0.17, -0.34 + Math.abs(i) * 0.05, () => k.box(0.13 * r, 0.17 * r, 0.05 * r, { bevel: 0.02 * r, color: '#f4f1e6', rough: 0.5 }));
    });
  };
  /* What shines on it: a belt of light round its middle, and the end of the fuse. Two shapes, because both flicker on their own. */
  const lamps = {};
  const lampOf = (r) => {
    if (lamps[r]) return lamps[r];
    const belt = new CS.Sculpt(), tip = new CS.Sculpt(), { 0: x, 1: y, 2: z } = FUSE[3];
    belt.loft([[-0.075 * r, 1.0 * r, 1.0 * r], [-0.05 * r, 1.035 * r, 1.035 * r], [0.05 * r, 1.035 * r, 1.035 * r], [0.075 * r, 1.0 * r, 1.0 * r]], { seg: 32, open: true, color: '#ffffff' });
    for (let i = 0; i < 6; i++) tip.place({ at: [x * r, y * r, z * r], rot: [i * 1.05, i * 2.1, 0] }, () => tip.loft([[0, 0.07 * r, 0.07 * r], [0.36 * r, 0.004 * r, 0.004 * r]], { seg: 5, color: '#ffffff' }));
    return (lamps[r] = { belt: belt.geometry(), tip: tip.geometry() });
  };
  /* A lamp of its own for your hands, and one for the big world, where there is fog. */
  const lights = () => ({ belt: new T.MeshBasicMaterial({ color: '#ff2a12' }), tip: new T.MeshBasicMaterial({ color: '#ffd27a' }) });
  const glowing = (r, stuff) => { const s = lampOf(r), root = new T.Group(), belt = new T.Mesh(s.belt, stuff.belt), tip = new T.Mesh(s.tip, stuff.tip), { 0: x, 1: y, 2: z } = FUSE[3]; for (const m of [belt, tip]) { m.frustumCulled = false; root.add(m); } root.fire = tip; root.at = new T.Vector3(x * r, y * r, z * r); return root; };
  /* beat: 1 at a tick and quickly down to 0. hot: how soon it goes off, 0 to 1. */
  const shine = (stuff, beat, hot, t) => { const k = 0.18 + 0.82 * beat; stuff.belt.color.setRGB((0.7 + 1.5 * hot) * k + 0.15, 0.06 + 0.16 * beat * (1 - hot), 0.03); const f = 0.75 + 0.25 * sin(t * 71) * sin(t * 43); stuff.tip.color.setRGB(1.5 * f, 0.72 * f, 0.12 * f); };

  const MINE = 0.082, THEIRS = 0.135, HIGH = { [MINE]: 0.105, [THEIRS]: 0.14 };
  let small = true;
  BUILD.hotbomb = () => {
    const body = new CS.Sculpt(), r = small ? MINE : THEIRS;
    body.place({ at: [0, HIGH[r], -0.02], rot: [0, 0.35, 0] }, () => shell(body, r));
    body.place({ at: [0, 0.0, 0.01], rot: [0.95, 0, 0] }, () => fist(body, 1, { thick: 0.036, open: 1 }));
    return { body, blade: [0.05, 0.16], melee: true, wrists: [[0.03, -0.035, 0.055]], at: [0.17, -0.245, -0.44], lie: [-0.06, 0.98, -0.16], shine: [1, 0.45, 0.2] };
  };
  /* Held out at somebody, with a straight arm. */
  SWINGS.hotbomb = [
    [[0.22, [0.22, -0.2, -0.3], [0, 0.97, 0.2]], [0.48, [0.07, -0.13, -0.66], [-0.05, 0.96, -0.28]], [0.66, [0.08, -0.15, -0.6], [-0.05, 0.97, -0.22]]],
    [[0.22, [0.3, -0.18, -0.32], [0.2, 0.96, 0.15]], [0.48, [-0.02, -0.13, -0.62], [-0.2, 0.94, -0.28]], [0.66, [-0.1, -0.16, -0.54], [-0.26, 0.94, -0.2]]],
  ];
  TIME.hotbomb = 0.36;

  /* Boxing gloves, one on each hand. */
  BUILD.glove = () => {
    const body = new CS.Sculpt(), left = new CS.Sculpt(), RED = { color: '#d3231b', rough: 0.3 }, CUFF = { color: '#f3efe6', rough: 0.7 };
    const one = (k, s) => k.place({ scale: [s, 1, 1] }, () => {
      k.loft([[-0.075, 0.036, 0.034], [-0.02, 0.041, 0.039], [0.005, 0.045, 0.043, 0, -0.004], [0.05, 0.056, 0.056, 0, -0.012], [0.095, 0.058, 0.06, 0, -0.016], [0.13, 0.048, 0.05, 0, -0.016], [0.15, 0.026, 0.028, 0, -0.014], [0.155, 0.004, 0.004, 0, -0.014]], { seg: 20, ...RED, paint: (x, y, z) => ({ dim: 0.86 + 0.2 * clamp(y * 7, 0, 1) }) });
      k.loft([[-0.1, 0.043, 0.041], [-0.094, 0.046, 0.044], [-0.05, 0.046, 0.044], [-0.044, 0.043, 0.041]], { seg: 20, ...CUFF });
      k.loft([[-0.078, 0.047, 0.045], [-0.066, 0.047, 0.045]], { seg: 20, color: '#d3231b', rough: 0.5, open: true });
      /* The thumb, and the seam where the fingers go in. */
      k.tube([[-0.03, 0.012, -0.03], [-0.052, 0.045, -0.046], [-0.046, 0.082, -0.052]], [0.021, 0.0235, 0.018], { ...RED, seg: 11 });
      k.tube([[-0.05, 0.1, 0.008], [-0.02, 0.118, 0.034], [0.02, 0.118, 0.034], [0.05, 0.1, 0.008]], 0.0032, { color: '#8f130d', rough: 0.6, seg: 5 });
      for (let i = 0; i < 3; i++) k.box(0.034, 0.004, 0.004, { at: [0, 0.012 + i * 0.013, 0.043 + i * 0.0015], rot: [0, 0, i % 2 ? 0.25 : -0.25], bevel: 0.001, color: '#f3efe6', rough: 0.8 });
    });
    one(body, 1); one(left, -1);
    return { body, left, pair: true, blade: [0.02, 0.15], melee: true, wrists: [[0.0, -0.085, 0.0], [0.0, -0.085, 0.0]], at: [0.15, -0.2, -0.4], lie: [-0.26, 0.82, -0.5], shine: [1, 0.5, 0.4], hands: [[1], [-1], [1, -1]] };
  };
  SWINGS.glove = [
    [[0.2, [0.24, -0.14, -0.24], [-0.1, 0.5, -0.86]], [0.42, [0.03, -0.08, -0.62], [-0.06, 0.18, -0.98]], [0.6, [0.06, -0.12, -0.5], [-0.1, 0.4, -0.9]]],
    [[0.2, [0.24, -0.14, -0.24], [-0.1, 0.5, -0.86]], [0.42, [0.03, -0.08, -0.62], [-0.06, 0.18, -0.98]], [0.6, [0.06, -0.12, -0.5], [-0.1, 0.4, -0.9]]],
    [[0.24, [0.17, -0.12, -0.24], [-0.05, 0.5, -0.86]], [0.46, [0.1, -0.1, -0.6], [0, 0.2, -0.98]], [0.64, [0.11, -0.14, -0.5], [-0.05, 0.4, -0.9]]],
  ];
  TIME.glove = 0.4;

  /* A golden stick with a red stone between four claws, for somebody with a crown. */
  BUILD.sceptre = () => {
    const body = new CS.Sculpt(), STONE = { color: '#e0142f', rough: 0.08, glow: 0.45 };
    body.loft([[-0.24, 0.006, 0.006], [-0.232, 0.021, 0.021], [-0.21, 0.023, 0.023], [-0.195, 0.012, 0.012], [0.38, 0.0115, 0.0115], [0.41, 0.02, 0.02], [0.425, 0.026, 0.026], [0.435, 0.014, 0.014]], { seg: 16, ...GOLD });
    /* A ribbon of blue goes round and round it. */
    body.tube(Array.from({ length: 40 }, (_, i) => { const a = i * 0.62; return [sin(a) * 0.0128, 0.075 + i * 0.0073, cos(a) * 0.0128]; }), 0.0044, { color: '#2a49c8', rough: 0.35, seg: 6 });
    for (const y of [-0.17, 0.062, 0.372]) body.loft([[y, 0.0165, 0.0165], [y + 0.012, 0.0165, 0.0165]], { seg: 16, ...GOLD });
    for (let i = 0; i < 4; i++) body.place({ rot: [0, (i * PI) / 2 + 0.4, 0] }, () => body.tube([[0, 0.43, 0.012], [0, 0.455, 0.045], [0, 0.505, 0.05], [0, 0.545, 0.026]], [0.0085, 0.0075, 0.0065, 0.0035], { ...GOLD, seg: 8 }));
    body.ball(0.04, { at: [0, 0.494, 0], ...STONE, seg: 9, rows: 6, crisp: true });
    /* A small cross on top of it all. */
    body.ball(0.0125, { at: [0, 0.545, 0], ...GOLD, seg: 12, rows: 8 }); body.box(0.0105, 0.05, 0.0105, { at: [0, 0.58, 0], bevel: 0.0025, ...GOLD }); body.box(0.034, 0.0105, 0.0105, { at: [0, 0.585, 0], bevel: 0.0025, ...GOLD });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; body.ball(0.0042, { at: [sin(a) * 0.0262, 0.4235, cos(a) * 0.0262], ...SILVER, seg: 7, rows: 5 }); }
    body.place({ at: [0, 0.0, 0] }, () => fist(body, 1, { thick: 0.0145 }));
    return { body, blade: [0.3, 0.6], melee: true, wrists: [[0.027, -0.012, 0.05]], at: [0.19, -0.3, -0.5], lie: [-0.24, 0.9, -0.32], shine: [1, 0.85, 0.35] };
  };
  SWINGS.sceptre = [
    [[0.24, [0.3, -0.06, -0.32], [0.6, 0.78, 0.2]], [0.46, [0.07, -0.13, -0.54], [0, 0.28, -0.96]], [0.64, [-0.2, -0.22, -0.44], [-0.86, -0.12, -0.5]]],
    [[0.24, [0.14, 0.02, -0.36], [0.05, 0.94, 0.34]], [0.46, [0.09, -0.1, -0.54], [0, 0.34, -0.94]], [0.62, [0.07, -0.32, -0.48], [-0.05, -0.5, -0.86]]],
  ];
  TIME.sceptre = 0.42;
  /* In somebody else's hand the bomb is bigger, so that you see from far away who has it. */
  const { plain } = F;
  F.plain = (fn) => { small = false; try { return plain(fn); } finally { small = true; } };

  /* ================= in your own hands ================= */
  const A = CS.Arms.prototype, { update } = A;
  A.update = function (s) {
    update.call(this, s);
    const g = this.now;
    if (!g || g.id !== 'hotbomb') return;
    if (!g.lamp) { this.lit = lights(); g.lamp = glowing(MINE, this.lit); g.lamp.position.set(0, HIGH[MINE], -0.02); g.lamp.rotation.y = 0.35; g.root.add(g.lamp); }
    const q = this.beat || 0;
    shine(this.lit, q, this.hot || 0, this.t);
    g.lamp.fire.scale.setScalar(0.8 + 0.35 * sin(this.t * 53) * sin(this.t * 31));
    g.lamp.fire.position.copy(g.lamp.at).multiplyScalar(1 - g.lamp.fire.scale.x);
    /* Every tick you feel it jump in your hand, and near the end it shakes. */
    const k = 1 + 0.07 * q; g.parts.body.scale.setScalar(k); g.lamp.scale.setScalar(k);
    g.root.position.x += sin(this.t * 90) * 0.0035 * (this.hot || 0) ** 3;
  };

  /* ================= in everybody else's ================= */
  const { hold } = CS.Body.prototype;
  let world = null;
  const outside = () => { if (!world) { world = lights(); for (const k of ['belt', 'tip']) CS.fogged(world[k]); } return world; };
  CS.Body.prototype.hold = function (id, now, mark) {
    const had = this.held;
    hold.call(this, id, now, mark);
    if (this.held === had) return;
    this.lamp = null;
    if (this.has !== 'hotbomb' || !this.held.length) return;
    const mesh = this.held[0].children[0], l = glowing(THEIRS, outside());
    l.position.set(0, HIGH[THEIRS], -0.02); l.rotation.y = 0.35; mesh.add(l); this.lamp = l;
  };

  const V = CS.View.prototype, { update: step, hatOf, restart, dispose } = V, W = new T.Vector3();
  Object.assign(V, {
    /* A king wears the crown, and nobody else does, whatever they bought. */
    hatOf(o) {
      const g = this.game, hat = hatOf.call(this, o);
      if (!g.kings || o.seat === undefined) return hat;
      return g.isKing(g.seats[o.seat]) ? CS.TEAM.royal.crown : hat === CS.TEAM.royal.crown ? '' : hat;
    },
    /* The same for your own head. Your own hat comes back afterwards. */
    ownCrown() {
      const g = this.game, { crown } = CS.TEAM.royal;
      if (!g.kings) return;
      if (this.ownHat === undefined) this.ownHat = this.hat || '';
      this.hat = g.isKing(g.mySeat) ? crown : this.ownHat === crown ? '' : this.ownHat;
    },
    ownHatBack() { if (this.ownHat !== undefined) { this.hat = this.ownHat; this.ownHat = undefined; } },
    restart(game) { this.ownHatBack(); restart.call(this, game); },
    dispose() { this.ownHatBack(); dispose.call(this); },

    update(dt, me, o) {
      const { game } = this;
      if (game.kings) this.ownCrown();
      step.call(this, dt, me, o);
      if (game.kings && dt) this.royals(dt);
      if (game.bomb) this.fuse(dt);
    },
    /* The bomb that somebody holds: it flashes at every tick, and its fuse burns. */
    fuse(dt) {
      const { game, fx, arms } = this, q = game.bomb, s = game.holder, hot = s ? clamp(1 - q.t / (q.full || 1), 0, 1) : 0;
      this.bombBeat = max(0, (this.bombBeat || 0) - dt * (4 + 7 * hot));
      arms.beat = this.bombBeat; arms.hot = hot;
      if (world) shine(world, this.bombBeat, hot, this.t);
      const p = s && game.standing(s);
      if (!p) return;
      const peer = p.me ? null : this.peers.get(p.id), b = p.me ? this.double && this.double.body : p.kind ? this.bodies.get(p) : peer && peer.body;
      if (b && b.lamp) { b.lamp.updateWorldMatrix(true, false); W.copy(b.lamp.at).applyMatrix4(b.lamp.matrixWorld); } else if (p.me) return; else W.set(p.x, (p.me ? p.y : p.up) + 1.2, p.z);
      const c = this.bombBeat;
      fx.glow(W.x, W.y, W.z, 0.5 + 0.2 * sin(this.t * 47), [2.4, 1.3, 0.4], 0.9);
      fx.glow(W.x, W.y - 0.15, W.z, 1.2 + 1.3 * hot, [2.2, 0.35, 0.12], (0.2 + 0.6 * hot) * c);
      if (dt && random() < (0.25 + hot * 0.5) * fx.many) fx.spark(W.x, W.y, W.z, [0, 0.8, 0], 1, [3, 1.5, 0.5], 1.6);
    },
    on_ticked({ x, z, k, mine }) {
      this.bombBeat = 1;
      this.sound.play('bombtick', mine ? { vol: 0.75, rate: 1.25 - 0.3 * k, vary: 0, gap: 0.02 } : { x, z, vol: 1.1, far: 30, rate: 1.25 - 0.3 * k, vary: 0, gap: 0.02 });
    },
    on_bombgot({ seat, from, mine }) {
      const p = this.game.standing(seat), q = from && this.game.standing(from);
      if (!p) return;
      const y = (p.me ? p.y : p.up) + 1.1;
      if (!mine || this.behind) this.fx.spark(p.x, y, p.z, [0, 0.7, 0], 14, [3, 1, 0.3], 4);
      if (q && !q.me) for (let i = 1; i < 6; i++) this.fx.glow(q.x + (p.x - q.x) * i / 6, y + 0.3 * sin(i * PI / 6), q.z + (p.z - q.z) * i / 6, 0.5, [2.4, 1, 0.3], 0.8);
      this.sound.play('passon', mine ? { vol: 0.9 } : { x: p.x, z: p.z, vol: 0.8, far: 34 });
    },
    on_bombed({ x, y, z, mine }) {
      this.fx.blast(x, y + 0.9, z, 4.6);
      this.fx.spark(x, y + 1, z, [0, 1, 0], 26, [3, 0.9, 0.3], 9);
      this.sound.play('boom', mine ? { vol: 1.6, echo: true, gap: 0 } : { x, z, vol: 1.8, far: 75, echo: true, gap: 0 });
    },
    /* You fly off: the picture shakes a little. */

    /* ---------- kings ---------- */
    /* Gold dust falls from every crown, so you see it from across the map. */
    royals(dt) {
      const { game, fx } = this;
      for (const side of [0, 1]) {
        const p = game.standing(game.kingOf(side)), ours = side === game.side;
        if (!p || (p.me && !this.behind) || p.veil > 0) continue;
        const y = (p.me ? p.y : p.up) + (p.me ? 1.75 : 1.8);
        fx.glow(p.x, y + 0.12, p.z, 0.95, [1.5, 1.05, 0.3], 0.34 + 0.08 * sin(this.t * 3 + side));
        if (random() < dt * 9 * fx.many) { const a = rand(0, TAU); fx.lit.add({ x: p.x + sin(a) * 0.2, y: y + rand(0, 0.2), z: p.z + cos(a) * 0.2, vx: sin(a) * 0.25, vy: rand(-0.5, 0.1), vz: cos(a) * 0.25, life: rand(0.6, 1.3), size: rand(0.02, 0.045), r: 2.2, g: ours ? 1.7 : 1.3, b: 0.5, a: 0.9, cell: 6, spin: 0 }); }
      }
    },
    on_crowned({ side, seat, fell }) {
      const p = this.game.standing(seat), ours = side === this.game.side;
      this.sound.play(fell && ours ? 'kingfell' : 'crown', { vol: 0.85, vary: 0 });
      if (p && !p.me) this.fx.spark(p.x, (p.up || 0) + 2, p.z, [0, 1, 0], 24, [2.6, 1.9, 0.5], 3.5);
    },
    /* Close to your king you get better: a few green sparks. */
    on_guarding() { const { me } = this; if (!me || me.hp >= 100 || this.game.time - (me.sore === undefined ? -9 : me.sore) < CS.KING.calm) return; for (let i = 0; i < 3; i++) this.fx.lit.add({ x: me.x + rand(-0.6, 0.6), y: me.y + rand(0.3, 1.4), z: me.z + rand(-0.6, 0.6), vx: 0, vy: 0.9, vz: 0, life: 0.8, size: 0.05, r: 0.5, g: 2.2, b: 0.7, a: 0.9, cell: 6, spin: 0 }); },
  });
})();
