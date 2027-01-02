/* Camera Shooter - what lives in the three places of lands4.js: the things in the museum that wake up when the clock strikes,
   the carts on the rails of the gold mine, the lucky boxes of the pixel world, and the three big ones with their tricks.
   Every phone looks after its own player, and the one that runs the enemies looks after those. No drawing in here: see aliveshow.js. */
(function (root) {
  const CS = root.CS, { clamp } = CS, { hypot, sin, cos, atan2, abs, max, min, floor } = Math;

  /* asleep and awake: seconds. The clock only goes on while you fight. */
  CS.NIGHT = { asleep: 24, awake: 15, tell: 2.4 };
  /* What they do when they are awake. every: seconds from one blow to the next, at: when in that time it lands. */
  CS.LIVING = {
    armour: { every: 2.6, at: 0.7, reach: 2.05, dmg: 14, hit: 75, high: 1.9 },
    bigrex: { every: 3, at: 0.62, reach: 4.1, dmg: 18, hit: 150, high: 3 },
    stormart: { every: 5, at: 0.8, lasts: 2.2, reach: 5.2, half: 1.5, push: 6.2, high: 2.4 },
  };
  /* Carts. off: how long until the next one rolls in. sits: how high your feet are above the ground. */
  CS.CART = { start: 2.5, gain: 5.5, speed: 10.5, grab: 2, off: 5, sits: 0.34, ram: 1.35, dmg: 110, again: 0.9 };
  CS.LUCKY = { back: 30, wide: 0.72 };
  const N = CS.NIGHT, L = CS.LIVING, C = CS.CART;
  Object.assign(CS.TRICKS, {
    bones: { at: 1.0, takes: 2.9, rows: 3, apart: 0.42, step: 1.25, n: 9, wait: 0.34, every: 0.1, wide: 0.78, tall: 1.5, dmg: 24 },
    burrow: { at: 1.0, till: 3.9, takes: 4.9, fast: 4.9, slam: 3.1, dmg: 30 },
    snake: { at: 1.0, takes: 2.2, lasts: 6.5, step: 0.8, every: 0.165, long: 9, wide: 0.62, tall: 0.75, dmg: 20, far: 26 },
  });
  const T = CS.TRICKS;

  /* ================= the game ================= */
  const G = CS.Game.prototype, { layTraps, step, trick, comeDown, hitFoe, newRound } = G;
  Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    layTraps() {
      if (layTraps) layTraps.call(this); else this.traps = this.traps || [];
      const still = this.quest || this.kind === 'hide', of = (kind) => this.props.filter((p) => p.kind === kind);
      this.night = 0;
      this.exhibits = still ? [] : ['bigrex', 'armour', 'stormart'].flatMap(of).map((p, n) => ({ kind: p.kind, n, x: p.x, z: p.z, rot: p.rot || 0, look: p.look || 0, done: -1 }));
      this.rails = still ? null : CS.railsOf(this.world);
      this.carts = this.rails ? this.rails.stops.map((d, n) => ({ n, d, off: 0 })) : [];
      this.boxes = of('luckybox').map((p, n) => ({ n, x: p.x, z: p.z, y: p.y || 0, back: 0, hit: 9, got: 0 }));
      this.spikes = []; this.snakes = [];
    },
    newRound() { newRound.call(this); this.spikes = []; this.snakes = []; this.night = 0; for (const c of this.carts) c.off = 0; for (const b of this.boxes) b.back = 0; },
    /* Is everything awake? And for how long, or how long until it is. */
    get awake() { return this.exhibits.length > 0 && this.night % (N.asleep + N.awake) >= N.asleep; },
    get nightLeft() { const t = this.night % (N.asleep + N.awake); return t < N.asleep ? N.asleep - t : N.asleep + N.awake - t; },
    step(dt) {
      step.call(this, dt);
      if (this.wait) return;
      if (this.exhibits.length) this.stepNight(dt);
      for (const c of this.carts) c.off = max(0, c.off - dt);
      if (this.boxes.length) this.stepBoxes(dt);
      if (this.spikes.length) this.stepBones(dt);
      if (this.snakes.length) this.stepSnakes(dt);
    },

    /* ---------- the museum ---------- */
    /* What an exhibit is doing: at is how far it is in its blow (below 0: not yet), n is which blow that is. */
    nightAt(q) {
      const d = L[q.kind], k = (this.night % (N.asleep + N.awake)) - N.asleep - 0.8 - (q.kind === 'armour' ? q.n * 0.45 : 0), n = floor(k / d.every);
      return k < 0 ? { at: -1, n: 0 } : { at: k - n * d.every, n };
    },
    /* The clock of whoever leads the game counts for everybody. */
    hearNight(t) { if (abs(t - this.night) > 0.5) this.night = t; },
    stepNight(dt) {
      if (this.phase !== 'fight') return;
      const was = this.awake, soon = this.nightLeft > N.tell;
      this.night += dt;
      if (!was && !this.awake && soon && this.nightLeft <= N.tell) this.emit('strikes', {});
      if (was !== this.awake) { for (const q of this.exhibits) q.done = -1; this.emit('wakes', { on: this.awake }); }
      if (!this.awake) return;
      for (const q of this.exhibits) {
        const d = L[q.kind], { at, n } = this.nightAt(q); if (at < 0) continue;
        if (q.kind === 'stormart') { if (at >= d.at && at < d.at + d.lasts) this.gale(q, d, dt, n); continue; }
        if (at >= d.at && q.done !== n) { q.done = n; if (q.kind === 'armour') this.chop(q, d); else this.bitten(q, d); }
      }
    },
    /* A suit of armour swings its axe all the way round. */
    chop(q, d) {
      this.emit('chop', { q });
      const { me } = this;
      if (me && me.alive && !me.away && hypot(me.x - q.x, me.z - q.z) < d.reach && me.y < d.high) me.hurt(d.dmg, q.x, q.z);
      if (this.host) for (const f of this.foes.slice()) if (this.touched(f, d) && hypot(f.x - q.x, f.z - q.z) < d.reach + CS.ENEMIES[f.kind].size * 0.6) this.thump(f, d.hit, q);
    },
    touched(f, d) { return !f.dead && f.kind !== 'human' && f.state !== 'rise' && f.target === undefined && (f.up || 0) < d.high; },
    thump(f, dmg, q) { const len = hypot(f.x - q.x, f.z - q.z) || 1; this.hurtFoe(f, dmg * (f.kind === 'boss' ? 0.5 : 1), { part: 'blast', at: [f.x, f.y + CS.ENEMIES[f.kind].height * 0.5, f.z], dir: [((f.x - q.x) / len) * 0.5, 0.4, ((f.z - q.z) / len) * 0.5] }); },
    /* The dinosaur snaps at whoever is closest, friend or foe. */
    bitten(q, d) {
      const { me } = this; let best = null, far = d.reach;
      for (const f of this.foes) { const r = hypot(f.x - q.x, f.z - q.z) - CS.ENEMIES[f.kind].size * 0.5; if (this.touched(f, d) && r < far) { far = r; best = f; } }
      const mine = me && me.alive && !me.away && me.y < d.high ? hypot(me.x - q.x, me.z - q.z) : 99;
      const at = mine < far ? me : best;
      this.emit('snap', { q, x: at ? at.x : q.x + sin(q.rot) * 3.4, z: at ? at.z : q.z + cos(q.rot) * 3.4, caught: Boolean(at), me: at === me });
      if (!at) return;
      if (at === me) me.hurt(d.dmg, q.x, q.z); else if (this.host) this.thump(at, d.hit, q);
    },
    /* A painting of a storm: the wind blows right out of it, first on this side and then on the other. */
    gale(q, d, dt, n) {
      const s = (n + q.look) % 2 ? -1 : 1, wx = cos(q.rot) * s, wz = -sin(q.rot) * s;
      if (q.done !== n) { q.done = n; this.emit('gale', { q, side: s }); }
      const inside = (x, z) => { const dx = x - q.x, dz = z - q.z, out = dx * wx + dz * wz, off = abs(dx * -wz + dz * wx); return out > 0 && out < d.reach && off < d.half + 0.2 ? 1 - (0.5 * out) / d.reach : 0; };
      const { me } = this, k = me && me.alive && !me.away && me.y < d.high ? inside(me.x, me.z) : 0;
      if (k) { me.tug = { x: (me.tug ? me.tug.x : 0) + wx * d.push * k, z: (me.tug ? me.tug.z : 0) + wz * d.push * k }; if (q.felt !== n) { q.felt = n; this.emit('blown', { q }); } }
      if (this.host) for (const f of this.foes) {
        if (!this.touched(f, d) || f.kind === 'boss') continue;
        const w = inside(f.x, f.z) * (f.kind === 'brute' ? 0.5 : 1); if (!w) continue;
        f.x += wx * d.push * w * dt; f.z += wz * d.push * w * dt; this.slide(f, CS.ENEMIES[f.kind].size, f.up || 0);
      }
    },

    /* ---------- lucky boxes ---------- */
    /* You jump up against one with your head: something falls out, and after a while it is full again. */
    stepBoxes(dt) {
      const { me } = this;
      for (const b of this.boxes) {
        b.hit += dt;
        if (b.back > 0 && (b.back -= dt) <= 0) { b.back = 0; this.emit('boxfull', { box: b }); }
        if (!me || !me.alive || me.grounded || me.vy <= 0 || me.zip || abs(me.x - b.x) > CS.LUCKY.wide || abs(me.z - b.z) > CS.LUCKY.wide) continue;
        const head = me.y + 1.55; if (head < b.y - 0.02 || head > b.y + 0.6) continue;
        me.vy = -1.2; me.y = min(me.y, b.y - 1.55);
        this.emit('bonk', { box: b, full: !b.back });
        b.hit = 0;
        if (b.back) continue;
        b.back = CS.LUCKY.back; b.got++;
        const hurt = me.hp < me.maxHp * 0.7, gives = ['ammo', 'health', 'utility'][hurt ? 1 : (b.got + b.n) % 3];
        me.gain(gives); this.emit('luckyhit', { box: b, gives });
      }
    },

    /* ---------- King Bonesaurus: bones out of the floor, three rows, one after the other ---------- */
    stepBones(dt) {
      const { me } = this, q = T.bones;
      for (const s of this.spikes) {
        const was = s.t; s.t -= dt;
        if (was > 0 && s.t <= 0) { this.emit('spike', { x: s.x, y: s.y, z: s.z, far: s.i }); if (me && me.alive && me.hitRow !== s.row && hypot(me.x - s.x, me.z - s.z) < s.r && me.y - s.y < q.tall && me.y - s.y > -1) { me.hitRow = s.row; me.hurt(q.dmg, s.x, s.z); } }
      }
      this.spikes = this.spikes.filter((s) => s.t > -0.85);
    },
    bones(f, q) {
      if (f.fell || f.t < q.at || f.t > q.takes) return;
      f.fell = true; this.emit('bones', { foe: f });
      const edge = (this.half || 60) - 0.4;
      for (let r = 0; r < q.rows; r++) {
        const a = f.yaw + (r - (q.rows - 1) / 2) * q.apart, row = f.n * 10 + r;
        for (let i = 0; i < q.n; i++) {
          const far = 1.7 + i * q.step, x = f.x + sin(a) * far, z = f.z + cos(a) * far;
          if (abs(x) > edge || abs(z) > edge || this.solids.some((s) => !s.gone && s.y0 < 1 && s.y1 > 1.3 && CS.covers(s, x, z, 0))) break;
          const t = q.wait + i * q.every; this.spikes.push({ x, y: this.floorAt(x, z, (f.up || 0) + 0.6), z, r: q.wide, t, full: t, i, row, a });
        }
      }
    },

    /* ---------- Old Molehead: under the ground he comes your way ---------- */
    dug(f) { return f.kind === 'boss' && f.state === 'throw' && !f.dead && f.t > T.burrow.at + 0.35 && f.t < T.burrow.till && this.trickOf(f) === 'burrow'; },
    hitFoe(f, o, d, range) { return f.kind === 'boss' && this.dug(f) ? null : hitFoe.call(this, f, o, d, range); },

    /* ---------- Mega Glitch: a snake on every phone, for its own player ---------- */
    snakeOut(f, q) {
      if (f.fell || f.t < q.at || f.t > q.takes) return;
      f.fell = true; const { me } = this; this.emit('snakeout', { foe: f });
      if (!me || !me.alive || hypot(me.x - f.x, me.z - f.z) > q.far) return;
      const g = (v) => Math.round(v / q.step), x = g(f.x + sin(f.yaw) * 1.4), z = g(f.z + cos(f.yaw) * 1.4);
      this.snakes = [{ cells: Array.from({ length: q.long }, () => [x, z]), dir: [0, 0], left: q.lasts, t: q.every, y: 0, k: 0 }];
    },
    stepSnakes(dt) {
      const q = T.snake, { me } = this;
      for (const s of this.snakes) {
        s.left -= dt; s.t -= dt; s.k = clamp(1 - s.t / q.every, 0, 1);
        if (!me || !me.alive) { s.left = min(s.left, 0.3); continue; }
        if (s.t <= 0 && s.left > 0.3) {
          s.t += q.every; s.k = 0;
          const [hx, hz] = s.cells[0], dx = me.x / q.step - hx, dz = me.z / q.step - hz, ways = [[Math.sign(dx) || 1, 0], [0, Math.sign(dz) || 1]]; if (abs(dz) > abs(dx)) ways.reverse();
          ways.push([-ways[1][0], -ways[1][1]], [-ways[0][0], -ways[0][1]]);
          const lim = (this.half || 30) / q.step - 1, go = ways.find(([a, b]) => !(a === -s.dir[0] && b === -s.dir[1]) && abs(hx + a) < lim && abs(hz + b) < lim && this.grid.open((hx + a) * q.step, (hz + b) * q.step) && !s.cells.some((c) => c[0] === hx + a && c[1] === hz + b));
          if (go) { s.dir = go; s.cells = [[hx + go[0], hz + go[1]], ...s.cells.slice(0, -1)]; this.emit('snakestep', { x: (hx + go[0]) * q.step, z: (hz + go[1]) * q.step }); } else s.cells = [s.cells[0], ...s.cells.slice(0, -1)];
        }
        if (s.left > 0.3 && me.y < q.tall && s.cells.some((c) => abs(c[0] * q.step - me.x) < q.wide && abs(c[1] * q.step - me.z) < q.wide)) { s.left = 0.3; me.hurt(q.dmg, s.cells[0][0] * q.step, s.cells[0][1] * q.step); this.emit('snakebit', { snake: s }); }
      }
      const was = this.snakes.length; this.snakes = this.snakes.filter((s) => s.left > 0); if (this.snakes.length < was) this.emit('snakegone', {});
    },

    /* ---------- all three ---------- */
    trick(f, def, p, dist, aim, dt) {
      const kind = this.trickOf(f), q = T[kind];
      if (kind !== 'bones' && kind !== 'burrow' && kind !== 'snake') { trick.call(this, f, def, p, dist, aim, dt); return; }
      if (f.t < q.at) this.face(f, aim, 2.2, dt);
      if (kind === 'burrow' && f.t > q.at + 0.35 && f.t < q.till - 0.45) {
        /* Around what stands in the way, like anybody else. */
        const way = atan2(p.x - f.x, p.z - f.z), k = min(1, dist / 1.2) * q.fast * dt; f.yaw = way;
        f.x += sin(way) * k; f.z += cos(way) * k; this.slide(f, def.size * 0.95, f.up);
        if (this.half) { f.x = clamp(f.x, 1 - this.half, this.half - 1); f.z = clamp(f.z, 1 - this.half, this.half - 1); }
      }
      if (f.t >= q.takes) this.setState(f, 'move');
    },
    comeDown(f, def, dt) {
      const kind = this.trickOf(f), q = T[kind];
      if (kind === 'bones') { this.bones(f, q); return; }
      if (kind === 'snake') { this.snakeOut(f, q); return; }
      if (kind !== 'burrow') { comeDown.call(this, f, def, dt); return; }
      this.once(f, q, 'burrow');
      if (f.fell || f.t < q.till || f.t > q.takes) return;
      f.fell = true; this.emit('burst', { foe: f }); this.strike(f, { ...def, slam: q.slam, dmg: q.dmg });
    },
  }));

  /* ================= you, in a cart ================= */
  const P = CS.Player.prototype, { nearZip, grab, letGo, glide } = P;
  Object.assign(P, {
    /* A cart that stands close to you, or a zip line. */
    nearZip() {
      const { game } = this;
      if (!this.zip && this.alive && !this.thing && game.carts.length) for (const c of game.carts) { if (c.off > 0) continue; const [x, y, z] = game.rails.at(c.d); if (hypot(this.x - x, this.z - z) < C.grab && abs(this.y - y) < 1.2) return { cart: c }; }
      return nearZip.call(this);
    },
    grab(line) {
      if (!line.cart) { grab.call(this, line); return; }
      const { game } = this, c = line.cart, [, , , way] = game.rails.at(c.d);
      c.off = C.off; this.zip = { cart: true, from: c.n, d: c.d, v: C.start, gone: 0, way, hits: new Map() };
      this.grounded = false; this.on = null; this.wish = 0; this.vy = 0; if (this.skidding > 0) this.endSkid();
      game.emit('cart', { by: this.id, on: true });
    },
    letGo(vy = 1) {
      const q = this.zip;
      if (!q.cart) { letGo.call(this, vy); return; }
      const v = q.v * 0.7, far = q.gone; this.zip = null;
      this.vx = sin(q.way) * v; this.vz = cos(q.way) * v; this.vy = max(vy, 3.2); this.off = 1; this.hopped = 0;
      this.game.emit('cart', { by: this.id, on: false, far });
    },
    glide(dt) {
      const q = this.zip, { game } = this;
      if (!q.cart) { glide.call(this, dt); return; }
      const [, , , , steep] = game.rails.at(q.d);
      /* Slower uphill, faster downhill. */
      q.v = clamp(q.v + (C.gain - sin(steep) * 16) * dt, C.start, C.speed * (steep < -0.05 ? 1.25 : 1)); if (q.v > C.speed && steep >= -0.05) q.v = C.speed;
      q.d += q.v * dt; q.gone += q.v * dt;
      const [x, y, z, way] = game.rails.at(q.d), turn = CS.wrap(way - q.way);
      q.way = way; this.yaw = CS.wrap(this.yaw + turn); this.x = x; this.z = z; this.y = y + C.sits;
      this.vx = sin(way) * q.v; this.vz = cos(way) * q.v; this.grounded = false;
      /* You sit low: then you see the cart you are in. */
      this.eye = (1.16 - 0.3 * this.low) * game.sizeOf(this) + this.y;
      if (q.v > 4) this.ram(q);
      /* All the way round, and back where you got in. */
      if (q.gone >= game.rails.len - 0.5) this.letGo(4.4);
    },
    /* Whoever stands on the rails does so only once. */
    ram(q) {
      const { game } = this, s = sin(q.way), c = cos(q.way);
      for (const f of game.foes.slice()) {
        const def = CS.ENEMIES[f.kind], dx = f.x - this.x, dz = f.z - this.z, on = dx * s + dz * c, off = abs(dx * c - dz * s);
        if (f.dead || f.state === 'rise' || on < -0.5 || on > C.ram + def.size || off > 0.75 + def.size || abs((f.up || 0) - this.y + C.sits) > 1.8 || (q.hits.get(f) || -9) > game.time - C.again) continue;
        q.hits.set(f, game.time);
        game.emit('rammed', { foe: f, by: this.id }); game.hurtFoe(f, f.kind === 'human' ? 45 : C.dmg * (f.kind === 'boss' ? 0.5 : 1), { part: 'body', at: [f.x, this.y + 0.8, f.z], dir: [s, 0.35, c], by: this.id, weapon: 'cart' });
        q.v *= f.kind === 'boss' || f.kind === 'brute' ? 0.5 : 0.9;
      }
    },
  });
  /* Where the cart is that somebody else sits in: you only hear that they do, and where they are. */
  CS.cartOf = (game, x, z) => (game.rails ? game.rails.at(game.rails.near(x, z)) : null);
})(typeof window === 'undefined' ? globalThis : window);
