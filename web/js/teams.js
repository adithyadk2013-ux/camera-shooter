/* Camera Shooter - team battles: two against two or three against three.
   Every battle has a fixed number of places. Whoever is not here is replaced by a bot, and a bot
   makes room as soon as somebody joins. No drawing and no page in here, so it can be tested on its own.

   Two kinds:  fight  every time somebody goes down, the other team gets a point
               flag   take the other team's flag and carry it to your own flag's place
   And two without teams, in the same places:
               guns   everybody for themselves, every takedown gives you the next gun of CS.ladder
               infect one of you starts as a zombie, whoever goes down becomes one too (side 0 people, side 1 zombies)
               last   everybody for themselves with one life, inside a zone that gets smaller (last.js)
               hide   hiders look like a crate or a barrel, seekers have to find them (side 0 and 1, hide.js)
               lava   everybody for themselves with one life and a bat, while lava floods the ground (lava.js)
               mix    everybody for themselves, and every round there is another rule (mix.js)
               giant  one of you is as tall as a house, and all the others have to bring the giant down (giant.js)
               own    everybody for themselves, with the rules that you picked (own.js)
   With two teams again, since version 3.9:
               paint  colour the floor, the team with more of it wins (paint.js)
               snow   one snowball turns you into a snowman, every hit is a point (snow.js)
   And since version 4.5:
               bomb   everybody for themselves: pass the ticking bomb on before it goes off (hotbomb.js)
               king   two teams, and each has to look after a king without a gun (king.js)
   One phone, the host, runs the bots, the flags and the score. Every phone owns its own player.      */
(function (root) {
  const CS = root.CS, { clamp, damp, wrap } = CS;
  const T = (CS.TEAM = {
    /* Their order travels between phones, so only add at the end. */
    kinds: ['fight', 'flag', 'guns', 'infect', 'last', 'hide', 'lava', 'mix', 'giant', 'paint', 'snow', 'own', 'bomb', 'king'], names: { fight: 'Team fight', flag: 'Capture the flag', guns: 'Gun game', infect: 'Infection', last: 'Last one standing', hide: 'Hide and seek', lava: 'Floor is lava', mix: 'Surprise mode', giant: 'Beat the giant', paint: 'Paint battle', snow: 'Snowball fight', own: 'Your own rules', bomb: 'Hot bomb', king: 'Guard the king' }, sizes: [2, 3, 4],
    /* What came with version 3.0 and later has room for eight. Older apps do not know these, so they travel under another word. */
    late: (kind) => T.kinds.indexOf(kind) > 3, sizesOf: (kind) => (T.late(kind) ? [2, 3, 4] : [2, 3]),
    word: (kind) => (T.kinds.indexOf(kind) > 11 ? 'party5' : T.kinds.indexOf(kind) > 7 ? 'party4' : kind === 'lava' || kind === 'mix' ? 'party3' : T.late(kind) ? 'party2' : T.party(kind) ? 'party' : 'team'),
    /* One life each, and everybody for themselves. */
    once: (kind) => ['last', 'lava', 'bomb'].includes(kind), alone: (kind) => ['guns', 'last', 'lava', 'mix', 'own', 'bomb'].includes(kind),
    goal: { fight: { 2: 15, 3: 20 }, flag: { 2: 3, 3: 3 }, guns: { 2: 10, 3: 13 }, infect: { 2: 1, 3: 1 }, last: { 2: 1, 3: 1, 4: 1 }, hide: { 2: 1, 3: 1, 4: 1 }, lava: { 2: 1, 3: 1, 4: 1 }, mix: { 2: 99, 3: 99, 4: 99 }, giant: { 2: 1, 3: 1, 4: 1 }, paint: { 2: 100, 3: 100, 4: 100 }, snow: { 2: 20, 3: 30, 4: 40 }, own: { 2: 99, 3: 99, 4: 99 }, bomb: { 2: 1, 3: 1, 4: 1 }, king: { 2: 3, 3: 3, 4: 4 } }, time: { fight: 300, flag: 420, guns: 480, infect: 150, last: 140, hide: 150, lava: 130, mix: 180, giant: 210, paint: 120, snow: 210, own: 240, bomb: 240, king: 300 },
    party: (kind) => !['fight', 'flag', 'paint', 'snow', 'king'].includes(kind),
    /* Seconds until you are back, how long nobody can hurt you then, how close you take a flag, how long it lies around. */
    back: 4, safe: 1.6, grab: 1.35, lie: 15, load: 0.9,
    bots: ['Rook', 'Echo', 'Pike', 'Juno', 'Moss', 'Wren', 'Finch', 'Dash'],
    /* Some of the bots wear a hat. */
    hats: ['h-cap', '', 'h-cowboy', 'h-ears', '', 'h-beanie', 'h-party', 'h-duck'],
    packs: ['', 'k-guitar', '', 'k-school', 'k-teddy', '', '', 'k-shell'],
    /* And what hangs from their guns, and what they leave behind. */
    charms: ['d-duck', '', 'd-skull', '', 'd-star', '', 'd-donut', ''],
    steps: ['', 't-paws', '', '', '', 't-paint', '', 't-flowers'],
    /* Your side always looks blue to you and the others red. */
    ours: 4, theirs: 6, zed: 14, troll: 32,
    /* When everybody fights for themselves, everybody has a jacket of their own. */
    each: [6, 1, 2, 3, 5, 7, 0, 9],
  });
  const FLAGS = (CS.FLAGS = ['home', 'held', 'down']);
  const LEAP = 6;

  /* The open ground nearest to some point, all of it within reach of the middle. */
  const finder = (game) => {
    const { grid } = game, n = grid.n, mid = grid.flood(0, 0, new Uint16Array(n * n)), taken = [];
    return (x, z, apart, room, good = null) => {
      let best = null, low = 1e9;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const c = j * n + i;
        if (grid.shut[c] || mid[c] === 65535) continue;
        const px = grid.mid(i), pz = grid.mid(j), d = Math.hypot(px - x, pz - z);
        if (d >= low || Math.max(Math.abs(px), Math.abs(pz)) > game.half - 1.1 || taken.some((t) => Math.hypot(t.x - px, t.z - pz) < apart)) continue;
        let clear = true;
        for (let q = -room; q <= room && clear; q++) for (let p = -room; p <= room; p++) if (!grid.inside(i + p, j + q) || grid.shut[c + p + q * n]) { clear = false; break; }
        if (clear && (!good || good(px, pz))) { low = d; best = { x: px, z: pz }; }
      }
      const spot = best || { x, z };
      taken.push(spot);
      return spot;
    };
  };
  /* Where each side starts and where its flag stands: near both ends of the map. */
  CS.teamSpots = function (game) {
    const free = finder(game), { fresh } = CS.MAPS[game.world] || {};
    return [1, -1].map((s) => {
      const yaw = s > 0 ? 0 : Math.PI, flag = free(0, s * 12.4, 2, 2);
      /* On the newest maps nobody starts on a lift or right in front of a wall. The older ones keep the places everybody knows. */
      const sees = fresh ? (x, z) => { if (game.floorAt(x, z, 1) > 0.05 || (game.fold && Math.abs(x) > game.fold.floor - 0.3)) return false; return [-0.34, 0, 0.34].every((a) => { const w = CS.Game.prototype.rayWorld.call(game, [x, 1.2, z], [Math.sin(a), 0, -s * Math.cos(a)], 4); return !w || w.t > 3; }); } : null;
      return { flag, yaw, start: [[-2.6, 13.8], [2.6, 13.8], [0.2, 14.8], ...(game.size > 3 && !game.party ? [[-5.2, 14.4]] : [])].map(([x, z]) => ({ ...free(x * s, z * s, 1.5, 1, sees), yaw })) };
    });
  };

  /* Without teams: all around the edge, looking at the middle. The first ones are far from each other. */
  CS.partySpots = function (game) {
    const free = finder(game), r = game.half - 4;
    return [0, 4, 2, 6, 1, 5, 3, 7].map((k) => { const a = (k * Math.PI) / 4, p = free(Math.sin(a) * r * (k % 2 ? 1.25 : 1), Math.cos(a) * r * (k % 2 ? 1.25 : 1), 3, 1); return { ...p, yaw: Math.atan2(p.x, p.z) }; });
  };

  const G = CS.Game.prototype;
  /* With its getters as they are, not what they say right now. */
  Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    /* ---------- places ---------- */
    setTeams({ kind = 'fight', size = 2, luck = 1, own = 0 } = {}) {
      this.kind = kind;
      this.size = size;
      this.side = 0;
      this.party = T.party(kind);
      /* One number that every phone in this battle knows: where the zone ends, and where the extra crates stand. */
      this.luck = luck;
      this.points = [0, 0];
      this.goal = T.goal[kind][size];
      this.timeLeft = T.time[kind];
      this.spots = CS.teamSpots(this);
      this.starts = this.party ? CS.partySpots(this) : null;
      this.ladder = kind === 'guns' ? CS.ladder(size) : null;
      /* Infection: who was the first, and who was caught last. The winner is a place, or -1. */
      this.first = this.lastLeft = this.winner = -1;
      this.flags = kind === 'flag' ? [0, 1].map((side) => ({ side, at: 'home', by: -1, x: this.spots[side].flag.x, y: 0, z: this.spots[side].flag.z, t: 0 })) : [];
      this.seats = Array.from({ length: size * 2 }, (_, n) => ({ n, side: T.alone(kind) ? n : this.party || n < size ? 0 : 1, who: 'bot', name: T.bots[n], hat: T.hats[n], pack: T.packs[n], f: null, body: null, back: 0, kills: 0, downs: 0 }));
      if (kind === 'last') this.setZone();
      if (kind === 'hide') this.setThings();
      if (kind === 'lava') this.setLava();
      if (kind === 'mix') this.setMix();
      /* How often you can go down before you are out: 0 means as often as you like. */
      this.lives = 0;
      if (kind === 'giant') this.setGiant();
      if (kind === 'paint') this.setPaint();
      if (kind === 'snow') this.setSnow();
      if (kind === 'own') this.setOwn(own);
      if (kind === 'bomb') this.setBomb();
      if (kind === 'king') this.setKing();
    },
    /* How big somebody in this place is, and how much health they begin with. Only the giant is different: see giant.js. */
    bigOf() { return undefined; },
    fullOf() { return 100; },
    /* Can somebody be out for good in this battle? */
    get outs() { return T.once(this.kind) || this.lives > 0; },
    /* Seconds until somebody is back. */
    get backIn() { return this.mixed ? CS.MIX.back : this.kind === 'paint' ? CS.PAINT.back : this.kind === 'snow' ? CS.SNOW.thaw : T.back; },
    paceOf(p) { return (this.quick || 1) * (this.quest ? this.quest.pace(p) : this.kind === 'paint' ? this.slippery(p) : p.big ? CS.GIANT.pace : 1); },
    seatOf(by) { return this.seats.find((s) => s.who === by || 'seat' + s.n === by) || null; },
    /* You take a place. Everyone else is drawn anew, because friends and enemies may have changed sides. */
    sitDown(n) {
      const me = this.me, old = this.mySeat, seat = this.seats[n];
      for (const s of this.seats) this.leaveSeat(s);
      if (old) { old.who = 'bot'; old.name = T.bots[old.n]; old.hat = T.hats[old.n]; old.pack = T.packs[old.n]; old.wear = undefined; }
      Object.assign(seat, { who: me.id, name: me.name, hat: '', pack: '', wear: undefined, down: false, kills: 0, downs: 0 });
      this.side = me.side = seat.side;
      me.refill(this.startOf(seat));
      me.safe = T.safe;
      this.armMe();
    },
    /* ---------- Gun game and Infection ---------- */
    levelOf(s) { return Math.min(s.kills, this.goal - 1); },
    /* What this place has in its hands, when the game decides that. */
    armOf(s) { return this.ladder ? this.ladder[this.levelOf(s)] : this.mixed ? this.mixGun() : this.kind === 'lava' ? 'bat' : this.kind === 'infect' && s.side ? 'claws' : this.kind === 'hide' && s.side ? 'pistol' : this.kind === 'giant' && s.side ? 'club' : this.kind === 'paint' ? 'paintgun' : this.kind === 'snow' ? 'snowball' : ''; },
    armMe() {
      const { me, mySeat: s } = this, id = s && this.armOf(s);
      if (id) me.hold(id);
      if (this.kind === 'hide') this.dressUp();
      if (this.kind === 'giant') this.growMe();
      if (this.kind === 'paint') this.bombMe();
    },
    /* Zombies and the giant look like nobody else. Everybody else keeps what they wear, and bots get a jacket from the game. */
    guiseOf(s) { return this.kind === 'infect' && s.side ? T.zed : this.kind === 'giant' && s.side ? T.troll : undefined; },
    lookOf(s) { const g = this.guiseOf(s); return g !== undefined ? g : s.wear !== undefined ? s.wear : T.alone(this.kind) ? T.each[s.n] : s.side === this.side ? T.ours : T.theirs; },
    /* What somebody on another phone wears. */
    dressSeat(s, { look, hat, pack }) {
      Object.assign(s, { wear: look, hat, pack });
      const now = this.lookOf(s);
      for (const p of [s.f, s.body]) if (p && p.look !== now) p.look = now;
    },
    uncaught() { return this.seats.filter((s) => !s.side); },
    /* Somebody becomes a zombie, a seeker or the giant. There is no way back. */
    turn(s, first = false) {
      if (!['infect', 'hide', 'giant'].includes(this.kind) || s.side) return;
      const mine = s === this.mySeat, { me } = this;
      s.side = 1;
      s.first = first;
      if (first) this.first = s.n; else this.lastLeft = s.n;
      if (mine) {
        /* Now everybody else is on another side to you. */
        this.side = me.side = 1;
        for (const q of this.seats) if (q !== s) this.redraw(q);
        if (me.alive) { this.armMe(); me.hp = me.maxHp; }
      } else { this.redraw(s); if (this.kind === 'giant' && s.f && !s.f.dead && !s.f.remote) s.f.hp = s.f.max = this.fullOf(s); }
      this.emit('turned', { seat: s, first, mine });
    },
    /* The same fighter in the same place, but as a friend instead of an enemy, or the other way round. */
    redraw(s) {
      const old = s.f;
      if (!old || old.dead) return;
      const keep = { ...old };
      this.leaveSeat(s);
      this.field(s, { x: old.x, z: old.z }, { ...keep, dead: false, ours: s.side === this.side, look: this.lookOf(s), side: s.side, gun: this.armOf(s), thing: this.thingFor(s), big: this.bigOf(s), fire: null, quiet: true });
    },
    leaveSeat(s) {
      if (s.f && !s.f.dead) { s.f.dead = true; this.foes = this.foes.filter((f) => f !== s.f); }
      if (s.body) this.players = this.players.filter((p) => p !== s.body);
      s.f = s.body = null;
      s.back = 0;
    },
    /* Somebody takes a bot's place, or a bot takes over from somebody who left. */
    giveSeat(s, who, name) {
      if (s.who === who) { if (who !== 'bot') this.rename(s, name); return; }
      this.leaveSeat(s);
      Object.assign(s, { who, name: who === 'bot' ? T.bots[s.n] : name, hat: who === 'bot' ? T.hats[s.n] : '', pack: who === 'bot' ? T.packs[s.n] : '', wear: undefined, back: 1, kills: 0, downs: 0 });
      if (this.host) this.dropFlag(s.n);
    },
    rename(s, name) { if (s.name === name) return; s.name = name; if (s.f) s.f.name = name; if (s.body) s.body.name = name; },
    /* The start that is farthest from the enemies. */
    startOf(seat) {
      const list = this.starts || this.spots[seat.side].start, near = this.rivals(seat.side), gap = (q) => near.reduce((k, p) => Math.min(k, Math.hypot(p.x - q.x, p.z - q.z)), 99);
      if (this.party) return this.phase === 'rest' ? list[seat.n] : list.slice().sort((a, b) => gap(b) - gap(a))[Math.floor(this.rand() * 3)];
      return this.phase === 'rest' || !near.length ? list[seat.n % this.size] : list.slice().sort((a, b) => gap(b) - gap(a))[seat.n % 2];
    },
    /* Everyone who is up on the other side. */
    rivals(side) {
      const out = [];
      for (const s of this.seats) { if (s.side === side) continue; const p = this.standing(s); if (p && !(p.veil > 0)) out.push(p); }
      return out;
    },
    /* Whoever sits there, if they are on their feet: a player (with y) or a fighter (y as well). */
    standing(s) {
      if (this.me && s.who === this.me.id) return this.me.alive && !s.down ? this.me : null;
      return s.f && !s.f.dead ? s.f : null;
    },
    /* Puts a fighter on the map: a bot run here, or a picture of somebody else's. */
    field(s, spot, extra = {}) {
      const ours = s.side === this.side, yaw = spot.yaw === undefined ? 0 : spot.yaw + Math.PI;
      const f = {
        id: 'seat' + s.n, seat: s.n, side: s.side, kind: 'human', name: s.name, look: this.lookOf(s), x: spot.x, z: spot.z, y: 0, up: 0, vx: 0, vy: 0, vz: 0, yaw,
        hp: s.left || this.fullOf(s), max: this.fullOf(s), big: this.bigOf(s), gun: this.armOf(s), thing: this.thingFor(s), state: 'move', t: 1, n: 0, pace: 0, next: 0, flash: 0, dead: false, gait: 1, turn: 1, angle: 0, low: 0, skid: 0, safe: 0, ours, ...extra,
      };
      s.f = f;
      if (s.body && (!ours || s.body.look !== f.look)) { this.players = this.players.filter((p) => p !== s.body); s.body = null; }
      if (!ours) { this.foes.push(f); this.emit('spawn', { foe: f }); return f; }
      if (!s.body) { s.body = { id: f.id, me: false, name: s.name, look: this.lookOf(s), gun: f.gun, maxHp: f.max, pitch: 0, fresh: true }; this.players.push(s.body); }
      this.mirror(s);
      return f;
    },
    /* Friends are drawn as players. */
    mirror(s) { const { f, body: b } = s; if (b) Object.assign(b, { x: f.x, y: f.up, z: f.z, yaw: f.yaw + Math.PI, pitch: f.pitch || 0, hp: Math.max(0, f.hp), maxHp: f.max, alive: !f.dead, low: f.low || 0, guard: f.guard, name: s.name, hat: s.hat, pack: s.pack, thing: f.thing, rot: f.rot, big: f.big, act: f.act }); },
    /* What another phone says about somebody. q: { x, y, z, yaw (as a fighter), pitch, hp, max, alive, low, guard } */
    show(s, q) {
      if (!q.alive) { if (s.f && !s.f.dead) this.kill(s.f, { told: true }); return; }
      if (!s.f || s.f.dead) this.field(s, { x: q.x, z: q.z }, { remote: true, yaw: q.yaw, up: q.y, y: q.y });
      const f = s.f;
      if (Math.hypot(q.x - f.x, q.z - f.z) > 4) { f.x = q.x; f.z = q.z; f.up = q.y; }
      if (this.party) f.gun = this.armOf(s);
      if (q.thing !== undefined && s.thing !== q.thing) { s.thing = q.thing; if (f.thing !== undefined) { f.thing = q.thing; this.emit('swapped', { seat: s, who: f }); } }
      Object.assign(f, { remote: true, tx: q.x, tz: q.z, tup: q.y, tyaw: q.yaw, pitch: q.pitch || 0, hp: q.hp, max: q.max || 100, guard: q.guard });
      if (q.low && !f.skid) this.emit('foeskid', { foe: f });
      f.skid = q.low ? 1 : 0;
    },

    /* ---------- one tick ---------- */
    stepTeam(dt) {
      const { me } = this, seat = this.mySeat;
      if (this.phase === 'rest') {
        this.clock -= dt;
        this.count();
        if (this.clock <= 0) { this.phase = 'fight'; this.counted = 0; this.emit('go', {}); if (this.kind === 'infect' && this.host) this.turn(this.seats[Math.floor(this.rand() * this.seats.length)], true); if (this.kind === 'hide' && this.host) this.pickSeekers(); if (this.kind === 'giant' && this.host) this.pickGiant(); }
      }
      /* Friends are not in the list of enemies, so they take their turn here. */
      for (const s of this.seats) {
        if (s.f && s.f.remote && !s.f.dead) s.f.low = damp(s.f.low, s.f.skid ? 1 : 0, 14, dt);
        else if (s.f) s.f.safe = Math.max(0, s.f.safe - dt);
        if (!s.body || !s.f || s.f.dead) continue;
        this.stepFoe(s.f, dt);
        this.mirror(s);
      }
      if (this.host) for (const s of this.seats) if (s.who === 'bot' && !s.out && (!s.f || s.f.dead) && (this.phase === 'rest' || (this.phase === 'fight' && (s.back -= dt) <= 0))) {
        /* Whoever is caught gets up again right there. */
        const here = s.rise;
        this.field(s, here || this.startOf(s), { safe: T.safe, ...(here ? { up: here.y, y: here.y, yaw: here.yaw } : {}), ...(this.kind === 'infect' && s.side ? { hp: 130, max: 130 } : {}) });
        s.rise = null;
      }
      if (this.phase !== 'fight') return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (me && seat) {
        me.safe = Math.max(0, (me.safe || 0) - dt);
        me.load = this.flags.some((q) => q.at === 'held' && q.by === seat.n);
        if (!me.alive && !seat.down) { seat.down = true; seat.back = this.backIn; this.felled(seat, this.seatOf(me.slain)); }
        if (seat.down && !seat.out && (seat.back -= dt) <= 0) { const here = seat.rise; seat.down = false; me.refill(here || this.startOf(seat)); if (here) { me.y = here.y; me.grounded = false; } seat.rise = null; me.safe = T.safe; this.armMe(); this.emit('back', {}); }
      }
      /* Red barrels come back after a while. */
      for (const s of this.solids) if (s.blast && s.gone && (s.away = (s.away || 0) + dt) > 25) { s.away = 0; s.gone = false; s.hp = s.full; this.grid.rebuild(this.solids); this.emit('restock', { solid: s }); }
      if (this.kind === 'last') this.stepZone(dt);
      if (this.kind === 'hide') this.stepHide(dt);
      if (this.kind === 'lava') this.stepLava(dt);
      if (this.kind === 'mix') this.stepMix(dt);
      if (this.kind === 'giant') this.stepGiant(dt);
      if (this.kind === 'paint') this.stepPaint(dt);
      if (this.kind === 'snow') this.stepSnow(dt);
      if (this.kind === 'own') this.stepOwn(dt);
      if (this.kind === 'bomb') this.stepBomb(dt);
      if (this.kind === 'king') this.stepKing(dt);
      if (!this.host) return;
      this.stepFlags(dt);
      if (this.phase === 'fight' && (this.timeLeft <= 0 || (this.party ? this.partyDone(dt) : this.points.some((p) => p >= this.goal)))) this.endTeam();
    },
    /* Is there nothing left to play for? */
    partyDone(dt) {
      if (T.once(this.kind)) return this.zoneDone(dt);
      if (this.kind === 'giant') return this.giantDone(dt);
      if (this.kind === 'own') return this.lives > 0 && this.zoneDone(dt);
      if (this.kind === 'mix') return false;
      return this.kind === 'infect' || this.kind === 'hide' ? this.first >= 0 && !this.uncaught().length : this.seats.some((s) => s.kills >= this.goal);
    },
    /* Gun game: whoever is furthest. Infection: everybody who is left, or else the last one who was, and the first zombie for catching them all. */
    endParty() {
      const { mySeat: me } = this;
      if (T.once(this.kind) || (this.kind === 'own' && this.lives && this.inGame().length <= 1)) { this.endLast(); return; }
      if (this.kind === 'giant') { this.endGiant(); return; }
      if (this.kind === 'hide') { const left = this.uncaught(); this.emit('teamover', { won: Boolean(me) && (left.length ? left.includes(me) : Boolean(me.first)), draw: false, left: left.length, winner: null }); return; }
      if (this.kind === 'infect') {
        const left = this.uncaught();
        if (this.winner < 0 && !left.length) this.winner = this.lastLeft;
        this.emit('teamover', { won: Boolean(me) && (left.length ? left.includes(me) : me.n === this.winner || me.n === this.first), draw: false, left: left.length, winner: this.seats[this.winner] || left[0] || null });
        return;
      }
      const still = this.lives ? this.inGame() : this.seats, top = Math.max(...still.map((s) => s.kills)), best = still.filter((s) => s.kills === top);
      if (this.winner < 0 && best.length === 1) this.winner = best[0].n;
      const winner = this.seats[this.winner] || null;
      this.emit('teamover', { won: Boolean(me) && winner === me, draw: !winner && best.includes(me), winner });
    },
    endTeam() { if (this.phase === 'over') return; this.phase = 'over'; if (this.party) { this.endParty(); return; } const [a, b] = [this.points[this.side], this.points[1 - this.side]]; this.emit('teamover', { won: a > b, draw: a === b }); },

    /* ---------- going down ---------- */
    /* Every phone calls this once for everyone who goes down. Only the host keeps the score. */
    felled(victim, killer) {
      if (this.phase !== 'fight') return;
      if (killer === victim || (killer && killer.side === victim.side)) killer = null;
      victim.downs++;
      if (killer) killer.kills++;
      if (this.host) { if (this.kind === 'fight' || this.kind === 'snow') this.points[1 - victim.side]++; this.dropFlag(victim.n); }
      if (T.once(this.kind)) this.dropOut(victim, killer);
      if (this.kind === 'giant' && victim.side) victim.fell = victim.out = true;
      else if (this.lives && victim.downs >= this.lives) this.dropOut(victim, null);
      this.emit('felled', { victim, killer });
      if (this.ladder && killer) {
        if (killer.f) killer.f.gun = this.armOf(killer);
        if (killer === this.mySeat && killer.kills < this.goal) { if (this.me.alive) this.armMe(); this.emit('level', { n: killer.kills, weapon: this.armOf(killer) }); }
      }
      if ((this.kind === 'infect' || this.kind === 'hide') && !victim.side) {
        const f = victim === this.mySeat ? this.me : victim.f;
        /* Told by another phone before the picture of it came. */
        if (f && f !== this.me && f.remote && !f.dead) this.kill(f, { told: true });
        victim.rise = f ? { x: f.x, z: f.z, y: f === this.me ? f.y : f.up, yaw: f.yaw } : null;
        victim.back = Math.min(victim.back, 2.6);
        this.turn(victim);
      }
    },
    /* A fighter of a team goes down. Called from kill(). */
    lostSeat(f, info) {
      const s = this.seats[f.seat];
      if (s.body) { this.mirror(s); }
      if (f.remote || info.told) return;
      s.back = this.backIn + (this.kind === 'snow' ? 0 : this.rand());
      this.felled(s, this.seatOf(info.by));
    },

    /* ---------- flags ---------- */
    setFlag(q, at, by = -1, x = q.x, z = q.z, y = 0, what = '') {
      const same = q.at === at && q.by === by, seat = this.seats[by] || null;
      Object.assign(q, { at, by, x, y, z });
      if (at === 'home') Object.assign(q, { x: this.spots[q.side].flag.x, y: 0, z: this.spots[q.side].flag.z });
      if (at === 'down' && !same) q.t = T.lie;
      if (!same || what === 'scored') this.emit('flag', { flag: q, what: what || { home: 'back', held: 'taken', down: 'dropped' }[at], seat });
    },
    dropFlag(n) { for (const q of this.flags) if (q.at === 'held' && q.by === n) this.setFlag(q, 'down', -1, q.x, q.z, this.floorAt(q.x, q.z, (q.y || 0) + 0.3)); },
    stepFlags(dt) {
      for (const q of this.flags) {
        if (q.at === 'held') {
          const s = this.seats[q.by], p = s && this.standing(s);
          if (!p) { this.dropFlag(q.by); continue; }
          q.x = p.x; q.z = p.z; q.y = p.y;
          const home = this.spots[s.side].flag;
          if (Math.hypot(p.x - home.x, p.z - home.z) < T.grab + 0.35) { this.points[s.side]++; s.flags = (s.flags || 0) + 1; this.setFlag(q, 'home', s.n, 0, 0, 0, 'scored'); q.by = -1; }
          continue;
        }
        if (q.at === 'down' && (q.t -= dt) <= 0) { this.setFlag(q, 'home'); continue; }
        for (const s of this.seats) {
          const p = this.standing(s);
          if (!p || Math.hypot(p.x - q.x, p.z - q.z) > T.grab || Math.abs(p.y - q.y) > 2) continue;
          if (s.side !== q.side) { this.setFlag(q, 'held', s.n, p.x, p.z, p.y); break; }
          if (q.at === 'down') { this.setFlag(q, 'home'); break; }
        }
      }
    },

    /* ---------- bots who know what a team is ---------- */
    thinkSeat(f, def, dt) {
      const skill = CS.LEVELS[this.level].bot, seat = this.seats[f.seat], b = f.bot || (f.bot = { look: this.rand() * 0.2, plan: 0, goal: 0, gx: f.x, gz: f.z, see: 0, burst: 0, shot: 0, mag: 24, aimx: f.x, aimy: 0, aimz: f.z, hop: 2 + this.rand() * 3, stay: this.stays(seat), side: this.rand() < 0.5 ? -1 : 1 });
      if (this.kind === 'hide') { this.thinkHide(f, def, dt, seat, b, skill); return; }
      if (f.dazed > 0 && this.kind === 'giant') { f.dazed -= dt; this.drift(f, def, dt); return; }
      if (this.phase !== 'fight') {
        /* Happy about winning. */
        if (this.phase === 'over' && this.points[f.side] > this.points[1 - f.side]) { f.cheer = (f.cheer || this.rand()) + dt; if (f.vy === 0 && f.cheer > 1) { f.cheer = 0.2; f.vy = LEAP * 0.75; } }
        f.vx = f.vz = 0;
        this.footing(f, def, dt, null);
        return;
      }
      if (this.kind === 'lava' && this.thinkLava(f, def, dt, b, skill)) return;
      if (f.big) { this.thinkGiant(f, def, dt, seat, b, skill); return; }
      if (this.kind === 'paint') { this.thinkPaint(f, def, dt, seat, b, skill); return; }
      /* Look around five times a second. Whoever carries your flag matters most. */
      if ((b.look -= dt) <= 0) {
        b.look = 0.2;
        let low = 1e9;
        b.prey = null; b.sees = false;
        for (const p of this.rivals(f.side)) {
          const tall = this.tallOf(p), sees = this.clear(f.x, f.up + (1.45 - 0.6 * f.low) * this.sizeOf(f), f.z, p.x, p.y + 1.35 * tall, p.z) && (this.kind !== 'last' || this.notices(f, b, p)) && (!this.mixed || !this.mixed.far || Math.hypot(p.x - f.x, p.z - f.z) < this.mixed.far);
          const d = Math.hypot(p.x - f.x, p.z - f.z) * (sees ? 1 : 3) * (p === b.last ? 0.7 : 1) * this.worth(p) * (this.flags.length && this.flags[f.side].at === 'held' && this.standing(this.seats[this.flags[f.side].by] || {}) === p ? 0.5 : 1);
          if (d < low) { low = d; b.prey = p; b.sees = sees; }
        }
        if (b.prey !== b.last) { b.last = b.prey; b.see = 0; }
      }
      const zed = this.party && Boolean((CS.WEAPONS[f.gun] || {}).reach);
      const p = b.prey, carries = this.flags.some((q) => q.at === 'held' && q.by === f.seat), dist = p ? Math.hypot(p.x - f.x, p.z - f.z) : 99, sees = Boolean(p && b.sees);
      if (p) { const lag = 2.2 + skill * 2; b.aimx = damp(b.aimx, p.x, lag, dt); b.aimy = damp(b.aimy, p.y, lag * 1.5, dt); b.aimz = damp(b.aimz, p.z, lag, dt); }

      /* Where to go. */
      if ((b.plan -= dt) <= 0) {
        b.plan = 0.4 + this.rand() * 0.3;
        b.to = this.errand(f, seat, b);
        b.flow = this.grid.flood(b.to.x, b.to.z, b.flow || new Uint16Array(this.grid.n * this.grid.n));
      }
      const left = Math.hypot(b.to.x - f.x, b.to.z - f.z), helps = this.kind === 'snow' && Boolean(this.rescue(f, seat)), dance = !helps && !zed && sees && !carries && !b.hurry && dist < 12 && (['fight', 'last', 'giant', 'snow', 'king'].includes(this.kind) || b.stay || dist < 5) && left > 1.2;
      let gx = 0, gz = 0, speed = 0;
      if (dance) {
        b.goal -= dt;
        if (b.goal <= 0 || Math.hypot(b.gx - f.x, b.gz - f.z) < 0.4) this.dodge(f, b, p);
        gx = b.gx - f.x; gz = b.gz - f.z;
        const l = Math.hypot(gx, gz) || 1;
        if (l > 0.3) { gx /= l; gz /= l; speed = def.speed * (0.8 + skill * 0.2); } else gx = gz = 0;
      } else if (left > 0.7) {
        const way = this.way;
        if (this.grid.straight(f.x, f.z, b.to.x, b.to.z, 0.3)) { gx = (b.to.x - f.x) / left; gz = (b.to.z - f.z) / left; } else if (this.grid.downhill(f.x, f.z, b.flow, way)) { gx = way.x; gz = way.z; }
        speed = def.speed * (zed ? 1.62 : carries ? 1.42 : sees ? 1.2 : 1.55) * (0.88 + skill * 0.12);
        /* Weaving a little makes a runner harder to hit. */
        if (sees && !carries) { const k = Math.sin(this.time * 2.4 + f.seat) * 0.5, x = gx; gx += -gz * k; gz += x * k; }
      }
      if (f.skid > 0) speed *= 2.1;
      speed *= this.paceOf(f);
      f.vx = damp(f.vx, gx * speed, 7, dt);
      f.vz = damp(f.vz, gz * speed, 7, dt);
      const ox = f.x, oz = f.z;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      this.slide(f, def.size, f.up);
      /* Stuck on a corner: hop, and try another way. */
      b.stuck = speed > 1 && Math.hypot(f.x - ox, f.z - oz) < speed * dt * 0.25 ? (b.stuck || 0) + dt : 0;
      if (b.stuck > 0.5 && f.vy === 0) { b.stuck = 0; b.goal = 0; f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); }
      if (sees) this.face(f, Math.atan2(b.aimx - f.x, b.aimz - f.z), 6, dt); else if (speed > 0.3) this.face(f, Math.atan2(gx, gz), 7, dt); else this.face(f, f.yaw + 0.6 * b.side, 0.8, dt);
      if ((b.hop -= dt) <= 0 && sees && f.vy === 0) {
        b.hop = 2.5 + (this.rand() * 4) / (0.5 + skill);
        if (speed > 1.5 && this.rand() < 0.45) { f.skid = 0.7; this.emit('foeskid', { foe: f }); } else { f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); }
      }
      f.skid = Math.max(0, f.skid - dt);
      f.low = damp(f.low, f.skid > 0 ? 1 : 0, 12, dt);
      this.footing(f, def, dt, null);

      if (zed) { this.claw(f, seat, b, p, dist, sees, dt); return; }
      if (this.kind === 'snow') { this.botPitch(f, dt, b, p, sees, seat, skill); return; }
      const shot = p && this.botGun(f, dt, b, p, sees, skill * 0.9);
      if (!shot) return;
      const far = p.me || !p.remote ? null : this.seats[p.seat];
      const dmg = (this.mixed && this.mixed.foe) || def.dmg;
      this.emit('botshot', { seat, to: shot.to, hit: shot.hit, target: shot.hit ? (p.me ? this.mySeat : this.seats[p.seat]) : null, dmg });
      if (!shot.hit || far) return;
      if (p.me) p.hurt(dmg, f.x, f.z, f.id); else this.hurtFoe(p, dmg * (this.kind === 'last' ? CS.ZONE.mild : 1), { by: f.id, part: 'body', at: shot.to, dir: shot.dir });
    },
    /* Is somebody more worth aiming at than the others? See king.js. */
    worth() { return 1; },
    /* How much of somebody there is to aim at: less while they slide, and in Surprise mode people come in all sizes. */
    tallOf(p) { return p.me ? p.tall : (1 - 0.42 * (p.low || 0)) * this.sizeOf(p); },
    /* A bot with claws or a knife has to come close. */
    claw(f, seat, b, p, dist, sees, dt) {
      b.bite = (b.bite === undefined ? 0.4 : b.bite) - dt;
      if (!p || !sees || dist > 1.95 || Math.abs(p.y - f.up) > 1.9 || b.bite > 0) return;
      b.bite = 1.05 - CS.LEVELS[this.level].bot * 0.15;
      f.slash = this.time;
      const dmg = this.kind === 'infect' ? 40 : this.kind === 'lava' ? 8 : 34, to = [p.x, p.y + 1.1, p.z], dir = [Math.sin(f.yaw), 0, Math.cos(f.yaw)], far = !p.me && p.remote;
      this.emit('botshot', { seat, to, hit: true, target: p.me ? this.mySeat : this.seats[p.seat], dmg, blade: true });
      this.emit('foeslash', { foe: f });
      if (far) return;
      if (p.me) p.hurt(dmg, f.x, f.z, f.id); else this.hurtFoe(p, dmg, { by: f.id, part: 'body', at: to, dir });
    },
    /* Somewhere close by to run to, with a view of the enemy or behind cover when the gun is empty. */
    dodge(f, b, p) {
      b.goal = 0.9 + this.rand() * 1.4;
      const stuck = !this.grid.open(f.x, f.z), hiding = b.mag <= 0;
      let score = -1e9;
      for (let i = 0; i < 12; i++) {
        const a = this.rand() * 6.28, r = 2 + this.rand() * 4.5, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
        if (!this.grid.open(x, z) || (!stuck && !this.grid.straight(f.x, f.z, x, z))) continue;
        const s = -Math.abs(Math.hypot(p.x - x, p.z - z) - 8) * 0.35 + (this.clear(x, 1.45, z, p.x, p.y + 1.35, p.z) === !hiding ? 3 : 0) + this.rand() * 1.5;
        if (s > score) { score = s; b.gx = x; b.gz = z; }
      }
    },
    /* With flags, somebody has to stay at home: always the third, and the second now and then. */
    stays(seat) { const k = seat.n % this.size; return k === 2 || (k === 1 && this.rand() < 0.45); },
    errand(f, seat, b) {
      const prey = b.prey, cold = this.kind === 'snow' && this.rescue(f, seat);
      if (cold) return cold;
      if (this.kind === 'last') { const safe = this.shelter(f, b); if (safe) return safe; if (!b.sees) return this.wander(f, b); }
      if (this.party) return prey ? { x: prey.x, z: prey.z } : b.roam && Math.hypot(b.roam.x - f.x, b.roam.z - f.z) > 2 ? b.roam : (b.roam = this.starts[Math.floor(this.rand() * this.starts.length)]);
      if (this.kind !== 'flag') return prey ? { x: prey.x, z: prey.z } : { x: this.spots[1 - f.side].flag.x, z: this.spots[1 - f.side].flag.z };
      const mine = this.flags[f.side], theirs = this.flags[1 - f.side], home = this.spots[f.side].flag;
      if (theirs.at === 'held' && theirs.by === f.seat) return home;
      const first = (q) => {
        let best = null, low = 1e9;
        for (const s of this.seats) { if (s.side !== f.side || s.who !== 'bot' || !s.f || s.f.dead || (theirs.at === 'held' && theirs.by === s.n)) continue; const d = Math.hypot(s.f.x - q.x, s.f.z - q.z); if (d < low) { low = d; best = s; } }
        return best === seat;
      };
      if (mine.at !== 'home' && (b.stay || first(mine))) return { x: mine.x, z: mine.z };
      if (theirs.at === 'down' && (!b.stay || first(theirs))) return { x: theirs.x, z: theirs.z };
      if (b.stay) {
        if (!b.post || (b.postFor -= 0.5) <= 0) { const a = this.rand() * 6.28, r = 1.8 + this.rand() * 3; b.post = { x: clamp(home.x + Math.sin(a) * r, 1 - this.half, this.half - 1), z: clamp(home.z + Math.cos(a) * r, 1 - this.half, this.half - 1) }; b.postFor = 4; }
        return b.post;
      }
      /* A friend has it: run along. */
      if (theirs.at === 'held') return { x: theirs.x + (f.seat % 2 ? 1.6 : -1.6), z: theirs.z + (f.side ? 1.5 : -1.5) };
      return { x: theirs.x, z: theirs.z };
    },
  }));
  Object.defineProperty(G, 'mySeat', { get() { return this.seats && this.me ? this.seats.find((s) => s.who === this.me.id) : undefined; }, configurable: true });
  CS.sideYaw = (yaw) => wrap(yaw + Math.PI);
})(typeof window !== 'undefined' ? window : globalThis);
