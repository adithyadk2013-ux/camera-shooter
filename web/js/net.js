/* Camera Shooter - playing together.
   Each phone keeps telling the others one small message about itself, about 12 times a second.
   One phone, the host, also runs the enemies and describes them. If it leaves, another takes over.
   Every phone owns its own health: it alone decides whether a blow landed on its player.
   Whatever arrives from other people is checked here before the game uses it.                     */
(function () {
  const CS = window.CS, { clamp, damp, wrap } = CS;
  const STATES = ['rise', 'move', 'attack', 'throw', 'roar', 'stun', 'charge'], PHASES = ['rest', 'fight', 'over'], DROPS = ['health', 'ammo', 'utility', 'rocket'], THROWN = [undefined, 'fire', 'ice', 'snow', 'rock', 'paint', 'hole', 'shell', 'jelly', 'burger', 'pizza', 'ice', 'shake'], BOLTS = ['plasma', 'rock', 'snow', 'orb', 'laser', 'spit', 'bomb', 'pie', 'meteor', 'gum', 'book', 'potion', 'ball', 'plate'], LOOKS = 14, PARTS = ['body', 'head', 'eye', 'core', 'legs', 'arm', 'rotor', 'blast'];
  /* Which version of the game somebody has, as far as it matters to others: 27 knows the enemies and the modes of version 2.7. */
  const ERA = CS.ERA, STAND_IN = { spitter: ['zombie', 27], riot: ['zombie', 27], leaper: ['runner', 27], exploder: ['runner', 28], ghost: ['zombie', 28], medic: ['zombie', 28], splitter: ['zombie', 28], mini: ['runner', 28] };
  const stand = (kind, era) => (STAND_IN[kind] && era < STAND_IN[kind][1] ? STAND_IN[kind][0] : kind);
  /* Words that keep older apps out of what they do not know. Here they mean the usual thing. */
  const ROOMS = { coop2: 'coop', rush: 'coop', base: 'coop', tower: 'coop', heist: 'coop', bus: 'coop', diner: 'coop', party: 'team', party2: 'team', party3: 'team', party4: 'team', party5: 'team' }, PLAYS = { rush: 'rush', base: 'base', tower: 'tower', heist: 'heist', bus: 'bus', diner: 'diner' };
  const BEAT = 1 / 12, QUIET = 4, GRACE = 5, KEEP = 2.5, GLIMPSE = 0.6;
  const num = (v, lo, hi, or = 0) => { v = +v; return Number.isFinite(v) ? clamp(v, lo, hi) : or; };
  const int = (v, lo, hi, or = 0) => Math.round(num(v, lo, hi, or));
  const cm = (v) => Math.round(v * 100), placeOf = (CS.placeOf = (n) => (n === undefined ? 'arena' : typeof n === 'number' ? CS.PLACES[n] : CS.isMade && CS.isMade(n) && CS.MAPS[n] ? n : undefined)), list = (v, most) => (Array.isArray(v) ? v.slice(0, most) : []);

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
      /* Looking on at somebody, and a game of your own that somebody looks at: gaze.js. */
      this.gaze = this.show = null;
      this.done = new Set();
      this.past = new Map();
      /* Everybody with an account you met since the game was opened. */
      this.met = new Set();
      this.bytes = { out: 0, in: 0, since: 0 };
    }
    get ready() { return Boolean(this.link && this.link.ready); }
    get myId() { return this.link && this.link.id; }

    /* A map that we fetched is here: whoever asked for a duel on it meant that one. */
    know(id) { const a = this.asking, p = a && this.people.get(a.from); if (p && p.raw && p.raw.c && p.raw.c.o === id) { a.world = id; this.app.menu.asked(a); } }
    use(link) { this.link = link; this.people.clear(); this.last = ''; this.app.menu.people(); }

    /* ---------- starting and stopping ---------- */
    /* Join the game that is on in this room, or open one. */
    /* play: only a game of that kind ('' for ordinary waves, 'rush' for a boss rush). Left out: whatever is on. */
    together(play) {
      const host = this.host('coop', '', play);
      if (host) return { gid: host.raw.g, guest: true, level: int((host.raw.w || [])[5], 0, 2, 1), world: CS.mapFor ? CS.mapFor(host.raw.play, placeOf(host.raw.o)) : placeOf(host.raw.o), play: host.raw.play || '' };
      return { gid: Math.random().toString(36).slice(2, 10), guest: false, world: CS.mapFor ? CS.mapFor(play, this.app.place) : this.app.place, play: play || '' };
    }
    /* The team battle that is on in this room, with what you need to know before you join it. */
    battle(gid) {
      if (!gid) {
        /* More than one: rather one with a free place. */
        const all = [...this.people.values()].filter((p) => p.raw && p.raw.s === 'team' && p.raw.h && this.host('team', p.raw.g) === p && int((p.raw.w || [])[0], 0, 2) !== 2).map((p) => this.battle(p.raw.g)).filter(Boolean);
        return all.find((b) => !b.full) || all[0] || null;
      }
      const host = this.host('team', gid);
      if (!host) return null;
      const w = list(host.raw.w, 11), size = int(w[5], 2, 4, 2), kind = CS.TEAM.kinds[int(w[4], 0, CS.TEAM.kinds.length - 1)], seats = Array.from({ length: size * 2 }, () => null);
      for (const p of this.people.values()) if (p.raw && p.raw.s === 'team' && p.raw.g === host.raw.g && this.time - p.seen < QUIET) { const n = int(p.raw.y, -1, 9, -1); if (n >= 0 && n < seats.length && !seats[n]) seats[n] = p.name; }
      /* Last one standing: whoever is out leaves no place behind. And nobody becomes the giant halfway through. */
      if (CS.TEAM.once(kind) || kind === 'own' || kind === 'giant') list(host.raw.z, 8).forEach((k, n) => { if (int(k, 0, 9) && n < seats.length && !seats[n]) seats[n] = '-'; });
      return { host, gid: host.raw.g, age: int(w[0], 0, 2) ? CS.TEAM.time[kind] - num(w[1] / 10, 0, 999) : 0, points: [int(w[2], 0, 99), int(w[3], 0, 99)], kind, size, luck: int(w[9], 0, 1e9, 1), own: kind === 'own' ? CS.ownCode(CS.ownRead(w[10])) : 0, level: int(w[6], 0, 2, 1), world: placeOf(host.raw.o), seats, full: seats.every(Boolean) };
    }
    /* The first free place, on the side you want or else on the side with fewer people. */
    freeSeat(b, side) {
      const free = (k) => { for (let n = k * b.size; n < (k + 1) * b.size; n++) if (!b.seats[n]) return n; return -1; }, many = (k) => b.seats.slice(k * b.size, (k + 1) * b.size).filter(Boolean).length;
      const first = side === 0 || side === 1 ? side : many(1) < many(0) ? 1 : 0, n = free(first);
      return n >= 0 ? n : free(1 - first);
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

    host(mode, gid, play) {
      let best = null;
      for (const p of this.people.values()) if (p.raw && p.raw.s === mode && p.raw.h && placeOf(p.raw.o) && (gid ? p.raw.g === gid : int((p.raw.w || [])[mode === 'team' ? 0 : 1], 0, 2) !== 2) && (play === undefined || (p.raw.play || '') === play) && this.time - p.seen < QUIET && (!best || p.raw.h > best.raw.h || (p.raw.h === best.raw.h && p.id < best.id))) best = p;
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
      const me = this.app.me, coop = this.mode === 'coop', team = this.mode === 'team';
      /* Damage is counted round by round, so a late message never hurts anybody in the next one. */
      if (type === 'fresh') { this.dealt = this.felt = 0; this.out = this.out.filter((e) => e.d[1] !== 'g'); }
      if (type === 'round' && d.how === 'lost') this.mask |= 1 << d.round;
      if (type === 'spawn' && d.foe.id === 'rival') this.foe = d.foe;
      if (type === 'claim') {
        if (!coop && !team) { if (d.foe.id === 'rival' && d.info.weapon !== 'barrel') this.dealt += d.dmg; return; }
        /* Many bullets into the same enemy travel as one claim. */
        const dir = d.info.dir || [0, 0, 0], part = Math.max(0, PARTS.indexOf(d.info.part)), whom = team ? d.foe.seat : d.foe.id;
        /* A red barrel hurts everybody on their own phone. */
        if (team && d.info.weapon === 'barrel' && this.game.seats[whom].who !== 'bot') return;
        let o = null;
        for (let i = this.out.length - 1; i >= 0 && this.out[i].d[0] > this.flown; i--) if (this.out[i].d[1] === 'h' && this.out[i].d[2] === whom) { o = this.out[i]; break; }
        if (o) { o.d[3] += d.dmg; o.d[4] = part; } else this.say(KEEP, 'h', whom, d.dmg, part, cm(dir[0]), cm(dir[2]));
        if (team) return;
        const c = this.claims.get(d.foe.id) || [];
        c.push({ seq: o ? o.d[0] : this.seq, dmg: d.dmg });
        this.claims.set(d.foe.id, c);
      }
      /* Team battles: who went down (everyone tells about themselves, the host about the bots), and where the bots shoot. */
      if (team && type === 'felled' && d.victim === this.game.mySeat) this.say(KEEP, 'k', d.killer ? d.killer.n : -1);
      if (team && type === 'felled' && this.game.host && d.victim.who === 'bot') this.say(KEEP, 'z', d.victim.n, d.killer ? d.killer.n : -1);
      if (team && type === 'botshot') this.say(d.target && d.target.who !== 'bot' ? KEEP : GLIMPSE, 'q', d.seat.n, cm(d.to[0]), cm(d.to[1]), cm(d.to[2]), d.hit ? 1 : 0, d.target ? d.target.n : -1, d.dmg, ...(d.blade ? [1] : d.ball ? [2] : []));
      if (type === 'kill' && coop && !this.game.host) this.tomb.set(d.foe.id, this.time);
      /* Very fast guns: every second bullet is enough to see. */
      if (type === 'shot' && me && d.by === me.id && (CS.WEAPONS[d.weapon].rate > 0.075 || (this.odd = !this.odd))) { const e = d.lines[0].end; this.say(GLIMPSE, 's', CS.WEAPON_IDS.indexOf(d.weapon === 'bow' ? 'crossbow' : d.weapon), cm(e[0]), cm(e[1]), cm(e[2]), d.lines[0].hit ? 1 : 0, ...(me.hush ? [1] : [])); }
      if (type === 'slash' && me && d.by === me.id) this.say(GLIMPSE, 'w');
      if (type === 'sprayed' && d.mine) this.say(KEEP, 'f', CS.sprayNo(d.id === CS.SPRAY.free ? '' : d.id), ...[...d.at, ...d.n, ...d.up].map(cm));
      /* What the bots throw comes from the host, with the number of their place. */
      const bot = team && type === 'throw' && this.game.host && d.nade.mine && this.game.seats[d.nade.seat] && this.game.seats[d.nade.seat].who === 'bot';
      if ((type === 'throw' || type === 'lobbed') && me && (d.by === me.id || bot)) { const n = d.nade; this.say(CS.TOSS[n.kind] ? 1.4 : KEEP, 'g', cm(n.x), cm(n.y), cm(n.z), cm(n.vx), cm(n.vy), cm(n.vz), cm(n.fuse), cm(n.radius), Math.max(0, THROWN.indexOf(n.kind)), ...(bot ? [n.seat] : [])); }
      /* The giant shakes the ground. */
      if (team && type === 'stomp' && !d.told) this.say(KEEP, 'l', cm(d.x), cm(d.y), cm(d.z));
      /* Building: a guest asks the host for it. b: put it there, u: repair it or make it stronger, x: take it away. */
      if (type === 'wantpart') this.say(KEEP, 'a', 'bux'.indexOf(d.do), ...d.a);
      /* Shooting at something that only the host counts: quest.js. */
      if (type === 'job' && coop) this.say(KEEP, 'u', ...d.a);
      if (type === 'laid') { const m = d.mine; this.say(KEEP, 'm', m.id, cm(m.x), cm(m.y), cm(m.z)); }
      if (type === 'minegone' && !d.mine.remote) { const m = d.mine; this.say(KEEP, 'n', m.id, cm(m.x), cm(m.y), cm(m.z), cm(m.radius)); }
      if (type === 'launch' && me && d.by === me.id) { const r = d.rocket; this.say(KEEP, 'r', cm(r.x), cm(r.y), cm(r.z), cm(r.vx), cm(r.vy), cm(r.vz), cm(r.radius), r.weapon === 'flare' ? 1 : 0); }
      if (type === 'jump' && me) this.say(GLIMPSE, 'j');
      if (type === 'rang' && me && d.by === me.id) { const r = d.rang; this.say(KEEP, 'd', ...r.o.map(cm), ...r.d.map((q) => Math.round(q * 1000)), cm(r.far)); }
      if (type === 'hook' && me && d.on && d.by === me.id) this.say(KEEP, 'c', cm(d.at[0]), cm(d.at[1]), cm(d.at[2]));
      /* Emotes and quick signals travel as a number: there is nothing to read in them but what is in our own lists. */
      if (type === 'emote' && me && d.by === me.id) this.say(KEEP, 'e', CS.EMOTES.findIndex((q) => q.id === d.id));
      /* The bomb goes to somebody else. */
      if (team && type === 'passed') this.say(KEEP, 'p', d.to.n, d.n);
      if (type === 'botduo') this.say(KEEP, 'o', d.seat.n, d.n);
      if (type === 'flair' && me && d.by === me.id) this.say(KEEP, 'v', CS.WINS.indexOf(d.id), cm(d.x), cm(d.y), cm(d.z));
      if (type === 'signal' && me && d.by === me.id) this.say(KEEP, 'y', CS.SIGNALS.findIndex((q) => q.id === d.id), ...(d.at ? [cm(d.at[0]), cm(d.at[1])] : []));
      /* Somebody switched a trap on. */
      if (type === 'trapon' && d.mine) this.say(KEEP, 'i', d.n);
      if (type === 'breach' && d.tell) { this.say(KEEP, 'x', d.solid.id); this.burstAt.set(d.solid.id, this.time); }
      if (type === 'barrel' && d.mine) { this.say(KEEP, 'x', d.solid.id); this.burstAt.set(d.solid.id, this.time); }
      if (type === 'take' && d.mine) { this.say(KEEP, 't', d.drop.id); this.took.set(d.drop.id, this.time); }
      if (type === 'bolt' && d.fresh && this.game.host) { const b = d.bolt; this.say(KEEP, 'b', b.kind === 'rock' || b.kind === 'snow' ? 1 : 0, cm(b.x), cm(b.y), cm(b.z), cm(b.vx), cm(b.vy), cm(b.vz), b.dmg, ...(BOLTS.indexOf(b.kind) > 1 ? [BOLTS.indexOf(b.kind)] : [])); }
    }

    /* ---------- telling ---------- */
    describe() {
      const app = this.app, me = app.me, game = this.game, plain = app.set.look > 17 ? app.set.look % 8 : Math.min(app.set.look, LOOKS - 1);
      const s = { v: 2, x: ERA, n: app.name, k: plain, ...(app.set.look >= LOOKS ? { b: app.set.look } : {}), j: this.born, s: this.mode || 'menu' };
      if (app.set.hat) s.ht = CS.hatNo(app.set.hat);
      if (app.set.pack) s.pk = CS.packNo(app.set.pack);
      if (app.set.charm) s.hc = CS.charmNo(app.set.charm);
      if (app.set.step) s.fs = CS.stepNo(app.set.step);
      /* On somebody's back, or with somebody on yours. */
      if (me && me.ride) s.rd = me.ride.role;
      /* Which map: `o` is its place in CS.PLACES, left out for the first one. A duel uses the map
         the answer names, so someone whose app only knows the first map is never sent elsewhere. */
      const o = (world) => { const n = CS.PLACES.indexOf(world); return n > 0 ? { o: n } : CS.isMade && CS.isMade(world) ? { o: world } : {}; };
      /* `r` is how many rounds. An app from before there were rounds says nothing about them, so a duel with it is one round. */
      if (this.sent) s.c = { to: this.sent.to, id: this.sent.id, r: CS.DUEL_ROUNDS, ...o(this.sent.world) };
      if (this.answer) s.a = { id: this.answer.id, yes: this.answer.yes, ...(this.answer.rounds > 1 ? { r: this.answer.rounds } : {}), ...o(this.answer.world) };
      if (!this.mode && app.playing) s.s = 'solo';
      if (!this.mode || !me || !game) return s;
      s.g = this.gid;
      /* What you did for the missions with a friend: see mates.js. */
      if (app.mateSent) s.fm = app.mateSent;
      /* Apps from before there were two maps do not know the word coop2, so they keep out. */
      if (this.mode === 'coop' && game.world !== 'arena') { s.s = 'coop2'; Object.assign(s, o(game.world)); }
      /* Nor do the ones from before 2.8 know a boss rush. */
      if (this.mode === 'coop' && game.play) s.s = game.play;
      if (this.mode === 'team') { Object.assign(s, o(game.world)); s.y = game.mySeat ? game.mySeat.n : -1; s.s = CS.TEAM.word(game.kind); if (me.thing) s.t = game.mySeat.thing; }
      s.p = [cm(me.x), cm(me.z), Math.round(me.yaw * 1000), Math.round(me.pitch * 1000), Math.ceil(me.hp), me.maxHp, me.alive ? 1 : 0, CS.WEAPON_IDS.indexOf(me.gun.id === 'bow' ? 'crossbow' : me.gun.id), me.score, cm(me.y), me.guard ? 1 : 0, me.skidding > 0 ? 1 : 0];
      /* The bow looks like a crossbow to an app from before 3.5, so the real thing comes with how well you know it. */
      const mark = (app.marks || {})[me.gun.id] || 0;
      if (mark || me.gun.id === 'bow') s.hw = [CS.WEAPON_IDS.indexOf(me.gun.id), mark];
      /* 4.2: a jetpack on your back (2 while it burns), and the doors of your portal gun. */
      if (me.jets) s.jt = me.flying ? 2 : 1;
      /* 4.5: an open umbrella (2 above your head), and the cloak that hides you. */
      if (me.shade) s.um = me.shade;
      if (me.veil > 0) s.vl = 1;
      /* In a mine cart. */
      if (me.zip && me.zip.cart) s.ct = 1;
      if (me.plates > 0) s.ds = [me.dish, me.plates];
      const doors = game.portals.filter((q) => q.by === me.id);
      if (doors.length && this.mode === 'coop') s.po = doors.map((q) => [q.k, cm(q.x), cm(q.y), cm(q.z), Math.round(q.yaw * 100)]);
      /* In a secret room: nobody sees you, and nothing goes after you. */
      if (me.away) s.p.push(1);
      this.out = this.out.filter((e) => this.time - e.t < e.life && !(e.d[1] === 'h' && this.mode === 'coop' && e.d[0] <= this.acked));
      if (this.out.length) s.e = this.out.map((e) => e.d);
      /* In the clan house nobody leads, and there is nothing else to tell. */
      if (this.mode === 'den') return s;
      if (this.mode === 'duel') { s.m = Math.round(this.dealt); if (game.rounds > 1) s.r = [game.round, this.mask]; return s; }
      if (!game.host) return s;
      /* How late it is in the museum: then everything wakes up at the same moment for everybody. */
      if (game.exhibits.length && this.mode !== 'duel') s.nt = Math.round(game.night * 10);
      s.h = this.epoch;
      if (this.mode === 'team') {
        s.w = [PHASES.indexOf(game.phase), Math.round((game.phase === 'rest' ? game.clock : game.timeLeft) * 10), game.points[0], game.points[1], CS.TEAM.kinds.indexOf(game.kind), game.size, game.level];
        s.f = game.seats.filter((q) => q.who === 'bot' && q.f).map(({ n, f }) => (f.dead ? [n] : [n, cm(f.x), cm(f.z), cm(f.up), Math.round(wrap(f.yaw) * 100), Math.ceil(f.hp), f.skid > 0 ? 1 : 0, ...(f.thing === undefined ? [] : [f.thing])]));
        /* Infection: who is on which side, who was first, and who was left at the end. */
        const late = CS.TEAM.late(game.kind);
        if (game.party || late) s.w.push(game.winner, game.first);
        if (game.party) s.z = game.seats.map((q) => (CS.TEAM.once(game.kind) ? q.place || 0 : game.kind === 'own' ? (q.out ? q.place || 8 : 0) : game.kind === 'giant' ? (q.side ? 1 : q.out ? 2 : 0) : game.kind === 'hide' && q.side && q.first ? 2 : q.side));
        /* luck: the same crates and the same zone for everybody. After it the rules somebody picked, or how much health the giant began with. */
        if (late) s.w.push(game.luck);
        if (game.own || game.giantFull) s.w.push(game.own || game.giantFull);
        if (game.floor) s.pt = game.packRows();
        /* Who holds the bomb and how long it still ticks, or who wears the two crowns. */
        if (game.bomb) s.hb = game.packBomb();
        if (game.kings) s.kg = [...game.kings, ...game.falls];
        if (game.flags.length) s.l = game.flags.map((q) => [CS.FLAGS.indexOf(q.at), q.by, cm(q.x), cm(q.z), cm(q.y)]);
        s.u = game.seats.map((q) => q.kills);
        return s;
      }
      /* This host knows ice. One from before 2.5 does not, and its enemies would just walk on. */
      s.q = 1;
      let mask = 0, bit = 0;
      for (const q of game.solids) if (q.blast) { if (!q.gone) mask |= 1 << bit; bit++; }
      s.w = [game.wave, PHASES.indexOf(game.phase), Math.round(game.clock * 10), game.left, mask | (game.holesNow ? game.holesNow() : 0), game.level, ...(game.play ? [Math.round(game.raced * 10), game.beaten ? 1 : 0] : [])];
      if (game.quest) s.qz = game.quest.pack();
      s.f = game.foes.filter((f) => !f.dead).slice(0, 30).map((f) => { const a = [f.id, CS.ENEMY_IDS.indexOf(stand(f.kind, game.era)), cm(f.x), cm(f.z), Math.round(wrap(f.yaw) * 100), Math.ceil(f.hp), f.max, STATES.indexOf(f.state), cm(f.t), f.n, f.look]; if (f.fly) a.push(cm(f.fly)); else if (f.up > 0.02) a.push(cm(f.up)); return a; });
      if (game.drops.length) s.d = game.drops.slice(0, 12).map((d) => [d.id, DROPS.indexOf(d.type), cm(d.x), cm(d.z), Math.round(Math.min(d.life, 25))]);
      /* Build your base: everything that stands there, how the core is doing, the metal, and from where they come next. */
      if (game.core) { s.bs = game.packParts(); s.bc = [Math.ceil(game.core.hp), Math.floor(game.metal), ...game.sides.map((q) => Math.round(q * 100))]; }
      const heard = {};
      for (const p of this.people.values()) if (p.inGame) heard[p.id] = p.seq;
      s.k = heard;
      s.u = plain;
      return s;
    }
    send() {
      const s = this.describe(), body = JSON.stringify(s), busy = Boolean((this.mode && this.mode !== 'den' && !this.gaze) || this.show);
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
      if (this.mode === 'team') this.places();
      if ((this.mode === 'coop' || this.mode === 'team') && !this.gaze) this.stepCoop(dt);
      if (this.mode === 'duel') this.stepDuel();
      this.glide(dt);
      /* With many people in one battle a few messages less make a big difference. */
      const beat = this.show ? BEAT : this.mode === 'den' ? CS.denBeat([...this.people.values()].filter((p) => p.inGame).length) : this.mode === 'team' && [...this.people.values()].filter((p) => p.inGame).length > 1 ? BEAT * 1.3 : BEAT;
      if (this.time - this.sentAt >= ((this.mode && !this.gaze) || this.show ? beat : 0.25)) this.send();
    }

    hearAll() {
      const here = new Set();
      let changed = false;
      for (const q of this.link.peers()) {
        if (q.id === this.myId || !q.state || typeof q.state !== 'object' || q.state.v !== 2) continue;
        here.add(q.id);
        let p = this.people.get(q.id);
        if (!p) { const past = this.past.get(q.id); p = { id: q.id, seen: this.time, seq: past && past.j === q.state.j ? past.seq : 0, since: this.time }; this.people.set(q.id, p); changed = true; }
        const s = ROOMS[q.state.s] ? { ...q.state, s: ROOMS[q.state.s], play: PLAYS[q.state.s] || '' } : q.state;
        if (p.raw && s.i === p.raw.i && s.j === p.raw.j) continue;
        if (p.raw && p.raw.j !== s.j) p.seq = 0;
        const was = p.raw ? p.raw.s + p.name + ((p.raw.w || [])[0] || 0) : '';
        p.raw = s;
        /* On a map that somebody made: we have to fetch that one first. */
        for (const q of [s.o, s.c && s.c.o, s.a && s.a.o]) if (typeof q === 'string' && !CS.MAPS[q] && this.app.needPlan) this.app.needPlan(q);
        p.seen = this.time;
        p.name = q.name || CS.cleanName(s.n);
        /* Somebody with an account, under their own name. */
        p.signed = Boolean(q.name);
        if (p.signed) this.met.add(p.name.toLowerCase());
        /* The host of a game uses `k` for something else, so its jacket is in `u`. */
        p.look = int(s.k && typeof s.k === 'object' ? s.u : s.k, 0, LOOKS - 1);
        /* Newer jackets have a place of their own, because an older app would not know what to draw. */
        if (Number.isInteger(s.b) && s.b > CS.TEAM.zed && s.b < CS.JACKETS.length && s.b !== CS.TEAM.troll) p.look = s.b;
        p.hat = CS.hatAt(s.ht); p.pack = CS.packAt(s.pk); p.charm = CS.charmAt(s.hc); p.step = CS.stepAt(s.fs);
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

      if (!this.mode || s.g !== this.gid || (this.gaze ? !this.fits(s) : s.s !== this.mode) || (this.mode === 'duel' && p.id !== this.rival) || (this.mode === 'den' && !this.app.denKnows(p))) { if (p.inGame) this.gone(p); return; }
      const v = list(s.p, 13), half = this.game.half || 60;
      p.at = { x: num(v[0] / 100, -half, half), y: num(v[9] / 100, 0, 12), z: num(v[1] / 100, -half, half), yaw: num(v[2] / 1000, -7, 7), pitch: num(v[3] / 1000, -1.5, 1.5) };
      const most = this.mode === 'team' && this.game.kind === 'giant' ? CS.GIANT.most : 400;
      p.hp = num(v[4], 0, most); p.maxHp = num(v[5], 1, most, 100); p.alive = Boolean(v[6]); p.weapon = CS.WEAPON_IDS[int(v[7], 0, CS.WEAPON_IDS.length - 1)]; p.score = num(v[8], 0, 1e7); p.guard = Boolean(v[10]); p.low = Boolean(v[11]); p.away = Boolean(v[12]);
      const hw = list(s.hw, 2), known = Number.isInteger(hw[0]) && CS.WEAPON_IDS[hw[0]];
      if (known) p.weapon = known;
      p.mark = known ? int(hw[1], 0, CS.MASTERY.length - 1) : 0;
      const seat = this.mode === 'team' && this.game.seats.find((q) => q.who === p.id);
      for (const q of seat ? [seat.f, seat.body] : [p.body, this.mode === 'duel' && this.foe]) if (q) { q.holds = p.weapon; q.mark = p.mark; q.charm = p.charm; q.step = p.step; q.ride = int(s.rd, 0, 2); }
      p.jet = int(s.jt, 0, 2); p.shade = int(s.um, 0, 2); p.veil = s.vl ? 1 : 0; p.cart = s.ct ? 1 : 0; { const ds = list(s.ds, 2); p.dish = ds.length ? int(ds[0], 0, 3) : -1; p.plates = ds.length ? int(ds[1], 0, 3) : 0; }
      if (this.mode === 'coop' && this.game.copyPortals) { const at = []; for (const q of list(s.po, 2)) if (Array.isArray(q) && (q[0] === 0 || q[0] === 1)) at[q[0]] = { x: num(q[1] / 100, -half, half), y: num(q[2] / 100, 0, 14), z: num(q[3] / 100, -half, half), yaw: num(q[4] / 100, -7, 7) }; this.game.copyPortals(p.id, at); }
      p.thing = s.t === undefined ? undefined : int(s.t, 0, CS.HIDES.length - 1);
      if (!p.inGame) this.arrive(p);
      if (this.app.mateHear) this.app.mateHear(p, s.fm);
      for (const e of list(s.e, 60)) if (Array.isArray(e) && Number.isInteger(e[0]) && e[0] > p.seq) { p.seq = e[0]; this.event(p, e); }
      if (this.gaze && this.gaze.at.mode === 'duel') { p.mask = int(list(s.r, 2)[1], 0, 1 << 20); this.lookBot(p, s); return; }
      if (this.mode !== 'duel' && !this.game.host && (this.gaze && s.s === 'show' ? true : p === this.host(this.mode, this.gid))) { this.heardHost = this.time; if (s.nt !== undefined && this.game.hearNight) this.game.hearNight(num(s.nt / 10, 0, 1e5)); if (this.mode === 'team') this.standings(s); else this.picture(s); }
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
        this.foe = game.foes.find((f) => f.id === 'rival') || (game.phase === 'over' ? this.foe : game.spawn('human', { x: p.at.x, z: p.at.z }, { id: 'rival', remote: true, look: p.look, hat: p.hat, pack: p.pack, name: p.name, hp: p.hp, max: p.maxHp }));
        return;
      }
      if (this.mode === 'team') { if (!this.gaze) this.app.joined(p.name); return; }
      p.body = { id: p.id, me: false, name: p.name, look: p.look, hat: p.hat, pack: p.pack, x: p.at.x, y: p.at.y, z: p.at.z, yaw: p.at.yaw, pitch: 0, hp: p.hp, maxHp: p.maxHp, alive: p.alive };
      game.players.push(p.body);
      if (!this.gaze) this.app.joined(p.name);
    }
    gone(p) {
      p.inGame = false;
      if (this.game && this.mode === 'team') { if (!this.gaze) this.app.left(p.name); return; }
      if (!p.body || !this.game) return;
      this.game.players = this.game.players.filter((q) => q !== p.body);
      if (this.game.copyPortals) this.game.copyPortals(p.id, []);
      p.body = null;
      if (!this.gaze) this.app.left(p.name);
    }

    /* Something a friend did. */
    event(p, e) {
      const game = this.game, view = this.app.view, a = e.slice(2).map((v) => num(v, -1e6, 1e6));
      const team = this.mode === 'team', mine = team ? game.seatOf(p.id) : null, at = team ? (mine && mine.f) || { ...p.at, yaw: p.at.yaw + Math.PI } : p.body || this.foe || p.at;
      switch (e[1]) {
        /* Their win effect. Where it is comes from them, so keep it near this map. */
        case 'v': { const id = CS.WINS[int(a[0], 0, 99, 99)], half = game.half || 60; if (id) game.emit('flair', { by: p.id, id, x: num(a[1] / 100, -half, half), y: num(a[2] / 100, 0, 14), z: num(a[3] / 100, -half, half) }); break; }
        case 'k': if (team && mine) game.felled(mine, game.seats[int(a[0], -1, 9, -1)]); break;
        case 'z': { const s = team && game.seats[int(a[0], 0, 9)]; if (s && !game.host && s.who === 'bot') game.felled(s, game.seats[int(a[1], -1, 9, -1)]); break; }
        case 'q': {
          const s = team && !game.host && game.seats[int(a[0], 0, 9)], f = s && s.f;
          if (!f || s.who !== 'bot') break;
          if (a[7] === 2) { if (a[4] && game.mySeat && a[5] === game.mySeat.n && s.side !== game.side) this.app.me.hurt(clamp(a[6], 1, 100), f.x, f.z, f.id); break; }
          if (a[7] && (game.party || game.kings)) { f.slash = game.time; game.emit('foeslash', { foe: f }); if (a[4] && game.mySeat && a[5] === game.mySeat.n && s.side !== game.side) this.app.me.hurt(clamp(a[6], 1, 60), f.x, f.z, f.id); break; }
          game.emit('foeshot', { foe: f, from: [f.x + Math.sin(f.yaw) * 0.5, f.up + 1.42, f.z + Math.cos(f.yaw) * 0.5], to: [a[1] / 100, a[2] / 100, a[3] / 100], hit: Boolean(a[4]) });
          if (a[4] && game.mySeat && a[5] === game.mySeat.n && s.side !== game.side) this.app.me.hurt(clamp(a[6], 1, game.mixed ? 100 : 20), f.x, f.z, f.id);
          break;
        }
        case 'h': {
          if (team) {
            const s = game.seats[int(a[0], 0, 9)];
            if (!s || !mine || s.side === mine.side) break;
            if (s === game.mySeat) this.app.me.hurt(clamp(a[1], 1, 400), at.x, at.z, p.id);
            else if (game.host && s.who === 'bot' && s.f) game.hurtFoe(s.f, clamp(a[1], 1, 400), { by: p.id, part: PARTS[int(a[2], 0, 7)], at: [s.f.x, s.f.up + 1.1, s.f.z], dir: [a[3] / 100, 0, a[4] / 100], told: false });
            break;
          }
          if (!game.host) break;
          const f = game.foes.find((q) => q.id === a[0] && !q.dead);
          if (f) game.hurtFoe(f, clamp(a[1], 1, 2500), { by: p.id, part: PARTS[int(a[2], 0, 7)], at: [f.x, f.y + CS.ENEMIES[f.kind].height * 0.6, f.z], dir: [a[3] / 100, 0, a[4] / 100] });
          /* A guest's freeze ray: only the host can turn somebody to ice. */
          if (f && !f.dead && (CS.WEAPONS[p.weapon] || {}).chill && game.chill) game.chill(f, CS.WEAPONS[p.weapon], clamp(a[1] / CS.WEAPONS[p.weapon].dmg, 0.6, 8));
          break;
        }
        case 's': {
          const sent = CS.WEAPON_IDS[int(a[0], 0, CS.WEAPON_IDS.length - 1)], id = sent === 'crossbow' && p.weapon === 'bow' ? 'bow' : sent, yaw = at.yaw + (this.mode !== 'coop' ? Math.PI : 0), from = [at.x - Math.sin(yaw) * 0.55, (at.y || 0) + 1.4, at.z - Math.cos(yaw) * 0.55];
          game.emit('foeshot', { foe: team ? at : this.foe, from, to: [a[1] / 100, a[2] / 100, a[3] / 100], hit: Boolean(a[4]), weapon: id, quiet: Boolean(a[5]) && CS.takes(id, 'quiet'), friend: this.mode === 'coop' });
          break;
        }
        case 'u': if (game.host && game.quest) game.quest.ask(p.id, a); break;
        case 'w': at.slash = game.time; view.sound.play('swish', { x: at.x, z: at.z, vol: 0.7 }); break;
        case 'g': {
          const kind = THROWN[int(a[8], 0, THROWN.length - 1)], ball = Boolean(CS.TOSS[kind]), from = team && ball && a.length > 9 ? game.seats[int(a[9], 0, 9)] : mine;
          if (ball && (CS.TOSS[kind].food ? !game.quest : !team || !from)) break;
          const n = { x: a[0] / 100, y: a[1] / 100, z: a[2] / 100, vx: a[3] / 100, vy: a[4] / 100, vz: a[5] / 100, fuse: ball ? 4 : clamp(a[6] / 100, 0.05, 2), radius: clamp(a[7] / 100, 1, 8), kind, dmg: 0, spin: 0, mine: false, by: from && from !== mine ? 'seat' + from.n : p.id, ...(ball ? { side: from.side, seat: from.n } : {}) };
          if (game.nades.length < (ball ? 40 : 12)) game.nades.push(n);
          if (from && from !== mine && from.f) from.f.slash = game.time;
          game.emit('throw', { nade: n, by: n.by });
          break;
        }
        case 'l': { const half = game.half || 60; if (team && game.quake) game.quake(num(a[0] / 100, -half, half), num(a[1] / 100, 0, 12), num(a[2] / 100, -half, half), game.giant && game.giant.who !== 'bot' ? game.giant.who : game.giant ? 'seat' + game.giant.n : p.id, true); break; }
        case 'r': { const weapon = a[7] ? 'flare' : 'rocket'; if ((this.mode === 'coop' || a[7] || game.mixed) && game.rockets.length < 8) game.addRocket([a[0] / 100, a[1] / 100, a[2] / 100], [a[3], a[4], a[5]].map((q) => clamp(q / 100 / CS.WEAPONS[weapon].launch, -1, 1)), { mine: false, by: p.id, weapon, dmg: 0, radius: clamp(a[6] / 100, 1, 9) }); break; }
        case 'a': {
          if (!game.core || !game.host) break;
          const part = a[0] ? (a[0] === 1 && a[1] === 0 ? game.core : game.parts.find((q) => q.id === a[1])) : null, half = game.half || 60;
          if (a[0] === 0) game.askBuild(int(a[1], 0, 99, -1), num(a[2] / 100, -half, half), num(a[3] / 100, -half, half), int(a[4], 0, 7), p.id);
          else if (part && a[0] === 1) game.askWork(part, p.id); else if (part && a[0] === 2) game.askDrop(part);
          break;
        }
        case 'm': if (this.mode === 'coop') game.addMine(a[1] / 100, a[3] / 100, a[2] / 100, { id: p.id + a[0], by: p.id, remote: true }); break;
        case 'n': { const m = game.mines.find((q) => q.id === p.id + a[0]); if (m) m.gone = true; if (this.mode === 'coop') game.blast(a[1] / 100, a[2] / 100 + 0.2, a[3] / 100, clamp(a[4] / 100, 1, 8), 0, null); break; }
        case 'e': {
          const who = team ? mine && (mine.f || mine.body) : at, q = CS.EMOTES[int(a[0], -1, 99, -1)];
          if (!who) break;
          who.act = q ? { id: q.id, at: game.time } : null;
          if (q) game.emit('emote', { by: p.id, id: q.id, who });
          break;
        }
        /* Somebody sprayed a sticker. Not too many, and only where there is a wall. */
        case 'f': {
          const half = (game.half || 60) * (game.fold ? 4 : 1), v = a.slice(1, 10).map((q) => num(q / 100, -half, half)), long = Math.hypot(v[3], v[4], v[5]);
          if (a.length < 10 || !(long > 0.5) || !(Math.hypot(v[6], v[7], v[8]) > 0.5) || this.time - (p.sprayed || -9) < 0.8) break;
          p.sprayed = this.time;
          this.app.sprayHere(p.id, CS.sprayOf(CS.sprayAt(int(a[0], 0, 99))), v.slice(0, 3), v.slice(3, 6).map((q) => q / long), v.slice(6, 9));
          break;
        }
        /* Somebody passed the bomb on to you, or to a bot. Only the host needs to know. */
        case 'p': if (team && mine && game.host && game.bomb) game.handOver(mine, game.seats[int(a[0], 0, 9)], true); break;
        /* A computer player of the host joins in with somebody. */
        case 'o': if (team && !game.host && !this.gaze && p === this.host(this.mode, this.gid)) game.botDuo(game.seats[int(a[0], 0, 7)], int(a[1], 0, 99)); break;
        case 'y': {
          const q = CS.SIGNALS[int(a[0], 0, 99)], half = game.half || 60;
          /* Only your own side hears them, and not too often. */
          if (!q || (team && (!mine || mine.side !== game.side)) || this.time - (p.spoke || -9) < 0.8) break;
          p.spoke = this.time;
          game.emit('signal', { by: p.id, name: p.name, id: q.id, who: team ? mine : p.body, at: q.place && a.length > 2 ? [clamp(a[1] / 100, -half, half), clamp(a[2] / 100, -half, half)] : null });
          break;
        }
        case 'c': { const half = game.half || 60; game.emit('hook', { by: p.id, on: true, at: [num(a[0] / 100, -half, half), num(a[1] / 100, 0, 14), num(a[2] / 100, -half, half)] }); break; }
        case 'i': { const q = game.traps[int(a[0], 0, 9, 99)]; if (q) game.switchOn(q, false, p.id); break; }
        /* A boomerang: it comes back to them, and what it hits is counted on their phone. */
        case 'd': {
          const half = game.half || 60;
          if (!game.addRang || game.rangs.some((q) => q.by === p.id)) break;
          at.slash = game.time;
          game.emit('rang', { by: p.id, rang: game.addRang([num(a[0] / 100, -half, half), num(a[1] / 100, 0, 14), num(a[2] / 100, -half, half)], [a[3], a[4], a[5]].map((q) => clamp(q / 1000, -1, 1)), { by: p.id, who: at, far: clamp(a[6] / 100, 2, 16) }) });
          break;
        }
        case 'j': view.sound.play('hop', { x: at.x, z: at.z, vol: 0.5 }); break;
        case 'x': { const s = game.solids[int(a[0], 0, 999)]; if (s && s.crack && !s.gone) { this.burstAt.set(s.id, this.time); game.breach(s); } if (s && s.blast && !s.gone) { this.burstAt.set(s.id, this.time); game.burst(s, null, team && mine && mine.side !== game.side ? p.id : null); } break; }
        case 't': { const d = game.drops.find((q) => q.id === a[0]); this.took.set(a[0], this.time); if (d) { d.life = 0; game.emit('take', { drop: d, mine: false }); } break; }
        case 'b': if (!game.host && game.bolts.length < 40) game.addBolt({ id: 'n' + e[0], kind: BOLTS[a[8] ? int(a[8], 0, BOLTS.length - 1) : a[0] ? 1 : 0], x: a[1] / 100, y: a[2] / 100, z: a[3] / 100, vx: clamp(a[4] / 100, -30, 30), vy: clamp(a[5] / 100, -30, 30), vz: clamp(a[6] / 100, -30, 30), dmg: clamp(a[7], 1, 60) }, false); break;
        default:
      }
    }

    /* ---------- team battles ---------- */
    /* Who sits where. Everybody names their own place, and bots have the rest. */
    places() {
      const game = this.game, me = game.mySeat, who = new Map();
      if (!me && !this.gaze) return;
      for (const p of this.people.values()) {
        if (!p.inGame || this.time - p.seen > 5) continue;
        const n = int(p.raw.y, -1, 9, -1), old = who.get(n);
        if (n < 0 || n >= game.seats.length) continue;
        if (!old || p.raw.j < old.raw.j || (p.raw.j === old.raw.j && p.id < old.id)) who.set(n, p);
      }
      /* Two people on one place: whoever has been here longer keeps it. */
      const rival = me && who.get(me.n);
      if (rival && (rival.raw.j < this.born || (rival.raw.j === this.born && rival.id < this.myId))) {
        const free = game.seats.filter((s) => s !== me && !s.out && !who.has(s.n)), next = free.find((s) => s.side === me.side) || free[0];
        if (!next) { if (!this.app.ended) this.app.crowded(); return; }
        game.sitDown(next.n);
        this.sentAt = -9;
        return this.places();
      }
      for (const s of game.seats) {
        if (s === me) continue;
        const p = who.get(s.n);
        game.giveSeat(s, p ? p.id : 'bot', p && p.name);
        if (p) game.dressSeat(s, p);
        if (p) game.show(s, { x: p.at.x, y: p.at.y, z: p.at.z, yaw: wrap(p.at.yaw + Math.PI), pitch: p.at.pitch, hp: p.hp, max: p.maxHp, alive: p.alive, low: p.low, guard: p.guard, thing: p.thing });
        if (p) for (const q of [s.f, s.body]) if (q) { q.shade = p.shade || 0; q.veil = p.veil || 0; q.cart = p.cart || 0; }
      }
    }
    /* A guest copies the score, the bots and the flags from the host. */
    standings(s) {
      const game = this.game, w = list(s.w, 11), phase = PHASES[int(w[0], 0, 2)], half = game.half || 60, kills = list(s.u, 8);
      if (game.phase !== 'over') {
        const before = game.points.join();
        game.points = [int(w[2], 0, 99), int(w[3], 0, 99)];
        if (phase === 'fight' && game.phase === 'rest') { game.phase = 'fight'; game.counted = 0; game.emit('go', {}); }
        if (phase === 'rest' && game.phase === 'rest') game.clock = num(w[1] / 10, 0, 10); else if (phase !== 'rest') game.timeLeft = num(w[1] / 10, 0, 999);
        list(s.l, 2).forEach((a, i) => {
          const q = game.flags[i];
          if (!q || !Array.isArray(a)) return;
          const at = CS.FLAGS[int(a[0], 0, 2)], scored = q.at === 'held' && at === 'home' && before !== game.points.join() && game.seats[q.by];
          game.setFlag(q, at, scored ? q.by : int(a[1], -1, 9, -1), num(a[2] / 100, -half, half), num(a[3] / 100, -half, half), num(a[4] / 100, 0, 12), scored ? 'scored' : '');
          if (scored) q.by = -1;
        });
        for (const q of game.seats) if (q !== game.mySeat) q.kills = Math.max(q.kills, int(kills[q.n], 0, 999));
        if (game.party) {
          const sides = list(s.z, 8), first = int(w[8], -1, 9, -1);
          if (game.kind === 'infect') for (const q of game.seats) if (sides[q.n] === 1 && !q.side) game.turn(q, q.n === first);
          if (game.kind === 'hide') for (const q of game.seats) if ((sides[q.n] === 1 || sides[q.n] === 2) && !q.side) game.turn(q, sides[q.n] === 2);
          if (game.kind === 'giant') {
            if (w[10]) game.giantFull = num(w[10], 100, CS.GIANT.most, 1000);
            for (const q of game.seats) { if (sides[q.n] === 1 && !q.side) game.turn(q, true); if (sides[q.n] === 2 && q !== game.mySeat) q.out = true; }
          }
          if (CS.TEAM.once(game.kind) || game.kind === 'own') for (const q of game.seats) { const k = int(sides[q.n], 0, 8); if (k) { q.place = k; if (q !== game.mySeat) q.out = true; } }
          game.winner = int(w[7], -1, 9, -1);
        }
        if (game.bomb && Array.isArray(s.hb)) game.copyBomb(list(s.hb, 8));
        if (game.kings && Array.isArray(s.kg)) game.copyKings(list(s.kg, 4));
      }
      const seen = new Set();
      for (const a of list(s.f, 8)) {
        const q = Array.isArray(a) && game.seats[int(a[0], 0, 9)];
        if (!q || q.who !== 'bot') continue;
        seen.add(q.n);
        if (a.length < 3) { if (q.f && !q.f.dead) game.show(q, { alive: false }); continue; }
        game.show(q, { x: num(a[1] / 100, -half, half), z: num(a[2] / 100, -half, half), y: num(a[3] / 100, 0, 12), yaw: num(a[4] / 100, -7, 7), hp: num(a[5], 1, q.side && game.kind === 'giant' ? CS.GIANT.most : 400, 100), max: game.fullOf(q), alive: true, low: Boolean(a[6]), thing: a[7] === undefined ? undefined : int(a[7], 0, CS.HIDES.length - 1) });
      }
      if (game.floor && Array.isArray(s.pt)) game.readRows(s.pt);
      if (phase === 'over' && game.phase !== 'over') game.endTeam();
    }

    /* A guest copies the host's picture of the enemies. */
    picture(s) {
      const game = this.game;
      game.chills = Boolean(s.q);
      const w = list(s.w, 9), wave = int(w[0], 0, 999), phase = PHASES[int(w[1], 0, 2)], heard = num((s.k || {})[this.myId], 0, 1e9), seen = new Set();
      this.acked = heard;
      if (game.quest) { if (game.phase !== 'over' && Array.isArray(s.qz)) { game.quest.copy(list(s.qz, 20), { wave, phase, left: int(w[3], 0, 200) }); if (!game.quest.heard) { game.quest.heard = true; game.quest.late(); } } } else if (game.phase !== 'over') {
        if (phase === 'fight' && (game.phase !== 'fight' || game.wave !== wave)) { game.wave = wave; game.phase = 'fight'; game.emit('wave', { wave, boss: game.play === 'rush' || wave % 5 === 0 }); } else if (phase === 'rest' && game.phase === 'fight') { game.phase = 'rest'; game.emit('cleared', { wave }); }
        if (phase !== 'over') { game.wave = wave; game.clock = num(w[2] / 10, 0, 60); game.left = int(w[3], 0, 200); }
        if (game.play) game.raced = num(w[6] / 10, 0, 1e5);
        /* The host beat the last one. */
        if (game.core) this.fort(s, phase);
        if (game.play && phase === 'over' && w[7]) { for (const f of game.foes) if (!f.dead) game.kill(f, { calm: true }); game.wave = wave; game.win(); }
        /* It is over there, and not here: somebody got up, or came in, at that very moment. Nobody waits for a wave that never comes. */
        if (phase !== 'over') game.overAt = 0; else game.overAt = game.overAt || this.time + 2;
        if (game.overAt && game.phase !== 'over' && this.time > game.overAt) { game.phase = 'over'; game.emit('over', {}); }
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
      if (game.holesAre) game.holesAre(mask, (q) => this.time - (this.burstAt.get(q.id) || -9) > 3);
    }

    /* A guest copies the base. */
    fort(s, phase) {
      const { game } = this, c = list(s.bc, 5), hp = num(c[0], 0, game.core.max, game.core.hp);
      if (hp < game.core.hp - 0.5) { game.core.flash = 0.2; game.emit('corehit', { dmg: game.core.hp - hp }); }
      if (hp > game.core.hp + 1) game.emit('worked', { part: game.core, what: 'fix', by: '' });
      game.core.hp = hp; game.metal = int(c[1], 0, 1e6);
      game.sides = c.slice(2).map((q) => num(q / 100, -7, 7));
      game.copyParts(s.bs);
      if (phase === 'over') game.fallCore();
    }

    stepCoop() {
      const game = this.game, boss = this.host(this.mode, this.gid);
      /* The new enemies only come when everybody's app knows them. */
      if (this.mode === 'coop') game.era = Math.min(ERA, ...[...this.people.values()].filter((p) => p.inGame).map((p) => int(p.raw.x, 0, 999)));
      if (game.host) {
        /* Two hosts for one game: the one who took over last keeps it. */
        if (boss && (boss.raw.h > this.epoch || (boss.raw.h === this.epoch && boss.id < this.myId))) { game.host = false; this.epoch = 0; this.heardHost = this.time; return; }
        /* Two people pressed the button at the same moment: the second one moves over. */
        if (this.time - this.began < (this.mode === 'team' ? 8 : 3) && ![...this.people.values()].some((p) => p.inGame)) {
          if (this.mode === 'team') { const b = this.battle(), age = CS.TEAM.time[game.kind] - game.timeLeft; if (b && b.gid !== this.gid && !b.full && (b.seats.filter(Boolean).length > 1 || b.age > age + 1.5 || (b.age > age - 1.5 && b.host.id < this.myId))) this.app.joinBattle(); return; }
          const other = this.host('coop', '', game.play);
          if (this.time - this.began < 3 && other && other.raw.g !== this.gid && other.id < this.myId) this.app.together(game.play);
        }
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
      if (!this.mode || this.mode === 'team') return;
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
          b.hp = p.hp; b.maxHp = p.maxHp; b.alive = p.alive; b.score = p.score; b.guard = p.guard; b.away = p.away; b.gun = p.weapon; b.jet = p.jet || 0; b.shade = p.shade || 0; b.veil = p.veil || 0; b.cart = p.cart || 0;
        } else if (this.foe) { this.foe.shade = p.shade || 0; this.foe.veil = p.veil || 0; this.foe.cart = p.cart || 0; this.foe.tx = q.x; this.foe.tz = q.z; this.foe.tup = q.y; this.foe.tyaw = q.yaw + Math.PI; this.foe.pitch = q.pitch; if (this.foe.state === 'rise') { this.foe.x = q.x; this.foe.z = q.z; this.foe.up = q.y; } }
      }
    }
  };
})();
