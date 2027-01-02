/* Camera Shooter - your best moment. While you play, a tape keeps the last few seconds. Every time you beat somebody it works
   out how good that was, and the best one is kept. After the match you see it again from the outside, slowed down where it counts.
   Tape and Reel know nothing about the screen, so they can be tested on their own.                                             */
(function () {
  const CS = (globalThis.CS = globalThis.CS || {}), { clamp, lerp } = CS;
  const EVERY = 0.05, KEEP = 9, BEFORE = 2.6, AFTER = 1.5, LONGEST = 5.6, CHAIN = 2.6;
  const LISTS = ['nades', 'rockets', 'bolts', 'rings', 'mines', 'fires', 'drops', 'spills', 'rangs', 'holes', 'portals', 'jellies', 'ticks', 'spikes', 'snakes', 'carts', 'boxes'];
  /* What moves smoothly between two pictures of the tape. */
  const SMOOTH = ['x', 'y', 'z', 'up', 'pace', 'speed', 'pitch', 'low', 'spin', 'r', 'age', 'life', 'fuse', 't', 'pan', 'tip'];
  /* What happened, as far as you can see or hear it. */
  const SEEN = new Set(['spawn', 'land', 'windup', 'roar', 'strike', 'quake', 'leap', 'pounced', 'mend', 'broken', 'foeslash', 'bolt', 'boltend', 'gumhop', 'charge', 'crash', 'bounce', 'blast', 'thaw', 'barrel', 'restock', 'clang', 'hurt', 'kill', 'launch', 'foeshot', 'foeskid', 'foejump', 'flair', 'botheal', 'gunfire', 'splash', 'stomp', 'breach', 'walled', 'giantup', 'thawed', 'yoyo', 'steam', 'gust', 'spill', 'tock', 'ticked', 'bombgot', 'bombed', 'crowned', 'flipped', 'hole', 'trapon', 'trapoff', 'trapready', 'trapstroke',
    'rang', 'rangclack', 'hole', 'portal', 'ported', 'whoosh', 'doorgone', 'jelly', 'boing', 'plop', 'jellygone', 'brolly', 'veil', 'strikes', 'wakes', 'chop', 'snap', 'gale', 'bonk', 'luckyhit', 'bones', 'spike', 'burrow', 'burst', 'snakeout', 'rammed']);
  const ease = (k) => k * k * (3 - 2 * k), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* ================= how good was that? ================= */

  /* q: { kind, name, part, far, air, slide, weak, blade, blast, spin, chain, last } */
  CS.momentOf = function (q) {
    const head = q.part === 'head' || q.part === 'eye' || q.part === 'core', far = Math.round(q.far || 0), says = [];
    let score = { boss: 70, human: 30, brute: 18 }[q.kind] || 10;
    says.push(q.chain > 1 ? `${q.chain} in a row` : `${q.name} down`);
    if (q.chain > 1) score += 16 * (Math.min(q.chain, 8) - 1);
    if (q.last) { score += 16; says.push('the winning shot'); }
    if (q.air) { score += 14; says.push('in mid-air'); }
    if (q.spin) { score += 12; says.push('after a quick turn'); }
    if (q.slide) { score += 12; says.push('while sliding'); }
    if (head) { score += 12; says.push('headshot'); }
    if (far >= 16) { score += Math.min(20, far * 0.6); says.push(`${far} metres away`); }
    if (q.weak) { score += 10; says.push('almost down'); }
    if (q.blade) { score += 7; if (says.length < 3) says.push('up close'); }
    if (q.blast) score += 4;
    return { score, line: says.slice(0, 3).join(', ') };
  };

  /* ================= the tape ================= */

  CS.Tape = class Tape {
    /* face: () => ({ look, hat }), what you are wearing. */
    constructor(game, me, face = () => ({ look: 0, hat: '' })) {
      Object.assign(this, { game, me, face, clock: 0, next: 0, frames: [], marks: [], kills: [], best: null, wait: null, fence: 0, slash: undefined, closed: false });
      this.hits = new WeakMap(); this.done = new WeakMap();
      this.lifts = (game.solids || []).filter((s) => s.lift || s.door);
      game.on((type, d) => { if (!this.closed) this.hear(type, d); });
    }

    hear(type, d) {
      const { me, game } = this, mine = d.by === me.id;
      if (type === 'shot' && mine) {
        const s = Math.sin(me.yaw), c = Math.cos(me.yaw), quiet = Boolean(me.gun && me.gun.id === d.weapon && me.gun.def.quiet);
        this.mark('mine', { weapon: d.weapon, quiet, from: [me.x - s * 0.62 + c * 0.14, me.y + 1.4 - 0.55 * (me.low || 0), me.z - c * 0.62 - s * 0.14], lines: d.lines.map((l) => ({ end: l.end, hit: l.hit, wall: l.wall })) });
      }
      if (type === 'slash' && mine) { this.slash = game.time; this.mark('foeslash', { foe: 'you' }); }
      if (type === 'jump' && mine) this.mark('foejump', { foe: 'you' });
      if (type === 'skid' && mine) this.mark('foeskid', { foe: 'you' });
      if (type === 'hook' && d.on) this.mark('hook', { ...d, by: mine ? 'you' : d.by });
      if (type === 'hurt' && d.info.by === me.id) this.hits.set(d.foe, { at: this.clock, info: d.info });
      if (SEEN.has(type)) this.mark(type, { ...d, ...(d.bolt ? { bolt: { ...d.bolt } } : {}), ...(d.rocket ? { rocket: { ...d.rocket } } : {}) });
      if (type === 'kill') { const hit = this.hits.get(d.foe); if (d.info.by === me.id) this.beat(d.foe, d.info.part || !hit ? d.info : hit.info); }
      if (type === 'felled' && d.killer && d.killer === game.mySeat && d.victim !== d.killer) { const f = d.victim.f, hit = f && this.hits.get(f); if (f) this.beat(f, hit && this.clock - hit.at < 4 ? hit.info : {}, d.victim.name); }
      if (['fresh', 'back', 'revive'].includes(type) || (type === 'quest' && d.what === 'floor')) { this.fence = this.clock + 0.02; this.kills = []; }
      if ((type === 'match' && game.won > game.lost) || type === 'rushed' || (type === 'teamover' && d.won)) this.last();
    }
    mark(type, d) { this.marks.push({ at: this.clock, type, d }); }

    /* You beat somebody. */
    beat(foe, info, name) {
      if (this.clock - (this.done.has(foe) ? this.done.get(foe) : -9) < 1) return;
      this.done.set(foe, this.clock);
      const { me, game, clock } = this, weapon = CS.WEAPONS[info.weapon] || {}, seat = foe.seat === undefined ? null : (game.seats || [])[foe.seat], old = this.frames.find((q) => clock - q.at < 0.65);
      while (this.kills.length && clock - this.kills[this.kills.length - 1] > CHAIN) this.kills = [];
      this.kills.push(clock);
      const q = {
        kind: foe.kind, part: info.part, far: Math.hypot(foe.x - me.x, foe.z - me.z), air: me.alive && !me.grounded, slide: me.skidding > 0, weak: me.alive && me.hp < 25,
        blade: Boolean(weapon.reach || weapon.comes), blast: info.part === 'blast', spin: Boolean(old && Math.abs(turn(me.yaw - old.me.yaw)) > 2), chain: this.kills.length,
        name: name || (seat && seat.name) || foe.name || (foe.kind === 'boss' && CS.BOSSES && CS.BOSSES[foe.base] ? CS.BOSSES[foe.base].name : foe.kind === 'human' ? 'Your rival' : (CS.ENEMIES[foe.kind] || {}).name || 'Enemy'),
      };
      this.lately = { q, at: clock, first: this.kills[0], foe };
      this.offer(q);
    }
    /* That one decided the match. */
    last() { const l = this.lately; if (l && this.clock - l.at < 3) this.offer({ ...l.q, last: true }); }
    offer(q) {
      const l = this.lately, m = { ...CS.momentOf(q), at: l.at, first: l.first, foe: l.foe, mood: this.mood };
      if (m.score > (this.best ? this.best.score : 0) && m.score >= (this.wait ? this.wait.score : 0)) this.wait = m;
    }

    step(dt) {
      if (this.closed) return;
      this.clock += dt;
      if (this.clock >= this.next) { this.next = this.clock + EVERY; this.snap(); }
      if (this.wait && this.clock >= this.wait.at + AFTER) this.cut();
      const old = this.clock - KEEP;
      while (this.frames.length && this.frames[0].at < old) this.frames.shift();
      while (this.marks.length && this.marks[0].at < old) this.marks.shift();
    }
    snap() {
      const { game, me } = this, seat = game.mySeat;
      const you = { id: 'you', name: me.name, x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, alive: me.alive, holds: me.gun ? me.gun.id : '', low: me.low || 0, skid: me.skidding > 0 ? 1 : 0, guard: Boolean(me.guard), act: me.act || null, slash: this.slash, thing: me.thing && seat ? seat.thing : undefined, jet: me.jets ? me.flying ? 2 : 1 : 0, shade: me.shade || 0, veil: me.veil > 0 ? 1 : 0, cart: me.zip && me.zip.cart ? 1 : 0, rot: me.rot, big: me.big, ...this.face() };
      const f = { at: this.clock, time: game.time, phase: game.phase, me: you, foes: game.foes.filter((q) => !q.dead).map((q) => [q, { ...q }]), pals: game.players.filter((p) => p !== me).map((p) => [p, { ...p }]) };
      for (const k of LISTS) f[k] = (game[k] || []).map((q) => [q, { ...q }]);
      if (game.flags && game.flags.length) f.flags = game.flags.map((q) => ({ ...q }));
      if (game.traps && game.traps.length) f.traps = game.traps.map((q) => ({ ...q }));
      if (game.zone) f.zone = game.zoneNow();
      if (game.towers) f.lava = game.lavaNow();
      if (game.mixed) f.mixed = game.mixed;
      if (game.bomb) f.bomb = { ...game.bomb };
      if (game.night) f.night = game.night;
      if (game.kings) f.kings = [...game.kings];
      if (game.kind === 'snow') f.icies = game.seats.filter((s) => s.icy && !game.standing(s)).map((s) => ({ ...s.icy, n: s.n, side: s.side }));
      if (this.lifts.length) f.lifts = this.lifts.map((s) => [s.y0, s.y1]);
      if (game.quest) f.quest = game.quest.still();
      this.frames.push(f);
    }
    /* Keep it: from a little before the first of them until a little after the last. */
    cut() {
      const w = this.wait;
      this.wait = null;
      if (!this.frames.length) return;
      const from = Math.max(this.frames[0].at, this.fence, w.first - BEFORE, w.at - LONGEST), to = Math.min(w.at + AFTER, this.clock);
      this.best = { ...w, from, to, lifts: this.lifts, frames: this.frames.filter((f) => f.at >= from - EVERY * 1.5 && f.at <= to + EVERY), marks: this.marks.filter((m) => m.at >= from && m.at <= to) };
    }
    /* The match is over: what have we got? */
    take() {
      if (this.wait) this.cut();
      this.closed = true;
      this.frames = this.marks = [];
      const b = this.best;
      return b && b.frames.length > 8 && b.to - b.at > 0.25 ? b : null;
    }
  };

  /* ================= playing it ================= */

  CS.Reel = class Reel {
    /* game: the real one, for its walls. What this shows is a copy with the people and things of back then in it. */
    constructor(clip, game) {
      Object.assign(this, { clip, real: game, t: clip.from, n: -1, m: 0, ghosts: new Map(), cam: null });
      const g = (this.game = Object.create(game)), own = (k, value) => Object.defineProperty(g, k, { value, writable: true, configurable: true, enumerable: true });
      for (const k of ['foes', 'players', ...LISTS]) own(k, []);
      own('time', clip.frames[0].time); own('phase', 'fight'); own('reel', true);
      own('solids', (game.solids || []).map((s) => (clip.lifts.includes(s) ? this.ghost(s) : s)));
      own('flags', []); own('traps', []);
      own('standing', (seat) => { const f = seat && (seat === game.mySeat ? this.you : seat.body || seat.f); return f ? (f === this.you ? f : this.ghosts.get(f)) : null; });
      if (game.zone) own('zoneNow', () => this.zone);
      if (game.towers) own('lavaNow', () => this.lava);
      if (game.mixed) own('mixed', game.mixed);
      if (game.bomb) own('bomb', { ...game.bomb });
      if (game.exhibits) own('night', clip.frames[0].night || 0);
      if (game.kings) own('kings', [...game.kings]);
      if (game.kind === 'snow') own('icies', []);
      /* The job as it was back then: how far the bus was, which floor it was and what stood on it. */
      if (game.quest) { own('quest', Object.create(game.quest)); const { solids } = clip.frames[0].quest; if (solids) own('solids', solids); }
      this.you = this.ghost('you');
      /* How everybody looked when the tape first saw them. */
      for (const f of clip.frames) for (const l of ['foes', 'pals']) for (const [real, a] of f[l]) if (!this.ghosts.has(real)) this.ghosts.set(real, { ...a });
      this.set();
    }
    /* Stands in for somebody or something from back then. Always the same one, so that it keeps its body. */
    ghost(real) { let q = this.ghosts.get(real); if (!q) this.ghosts.set(real, (q = typeof real === 'object' ? { ...real } : {})); return q; }

    /* Slow around the moment itself. */
    rate() { const d = this.t - this.clip.at, k = d < 0 ? 1 - clamp((-d - 0.28) / 0.25, 0, 1) : 1 - clamp((d - 0.45) / 0.3, 0, 1); return lerp(1, 0.3, ease(k)); }
    get done() { return this.t >= this.clip.to; }
    get share() { return clamp((this.t - this.clip.from) / (this.clip.to - this.clip.from), 0, 1); }

    /* Further by so many seconds of back then. Returns what happened in them. */
    step(dt) {
      this.t = Math.min(this.clip.to, this.t + dt);
      const news = [], { marks } = this.clip;
      while (this.m < marks.length && marks[this.m].at <= this.t) news.push(this.told(marks[this.m++]));
      this.set();
      return news;
    }
    told({ type, d }) {
      const q = { ...d };
      if (d.foe) q.foe = this.ghost(d.foe);
      if (d.list) q.list = d.list.map((f) => this.ghost(f));
      if (type === 'kill') q.foe.fell = true;
      return { type, d: q };
    }
    set() {
      const { frames } = this.clip, g = this.game;
      let n = Math.max(0, this.n);
      while (n + 1 < frames.length && frames[n + 1].at <= this.t) n++;
      const A = frames[n], B = frames[Math.min(n + 1, frames.length - 1)], k = B === A ? 0 : clamp((this.t - A.at) / (B.at - A.at), 0, 1), fresh = n !== this.n;
      this.n = n;
      const show = (list, other) => list.map(([real, a]) => { const hit = other.find((q) => q[0] === real); return this.blend(this.ghost(real), a, hit ? hit[1] : a, k, fresh); });
      g.time = lerp(A.time, B.time, k); g.phase = A.phase;
      g.foes = show(A.foes, B.foes).filter((f) => !f.fell);
      this.blend(this.you, A.me, B.me, k, fresh);
      g.players = [this.you, ...show(A.pals, B.pals)];
      for (const l of LISTS) g[l] = show(A[l], B[l]);
      g.flags = A.flags || []; if (A.traps) g.traps = A.traps;
      if (A.lava) this.lava = { ...A.lava, y: lerp(A.lava.y, B.lava.y, k) };
      if (A.mixed) g.mixed = A.mixed;
      if (A.night) g.night = lerp(A.night, B.night || A.night, k);
      if (A.bomb) g.bomb = A.bomb;
      if (A.kings) g.kings = A.kings;
      if (A.icies) g.icies = A.icies;
      if (A.quest) { for (const x in A.quest) Object.defineProperty(g.quest, x, { value: A.quest[x], writable: true, configurable: true, enumerable: true }); if (A.quest.d !== undefined) { g.quest.d = lerp(A.quest.d, B.quest.d, k); g.quest.at = CS.BUS.pose(g.quest.d); } }
      if (A.zone) this.zone = { ...A.zone, r: lerp(A.zone.r, B.zone.r, k) };
      if (A.lifts) this.clip.lifts.forEach((s, i) => { const q = this.ghost(s); q.y0 = lerp(A.lifts[i][0], B.lifts[i][0], k); q.y1 = lerp(A.lifts[i][1], B.lifts[i][1], k); });
    }
    blend(q, a, b, k, fresh) {
      if (fresh) { Object.assign(q, a); for (const x of ['stepN', 'moan', 'seenHurt', 'showing']) delete q[x]; q.me = false; }
      /* Somebody who was put somewhere else does not fly there. */
      const jump = Math.hypot((b.x || 0) - (a.x || 0), (b.z || 0) - (a.z || 0)) > 2.5;
      for (const x of SMOOTH) if (typeof a[x] === 'number' && typeof b[x] === 'number') q[x] = jump || (x === 't' && a.state !== b.state) ? a[x] : lerp(a[x], b[x], k);
      if (typeof a.yaw === 'number') q.yaw = jump ? a.yaw : a.yaw + turn(b.yaw - a.yaw) * k;
      return q;
    }

    /* Where the camera is: first it looks you in the face, then it goes round you, and when it counts it is behind
       your shoulder with the other one in view. Walls push it closer. dt: seconds that really pass, wide: how wide
       the picture is for its height.                                                                                  */
    look(dt, wide = 1.7) {
      const { you, clip, t } = this, foe = this.ghosts.get(clip.foe) || { x: you.x, z: you.z - 1 }, dx = foe.x - you.x, dz = foe.z - you.z, off = Math.hypot(dx, dz), aim = off > 0.6 ? Math.atan2(-dx, -dz) : you.yaw;
      const lead = Math.max(0.5, clip.at - 0.55 - clip.from), round = 1 - ease(clamp((t - clip.from) / lead, 0, 1)), low = 0.6 * (you.low || 0);
      const c = this.cam || (this.cam = { aim, x: you.x, y: you.y, z: you.z, far: 9, side: 1, want: 1, next: 0 }), soft = (v) => 1 - Math.exp(-v * dt);
      c.aim += turn(aim - c.aim) * soft(6); c.x = lerp(c.x, you.x, soft(16)); c.y = lerp(c.y, you.y, soft(9)); c.z = lerp(c.z, you.z, soft(16));
      /* Something in the way of the other one: look past your other shoulder. */
      const fy = (foe.kind === 'drone' ? foe.y : foe.up || 0) + (CS.ENEMIES[clip.foe.kind] || { height: 1.8 }).height * 0.7;
      if (t < clip.at && t >= c.next && off > 1.5) {
        c.next = t + 0.25;
        const free = (n) => { const o = [you.x + Math.sin(c.aim) * 2.6 + Math.cos(c.aim) * 0.85 * n, you.y + 1.9, you.z + Math.cos(c.aim) * 2.6 - Math.sin(c.aim) * 0.85 * n], d = [foe.x - o[0], fy - o[1], foe.z - o[2]], l = Math.hypot(...d) || 1, hit = this.game.roomFor(o, d.map((q) => q / l), l - 0.4); return !(hit && hit.solid); };
        if (!free(c.want) && free(-c.want)) { c.want = -c.want; if (round > 0.6) c.side = c.want; }
      }
      c.side = lerp(c.side, c.want, soft(4));
      const way = c.aim + 2.15 * round * c.want + 0.12 * Math.max(0, t - clip.at), s = Math.sin(way), k = Math.cos(way), side = 0.85 * clamp(wide / 1.5, 0.45, 1) * c.side * (1 - round), back = lerp(2.9, 2.5, round), hy = c.y + 1.5 - low;
      const d = [s * back + k * side, lerp(0.42, 0.1, round), k * back - s * side], len = Math.hypot(...d), u = d.map((q) => q / len), wall = this.game.roomFor([c.x, hy, c.z], u, len + 0.3), half = this.real.half && !this.game.fold ? this.real.half + 0.4 : 99;
      let far = wall && wall.solid ? Math.max(0.7, wall.t - 0.3) : len;
      for (const [p, q] of [[c.x, u[0]], [c.z, u[2]]]) if (Math.abs(p + q * far) > half && Math.abs(q) > 1e-3) far = Math.max(0.7, Math.min(far, (Math.sign(q) * half - p) / q));
      c.far = far < c.far ? far : lerp(c.far, far, soft(4));
      const eye = [c.x + u[0] * c.far, Math.max(0.35, hy + u[1] * c.far), c.z + u[2] * c.far];
      /* From your own middle towards the other one, but never so far that you leave the picture. */
      const w = (1 - round) * 0.55, m = Math.min(1, 9 / Math.max(off, 0.1));
      const at = [c.x + dx * m * w, lerp(hy - 0.35, lerp(hy, fy, m), w), c.z + dz * m * w], v = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
      /* Closer for somebody far away. */
      return { eye, zoom: lerp(1, clamp(off / 6.5, 1, 2.3), ease(clamp((t - clip.at + 0.9) / 0.7, 0, 1))), yaw: Math.atan2(-v[0], -v[2]), pitch: Math.atan2(v[1], Math.hypot(v[0], v[2])) };
    }
  };

  /* ================= on the screen ================= */

  const $ = (id) => document.getElementById(id);

  (CS.ADDONS = CS.ADDONS || []).push({
    /* A new match: a new tape. Not on the range, not while a map is tried out, and not with your real room behind it. */
    newTape() {
      const { game, me, opt, view } = this;
      this.tape = opt.mode === 'range' || opt.testing || view.world.real ? null : new CS.Tape(game, me, () => ({ look: this.view.myLook, hat: this.view.hat, pack: this.view.pack, charm: this.view.charm, step: this.view.stepOn, mark: (this.marks || {})[me.gun.id] || 0 }));
      this.clip = null;
    },
    tapeStep(dt) { const { tape } = this; if (!tape || tape.closed) return; tape.mood = this.view.world.mood; tape.step(dt); },
    /* The match is over: first your best moment, then how it ended. */
    replay(then) {
      if (this.overlay || document.hidden || !this.view) { if (this.tape && !this.clip) this.clip = this.tape.take(); then(); return; }
      if (this.tape) this.clip = this.tape.take();
      if (!this.clip || !this.set.replay) { then(); return; }
      this.roll(then);
    },
    rollAgain() { if (this.clip && this.overlay === 'over' && !this.reel) this.roll(() => { this.cover('over'); this.menu.show('over'); }); },
    roll(then) {
      const { clip, view, game } = this, reel = new CS.Reel(clip, game);
      this.cover('replay');
      Object.assign(this, { reel, reelThen: then, reelView: view, reelAt: performance.now(), reelMood: view.world.mood });
      view.sweep(); view.empty();
      view.zoom = 1; view.rush = view.stage = view.watchK = view.fall = 0;
      view.game = view.staged = reel.game;
      for (const s of game.solids) if (s.blast && clip.marks.some((m) => m.type === 'barrel' && m.d.solid === s)) view.world.barrel(s.prop, true);
      view.world.cracks(game, (s) => s.gone && !clip.marks.some((m) => m.type === 'breach' && m.d.solid === s));
      if (clip.mood && clip.mood !== view.world.mood) view.world.setMood(clip.mood, true);
      this.hud.tips = []; $('pain').style.opacity = 0;
      document.body.classList.add('replaying');
      $('replayline').textContent = clip.line[0].toUpperCase() + clip.line.slice(1);
      $('replay').hidden = false;
      $('replayskip').focus({ preventScroll: true });
      this.sound.play('swish', { vol: 0.5, rate: 0.6 });
    },
    reelStep(dt) {
      const { reel, view } = this;
      const own = dt * reel.rate(), news = reel.step(own), c = reel.look(dt, view.camera.aspect);
      view.eye.set(...c.eye); view.zoom = c.zoom;
      view.camera.position.copy(view.eye); view.camera.rotation.set(c.pitch, c.yaw, 0);
      this.sound.ear = { x: c.eye[0], z: c.eye[2], yaw: c.yaw };
      for (const { type, d } of news) if (type === 'mine') view.shotAgain(d); else if (view['on_' + type]) view['on_' + type](d);
      view.update(own, null, {});
      view.render(false);
      $('replaytime').style.transform = `scaleX(${reel.share})`;
      const more = this.filmStep(dt);
      if (reel.done && !more) this.reelDone();
    },
    /* A finger that was still shooting does not skip it. */
    reelSkip() { if (this.reel && performance.now() - this.reelAt > 700) this.reelDone(); },
    reelDone() { const then = this.reelThen, { film } = this; this.film = null; this.reelOff(); this.film = film; if (then) then(); },
    /* Everything back to how it is now. Something else may have taken over in between. */
    reelOff() {
      const { reel, reelView: view, game } = this;
      if (this.film) this.filmStop();
      if (this.photo) this.photoOff();
      if (!reel) return;
      this.reel = this.reelThen = this.reelView = null;
      document.body.classList.remove('replaying');
      $('replay').hidden = true;
      if (this.view !== view || view.game !== reel.game) return;
      view.sweep(); view.empty();
      view.game = view.staged = reel.real;
      if (game !== reel.real) return;
      for (const s of game.solids) if (s.blast) view.world.barrel(s.prop, !s.gone);
      view.world.cracks(game);
      if (this.reelMood && this.reelMood !== view.world.mood) view.world.setMood(this.reelMood, true);
    },
  });

  /* Only where there is a screen: the tests do without. */
  if (CS.View) Object.assign(CS.View.prototype, {
    /* Everybody's body goes back on the shelf. */
    empty() { for (const [, q] of this.peers) this.store(q.body); this.peers.clear(); for (const [, b] of this.bodies) this.store(b); this.bodies.clear(); this.lying(false); if (this.actor) { this.store(this.actor); this.actor = null; } },
    /* Your own shots, seen from outside. */
    shotAgain({ weapon, quiet, from, lines }) {
      const def = CS.WEAPONS[weapon], bolt = weapon === 'crossbow' || weapon === 'bow', zap = weapon === 'raygun' || weapon === 'rail';
      this.on_foeshot({ foe: null, from, to: lines[0].end, hit: true, weapon, quiet: quiet || def.quiet });
      if (def.cone) return;
      lines.forEach((l, i) => { if (i && !zap) this.fx.tracer(from, l.end, bolt ? [0.9, 0.86, 0.74] : [2.6, 1.3, 0.6], 0.014, 0.4); if (!l.hit && l.wall) this.fx.impact(l.end, l.wall); });
    },
  });
})();
