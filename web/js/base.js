/* Camera Shooter - Build your base. A power core stands in the middle of the map and everything that comes
   wants to break it. Between the waves you put up walls, guns that shoot by themselves, spikes and first aid.
   It is survival with another ending: you come back after a few seconds, but when the core breaks it is over.
   The phone that runs the enemies also looks after everything that is built. No drawing in here.             */
(function (root) {
  const CS = root.CS, { clamp, damp, wrap } = CS, FAR = 1e9;

  CS.BASE = {
    first: 24, rest: 28, back: 8, start: 300, each: 90, more: 15, most: 40, reach: 6.5, snap: 0.5,
    core: { name: 'Power core', hp: 1000, round: 0.8, h: 1.95 },
    /* How much metal somebody is worth, out of the points. And how hard they hit things. */
    worth: 0.1, bite: 1.3,
    /* Every wave is tougher than the last one, and hits harder. */
    tough: (n) => 1 + Math.max(0, n - 2) * 0.1 + Math.max(0, n - 2) ** 2 * 0.012, hard: (n) => 1 + Math.max(0, n - 3) * 0.06,
    /* The place in this list travels between phones, so only add at the end. hp, dmg and so on: one number for each level. */
    parts: [
      { id: 'wall', name: 'Wall', line: 'They have to break it first', cost: 30, up: [40, 70], hp: [280, 520, 900], hw: 1, hd: 0.17, h: 1.15 },
      { id: 'gun', name: 'Automatic gun', line: 'Shoots by itself', cost: 120, up: [110, 180], hp: [180, 280, 420], hw: 0.42, hd: 0.42, round: 0.42, h: 1.05, dmg: [8, 12, 17], gap: [0.36, 0.31, 0.26], far: [9, 10.5, 12], most: 8 },
      { id: 'spikes', name: 'Spikes', line: 'Hurt whoever walks over them', cost: 45, up: [45, 75], hp: [260, 440, 720], hw: 0.8, hd: 0.8, h: 0.12, flat: true, dmg: [28, 42, 62] },
      { id: 'aid', name: 'First aid', line: 'Makes you better when you stand by it', cost: 110, up: [80, 130], hp: [160, 240, 340], hw: 0.34, hd: 0.28, h: 1.05, heal: [7, 11, 16], far: [3, 3.6, 4.2] },
    ],
  };
  const B = CS.BASE, kindOf = (n) => B.parts[n];
  CS.partAt = (id) => B.parts.findIndex((p) => p.id === id);
  /* The shapes, for walking and shooting. */
  for (const p of B.parts) if (!p.flat) CS.PROPS['base' + p.id] = p.round ? { round: p.round, h: p.h } : { boxes: [[0, 0, p.hw * 2, p.hd * 2, p.h, 0]] };
  CS.PROPS.basecore = { round: B.core.round, h: B.core.h };

  /* Do two turned boxes touch? Each: x, z, c, s, hw, hd */
  function touch(a, b, slack) {
    const dx = b.x - a.x, dz = b.z - a.z;
    for (const [c, s] of [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]]) {
      const ext = (q) => q.hw * Math.abs(q.c * c - q.s * s) + q.hd * Math.abs(q.s * c + q.c * s);
      if (Math.abs(dx * c + dz * s) > ext(a) + ext(b) - slack) return false;
    }
    return true;
  }
  const boxOf = (n, x, z, turn) => { const a = (turn * Math.PI) / 4, d = kindOf(n); return { x, z, c: Math.cos(a), s: Math.sin(a), hw: d.hw, hd: d.hd }; };

  Object.defineProperties(CS.Game.prototype, Object.getOwnPropertyDescriptors({
    setBase() {
      const { grid, half } = this, flow = grid.flood(this.start.x, this.start.z, new Uint16Array(grid.n * grid.n)), on = (x, z) => grid.open(x, z) && flow[grid.at(z) * grid.n + grid.at(x)] < 65535;
      /* As close to the middle as there is room, with open ground around it. The same on every phone. */
      let best = null, score = -FAR;
      const far = half * 0.55;
      for (let x = -far; x <= far; x += 0.5) for (let z = -far; z <= far; z += 0.5) {
        if (!on(x, z)) continue;
        let room = 0;
        for (const r of [1.5, 2.4, 3.4, 4.6]) for (let i = 0; i < 12; i++) { const a = i * 0.5236; if (on(x + Math.sin(a) * r, z + Math.cos(a) * r)) room += r < 2 ? 3 : 1; }
        const k = room - Math.hypot(x, z) * 0.9;
        if (k > score) { score = k; best = { x, z }; }
      }
      const spot = best || { x: 0, z: 0 }, [solid] = CS.makeSolids([{ kind: 'basecore', ...spot, y: 0, rot: 0 }]);
      solid.id += this.solids.length + 500; solid.core = true; solid.blast = false;
      this.core = { ...spot, id: 'core', core: true, alive: true, y: 0, vx: 0, vz: 0, tall: 1, hp: B.core.hp, max: B.core.hp, r: B.core.round, solid, flow: null, flash: 0 };
      this.solids = this.solids.concat(solid);
      grid.rebuild(this.solids);
      this.core.flow = grid.flood(spot.x, spot.z, new Uint16Array(grid.n * grid.n));
      this.parts = []; this.metal = B.start; this.partId = 1; this.sides = []; this.made = 0;
      this.clock = B.first;
      /* You start right next to it. */
      for (let i = 0, a = 0; i < 16; i++, a += 0.3927) { const x = spot.x + Math.sin(a) * 2.3, z = spot.z + Math.cos(a) * 2.3; if (on(x, z)) { this.start = { ...this.start, x, z, yaw: a }; break; } }
      this.pickSides();
    },
    /* From where the next wave comes: one side first, later two and three. Everybody can see it before it starts. */
    pickSides() {
      const n = this.wave + 1, many = n < 4 ? 1 : n < 9 ? 2 : 3, first = this.rand() * 6.283;
      this.sides = Array.from({ length: many }, (_, i) => wrap(first + (i * 6.283) / many + (many > 1 ? (this.rand() - 0.5) * 0.8 : 0)));
    },
    baseSpot(kind) {
      const { core, grid, half } = this, def = CS.ENEMIES[kind], flies = def.flies || def.floats, side = this.sides[Math.floor(this.rand() * this.sides.length)] || 0;
      for (let go = 0; go < 50; go++) {
        const a = side + (this.rand() * 2 - 1) * (go < 25 ? 0.42 : 1.2), r = 9.5 + this.rand() * (half - 6), x = core.x + Math.sin(a) * r, z = core.z + Math.cos(a) * r;
        if (Math.abs(x) > half - 1.2 || Math.abs(z) > half - 1.2 || this.players.some((q) => q.alive && Math.hypot(q.x - x, q.z - z) < 5)) continue;
        if (!flies && (!grid.open(x, z) || core.flow[grid.at(z) * grid.n + grid.at(x)] === 65535 || this.parts.some((p) => Math.hypot(p.x - x, p.z - z) < 1.6))) continue;
        return { x, z };
      }
      return null;
    },

    /* ---------- building ---------- */

    /* Can something stand here? '' if it can, otherwise why not. */
    fits(n, x, z, turn) {
      const d = kindOf(n), a = boxOf(n, x, z, turn), { half, core } = this;
      if (this.parts.length >= B.most) return 'That is all you can build';
      if (d.most && this.parts.filter((p) => p.n === n).length >= d.most) return `You can have ${d.most} of these`;
      const steps = [Math.max(1, Math.ceil(d.hw / 0.2)), Math.max(1, Math.ceil(d.hd / 0.2))];
      for (let i = -steps[0]; i <= steps[0]; i++) for (let j = -steps[1]; j <= steps[1]; j++) {
        const lx = (i / steps[0]) * d.hw, lz = (j / steps[1]) * d.hd, px = x + lx * a.c + lz * a.s, pz = z - lx * a.s + lz * a.c;
        if (Math.abs(px) > half - 0.1 || Math.abs(pz) > half - 0.1) return 'Too close to the edge';
        for (const s of this.solids) if (!s.gone && !s.built && s.y0 < 1.2 && CS.covers(s, px, pz, 0.03)) return s.core ? 'Too close to the core' : 'Something is in the way';
      }
      if (Math.hypot(core.x - x, core.z - z) < core.r + 0.5) return 'Too close to the core';
      for (const p of this.parts) if (touch(a, p.box, 0.07)) return 'Something is in the way';
      /* Nobody gets stuck in a wall. */
      if (!d.flat) for (const q of this.players.concat(this.foes)) if (q.alive !== false && !q.dead && touch(a, { x: q.x, z: q.z, c: 1, s: 0, hw: 0.3, hd: 0.3 }, 0)) return 'Somebody is standing there';
      return '';
    },
    addPart({ n, x, z, turn, id = this.partId++, level = 0, hp, by = '' }) {
      const d = kindOf(n), p = { id, n, kind: d.id, x, z, turn, rot: (turn * Math.PI) / 4, level, max: d.hp[level], hp: hp === undefined ? d.hp[level] : hp, box: boxOf(n, x, z, turn), yaw: (turn * Math.PI) / 4, cool: 0, look: 0, prey: null, solid: null, spent: d.cost };
      this.partId = Math.max(this.partId, id + 1);
      if (!d.flat) {
        const [s] = CS.makeSolids([{ kind: 'base' + d.id, x, z, y: 0, rot: p.rot }]);
        s.id += 1000 + id * 4; s.built = p; s.blast = false;
        p.solid = s;
        this.solids = this.solids.concat(s);
      }
      this.parts.push(p);
      this.emit('built', { part: p, by });
      return p;
    },
    dropPart(p, how = 'broken') {
      this.parts = this.parts.filter((q) => q !== p);
      p.gone = true;
      if (p.solid) { p.solid.gone = true; this.solids = this.solids.filter((s) => s !== p.solid); }
      this.emit('partgone', { part: p, how });
    },
    /* What a tool does to this one next: { what: 'fix' or 'up', cost }, or null when there is nothing left to do. */
    workOn(p) {
      /* The core itself: two health for each piece of metal. */
      if (p.core) return p.hp < p.max * 0.99 && p.hp > 0 ? { what: 'fix', cost: Math.max(5, Math.ceil((p.max - p.hp) / 2)) } : null;
      const d = kindOf(p.n);
      if (p.hp < p.max * 0.97) return { what: 'fix', cost: Math.max(5, Math.round((1 - p.hp / p.max) * (d.cost + d.up.slice(0, p.level).reduce((a, b) => a + b, 0)) * 0.5)) };
      return p.level < 2 ? { what: 'up', cost: d.up[p.level] } : null;
    },
    worthOf(p) { const d = kindOf(p.n); return Math.floor((d.cost + d.up.slice(0, p.level).reduce((a, b) => a + b, 0)) * 0.5 * (p.hp / p.max)); },
    /* Asked for by somebody: put up, work on, take away. The phone that runs the game does it, all others ask it to. Says why not, or ''. */
    askBuild(n, x, z, turn, by) {
      const d = kindOf(n);
      if (!d || this.phase === 'over') return 'Not now';
      if (this.metal < d.cost) return 'Not enough metal';
      const why = this.fits(n, x, z, turn);
      if (why) return why;
      if (!this.host) { this.emit('wantpart', { do: 'b', a: [n, Math.round(x * 100), Math.round(z * 100), turn] }); return ''; }
      this.metal -= d.cost; this.made++;
      this.addPart({ n, x, z, turn, by });
      return '';
    },
    askWork(p, by) {
      const w = p && !p.gone && this.workOn(p);
      if (!w || this.phase === 'over') return 'Nothing to do here';
      if (p.core && this.metal >= 5) w.cost = Math.min(w.cost, this.metal);
      if (this.metal < w.cost) return 'Not enough metal';
      if (!this.host) { this.emit('wantpart', { do: 'u', a: [p.core ? 0 : p.id] }); return ''; }
      this.metal -= w.cost;
      if (w.what === 'up') { p.level++; p.max = kindOf(p.n).hp[p.level]; }
      p.hp = p.core ? Math.min(p.max, p.hp + w.cost * 2) : p.max;
      this.emit('worked', { part: p, what: w.what, by });
      return '';
    },
    askDrop(p) {
      if (!p || p.gone || p.core || this.phase === 'over') return 'Nothing to do here';
      if (!this.host) { this.emit('wantpart', { do: 'x', a: [p.id] }); return ''; }
      this.metal += this.worthOf(p);
      this.dropPart(p, 'sold');
      return '';
    },
    /* What you point at: a spot on the ground, or something that is built already. ray: from the eye.
       twist: how often you turned it. was: which way it faced a moment ago, so that it does not jump to and fro. */
    pointAt(ray, n, twist = 0, was = undefined) {
      const { me } = this, { o, d } = ray, flat = Math.hypot(d[0], d[2]) || 1e-6, dir = [d[0] / flat, d[2] / flat];
      const hit = this.rayWorld(o, d, B.reach + 1.5);
      if (hit && hit.solid && hit.solid.built) return { part: hit.solid.built };
      if (hit && hit.solid && hit.solid.core) return { part: this.core };
      const far = clamp(d[1] < -0.02 ? (-o[1] / d[1]) * flat : B.reach, 1.3, B.reach), x0 = me.x + dir[0] * far, z0 = me.z + dir[1] * far;
      const low = this.parts.find((p) => !p.solid && Math.abs((x0 - p.x) * p.box.c - (z0 - p.z) * p.box.s) < p.box.hw && Math.abs((x0 - p.x) * p.box.s + (z0 - p.z) * p.box.c) < p.box.hd);
      if (low) return { part: low };
      const x = Math.round(x0 / B.snap) * B.snap, z = Math.round(z0 / B.snap) * B.snap, way = Math.atan2(dir[0], dir[1]) / (Math.PI / 4), face = was !== undefined && Math.abs(wrap((way - was) * (Math.PI / 4))) < 0.55 ? was : Math.round(way), turn = (((face + twist) % 8) + 8) % 8;
      return { x, z, turn, face, why: this.fits(n, x, z, turn) };
    },

    /* ---------- every step ---------- */

    /* Returns true when the usual end of a survival game does not count here: only the core does. */
    stepBase(dt) {
      const { core, me } = this;
      core.flash = Math.max(0, core.flash - dt);
      if (this.phase === 'over') return;
      if (me && !me.alive) { if ((me.backIn = (me.backIn === undefined ? B.back : me.backIn) - dt) <= 0) { me.backIn = undefined; me.refill(this.start); me.safe = 2; this.emit('back', {}); } } else if (me) me.backIn = undefined;
      for (const p of this.parts) {
        const d = kindOf(p.n);
        if (d.id === 'gun') this.stepGun(p, d, dt);
        if (d.id === 'spikes' && this.host) this.stepSpikes(p, d, dt);
        if (d.id === 'aid' && me && me.alive && me.hp < me.maxHp && Math.hypot(me.x - p.x, me.z - p.z) < d.far[p.level]) { me.hp = Math.min(me.maxHp, me.hp + d.heal[p.level] * dt); p.busy = this.time; }
      }
    },
    /* Can a gun up on its stand see it? It shoots over the things you built. */
    overParts(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1e-6, h = this.solids;
      this.solids = h.filter((s) => !s.built && !s.core);
      const w = this.rayWorld([ax, ay, az], [dx / len, dy / len, dz / len], len - 0.1);
      this.solids = h;
      return !w;
    },
    /* Every phone turns the guns and shows the shots, but only the one that runs the enemies counts them. */
    stepGun(p, d, dt) {
      p.cool -= dt;
      if ((p.look -= dt) <= 0) {
        p.look = 0.25;
        let best = null, low = d.far[p.level];
        for (const f of this.foes) {
          if (f.dead || f.state === 'rise') continue;
          const r = Math.hypot(f.x - p.x, f.z - p.z) * (f === p.prey ? 0.8 : 1);
          if (r < low && this.overParts(p.x, 1.2, p.z, f.x, f.y + CS.ENEMIES[f.kind].height * 0.55, f.z)) { low = r; best = f; }
        }
        p.prey = best;
      }
      const f = p.prey;
      if (!f || f.dead) { p.prey = null; p.yaw = wrap(p.yaw + Math.sin(this.time * 0.6 + p.id) * 0.4 * dt); p.tip = damp(p.tip || 0, 0, 4, dt); return; }
      const mid = f.y + CS.ENEMIES[f.kind].height * 0.6, want = Math.atan2(f.x - p.x, f.z - p.z), off = wrap(want - p.yaw), far = Math.hypot(f.x - p.x, f.z - p.z);
      p.yaw = wrap(p.yaw + clamp(off, -7 * dt, 7 * dt));
      p.tip = damp(p.tip || 0, Math.atan2(mid - 1.2, far), 10, dt);
      if (Math.abs(off) > 0.16 || p.cool > 0) return;
      p.cool = d.gap[p.level];
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), at = [f.x + (this.rand() - 0.5) * 0.2, mid + (this.rand() - 0.5) * 0.25, f.z + (this.rand() - 0.5) * 0.2];
      this.emit('gunfire', { part: p, from: [p.x + s * 0.55, 1.2, p.z + c * 0.55], to: at });
      if (this.host) this.hurtFoe(f, d.dmg[p.level], { by: 'base', weapon: 'basegun', part: 'body', at, dir: [s, 0, c] });
    },
    stepSpikes(p, d, dt) {
      if ((p.cool -= dt) > 0) return;
      p.cool = 0.4;
      for (const f of this.foes) {
        const def = CS.ENEMIES[f.kind];
        if (f.dead || def.flies || def.floats || f.up > 0.4 || f.state === 'rise') continue;
        const x = f.x - p.x, z = f.z - p.z, { c, s, hw, hd } = p.box;
        if (Math.abs(x * c - z * s) > hw + def.size * 0.5 || Math.abs(x * s + z * c) > hd + def.size * 0.5) continue;
        const dmg = d.dmg[p.level] * 0.4;
        this.hurtFoe(f, dmg, { by: 'base', weapon: 'basespikes', part: 'legs', at: [f.x, 0.3, f.z], dir: [0, 0.4, 0] });
        this.hurtPart(p, dmg * 0.55);
        if (p.gone) return;
      }
    },

    /* ---------- what they do to it ---------- */

    hurtPart(p, dmg) {
      if (p.gone || !this.host || this.phase === 'over') return;
      p.hp -= dmg;
      this.emit('parthit', { part: p, dmg });
      if (p.hp <= 0) this.dropPart(p);
    },
    hurtCore(dmg, x, z) {
      const { core } = this;
      if (!this.host || this.phase === 'over' || core.hp <= 0) return;
      core.hp = Math.max(0, core.hp - dmg * [0.6, 0.85, 1.1][this.level]);
      core.flash = 0.2;
      this.emit('corehit', { dmg, x, z });
      if (core.hp <= 0) this.fallCore();
    },
    fallCore() { this.core.hp = 0; this.phase = 'over'; this.emit('corefell', {}); this.emit('over', {}); },
    /* Whom it goes for: the core, unless one of you is close. It gets a spot on the side of the core that it can reach. */
    baseTarget(f) {
      const { core } = this, heart = f.heart || (f.heart = { id: 'core', core: true, alive: true, y: 0, vx: 0, vz: 0, tall: 1, flow: null, score: 0 });
      heart.flow = core.flow;
      /* Busy with something you built. */
      if (f.gnaw && !f.gnaw.gone && (f.state === 'attack' || f.state === 'charge')) { const p = f.gnaw, dx = f.x - p.x, dz = f.z - p.z, { c, s, hw, hd } = p.box, lx = clamp(dx * c - dz * s, -hw, hw), lz = clamp(dx * s + dz * c, -hd, hd); heart.x = p.x + lx * c + lz * s; heart.z = p.z - lx * s + lz * c; heart.y = 0; return heart; }
      const dx = f.x - core.x, dz = f.z - core.z, d = Math.hypot(dx, dz) || 0.001;
      let best = null, low = 5.5;
      for (const p of this.players) { if (!p.alive) continue; const q = Math.hypot(p.x - f.x, p.z - f.z) * (p.id === f.goal ? 0.65 : 1); if (q < low && q < d + 1.5) { low = q; best = p; } }
      f.goal = best ? best.id : 'core';
      if (best) return best;
      heart.x = core.x + (dx / d) * (core.r + 0.12); heart.z = core.z + (dz / d) * (core.r + 0.12); heart.y = 0;
      return heart;
    },
    /* Something you built is right in front of it: it breaks that first. Returns true if it starts to. */
    gnawAt(f, def, p, aim, dt) {
      if (def.flies || def.floats || f.up > 0.5 || (f.sniff = (f.sniff || 0) - dt) > 0) return false;
      f.sniff = 0.12;
      const go = Math.hypot(f.vx, f.vz), sx = go > 0.15 ? f.vx / go : Math.sin(aim), sz = go > 0.15 ? f.vz / go : Math.cos(aim), far = def.size + 0.38;
      let hit = null;
      for (const q of this.parts) if (q.solid && (CS.covers(q.solid, f.x + sx * far, f.z + sz * far, 0.08) || CS.covers(q.solid, f.x + Math.sin(aim) * far, f.z + Math.cos(aim) * far, 0.05))) { hit = q; break; }
      if (!hit) { f.gnaw = null; return false; }
      f.gnaw = hit;
      f.n = (f.n + 1) % 100;
      this.setState(f, def.bang ? 'charge' : 'attack');
      return true;
    },
    /* The blow of something: on whatever it was busy with, or on everything around a heavy one. */
    bite(f, def) {
      const { core } = this, dmg = def.dmg * B.bite * B.hard(this.wave), near = (p) => { const dx = f.x - p.x, dz = f.z - p.z, { c, s, hw, hd } = p.box; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hw), Math.max(0, Math.abs(dx * s + dz * c) - hd)); };
      const toCore = Math.max(0, Math.hypot(f.x - core.x, f.z - core.z) - core.r);
      if (def.slam) {
        for (const p of this.parts.slice()) { const d = near(p); if (d < def.slam) this.hurtPart(p, dmg * 1.5 * (1 - (0.6 * d) / def.slam)); }
        if (toCore < def.slam) this.hurtCore(dmg * (1 - (0.5 * toCore) / def.slam), f.x, f.z);
        return;
      }
      if (f.gnaw && !f.gnaw.gone) { if (near(f.gnaw) < def.reach) this.hurtPart(f.gnaw, dmg); return; }
      if (f.goal === 'core' && toCore < def.reach + 0.4) this.hurtCore(dmg, f.x, f.z);
    },
    /* Something that flew through the air hit something. */
    boltBase(b, wall) {
      const { solid } = wall, dmg = b.dmg * B.bite * B.hard(this.wave);
      if (solid && solid.built) this.hurtPart(solid.built, dmg);
      if (solid && solid.core) this.hurtCore(dmg, b.x - b.vx, b.z - b.vz);
      if (!['rock', 'snow', 'bomb', 'meteor'].includes(b.kind)) return;
      for (const p of this.parts.slice()) if (!(solid && solid.built === p) && Math.hypot(p.x - b.x, p.z - b.z) < 2.4) this.hurtPart(p, dmg * 0.8);
    },
    blastBase(x, z, radius, dmg) {
      dmg *= B.hard(this.wave);
      for (const p of this.parts.slice()) { const d = Math.hypot(p.x - x, p.z - z) - 0.4; if (d < radius) this.hurtPart(p, dmg * (1 - (0.6 * Math.max(0, d)) / radius)); }
      const d = Math.hypot(this.core.x - x, this.core.z - z) - this.core.r;
      if (d < radius) this.hurtCore(dmg * 0.7 * (1 - (0.6 * Math.max(0, d)) / radius), x, z);
    },

    /* ---------- between phones ---------- */

    /* Everything that is built as a short text, nine letters each. */
    packParts() {
      const two = (v) => ABC[(v >> 6) & 63] + ABC[v & 63], spot = (v) => two(clamp(Math.round((v + 32) * 63), 0, 4095));
      return this.parts.map((p) => two(p.id & 4095) + ABC[p.n * 3 + p.level] + spot(p.x) + spot(p.z) + ABC[p.turn] + ABC[clamp(Math.ceil((p.hp / p.max) * 63), 1, 63)]).join('');
    },
    /* A guest copies what the host has. */
    copyParts(text) {
      const got = new Set(), n = (c) => Math.max(0, ABC.indexOf(c)), two = (s) => n(s[0]) * 64 + n(s[1]);
      if (typeof text !== 'string' || text.length % 9 || text.length > 9 * B.most) return;
      for (let i = 0; i < text.length; i += 9) {
        const s = text.slice(i, i + 9), id = two(s), k = n(s[2]), kind = Math.floor(k / 3), level = k % 3;
        if (!B.parts[kind]) continue;
        const x = Math.round((two(s.slice(3)) / 63 - 32) * 20) / 20, z = Math.round((two(s.slice(5)) / 63 - 32) * 20) / 20, turn = n(s[7]) % 8, share = clamp(n(s[8]), 1, 63) / 63;
        got.add(id);
        let p = this.parts.find((q) => q.id === id);
        if (p && p.n !== kind) { this.dropPart(p); p = null; }
        if (!p) { if (Math.abs(x) <= this.half && Math.abs(z) <= this.half) { p = this.addPart({ n: kind, x, z, turn, id, level }); p.hp = p.max * share; } continue; }
        if (level > p.level) { p.level = level; p.max = kindOf(kind).hp[level]; p.hp = p.max * share; this.emit('worked', { part: p, what: 'up', by: '' }); continue; }
        const hp = p.max * share;
        if (hp > p.hp + p.max * 0.1) this.emit('worked', { part: p, what: 'fix', by: '' }); else if (hp < p.hp - 2) this.emit('parthit', { part: p, dmg: p.hp - hp });
        p.hp = hp;
      }
      for (const p of this.parts.slice()) if (!got.has(p.id)) this.dropPart(p, p.hp > p.max * 0.5 ? 'sold' : 'broken');
    },
  }));
  const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
})(typeof window !== 'undefined' ? window : globalThis);
