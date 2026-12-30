/* Camera Shooter - how the modes with a job look. This file has what they share, and the treasure robbery: the safe with its
   drill, the gold, the diamond and the van. The tower is in scenes-tower.js, the town and the bus are in scenes-town.js.
   It adds to the view in view.js. What is drawn comes from game.quest alone, so a replay can show it as it was back then.  */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS, { MAKE, light, wheel } = CS.yard, H = CS.HEIST;
  const STEEL = { color: '#8a9196', rough: 0.4, metal: 0.8, wear: 0.35 }, DARK = { color: '#25282b', rough: 0.6, metal: 0.5, wear: 0.3 }, GOLD = { color: '#f0b429', rough: 0.25, metal: 0.95 }, WARN = { color: '#d9a321', rough: 0.55, wear: 0.35 };

  /* A shape is worked out once and kept. */
  const shapes = {};
  const shape = (key, make) => shapes[key] || (shapes[key] = (() => { const k = new CS.Sculpt(); make(k); return k.geometry(); })());
  CS.SCENES = { shape, STEEL, DARK, GOLD, WARN };

  /* ================= gold ================= */

  /* A sack with a ribbon. r: how thick. */
  const sack = (k, x, y, z, r = 0.27, turn = 0) => k.place({ at: [x, y, z], rot: [0, turn, 0] }, () => {
    k.loft([[0, r * 0.7, r * 0.6], [0.05, r * 0.98, r * 0.86], [r * 0.8, r, r * 0.9], [r * 1.5, r * 0.72, r * 0.64], [r * 1.85, r * 0.27, r * 0.25], [r * 2.2, r * 0.42, r * 0.38]], { seg: 12, color: '#b48a4a', rough: 0.95 });
    k.loft([[r * 1.8, r * 0.32, r * 0.3], [r * 1.92, r * 0.32, r * 0.3]], { seg: 12, open: true, color: '#7a2a1d', rough: 0.7 });
    for (const s of [1, -1]) k.can(r * 0.42, r * 0.42, 0.02, { at: [0, r * 0.85, s * r * 0.89], rot: [Math.PI / 2, 0, 0], seg: 14, ...GOLD });
    k.ball([r * 0.36, r * 0.16, r * 0.34], { at: [0, r * 2.2, 0], ...GOLD, glow: 0.25, seg: 10, rows: 6 });
  });
  const gem = () => shape('gem', (k) => { k.loft([[-0.3, 0.01, 0.01], [0.06, 0.27, 0.27], [0.16, 0.24, 0.24], [0.2, 0.15, 0.15], [0.205, 0.01, 0.01]], { seg: 8, flat: true, color: '#8fe6ff', rough: 0.05, metal: 0.1, glow: 0.8 }); });
  /* How many of them stand in the safe, and lie in the van. */
  const inSafe = (n) => shape('insafe' + n, (k) => { for (let i = 0; i < Math.max(n, 0); i++) sack(k, (i % 3 - 1) * 0.63, 0.2 + Math.floor(i / 6) * 0.66, i % 6 < 3 ? -0.42 : 0.2, 0.25, i * 1.3); if (!n) k.block(0.01, 0.01, 0.01, { at: [0, 0.3, 0] }); });
  const inVan = (n) => shape('invan' + n, (k) => { for (let i = 0; i < n; i++) sack(k, (i % 3 - 1) * 0.5, 0.62 + Math.floor(i / 9) * 0.5, -1.85 + Math.floor((i % 9) / 3) * 0.56, 0.25, i * 2.1); if (!n) k.block(0.01, 0.01, 0.01, { at: [0, 0.7, 0] }); });

  Object.assign(MAKE, {
    /* Thick walls, open at the front (+z). The door is a piece of its own. */
    bigsafe(k) {
      const body = { color: '#3d4a52', rough: 0.4, metal: 0.65, wear: 0.4 }, rim = { color: '#6b767d', rough: 0.35, metal: 0.8, wear: 0.4 };
      for (const s of [1, -1]) { k.box(0.24, 2.35, 1.92, { at: [s * 1.12, 1.24, -0.04], bevel: 0.05, ...body }); k.box(0.14, 2.42, 0.12, { at: [s * 1.14, 1.23, 0.94], bevel: 0.02, ...rim }); }
      k.box(2.48, 0.22, 1.92, { at: [0, 2.34, -0.04], bevel: 0.05, ...body }); k.box(2.48, 0.2, 1.92, { at: [0, 0.11, -0.04], bevel: 0.05, ...body }); k.box(2.3, 2.2, 0.2, { at: [0, 1.22, -0.88], bevel: 0.04, ...body });
      for (const y of [0.1, 2.36]) k.box(2.4, 0.14, 0.12, { at: [0, y, 0.94], bevel: 0.02, ...rim });
      k.box(2.0, 0.04, 1.5, { at: [0, 0.23, -0.02], bevel: 0.01, color: '#6e1f1c', rough: 0.95 });
      for (const y of [0.86, 1.52]) k.box(2.0, 0.04, 1.4, { at: [0, y - 0.03, -0.06], bevel: 0.01, ...STEEL });
      for (const [x, z] of [[-1, 0.7], [1, 0.7], [-1, -0.7], [1, -0.7]]) for (const s of [1, -1]) k.ball([0.05, 0.05, 0.03], { at: [Math.sign(x) * 1.245, s > 0 ? 2.05 : 0.45, z], rot: [0, Math.PI / 2, 0], ...GOLD, seg: 8, rows: 5 });
      /* Stripes along the bottom, and a lamp on top. */
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) k.slab([[-0.12, -0.05], [0.03, -0.05], [0.12, 0.05], [-0.03, 0.05]], 0.01, { at: [s * 1.247, 0.24, -0.75 + i * 0.28], rot: [0, s * Math.PI / 2, 0], ...WARN });
      k.can(0.09, 0.09, 0.05, { at: [0, 2.47, 0.5], seg: 12, ...DARK });
    },
    /* Drives off with the gold: the front looks along +z, the back doors stand open. */
    getaway(k) {
      const paint = { color: '#20262c', rough: 0.3, metal: 0.5, wear: 0.3 }, trim = { color: '#c23b22', rough: 0.4, metal: 0.3 }, glass = { color: '#0d1418', rough: 0.08, metal: 0.6 };
      for (const s of [1, -1]) {
        k.box(0.07, 1.7, 3.5, { at: [s * 0.98, 1.35, -0.6], bevel: 0.03, ...paint }); k.box(0.012, 0.1, 3.5, { at: [s * 1.02, 1.02, -0.6], bevel: 0.004, ...trim });
        k.block(0.02, 0.5, 0.85, { at: [s * 1.02, 1.68, 0.62], ...glass }); k.box(0.12, 0.18, 0.1, { at: [s * 1.1, 1.5, 1.16], bevel: 0.03, ...DARK });
        k.box(0.03, 1.62, 0.95, { at: [s * 1.42, 1.36, -2.52], rot: [0, s * 0.42, 0], bevel: 0.01, ...paint }); k.box(0.2, 0.34, 0.05, { at: [s * 0.92, 0.88, -2.38], bevel: 0.015, color: '#8d1812', rough: 0.3, glow: 0.7 });
        k.box(0.3, 0.17, 0.05, { at: [s * 0.66, 0.78, 2.49], bevel: 0.02, color: '#fff2cf', rough: 0.2, glow: 1.5 });
        wheel(k, s * 0.84, 0.37, 1.62, 0.37, 0.26); wheel(k, s * 0.84, 0.37, -1.6, 0.37, 0.26);
      }
      k.box(2.02, 0.09, 3.6, { at: [0, 2.22, -0.58], bevel: 0.04, ...paint }); k.box(1.95, 0.12, 3.6, { at: [0, 0.56, -0.58], bevel: 0.03, ...DARK }); k.box(1.9, 1.6, 0.06, { at: [0, 1.4, 0.05], bevel: 0.01, ...DARK });
      k.box(1.9, 0.62, 1.3, { at: [0, 0.8, 1.82], bevel: 0.1, ...paint }); k.box(1.96, 0.28, 4.9, { at: [0, 0.4, 0], bevel: 0.04, ...DARK });
      k.flat([-0.86, 1.1, 1.72, 0.86, 1.1, 1.72, 0.8, 2.16, 1.2, -0.8, 2.16, 1.2], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], glass);
      for (const s of [1, -1]) k.flat([s * 0.95, 1.1, 1.7, s * 0.98, 1.1, 1.1, s * 0.98, 2.18, 1.1, s * 0.86, 2.18, 1.2], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], paint);
      k.box(1.9, 0.2, 0.14, { at: [0, 0.42, 2.5], bevel: 0.05, ...STEEL }); k.box(1.0, 0.16, 0.04, { at: [0, 0.8, 2.48], bevel: 0.01, ...STEEL }); k.box(1.9, 0.14, 0.3, { at: [0, 0.4, -2.5], bevel: 0.03, ...STEEL });
      for (const s of [1, -1]) k.box(0.06, 0.07, 2.8, { at: [s * 0.7, 2.31, -0.6], bevel: 0.012, ...STEEL }); k.box(0.5, 0.05, 0.5, { at: [0, 2.13, -1.2], bevel: 0.01, ...light('#fff0cc', 1.8) });
    },
  });
  /* Hinged at its left edge. */
  const door = () => shape('safedoor', (k) => {
    const face = { color: '#4d5b64', rough: 0.35, metal: 0.75, wear: 0.35 };
    k.box(2.0, 2.08, 0.2, { at: [1.0, 1.23, 0], bevel: 0.05, ...face }); k.box(1.7, 1.78, 0.04, { at: [1.0, 1.23, 0.11], bevel: 0.015, ...face, dim: 1.15 });
    k.can(0.36, 0.36, 0.05, { at: [1.0, 1.32, 0.15], rot: [Math.PI / 2, 0, 0], seg: 28, ...DARK }); k.can(0.3, 0.3, 0.03, { at: [1.0, 1.32, 0.18], rot: [Math.PI / 2, 0, 0], seg: 28, ...STEEL });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; k.tube([[1.0, 1.32, 0.22], [1.0 + Math.sin(a) * 0.42, 1.32 + Math.cos(a) * 0.42, 0.24]], 0.025, { seg: 6, ...GOLD }); k.ball(0.05, { at: [1.0 + Math.sin(a) * 0.42, 1.32 + Math.cos(a) * 0.42, 0.24], ...GOLD, seg: 8, rows: 6 }); }
    k.can(0.07, 0.07, 0.1, { at: [1.0, 1.32, 0.22], rot: [Math.PI / 2, 0, 0], seg: 12, ...GOLD });
    for (const y of [0.5, 1.23, 1.96]) { k.can(0.075, 0.075, 0.3, { at: [0.0, y, 0.08], seg: 12, ...STEEL }); k.can(0.05, 0.05, 0.12, { at: [2.04, y, -0.02], rot: [0, 0, Math.PI / 2], seg: 10, ...STEEL }); }
  });
  /* A drill on three legs. The bit turns, so it is a piece of its own; it points at the door, along -z. */
  const rig = () => shape('rig', (k) => {
    for (const [x, z] of [[-0.42, 0.1], [0.42, 0.1], [0, 0.62]]) k.tube([[0, 1.12, 0.2], [x, 0.02, z]], 0.028, { seg: 7, ...STEEL });
    k.box(0.3, 0.3, 0.56, { at: [0, 1.32, 0.24], bevel: 0.05, ...WARN }); k.box(0.22, 0.16, 0.2, { at: [0, 1.54, 0.3], bevel: 0.03, ...DARK }); k.can(0.12, 0.12, 0.2, { at: [0, 1.32, -0.1], rot: [Math.PI / 2, 0, 0], seg: 14, ...DARK });
    for (const s of [1, -1]) k.tube([[s * 0.15, 1.36, 0.42], [s * 0.3, 1.36, 0.5], [s * 0.3, 1.5, 0.5]], 0.022, { seg: 6, ...DARK });
    k.tube([[0.1, 1.2, 0.5], [0.5, 0.5, 0.7], [0.9, 0.03, 0.5], [1.2, 0.02, 0.0]], 0.018, { seg: 6, color: '#141414', rough: 0.8 });
  });
  const bit = () => shape('bit', (k) => { k.can(0.05, 0.05, 0.3, { at: [0, 0, 0.12], rot: [Math.PI / 2, 0, 0], seg: 8, ...STEEL }); for (let i = 0; i < 7; i++) k.box(0.13, 0.02, 0.03, { at: [0, 0, 0.24 - i * 0.045], rot: [0, 0, i * 0.7], bevel: 0.005, ...STEEL }); k.loft([[0, 0.045, 0.045], [0.12, 0.004, 0.004]], { at: [0, 0, -0.03], rot: [-Math.PI / 2, 0, 0], seg: 8, ...DARK }); });

  /* ================= on stage ================= */

  const V = CS.View.prototype, { stageThings, clearThings } = V;
  Object.assign(V, {
    clearThings() {
      clearThings.call(this);
      const s = this.scenes; this.scenes = null;
      if (!s) return;
      for (const q of s.all) q.parent && q.parent.remove(q);
      if (s.off) s.off();
    },
    /* One more piece on stage. It goes when the match does. */
    prop(geometry, x = 0, y = 0, z = 0, rot = 0) { const m = this.solidMesh(geometry); m.position.set(x, y, z); m.rotation.y = rot; this.world.group.add(m); this.scenes.all.push(m); return m; },
    stageThings(dt) {
      stageThings.call(this, dt);
      const q = this.game.quest;
      if (!q) return;
      const real = this.game.reel ? Object.getPrototypeOf(q) : q;
      if (this.scenes && this.scenes.quest !== real) { const { scenes: s } = this; this.scenes = null; for (const m of s.all) m.parent && m.parent.remove(m); if (s.off) s.off(); }
      const fresh = !this.scenes;
      if (fresh) this.scenes = { quest: real, all: [], at: this.t };
      this['stage_' + q.id](q, this.scenes, dt, fresh);
    },
    on_quest(d) { const s = this.scenes; if (s && this['scene_' + d.what]) this['scene_' + d.what](d, s); },

    /* ---------- the robbery ---------- */

    stage_heist(q, s, dt, fresh) {
      const { fx, t, game } = this, { safe, van } = q, out = (p, a, b, y = 0) => [p.x + Math.sin(p.rot) * b + Math.cos(p.rot) * a, y, p.z + Math.cos(p.rot) * b - Math.sin(p.rot) * a];
      if (fresh) {
        const one = (kind) => shape(kind, (k) => CS.addProp(k, { kind, x: 0, z: 0, y: 0, rot: 0 }));
        s.safe = this.prop(one('bigsafe'), safe.x, 0, safe.z, safe.rot);
        const [dx, , dz] = out(safe, -1.0, 0.98); s.door = this.prop(door(), dx, 0, dz, safe.rot);
        const [rx, , rz] = out(safe, 0, 1.52); s.rig = this.prop(rig(), rx, 0, rz, safe.rot);
        const [bx, , bz] = out(safe, 0, 1.24); s.bit = this.prop(bit(), bx, 1.32, bz, safe.rot); s.bit.rotation.order = 'YXZ';
        s.gold = this.prop(inSafe(q.bags), safe.x, 0, safe.z, safe.rot);
        s.gem = this.prop(gem(), 0, 0, 0);
        s.van = this.prop(one('getaway'), van.x, 0, van.z, van.rot); s.load = this.prop(inVan(0), van.x, 0, van.z, van.rot);
        s.bags = []; s.open = q.stage === 'grab' || q.stage === 'away' ? 1 : 0; s.gone = 0;
      }
      const drilling = q.stage === 'drill', shut = q.stage === 'go' || drilling;
      s.open = damp(s.open, shut ? 0 : 1, 2.2, dt); s.door.rotation.y = safe.rot - s.open * 1.95;
      s.rig.visible = s.bit.visible = shut;
      if (s.had !== q.bags) { s.had = q.bags; s.gold.geometry = inSafe(q.bags); }
      if (s.stash !== q.stash) { s.stash = q.stash; s.load.geometry = inVan(Math.min(24, q.stash)); }
      s.gold.visible = s.open > 0.02;

      /* The drill shakes, throws sparks and sometimes sticks. */
      const [tx, , tz] = out(safe, 0, 1.12), go = drilling && !q.jam, [lx, , lz] = out(safe, 0, 0.5);
      s.rig.position.y = go ? Math.sin(t * 90) * 0.006 : 0; s.rig.rotation.z = drilling && q.jam ? 0.05 : 0;
      if (go) s.bit.rotation.z -= dt * 34;
      fx.glow(lx, 2.55, lz, drilling && q.jam ? 1.5 : 0.9, shut ? (q.jam && drilling ? [2.6, 0.2 + 0.2 * Math.sin(t * 12), 0.1] : drilling ? [2, 1.3, 0.2] : [0.3, 1.2, 2]) : [0.2, 2, 0.6], 0.6 + 0.25 * Math.sin(t * (q.jam ? 14 : 5)));
      if (go && dt) {
        const n = [Math.sin(safe.rot), 0.5, Math.cos(safe.rot)];
        if (Math.random() < dt * 26 * fx.many) fx.spark(tx, 1.32, tz, n, 2, [3, 1.8, 0.6], 3.4);
        fx.glow(tx, 1.32, tz, 0.7 + Math.random() * 0.3, [2.6, 1.3, 0.4], 0.5);
        this.sound.play('drill', { x: safe.x, z: safe.z, vol: 0.5, gap: 0.86, far: 22, vary: 0.04 });
      }
      if (drilling && q.jam && dt && Math.random() < dt * 12) fx.puff(tx, 1.45, tz, [0, 1, 0], 1, [0.12, 0.12, 0.12], 0.28, 0.5, 1.1);
      if (q.stage === 'grab' && q.bags) { const [gx, , gz] = out(safe, 0, 0.2); fx.glow(gx, 1.1, gz, 2.6, [1.8, 1.1, 0.25], 0.32 + 0.06 * Math.sin(t * 3)); }

      /* The diamond waits on the top shelf until it is somebody's turn to run. */
      const show = q.gem === 'in' && s.open > 0.05, [ax, , az] = out(safe, 0, 0.25);
      s.gem.visible = show;
      if (show) { s.gem.position.set(ax, 2.0, az); s.gem.rotation.y = t * 1.4; fx.glow(ax, 2.0, az, 1.1, [0.5, 1.7, 2.4], 0.55); }
      this.bagsOf(q, s, game, t);

      /* The van: its engine runs, and at the end it drives off with everything in it. */
      const away = q.stage === 'away';
      s.gone = away ? s.gone + dt : 0;
      const far = away && q.end && q.end.won ? Math.min(60, 0.5 * 3.4 * s.gone * s.gone) : 0, bob = Math.sin(t * 38) * (q.ready || away ? 0.008 : 0), [vx, , vz] = out(van, 0, far);
      for (const m of [s.van, s.load]) { m.position.set(vx, bob, vz); m.visible = far < 55; }
      if (!shut && dt) {
        const [ex, , ez] = out({ ...van, x: vx, z: vz }, 0.8, -2.6);
        if (Math.random() < dt * (away ? 26 : 9)) fx.puff(ex, 0.35, ez, [-Math.sin(van.rot), 0.25, -Math.cos(van.rot)], 1, [0.3, 0.3, 0.3], 0.22, 0.32, 0.7);
        if (!away) this.sound.play('motor', { x: van.x, z: van.z, vol: 0.28, gap: 0.92, far: 14, vary: 0 });
      }
      for (const a of [-0.66, 0.66]) { const [hx, , hz] = out({ ...van, x: vx, z: vz }, a, 2.56); fx.glow(hx, 0.8, hz, shut ? 0.5 : 0.9, [1.9, 1.7, 1.2], 0.5); }
      if (!shut && !away) { const { x, z } = q.rear; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + t * 0.4; fx.dot(x + Math.sin(a) * 1.5, 0.05, z + Math.cos(a) * 1.5, 0.1, [1.8, 1.2, 0.3], 0.55); } }
    },
    /* On the ground, and on the backs of those who carry them. */
    bagsOf(q, s, game, t) {
      const { fx } = this, want = [];
      for (const [x, z, n] of q.piles) for (let i = 0; i < (n === H.gem ? 1 : n); i++) want.push({ gem: n === H.gem, x: x + (n === H.gem ? 0 : (i - (n - 1) / 2) * 0.42), y: (game.floorAt ? game.floorAt(x, z, 1) : 0) + (n === H.gem ? 0.5 + Math.sin(t * 2) * 0.06 : 0), z: z + (i % 2) * 0.2, rot: n === H.gem ? t : i * 1.7, lies: true });
      const mine = this.behind && this.double && this.double.on;
      for (const p of game.players) {
        const n = q.loads[p.id === 'you' ? s.quest.game.me.id : p.id] || 0;
        if (!n || !p.alive || p.away || ((p.me || p.id === 'you') && !game.reel && !mine)) continue;
        const f = Math.sin(p.yaw), c = Math.cos(p.yaw), low = 0.55 * (p.low || 0);
        for (let i = 0; i < (n === H.gem ? 1 : n); i++) { const a = n === 2 ? (i ? 0.2 : -0.2) : 0; want.push({ gem: n === H.gem, x: p.x + f * 0.34 + c * a, y: (p.y || 0) + (n === H.gem ? 1.45 : 0.92) - low, z: p.z + c * 0.34 - f * a, rot: p.yaw }); }
      }
      while (s.bags.length < want.length) s.bags.push(this.prop(shape('sack', (k) => sack(k, 0, 0, 0, 0.27)), 0, 0, 0));
      s.bags.forEach((m, i) => {
        const w = want[i]; m.visible = Boolean(w);
        if (!w) return;
        m.geometry = w.gem ? gem() : shape('sack');
        m.position.set(w.x, w.y, w.z); m.rotation.y = w.rot;
        if (w.gem) fx.glow(w.x, w.y, w.z, 1.5, [0.5, 1.7, 2.4], 0.6); else if (w.lies) fx.glow(w.x, w.y + 0.3, w.z, 0.9, [1.8, 1.1, 0.25], 0.35);
      });
    },
    scene_open(d, s) { const { safe } = s.quest, x = safe.x + Math.sin(safe.rot) * 1.3, z = safe.z + Math.cos(safe.rot) * 1.3; this.fx.puff(x, 1.2, z, [0, 0.5, 0], 14, [0.5, 0.48, 0.42], 0.6, 0.45); this.fx.spark(x, 1.3, z, [Math.sin(safe.rot), 0.6, Math.cos(safe.rot)], 26, [3, 2, 0.7], 6); this.sound.play('clunk', { x, z, vol: 1, rate: 0.5, far: 40 }); this.sound.play('boom', { x, z, vol: 0.45, rate: 1.3, far: 40, echo: true }); },
    scene_gold(d, s) { const { rear } = s.quest; for (let i = 0; i < 10; i++) this.fx.dot(rear.x + (Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 1.4, rear.z + (Math.random() - 0.5) * 1.4, 0.14, [2.4, 1.6, 0.4], 0.9); this.fx.glow(rear.x, 1.1, rear.z, 3, [2, 1.3, 0.3], 0.7); },
  });

  /* Where everything of the job was at some moment, for the replay. */
  CS.Quest.prototype.still = () => ({});
  CS.QUESTS.heist.prototype.still = function () { const { stage, drill, jam, bags, stash, gem: g, loads, piles, ready } = this; return { stage, drill, jam, bags, stash, gem: g, ready, loads: { ...loads }, piles: piles.map((p) => p.slice()) }; };
})();
