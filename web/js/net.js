/* Camera Shooter - playing together.
   Each phone keeps telling the others one small message about itself, about 12 times a second.
   One phone, the host, also runs the enemies and describes them. If it leaves, another takes over.
   Every phone owns its own health: it alone decides whether a blow landed on its player.
   Whatever arrives from other people is checked here before the game uses it.                     */
(function () {
  const CS = window.CS, { clamp, damp, wrap } = CS;
  const STATES = ['rise', 'move', 'attack', 'throw', 'roar', 'stun', 'charge'], PHASES = ['rest', 'fight', 'over'], DROPS = ['health', 'ammo', 'utility', 'rocket'], THROWN = [undefined, 'fire', 'ice'], LOOKS = 14, PARTS = ['body', 'head', 'eye', 'core', 'legs', 'arm', 'rotor', 'blast'];
  const BEAT = 1 / 12, QUIET = 4, GRACE = 5, KEEP = 2.5, GLIMPSE = 0.6;
  const num = (v, lo, hi, or = 0) => { v = +v; return Number.isFinite(v) ? clamp(v, lo, hi) : or; };
  const int = (v, lo, hi, or = 0) => Math.round(num(v, lo, hi, or));
  const cm = (v) => Math.round(v * 100), placeOf = (CS.placeOf = (n) => (n === undefined ? 'arena' : typeof n === 'number' ? CS.PLACES[n] : undefined)), list = (v, most) => (Array.isArray(v) ? v.slice(0, most) : []);

  CS.Net = class Net {
    constructor(app) {
      this.app = app;
      this.link = null;
      this.people = new Map();
      this.born = Date.now();
      this.tick = 0;
      this.seq = 0;
      this.out = [];
      this.time = 0;
      this.sentAt = -9;
      this.mode = null;
      this.sent = null;
      this.answer = null;
      this.done = new Set();
      this.past = new Map();
      this.bytes = { out: 0, in: 0, since: 0 };
    }
    get ready() { return Boolean(this.link && this.link.ready); }
    get myId() { return this.link && this.link.id; }

    use(link) { this.link = link; this.people.clear(); this.last = ''; this.app.menu.people(); }

    /* ---------- starting and stopping ---------- */
    /* Join the game that is on in this room, or open one. */
    together() {
      const host = this.host('coop');
      if (host) return { gid: host.raw.g, guest: true, level: int((host.raw.w || [])[5], 0, 2, 1), world: placeOf(host.raw.o) };
      return { gid: Math.random().toString(36).slice(2, 10), guest: false, world: this.app.place };
    }
    enter(game, opt) {
      this.game = game;
      this.mode = opt.net;
      this.gid = opt.gid;
      this.rival = opt.rival || null;
      this.epoch = opt.guest ? 0 : 1;
      this.began = this.time;
      this.heardHost = this.time;
      this.out = [];
      this.tomb = new Map();
      this.took = new Map();
      this.burstAt = new Map();
      this.claims = new Map();
      this.dealt = 0;
      this.felt = 0;
      this.mask = 0;
      this.acked = 0;
      game.host = !opt.guest;
      for (const p of this.people.values()) p.inGame = false;
      game.on((type, d) => { if (this.game === game) this.local(type, d); });
      this.sentAt = -9;
    }
    leave() { this.mode = this.game = this.rival = null; this.out = []; this.last = ''; this.sentAt = -9; }

    host(mode, gid) {
      let best = null;
      for (const p of this.people.values()) if (p.raw && p.raw.s === mode && p.raw.h && placeOf(p.raw.o) && (!gid || p.raw.g === gid) && this.time - p.seen < QUIET && (!best || p.raw.h > best.raw.h || (p.raw.h === best.raw.h && p.id < best.id))) best = p;
      return best;
    }

    /* ---------- challenges ---------- */
    challenge(id, world = this.app.place) { this.sent = { to: id, id: Math.random().toString(36).slice(2, 10), at: this.time, world }; this.sentAt = -9; }
    reply(ask, yes) {
      this.done.add(ask.id);
      this.answer = { id: ask.id, yes: yes ? 1 : 0, at: this.time, world: ask.world, rounds: ask.rounds };
      this.asking = null;
      this.sentAt = -9;
      if (yes) this.app.duel({ rival: ask.from, gid: ask.id, side: 1, world: ask.world, rounds: ask.rounds });
    }

    /* ---------- what happens on this phone ---------- */
    say(life, ...what) { this.out.push({ t: this.time, life, d: [++this.seq, ...what] }); if (this.out.length > 90) this.out.shift(); }
    local(type, d) {
      const me = this.app.me, coop = this.mode === 'coop';
      /* Damage is counted round by round, so a late message never hurts anybody in the next one. */
      if (type === 'fresh') { this.dealt = this.felt = 0; this.out = this.out.filter((e) => e.d[1] !== 'g'); }
      if (type === 'round' && d.how === 'lost') this.mask |= 1 << d.round;
      if (type === 'spawn' && d.foe.id === 'rival') this.foe = d.foe;
      if (type === 'claim') {
        if (!coop) { if (d.foe.id === 'rival' && d.info.weapon !== 'barrel') this.dealt += d.dmg; return; }
        /* Many bullets into the same enemy travel as one claim. */
        const dir = d.info.dir || [0, 0, 0], part = Math.max(0, PARTS.indexOf(d.info.part));
        let o = null;
        for (let i = this.out.length - 1; i >= 0 && this.out[i].d[0] > this.flown; i--) if (this.out[i].d[1] === 'h' && this.out[i].d[2] === d.foe.id) { o = this.out[i]; break; }
        if (o) { o.d[3] += d.dmg; o.d[4] = part; } else this.say(KEEP, 'h', d.foe.id, d.dmg, part, cm(dir[0]), cm(dir[2]));
        const c = this.claims.get(d.foe.id) || [];
        c.push({ seq: o ? o.d[0] : this.seq, dmg: d.dmg });
        this.claims.set(d.foe.id, c);
      }
      if (type === 'kill' && coop && !this.game.host) this.tomb.set(d.foe.id, this.time);
      /* Very fast guns: every second bullet is enough to see. */
      if (type === 'shot' && me && d.by === me.id && (CS.WEAPONS[d.weapon].rate > 0.075 || (this.odd = !this.odd))) { const e = d.lines[0].end; this.say(GLIMPSE, 's', CS.WEAPON_IDS.indexOf(d.weapon), cm(e[0]), cm(e[1]), cm(e[2]), d.lines[0].hit ? 1 : 0); }
      if (type === 'slash' && me && d.by === me.id) this.say(GLIMPSE, 'w');
      if (type === 'throw' && me && d.by === me.id) { const n = d.nade; this.say(KEEP, 'g', cm(n.x), cm(n.y), cm(n.z), cm(n.vx), cm(n.vy), cm(n.vz), cm(n.fuse), cm(n.radius), Math.max(0, THROWN.indexOf(n.kind))); }
      if (type === 'laid') { const m = d.mine; this.say(KEEP, 'm', m.id, cm(m.x), cm(m.y), cm(m.z)); }
      if (type === 'minegone' && !d.mine.remote) { const m = d.mine; this.say(KEEP, 'n', m.id, cm(m.x), cm(m.y), cm(m.z), cm(m.radius)); }
      if (type === 'launch' && me && d.by === me.id) { const r = d.rocket; this.say(KEEP, 'r', cm(r.x), cm(r.y), cm(r.z), cm(r.vx), cm(r.vy), cm(r.vz), cm(r.radius), r.weapon === 'flare' ? 1 : 0); }
      if (type === 'jump' && me) this.say(GLIMPSE, 'j');
      if (type === 'barrel' && d.mine) { this.say(KEEP, 'x', d.solid.id); this.burstAt.set(d.solid.id, this.time); }
      if (type === 'take' && d.mine) { this.say(KEEP, 't', d.drop.id); this.took.set(d.drop.id, this.time); }
      if (type === 'bolt' && d.fresh && this.game.host) { const b = d.bolt; this.say(KEEP, 'b', b.kind === 'rock' ? 1 : 0, cm(b.x), cm(b.y), cm(b.z), cm(b.vx), cm(b.vy), cm(b.vz), b.dmg); }
    }

    /* ---------- telling ---------- */
    describe() {
      const app = this.app, me = app.me, game = this.game;
      const s = { v: 2, n: app.name, k: app.set.look, j: this.born, s: this.mode || 'menu' };
      /* Which map: `o` is its place in CS.PLACES, left out for the first one. A duel uses the map
         the answer names, so someone whose app only knows the first map is never sent elsewhere. */
      const o = (world) => { const n = CS.PLACES.indexOf(world); return n > 0 ? { o: n } : {}; };
      /* `r` is how many rounds. An app from before there were rounds says nothing about them, so a duel with it is one round. */
      if (this.sent) s.c = { to: this.sent.to, id: this.sent.id, r: CS.DUEL_ROUNDS, ...o(this.sent.world) };
      if (this.answer) s.a = { id: this.answer.id, yes: this.answer.yes, ...(this.answer.rounds > 1 ? { r: this.answer.rounds } : {}), ...o(this.answer.world) };
      if (!this.mode && app.playing) s.s = 'solo';
      if (!this.mode || !me || !game) return s;
      s.g = this.gid;
      /* Apps from before there were two maps do not know the word coop2, so they keep out. */
      if (this.mode === 'coop' && game.world !== 'arena') { s.s = 'coop2'; Object.assign(s, o(game.world)); }
      s.p = [cm(me.x), cm(me.z), Math.round(me.yaw * 1000), Math.round(me.pitch * 1000), Math.ceil(me.hp), me.maxHp, me.alive ? 1 : 0, CS.WEAPON_IDS.indexOf(me.gun.id), me.score, cm(me.y), me.guard ? 1 : 0, me.skidding > 0 ? 1 : 0];
      this.out = this.out.filter((e) => this.time - e.t < e.life && !(e.d[1] === 'h' && e.d[0] <= this.acked));
      if (this.out.length) s.e = this.out.map((e) => e.d);
      if (this.mode === 'duel') { s.m = Math.round(this.dealt); if (game.rounds > 1) s.r = [game.round, this.mask]; return s; }
      if (!game.host) return s;
      s.h = this.epoch;
      /* This host knows ice. One from before 2.5 does not, and its enemies would just walk on. */
      s.q = 1;
      let mask = 0, bit = 0;
      for (const q of game.solids) if (q.blast) { if (!q.gone) mask |= 1 << bit; bit++; }
      s.w = [game.wave, PHASES.indexOf(game.phase), Math.round(game.clock * 10), game.left, mask, game.level];
      s.f = game.foes.filter((f) => !f.dead).slice(0, 30).map((f) => { const a = [f.id, CS.ENEMY_IDS.indexOf(f.kind), cm(f.x), cm(f.z), Math.round(wrap(f.yaw) * 100), Math.ceil(f.hp), f.max, STATES.indexOf(f.state), cm(f.t), f.n, f.look]; if (f.fly) a.push(cm(f.fly)); else if (f.up > 0.02) a.push(cm(f.up)); return a; });
      if (game.drops.length) s.d = game.drops.slice(0, 12).map((d) => [d.id, DROPS.indexOf(d.type), cm(d.x), cm(d.z), Math.round(Math.min(d.life, 25))]);
      const heard = {};
      for (const p of this.people.values()) if (p.inGame) heard[p.id] = p.seq;
      s.k = heard;
      return s;
    }
    send() {
      const s = this.describe(), body = JSON.stringify(s), busy = Boolean(this.mode);
      if (!busy && body === this.last && this.time - this.sentAt < 2.5) return;
      this.last = body;
      this.sentAt = this.time;
      this.flown = this.seq;
      s.i = ++this.tick;
      if (body.length > 3600 && s.e) s.e = s.e.filter((e) => e[1] !== 's' && e[1] !== 'w');
      this.bytes.out += body.length;
      this.link.send(s);
    }

    /* ---------- every frame ---------- */
    update(dt) {
      this.time += dt;
      if (!this.ready) return;
      this.hearAll();
      if (this.sent && this.time - this.sent.at > 45) { this.sent = null; this.app.menu.duelNote('No answer. Try again, or play a bot.'); }
      if (this.answer && this.time - this.answer.at > 12) this.answer = null;
      if (this.mode === 'coop') this.stepCoop(dt);
      if (this.mode === 'duel') this.stepDuel();
      this.glide(dt);
      if (this.time - this.sentAt >= (this.mode ? BEAT : 0.25)) this.send();
    }

    hearAll() {
      const here = new Set();
      let changed = false;
      for (const q of this.link.peers()) {
        if (q.id === this.myId || !q.state || typeof q.state !== 'object' || q.state.v !== 2) continue;
        here.add(q.id);
        let p = this.people.get(q.id);
        if (!p) { const past = this.past.get(q.id); p = { id: q.id, seen: this.time, seq: past && past.j === q.state.j ? past.seq : 0, since: this.time }; this.people.set(q.id, p); changed = true; }
        const s = q.state.s === 'coop2' ? { ...q.state, s: 'coop' } : q.state;
        if (p.raw && s.i === p.raw.i && s.j === p.raw.j) continue;
        if (p.raw && p.raw.j !== s.j) p.seq = 0;
        const was = p.raw ? p.raw.s + p.name + ((p.raw.w || [])[0] || 0) : '';
        p.raw = s;
        p.seen = this.time;
        p.name = q.name || CS.cleanName(s.n);
        p.look = int(s.k, 0, LOOKS - 1);
        if (was !== s.s + p.name + ((s.w || [])[0] || 0)) changed = true;
        this.hear(p, s);
      }
      for (const [id, p] of this.people) {
        if (here.has(id) ? this.time - p.seen <= 9 : p.inGame && this.time - p.seen < GRACE) continue;
        /* What they already told us must not count twice if they come back. */
        if (p.raw) this.past.set(id, { j: p.raw.j, seq: p.seq });
        if (p.inGame) this.gone(p);
        this.people.delete(id); changed = true; if (this.asking && this.asking.from === id) { this.asking = null; this.app.menu.asked(null); }
      }
      if (changed) this.app.menu.people();
    }

    hear(p, s) {
      /* Challenges and answers. */
      const c = s.c;
      if (c && c.to === this.myId && typeof c.id === 'string' && c.id.length < 20 && !this.done.has(c.id)) { if ((!this.mode || this.app.ended) && (!this.asking || this.asking.id !== c.id)) { this.asking = { from: p.id, id: c.id, name: p.name, world: placeOf(c.o) || 'arena', rounds: c.r === CS.DUEL_ROUNDS ? c.r : 1 }; this.app.menu.asked(this.asking); } } else if (this.asking && this.asking.from === p.id && (!c || c.id !== this.asking.id)) { this.asking = null; this.app.menu.asked(null); }
      if (this.sent && s.a && s.a.id === this.sent.id) { const id = this.sent.id; this.sent = null; if (s.a.yes) this.app.duel({ rival: p.id, gid: id, side: 0, world: placeOf(s.a.o) || 'arena', rounds: s.a.r === CS.DUEL_ROUNDS ? s.a.r : 1 }); else this.app.menu.duelNote(p.name + ' said not now.'); }

      if (!this.mode || s.g !== this.gid || s.s !== this.mode || (this.mode === 'duel' && p.id !== this.rival)) { if (p.inGame) this.gone(p); return; }
      const v = list(s.p, 12), half = this.game.half || 60;
      p.at = { x: num(v[0] / 100, -half, half), y: num(v[9] / 100, 0, 12), z: num(v[1] / 100, -half, half), yaw: num(v[2] / 1000, -7, 7), pitch: num(v[3] / 1000, -1.5, 1.5) };
      p.hp = num(v[4], 0, 400); p.maxHp = num(v[5], 1, 400, 100); p.alive = Boolean(v[6]); p.weapon = CS.WEAPON_IDS[int(v[7], 0, CS.WEAPON_IDS.length - 1)]; p.score = num(v[8], 0, 1e7); p.guard = Boolean(v[10]); p.low = Boolean(v[11]);
      if (!p.inGame) this.arrive(p);
      for (const e of list(s.e, 60)) if (Array.isArray(e) && Number.isInteger(e[0]) && e[0] > p.seq) { p.seq = e[0]; this.event(p, e); }
      if (this.mode === 'coop' && !this.game.host && p === this.host('coop', this.gid)) { this.heardHost = this.time; this.picture(s); }
      if (this.mode === 'duel') {
        const game = this.game, many = game.rounds > 1, r = many ? list(s.r, 2) : [1, 0], f = this.foe;
        p.round = int(r[0], 1, 99, 1); p.mask = int(r[1], 0, 1 << 20);
        /* Only blows from the round you are both in, and only once it has started here. */
        const all = num(s.m, 0, 1e5), more = Math.min(400, all - this.felt), same = p.round === game.round;
        if (more > 0 && same && game.phase === 'fight') { this.felt = all; this.app.me.hurt(more, f ? f.x : p.at.x, f ? f.z : p.at.z); }
        const down = many ? Boolean(p.mask & (1 << game.round)) : !p.alive && p.hp <= 0;
        if (f && !f.dead) {
          f.guard = p.guard;
          if (same) { f.max = p.maxHp; f.hp = Math.min(f.max, p.hp); }
          if (down && game.phase === 'fight') game.kill(f, { by: this.app.me.id, dir: [Math.sin(f.yaw + Math.PI), 0, Math.cos(f.yaw + Math.PI)] });
        }
        if (many) for (let n = 1; n <= game.rounds; n++) if (p.mask & (1 << n)) game.drawn(n);
      }
    }

    arrive(p) {
      p.inGame = true;
      const game = this.game;
      if (this.mode === 'duel') {
        this.foe = game.foes.find((f) => f.id === 'rival') || (game.phase === 'over' ? this.foe : game.spawn('human', { x: p.at.x, z: p.at.z }, { id: 'rival', remote: true, look: p.look, name: p.name, hp: p.hp, max: p.maxHp }));
        return;
      }
      p.body = { id: p.id, me: false, name: p.name, look: p.look, x: p.at.x, y: p.at.y, z: p.at.z, yaw: p.at.yaw, pitch: 0, hp: p.hp, maxHp: p.maxHp, alive: p.alive };
      game.players.push(p.body);
      this.app.joined(p.name);
    }
    gone(p) {
      p.inGame = false;
      if (!p.body || !this.game) return;
      this.game.players = this.game.players.filter((q) => q !== p.body);
      p.body = null;
      this.app.left(p.name);
    }

    /* Something a friend did. */
    event(p, e) {
      const game = this.game, view = this.app.view, a = e.slice(2).map((v) => num(v, -1e6, 1e6));
      const at = p.body || this.foe || p.at;
      switch (e[1]) {
        case 'h': {
          if (!game.host) break;
          const f = game.foes.find((q) => q.id === a[0] && !q.dead);
          if (f) game.hurtFoe(f, clamp(a[1], 1, 2500), { by: p.id, part: PARTS[int(a[2], 0, 7)], at: [f.x, f.y + CS.ENEMIES[f.kind].height * 0.6, f.z], dir: [a[3] / 100, 0, a[4] / 100] });
          break;
        }
        case 's': {
          const id = CS.WEAPON_IDS[int(a[0], 0, CS.WEAPON_IDS.length - 1)], yaw = at.yaw + (this.mode === 'duel' ? Math.PI : 0), from = [at.x - Math.sin(yaw) * 0.55, (at.y || 0) + 1.4, at.z - Math.cos(yaw) * 0.55];
          game.emit('foeshot', { foe: this.foe, from, to: [a[1] / 100, a[2] / 100, a[3] / 100], hit: Boolean(a[4]), weapon: id, friend: this.mode === 'coop' });
          break;
        }
        case 'w': view.sound.play('swish', { x: at.x, z: at.z, vol: 0.7 }); break;
        case 'g': { const n = { x: a[0] / 100, y: a[1] / 100, z: a[2] / 100, vx: a[3] / 100, vy: a[4] / 100, vz: a[5] / 100, fuse: clamp(a[6] / 100, 0.05, 2), radius: clamp(a[7] / 100, 1, 8), kind: THROWN[int(a[8], 0, 2)], dmg: 0, spin: 0, mine: false }; if (game.nades.length < 12) game.nades.push(n); game.emit('throw', { nade: n, by: p.id }); break; }
        case 'r': { const weapon = a[7] ? 'flare' : 'rocket'; if ((this.mode === 'coop' || a[7]) && game.rockets.length < 8) game.addRocket([a[0] / 100, a[1] / 100, a[2] / 100], [a[3], a[4], a[5]].map((q) => clamp(q / 100 / CS.WEAPONS[weapon].launch, -1, 1)), { mine: false, by: p.id, weapon, dmg: 0, radius: clamp(a[6] / 100, 1, 9) }); break; }
        case 'm': if (this.mode === 'coop') game.addMine(a[1] / 100, a[3] / 100, a[2] / 100, { id: p.id + a[0], by: p.id, remote: true }); break;
        case 'n': { const m = game.mines.find((q) => q.id === p.id + a[0]); if (m) m.gone = true; if (this.mode === 'coop') game.blast(a[1] / 100, a[2] / 100 + 0.2, a[3] / 100, clamp(a[4] / 100, 1, 8), 0, null); break; }
        case 'j': view.sound.play('hop', { x: at.x, z: at.z, vol: 0.5 }); break;
        case 'x': { const s = game.solids[int(a[0], 0, 999)]; if (s && s.blast && !s.gone) { this.burstAt.set(s.id, this.time); game.burst(s, null); } break; }
        case 't': { const d = game.drops.find((q) => q.id === a[0]); this.took.set(a[0], this.time); if (d) { d.life = 0; game.emit('take', { drop: d, mine: false }); } break; }
        case 'b': if (!game.host && game.bolts.length < 40) game.addBolt({ id: 'n' + e[0], kind: a[0] ? 'rock' : 'plasma', x: a[1] / 100, y: a[2] / 100, z: a[3] / 100, vx: clamp(a[4] / 100, -30, 30), vy: clamp(a[5] / 100, -30, 30), vz: clamp(a[6] / 100, -30, 30), dmg: clamp(a[7], 1, 60) }, false); break;
        default:
      }
    }

    /* A guest copies the host's picture of the enemies. */
    picture(s) {
      const game = this.game;
      game.chills = Boolean(s.q);
      const w = list(s.w, 6), wave = int(w[0], 0, 999), phase = PHASES[int(w[1], 0, 2)], heard = num((s.k || {})[this.myId], 0, 1e9), seen = new Set();
      this.acked = heard;
      if (game.phase !== 'over') {
        if (phase === 'fight' && (game.phase !== 'fight' || game.wave !== wave)) { game.wave = wave; game.phase = 'fight'; game.emit('wave', { wave, boss: wave % 5 === 0 }); } else if (phase === 'rest' && game.phase === 'fight') { game.phase = 'rest'; game.emit('cleared', { wave }); }
        if (phase !== 'over') { game.wave = wave; game.clock = num(w[2] / 10, 0, 60); game.left = int(w[3], 0, 200); }
      }
      for (const a of list(s.f, 40)) {
        if (!Array.isArray(a)) continue;
        const id = int(a[0], 0, 1e9), kind = CS.ENEMY_IDS[int(a[1], 0, CS.ENEMY_IDS.length - 1)], x = num(a[2] / 100, -60, 60), z = num(a[3] / 100, -60, 60), yaw = num(a[4] / 100, -7, 7), state = STATES[int(a[7], 0, 6, 1)], t = num(a[8] / 100, 0, 60), n = int(a[9], 0, 100);
        seen.add(id);
        if (this.tomb.has(id)) { if (this.time - this.tomb.get(id) < 3) continue; this.tomb.delete(id); }
        let f = game.foes.find((q) => q.id === id);
        if (!f) { if (kind === 'human') continue; f = game.spawn(kind, { x, z }, { id, look: int(a[10], 0, 999), yaw, quiet: state !== 'rise' }); f.state = state; f.t = t; f.n = n; if (state !== 'rise') f.done = true; }
        f.tx = x; f.tz = z; f.tyaw = yaw;
        if (CS.ENEMIES[kind].flies) { if (a[11] !== undefined) f.tfly = num(a[11] / 100, 0, 12); } else f.tup = num(a[11] / 100, 0, 12);
        f.max = num(a[6], 1, 1e5, 100);
        const mine = (this.claims.get(id) || []).filter((c) => c.seq > heard);
        if (mine.length) this.claims.set(id, mine); else this.claims.delete(id);
        f.hp = Math.max(1, num(a[5], 0, 1e5) - mine.reduce((k, c) => k + c.dmg, 0));
        if (f.state !== state || f.n !== n) { if (!(f.state === 'move' && state === 'rise')) { game.setState(f, state); f.n = n; f.t = t; } }
      }
      for (const f of game.foes) if (!f.dead && !seen.has(f.id)) game.kill(f, { dir: [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)] });
      const have = new Set();
      for (const a of list(s.d, 20)) {
        if (!Array.isArray(a)) continue;
        const id = int(a[0], 0, 1e9);
        have.add(id);
        if (this.took.has(id) || game.drops.some((d) => d.id === id)) continue;
        game.addDrop({ id, type: DROPS[int(a[1], 0, DROPS.length - 1)], x: num(a[2] / 100, -60, 60), z: num(a[3] / 100, -60, 60) });
        if (a[1] !== 3) game.drops[game.drops.length - 1].life = num(a[4], 1, 25, 20);
      }
      for (const d of game.drops) if (!have.has(d.id)) d.life = Math.min(d.life, 0.01);
      let bit = 0, back = false;
      const mask = int(w[4], 0, 1 << 30);
      for (const q of game.solids) if (q.blast) {
        const there = Boolean(mask & (1 << bit++));
        if (there && q.gone && this.time - (this.burstAt.get(q.id) || -9) > 3) { q.gone = false; q.hp = q.full; back = true; game.emit('restock', { solid: q }); }
        if (!there && !q.gone && this.time - this.began < 2) { q.gone = true; back = true; game.emit('barrel', { solid: q, mine: false }); }
      }
      if (back) game.grid.rebuild(game.solids);
    }

    stepCoop() {
      const game = this.game, boss = this.host('coop', this.gid);
      if (game.host) {
        /* Two hosts for one game: the one who took over last keeps it. */
        if (boss && (boss.raw.h > this.epoch || (boss.raw.h === this.epoch && boss.id < this.myId))) { game.host = false; this.epoch = 0; this.heardHost = this.time; return; }
        /* Two people pressed the button at the same moment: the second one moves over. */
        if (this.time - this.began < 3 && ![...this.people.values()].some((p) => p.inGame)) { const other = this.host('coop'); if (other && other.raw.g !== this.gid && other.id < this.myId) this.app.together(); }
        return;
      }
      if (boss) { this.heardHost = this.time; this.lastEpoch = boss.raw.h; return; }
      if (this.time - this.heardHost < 3) return;
      const rest = [...this.people.values()].filter((p) => p.inGame && this.time - p.seen < QUIET);
      const first = rest.every((p) => p.raw.j > this.born || (p.raw.j === this.born && p.id > this.myId));
      if (first || this.time - this.heardHost > 7) { this.epoch = (this.lastEpoch || 1) + 1; game.becomeHost(); this.sentAt = -9; }
    }
    stepDuel() {
      const p = this.people.get(this.rival), here = p && p.inGame && this.time - p.seen < 6;
      if (this.game.phase === 'over') return;
      /* Rounds start together: whoever is ahead waits at 3 until the other is there too. */
      this.game.wait = this.game.rounds > 1 && !(here && p.round >= this.game.round);
      if (here || this.time - this.began < 7) return;
      this.app.finish({ won: true, left: true });
    }

    /* Smooth the gaps between messages. */
    glide(dt) {
      if (!this.mode) return;
      for (const p of this.people.values()) {
        if (!p.inGame) continue;
        const who = p.body || this.foe;
        if (who) { if (p.low && !who.skid) this.game.emit('foeskid', { foe: who }); who.skid = p.low ? 1 : 0; who.low = damp(who.low || 0, who.skid, 14, dt); }
        if (this.time - p.seen > 6 && p.body) { this.gone(p); continue; }
        const b = p.body, q = p.at;
        if (b) {
          const far = Math.hypot(q.x - b.x, q.z - b.z) > 4;
          b.x = far ? q.x : damp(b.x, q.x, 11, dt); b.z = far ? q.z : damp(b.z, q.z, 11, dt); b.y = damp(b.y, q.y, 14, dt);
          b.yaw += wrap(q.yaw - b.yaw) * (1 - Math.exp(-14 * dt)); b.pitch = damp(b.pitch, q.pitch, 12, dt);
          b.hp = p.hp; b.maxHp = p.maxHp; b.alive = p.alive; b.score = p.score; b.guard = p.guard; b.gun = p.weapon;
        } else if (this.foe) { this.foe.tx = q.x; this.foe.tz = q.z; this.foe.tup = q.y; this.foe.tyaw = q.yaw + Math.PI; this.foe.pitch = q.pitch; if (this.foe.state === 'rise') { this.foe.x = q.x; this.foe.z = q.z; this.foe.up = q.y; } }
      }
    }
  };
})();
