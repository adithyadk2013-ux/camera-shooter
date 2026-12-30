/* Camera Shooter - Save the bus. A bus full of people drives through a town that belongs to the zombies, and you go with it.
   They want the bus, not you. It stops where people wait, at a wreck that blocks the road and when its engine gives up,
   and in front of the gate stands a big one. You can ride on the roof. The town is a map of its own, larger than the
   others. How far the bus has come is one number, so every phone moves it the same way. No drawing in here.             */
(function (root) {
  const CS = root.CS, { at, clamp, wrap } = CS, FAR = 65535;

  /* ================= the road ================= */

  /* Two long bends through the town: down on the left, up in the middle, down again on the right, and out at the gate. */
  const POINTS = [[-20.5, -30.5], [-20.5, -20], [-20.5, -8], [-20.5, 4], [-20.2, 14], [-17.5, 21.5], [-10.5, 25], [-3.4, 21.5], [-0.6, 14], [-0.4, 4], [-0.4, -6], [0, -15], [3, -21.8], [10.2, -25], [17.4, -21.8], [20.2, -14], [20.5, -4], [20.5, 8], [20.5, 20], [20.5, 30.5]];
  const lane = (() => {
    const out = [], n = POINTS.length, P = (i) => POINTS[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 24; k++) {
      const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1)]);
    }
    out.push(POINTS[n - 1].slice());
    let d = 0;
    out.forEach((p, i) => { if (i) d += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); p.push(d); });
    return out;
  })();
  const LONG = lane[lane.length - 1][2];
  /* The point of the road after d metres. */
  function along(d) {
    d = clamp(d, 0, LONG);
    let lo = 0, hi = lane.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (lane[m][2] <= d) lo = m; else hi = m; }
    const [a, b] = [lane[lo], lane[hi]], k = (d - a[2]) / (b[2] - a[2] || 1);
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k };
  }
  CS.ROAD_LANE = lane;

  CS.BUS = {
    half: 32, long: LONG, along, wide: 5.4,
    speed: 2.05, axle: 2.6, hp: 1000, more: 220, mend: 0.2, bite: 0.36, back: 8, close: 17,
    /* On easy and normal fewer of them come, and not so fast. */
    less: [3, 2, 0], gap: [1.35, 1.2, 1],
    /* The people: on the bus when it starts, and at each stop. How long it waits there, and how close is too close. */
    aboard: 3, stop: 5, wait: 30, step: 1.7, scared: 5.2,
    wreck: 520, wreckMore: 260, fix: 9, bump: 70,
    boxes: [[0, -0.35, 2.4, 6.5, 2.4, 0.15], [0, 3.55, 2.1, 1.35, 1.25, 0.15], [0, -4.1, 2.2, 1.05, 0.95, 0.15]],
  };
  const B = CS.BUS;
  /* What happens where: metres along the road, measured at the middle of the bus. */
  B.plan = [
    { is: 'stop', at: 30, side: 1 }, { is: 'wreck', at: 58 }, { is: 'stop', at: 88, side: 1 }, { is: 'fix', at: 112 }, { is: 'stop', at: 140, side: -1 }, { is: 'gate', at: LONG - 14 },
  ];
  B.all = B.aboard + B.stop * B.plan.filter((q) => q.is === 'stop').length;
  /* Middle and direction of the bus. The front points along yaw. */
  B.pose = (d) => { const a = along(d + B.axle), b = along(d - B.axle); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(a.x - b.x, a.z - b.z) }; };
  /* A place next to the bus or the road: side to the right, ahead to the front. */
  B.beside = (p, side, ahead) => ({ x: p.x + Math.sin(p.yaw) * ahead - Math.cos(p.yaw) * side, z: p.z + Math.cos(p.yaw) * ahead + Math.sin(p.yaw) * side });
  /* Where the people wait. */
  B.shelter = (n) => { const q = B.plan.filter((o) => o.is === 'stop')[n], p = B.pose(q.at); return { ...B.beside(p, 4.6 * q.side, 1.4), yaw: p.yaw, side: q.side }; };
  CS.PROPS.bus4 = { boxes: B.boxes };
  /* An empty shop or a flat with a boarded door. You can get onto its roof over the box next to the door. */
  CS.PROPS.home = CS.PROPS.home || { tall: CS.PROPS.house.tall, boxes: CS.PROPS.house.boxes };
  CS.PROPS.wreck = { boxes: [[0, 0, 5.4, 2, 1.7, 0]] };
  CS.PROPS.busstop = { tall: true, boxes: [[0, -0.7, 3.2, 0.14, 2.3, 0]] };
  CS.PROPS.towngate = { tall: true, boxes: [[-3.6, 0, 1, 1, 4.4, 0], [3.6, 0, 1, 1, 4.4, 0]] };

  /* ================= the town ================= */

  const stops = [0, 1, 2].map((n) => { const s = B.shelter(n); return at('busstop', s.x - Math.cos(s.yaw) * s.side * 0.3, s.z + Math.sin(s.yaw) * s.side * 0.3, ((s.yaw + (s.side > 0 ? Math.PI / 2 : -Math.PI / 2)) * 180) / Math.PI); });
  CS.MAPS.route = {
    name: 'Ghost town', where: 'in the ghost town', load: 'The driver starts the engine', line: 'Bring everybody home',
    half: B.half, start: { x: -17, z: -25, yaw: Math.PI },
    props: [
      ...stops, at('towngate', 20.5, 27.6),
      /* Between the first two streets. */
      at('home', -10.6, -26, 90), at('car', -14.6, -19.5, 8, { color: 2 }), at('home', -10, -15.5, -90, { look: 1 }), at('barrier', -7, -20.6, 90), at('tree', -5.4, -25), at('barrel', -13.6, -11.4), at('kiosk', -8.8, -6.4, 90), at('crate', -13.4, -5.2, 15), at('crate', -13.9, -4, 40), at('dumpster', -5.4, -9.6, 90),
      at('home', -11.2, 1.6, 90), at('sandbags', -5.6, -0.6), at('lamp', -15.8, 0), at('van', -7.6, 7.6, 78), at('barrel', -13.8, 7.4), at('home', -10.4, 14, 180, { look: 2 }), at('lamp', -15.6, 11), at('tree', -5.6, 13), at('crate', -6.2, 17.4, 20), at('tyres', -14.4, 17.6), at('lamp', -4.6, 3.2),
      /* Between the second and the third. */
      at('home', 10.2, 26, 180, { look: 1 }), at('car', 14.9, 20, -12, { color: 3 }), at('home', 10.4, 15.2, 90), at('barrier', 5.4, 20.4, 90), at('tree', 5, 26), at('barrel', 13.8, 10.2), at('container', 8.6, 6, 90, { color: 2 }), at('crate', 13.4, 5.4, 25), at('lamp', 4.6, 10.6), at('sandbags', 15, 0.6),
      at('home', 9.6, -3, -90, { look: 2 }), at('lamp', 15.6, -5.6), at('dumpster', 4.9, -6.8, 90), at('barrel', 14.2, -8.6), at('van', 9.4, -11.6, 100), at('home', 10.4, -17.6, 0), at('crate', 5, -13.6, 10), at('crate', 5.6, -12.2, 50), at('tyres', 14.6, -13.4),
      /* Along the outside. */
      at('home', -28, -22, 90, { look: 2 }), at('tree', -26.4, -12), at('car', -26.6, -4.6, 4, { color: 1 }), at('home', -28.2, 6, 90), at('lamp', -25.2, 12), at('tree', -27.6, 18), at('container', -24, 28, 60, { color: 1 }), at('tree', -12, 30.4), at('home', -2, 30, 180, { look: 1 }), at('barrel', -26, -16),
      at('home', 28.2, -24, -90), at('tree', 26.6, -14), at('lamp', 25.2, -8), at('home', 28.2, -2, -90, { look: 1 }), at('car', 26.8, 8, 176, { color: 0 }), at('barrel', 26, 2.8), at('tree', 27.4, 14.6), at('home', 28.4, 22, -90, { look: 2 }), at('container', 21, -29.6, 90, { color: 3 }), at('tree', 8, -30), at('home', -1.6, -29.4, 0), at('tree', 12.4, 31),
      at('barrier', -25.2, -9.4, 0), at('barrier', 25.2, -18.4, 0), at('tyres', 25, 17.6),
    ],
  };

  /* ================= the job ================= */

  /* stage: drive, stop (people get on), wreck, fix (the engine), gate (the big one), home. */
  const STAGES = ['drive', 'stop', 'wreck', 'fix', 'gate', 'home'];
  CS.QUESTS.bus = class Bus extends CS.Quest {
    constructor(game) {
      super(game);
      this.d = 7; this.v = 0; this.act = 0;
      this.max = this.hp = B.hp;
      this.people = B.aboard; this.queue = B.plan.filter((q) => q.is === 'stop').map(() => B.stop);
      this.fixed = 0; this.flash = 0; this.boss = 0; this.waits = false;
      this.base = game.solids.length + 700;
      this.solids = CS.makeSolids([at('bus4', 0, 0)]);
      this.solids.forEach((s, i) => { s.id = this.base + i; s.rolls = true; s.lx = B.boxes[i][0]; s.lz = B.boxes[i][1]; });
      /* The wreck lies across the road from the start, a little ahead of where the bus has to stop. */
      const w = B.pose(B.plan.find((q) => q.is === 'wreck').at + 7.6), [wreck] = CS.makeSolids([{ ...at('wreck', w.x, w.z), rot: w.yaw }]);
      Object.assign(wreck, { id: this.base + 9, task: 'wreck', full: B.wreck, hp: B.wreck });
      this.wreck = wreck;
      game.solids = game.solids.concat(this.solids, wreck);
      this.seat(0);
      game.grid.rebuild(game.solids);
      this.flow = null; this.flowIn = 0;
      const s = B.beside(this.at, 3.4, -1.5);
      game.start = { x: s.x, z: s.z, yaw: Math.PI + this.at.yaw };
      this.go('drive', 6);
      game.phase = 'fight'; game.wave = 1; game.clock = 0;
    }
    static get map() { return 'route'; }
    get id() { return 'bus'; }
    get lair() { return 'arena'; }
    get done() { return clamp((this.d - 7) / (LONG - 14), 0, 1); }
    get hot() { return Math.min(9, 1 + Math.round(this.done * 8)); }
    tough(kind) { return kind === 'boss' ? 1.15 + 0.6 * (this.crew - 1) : 1 + this.hot * 0.025; }
    get next() { return B.plan[this.act]; }
    /* The stop we are at, or the next one: 0, 1, 2. */
    get nth() { return B.plan.slice(0, this.act).filter((q) => q.is === 'stop').length; }

    /* Put the bus where it belongs, and take along whoever stands on it. */
    seat(by) {
      const { me } = this.game, was = this.at, now = (this.at = B.pose(this.d)), c = Math.cos(now.yaw), s = Math.sin(now.yaw);
      if (was && by && me && me.alive && this.solids.includes(me.on)) {
        const a = Math.cos(was.yaw), b = Math.sin(was.yaw), dx = me.x - was.x, dz = me.z - was.z, lx = dx * a - dz * b, lz = dx * b + dz * a;
        me.x = now.x + lx * c + lz * s; me.z = now.z - lx * s + lz * c; me.yaw += wrap(now.yaw - was.yaw);
      }
      for (const q of this.solids) { q.x = now.x + q.lx * c + q.lz * s; q.z = now.z - q.lx * s + q.lz * c; q.c = c; q.s = s; }
    }
    /* The spot on its side that is closest, in the world. */
    side(x, z, out = 0.1) {
      const { x: bx, z: bz, yaw } = this.at, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - bx, dz = z - bz, lx = dx * c - dz * s, lz = dx * s + dz * c;
      const hw = 1.2 + out, lo = -4.62 - out, hi = 4.22 + out, qx = clamp(lx, -hw, hw), qz = clamp(lz, lo, hi);
      return { x: bx + qx * c + qz * s, z: bz - qx * s + qz * c, far: Math.hypot(lx - qx, lz - qz) };
    }
    get nose() { return B.beside(this.at, 0, 5); }

    step(dt) {
      const { game } = this, { me } = game;
      if (game.phase === 'over') { if (this.stage === 'home') { this.v = CS.damp(this.v, 4.5, 1, dt); this.d = Math.min(LONG - 2.7, this.d + this.v * dt); this.seat(dt); } return; }
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      game.wave = this.hot;
      /* Driving: it brakes in time for whatever comes next, and waits when nobody is around. */
      let want = 0;
      if (this.stage === 'drive') { const left = this.next.at - this.d; want = this.clock > 0 || this.waits ? 0 : clamp(left * 0.9, 0.35, B.speed); }
      if (this.clock > 0) this.clock -= dt;
      this.v = CS.damp(this.v, want, want > this.v ? 1.2 : 3, dt);
      if (this.v > 0.01) { this.d = Math.min(this.d + this.v * dt, this.stage === 'drive' ? this.next.at + 0.02 : LONG); this.seat(dt); }
      const s = B.beside(this.at, 0, -6.4), open = this.game.grid.open(s.x, s.z) ? s : B.beside(this.at, 3.2, 0);
      this.comeBack(dt, B.back, { x: open.x, z: open.z, yaw: Math.PI + this.at.yaw });
      if (me && me.alive) this.push(me, dt);
      if (game.host) this.run(dt);
      this.news();
    }
    /* Nobody stands inside of it. */
    push(me) { if (!this.solids.includes(me.on)) this.game.slide(me, me.girth, me.y); }

    /* Only on the phone that runs it. */
    run(dt) {
      const { game } = this, plan = this.next, { grid } = game;
      this.countDown();
      if ((this.flowIn -= dt) <= 0) { this.flowIn = 0.4; this.flow = grid.flood(this.at.x, this.at.z, this.flow || new Uint16Array(grid.n * grid.n)); }
      const up = this.up, by = up.some((p) => Math.hypot(p.x - this.at.x, p.z - this.at.z) < B.close);
      this.waits = up.length > 0 && !by;
      if (this.v > 0.6) this.runOver();
      if (this.stage === 'drive' && this.d >= plan.at - 0.05) {
        this.go(plan.is, plan.is === 'stop' ? B.wait : 0);
        this.boarding = 2.6; this.fixed = 0;
        if (plan.is === 'wreck') { this.wreck.full = B.wreck + B.wreckMore * (this.crew - 1); if (this.wreck.hp === B.wreck) this.wreck.hp = this.wreck.full; if (this.wreck.gone) this.onward(); }
        if (plan.is === 'gate') game.spawn('boss', this.ahead());
        if (this.stage !== 'drive') this.max = B.hp + B.more * (this.crew - 1);
      }
      if (this.stage === 'stop') {
        const n = this.nth, door = B.shelter(n);
        this.scare = game.foes.some((f) => !f.dead && f.state !== 'rise' && (Math.hypot(f.x - door.x, f.z - door.z) < B.scared || this.side(f.x, f.z).far < 1.6));
        if (!this.scare && (this.boarding -= dt) <= 0 && this.queue[n] > 0) { this.boarding = B.step; this.queue[n]--; this.people++; }
        if (!this.queue[n] || this.clock <= 0) { this.hp = Math.min(this.max, this.hp + this.max * B.mend); this.onward(); }
      }
      if (this.stage === 'wreck' && this.wreck.gone) this.onward();
      if (this.stage === 'fix') {
        const n = this.near(this.nose.x, this.nose.z, 2.3).length;
        this.fixed = Math.min(1, this.fixed + (dt / B.fix) * Math.min(3, n) * (n > 1 ? 0.75 : 1));
        if (this.fixed >= 1) this.onward();
      }
      if (this.stage === 'gate' && this.t > 3 && !game.foes.some((f) => f.kind === 'boss' && !f.dead) && !game.queue.includes('boss')) { this.stage = 'home'; this.finish({ won: true, people: this.people, all: this.people === B.all, hp: this.hp / this.max }); return; }
      const still = this.stage !== 'drive', gate = this.stage === 'gate';
      if (this.t > 5 || this.act) this.feed(dt, (still ? 6 : 5) + (gate ? 0 : 1) + 3 * this.crew - B.less[game.level], ((still ? 1.8 : 2.2) * (gate ? 1.3 : 1) - 0.25 * Math.min(3, this.crew)) * B.gap[game.level], () => this.pick());
    }
    /* Up on the roof you are not out of reach for all of them. */
    pick() { const { rand } = this.game; return rand() < 0.16 + this.hot * 0.02 ? ['leaper', 'drone', 'spitter'][Math.floor(rand() * 3)] : this.someone(this.hot); }
    onward() { this.act = Math.min(B.plan.length - 1, this.act + 1); this.go('drive', 0.6); this.scare = false; }
    /* Whatever stands in front of a bus that drives. */
    runOver() {
      const { game } = this, { x, z, yaw } = this.at, c = Math.cos(yaw), s = Math.sin(yaw);
      for (const f of game.foes) {
        if (f.dead || f.kind === 'boss' || CS.ENEMIES[f.kind].flies || CS.ENEMIES[f.kind].floats || f.up > 1 || (f.bumped || 0) > game.time) continue;
        const lx = (f.x - x) * c - (f.z - z) * s, lz = (f.x - x) * s + (f.z - z) * c;
        if (Math.abs(lx) > 1.35 || lz < 3.9 || lz > 4.9) continue;
        f.bumped = game.time + 0.9;
        f.shove = { x: s * 5 + c * (lx < 0 ? -3 : 3), z: c * 5 - s * (lx < 0 ? -3 : 3) };
        game.hurtFoe(f, B.bump, { by: 'bus', weapon: 'bus', part: 'body', at: [f.x, 1, f.z], dir: [s, 0.3, c] });
        this.say('bump', { x: f.x, z: f.z });
      }
    }
    ahead() { const p = along(LONG - 4.5); return { x: p.x, z: p.z }; }
    /* They come out of the houses and from behind them, mostly from ahead. */
    spot(kind) {
      const { game } = this, { grid } = game, { x, z, yaw } = this.at, def = CS.ENEMIES[kind];
      if (!this.flow) return null;
      const ok = (px, pz) => def.flies || def.floats || (grid.open(px, pz) && this.flow[grid.at(pz) * grid.n + grid.at(px)] < 700);
      for (let i = 0; i < 60; i++) {
        const a = yaw + (game.rand() * 2 - 1) * (i < 30 ? 1.9 : 3.1), r = 10.5 + game.rand() * 6.5, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
        if (Math.max(Math.abs(px), Math.abs(pz)) > game.half - 1.2 || !ok(px, pz) || game.players.some((p) => p.alive && Math.hypot(p.x - px, p.z - pz) < 6)) continue;
        return { x: px, z: pz };
      }
      return null;
    }

    /* ---------- what they do to it ---------- */

    /* The bus, unless one of you is close: whoever walks next to it draws them away from it. */
    target(f) {
      const { game } = this, heart = f.heart || (f.heart = { id: 'bus', alive: true, y: 0, vx: 0, vz: 0, tall: 1, flow: null }), def = CS.ENEMIES[f.kind], q = this.side(f.x, f.z);
      let best = null, low = 9;
      for (const p of game.players) {
        if (!p.alive || p.away) continue;
        /* Up on the roof you are hard to get at. */
        const far = Math.hypot(p.x - f.x, p.z - f.z) * (p.id === f.goal ? 0.7 : 1) + (p.y > 1.8 && !def.flies && !def.leaps && !def.spits ? 4 : 0);
        if (far < low && far < q.far + 4) { low = far; best = p; }
      }
      f.goal = best ? best.id : 'bus';
      if (best) return best;
      heart.x = q.x; heart.z = q.z; heart.flow = this.flow;
      return heart;
    }
    hurt(dmg, x, z) {
      const { game } = this;
      if (game.phase === 'over' || this.hp <= 0) return;
      this.hp = Math.max(0, this.hp - dmg * [0.55, 0.85, 1.15][game.level]);
      if (this.hp <= 0) this.finish({ won: false, people: 0, lost: this.people, at: this.done });
    }
    bite(f, def) { const q = this.side(f.x, f.z), dmg = def.dmg * B.bite; if (def.slam ? q.far < def.slam : f.goal === 'bus' && q.far < def.reach + 0.45) this.hurt(dmg * (def.slam ? 1 - (0.5 * q.far) / def.slam : 1), f.x, f.z); }
    bolt(b, wall) { if (wall.solid && this.solids.includes(wall.solid)) this.hurt(b.dmg * 0.9, b.x, b.z); }
    blast(x, z, r, dmg) { const q = this.side(x, z); if (q.far < r) this.hurt(dmg * 0.7 * (1 - (0.6 * q.far) / r), x, z); }
    /* You shoot at the wreck. A guest asks the host to count it. */
    struck(s, dmg, credit) {
      if (s !== this.wreck || s.gone || !(dmg > 0) || this.game.phase === 'over') return;
      dmg = Math.min(260, dmg);
      this.say('clang', { x: s.x, z: s.z });
      if (!this.game.host) { this.owes = (this.owes || 0) + dmg; if (this.owes > 30) { this.game.emit('job', { a: [Math.round(this.owes)] }); this.owes = 0; } return; }
      s.hp -= dmg;
      if (s.hp <= 0) this.clearRoad();
    }
    clearRoad() { if (this.wreck.gone) return; this.wreck.gone = true; this.wreck.hp = 0; this.game.grid.rebuild(this.game.solids); this.say('smashed', { x: this.wreck.x, z: this.wreck.z }); }
    ask(p, a) { this.struck(this.wreck, clamp(a[0] || 0, 0, 260), { by: p }); }

    news() {
      const { nth } = this;
      this.turn('stage', this.stage + this.act, () => { if (this.stage !== 'drive') this.say(this.stage, { nth }); else if (this.act) this.say('onward', { nth }); });
      this.turn('people', this.people, (n, old) => { if (n > old) this.say('boarded', { n }); });
      this.turn('scare', Boolean(this.scare), (on) => { if (on) this.say('scare'); });
      this.turn('hp', Math.ceil(this.hp), (n, old) => { if (n < old) { this.flash = 0.2; this.say('hit', { dmg: old - n }); } });
      this.turn('weak', this.hp < this.max * 0.35, (on) => { if (on) this.say('weak'); });
      this.turn('waits', this.waits && this.stage === 'drive', (on) => { if (on) this.say('waits'); });
    }
    line() {
      const last = B.plan.filter((q) => q.is === 'stop').length;
      if (this.stage === 'drive') return this.waits ? 'The bus waits for you' : this.nth < last ? `To ${['the first', 'the second', 'the last'][this.nth]} stop` : 'To the gate';
      return { stop: this.scare ? 'Zombies at the bus stop' : 'People are getting on', wreck: 'Shoot the wreck', fix: 'Fix the engine', gate: 'Beat the boss', home: 'Everybody is home' }[this.stage];
    }
    bar() { return { share: this.hp / this.max, hot: this.flash > 0 || this.hp < this.max * 0.35, n: this.people, word: 'people' }; }
    work() { const { me } = this.game; return this.stage === 'fix' && me && me.alive && Math.hypot(me.x - this.nose.x, me.z - this.nose.z) < 2.3 ? { text: 'Fixing the engine', share: this.fixed } : null; }
    show() { return { id: 'bus', name: 'The bus', x: this.at.x, z: this.at.z, far: 9 }; }
    watch() {
      const marks = [], bus = { x: this.at.x, z: this.at.z, text: 'Bus', color: '#ffd36b' }, { me } = this.game, far = me ? this.side(me.x, me.z).far : 0;
      if (this.stage === 'wreck') marks.push({ x: this.wreck.x, z: this.wreck.z, text: 'Shoot the wreck', color: '#ff8a5c' });
      else if (this.stage === 'fix') marks.push({ ...this.nose, text: 'Fix the engine', color: '#ff8a5c' });
      if (far > 9) marks.push(bus);
      return { marks };
    }

    /* ---------- between phones ---------- */
    /* Whoever comes in later starts at the bus, not where it was at the beginning. */
    late() {
      super.late();
      const { me } = this.game, s = B.beside(this.at, 0, -6.4), open = this.game.grid.open(s.x, s.z) ? s : B.beside(this.at, 3.2, 0);
      if (me && me.alive && Math.hypot(me.x - this.at.x, me.z - this.at.z) > 11) { me.refill({ x: open.x, z: open.z, yaw: Math.PI + this.at.yaw }); me.safe = 2; }
    }
    pack() { return [Math.round(this.d * 100), Math.round(this.v * 100), STAGES.indexOf(this.stage), this.act, Math.ceil(this.hp), this.max, this.people, this.queue, Math.round(this.fixed * 100), Math.ceil(this.wreck.gone ? 0 : this.wreck.hp), this.wreck.full, (this.scare ? 1 : 0) + (this.waits ? 2 : 0), Math.round(Math.max(0, this.clock) * 10), this.end ? [this.end.won ? 1 : 0, this.end.lost || 0] : 0]; }
    copy(a, { phase, left }) {
      const { game } = this, n = (v, lo, hi) => (Number.isFinite(+v) ? clamp(Math.round(+v), lo, hi) : lo);
      if (game.phase === 'over') return;
      const d = n(a[0], 0, LONG * 100) / 100, stage = STAGES[n(a[2], 0, 5)];
      this.act = n(a[3], 0, B.plan.length - 1);
      if (stage !== this.stage) { this.stage = stage; this.t = 0; }
      /* A little wrong is put right slowly, or whoever stands on the roof would feel it. */
      const off = d - this.d;
      if (Math.abs(off) > 1.5) { this.d = d; this.seat(1); } else if (Math.abs(off) > 0.04) { this.d += off * 0.12; this.seat(1); }
      this.hp = n(a[4], 0, 9999); this.max = n(a[5], 1, 9999); this.people = n(a[6], 0, 99);
      this.queue = this.queue.map((q, i) => n((a[7] || [])[i], 0, B.stop)); this.fixed = n(a[8], 0, 100) / 100;
      this.wreck.full = n(a[10], 1, 9999);
      const w = n(a[9], 0, 9999); if (!w) this.clearRoad(); else this.wreck.hp = w;
      const bits = n(a[11], 0, 3); this.scare = Boolean(bits & 1); this.waits = Boolean(bits & 2);
      this.clock = n(a[12], 0, 999) / 10;
      game.left = left;
      if (phase === 'over') { const e = Array.isArray(a[13]) ? a[13] : []; this.news(); this.finish(e[0] ? { won: true, people: this.people, all: this.people === B.all, hp: this.hp / this.max } : { won: false, people: 0, lost: n(e[1], 0, 99), at: this.done }); }
    }
    takeOver() { for (const p of this.game.players) if (!p.alive) this.fallen.add(p.id); this.boarding = 1; if (this.stage === 'gate' && !this.game.foes.some((f) => f.kind === 'boss' && !f.dead)) this.t = 0; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
