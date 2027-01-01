/* Camera Shooter - Treasure robbery. A safe stands somewhere on the map and your van somewhere else. Start the drill, keep
   the enemies away until it is through, carry the gold to the van and be there when it leaves. Works on every map, also on
   one that somebody made: both places are worked out from where there is room, the same on every phone. No drawing here.  */
(function (root) {
  const CS = root.CS, { clamp } = CS, FAR = 65535;

  CS.HEIST = {
    /* How long the drill takes, how long you have after that, when the van starts its engine, and how long you are down. */
    drill: 55, open: 95, last: 20, back: 8, start: 1.2, fix: 2.4, grab: 0.8, leave: 4,
    /* Bags in the safe for one, two, three and four of you. How many you can carry, and what each makes of your speed. */
    bags: [8, 12, 15, 18], most: 2, slow: [1, 0.93, 0.84],
    /* The diamond is worth as much as five bags. It wakes the big one, and shows when this share of the bags is gone. */
    gem: 5, after: 0.4,
    /* How often you can get up again, together. */
    lives: (n) => 2 + n,
    reach: 1.5, load: 2.1,
  };
  const H = CS.HEIST;
  Object.assign(CS.PROPS, {
    bigsafe: { boxes: [[0, 0, 2.5, 2, 2.45, 0]] },
    getaway: { boxes: [[0, -0.55, 2.05, 3.7, 2.25, 0.12], [0, 1.85, 1.95, 1.3, 1.1, 0.12]] },
  });

  /* Is there room for a turned box of this size, with `free` metres of open ground around it? */
  function room(grid, moving, x, z, hw, hd, turn, free) {
    for (const s of moving) if (CS.covers(s, x, z, hd + 0.6)) return false;
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let a = -hw - free; a <= hw + free + 0.01; a += 0.5) for (let b = -hd - free; b <= hd + free + 0.01; b += 0.5) if (!grid.open(x + a * c + b * s, z - a * s + b * c)) return false;
    return true;
  }
  /* Where the safe and the van stand: { safe: { x, z, rot }, van: { x, z, rot } }. The door of the safe looks along rot, and so does the front of the van. */
  H.places = (game) => {
    const { grid, half, start } = game, n = grid.n, flow = grid.flood(start.x, start.z, new Uint16Array(n * n)), on = (f, x, z) => { const i = grid.at(x), j = grid.at(z); return grid.inside(i, j) ? f[j * n + i] : FAR; };
    /* Lifts and doors are no place for a safe. */
    const moving = game.solids.filter((s) => s.lift || s.door);
    let safe = null, van = null;
    for (const free of [1.7, 1.3, 1, 0.7, 0.45]) {
      let best = -1e9;
      for (let x = -half + 2; x <= half - 2; x += 0.5) for (let z = -half + 2; z <= half - 2; z += 0.5) {
        if (on(flow, x, z) === FAR) continue;
        for (let q = 0; q < 4; q++) {
          const rot = (q * Math.PI) / 2, fx = Math.sin(rot), fz = Math.cos(rot);
          if (!room(grid, moving, x, z, 1.25, 1, rot, free)) continue;
          let score = -Math.hypot(x, z) * 0.5;
          /* Open ground in front of the door. */
          for (let k = 1.6; k < 6; k += 0.7) if (on(flow, x + fx * k, z + fz * k) !== FAR) score += 1; else break;
          if (score > best) { best = score; safe = { x, z, rot }; }
        }
      }
      if (safe) break;
    }
    safe = safe || { x: start.x, z: start.z - 3, rot: 0 };
    /* As far away as you can walk. */
    const door = { x: safe.x + Math.sin(safe.rot) * 2, z: safe.z + Math.cos(safe.rot) * 2 }, way = grid.flood(door.x, door.z, new Uint16Array(n * n));
    /* On the newest maps you never get out with your nose against a rock, and in the house always on the floor. The older ones stay as they were. */
    const sees = (x, z) => {
      if (!(CS.MAPS[game.world] || {}).fresh) return true;
      if (on(way, x, z) === FAR || Math.max(Math.abs(x), Math.abs(z)) > half - 1 || (game.fold && Math.abs(x) > CS.FOLD.floor - 1.1)) return false;
      const a = Math.atan2(safe.x - x, safe.z - z);
      return [-0.4, 0, 0.4].every((q) => { const w = CS.Game.prototype.rayWorld.call(game, [x, 1.3, z], [Math.sin(a + q), 0, Math.cos(a + q)], 4); return !w || w.t > 2.6; });
    };
    let top = -1e9;
    for (const free of [1.1, 0.7, 0.35, 0, -0.3]) for (let x = -half + 1.4; x <= half - 1.4; x += 0.5) for (let z = -half + 1.4; z <= half - 1.4; z += 0.5) {
      const far = on(way, x, z);
      if (far === FAR || Math.hypot(x - safe.x, z - safe.z) < 6) continue;
      for (let q = 0; q < 8; q++) {
        const rot = (q * Math.PI) / 4, fx = Math.sin(rot), fz = Math.cos(rot), behind = on(way, x - fx * 3.4, z - fz * 3.4);
        /* The back doors look to where you come from, and the nose to the way out. More room is better, but further away is better still. */
        const score = Math.min(far, 440) / 20 + free * 3 + (behind < far ? 2.5 : behind === FAR ? -9 : 0) - Math.max(0, half - Math.max(Math.abs(x), Math.abs(z)) - 3) * 0.12 - (q % 2 ? 0.8 : 0);
        if (score > top && room(grid, moving, x, z, 1.05, 2.5, rot, free) && sees(x - fx * 3.4, z - fz * 3.4)) { top = score; van = { x, z, rot }; }
      }
    }
    return { safe, van: van || { x: start.x, z: start.z + 3, rot: 0 } };
  };

  /* stage: go (walk to the safe), drill, grab, away (it drives off). */
  const STAGES = ['go', 'drill', 'grab', 'away'];
  CS.QUESTS.heist = class Heist extends CS.Quest {
    constructor(game) {
      super(game);
      const at = H.places(game), solids = CS.makeSolids([{ kind: 'bigsafe', ...at.safe, y: 0 }, { kind: 'getaway', ...at.van, y: 0 }]);
      Object.assign(this, at);
      solids.forEach((s, i) => { s.id = game.solids.length + 700 + i; });
      this.box = solids[0]; this.car = solids.slice(1);
      game.solids = game.solids.concat(solids);
      game.grid.rebuild(game.solids);
      const { safe, van } = at, front = (p, d) => ({ x: p.x + Math.sin(p.rot) * d, z: p.z + Math.cos(p.rot) * d });
      /* Where you stand to take something, and where you hand it in. */
      this.door = front(safe, 1.75);
      this.rear = front(van, -3.1);
      /* You get out at the back of the van and look at the safe. */
      const spot = this.landing();
      game.start = { x: spot.x, z: spot.z, yaw: Math.atan2(-(safe.x - spot.x), -(safe.z - spot.z)) };
      this.drill = 0; this.jam = false; this.fixed = 0; this.jams = [0.3 + game.rand() * 0.1, 0.62 + game.rand() * 0.12];
      this.bags = H.bags[0]; this.full = this.bags; this.stash = 0; this.gem = 'in';
      /* Who carries how much: 1 or 2 bags, or 5 for the diamond. And what lies on the ground: [x, z, how much]. */
      this.loads = {}; this.piles = []; this.time = {};
      this.lives = H.lives(1);
      this.go('go');
      game.phase = 'fight'; game.wave = 1; game.clock = 0;
    }
    get id() { return 'heist'; }
    landing() { const { grid } = this.game; for (const d of [0, 0.6, -0.6, 1.2, -1.2, 2]) for (const e of [0, 0.6, 1.2]) { const x = this.rear.x - Math.sin(this.van.rot) * e + Math.cos(this.van.rot) * d, z = this.rear.z - Math.cos(this.van.rot) * e - Math.sin(this.van.rot) * d; if (grid.open(x, z)) return { x, z }; } return this.rear; }
    get gold() { return this.stash; }
    get hot() { return { go: 1, drill: 2 + Math.floor(this.drill * 3), grab: 5 + Math.floor((1 - this.clock / H.open) * 4), away: 9 }[this.stage]; }
    tough(kind) { return kind === 'boss' ? 0.55 + 0.45 * (this.crew - 1) : 1 + this.hot * 0.03; }
    loadOf(p) { return this.loads[p.id] || 0; }
    pace(p) { const n = this.loads[p.id] || 0; return n ? H.slow[Math.min(2, n)] : 1; }

    step(dt) {
      const { game } = this, { me } = game;
      if (game.phase === 'over') return;
      this.t += dt;
      game.wave = this.hot;
      if (this.stage === 'drill' && !this.jam) this.drill = Math.min(1, this.drill + dt / H.drill);
      if (this.stage === 'grab') this.clock = Math.max(0, this.clock - dt);
      this.comeBack(dt, H.back, game.start);
      /* How far you are with the next bag. The host counts it as well, and that is what matters. */
      const n = me ? this.loadOf(me) : 0, take = this.stage === 'grab' && me && me.alive && Math.hypot(me.x - this.door.x, me.z - this.door.z) < H.reach && ((this.bags > 0 && n < H.most) || (this.gem === 'in' && !n && this.full - this.bags >= Math.ceil(this.full * H.after)));
      this.hand = take && n === this.handed ? Math.min(1, (this.hand || 0) + dt / H.grab) : 0;
      this.handed = n;
      if (game.host) this.run(dt);
      this.news();
    }
    /* Only on the phone that runs it. */
    run(dt) {
      const { game } = this, at = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
      this.countDown();
      if (!this.up.length && game.players.length && game.players.every((p) => this.outs.includes(p.id))) { this.finish({ won: false, gold: Math.floor(this.stash / 2), lost: Math.ceil(this.stash / 2) }); return; }
      const byDoor = this.near(this.door.x, this.door.z, H.reach);
      if (this.stage === 'go') {
        /* More bags for more of you. */
        this.bags = this.full = H.bags[clamp(this.crew, 1, 4) - 1];
        this.lives = H.lives(this.crew);
        this.fixed = byDoor.length ? this.fixed + dt / H.start : 0;
        if (this.fixed >= 1) { this.fixed = 0; this.go('drill'); }
        return;
      }
      if (this.stage === 'drill') {
        if (this.jam) { this.fixed = clamp(this.fixed + (byDoor.length ? (dt / H.fix) * Math.min(2, byDoor.length) : -dt * 0.5), 0, 1); if (this.fixed >= 1) { this.jam = false; this.fixed = 0; } } else if (this.jams.length && this.drill >= this.jams[0]) { this.jams.shift(); this.jam = true; this.fixed = 0; }
        if (this.drill >= 1) { this.go('grab', H.open); this.feedIn = 2; }
        this.feed(dt, 4 + 3 * this.crew, 2.4 - 0.3 * Math.min(3, this.crew), () => this.someone(this.hot));
        return;
      }
      if (this.stage === 'grab') {
        for (const p of this.up) {
          const n = this.loadOf(p);
          /* Things on the ground: walk over them. */
          for (const q of this.piles) if (q[2] && at(p, { x: q[0], z: q[1] }, 1.1) && (q[2] === H.gem ? !n : n < H.most)) { const take = q[2] === H.gem ? H.gem : Math.min(q[2], H.most - n); this.loads[p.id] = n + take; q[2] -= take; break; }
          this.piles = this.piles.filter((q) => q[2] > 0);
          const now = this.loadOf(p);
          if (now && this.byVan(p)) { if (now === H.gem) this.gem = 'home'; this.stash += now; delete this.loads[p.id]; this.time[p.id] = 0; continue; }
          if (!at(p, this.door, H.reach)) { this.time[p.id] = 0; continue; }
          const gem = this.gem === 'in' && !now && this.full - this.bags >= Math.ceil(this.full * H.after), bag = this.bags > 0 && now < H.most;
          if (!gem && !bag) { this.time[p.id] = 0; continue; }
          if ((this.time[p.id] = (this.time[p.id] || 0) + dt) < H.grab) continue;
          this.time[p.id] = 0;
          if (gem) { this.gem = 'out'; this.loads[p.id] = H.gem; if (!game.foes.some((f) => f.kind === 'boss' && !f.dead)) game.spawn('boss'); } else { this.bags--; this.loads[p.id] = now + 1; }
        }
        for (const id of Object.keys(this.loads)) if (!game.players.some((p) => p.id === id)) delete this.loads[id];
        /* Everybody at the van and nothing left to fetch, or hardly any time: off you go. */
        const all = this.up, there = all.filter((p) => this.byVan(p, 1.6)), empty = !this.bags && this.gem !== 'in' && !this.piles.length && !Object.keys(this.loads).length;
        this.ready = all.length && there.length === all.length && this.stash && (empty || this.clock < H.last) ? (this.ready || 0) + dt : 0;
        if (this.clock <= 0 || this.ready >= H.leave) { const ok = there.length > 0; this.depart(ok, empty); return; }
        this.feed(dt, 6 + 4 * this.crew, 1.7 - 0.25 * Math.min(3, this.crew), () => this.someone(this.hot));
      }
    }
    byVan(p, more = 0) { return this.car.some((s) => CS.covers(s, p.x, p.z, H.load * 0.62 + more)) || Math.hypot(p.x - this.rear.x, p.z - this.rear.z) < H.load + more; }
    /* Nobody at the van: half of the gold falls out on the way. */
    depart(ok, empty) { const gold = ok ? this.stash : Math.floor(this.stash / 2); this.stage = 'away'; this.finish({ won: ok && gold > 0, gold, lost: this.stash - gold, all: Boolean(ok && empty), gem: this.gem === 'home' }); }
    /* Somebody went down: what they carried lies there, and one life is gone. */
    down(p) {
      const n = this.loadOf(p);
      if (n) { delete this.loads[p.id]; this.piles.push([p.x, p.z, n]); }
      if (this.stage === 'go') return;
      if (this.lives > 0) this.lives--; else this.outs.push(p.id);
    }
    /* What changed since the last step, the same on every phone. */
    news() {
      const { me } = this.game, mine = me ? this.loadOf(me) : 0;
      this.turn('stage', this.stage, (s) => this.say(s === 'drill' ? 'drill' : s === 'grab' ? 'open' : s));
      this.turn('jam', this.jam, (j) => this.say(j ? 'jam' : 'fixed'));
      this.turn('mine', mine, (n, old) => { if (n > old) this.say(n === H.gem ? 'gem' : 'bag', { n, mine: true }); else if (me.alive) this.say('stashed', { n: old, mine: true }); });
      this.turn('stash', this.stash, (n, old) => { if (n > old) this.say('gold', { n, more: n - old }); });
      this.turn('gem', this.gem, (g) => { if (g === 'out' && mine !== H.gem) this.say('awake'); });
      this.turn('last', this.stage === 'grab' && this.clock < H.last, (on) => { if (on) this.say('hurry'); });
      this.turn('lives', this.lives, (n, old) => { if (n < old) this.say('life', { n }); });
      this.turn('piles', this.piles.length, (n, old) => { if (n > old) this.say('spilled'); });
    }
    line() {
      const t = Math.max(0, Math.ceil(this.clock)), up = `${this.lives} ${this.lives === 1 ? 'life' : 'lives'}`;
      if (this.stage === 'go') return 'Walk to the safe';
      if (this.stage === 'drill') return `${this.jam ? 'The drill is stuck' : 'Guard the drill'}. ${up}`;
      if (this.stage === 'grab') return this.ready ? `The van leaves in ${Math.max(1, Math.ceil(H.leave - this.ready))}` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} left. ${up}`;
      return 'The van is away';
    }
    bar() { return this.stage === 'drill' ? { share: this.drill, hot: this.jam, n: Math.floor(this.drill * 100) + '%', word: 'drilled' } : this.stage === 'grab' || this.stage === 'away' ? { share: this.clock / H.open, hot: this.clock < H.last, n: this.stash, word: 'gold' } : null; }
    work() {
      const { me } = this.game, n = me ? this.loadOf(me) : 0, by = me && me.alive && Math.hypot(me.x - this.door.x, me.z - this.door.z) < H.reach;
      if (by && this.stage === 'go') return { text: 'Starting the drill', share: this.fixed };
      if (by && this.jam) return { text: 'Fixing the drill', share: this.fixed };
      if (this.hand) return { text: this.gem === 'in' && !n && this.full - this.bags >= Math.ceil(this.full * H.after) ? 'Taking the diamond' : 'Taking gold', share: this.hand };
      if (n && me.alive) return { text: n === H.gem ? 'You carry the diamond' : `You carry ${n} of ${H.most} bags`, share: null };
      return null;
    }
    show() { return { id: 'safe', name: 'The safe', x: this.door.x, z: this.door.z, far: 7 }; }
    watch() {
      const { me } = this.game, n = me ? this.loadOf(me) : 0, go = { x: this.door.x, z: this.door.z, text: 'Safe', color: '#ffd36b' }, home = { x: this.rear.x, z: this.rear.z, text: 'Van', color: '#7fe08a' };
      const marks = [];
      if (this.stage === 'go') marks.push(go);
      if (this.stage === 'drill' && this.jam) marks.push({ ...go, text: 'Fix the drill', color: '#ff8a5c' });
      if (this.stage === 'grab') { if (n) marks.push(home); else if (this.clock < 9 || this.ready) marks.push(home); else { if (this.bags || this.gem === 'in') marks.push(go); else marks.push(home); for (const q of this.piles.slice(0, 2)) marks.push({ x: q[0], z: q[1], text: q[2] === H.gem ? 'Diamond' : 'Gold', color: '#ffe9a8' }); } }
      return { marks };
    }

    /* ---------- between phones ---------- */
    pack() { return [STAGES.indexOf(this.stage), Math.round(this.clock * 10), Math.round(this.drill * 1000), this.jam ? 1 : 0, Math.round(this.fixed * 100), this.bags, this.full, this.stash, ['in', 'out', 'home'].indexOf(this.gem), this.lives, this.loads, this.piles.map((q) => [Math.round(q[0] * 100), Math.round(q[1] * 100), q[2]]), this.outs, this.end ? [this.end.won ? 1 : 0, this.end.gold, this.end.lost, this.end.all ? 1 : 0, this.end.gem ? 1 : 0] : 0, Math.round((this.ready || 0) * 10)]; }
    copy(a, { phase, left }) {
      const { game } = this, n = (v, lo, hi) => (Number.isFinite(+v) ? clamp(Math.round(+v), lo, hi) : lo), stage = STAGES[n(a[0], 0, 3)];
      if (game.phase === 'over') return;
      if (stage !== this.stage) { this.stage = stage; this.t = 0; }
      const clock = n(a[1], 0, 9999) / 10; if (Math.abs(clock - this.clock) > 0.7) this.clock = clock;
      const drill = n(a[2], 0, 1000) / 1000; if (Math.abs(drill - this.drill) > 0.03 || drill === 1) this.drill = drill;
      this.jam = Boolean(a[3]); this.fixed = n(a[4], 0, 100) / 100;
      this.bags = n(a[5], 0, 99); this.full = n(a[6], 1, 99); this.stash = n(a[7], 0, 999); this.gem = ['in', 'out', 'home'][n(a[8], 0, 2)]; this.lives = n(a[9], 0, 99);
      this.loads = {}; for (const [id, v] of Object.entries(a[10] && typeof a[10] === 'object' ? a[10] : {}).slice(0, 8)) this.loads[id] = n(v, 0, H.gem);
      this.piles = (Array.isArray(a[11]) ? a[11] : []).slice(0, 12).filter(Array.isArray).map((q) => [n(q[0], -6000, 6000) / 100, n(q[1], -6000, 6000) / 100, n(q[2], 1, H.gem)]);
      this.outs = (Array.isArray(a[12]) ? a[12] : []).slice(0, 8).map(String);
      this.ready = n(a[14], 0, 99) / 10;
      game.left = left;
      if (phase === 'over') { const e = Array.isArray(a[13]) ? a[13] : []; this.news(); this.stage = 'away'; this.finish({ won: Boolean(e[0]), gold: n(e[1], 0, 999), lost: n(e[2], 0, 999), all: Boolean(e[3]), gem: Boolean(e[4]) }); }
    }
    takeOver() { this.jams = this.jams.filter((q) => q > this.drill + 0.02); for (const p of this.game.players) if (!p.alive) this.fallen.add(p.id); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
