/* Camera Shooter - Zombie restaurant, new in version 4.5: a diner at night, and the guests are zombies. Each of them wants
   something to eat. Take it from the counter and throw it to them before they lose their patience: a guest who waits too long
   gets angry, and comes to get you. Five rounds, and the last guest is a very big one.
   One more job for quest.js, on a map of its own. The phone that runs the enemies counts what is eaten, every other phone
   copies it. What you throw is in toss.js, how it all looks is in scenes-diner.js. No drawing and no page in here.           */
(function (root) {
  const CS = root.CS, { at, clamp, wrap } = CS, { hypot, max, min, abs, sin, cos, floor, ceil, round, PI } = Math, G = CS.Game.prototype, P = CS.Player.prototype;

  const DISHES = [{ id: 'burger', name: 'Burger', a: 'a burger' }, { id: 'pizza', name: 'Pizza', a: 'a slice of pizza' }, { id: 'ice', name: 'Ice cream', a: 'an ice cream' }, { id: 'shake', name: 'Milkshake', a: 'a milkshake' }];
  CS.DINER = {
    half: 12.4, dishes: DISHES,
    /* Where the food stands on the counter, how close you have to be, how long it takes, and how many you carry. */
    bar: 4.2, spots: [-6, -2, 2, 6], reach: 1.8, grab: 0.28, most: 3,
    /* Stars: you begin with all of them. One goes when a guest gets angry, and one when you go down. Without stars you close. */
    stars: 5, back: 6, rest: 7,
    /* The rounds: how many guests, how many kinds of food, how long they wait, the time between two of them, and how many at once. */
    rounds: [
      { guests: 5, dishes: 2, wait: 36, gap: 5.2, most: 3 }, { guests: 7, dishes: 3, wait: 32, gap: 4.4, most: 4 }, { guests: 9, dishes: 4, wait: 29, gap: 3.8, most: 5 }, { guests: 11, dishes: 4, wait: 26, gap: 3.2, most: 6 },
      { guests: 99, dishes: 4, wait: 30, gap: 8.5, most: 3, boss: true },
    ],
    /* What the big one eats, and a little more for every friend. A wish of his lasts this long. */
    need: 9, needMore: 5, wish: 11,
    /* By level: how patient they are. And what a wrong dish and a knock with the tray do to that. */
    calm: [1.35, 1, 0.82], wrong: 0.26, knock: 0.16,
    door: { x: 0, z: -12.4 },
  };
  const D = CS.DINER;
  for (const q of DISHES) CS.TOSS[q.id] = { food: true, touch: 0.24, r: 0.1 };

  /* ================= the diner ================= */

  /* Boxes: [x, z, w, d, h, y0]. */
  Object.assign(CS.PROPS, {
    dinerbar: { boxes: [[0, 0, 16.4, 0.95, 1.02, 0]] },
    barstool: { round: 0.24, h: 0.6 },
    booth: { boxes: [[0, 0, 1.3, 0.85, 0.78, 0]] },
    jukebox: { boxes: [[0, 0, 1.05, 0.7, 1.7, 0]], tall: true },
    stove4: { boxes: [[0, 0, 2.6, 0.95, 1, 0]] },
    coldbox: { boxes: [[0, 0, 1.3, 0.95, 2.1, 0]], tall: true },
    pantry: { boxes: [[0, 0, 2.2, 0.6, 2, 0]], tall: true },
    dinersign: { round: 0.16, h: 2.6, tall: true },
  });
  /* Where a guest sits. All of them look at the counter (+z), or away from it at a table for two. */
  const tables = [[-8.4, -1.6], [-3.1, -0.9], [3.1, -1.2], [8.4, -0.8], [-7, -5.6], [-2.3, -5.3], [5, -5.7]];
  D.seats = [...[-4, 0, 4].map((x) => ({ x, z: 3.05, yaw: 0, high: 1 })), ...tables.map(([x, z]) => ({ x, z: z - 0.95, yaw: 0, high: 0 }))];
  CS.MAPS.diner = {
    name: 'Midnight diner', where: 'in the midnight diner', load: 'Heating up the kitchen', line: 'The zombies are hungry. Feed them.',
    half: D.half, start: { x: 0, z: 6.5, yaw: 0 },
    props: [
      at('dinerbar', 0, D.bar),
      ...D.seats.filter((s) => s.high).map((s) => at('barstool', s.x, s.z)),
      ...tables.map(([x, z], i) => at('booth', x, z, 0, { look: i })),
      at('stove4', -4.6, 11.5, 180), at('stove4', 0.2, 11.5, 180, { look: 1 }), at('coldbox', 4.6, 11.4, 180), at('pantry', 8.6, 11.6, 180), at('pantry', -9.6, 11.6, 180, { look: 1 }),
      at('jukebox', -11.3, -8.6, 62), at('dinersign', 11, -9.6, 0), at('potpalm', 11.2, 1.4), at('potpalm', -11.2, 1.2, 0, { look: 1 }), at('potpalm', 4.2, -11), at('potpalm', -4.2, -11, 0, { look: 2 }),
    ],
  };

  /* ================= the job ================= */

  /* stage: rest (before a round), serve, boss, shut (it is over). A guest: in (on the way to the table), sit, mad, out. */
  const STAGES = ['rest', 'serve', 'boss', 'shut'], MODES = ['in', 'sit', 'mad', 'out', 'boss'];
  CS.QUESTS.diner = class Diner extends CS.Quest {
    constructor(game) {
      super(game);
      this.round = 1; this.stars = D.stars; this.fed = 0; this.chain = 0; this.toCome = 0; this.gap = 0; this.bell = 0;
      /* By the number of the enemy: { id, want, n, left (0 to 1), mode, seat }. */
      this.guests = new Map();
      this.fields = new Map(); this.gone = new Set();
      this.hand = 0; this.spot0 = -1;
      game.start = { ...CS.MAPS.diner.start };
      this.go('rest', D.rest);
      game.phase = 'fight'; game.wave = 1; game.clock = 0;
    }
    static get map() { return 'diner'; }
    get id() { return 'diner'; }
    /* The last guest of the night throws pies himself. */
    get lair() { return 'park'; }
    get plan() { return D.rounds[clamp(this.round, 1, D.rounds.length) - 1]; }
    get open() { return this.plan.dishes; }
    get big() { return [...this.guests.values()].find((g) => g.mode === 'boss') || null; }
    guestOf(f) { return (f && this.guests.get(f.id)) || null; }
    foeOf(g) { return this.game.foes.find((f) => f.id === g.id && !f.dead); }
    tough() { return 1; }

    step(dt) {
      const { game } = this, { me } = game;
      if (me && me.alive && me.only !== 'tray') { me.hold('tray'); me.dish = me.dish === undefined ? -1 : me.dish; me.plates = me.plates || 0; }
      if (game.phase === 'over') return;
      this.t += dt;
      if (this.clock > 0) this.clock = max(0, this.clock - dt);
      game.wave = this.round;
      this.comeBack(dt, D.back, { ...CS.MAPS.diner.start, x: 0 });
      if (me) this.pickUp(me, dt);
      if (game.host) this.run(dt); else for (const g of this.guests.values()) if (g.mode === 'sit' || g.mode === 'boss') g.left = max(0, g.left - dt / (g.full || 30));
      this.news();
    }
    /* Stand at the counter and the food lands on your tray. */
    pickUp(me, dt) {
      const k = me.alive && abs(me.z - D.bar) < D.reach + 0.4 ? D.spots.findIndex((x, i) => i < this.open && hypot(me.x - x, me.z - D.bar) < D.reach) : -1;
      this.spot0 = k;
      if (k < 0 || (me.dish === k && me.plates >= D.most)) { this.hand = 0; return; }
      if ((this.hand += dt / D.grab) < 1) return;
      this.hand = 0; me.dish = k; me.plates = D.most;
      this.say('took', { dish: k, x: D.spots[k], z: D.bar });
    }

    /* Only on the phone that runs it. */
    run(dt) {
      const { game } = this;
      this.countDown();
      for (const [id, g] of this.guests) if (!this.foeOf(g)) this.guests.delete(id);
      if (this.stage === 'rest') {
        if (this.clock > 0) return;
        const extra = 1 + 0.6 * (this.crew - 1);
        this.toCome = this.plan.boss ? 1e6 : round(this.plan.guests * extra); this.gap = 0.4;
        this.go(this.plan.boss ? 'boss' : 'serve');
        if (this.plan.boss) { const need = D.need + D.needMore * (this.crew - 1), f = game.spawn('boss', { x: 0, z: -8.6 }, { hp: need * 100, max: need * 100 }); this.guests.set(f.id, { id: f.id, want: this.wish(), n: need, left: 1, full: D.wish, mode: 'boss', seat: -1 }); }
        return;
      }
      for (const g of this.guests.values()) {
        if (g.mode === 'sit') { g.left -= dt / g.full; if (g.left <= 0) this.rage(g); }
        /* The big one wants something else if he has to wait. */
        if (g.mode === 'boss' && (g.left -= dt / g.full) <= 0) { g.want = this.wish(g.want); g.left = 1; }
      }
      /* Whom the big one calls is hungry too. */
      for (const f of game.foes) if (!f.dead && f.kind !== 'boss' && !this.guests.has(f.id)) this.guests.set(f.id, { id: f.id, want: this.wish(), n: 1, left: 0, full: 30, mode: 'mad', seat: -1, free: true });
      game.queue = [];
      const here = [...this.guests.values()].filter((g) => g.mode !== 'out' && g.mode !== 'boss').length, most = this.plan.most + 2 * (this.crew - 1);
      game.left = here + (this.stage === 'serve' ? this.toCome : 0);
      if (this.toCome > 0 && here < most && (this.gap -= dt) <= 0) this.letIn();
      if (this.stage === 'serve' && !this.toCome && !this.guests.size) {
        this.round++;
        if (this.stars < D.stars) this.stars++;
        this.go('rest', D.rest);
      }
    }
    wish(not = -1) { const { rand } = this.game; let k = floor(rand() * this.open); if (k === not && this.open > 1) k = (k + 1 + floor(rand() * (this.open - 1))) % this.open; return k; }
    letIn() {
      const { game } = this, { rand } = game, taken = new Set([...this.guests.values()].filter((g) => g.mode !== 'out').map((g) => g.seat)), free = D.seats.map((s, i) => i).filter((i) => !taken.has(i));
      if (!free.length) { this.gap = 1; return; }
      this.toCome--;
      this.gap = this.plan.gap * (0.75 + rand() * 0.5) / (1 + 0.35 * (this.crew - 1));
      const roll = rand(), kind = this.round >= 3 && roll < 0.16 ? 'brute' : this.round >= 2 && roll < 0.42 ? 'runner' : 'zombie', seat = free[floor(rand() * free.length)], side = this.fed % 2 ? 0.35 : -0.35;
      const f = game.spawn(kind, { x: D.door.x + side, z: D.door.z - 1.7 }, { state: 'move', t: 0, yaw: 0, next: 99 });
      this.guests.set(f.id, { id: f.id, want: this.wish(), n: kind === 'brute' ? 2 : 1, left: 1, full: this.plan.wait * D.calm[game.level] * (kind === 'runner' ? 0.72 : 1) * (0.9 + rand() * 0.2), mode: 'in', seat });
    }
    rage(g) { const f = this.foeOf(g); if (!f) return; g.mode = 'mad'; g.left = 0; f.goal = null; f.next = 1.5; this.game.setState(f, 'stun'); this.say('mad', { foe: f.id, x: f.x, z: f.z }); this.loseStar(); }
    loseStar() { if (this.game.phase === 'over') return; this.stars = max(0, this.stars - 1); this.chain = 0; if (!this.stars) { this.stage = 'shut'; this.finish({ won: false, fed: this.fed, stars: 0, round: this.round }); } }
    down() { this.loseStar(); }
    /* Closing time: nobody falls over, everybody who is still there gets up and walks home. */
    finish(r) {
      const { game } = this, { foes } = game;
      if (game.phase === 'over') return;
      if (r.won) { game.foes = []; for (const g of this.guests.values()) if (g.mode !== 'boss') g.mode = 'out'; }
      super.finish(r);
      game.foes = foes;
    }

    /* ---------- something to eat ---------- */
    /* by: whoever threw it. Returns what it was: 'yes', 'more' (they want another one), 'no'. */
    serve(f, dish, by) {
      const g = this.guestOf(f);
      if (!g || f.dead || g.mode === 'out' || this.game.phase === 'over') return '';
      if (g.want !== dish) {
        this.chain = 0;
        if (g.mode === 'sit' || g.mode === 'in') { g.left = max(0.001, g.left - D.wrong); g.mode = g.mode; }
        if (g.mode === 'mad' && f.state !== 'stun') this.game.setState(f, 'stun');
        this.say('yuck', { foe: f.id, x: f.x, z: f.z, dish }); return 'no';
      }
      this.chain++; g.n--;
      if (g.mode === 'boss') {
        f.hp = max(1, f.hp - 100); f.flash = 0.1;
        this.say('yum', { foe: f.id, x: f.x, z: f.z, dish, big: true });
        if (g.n <= 0) { this.fed++; this.stage = 'shut'; this.say('full', { foe: f.id, x: f.x, z: f.z }); this.game.kill(f, { calm: true }); this.finish({ won: true, fed: this.fed, stars: this.stars, round: this.round }); return 'yes'; }
        if (this.game.rand() < 0.35) this.game.setState(f, 'stun');
        g.want = this.wish(dish); g.left = 1; return 'more';
      }
      if (g.n > 0) { g.want = this.wish(dish); g.left = 1; if (g.mode === 'mad') this.soothe(g); this.say('yum', { foe: f.id, x: f.x, z: f.z, dish }); return 'more'; }
      if (g.mode === 'mad') this.soothe(g);
      g.mode = 'out'; f.goal = null; this.game.setState(f, 'move'); this.fed++;
      this.say('yum', { foe: f.id, x: f.x, z: f.z, dish, done: true });
      return 'yes';
    }
    /* An angry one who gets what they wanted is not angry any more, and you have your star back. */
    soothe(g) { g.mode = 'sit'; if (g.free) return; this.stars = min(D.stars, this.stars + 1); this.say('calmed', {}); }
    /* You hit somebody who only wants to eat. */
    knocked(f) { const g = this.guestOf(f); if (!g) return; if (g.mode === 'sit' || g.mode === 'in') g.left = max(0.001, g.left - D.knock); this.say('ouch', { foe: f.id, x: f.x, z: f.z }); }
    /* From another phone: who ate what, or who was hit. */
    ask(p, a) { const f = this.game.foes.find((q) => q.id === +a[0] && !q.dead), k = round(+a[1]); if (!f) return; if (k === 9) this.knocked(f); else if (k >= 1 && k <= DISHES.length) this.serve(f, k - 1, p); }
    /* What you threw hit somebody. Your own phone knows at once what they wanted, the host counts it. */
    landed(f, dish) {
      const { game } = this, { me } = game, g = this.guestOf(f);
      if (!g || g.mode === 'out') return;
      const mad = g.mode === 'mad', big = g.mode === 'boss', left = clamp(g.left, 0, 1);
      let r = '';
      if (game.host) r = this.serve(f, dish, me.id);
      else { r = g.want !== dish ? 'no' : g.n > 1 ? 'more' : 'yes'; game.emit('job', { a: [f.id, dish + 1] }); this.say(r === 'no' ? 'yuck' : 'yum', { foe: f.id, x: f.x, z: f.z, dish, done: r === 'yes', big }); if (r === 'yes' && !big) g.mode = 'out'; else if (r !== 'no') { g.want = -1; g.n--; } }
      if (!r) return;
      /* The sooner, the bigger the tip. */
      if (r !== 'no') { me.hits++; me.streak = (me.streak || 0) + 1; }
      this.say('tip', { ok: r !== 'no', done: r === 'yes', n: r === 'no' ? 0 : 50 + 10 * round(10 * left) + (mad ? 60 : 0) + (big ? 50 : 0), at: [f.x, f.y + CS.ENEMIES[f.kind].height * 0.9, f.z], mad });
    }

    /* ---------- how they walk ---------- */
    /* Returns true when a guest did what guests do. The angry ones and the big one think for themselves: rules.js. */
    mind(f, def, dt) {
      const g = this.guestOf(f), { game } = this, { grid } = game;
      if (!g || g.mode === 'mad' || g.mode === 'boss') return false;
      if (f.state === 'stun') { if (f.t >= 0.5) game.setState(f, 'move'); f.vx = f.vz = 0; return true; }
      const seat = D.seats[g.seat], out = g.mode === 'out', gate = f.z < D.door.z + 1.1;
      let tx, tz, go = (f.kind === 'runner' ? 2.3 : f.kind === 'brute' ? 1.25 : 1.55) * (out ? 1.35 : 1);
      if (out) { if (f.z < D.door.z - 1.4) { game.kill(f, { calm: true, gone: true }); this.guests.delete(f.id); return true; } tx = D.door.x; tz = gate ? D.door.z - 3 : D.door.z + 1; } else if (gate) { tx = D.door.x; tz = D.door.z + 1.6; } else { tx = seat.x; tz = seat.z; }
      const dx = tx - f.x, dz = tz - f.z, d = hypot(dx, dz);
      if (!out && !gate && d < 0.5) {
        /* Sit down and look at the counter. */
        f.x += dx * min(1, dt * 7); f.z += dz * min(1, dt * 7); f.vx = f.vz = 0;
        f.yaw += wrap(seat.yaw - f.yaw) * min(1, dt * 7);
        if (d < 0.12) g.mode = 'sit';
        return true;
      }
      const way = game.way;
      if (gate || d < 1.1 || grid.straight(f.x, f.z, tx, tz, 0.45)) { way.x = dx / (d || 1); way.z = dz / (d || 1); } else {
        const key = out ? 'door' : g.seat; let field = this.fields.get(key);
        if (!field) { field = grid.flood(tx, tz, new Uint16Array(grid.n * grid.n)); this.fields.set(key, field); }
        if (!grid.downhill(f.x, f.z, field, way)) { way.x = dx / d; way.z = dz / d; }
      }
      f.vx = CS.damp(f.vx, way.x * go, 6, dt); f.vz = CS.damp(f.vz, way.z * go, 6, dt);
      f.x += f.vx * dt; f.z += f.vz * dt;
      if (!gate && d > 1.1) game.slide(f, def.size * 0.8, 0);
      f.yaw += wrap(Math.atan2(f.vx, f.vz) - f.yaw) * min(1, dt * 7);
      return true;
    }
    spot(kind) { return kind === 'boss' ? { x: 0, z: -8.6 } : { x: D.door.x, z: D.door.z - 1.7 }; }

    /* ---------- what you see ---------- */
    news() {
      this.turn('stage', this.stage + this.round, () => { if (this.stage === 'rest') this.say('between', { round: this.round }); else if (this.stage !== 'shut') this.say(this.stage === 'boss' ? 'giant' : 'opened', { round: this.round, dishes: this.open }); });
      this.turn('stars', this.stars, (n, old) => { this.say(n < old ? 'star' : 'starback', { n }); });
      for (const g of this.guests.values()) { const low = g.mode === 'sit' && g.left < 0.3; if (low && !g.warned) { g.warned = true; this.say('soon', { foe: g.id }); } else if (!low && g.left > 0.5) g.warned = false; }
    }
    line() {
      const n = this.round, of = D.rounds.length;
      if (this.stage === 'rest') return `Round ${n} of ${of} opens in ${ceil(this.clock)}`;
      if (this.stage === 'boss') return 'Feed the giant';
      if (this.stage === 'shut') return 'The diner is closed';
      const c = this.game.left || 0; return `Round ${n} of ${of}: ${c} ${c === 1 ? 'guest' : 'guests'}`;
    }
    bar() { return { share: this.stars / D.stars, hot: this.stars <= 1, n: this.stars, word: this.stars === 1 ? 'star' : 'stars' }; }
    work() { const { me } = this.game; return me && me.alive && this.spot0 >= 0 && this.hand > 0.05 ? { text: DISHES[this.spot0].name, share: this.hand } : null; }
    watch() { return { marks: [] }; }
    show() { return { id: 'diner', name: 'The diner', x: 0, z: 1, far: 11 }; }

    /* ---------- between phones ---------- */
    pack() { const list = []; for (const g of this.guests.values()) { if (list.length >= 80) break; list.push(g.id, g.want, g.n, round(clamp(g.left, 0, 1) * 100), MODES.indexOf(g.mode), round(g.full)); } return [STAGES.indexOf(this.stage), this.round, round(this.clock * 10), this.stars, this.fed, min(99, this.toCome), list]; }
    copy(a, { phase, left }) {
      const { game } = this, n = (v, lo, hi) => (Number.isFinite(+v) ? clamp(round(+v), lo, hi) : lo);
      if (game.phase === 'over') return;
      const stage = STAGES[n(a[0], 0, 3)];
      if (stage !== this.stage) { this.stage = stage; this.t = 0; }
      this.round = n(a[1], 1, D.rounds.length); this.clock = n(a[2], 0, 999) / 10; this.stars = n(a[3], 0, D.stars); this.fed = n(a[4], 0, 9999); this.toCome = n(a[5], 0, 99);
      const list = Array.isArray(a[6]) ? a[6].slice(0, 90) : [], seen = new Set();
      for (let i = 0; i + 5 < list.length; i += 6) {
        const id = n(list[i], 0, 1e9), old = this.guests.get(id), g = { id, want: n(list[i + 1], 0, DISHES.length - 1), n: n(list[i + 2], 0, 99), left: n(list[i + 3], 0, 100) / 100, mode: MODES[n(list[i + 4], 0, 4)], full: n(list[i + 5], 1, 200), seat: -1 };
        seen.add(id);
        if (!old) { this.guests.set(id, g); continue; }
        const f = this.foeOf(g), here = f ? { foe: id, x: f.x, z: f.z } : null;
        if (here) {
          if (g.mode === 'out' && old.mode !== 'out') this.say('yum', { ...here, dish: max(0, old.want), done: true });
          else if (g.mode === 'mad' && old.mode !== 'mad') this.say('mad', here);
          else if (g.n < old.n) this.say('yum', { ...here, dish: max(0, old.want), big: g.mode === 'boss' });
          else if (g.left < old.left - 0.12 && g.want === old.want) this.say('yuck', { ...here, dish: -1 });
        }
        /* You just fed them, and the host does not know yet. */
        if (old.mode === 'out' && g.mode !== 'out' && (old.wait = (old.wait || 0) + 1) < 14) continue;
        Object.assign(old, g, { wait: 0 });
      }
      for (const [id, g] of this.guests) if (!seen.has(id)) { if (g.mode === 'out') this.gone.add(id); this.guests.delete(id); }
      game.left = left;
      if (phase === 'over') { const won = this.stage === 'shut' && this.stars > 0; this.news(); this.finish({ won, fed: this.fed, stars: this.stars, round: this.round }); }
    }
    takeOver() {
      for (const p of this.game.players) if (!p.alive) this.fallen.add(p.id);
      const taken = new Set();
      /* Who sits where is not sent: the closest chair is the right one. */
      for (const g of this.guests.values()) { const f = this.foeOf(g); if (!f || g.mode === 'boss') continue; let best = 0, low = 1e9; D.seats.forEach((s, i) => { const d = hypot(s.x - f.x, s.z - f.z) + (taken.has(i) ? 50 : 0); if (d < low) { low = d; best = i; } }); g.seat = best; taken.add(best); }
      if (this.stage === 'boss') this.toCome = 1e6;
    }
  };

  /* ================= the rest of the rules ================= */

  const { think, hurtFoe, stepToss, maybeDrop, kill } = G;
  Object.assign(G, {
    /* On another phone: this one walked out of the door and did not fall. */
    kill(f, info = {}) { kill.call(this, f, this.quest && this.quest.gone && this.quest.gone.has(f.id) ? { calm: true, gone: true } : info); },
    think(f, def, dt) { if (this.quest && this.quest.mind && this.quest.mind(f, def, dt)) return; think.call(this, f, def, dt); },
    /* A guest who waits is not hurt by your tray, only less patient. And the big one does not even feel it. */
    hurtFoe(f, dmg, info = {}) {
      const q = this.quest;
      if (q && q.id === 'diner') {
        const g = q.guestOf(f), by = this.me && info.by === this.me.id;
        if (g && g.mode !== 'mad') { if (g.mode === 'boss') q.say('tooth', { mine: by, x: f.x, z: f.z }); else if (!by || this.host) q.knocked(f); else { this.emit('job', { a: [f.id, 9] }); q.say('ouch', { foe: f.id, x: f.x, z: f.z }); } return false; }
      }
      return hurtFoe.call(this, f, dmg, info);
    },
    /* No bullets in a kitchen: whoever you beat may leave something against the pain. */
    maybeDrop(f) { if (!this.quest || this.quest.id !== 'diner') { maybeDrop.call(this, f); return; } if (this.quest.stage !== 'shut' && (this.guestGone = (this.guestGone || 0) + 1) && CS.ENEMIES[f.kind] && this.rand() < 0.22) this.addDrop({ id: this.nextId++, type: 'health', x: clamp(f.x, -11, 11), z: clamp(f.z, -10.5, 11) }); },
    /* Food flies like everything else you throw, but it lands on guests. */
    stepToss(n, dt) {
      const way = CS.TOSS[n.kind];
      if (!way.food) { stepToss.call(this, n, dt); return; }
      n.vy -= CS.GRAVITY * dt;
      const o = [n.x, n.y, n.z], v = [n.vx * dt, n.vy * dt, n.vz * dt], len = hypot(...v) || 1e-6, d = [v[0] / len, v[1] / len, v[2] / len], wall = this.rayWorld(o, d, len + way.r);
      let end = wall ? max(0, wall.t - way.r) : len, hit = null;
      for (const f of this.foes) {
        if (f.dead || f.state === 'rise') continue;
        const e = CS.ENEMIES[f.kind], low = this.quest && this.quest.sits ? this.quest.sits(f) : 0, t = CS.rays.hitRod(o, d, [f.x, f.y + 0.3, f.z], [f.x, f.y + e.height * 0.92 - low, f.z], e.size * 0.9 + way.touch);
        if (t < end) { end = t; hit = f; }
      }
      n.x += d[0] * end; n.y += d[1] * end; n.z += d[2] * end;
      n.spin += dt * 9; n.fuse -= dt;
      if (!hit && !wall && n.fuse > 0 && n.y > -1) return;
      n.fuse = 0;
      this.emit('splash', { nade: n, n: hit ? [-d[0], 0.3, -d[2]] : wall ? wall.n : [0, 1, 0], hit });
      if (n.mine && hit && this.quest && this.quest.landed) this.quest.landed(hit, DISHES.findIndex((q) => q.id === n.kind));
    },
  });
  CS.QUESTS.diner.prototype.sits = function (f) { const g = this.guestOf(f); return g && g.mode === 'sit' ? 0.4 : 0; };

  const { pitchIt, refill } = P;
  Object.assign(P, {
    refill(spot) { refill.call(this, spot); if (this.dish !== undefined) { this.dish = -1; this.plates = 0; } },
    pitchIt(ray, slack, def) { return def.food ? this.serve(ray, slack, def) : pitchIt.call(this, ray, slack, def); },
    /* Throws what is on your tray. With nothing on it you can still hit somebody with it. */
    serve(ray, slack, def) {
      const { game } = this, s = sin(this.yaw), c = cos(this.yaw), q = game.quest;
      if (!(this.plates > 0) || this.dish < 0) return this.slash(ray, { ...def, ...def.hits });
      this.cool = def.rate; this.shots++;
      let from = [this.x - s * 0.45 - c * 0.02, this.eye - 0.16, this.z - c * 0.45 + s * 0.02], best = null, low = 1;
      if (!game.clear(this.x, this.eye, this.z, ...from)) from = [this.x, this.eye, this.z];
      for (const f of game.foes) {
        if (f.dead || f.state === 'rise') continue;
        const g = q && q.guestOf ? q.guestOf(f) : null; if (g && g.mode === 'out') continue;
        const y = f.y + CS.ENEMIES[f.kind].height * 0.66 - (q && q.sits ? q.sits(f) : 0), v = [f.x - ray.o[0], y - ray.o[1], f.z - ray.o[2]], d = hypot(...v), off = Math.acos(clamp((v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]) / (d || 1), -1, 1));
        /* It helps you a little more with whoever wants this. */
        const wide = (g && g.want === this.dish ? 0.07 + 0.12 * slack : 0.03 + 0.05 * slack) + (CS.ENEMIES[f.kind].size + 0.1) / (d + 1), k = off / wide;
        if (d < 26 && k < low) { low = k; best = { f, d, y }; }
      }
      let to, T;
      if (best) { const { f, d, y } = best, go = { x: f.vx || 0, z: f.vz || 0 }; T = clamp(d / def.pitch, 0.1, 1.5); to = [f.x + go.x * T, y, f.z + go.z * T]; } else {
        const wall = game.rayWorld(ray.o, ray.d, 20), far = wall ? wall.t : 20;
        to = [0, 1, 2].map((i) => ray.o[i] + ray.d[i] * far); T = clamp(hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / def.pitch, 0.1, 1.4);
      }
      const n = { kind: DISHES[this.dish].id, x: from[0], y: from[1], z: from[2], ...game.arc(from, to, T), fuse: 4, spin: 0, mine: true, by: this.id, dmg: 0, radius: 1 };
      game.nades.push(n); game.emit('throw', { nade: n, by: this.id });
      if (--this.plates <= 0) { this.plates = 0; }
      game.emit('pitched', { weapon: this.gun.id, dish: this.dish });
      if (!this.plates) this.dish = -1;
      return true;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
