/* Camera Shooter - Endless tower. A lift takes you from floor to floor. Every floor looks different and is a little
   harder, some have a twist, and on every tenth waits a big one. Beat everybody, step into the lift, and up you go.
   Every phone builds the floor by itself from its number, so only the number has to travel. No drawing in here.     */
(function (root) {
  const CS = root.CS, { at, clamp } = CS, FAR = 65535;

  CS.TOWER = {
    half: 11,
    /* Where the lift stands, and how much room there is inside. */
    cage: { x: 0, z: -9.35, hw: 1.7, hd: 1.4 },
    /* How long it waits for you, how long the doors take, the ride itself, and the first ride. */
    wait: 45, hurry: 2.2, shut: 0.9, ride: 4.2, first: 3.4,
    /* What can be different on a floor. */
    twists: {
      swarm: { name: 'Fast floor', line: 'They all run here' },
      dark: { name: 'Lights out', line: 'Look for the eyes' },
      moon: { name: 'Weightless', line: 'Jump high, fall slowly' },
      heavy: { name: 'Heavy floor', line: 'Few of them, but big' },
      bombs: { name: 'Do not let them get close', line: 'These ones blow up' },
    },
  };
  const T = CS.TOWER, TWISTS = Object.keys(T.twists);
  /* The place in this list is a zone of ten floors. den: who waits at the end of it.
     What stands there: B big, W a low wall, S something small, P a post, J something you bounce on. After the last zone it starts again. */
  T.zones = [
    { name: 'Storage', den: 'arena', B: ['stack', 'blocks'], W: ['barrier', 'sandbags', 'pipes3'], S: ['crate', 'box', 'keg'], P: ['lamp', 'pillar'], J: ['tyres'] },
    { name: 'Neon', den: 'neon', B: ['kiosk', 'stack'], W: ['planter', 'dumpster2', 'board2'], S: ['vending', 'bin', 'hydrant'], P: ['streetlight'], J: ['pad'] },
    { name: 'Ice', den: 'station', B: ['blocks', 'stack'], W: ['snowbank', 'logs'], S: ['case', 'crate', 'snowbox'], P: ['pine', 'lamp'], J: ['tyres'] },
    { name: 'Castle', den: 'castle', B: ['blocks', 'crypt2'], W: ['hedge', 'coffin'], S: ['pot', 'keg', 'tomb'], P: ['pillar', 'brazier', 'knight2'], J: ['hay'] },
    { name: 'Space', den: 'orbit', B: ['cargo'], W: ['forcewall', 'hydro', 'cryopod'], S: ['console2', 'case'], P: ['orbitlamp', 'sleeppod2'], J: ['gravpad'] },
    { name: 'Jungle', den: 'jungle', B: ['blocks'], W: ['hedge', 'sandbags', 'logs'], S: ['pot', 'crate'], P: ['bigtree', 'torch', 'pillar'], J: ['mushroom'] },
    { name: 'Candy', den: 'candy', B: ['cupcake', 'donuts'], W: ['choc', 'wafer'], S: ['gumdrop', 'jelly'], P: ['lolly', 'cane', 'icecone'], J: ['mallow'] },
    { name: 'Volcano', den: 'volcano', B: ['basalt'], W: ['sandbags', 'plate'], S: ['lavarock', 'crate'], P: ['spire'], J: ['vent'] },
    { name: 'Under water', den: 'deep', B: ['reefrock'], W: ['pumps', 'plate'], S: ['clam', 'case', 'keg'], P: ['airtank', 'kelp', 'deeplamp'], J: ['jellypad'] },
    { name: 'Toy shop', den: 'mall', B: ['gifts', 'bigbear2'], W: ['rack', 'brickwall', 'sofa'], S: ['cart', 'bookpile', 'gifts'], P: ['potpalm', 'malllamp', 'mannequin'], J: ['gymmat'] },
  ];
  /* A few things of the maps in another size, so that they fit into a room. */
  Object.assign(CS.PROPS, {
    stack: { boxes: [[0, 0, 2.1, 2.1, 1.05, 0], [-0.5, 0.5, 1.05, 1.05, 1, 1.05]] },
    towerlift: { tall: true, boxes: [[-1.8, 0, 0.16, 2.9, 3.1, 0], [1.8, 0, 0.16, 2.9, 3.1, 0], [0, 0, 3.76, 2.9, 0.18, 3.1]] },
    towerdoor: { tall: true, boxes: [[0, 0, 3.44, 0.12, 3.05, 0]] },
  });
  const SAME = { pipes3: ['plate', 1], dumpster2: ['dumpster', 1], board2: ['plate', 1], snowbox: ['case', 1], crypt2: ['stack', 1], knight2: ['knight', 1], console2: ['console', 0.8], sleeppod2: ['sleeppod', 0.95], bigbear2: ['bigbear', 0.9] };

  /* The rooms, seen from above: what, x, z, turned by. The lift is at the top, z = -9. X are red barrels. */
  T.rooms = [
    'B-6,-1 B6,-1 W-2.2,3,90 W2.2,3,90 S0,6.8 P-8.8,8.8 P8.8,8.8 S-8.8,4 S8.8,4 J0,0 X-4,7 X4,7',
    'W-3.4,-2.4,0 W3.4,-2.4,0 W-3.4,4.4,0 W3.4,4.4,0 B0,1 S-7.6,1 S7.6,1 P-8.8,-5 P8.8,-5 J-7.6,7.6 S7.6,7.6 X0,7.6 X-7.6,-2',
    'B0,3 S-3.4,-0.6 S3.4,-0.6 W-6.6,3.4,30 W6.6,3.4,-30 P-5,8.6 P5,8.6 W0,8.2,90 S-8.8,-3 S8.8,-3 J3.6,6 X-8.6,7 X8.6,0.6',
    'P-4,-2 P4,-2 P-4,3 P4,3 P-4,8 P4,8 B-8,0.4 B8,0.4 W0,0.6,90 W0,5.4,90 S-8.4,7 S8.4,7 J-8.4,-4.6 X8.4,-4.6 X0,8.6',
    'W-7,-2,60 W7,-2,-60 B-3,2.6 B3.4,6.6 W3.6,1,20 W-4,7.4,-20 S8.6,4 S-8.6,4.6 P8.6,8.8 P-8.6,8.8 J8.2,1 X0.2,5 X-8.6,0.8',
    'S-2,-1.4 S2,-1.4 B-5.6,3 B5.6,3 W0,4,0 W-2.4,8,90 W2.4,8,90 P-9,-4.4 P9,-4.4 S-9,8.4 S9,8.4 J0,0.8 X-9,0 X9,0',
    'W0,-1.6,90 W-3.6,1.6,0 W3.6,1.6,0 W0,5,90 B-7.6,6.6 B7.6,6.6 S-7.8,-2 S7.8,-2 P-9,2 P9,2 S0,8.8 J0,1.6 X-4.6,8.8 X4.6,8.8',
    'B-5.4,-1.8 B5.4,5.2 W5.6,-1.4,45 W-5.6,5.6,45 S0,2 S-1.6,8.6 P0,-2.6 P0,6 S8.8,1.6 S-8.8,2 J-8.6,8.6 X8.8,-4.8 X2,8.8',
    'P-2.6,0 P2.6,0 P-2.6,5 P2.6,5 W-6.4,-3,90 W6.4,-3,90 W-6.4,2.6,90 W6.4,2.6,90 W-6.4,8,90 W6.4,8,90 S0,8.6 J0,2.5 X-9,-0.4 X9,5.4',
    'B0,-0.6 B-7,3 B7,3 B0,7 W-3.6,3.2,45 W3.6,3.2,-45 S-8.8,8.8 S8.8,8.8 S-8,-4 S8,-4 J-4,8.4 X4,8.4 X4.4,-2.4',
  ].map((s) => s.split(' ').map((w) => { const [x, z, turn = 0] = w.slice(1).split(',').map(Number); return { is: w[0], x, z, turn }; }));

  const mix = (a, b) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  T.zoneOf = (floor) => Math.floor((Math.max(1, floor) - 1) / 10);
  T.zone = (floor) => T.zones[T.zoneOf(floor) % T.zones.length];
  T.isBoss = (floor) => floor > 0 && floor % 10 === 0;
  /* The third, fifth, seventh and ninth floor of a zone have a twist, and every zone has them in another order. */
  T.twist = (floor) => { const n = ((floor - 1) % 10) + 1, k = [3, 5, 7, 9].indexOf(n); return k < 0 ? '' : TWISTS[(k + T.zoneOf(floor) * 2) % TWISTS.length]; };
  /* Everything that stands on a floor: { props, barrels }. luck: another tower every time, the same for everybody in it. */
  T.build = (floor, luck = 1) => {
    const zone = T.zone(floor), nth = Math.floor(mix(luck, T.zoneOf(floor) + 7) * T.rooms.length), room = T.isBoss(floor) ? T.rooms[1] : T.rooms[(nth + ((floor - 1) % 10) * 3) % T.rooms.length];
    const flip = mix(floor, luck) < 0.5 ? -1 : 1, props = [], barrels = [];
    room.forEach((q, i) => {
      const x = q.x * flip, turn = q.turn * flip;
      if (q.is === 'X') { barrels.push({ x, z: q.z }); return; }
      /* The big ones need room. */
      if (T.isBoss(floor) && q.is === 'B') return;
      const list = zone[q.is], pick = list[Math.floor(mix(floor * 31 + i, luck + 5) * list.length)], [kind, size] = SAME[pick] || [pick, 1];
      props.push(at(kind, x, q.z, turn + (q.is === 'S' ? Math.floor(mix(i, floor)*4) * 90 : 0), { size, look: Math.floor(mix(i + 3, floor) * 3), color: Math.floor(mix(i, floor + 9) * 6) }));
    });
    return { props, barrels };
  };
  /* Who is on it. */
  T.list = (floor, players, level, rand, era) => {
    const twist = T.twist(floor), boss = T.isBoss(floor), pool = CS.waveList(clamp(Math.round(1 + floor * 0.62), 1, 30), 1, 1, rand, era).filter((k) => k !== 'boss');
    const many = clamp(Math.round((4 + Math.min(floor, 30) * 0.6) * (1 + 0.5 * (players - 1)) * CS.LEVELS[level].count * ({ swarm: 1.3, heavy: 0.55, bombs: 0.9 }[twist] || (boss ? 0.6 : 1))), 3, 40);
    const own = { swarm: ['runner', 'runner', 'leaper', 'mini'], heavy: ['brute', 'brute', 'splitter'], bombs: ['exploder', 'exploder', 'zombie'], dark: ['ghost', 'zombie', 'zombie', 'runner'], moon: ['drone', 'leaper', 'zombie'] }[twist];
    const list = Array.from({ length: many }, (_, i) => { const q = own && rand() < 0.75 ? own : pool; return q[Math.floor(rand() * q.length)]; });
    if (boss) list.unshift('boss');
    return list;
  };

  CS.MAPS.tower = {
    name: 'Endless tower', where: 'in the endless tower', load: 'Calling the lift', line: 'How high can you get?',
    half: T.half, tight: true, start: { x: T.cage.x, z: T.cage.z, yaw: Math.PI },
    /* The barrels stand somewhere else on every floor, or are not there at all. */
    props: [at('towerlift', T.cage.x, T.cage.z), at('barrel', -4, 7), at('barrel', 4, 7)],
  };

  /* floor: the one you are on, or on the way to. stage: ride, fight, lift (it waits for you), shut (the doors close). */
  CS.QUESTS.tower = class Tower extends CS.Quest {
    constructor(game) {
      super(game);
      this.luck = 1 + Math.floor(game.rand() * 9999);
      this.floor = 0;
      this.shell = game.solids.length;
      const [door] = CS.makeSolids([at('towerdoor', T.cage.x, T.cage.z + 1.45)]);
      door.id = this.shell;
      this.door = door;
      /* How far the doors are open, for the picture: 0 to 1. */
      this.gap = 0;
      this.own = game.solids.slice();
      this.solids = [...this.own, door];
      this.pull = game.pull;
      this.go('ride', T.first);
      this.furnish(1);
      /* The first ride goes to the first floor, and that is there already. */
      this.half = true;
    }
    static get map() { return 'tower'; }
    get id() { return 'tower'; }
    get lair() { return T.zone(this.game.wave).den; }
    tough(kind) {
      const n = this.game.wave, crowd = 0.6 * (this.crew - 1);
      return kind === 'boss' ? 0.75 + Math.floor(n / 10) * 0.35 + crowd : 1 + Math.max(0, n - 3) * 0.045 + Math.max(0, n - 20) * 0.03;
    }
    inside(p) { return Math.abs(p.x - T.cage.x) < T.cage.hw + 0.05 && Math.abs(p.z - T.cage.z) < T.cage.hd + 0.05; }
    get riding() { return this.stage === 'ride' || this.stage === 'shut'; }

    /* Another floor: what stood there goes, what stands there now comes. */
    furnish(floor) {
      const { game } = this, { props, barrels } = T.build(floor, this.luck), list = CS.makeSolids(props);
      this.floor = floor;
      this.twist = T.twist(floor);
      list.forEach((s, i) => { s.id = this.shell + 1 + i; });
      this.furniture = props;
      let n = 0;
      for (const s of this.own) if (s.blast) {
        const spot = barrels[n++];
        s.x = spot ? spot.x : 0; s.z = spot ? spot.z : 0; s.y0 = spot ? 0 : -9; s.y1 = s.y0 + 0.92;
        s.gone = false; s.hp = s.full; s.lit = null;
      }
      game.solids = this.solids = [...this.own, this.door, ...list];
      game.grid.rebuild(game.solids);
      /* Where you can get to from the lift: they only come from there. */
      const { grid } = game;
      this.flow = grid.flood(T.cage.x, T.cage.z + 3, this.flow || new Uint16Array(grid.n * grid.n));
      Object.assign(game, { drops: [], mines: [], fires: [], bolts: [], rings: [], nades: [], rockets: [] });
      game.clearGadgets();
      game.pull = this.twist === 'moon' ? Math.min(this.pull, 0.42) : this.pull;
      game.emit('quest', { what: 'floor', floor });
    }
    shutter(on) { if (this.door.gone !== on) return; this.door.gone = !on; this.game.grid.rebuild(this.game.solids); this.say('doors', { on }); }
    /* Is the door open right now? */
    get open() { return this.door.gone; }
    spot(kind) {
      const { game } = this, { grid } = game, def = CS.ENEMIES[kind];
      return this.openSpot((x, z, late) => z > -5.2 && (def.flies || this.flow[grid.at(z) * grid.n + grid.at(x)] !== FAR) && !game.players.some((p) => p.alive && Math.hypot(p.x - x, p.z - z) < 7 - late * 3), 80);
    }

    step(dt) {
      const { game } = this, { me } = game;
      this.t += dt;
      this.gap = clamp(this.gap + (this.riding || (this.stage === 'fight' && this.locked) ? -dt : dt) / T.shut, 0, 1);
      if (this.stage === 'ride') this.ride(dt);
      else if (this.stage === 'shut') { this.shutter(true); if ((this.clock -= dt) <= 0 && game.host) this.board(); }
      if (this.riding || game.phase === 'over') return;
      /* The lift is no place to hide: its floor rolls you out, and once it is empty the doors close until the floor is clear. */
      if (this.stage === 'fight') {
        if (me && me.alive && this.t > 4 && this.inside(me)) { me.z += dt * 3.2; if (!this.rolled) { this.rolled = true; this.say('out'); } }
        /* Came in while the others were at it: out with you. */
        if (this.locked && me && me.alive && this.inside(me)) { me.z = T.cage.z + 2.4; me.on = null; }
        if (game.host && !this.locked && this.t > 1.5 && !game.players.some((p) => p.alive && p.z < T.cage.z + 2.1 && Math.abs(p.x) < 2.2) && !game.foes.some((f) => !f.dead && f.z < T.cage.z + 2.1 && Math.abs(f.x) < 2.2)) this.locked = true;
      }
      this.shutter(this.stage === 'fight' && this.locked);
      if (me) me.safe = Math.max(me.safe || 0, this.stage === 'lift' ? 0.1 : 0);
      if (!game.host) return;
      if (this.stage === 'lift') { this.wait(dt); return; }
      if (!this.up.length && game.players.length) { this.finish({ won: false, floor: this.floor }); return; }
      /* The fight goes like any wave. */
      const alive = game.foes.filter((f) => !f.dead).length, n = this.floor;
      game.left = alive + game.queue.length;
      if (game.queue.length && (game.spawnIn -= dt) <= 0 && alive < Math.min(20, 7 + n * 0.35 + 3 * this.crew)) { game.spawn(game.queue.shift()); game.spawned++; game.spawnIn = game.spawned < 4 ? 0.3 : Math.max(0.35, 1.2 - n * 0.03); }
      if (!game.queue.length && !alive) this.clear();
    }
    clear() { this.go('lift', T.wait); this.game.phase = 'rest'; this.game.restoreBarrels(); this.game.emit('cleared', { wave: this.floor }); this.say('lift'); }
    /* It waits for everybody, but not for ever. Whoever is down comes along. */
    wait(dt) {
      const all = this.up, inside = all.filter((p) => this.inside(p)).length;
      this.clock -= dt * (inside ? 1.6 : 1);
      if (inside && inside === all.length) this.clock = Math.min(this.clock, T.hurry);
      if (this.clock <= 0) { this.go('shut', T.shut); this.say('shut'); }
    }
    /* The doors are closed: every phone sees to it that its own player is inside. */
    board() {
      const { me } = this.game;
      this.go('ride', T.ride);
      this.half = false;
      if (me && !me.alive) me.revive();
      if (me && !this.inside(me)) { const n = this.game.players.indexOf(me); Object.assign(me, { x: T.cage.x - 0.9 + (n % 3) * 0.9, z: T.cage.z + (n % 2 ? 0.5 : -0.4), y: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, zip: null, grounded: true, on: null }); this.say('pulled'); }
      this.say('ride', { floor: this.floor + 1 });
    }
    ride(dt) {
      const { game } = this;
      this.shutter(true);
      this.clock -= dt;
      /* Halfway up nobody can see the room: that is when it changes. */
      if (this.floor && !this.half && this.t > T.ride * 0.45) { this.half = true; this.furnish(this.floor + 1); }
      if (this.clock > 0 || !game.host) return;
      this.arrive();
    }
    arrive() {
      const { game } = this;
      this.half = this.locked = this.rolled = false;
      this.go('fight');
      game.wave = this.floor;
      game.phase = 'fight';
      game.queue = game.host ? T.list(this.floor, this.crew, game.level, game.rand, game.era) : [];
      game.spawnIn = 0.7; game.spawned = 0; game.left = game.queue.length;
      game.emit('wave', { wave: this.floor, boss: T.isBoss(this.floor) });
      if (game.host && T.isBoss(this.floor)) game.placeRocket();
    }

    /* ---------- between phones ---------- */
    pack() { return [this.floor, ['ride', 'fight', 'lift', 'shut'].indexOf(this.stage), Math.round(this.clock * 10), this.luck, this.locked ? 1 : 0]; }
    copy(a, { phase, left }) {
      const { game } = this, n = (v, lo, hi) => (Number.isFinite(+v) ? clamp(Math.round(+v), lo, hi) : lo), floor = n(a[0], 0, 9999), stage = ['ride', 'fight', 'lift', 'shut'][a[1]] || this.stage, luck = n(a[3], 0, 1e9), clock = n(a[2], 0, 9999) / 10;
      if (!floor && stage !== 'ride') return;
      if (luck && luck !== this.luck) { this.luck = luck; this.furnish(Math.max(1, floor)); }
      game.left = left;
      if (floor !== this.floor && !(stage === 'ride' && this.stage === 'ride')) this.furnish(floor);
      if (stage !== this.stage) {
        if (stage === 'fight') { if (this.floor !== floor) this.furnish(floor); this.arrive(); }
        if (stage === 'lift') { game.wave = floor; this.clear(); }
        if (stage === 'shut') { this.go('shut', T.shut); this.say('shut'); }
        if (stage === 'ride') this.board();
      }
      if (stage === 'lift' || Math.abs(this.clock - clock) > 0.6) this.clock = clock;
      if (stage === 'fight') this.locked = Boolean(a[4]);
      if (phase === 'over') this.finish({ won: false, floor });
    }
    takeOver() {
      const { game } = this;
      if (this.stage !== 'fight') return;
      const here = game.foes.filter((f) => !f.dead), missing = Math.max(0, game.left - here.length);
      game.queue = T.list(this.floor, this.crew, game.level, game.rand, game.era).filter((k) => k !== 'boss').slice(0, missing);
      if (T.isBoss(this.floor) && missing && !here.some((f) => f.kind === 'boss')) game.queue.unshift('boss');
    }
    line() { return this.stage === 'lift' ? `Into the lift: ${Math.max(1, Math.ceil(this.clock))}` : this.riding ? `Up to floor ${this.floor + (this.half ? 0 : 1)}` : `Floor ${this.floor}, ${this.game.left} left`; }
    watch() {
      const { game } = this, lift = this.stage === 'lift';
      return {
        /* The last ones like to hide. */
        marks: lift ? [{ x: T.cage.x, z: T.cage.z, text: 'Lift', color: '#ffd36b' }] : this.stage === 'fight' && this.t > 18 && game.left < 3 ? game.foes.filter((f) => !f.dead && f.kind !== 'boss').map((f) => ({ x: f.x, z: f.z, text: '', color: '#ff8a5c' })) : [],
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
