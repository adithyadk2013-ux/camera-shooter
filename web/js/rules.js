/* Camera Shooter - the rules of the game.
   No drawing, no sound and no page in here: this file only decides what happens,
   so it can be tested on its own (see test/rules.test.js).

   Directions: x is right, y is up, -z is "ahead" when your yaw is 0.
   Turning left makes yaw grow, the same way the 3D engine counts it.            */
(function (root) {
  const CS = root.CS;
  const { clamp, damp, wrap, lerp } = CS;
  const FAR = Infinity;
  const GRAVITY = 12;
  /* Jumping: how fast you leave the ground, how fast you come down, how high a ledge feet find by themselves. */
  const LEAP = 6, FALL = 14, STEP = 0.35, HEAD = 1.5;
  /* What a boss does from afar: at is the moment it lets go, takes is the whole move. */
  const TRICKS = { rocks: { at: 0.95, takes: 1.7 }, snow: { at: 0.95, takes: 1.8 }, curse: { at: 0.95, takes: 1.9 }, laser: { at: 1.05, till: 2.05, takes: 2.6 }, leap: { at: 0.75, till: 1.6, takes: 2.6, slam: 4.4, dmg: 34 }, quake: { at: 0.95, takes: 1.9, dmg: 24, far: 15, fast: 9 },
    bombs: { at: 0.95, takes: 1.9 }, pies: { at: 0.95, takes: 1.8 }, meteor: { at: 0.9, till: 2.3, takes: 3 }, charge: { at: 1, till: 2.2, takes: 3, fast: 10, dmg: 32, reach: 1.05 }, roll: { at: 0.95, takes: 1.9 },
    yoyo: { at: 1, till: 3.1, takes: 3.7, far: 13, dmg: 24, wide: 0.62, tall: 1.15 }, steam: { at: 1.3, till: 2.7, takes: 3.6, far: 15, wide: 2.3, puff: 0.7, dmg: 22, tall: 1.9 }, potion: { at: 0.95, takes: 1.9 }, kick: { at: 0.95, takes: 1.9 }, gust: { at: 1.1, till: 3.4, takes: 4, far: 15, half: 0.95, push: 7.2, dmg: 5, every: 0.45 },
    plates: { at: 0.95, till: 1.95, takes: 2.8, every: 0.45 }, clocks: { at: 0.9, till: 3.4, takes: 4, every: 0.5, wait: 1.1, wide: 1.45, tall: 2.2, dmg: 20, far: 24 },
    whirl: { at: 0.9, till: 3, takes: 3.7, far: 11, pull: 4.3, slam: 3.2, dmg: 30 }, flash: { at: 1.5, takes: 2.3, dmg: 14, far: 30 }, books: { at: 0.95, takes: 2 }, spin: { at: 1, till: 4, takes: 4.7, dmg: 16, far: 10, fast: 1.3, arms: 2, high: 0.5 } };
  CS.TRICKS = TRICKS;
  /* How things fly. g: how heavy, hits: it hurts whoever it touches on the way, burst: how close you have to be
     when it comes down, share: how much of the damage that does, low: how far its underside is below its middle,
     hop: it bounces off the ground, seek: it turns after you, and by how much a second.                        */
  CS.GRAVITY = GRAVITY;
  const FLY = {
    rock: { g: 1, burst: 2.7 }, snow: { g: 1, burst: 2.1 }, spit: { g: 1, hits: 0.42, burst: 1.3, share: 0.6 }, orb: { hits: 0.42 }, plasma: { hits: 0.42 }, laser: { hits: 0.32 },
    bomb: { g: 1, burst: 3.2, low: 0.2 }, pie: { g: 0.7, hits: 0.5, burst: 1.1, share: 0.7 }, meteor: { burst: 2.5 }, gum: { g: 1.1, hits: 0.62, low: 0.42, hop: 0.55 },
    book: { hits: 0.42, seek: 1.75 }, potion: { g: 1, burst: 1.7, share: 0.8, spill: [1.75, 6] }, ball: { g: 1, hits: 0.6, low: 0.5, hop: 0.72, wall: 0.92, life: 6 }, plate: { hits: 0.4 },
  };
  CS.FLY = FLY;
  /* Hot ground: how much it hurts, and how often. */
  const BURN = { dmg: 7, every: 0.5 };
  /* Sliding: how long it lasts, how long until the next one, how fast it starts from a sprint, from a walk, and ends, and how far your eyes go down. */
  const SKID = { time: 0.8, rest: 0.4, run: 9, walk: 7.6, end: 3.8, drop: 0.7 };
  const CLIMB = { zombie: 1.15, runner: 2.6, brute: 0.9, exploder: 1.5, medic: 1.1, splitter: 0.9, mini: 2.4 };

  /* ================= rays against simple shapes ================= */

  function hitBall(o, d, cx, cy, cz, r) {
    const x = o[0] - cx, y = o[1] - cy, z = o[2] - cz;
    const b = x * d[0] + y * d[1] + z * d[2];
    const h = b * b - (x * x + y * y + z * z - r * r);
    if (h < 0) return FAR;
    const t = -b - Math.sqrt(h);
    return t >= 0 ? t : FAR;
  }

  function hitRod(o, d, a, b, r) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
    const len = bx * bx + by * by + bz * bz;
    if (len < 1e-8) return hitBall(o, d, a[0], a[1], a[2], r);
    const ox = o[0] - a[0], oy = o[1] - a[1], oz = o[2] - a[2];
    const bd = bx * d[0] + by * d[1] + bz * d[2];
    const bo = bx * ox + by * oy + bz * oz;
    const od = ox * d[0] + oy * d[1] + oz * d[2];
    const oo = ox * ox + oy * oy + oz * oz;
    const A = len - bd * bd;
    if (A > 1e-7) {
      const B = len * od - bo * bd, C = len * oo - bo * bo - r * r * len, h = B * B - A * C;
      if (h < 0) return FAR;
      const t = (-B - Math.sqrt(h)) / A, along = bo + t * bd;
      if (along > 0 && along < len) return t >= 0 ? t : FAR;
    }
    return Math.min(hitBall(o, d, a[0], a[1], a[2], r), hitBall(o, d, b[0], b[1], b[2], r));
  }

  /* The side of the shape that was hit is left in `side`. */
  const side = [0, 1, 0];
  function hitBox(o, d, s) {
    let near = -FAR, far = FAR, axis = 0, sign = 1;
    /* Boxes may be turned, so look at the ray from the box's point of view. */
    const px = o[0] - s.x, pz = o[2] - s.z;
    const p = [px * s.c - pz * s.s, o[1], px * s.s + pz * s.c], v = [d[0] * s.c - d[2] * s.s, d[1], d[0] * s.s + d[2] * s.c];
    const lo = [-s.hw, s.y0, -s.hd], hi = [s.hw, s.y1, s.hd];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(v[i]) < 1e-9) {
        if (p[i] < lo[i] || p[i] > hi[i]) return FAR;
        continue;
      }
      let a = (lo[i] - p[i]) / v[i], b = (hi[i] - p[i]) / v[i], dir = -1;
      if (a > b) { const t = a; a = b; b = t; dir = 1; }
      if (a > near) { near = a; axis = i; sign = dir; }
      if (b < far) far = b;
      if (near > far) return FAR;
    }
    if (near < 0) return FAR;
    side[0] = axis === 0 ? sign * s.c : axis === 2 ? sign * s.s : 0;
    side[1] = axis === 1 ? sign : 0;
    side[2] = axis === 0 ? -sign * s.s : axis === 2 ? sign * s.c : 0;
    return near;
  }

  function hitDrum(o, d, s) {
    let best = FAR;
    const x = o[0] - s.x, z = o[2] - s.z, a = d[0] * d[0] + d[2] * d[2];
    if (a > 1e-9) {
      const b = x * d[0] + z * d[2], h = b * b - a * (x * x + z * z - s.round * s.round);
      if (h >= 0) {
        const t = (-b - Math.sqrt(h)) / a, y = o[1] + d[1] * t;
        if (t >= 0 && y >= s.y0 && y <= s.y1) {
          best = t;
          side[0] = (x + d[0] * t) / s.round; side[1] = 0; side[2] = (z + d[2] * t) / s.round;
        }
      }
    }
    if (d[1] < -1e-6) {
      const t = (s.y1 - o[1]) / d[1], px = x + d[0] * t, pz = z + d[2] * t;
      if (t >= 0 && t < best && px * px + pz * pz <= s.round * s.round) { best = t; side[0] = 0; side[1] = 1; side[2] = 0; }
    }
    return best;
  }
  const hitSolid = (o, d, s) => (s.round ? hitDrum(o, d, s) : hitBox(o, d, s));
  /* The same for a crate or a barrel that stands at p and is turned by rot, although it is not one of the solids. */
  const shapes = {};
  CS.hitThing = function (kind, p, rot, o, d) {
    const list = shapes[kind] || (shapes[kind] = CS.makeSolids([{ kind, x: 0, z: 0, y: 0 }])), s = Math.sin(rot), c = Math.cos(rot), x = o[0] - p.x, z = o[2] - p.z, y = p.up === undefined ? p.y : p.up;
    const a = [x * c - z * s, o[1] - y, x * s + z * c], v = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c];
    return list.reduce((best, q) => Math.min(best, hitSolid(a, v, q)), FAR);
  };

  /* Is this spot on the floor within `pad` of the shape? */
  CS.covers = covers;
  /* For a room that is folded: fold.js. hitSide: which way the side looks that was hit last. */
  Object.assign(CS, { hitSolid, hitBall, hitSide: () => side.slice() });
  function covers(s, x, z, pad) {
    const dx = x - s.x, dz = z - s.z;
    if (s.round) return dx * dx + dz * dz < (s.round + pad) * (s.round + pad);
    return Math.abs(dx * s.c - dz * s.s) < s.hw + pad && Math.abs(dx * s.s + dz * s.c) < s.hd + pad;
  }

  /* ================= finding a way around cover =================
     The floor is split into half-metre squares. Once in a while each player
     floods the grid with "how far is it to me", and enemies walk downhill.      */
  class Grid {
    /* edge: a room with walls, and nothing behind them. */
    constructor(half, solids, edge = 0) {
      this.cell = 0.5;
      this.edge = edge;
      this.half = half;
      this.n = Math.ceil((half * 2) / this.cell);
      this.shut = new Uint8Array(this.n * this.n);
      this.buckets = Array.from({ length: 16 }, () => []);
      this.rebuild(solids);
    }
    rebuild(solids, room = 0.42) {
      this.shut.fill(0);
      if (this.edge) for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) if (Math.max(Math.abs(this.mid(i)), Math.abs(this.mid(j))) > this.edge) this.shut[j * this.n + i] = 1;
      for (const s of solids) {
        /* Lifts and doors move, so the way goes through them. What you built does not count either: they break it. Nor does a bus that drives. */
        if (s.gone || s.y0 > 1.2 || s.lift || s.door || s.built || s.rolls) continue;
        /* Next to a hole in a wall it may be tighter, or nobody finds the way through. */
        const near = s.left ? room * 0.55 : room, r = Math.hypot(s.hw, s.hd) + near, a = this.at(s.x - r), b = this.at(s.x + r), c = this.at(s.z - r), d = this.at(s.z + r);
        for (let j = Math.max(0, c); j <= Math.min(this.n - 1, d); j++)
          for (let i = Math.max(0, a); i <= Math.min(this.n - 1, b); i++) if (covers(s, this.mid(i), this.mid(j), near)) this.shut[j * this.n + i] = 1;
      }
    }
    at(v) { return Math.floor((v + this.half) / this.cell); }
    mid(i) { return (i + 0.5) * this.cell - this.half; }
    inside(i, j) { return i >= 0 && j >= 0 && i < this.n && j < this.n; }
    open(x, z) {
      const i = this.at(x), j = this.at(z);
      return this.inside(i, j) && !this.shut[j * this.n + i];
    }
    nearestOpen(x, z) {
      const i0 = this.at(x), j0 = this.at(z);
      for (let r = 0; r < 6; r++)
        for (let j = j0 - r; j <= j0 + r; j++)
          for (let i = i0 - r; i <= i0 + r; i++)
            if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) === r && this.inside(i, j) && !this.shut[j * this.n + i]) return j * this.n + i;
      return -1;
    }
    flood(x, z, dist) {
      const { n, shut, buckets } = this;
      dist.fill(65535);
      const start = this.nearestOpen(x, z);
      if (start < 0) return dist;
      dist[start] = 0;
      buckets[0].push(start);
      for (let cost = 0, left = 1; left > 0; cost++) {
        const now = buckets[cost & 15];
        while (now.length) {
          const c = now.pop();
          left--;
          if (dist[c] !== cost) continue;
          const i = c % n, j = (c - i) / n;
          for (let q = -1; q <= 1; q++)
            for (let p = -1; p <= 1; p++) {
              if ((!p && !q) || !this.inside(i + p, j + q)) continue;
              const k = c + p + q * n;
              if (shut[k] || (p && q && (shut[c + p] || shut[c + q * n]))) continue;
              const next = cost + (p && q ? 14 : 10);
              if (next < dist[k]) { dist[k] = next; buckets[next & 15].push(k); left++; }
            }
        }
      }
      return dist;
    }
    /* Can something this wide walk straight from A to B? */
    straight(ax, az, bx, bz, slack = 0) {
      const len = Math.hypot(bx - ax, bz - az), steps = Math.ceil(Math.max(0, len - slack) / 0.22);
      for (let s = 1; s <= steps; s++) {
        const t = (s * 0.22) / (len || 1);
        if (t > 1) break;
        if (!this.open(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
      }
      return true;
    }
    /* Which way is downhill from here? Looks a few squares ahead for smooth paths. */
    downhill(x, z, dist, out) {
      const n = this.n;
      let c = this.nearestOpen(x, z);
      if (c < 0 || dist[c] === 65535) return false;
      let gx = this.mid(c % n), gz = this.mid(Math.floor(c / n));
      for (let hop = 0; hop < 7; hop++) {
        const i = c % n, j = Math.floor(c / n);
        let best = c, low = dist[c];
        for (let q = -1; q <= 1; q++)
          for (let p = -1; p <= 1; p++) {
            if (!this.inside(i + p, j + q)) continue;
            const k = c + p + q * n;
            if (dist[k] >= low || (p && q && (this.shut[c + p] || this.shut[c + q * n]))) continue;
            low = dist[k];
            best = k;
          }
        if (best === c) break;
        const nx = this.mid(best % n), nz = this.mid(Math.floor(best / n));
        if (hop && !this.straight(x, z, nx, nz)) break;
        c = best; gx = nx; gz = nz;
      }
      const len = Math.hypot(gx - x, gz - z);
      if (len < 0.02) return false;
      out.x = (gx - x) / len;
      out.z = (gz - z) / len;
      return true;
    }
  }

  /* ================= the game itself ================= */

  /* Who turns up in a wave. Every fifth wave brings the Titan. */
  /* era: the version of the oldest app in this game, so nobody meets an enemy their app cannot draw. bosses: on a boss day a big one comes every second wave. */
  CS.ERA = 28;
  CS.bossWave = (wave, bosses) => wave % 5 === 0 || Boolean(bosses && wave % 2 === 0);
  CS.waveList = function (wave, players, level, rand, era = CS.ERA, bosses = false) {
    const late = era >= 27, newest = era >= 28;
    const boss = CS.bossWave(wave, bosses);
    let total = Math.round((4 + wave * 1.7) * (1 + 0.55 * (players - 1)) * CS.LEVELS[level].count);
    if (boss) total = Math.round(total * 0.6);
    total = clamp(total, 3, 60);
    const weights = [
      ['zombie', 1],
      ['drone', wave < 2 ? 0 : Math.min(0.55, 0.22 + wave * 0.03)],
      ['runner', wave < 3 ? 0 : Math.min(0.7, 0.14 + wave * 0.05)],
      ['brute', wave < 3 ? 0 : Math.min(0.4, 0.05 + wave * 0.025)],
      ['spitter', !late || wave < 4 ? 0 : Math.min(0.34, 0.1 + (wave - 4) * 0.03)],
      ['leaper', !late || wave < 6 ? 0 : Math.min(0.36, 0.1 + (wave - 6) * 0.03)],
      ['riot', !late || wave < 7 ? 0 : Math.min(0.3, 0.08 + (wave - 7) * 0.025)],
      ['splitter', !newest || wave < 3 ? 0 : Math.min(0.26, 0.1 + (wave - 3) * 0.02)],
      ['exploder', !newest || wave < 5 ? 0 : Math.min(0.32, 0.1 + (wave - 5) * 0.025)],
      ['ghost', !newest || wave < 7 ? 0 : Math.min(0.26, 0.08 + (wave - 7) * 0.02)],
      ['medic', !newest || wave < 9 ? 0 : Math.min(0.16, 0.06 + (wave - 9) * 0.012)],
    ];
    const sum = weights.reduce((s, w) => s + w[1], 0), list = [];
    for (let i = 0; i < total; i++) {
      let pick = rand() * sum, kind = 'zombie';
      for (const [k, w] of weights) { if ((pick -= w) <= 0) { kind = k; break; } }
      list.push(kind);
    }
    /* A fixed taste of each new enemy, so no wave is all luck. */
    if (wave === 1) list[list.length - 1] = 'drone';
    if (wave === 3) { list[1] = 'brute'; list[2] = 'runner'; }
    if (late && wave === 4) { list[1] = 'spitter'; list[4] = 'spitter'; }
    if (late && wave === 6) { list[1] = 'leaper'; list[4] = 'leaper'; }
    if (late && wave === 7) { list[1] = 'riot'; list[4] = 'riot'; }
    if (newest && wave === 2) list[2] = 'splitter';
    if (newest && wave === 4) list[2] = 'exploder';
    if (newest && wave === 6) { list[2] = 'ghost'; list[5] = 'ghost'; }
    if (newest && wave === 8) { list[1] = 'medic'; list[5] = 'medic'; }
    if (boss) list.splice(2, 0, 'boss');
    return list;
  };
  /* Boss rush: the big one comes first, and a few small ones with it. */
  CS.rushList = function (n, players, level, rand) {
    const { minions } = CS.BOSSES[CS.RUSH[n - 1]] || CS.BOSSES.arena, total = clamp(Math.round((2 + n) * (1 + 0.5 * (players - 1)) * CS.LEVELS[level].count), 2, 24), few = minions === 'brute' ? 'zombie' : minions, list = ['boss'];
    for (let i = 0; i < total; i++) list.push(rand() < 0.45 ? few : rand() < 0.7 ? 'zombie' : 'runner');
    return list;
  };

  CS.Game = class Game {
    /* twist: what an event does to the game: 'boss' brings more big ones, 'moon' makes everybody light. */
    /* play: '' for ordinary waves, 'rush' for one boss after the other. */
    constructor({ world = 'arena', mode = 'survival', seed = 1, level = 1, rounds = 1, kind = 'fight', size = 2, luck = 1, own = 0, twist = '', play = '' } = {}) {
      const map = CS.MAPS[world];
      this.world = world;
      this.mode = mode;
      this.level = level;
      this.half = map.half;
      this.start = map.start;
      this.burns = map.burns || [];
      /* A house where you walk on the walls and the ceiling: fold.js. */
      if (map.fold && CS.foldUp) CS.foldUp(this);
      this.twist = twist;
      this.era = CS.ERA;
      this.play = play;
      /* Boss rush: how long you have been fighting. The breaks do not count. */
      this.raced = 0;
      this.beaten = false;
      this.pull = twist.includes('moon') ? Math.min(map.pull || 1, 0.5) : map.pull || 1;
      this.rand = CS.random(seed);
      this.time = 0;
      this.wave = 0;
      this.phase = 'rest';
      this.clock = mode === 'survival' ? 3 : 4.4;
      this.counted = 0;
      this.hold = false;
      /* Duels: which round, how many, and how each one ended for you: 'won', 'lost' or 'draw'. */
      this.round = 1;
      this.rounds = rounds;
      this.ends = [];
      this.fresh = true;
      this.wait = false;
      this.host = true;
      this.players = [];
      this.foes = [];
      this.bolts = [];
      this.rings = [];
      this.nades = [];
      /* A boomerang in the air, a black hole, and the doors of a portal gun: see gadgets.js. */
      this.rangs = [];
      this.holes = [];
      this.portals = [];
      this.rockets = [];
      this.mines = [];
      this.fires = [];
      this.spills = [];
      this.ticks = [];
      this.drops = [];
      this.queue = [];
      this.spawnIn = 0;
      this.spawned = 0;
      this.nextId = 1;
      this.floodIn = 0;
      this.left = 0;
      this.props = map.props;
      this.solids = CS.makeSolids(map.props);
      this.zips = map.props.filter((p) => p.to).map((p) => ({ prop: p, a: [p.x, p.y || 0, p.z], b: p.to, len: Math.hypot(p.to[0] - p.x, p.to[1] - (p.y || 0), p.to[2] - p.z) }));
      this.grid = new Grid(Math.max(map.half, 16) + 1, this.solids, map.tight ? map.half - 0.2 : 0);
      this.hears = [];
      this.way = { x: 0, z: 0 };
      /* On a map that somebody made there can be corners nobody gets out of: nothing comes from there. */
      this.reach = map.made ? this.grid.flood(map.start.x, map.start.z, new Uint16Array(this.grid.n * this.grid.n)) : null;
      if (mode === 'team') this.setTeams({ kind, size, luck, own });
      this.calm = Boolean(map.calm);
      if (mode === 'range') this.setRange(map.targets || []);
      if (play === 'base') this.setBase();
      /* A job to do: quest.js. */
      this.quest = CS.QUESTS && CS.QUESTS[play] ? new CS.QUESTS[play](this) : null;
      /* Traps with a switch: traps.js. */
      this.traps = [];
      if (this.layTraps) this.layTraps();
      if (this.layWalls) this.layWalls();
    }

    /* ---------- lifts and doors ----------
       Every phone works these out by itself from where everybody is, so nothing has to be sent. */
    stepMovers(dt) {
      let who = null;
      const near = () => { if (!who) { who = this.players.filter((p) => p.alive).map((p) => ({ x: p.x, z: p.z, y: p.y || 0 })); for (const f of this.foes) if (!f.dead && f.kind === 'human') who.push({ x: f.x, z: f.z, y: f.up }); } return who; };
      for (const s of this.solids) {
        if (s.lift) this.stepLift(s, s.lift, near().some((p) => covers(s, p.x, p.z, 0.05) && p.y > s.y1 - 0.45 && p.y < s.lift.hi + 0.5), dt);
        if (s.door) this.stepDoor(s, s.door, near().some((p) => Math.abs(p.y - s.door.y0) < 1.6 && Math.hypot(p.x - s.x, p.z - s.z) < 1.75), dt);
      }
    }
    /* It waits below until somebody steps on it, stays at the top for a moment, and comes down again. */
    stepLift(s, q, used, dt) {
      const was = s.y1, { speed, rest } = CS.LIFT;
      q.t += dt;
      if (q.go === 'low') { if (!used) q.t = Math.min(q.t, 0); if (used && q.t > 0.5) this.sendLift(s, 'up'); }
      else if (q.go === 'up') { s.y1 = Math.min(q.hi, s.y1 + speed * dt); if (s.y1 >= q.hi) this.sendLift(s, 'high'); }
      else if (q.go === 'high') { if (q.t > (used ? rest : 1.4)) this.sendLift(s, 'down'); }
      else { s.y1 = Math.max(q.lo, s.y1 - speed * dt); if (s.y1 <= q.lo) { this.sendLift(s, 'low'); q.t = -1.8; } }
      s.y0 = s.y1 - q.thick;
      if (s.y1 === was) return;
      const me = this.me;
      if (me && me.alive && me.grounded && me.on === s) { me.y = s.y1; me.eye += s.y1 - was; }
    }
    sendLift(s, go) { s.lift.go = go; s.lift.t = 0; this.emit('lift', { solid: s, go }); }
    /* A door opens for people. Enemies have to beat on it for a while. */
    stepDoor(s, q, used, dt) {
      q.hold -= dt;
      if (used) q.hold = Math.max(q.hold, 0.8);
      if (q.shut > 0.6 && q.hold <= 0) {
        const n = this.foes.filter((f) => { const def = CS.ENEMIES[f.kind]; return !f.dead && f.kind !== 'human' && !def.flies && f.state !== 'rise' && !(f.ice > 0) && Math.abs(f.up - q.y0) < 1.5 && Math.hypot(f.x - s.x, f.z - s.z) < 1 + def.size; }).length;
        if (n) { const was = Math.floor(q.bash / 0.7); q.bash += dt * Math.min(2, 0.7 + n * 0.3); if (Math.floor(q.bash / 0.7) > was) this.emit('thud', { solid: s }); } else q.bash = Math.max(0, q.bash - dt * 0.5);
        if (q.bash > 2.4) { q.bash = 0; q.hold = 7; this.emit('broken', { solid: s }); }
      }
      const open = q.hold > 0;
      if (open !== q.open) { q.open = open; this.emit('door', { solid: s, open }); }
      q.shut = clamp(q.shut + (open ? -dt : dt) / 0.32, 0, 1);
      s.y0 = q.y0 + (1 - q.shut) * (q.y1 - q.y0 - 0.12);
    }

    /* ---------- the practice range ---------- */
    setRange(targets) {
      /* At home nobody fights: no shots, nothing thrown (clanhouse.js). */
      this.phase = this.calm ? 'rest' : 'fight';
      this.clock = 0;
      this.targets = targets.map((q) => ({ ...q, back: 0, f: null }));
    }
    stepRange(dt) {
      for (const q of this.targets) {
        if (q.f && !q.f.dead) {
          const f = q.f;
          /* One of them goes from side to side. */
          if (q.go) { const k = Math.sin(this.time * q.pace); f.x = q.x + q.go * k; f.speed = Math.abs(q.go * q.pace * Math.cos(this.time * q.pace)); }
          f.hp = Math.min(f.max, f.hp + ((f.rest = (f.rest || 0) + dt) > 2.5 ? 400 * dt : 0));
          continue;
        }
        if ((q.back -= dt) > 0) continue;
        q.back = 1.4;
        q.f = this.spawn(q.kind || 'dummy', { x: q.x, z: q.z }, { up: q.y || 0, yaw: q.yaw || 0, look: q.far || 0, target: true });
      }
    }

    on(fn) { this.hears.push(fn); return this; }
    emit(type, data = {}) { for (const fn of this.hears) fn(type, data); }
    get me() { return this.players.find((p) => p.me); }
    get survivors() { return this.players.filter((p) => p.alive); }

    /* ---------- looking and shooting ---------- */

    rayWorld(o, d, range) {
      let t = range, solid = null, n = null;
      if (d[1] < -1e-6) {
        const g = -o[1] / d[1];
        if (g < t) { t = g; n = [0, 1, 0]; }
      }
      for (const s of this.solids) {
        if (s.gone) continue;
        const h = hitSolid(o, d, s);
        if (h < t) { t = h; solid = s; n = side.slice(); }
      }
      return n ? { t, solid, n } : null;
    }

    clear(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) return true;
      const o = [ax, ay, az], d = [dx / len, dy / len, dz / len];
      for (const s of this.solids) if (!s.gone && hitSolid(o, d, s) < len - 0.02) return false;
      return true;
    }

    /* The body parts of an enemy, placed in the world. */
    zones(f) {
      const def = CS.ENEMIES[f.kind], man = f.kind === 'human', k = (def.scale || 1) * (man ? this.sizeOf(f) : 1), low = def.low && f.low > 0.02 ? f.low : 0, yaw = f.yaw + low * (f.lean || 0), c = Math.cos(yaw) * k, s = Math.sin(yaw) * k;
      /* Somebody who slides is closer to the ground, legs first. */
      const mix = (p, q) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * low);
      let list = low ? def.zones.map((z, i) => ({ ...z, a: mix(z.a, def.low[i][0]), b: mix(z.b, def.low[i][1]) })) : def.zones;
      /* Surprise mode: heads like balloons. They grow up from the neck. */
      const head = man && this.mixed && this.mixed.head;
      if (head) list = list.map((z) => (z.part === 'head' ? { ...z, r: z.r * head, a: [z.a[0], z.a[1] + 0.13 * (head - 1), z.a[2]], b: [z.b[0], z.b[1] + 0.13 * (head - 1), z.b[2]] } : z));
      return list.map((z) => ({
        part: z.part, mul: z.mul, r: z.r * k,
        a: [f.x + z.a[0] * c + z.a[2] * s, f.y + z.a[1] * k, f.z - z.a[0] * s + z.a[2] * c],
        b: [f.x + z.b[0] * c + z.b[2] * s, f.y + z.b[1] * k, f.z - z.b[0] * s + z.b[2] * c],
      }));
    }

    /* How big somebody is: everybody at once in Surprise mode, or just the giant. */
    sizeOf(p) { return p.big || this.grown || 1; }
    /* How fast somebody walks: more than 1 is faster. */
    paceOf(p) { return (this.quick || 1) * (this.quest ? this.quest.pace(p) : 1); }

    hitFoe(f, o, d, range) {
      let best = null;
      /* Somebody who looks like a crate is as big as a crate. */
      if (f.thing !== undefined) { const t = CS.hitThing(CS.HIDES[f.thing], f, f.rot || 0, o, d); return t < range ? { t, foe: f, part: 'body', mul: 1 } : null; }
      for (const z of this.zones(f)) {
        const t = hitRod(o, d, z.a, z.b, z.r);
        if (t < range && (!best || t < best.t)) best = { t, foe: f, part: z.part, mul: z.mul };
      }
      return best;
    }

    /* A near miss still counts as a plain body hit, but only if that part of the
       enemy can really be seen from here. It never counts as a headshot.        */
    nearMiss(o, d, range, slack, wall) {
      let best = null;
      for (const f of this.foes) {
        if (f.dead || f.thing !== undefined || f.veil) continue;
        for (const z of this.zones(f))
          for (let i = 0; i <= 2; i++) {
            const k = i / 2, p = [0, 1, 2].map((a) => z.a[a] + (z.b[a] - z.a[a]) * k);
            const v = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
            if (t < 0.3 || t > range) continue;
            const off = Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t);
            const behind = wall && wall.solid && wall.t < t - z.r, angle = Math.atan2(behind ? off : Math.max(0, off - z.r), t);
            if (angle < slack && (!best || angle < best.angle) && p[1] > 0.05 && this.clear(o[0], o[1], o[2], p[0], p[1], p[2])) best = { angle, t, foe: f, part: 'body', mul: Math.min(1, z.mul), at: p };
          }
      }
      return best;
    }

    /* Everything along one bullet's path, nearest first. */
    trace(o, d, { range = 90, slack = 0, pierce = 1 } = {}) {
      const wall = this.rayWorld(o, d, range), limit = wall ? wall.t : range, hits = [];
      for (const f of this.foes) {
        if (f.dead) continue;
        const h = this.hitFoe(f, o, d, limit);
        if (h) hits.push(h);
      }
      hits.sort((a, b) => a.t - b.t);
      if (!hits.length && slack) {
        const near = this.nearMiss(o, d, range, slack, wall);
        if (near) hits.push(near);
      }
      hits.length = Math.min(hits.length, pierce);
      for (const h of hits) h.at = h.at || [o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t];
      let drop = null;
      for (const p of this.drops) {
        const t = hitBall(o, d, p.x, 0.45, p.z, 0.42);
        if (t < limit && !hits.some((h) => h.t < t)) drop = p;
      }
      return { hits, drop, wall: hits.length >= pierce && hits.length ? null : wall, end: [o[0] + d[0] * limit, o[1] + d[1] * limit, o[2] + d[2] * limit] };
    }

    /* ---------- moving without walking through things ---------- */

    /* high: how far the feet are off the ground. Whatever is below them, or well overhead, does not stop you. */
    slide(p, r, high = 0) {
      for (const s of this.solids) {
        if (s.gone || s.y0 > high + HEAD || high >= s.y1 - STEP) continue;
        const wx = p.x - s.x, wz = p.z - s.z;
        if (s.round) {
          const d = Math.hypot(wx, wz), room = s.round + r;
          if (d < room) { p.x = s.x + ((d ? wx / d : 1) * room); p.z = s.z + ((d ? wz / d : 0) * room); }
          continue;
        }
        let lx = wx * s.c - wz * s.s, lz = wx * s.s + wz * s.c;
        const cx = clamp(lx, -s.hw, s.hw), cz = clamp(lz, -s.hd, s.hd), dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          lx = cx + (dx / d) * r;
          lz = cz + (dz / d) * r;
        } else if (s.hw - Math.abs(lx) < s.hd - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * (s.hw + r); /* The middle is inside: leave by the nearest side. */
        else lz = (lz < 0 ? -1 : 1) * (s.hd + r);
        p.x = s.x + lx * s.c + lz * s.s;
        p.z = s.z - lx * s.s + lz * s.c;
      }
      if (this.half) {
        p.x = clamp(p.x, -this.half + r, this.half - r);
        p.z = clamp(p.z, -this.half + r, this.half - r);
      }
    }

    /* What feet at height y would stand on here. The thing itself is left in `this.under`. */
    floorAt(x, z, y, pad = 0.14) {
      let h = 0;
      this.under = null;
      for (const s of this.solids) {
        if (s.gone || s.tall || s.y1 <= h || s.y1 > y + STEP || !covers(s, x, z, pad)) continue;
        h = s.y1;
        this.under = s;
      }
      return h;
    }

    /* Feet of everyone who walks: up a wall after you, down again when nothing is under them. */
    footing(f, def, dt, p) {
      let top = 0;
      const up = CLIMB[f.kind];
      if (up && p && p.y > f.up + (f.climbing ? 0.02 : 0.5) && Math.hypot(p.x - f.x, p.z - f.z) < 7)
        for (const s of this.solids) if (!s.gone && !s.tall && !s.blast && s.y0 < f.up + 1 && s.y1 > f.up + STEP - 0.01 && s.y1 < p.y + 0.7 && covers(s, f.x, f.z, def.size + 0.08)) top = Math.max(top, s.y1);
      f.climbing = top > 0;
      if (top) { f.up = Math.min(top, f.up + up * dt); f.vy = 0; return; }
      const floor = this.floorAt(f.x, f.z, f.up, def.size * 0.9);
      if (f.vy <= 0 && f.up <= floor) { f.up = Math.min(floor, f.up + 3 * dt); f.vy = 0; return; }
      f.vy -= FALL * this.pull * dt;
      f.up += f.vy * dt;
      if (f.vy <= 0 && f.up < floor) { f.up = floor; f.vy = 0; }
    }

    /* Can this one's arms get to you, whichever of you stands higher? */
    touches(f, def, p) {
      const gap = p.y - f.up;
      if (gap > def.height * (f.kind === 'boss' ? 0.86 : 0.75) || gap < -1.5) return false;
      return this.clear(f.x, f.up + (gap > 0.3 ? def.height * 0.75 : 1), f.z, p.x, p.y + (gap > 0.3 ? 0.9 : 1), p.z);
    }

    /* ---------- waves ---------- */

    startWave() {
      this.wave++;
      this.phase = 'fight';
      this.hold = false;
      this.queue = this.play === 'rush' ? CS.rushList(this.wave, this.players.length || 1, this.level, this.rand) : CS.waveList(this.wave, this.players.length || 1, this.level, this.rand, this.era, this.twist.includes('boss'));
      this.spawnIn = 0;
      this.spawned = 0;
      this.left = this.queue.length;
      this.emit('wave', { wave: this.wave, boss: this.queue.includes('boss') });
      if (this.host && CS.ROCKET_WAVES.includes(this.wave)) this.placeRocket();
    }
    /* Whose turn it is: the big one of this map, or in a boss rush the next in the row. */
    get lair() { return this.quest ? this.quest.lair : this.play === 'rush' ? CS.RUSH[clamp(this.wave, 1, CS.RUSH.length) - 1] : CS.BOSSES[CS.baseOf(this.world)] ? CS.baseOf(this.world) : 'arena'; }

    endWave() {
      if (this.play === 'rush' && this.wave >= CS.RUSH.length) { this.win(); return; }
      this.phase = 'rest';
      this.clock = this.play === 'rush' ? 9 : this.core ? CS.BASE.rest : 12;
      if (this.core) { this.metal += CS.BASE.each + CS.BASE.more * this.wave; this.pickSides(); }
      this.restoreBarrels();
      this.emit('cleared', { wave: this.wave });
    }

    /* The last of the big ones is down. */
    win() { this.phase = 'over'; this.beaten = true; this.emit('rushed', { time: this.raced }); }

    stepPhase(dt) {
      if (this.mode === 'team') { this.stepTeam(dt); return; }
      if (this.mode === 'range') { this.stepRange(dt); return; }
      if (this.phase === 'over') return;
      if (this.mode !== 'survival') { this.stepDuel(dt); return; }
      /* Whoever is just back cannot be hurt for a moment, but only for a moment. In ordinary waves finds.js counts this. */
      if ((this.quest || this.core) && this.me && this.me.safe > 0) this.me.safe = Math.max(0, this.me.safe - dt);
      if (this.quest) { this.quest.step(dt); return; }
      if (this.core) { this.stepBase(dt); if (this.phase === 'over') return; } else if (this.players.length && !this.players.some((p) => p.alive)) {
        this.phase = 'over';
        this.emit('over', {});
        return;
      }
      if (this.phase === 'rest') {
        if (!this.hold || this.clock > 3.05) this.clock -= dt;
        this.count();
        if (this.host && this.clock <= 0) this.startWave();
        return;
      }
      if (this.play === 'rush') this.raced += dt;
      if (!this.host) return;
      const alive = this.foes.filter((f) => !f.dead).length;
      this.left = alive + this.queue.length;
      this.spawnIn -= dt;
      if (this.queue.length && this.spawnIn <= 0 && alive < Math.min(this.core ? 18 : 24, 9 + this.wave + 4 * this.players.length)) {
        this.spawn(this.queue.shift());
        this.spawned++;
        this.spawnIn = this.spawned < 3 ? 0.35 : Math.max(0.5, 1.9 - this.wave * 0.09);
      }
      if (!this.queue.length && !alive) this.endWave();
    }

    /* 3, 2, 1 before a wave or a round. */
    count() {
      const n = Math.ceil(this.clock);
      if (n > 3 || this.hold) { this.counted = 0; return; }
      if (n > 0 && n !== this.counted) { this.counted = n; this.emit('count', { n }); }
    }

    /* ---------- duels, round by round ---------- */

    get won() { return this.ends.filter((e) => e === 'won').length; }
    get lost() { return this.ends.filter((e) => e === 'lost').length; }

    stepDuel(dt) {
      const me = this.me;
      if (this.phase === 'fight') { if (me && !me.alive) this.endRound('lost'); return; }
      const was = this.clock;
      this.clock -= dt;
      if (!this.fresh && this.clock <= 3.4) this.newRound();
      /* Two phones start a round together: the quicker one waits for the other. */
      if (this.wait && was >= 3.1 && this.clock < 3.1) this.clock = 3.1;
      this.count();
      if (this.clock > 0) return;
      this.phase = 'fight';
      this.counted = 0;
      this.emit('go', { round: this.round });
    }
    endRound(how) {
      if (this.phase !== 'fight') return;
      this.ends[this.round - 1] = how;
      const last = this.round >= this.rounds;
      this.phase = last ? 'over' : 'rest';
      this.clock = CS.DUEL_PAUSE;
      this.fresh = false;
      this.emit('round', { how, round: this.round, last });
      if (last) this.emit('match', {});
    }
    /* You both went down at once, which the other phone tells us a moment later. */
    drawn(round) { if (this.ends[round - 1] === 'lost') { this.ends[round - 1] = 'draw'; this.emit('draw', { round }); } }
    /* Everyone back to their corner, with full health and full magazines. */
    newRound() {
      this.round++;
      this.fresh = true;
      this.bolts = [];
      this.rings = [];
      this.nades = [];
      this.rockets = [];
      this.fires = [];
      this.spills = [];
      this.ticks = [];
      if (this.clearGadgets) this.clearGadgets();
      this.restoreBarrels();
      const me = this.me, side = me && me.side ? 1 : 0;
      if (me) me.refill(CS.DUEL_SPOTS[side]);
      const f = this.foes.find((q) => q.kind === 'human' && !q.dead), info = this.foeInfo, spot = info && info.remote ? CS.DUEL_SPOTS[1 - side] : CS.DUEL_SPOTS[2];
      if (f) Object.assign(f, { x: spot.x, z: spot.z, tx: spot.x, tz: spot.z, vx: 0, vz: 0, up: 0, tup: 0, vy: 0, hp: f.max, bot: null, fire: null, cheer: undefined });
      else if (info) this.spawn('human', spot, { ...info });
      this.emit('fresh', { round: this.round });
    }

    /* Early waves come from in front of you. Later ones come from all around. */
    spawnSpot(kind) {
      const own = (this.core && this.baseSpot(kind)) || (this.quest && this.quest.spot(kind));
      if (own) return own;
      const near = this.survivors, p = near[Math.floor(this.rand() * near.length)] || { x: 0, z: 0, yaw: 0 };
      const wide = Math.min(Math.PI, 0.75 + this.wave * 0.22), def = CS.ENEMIES[kind];
      for (let go = 0; go < 40; go++) {
        const open = go > 20 ? Math.PI : wide, a = p.yaw + (this.rand() * 2 - 1) * open, far = (this.half ? 10 : 7.5) + this.rand() * 5;
        const x = p.x - Math.sin(a) * far, z = p.z - Math.cos(a) * far;
        if (this.half && (Math.abs(x) > this.half - 1.2 || Math.abs(z) > this.half - 1.2)) continue;
        if (near.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue;
        if (this.reach && !def.flies && this.grid.inside(this.grid.at(x), this.grid.at(z)) && this.reach[this.grid.at(z) * this.grid.n + this.grid.at(x)] === 65535) continue;
        if (!def.flies && this.grid.inside(this.grid.at(x), this.grid.at(z)) && !this.grid.open(x, z)) continue;
        return { x, z };
      }
      const a = this.rand() * Math.PI * 2, spot = { x: p.x + Math.sin(a) * 8, z: p.z + Math.cos(a) * 8 };
      this.slide(spot, def.size);
      return spot;
    }

    spawn(kind, spot = this.spawnSpot(kind), extra = {}) {
      const def = CS.ENEMIES[kind], crowd = 0.6 * (this.players.length - 1), tough = kind === 'boss' ? (this.quest ? this.quest.tough(kind) : this.play === 'rush' ? 0.6 + this.wave * 0.12 : 1 + (this.wave / 5 - 1) * 0.45) + crowd : this.core ? CS.BASE.tough(this.wave) : this.quest ? this.quest.tough(kind) : 1 + Math.max(0, this.wave - 4) * 0.045;
      const p = this.survivors[0] || { x: 0, z: 0 };
      const f = {
        id: this.nextId++, kind, x: spot.x, z: spot.z, y: 0, up: 0, vx: 0, vy: 0, vz: 0,
        yaw: Math.atan2(p.x - spot.x, p.z - spot.z), hp: Math.round(def.hp * tough), max: Math.round(def.hp * tough),
        state: 'rise', t: 0, n: 0, pace: 0, next: def.flies ? 0.8 + this.rand() * 1.4 : 3.5, flash: 0, dead: false,
        gait: 0.88 + this.rand() * 0.26, look: Math.floor(this.rand() * 1000), turn: this.rand() < 0.5 ? -1 : 1, angle: this.rand() * 6.28, ...(kind === 'boss' ? { base: this.lair } : {}), ...extra,
      };
      this.setHeight(f);
      if (kind === 'human') { const { hp, max, ...rest } = extra; this.foeInfo = rest; }
      this.foes.push(f);
      this.emit('spawn', { foe: f });
      return f;
    }

    /* Zombies climb out of the ground, heavies drop from the sky, drones fly in. */
    setHeight(f) {
      const def = CS.ENEMIES[f.kind], k = f.state === 'rise' ? clamp(f.t / def.rise, 0, 1) : 1;
      if (def.flies) f.y = (f.fly || def.flies) + (1 - k) * (1 - k) * 7 + Math.sin(this.time * 2.1 + f.look) * 0.12;
      else if (f.kind === 'human') f.y = f.up;
      else if (f.kind === 'brute' || f.kind === 'boss') f.y = f.up + 14 * Math.max(0, 1 - (k / 0.62) * (k / 0.62)) + this.airborne(f) * 3.6;
      else f.y = f.up - def.height * (1 - k) * (1 - k * 0.4);
    }

    /* ---------- one tick ---------- */

    step(dt) {
      this.time += dt;
      this.stepMovers(dt);
      this.stepPhase(dt);
      if (this.mode !== 'team' && (this.floodIn -= dt) <= 0) {
        this.floodIn = 0.25;
        for (const p of this.players) p.flow = this.grid.flood(p.x, p.z, p.flow || new Uint16Array(this.grid.n * this.grid.n));
      }
      for (const f of this.foes) if (!f.dead) this.stepFoe(f, dt);
      this.spread();
      this.stepBolts(dt);
      this.stepRings(dt);
      this.stepNades(dt);
      this.stepRockets(dt);
      if (this.stepGadgets) this.stepGadgets(dt);
      if (this.stepExtras) this.stepExtras(dt);
      this.stepMines(dt);
      this.stepFires(dt);
      if (this.traps.length) this.stepTraps(dt);
      if (this.stepWalls) this.stepWalls(dt);
      if (this.spills.length) this.stepSpills(dt);
      if (this.ticks.length) this.stepTicks(dt);
      this.stepDrops(dt);
      for (const s of this.solids) if (s.lit && !s.gone && (s.lit.t -= dt) <= 0) this.burst(s, s.lit.credit);
      if (this.foes.some((f) => f.dead)) this.foes = this.foes.filter((f) => !f.dead);
    }

    setState(f, state) {
      f.state = state;
      f.t = 0;
      f.done = f.fell = false;
      if (state === 'attack' || state === 'charge' || state === 'throw') this.emit('windup', { foe: f });
      if (state === 'roar') this.emit('roar', { foe: f });
    }

    stepFoe(f, dt) {
      const def = CS.ENEMIES[f.kind], ox = f.x, oz = f.z;
      f.flash = Math.max(0, f.flash - dt);
      if (f.fire) this.scorch(f, dt);
      if (f.dead) return;
      /* Frozen solid: everything about it stops, even a blow halfway through. */
      if (f.ice > 0 && f.state !== 'rise') {
        f.vx = f.vz = f.speed = 0;
        if ((f.ice -= dt) <= 0) this.emit('thaw', { foe: f });
        return;
      }
      f.t += dt;
      /* Knocked back by a bat or a hammer. */
      if (f.shove) {
        const s = f.shove;
        f.x += s.x * dt; f.z += s.z * dt;
        s.x = damp(s.x, 0, 5, dt); s.z = damp(s.z, 0, 5, dt);
        this.slide(f, def.size * 0.95, f.up);
        if (Math.hypot(s.x, s.z) < 0.2) f.shove = null;
      }
      if (f.state === 'rise') {
        if ((f.kind === 'brute' || f.kind === 'boss') && !f.done && f.t >= def.rise * 0.62) { f.done = true; this.emit('land', { foe: f }); }
        if (f.t >= def.rise) this.setState(f, 'move');
      } else if (this.host && !f.remote) {
        this.think(f, def, dt);
        /* Busy with something else, such as a swing or a stagger: no climbing, but the ground still counts. */
        if (!def.flies && !def.floats && f.kind !== 'human' && f.state !== 'move' && !f.boing && !this.airborne(f) && !(f.kind === 'leaper' && f.hop)) this.footing(f, def, dt, null);
      }
      else this.follow(f, dt);
      this.setHeight(f);
      if (f.kind === 'boss' && f.state === 'throw') this.comeDown(f, def, dt);
      /* The blow lands partway through the swing, and only if you are still there. */
      if (f.state === 'attack' && !f.done && f.t >= def.windup) { f.done = true; this.strike(f, def); }
      if (def.mends && f.state === 'charge' && !f.done && f.t >= def.charge) { f.done = true; this.mend(f, def); }
      const went = Math.hypot(f.x - ox, f.z - oz);
      f.speed = damp(f.speed || 0, went / Math.max(dt, 1e-4), 12, dt);
      f.pace += went;
    }

    follow(f, dt) {
      if (f.tx === undefined) return;
      /* It went through a portal over there. */
      if (f.kind !== 'human' && Math.hypot(f.tx - f.x, f.tz - f.z) > 3.4) { f.x = f.tx; f.z = f.tz; if (f.tup !== undefined) f.up = f.tup; this.emit('snapped', { foe: f }); }
      f.x = damp(f.x, f.tx, 9, dt);
      f.z = damp(f.z, f.tz, 9, dt);
      f.yaw += wrap(f.tyaw - f.yaw) * (1 - Math.exp(-10 * dt));
      if (f.tfly !== undefined) f.fly = damp(f.fly || f.tfly, f.tfly, 5, dt);
      if (f.tup !== undefined) f.up = Math.abs(f.tup - f.up) < 0.01 ? f.tup : damp(f.up, f.tup, 12, dt);
    }

    target(f) {
      if (this.core) return this.baseTarget(f);
      const job = this.quest && this.quest.target(f);
      if (job) return job;
      let best = null, low = FAR;
      for (const p of this.players) {
        if (!p.alive || p.away || (p.veil > 0 && f.kind !== 'human' && this.hidden(p, f.x, f.z))) continue;
        let d = Math.hypot(p.x - f.x, p.z - f.z);
        if (p.id === f.goal) d *= 0.8;
        if (d < low) { low = d; best = p; }
      }
      f.goal = best && best.id;
      return best;
    }

    face(f, want, rate, dt) {
      const off = wrap(want - f.yaw), most = rate * dt;
      f.yaw = wrap(f.yaw + clamp(off, -most, most));
    }

    think(f, def, dt) {
      if (f.target || f.boing) return;
      if (f.kind === 'human') return f.seat === undefined ? this.thinkBot(f, def, dt) : this.thinkSeat(f, def, dt);
      if (f.state === 'stun') { if (f.t >= 0.5) this.setState(f, 'move'); return; }
      const p = this.target(f);
      if (!p) return;
      const dx = p.x - f.x, dz = p.z - f.z, dist = Math.hypot(dx, dz) || 0.001, aim = Math.atan2(dx, dz);
      const speed = def.speed * (f.kind === 'boss' ? CS.BOSSES[f.base].speed || 1 : 1) * f.gait * (1 + Math.min(this.wave, 20) * 0.025) * CS.LEVELS[this.level].speed;
      if (def.flies) return this.thinkDrone(f, def, p, dx, dz, dist, aim, speed, dt);
      if (f.state === 'attack') {
        if (f.t < def.windup * 0.6) this.face(f, aim, 3, dt);
        if (f.t >= def.swing) this.setState(f, 'move');
        return;
      }
      if (f.kind === 'leaper' && (f.state === 'charge' || f.state === 'throw')) { this.pounce(f, def, p, dist, aim, dt); return; }
      /* It cannot stop itself any more. */
      if (def.bang && f.state === 'charge') {
        this.face(f, aim, 6, dt);
        if (dist > 0.9) { f.x += (dx / dist) * speed * 0.45 * dt; f.z += (dz / dist) * speed * 0.45 * dt; this.slide(f, def.size * 0.95, f.up); }
        if (f.t >= def.charge) this.kill(f, { part: 'blast' });
        return;
      }
      if (def.mends && f.state === 'charge') { if (f.t >= def.charge + 0.4) { f.next = def.pause * (0.8 + this.rand() * 0.5); this.setState(f, 'move'); } return; }
      if (f.state === 'charge') {
        this.face(f, aim, 5, dt);
        if (f.t >= def.charge) { this.spit(f, def, p, dist); f.next = def.pause * (0.8 + this.rand() * 0.6); this.setState(f, 'move'); }
        return;
      }
      if (f.state === 'throw') {
        this.trick(f, def, p, dist, aim, dt);
        return;
      }
      if (f.state === 'roar') {
        if (!f.done && f.t >= 0.8) { f.done = true; const { minions } = CS.BOSSES[f.base], more = Math.min(3, Math.floor(this.wave / 5)); for (let i = 0; i < (minions === 'brute' || minions === 'riot' ? 1 + (more > 1 ? 1 : 0) : minions === 'drone' || minions === 'exploder' ? 1 + more : 2 + more); i++) this.queue.unshift(minions); this.spawnIn = 0; }
        if (f.t >= 1.6) this.setState(f, 'move');
        return;
      }
      const close = def.slam ? def.slam * 0.72 : def.reach;
      if (this.core && this.gnawAt(f, def, p, aim, dt)) return;
      if (dist <= close && !f.climbing && this.touches(f, def, p)) { f.n = (f.n + 1) % 100; this.setState(f, def.bang ? 'charge' : 'attack'); return; }
      if (def.floats) { this.haunt(f, p, dx / dist, dz / dist, speed, dt); return; }
      /* Somebody near it is hurt. */
      let pals = 0;
      if (def.mends) {
        let hurt = 0;
        for (const q of this.foes) if (q !== f && !q.dead && q.kind !== 'medic' && Math.hypot(q.x - f.x, q.z - f.z) < 14) { pals++; if (q.hp < q.max * 0.9 && q.state !== 'rise' && Math.hypot(q.x - f.x, q.z - f.z) < def.mends) hurt++; }
        if ((f.next -= dt) <= 0) { if (hurt) { f.n = (f.n + 1) % 100; this.setState(f, 'charge'); return; } f.next = 0.4; }
      }
      if (f.kind === 'boss' && (f.next -= dt) <= 0) {
        f.next = 6 + this.rand() * 3;
        f.n = (f.n + 1) % 100;
        if (f.n % 3 === 0) { this.setState(f, 'roar'); return; }
        if (dist > 5 || p.y > 3) { this.setState(f, 'throw'); return; }
      }
      let sight = false;
      if (def.spits || def.leaps) {
        f.next -= dt;
        /* Looking takes time, so not every frame. */
        if (((f.peek = (f.peek || this.rand() * 0.2) - dt)) <= 0) { f.peek = 0.2; f.sees = dist < 14 && this.clear(f.x, f.up + def.height * 0.9, f.z, p.x, p.y + 1.2, p.z); }
        sight = f.sees;
      }
      if (def.spits && f.next <= 0 && sight && dist < def.spits) { f.n = (f.n + 1) % 100; this.setState(f, 'charge'); return; }
      /* It jumps to get up to you, and now and then just to get there faster. */
      if (def.leaps && f.next <= 0 && dist < def.leaps && dist > (p.y > f.up + 0.8 ? 1.2 : 3) && (p.y > f.up + 0.8 || sight)) { f.n = (f.n + 1) % 100; this.setState(f, 'charge'); return; }
      /* Walk straight at you if the way is open, otherwise around the cover. */
      const way = this.way, high = p.y > 0.5 && (f.up > 0.4 || (p.flow && p.flow[this.grid.nearestOpen(f.x, f.z)] <= 45));
      /* You are up on something and it is right below: come straight at you, and climb. */
      if (!high && !this.grid.straight(f.x, f.z, p.x, p.z, 0.7) && p.flow && this.grid.downhill(f.x, f.z, p.flow, way)) { /* way is set */ } else { way.x = dx / dist; way.z = dz / dist; }
      let sway = 0;
      if (f.kind === 'runner' && dist > 3) sway = Math.sin(this.time * 3 + f.look) * 0.55;
      if (f.kind === 'zombie') sway = Math.sin(this.time * 1.1 + f.look) * 0.18;
      if (f.kind === 'splitter' || f.kind === 'mini') sway = Math.sin(this.time * 2.2 + f.look) * 0.3;
      /* The one that spits likes to keep its distance, and so does the healer while there is somebody to hide behind. */
      if ((def.spits && sight && dist < 7.5) || (pals && dist < 7.5)) { const back = dist < 5 ? -0.8 : 0, side = Math.sin(this.time * 0.8 + f.look) * 0.8; const x = way.x, z = way.z; way.x = x * back + z * side; way.z = z * back - x * side; }
      const wx = way.x + way.z * sway, wz = way.z - way.x * sway, wl = Math.hypot(wx, wz) || 1;
      f.vx = damp(f.vx, (wx / wl) * speed, 5, dt);
      f.vz = damp(f.vz, (wz / wl) * speed, 5, dt);
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      this.slide(f, def.size * 0.95, f.up);
      this.footing(f, def, dt, p);
      /* Behind a plate it always turns to you, but slowly: that is your chance. */
      this.face(f, def.plate || (def.spits && sight) ? aim : Math.atan2(f.vx, f.vz), def.plate ? 1.35 : def.slam ? 2.2 : 5, dt);
    }

    /* Straight at you, through whatever is in between, up to where you are. */
    haunt(f, p, nx, nz, speed, dt) {
      const sway = Math.sin(this.time * 1.3 + f.look) * 0.35;
      f.vx = damp(f.vx, (nx + nz * sway) * speed, 3, dt);
      f.vz = damp(f.vz, (nz - nx * sway) * speed, 3, dt);
      f.x += f.vx * dt; f.z += f.vz * dt;
      if (this.half) { f.x = clamp(f.x, -this.half + 0.4, this.half - 0.4); f.z = clamp(f.z, -this.half + 0.4, this.half - 0.4); }
      f.up += clamp(p.y - f.up, -1.6 * dt, 1.6 * dt);
      this.face(f, Math.atan2(nx, nz), 4, dt);
    }
    /* Every phone shows it, the one that runs the enemies counts it. */
    mend(f, def) {
      const list = this.foes.filter((q) => q !== f && !q.dead && q.kind !== 'human' && Math.hypot(q.x - f.x, q.z - f.z) < def.mends + 0.5);
      if (this.host) for (const q of list) q.hp = Math.min(q.max, Math.round(q.hp + q.max * (q.kind === 'boss' ? 0.04 : 0.35)));
      this.emit('mend', { foe: f, list });
    }
    /* The exploder goes off, whether you shot it or it got to you. Everybody's own phone works out what it does to them. */
    goOff(f, def, info) {
      const me = this.me, y = f.y + 0.9, mine = me && info.by === me.id;
      this.blast(f.x, y, f.z, def.bang, 130, mine ? { by: me.id, weapon: 'exploder' } : null);
      if (this.core && this.host) this.blastBase(f.x, f.z, def.bang, def.dmg * 2);
      if (this.quest && this.host) this.quest.blast(f.x, f.z, def.bang, def.dmg * 2);
      if (!me || !me.alive) return;
      const d = Math.hypot(me.x - f.x, Math.max(0, Math.abs(me.y - f.up) - 0.6), me.z - f.z);
      if (d < def.bang && this.clear(f.x, y, f.z, me.x, me.y + 1, me.z)) me.hurt(def.dmg * (1 - (0.7 * d) / def.bang), f.x, f.z);
    }

    /* A green blob in a bow, at where you will be. */
    spit(f, def, p, dist) {
      const T = clamp(dist / 10.5, 0.35, 1), y = f.up + 1.5, x0 = f.x + Math.sin(f.yaw) * 0.45, z0 = f.z + Math.cos(f.yaw) * 0.45, x = p.x + (p.vx || 0) * T * 0.6, z = p.z + (p.vz || 0) * T * 0.6;
      this.addBolt({ id: this.nextId++, kind: 'spit', x: x0, y, z: z0, vx: (x - x0) / T, vy: (p.y + 0.7 - y + 0.5 * GRAVITY * T * T) / T, vz: (z - z0) / T, dmg: def.dmg }, true);
    }
    /* Down low for a moment, then a jump that ends where you are, on a roof if need be. */
    pounce(f, def, p, dist, aim, dt) {
      if (f.state === 'charge') {
        this.face(f, aim, 9, dt);
        if (f.t < def.charge) return;
        const g = FALL * this.pull, rise = p.y - f.up, top = Math.max(rise, 0) + 0.9, T = Math.sqrt((2 * top) / g) + Math.sqrt((2 * (top - rise)) / g), far = Math.max(0.2, dist - 0.7), v = Math.min(far / T, 13);
        f.hop = { vx: ((p.x - f.x) / dist) * v, vz: ((p.z - f.z) / dist) * v };
        f.vy = Math.sqrt(2 * g * top);
        this.setState(f, 'throw');
        this.emit('leap', { foe: f });
        return;
      }
      const h = f.hop || { vx: 0, vz: 0 };
      f.x += h.vx * dt; f.z += h.vz * dt;
      this.slide(f, def.size * 0.95, f.up);
      f.vy -= FALL * this.pull * dt;
      f.up += f.vy * dt;
      const floor = this.floorAt(f.x, f.z, f.up, def.size * 0.9);
      if ((f.vy > 0 || f.up > floor) && f.t < 3) return;
      f.up = Math.max(floor, 0); f.vy = f.vx = f.vz = 0; f.hop = null;
      f.next = def.pause * (0.7 + this.rand() * 0.6);
      this.emit('pounced', { foe: f });
      this.setState(f, dist < def.reach + 0.4 && this.touches(f, def, p) ? 'attack' : 'move');
    }

    /* Drones circle just out of reach, light up, then fire a slow bolt you can dodge. */
    thinkDrone(f, def, p, dx, dz, dist, aim, speed, dt) {
      this.face(f, aim, 5, dt);
      f.angle += f.turn * dt * 0.35;
      const gx = p.x + Math.sin(f.angle) * def.range, gz = p.z + Math.cos(f.angle) * def.range;
      const hx = gx - f.x, hz = gz - f.z, hl = Math.hypot(hx, hz) || 1, push = f.state === 'charge' ? 0.15 : Math.min(1, hl);
      f.vx = damp(f.vx, (hx / hl) * speed * push, 2.5, dt);
      f.vz = damp(f.vz, (hz / hl) * speed * push, 2.5, dt);
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      if (this.half) { f.x = clamp(f.x, -this.half, this.half); f.z = clamp(f.z, -this.half, this.half); }
      /* Climb over anything tall instead of flying through it. */
      let floor = 0;
      for (const s of this.solids) if (!s.gone && covers(s, f.x, f.z, 0.9)) floor = Math.max(floor, s.y1);
      f.fly = damp(f.fly || def.flies, Math.max(def.flies + p.y * 0.8, floor + 0.8), 3, dt);
      if (f.state === 'charge') {
        if (f.t >= def.charge) {
          const from = [f.x + Math.sin(f.yaw) * 0.3, f.y - 0.05, f.z + Math.cos(f.yaw) * 0.3], to = [p.x, p.y + 1.2, p.z];
          const v = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...v) || 1, fast = Math.min(13, 8 + this.wave * 0.25);
          this.addBolt({ id: this.nextId++, kind: 'plasma', x: from[0], y: from[1], z: from[2], vx: (v[0] / len) * fast, vy: (v[1] / len) * fast, vz: (v[2] / len) * fast, dmg: def.dmg }, true);
          f.next = def.pause * (0.8 + this.rand() * 0.6) * (p.hush ? 1.4 : 1);
          this.setState(f, 'move');
        }
        return;
      }
      f.next -= dt;
      if (f.next <= 0 && dist < 14 && this.clear(f.x, f.y, f.z, p.x, p.y + 1.2, p.z)) { f.n = (f.n + 1) % 100; this.setState(f, 'charge'); }
    }

    lob(f, p, dist, { kind = 'rock', dmg = 30, x = p.x, z = p.z } = {}) {
      const T = clamp(dist / 9, 0.7, 1.5), y = 3.4, g = GRAVITY * (FLY[kind].g || 1);
      this.addBolt({ id: this.nextId++, kind, x: f.x, y, z: f.z, vx: (x - f.x) / T, vy: (p.y + 0.3 - y + 0.5 * g * T * T) / T, vz: (z - f.z) / T, dmg }, true);
    }

    /* ---------- what a boss does from afar ----------
       Every third move it roars, and of the other two one is its own trick and one a rock.
       It follows from the count that travels with it, so all phones agree on which it is.   */
    trickOf(f) { return f.n % 3 === 1 ? (CS.BOSSES[f.base] || CS.BOSSES[this.lair]).trick : 'rocks'; }
    /* 0 on the ground, up to 1 halfway through a leap. */
    airborne(f) {
      if (f.kind !== 'boss' || f.state !== 'throw' || this.trickOf(f) !== 'leap') return 0;
      const { at, till } = TRICKS.leap, k = (f.t - at) / (till - at);
      return k > 0 && k < 1 ? 4 * k * (1 - k) : 0;
    }
    /* What a charge does to something you look after. */
    ram(f, def, q) { const blow = { ...def, slam: 2.8, dmg: q.dmg }; if (this.core) this.bite(f, blow); if (this.quest) this.quest.bite(f, blow); }
    /* Only on the phone that runs the enemies. */
    trick(f, def, p, dist, aim, dt) {
      const kind = this.trickOf(f), q = TRICKS[kind], now = !f.done && f.t >= q.at;
      if (!(['leap', 'charge', 'spin', 'yoyo', 'gust'].includes(kind) && f.t > q.at) && kind !== 'quake') this.face(f, aim, kind === 'laser' ? 1.6 : 2, dt);
      if (now) f.done = true;
      if (now && kind === 'rocks') this.lob(f, p, dist);
      /* One at you, one where you are going, and one beside you. */
      if (now && kind === 'snow') {
        const nx = (p.z - f.z) / (dist || 1), nz = -(p.x - f.x) / (dist || 1), side = this.rand() < 0.5 ? 2.6 : -2.6, goes = Math.hypot(p.vx || 0, p.vz || 0) > 0.8;
        for (const [x, z] of [[p.x, p.z], goes ? [p.x + p.vx * 0.9, p.z + p.vz * 0.9] : [p.x - nx * side, p.z - nz * side], [p.x + nx * side, p.z + nz * side]]) this.lob(f, p, dist, { kind: 'snow', dmg: 14, x, z });
      }
      if (now && kind === 'curse') for (let i = -2; i <= 2; i++) this.shootBolt(f, p, 'orb', 7, 14, 2.1, i * 0.2);
      if (kind === 'laser') {
        if (now) { f.aimx = f.x + Math.sin(f.yaw) * dist; f.aimz = f.z + Math.cos(f.yaw) * dist; f.zap = 0; }
        /* It sweeps after you, always a little late. */
        if (f.t >= q.at && f.t < q.till) {
          f.aimx = damp(f.aimx, p.x, 2.6, dt); f.aimz = damp(f.aimz, p.z, 2.6, dt);
          if ((f.zap -= dt) <= 0) { f.zap += 0.11; this.shootBolt(f, { x: f.aimx, y: p.y, z: f.aimz }, 'laser', 17, 8, 2.95, 0); }
        }
      }
      if (now && kind === 'bombs') {
        const nx = (p.z - f.z) / (dist || 1), nz = -(p.x - f.x) / (dist || 1);
        for (const [i, side] of [[0, 0], [1, 3.4], [2, -3.4]]) this.lob(f, p, dist, { kind: 'bomb', dmg: 26, x: p.x + nx * side + (i ? 0 : (p.vx || 0) * 0.5), z: p.z + nz * side + (i ? 0 : (p.vz || 0) * 0.5) });
      }
      if (now && kind === 'pies') for (let i = -2; i <= 2; i++) { const a = i * 0.17, dx = p.x - f.x, dz = p.z - f.z; this.lob(f, p, dist, { kind: 'pie', dmg: 11, x: f.x + dx * Math.cos(a) + dz * Math.sin(a), z: f.z - dx * Math.sin(a) + dz * Math.cos(a) }); }
      if (now && kind === 'roll') for (let i = -2; i <= 2; i++) this.shootBolt(f, p, 'gum', 7.5, 18, 1.6, i * 0.24);
      if (now && kind === 'books') for (const a of [-1, -0.4, 0.4, 1]) this.shootBolt(f, p, 'book', 6.1, 13, 2.2, a);
      /* One at your feet, one where you are going, one behind you. */
      if (now && kind === 'potion') {
        const nx = (p.x - f.x) / (dist || 1), nz = (p.z - f.z) / (dist || 1);
        for (const [x, z] of [[p.x, p.z], [p.x + (p.vx || 0) * 0.8 + nz * 2.6, p.z + (p.vz || 0) * 0.8 - nx * 2.6], [p.x + nx * 2.6, p.z + nz * 2.6]]) this.lob(f, p, dist, { kind: 'potion', dmg: 16, x, z });
      }
      /* One big ball. In a crowd two, one after each other's side. */
      if (now && kind === 'kick') for (const a of this.survivors.length > 2 ? [-0.22, 0.22] : [0]) this.shootBolt(f, p, 'ball', 12.5, 26, 0.75, a);
      /* Three fans. Where the first one has a gap, the second one has a plate. */
      if (kind === 'plates') {
        if (now) { f.zap = 0; f.shots = 0; }
        if (f.t >= q.at && f.t < q.till && (f.zap -= dt) <= 0) { f.zap += q.every; const odd = f.shots++ % 2; for (let i = odd ? -1.5 : -2; i <= 2; i++) this.shootBolt(f, p, 'plate', 9.5, 12, 1.5, i * 0.26); }
      }
      /* The first one right where you are, the others around you. */
      if (kind === 'meteor') {
        if (now) { f.zap = 0; f.shots = 0; }
        if (f.t >= q.at && f.t < q.till && (f.zap -= dt) <= 0) {
          f.zap += 0.19;
          const a = this.rand() * 6.283, r = f.shots++ % 3 ? 1.5 + this.rand() * 4 : 0, go = r ? 0 : 0.6, x = p.x + Math.sin(a) * r + (p.vx || 0) * go, z = p.z + Math.cos(a) * r + (p.vz || 0) * go;
          this.addBolt({ id: this.nextId++, kind: 'meteor', x: x - 4, y: p.y + 16, z: z - 2.6, vx: 3.2, vy: -12.8, vz: 2.08, dmg: 24 }, true);
        }
      }
      /* Straight ahead until something stops it. A wall leaves it dizzy. */
      if (kind === 'charge') {
        if (now) { f.hop = { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }; this.emit('charge', { foe: f }); }
        if (f.hop && f.t < q.till) {
          const x = f.x, z = f.z, far = q.fast * dt;
          f.x += f.hop.x * far; f.z += f.hop.z * far;
          this.slide(f, def.size * 0.95, f.up);
          if (this.half) { f.x = clamp(f.x, -this.half + 1, this.half - 1); f.z = clamp(f.z, -this.half + 1, this.half - 1); }
          if ((f.x - x) * f.hop.x + (f.z - z) * f.hop.z < far * 0.35) {
            f.hop = null;
            this.ram(f, def, q);
            this.emit('crash', { foe: f });
            this.setState(f, 'stun');
            return;
          }
        } else if (f.hop) { f.hop = null; this.ram(f, def, q); }
      }
      if (kind === 'leap') {
        if (now) {
          const far = clamp(dist - 2, 0, 13), c = this.grid.nearestOpen(f.x + ((p.x - f.x) / (dist || 1)) * far, f.z + ((p.z - f.z) / (dist || 1)) * far), { n, cell, half } = this.grid;
          f.hop = { x: f.x, z: f.z, tx: ((c % n) + 0.5) * cell - half, tz: (Math.floor(c / n) + 0.5) * cell - half };
          this.emit('leap', { foe: f });
        }
        const h = f.hop;
        if (h && f.done) { const k = clamp((f.t - q.at) / (q.till - q.at), 0, 1); f.x = lerp(h.x, h.tx, k); f.z = lerp(h.z, h.tz, k); if (k >= 1) { f.hop = null; this.slide(f, def.size * 0.95, f.up); } }
      }
      if (f.t >= q.takes) this.setState(f, 'move');
    }
    shootBolt(f, p, kind, fast, dmg, up, turn) {
      const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), from = [f.x + fx * 0.8, f.up + up, f.z + fz * 0.8], a = Math.atan2(p.x - from[0], p.z - from[2]) + turn, flat = Math.max(1, Math.hypot(p.x - from[0], p.z - from[2])), len = Math.hypot(flat, p.y + 1.05 - from[1]);
      this.addBolt({ id: this.nextId++, kind, x: from[0], y: from[1], z: from[2], vx: ((Math.sin(a) * flat) / len) * fast, vy: ((p.y + 1.05 - from[1]) / len) * fast, vz: ((Math.cos(a) * flat) / len) * fast, dmg }, true);
    }
    /* On every phone, for its own player: a leap that lands, and a blow that sends a ring over the ground. */
    comeDown(f, def, dt) {
      const kind = this.trickOf(f), q = TRICKS[kind];
      if (kind === 'charge') {
        const me = this.me;
        if (f.fell || f.t < q.at || f.t > q.till || !me || !me.alive || Math.hypot(me.x - f.x, me.z - f.z) > def.size + q.reach || me.y > f.up + 1.6) return;
        f.fell = true;
        me.hurt(q.dmg, f.x, f.z);
        return;
      }
      if (kind === 'whirl') { this.whirl(f, q); return; }
      if (kind === 'spin') { this.sweep(f, q, dt); return; }
      if (kind === 'yoyo') { this.yoyo(f, q); return; }
      if (kind === 'steam') { this.steam(f, q); return; }
      if (kind === 'gust') { this.gust(f, q, dt); return; }
      if (kind === 'clocks') { this.clocks(f, q); return; }
      if (f.fell || f.t < (kind === 'leap' ? q.till : q.at) || f.t > q.takes) return;
      f.fell = true;
      if (kind === 'leap') this.strike(f, { ...def, slam: q.slam, dmg: q.dmg });
      if (kind === 'quake') { this.rings.push({ x: f.x, y: f.up, z: f.z, r: 1.2 }); this.emit('quake', { foe: f }); }
      if (kind === 'flash') this.flash(f, q);
    }
    /* Tells the screen, once for every time he does it. */
    once(f, q, name) { if (f.t >= q.at && f.told !== f.n) { f.told = f.n; this.emit(name, { foe: f }); } }
    /* A whirlpool around him. Walking away only just holds it, running gets you out. */
    whirl(f, q) {
      const me = this.me, dx = me ? f.x - me.x : 0, dz = me ? f.z - me.z : 0, d = Math.hypot(dx, dz) || 1;
      this.once(f, q, 'whirl');
      if (!me || !me.alive || f.t < q.at) return;
      if (f.t < q.till) { if (d < q.far && Math.abs(me.y - f.up) < 2.2) { const v = q.pull * (1 - (0.5 * d) / q.far); me.tug = { x: ((dx + dz * 0.4) / d) * v, z: ((dz - dx * 0.4) / d) * v }; } return; }
      if (f.fell) return;
      f.fell = true;
      this.emit('whirled', { foe: f });
      if (d < q.slam && Math.abs(me.y - f.up) < 2.2) me.hurt(q.dmg, f.x, f.z);
    }
    /* His lamp goes off. Who looks at it sees nothing for a while; who looks away or stands behind something is fine. */
    flash(f, q) {
      const me = this.me, o = [f.x, f.up + 2.9, f.z];
      this.emit('flash', { foe: f });
      if (!me || !me.alive) return;
      const to = [me.x - o[0], me.eye - o[1], me.z - o[2]], d = Math.hypot(...to), face = (Math.sin(me.yaw) * to[0] + Math.cos(me.yaw) * to[2]) / (Math.hypot(to[0], to[2]) || 1);
      if (d > q.far || face < 0.45 || this.rayWorld(o, to.map((v) => v / d), d - 0.4)) return;
      me.hurt(q.dmg, f.x, f.z);
      this.emit('dazzled', { by: f });
    }
    /* Beams that turn like the hands of a clock, knee high. They end where the first wall is. */
    beams(f, q = TRICKS.spin, t = f.t) {
      const list = [], y = f.up + q.high;
      for (let i = 0; i < q.arms; i++) {
        const a = f.yaw + Math.PI / 2 + (i * 6.283) / q.arms + clamp(t - q.at, 0, q.till - q.at) * q.fast, d = [Math.sin(a), 0, Math.cos(a)], wall = this.rayWorld([f.x, y, f.z], d, q.far);
        list.push({ a, d, y, len: wall ? wall.t : q.far });
      }
      return list;
    }
    sweep(f, q, dt) {
      const me = this.me;
      this.once(f, q, 'sweep');
      f.singe = (f.singe || 0) - dt;
      if (f.t < q.at || f.t > q.till || !me || !me.alive || f.singe > 0 || me.y - f.up > q.high - 0.05 || me.y - f.up < -1.2) return;
      const dx = me.x - f.x, dz = me.z - f.z;
      for (const b of this.beams(f, q)) {
        const go = dx * b.d[0] + dz * b.d[2], off = Math.abs(dx * b.d[2] - dz * b.d[0]);
        if (go < 0.6 || go > b.len + 0.3 || off > 0.4) continue;
        f.singe = 0.9;
        me.hurt(q.dmg, f.x, f.z);
        return;
      }
    }
    /* A yo-yo that rolls out in a straight line, as far as the first wall, and comes back. Where it is now: */
    yoyoAt(f, q = TRICKS.yoyo, t = f.t) {
      if (t < q.at || t > q.till) return null;
      const d = [Math.sin(f.yaw), 0, Math.cos(f.yaw)], y = f.up + 0.62;
      if (f.roll === undefined || f.rolled !== f.n) { const wall = this.rayWorld([f.x, y, f.z], d, q.far); f.roll = Math.max(1.6, (wall ? wall.t : q.far) - 0.4); f.rolled = f.n; f.start_ = [f.x, f.z]; }
      const k = (t - q.at) / (q.till - q.at), go = 0.9 + (f.roll - 0.9) * Math.sin(Math.PI * k);
      return { x: f.start_[0] + d[0] * go, y, z: f.start_[1] + d[2] * go, go, back: k > 0.5, d };
    }
    yoyo(f, q) {
      const me = this.me, b = this.yoyoAt(f, q);
      this.once(f, q, 'yoyo');
      if (!b) { f.nips = 0; return; }
      /* Once on the way out, and once on the way back. */
      const way = b.back ? 2 : 1;
      if (!me || !me.alive || (f.nips || 0) >= way || Math.hypot(me.x - b.x, me.z - b.z) > q.wide + 0.34 || me.y - f.up > q.tall || me.y - f.up < -1.2) return;
      f.nips = way;
      me.hurt(q.dmg, f.x, f.z);
    }
    /* Steam comes out of the floor in rows: first every second one, then those in between. row: which one somebody stands in. */
    steamRow(z, q = TRICKS.steam) { return Math.floor(z / q.wide + 0.5); }
    /* 0: none, 1: the even rows, 2: the odd ones. first: which of them starts changes every time. */
    steamNow(f, q = TRICKS.steam, t = f.t) { const first = Math.floor(f.n / 3) % 2, part = t >= q.at && t < q.at + q.puff ? 0 : t >= q.till && t < q.till + q.puff ? 1 : -1; return part < 0 ? 0 : (part + first) % 2 ? 2 : 1; }
    steam(f, q) {
      const me = this.me, now = this.steamNow(f, q);
      if (now && f.puffed !== f.n * 4 + now) { f.puffed = f.n * 4 + now; f.scald = false; this.emit('steam', { foe: f, now }); }
      if (!now || f.scald || !me || !me.alive || me.y > q.tall || Math.hypot(me.x - f.x, me.z - f.z) > q.far || (Math.abs(this.steamRow(me.z, q)) % 2 === 0) !== (now === 1)) return;
      f.scald = true;
      me.hurt(q.dmg, f.x, f.z);
    }
    /* A storm from his wings, straight ahead. Behind something you are safe, everywhere else it blows you away. */
    gust(f, q, dt) {
      const me = this.me;
      this.once(f, q, 'gust');
      if (!me || !me.alive || f.t < q.at || f.t > q.till) return;
      const dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1;
      f.gale = 0;
      if (d > q.far || Math.abs(wrap(Math.atan2(dx, dz) - f.yaw)) > q.half || !this.clear(f.x, f.up + 1.9, f.z, me.x, me.y + 0.9, me.z)) return;
      f.gale = 1;
      const v = q.push * (1 - (0.45 * d) / q.far);
      me.tug = { x: (dx / d) * v, z: (dz / d) * v };
      if ((f.bite_ = (f.bite_ || 0) - dt) <= 0) { f.bite_ = q.every; me.hurt(q.dmg, f.x, f.z); }
    }
    /* He remembers where you were. Every phone does this for its own player: a clock where you just stood, and a moment later it goes off. */
    clocks(f, q) {
      const me = this.me;
      this.once(f, q, 'clocks');
      if (!me || !me.alive || f.t < q.at || f.t > q.till) return;
      const n = Math.floor((f.t - q.at) / q.every);
      if (f.ticked === f.n * 20 + n || Math.hypot(me.x - f.x, me.z - f.z) > q.far) return;
      f.ticked = f.n * 20 + n;
      this.ticks.push({ x: me.x, y: me.grounded ? me.y : this.floorAt(me.x, me.z, me.y + 0.2), z: me.z, r: q.wide, t: q.wait, full: q.wait, by: f });
    }
    stepTicks(dt) {
      const me = this.me, q = TRICKS.clocks;
      for (const c of this.ticks) {
        c.t -= dt;
        if (c.t > 0) continue;
        this.emit('tock', { x: c.x, y: c.y, z: c.z, r: c.r });
        if (me && me.alive && Math.hypot(me.x - c.x, me.z - c.z) < c.r && me.y - c.y < q.tall && me.y - c.y > -1.2) me.hurt(q.dmg, c.x, c.z);
      }
      if (this.ticks.length) this.ticks = this.ticks.filter((c) => c.t > 0);
    }
    /* What was in a bottle stays on the ground for a while: everybody's phone knows where, from the same bottle. */
    /* Can somebody with their eyes at o see this spot, and how far can a camera go from there? In the house with its walls and ceiling
       (fold.js) that is something else than on flat ground. */
    canSpot(o, x, y, z) { return this.clear(o[0], o[1], o[2], x, y, z); }
    roomFor(o, d, range) { return this.rayWorld(o, d, range); }
    spill(x, z, y, r, time) { const up = this.floorAt(x, z, y + 0.2); if (this.spills.length > 8) this.spills.shift(); this.spills.push({ x, y: up, z, r, t: time, full: time, tick: 0.35 }); this.emit('spill', { x, y: up, z, r }); }
    stepSpills(dt) {
      const me = this.me;
      for (const q of this.spills) {
        q.t -= dt;
        if (!me || !me.alive || Math.abs(me.y - q.y) > 0.3 || Math.hypot(me.x - q.x, me.z - q.z) > q.r) { q.tick = Math.max(q.tick, 0.2); continue; }
        me.chill = Math.max(me.chill || 0, 0.25);
        if ((q.tick -= dt) <= 0) { q.tick = 0.6; me.hurt(6, q.x, q.z); this.emit('stung', {}); }
      }
      this.spills = this.spills.filter((q) => q.t > 0);
    }
    stepRings(dt) {
      const me = this.me, q = TRICKS.quake;
      for (const o of this.rings) {
        const was = o.r;
        o.r += q.fast * dt;
        const d = me ? Math.hypot(me.x - o.x, me.z - o.z) : 0;
        /* In the air or up on something it runs by underneath you. */
        if (me && me.alive && !o.hit && !(o.by && o.by === me.id) && d > was - 0.35 && d <= o.r + 0.35 && Math.abs(me.y - o.y) < 0.35) { o.hit = true; me.hurt(o.dmg || q.dmg, o.x, o.z, o.by); }
      }
      if (this.rings.length) this.rings = this.rings.filter((o) => o.r < (o.far || q.far));
    }

    /* ---------- a computer opponent for duels ---------- */
    thinkBot(f, def, dt) {
      const seen = this.target(f), p = seen && seen.veil > 0 ? this.lostSight(f, seen) : seen, skill = CS.LEVELS[this.level].bot;
      if (seen && !(seen.veil > 0)) f.saw = null;
      /* It beat you, and it is happy about it. */
      if (this.phase !== 'fight' && this.me && !this.me.alive) {
        f.cheer = (f.cheer || 0) + dt;
        this.face(f, f.yaw + 1, 2.4, dt);
        if (f.vy === 0 && f.cheer > 0.75) { f.cheer = 0; f.vy = LEAP * 0.75; }
        this.footing(f, def, dt, null);
        return;
      }
      if (!p || this.phase !== 'fight') return;
      const b = f.bot || (f.bot = { goal: 0, gx: f.x, gz: f.z, see: 0, burst: 0, shot: 0, mag: 24, aimx: p.x, aimy: p.y, aimz: p.z, heal: 1, hop: 2 });
      const dx = p.x - f.x, dz = p.z - f.z, dist = Math.hypot(dx, dz) || 0.001;
      const tall = p.tall || 1, stoop = 0.6 * (f.low || 0), sees = this.clear(f.x, f.up + 1.45 - stoop, f.z, p.x, p.y + 1.35 * tall, p.z);
      /* It aims at where you were a moment ago, so moving sideways really helps. */
      const lag = 2.2 + skill * 2;
      b.aimx = damp(b.aimx, p.x, lag, dt);
      b.aimy = damp(b.aimy, p.y, lag * 1.5, dt);
      b.aimz = damp(b.aimz, p.z, lag, dt);
      this.face(f, Math.atan2(b.aimx - f.x, b.aimz - f.z), 6, dt);
      b.goal -= dt;
      const hiding = b.mag <= 0 || (f.hp < 40 && b.heal);
      if (b.goal <= 0 || Math.hypot(b.gx - f.x, b.gz - f.z) < 0.4) {
        b.goal = 0.9 + this.rand() * 1.4;
        /* Landed on something: any open spot will do to get off again. */
        const stuck = !this.grid.open(f.x, f.z);
        let best = null, score = -FAR;
        for (let i = 0; i < 14; i++) {
          const a = this.rand() * 6.28, r = 2 + this.rand() * 4.5, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
          if (!this.grid.open(x, z) || (!stuck && !this.grid.straight(f.x, f.z, x, z))) continue;
          const away = Math.hypot(p.x - x, p.z - z), open = this.clear(x, 1.45, z, p.x, p.y + 1.35, p.z);
          const s = -Math.abs(away - 8.5) * 0.35 + (open === !hiding ? 3 : 0) + this.rand() * 1.5;
          if (s > score) { score = s; best = { x, z }; }
        }
        if (best) { b.gx = best.x; b.gz = best.z; }
      }
      const gx = b.gx - f.x, gz = b.gz - f.z, gl = Math.hypot(gx, gz), speed = gl > 0.3 ? def.speed * (0.8 + skill * 0.2) * (f.skid > 0 ? 2.3 : 1) : 0;
      f.vx = damp(f.vx, gl ? (gx / gl) * speed : 0, 6, dt);
      f.vz = damp(f.vz, gl ? (gz / gl) * speed : 0, 6, dt);
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      this.slide(f, def.size, f.up);
      /* A hop now and then makes it harder to hit. */
      if ((b.hop -= dt) <= 0 && sees && f.vy === 0) {
        b.hop = 2.5 + this.rand() * 4 / (0.5 + skill);
        /* Sometimes it slides instead. */
        if (gl > 1.5 && this.rand() < 0.45) { f.skid = 0.7; this.emit('foeskid', { foe: f }); } else { f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); }
      }
      f.skid = Math.max(0, (f.skid || 0) - dt);
      f.low = damp(f.low || 0, f.skid > 0 ? 1 : 0, 12, dt);
      this.footing(f, def, dt, null);
      if (b.mag > 0 && hiding && !sees && b.heal) { b.rest = (b.rest || 0) + dt; if (b.rest > 1.6) { b.heal = 0; f.hp = Math.min(f.max, f.hp + 30); this.emit('botheal', { foe: f }); } }
      const shot = this.botGun(f, dt, b, p, sees, skill);
      if (shot && shot.hit && p.me) p.hurt(def.dmg, f.x, f.z);
    }
    /* A bot's gun: seeing, bursts, reloading, and missing now and then. Gives back the bullet that left it, if one did. */
    botGun(f, dt, b, p, sees, skill) {
      const grown = this.sizeOf(f), bulk = Math.max(1, this.sizeOf(p)), tall = (p.me ? p.tall : (1 - 0.42 * (p.low || 0)) * this.sizeOf(p)), stoop = 0.6 * (f.low || 0), easy = (this.mixed && this.mixed.easy) || 1;
      if (b.mag <= 0) { b.wait = (b.wait || 0) + dt; if (b.wait > 2.1) { b.mag = 24; b.wait = 0; } return null; }
      if (!sees) { b.see = 0; return null; }
      b.see += dt;
      b.shot -= dt;
      if (b.see < (0.85 / (0.5 + skill * 0.7)) * (p.hush ? 1.5 : 1) || b.shot > 0) return null;
      b.mag--;
      b.burst = b.burst > 0 ? b.burst - 1 : 2 + Math.floor(this.rand() * 3);
      b.shot = b.burst > 0 && easy === 1 ? 0.15 : (0.75 * easy) / (0.6 + skill * 0.5);
      const wide = (0.055 * Math.min(easy, 1.8)) / (0.55 + skill * 0.55), from = [f.x + Math.sin(f.yaw) * 0.5, f.up + (1.42 - stoop) * grown, f.z + Math.cos(f.yaw) * 0.5];
      const rough = () => (this.rand() + this.rand() + this.rand() - 1.5) * wide * 1.6;
      const v = [b.aimx - from[0], b.aimy + 1.25 * tall - from[1], b.aimz - from[2]], len = Math.hypot(...v) || 1;
      const d = [v[0] / len + rough(), v[1] / len + rough() * 0.7, v[2] / len + rough()], dl = Math.hypot(...d);
      for (let i = 0; i < 3; i++) d[i] /= dl;
      const wall = this.rayWorld(from, d, 60), t = hitRod(from, d, [p.x, p.y + 0.2, p.z], [p.x, p.y + 1.6 * tall, p.z], 0.3 * bulk), hit = t < (wall ? wall.t : 60);
      const far = hit ? t : wall ? wall.t : 60, to = [from[0] + d[0] * far, from[1] + d[1] * far, from[2] + d[2] * far];
      this.emit('foeshot', { foe: f, from, to, hit });
      return { to, dir: d, hit };
    }

    /* Keep a crowd from melting into one spot. */
    spread() {
      if (!this.host) return;
      const list = this.foes;
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          if (a.dead || b.dead || a.kind === 'human' || Boolean(CS.ENEMIES[a.kind].flies) !== Boolean(CS.ENEMIES[b.kind].flies)) continue;
          const want = (CS.ENEMIES[a.kind].size + CS.ENEMIES[b.kind].size) * 1.05, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d >= want || Math.abs(a.up - b.up) > 1) continue;
          const push = (want - d) * 0.3, ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0, wa = CS.ENEMIES[b.kind].size / (CS.ENEMIES[a.kind].size + CS.ENEMIES[b.kind].size);
          a.x -= ux * push * wa; a.z -= uz * push * wa;
          b.x += ux * push * (1 - wa); b.z += uz * push * (1 - wa);
        }
    }

    /* Every phone checks blows against its own player only, so being hit always
       matches what that player saw.                                              */
    strike(f, def) {
      const p = this.me, reach = def.slam || def.reach + 0.35;
      this.emit('strike', { foe: f, slam: def.slam || 0 });
      if (this.core && this.host) this.bite(f, def);
      if (this.quest && this.host) this.quest.bite(f, def);
      if (!p || !p.alive) return;
      const dist = Math.hypot(p.x - f.x, p.z - f.z);
      if (dist > reach || !this.touches(f, def, p)) return;
      p.hurt(def.dmg * (def.slam ? 1 - 0.55 * (dist / reach) : 1), f.x, f.z);
    }

    /* ---------- things in flight ---------- */

    addBolt(b, fresh) {
      b.life = (FLY[b.kind] && FLY[b.kind].life) || 4;
      this.bolts.push(b);
      this.emit('bolt', { bolt: b, fresh });
    }

    stepBolts(dt) {
      const me = this.me;
      for (const b of this.bolts) {
        const way = FLY[b.kind] || FLY.plasma, o = [b.x, b.y - (way.low || 0), b.z];
        if (way.seek) this.seek(b, way.seek * dt);
        if (way.g) b.vy -= GRAVITY * way.g * dt;
        const v = [b.vx * dt, b.vy * dt, b.vz * dt], len = Math.hypot(...v) || 1e-6, d = [v[0] / len, v[1] / len, v[2] / len];
        const wall = this.rayWorld(o, d, len), end = wall ? wall.t : len;
        b.x += d[0] * end; b.y += d[1] * end; b.z += d[2] * end;
        b.life -= dt;
        if (way.hits && me && me.alive && hitRod([o[0], o[1] + (way.low || 0), o[2]], d, [me.x, me.y + 0.3, me.z], [me.x, me.y + 1.55 * me.tall, me.z], way.hits) <= end) {
          b.life = -1;
          me.hurt(b.dmg, b.x - b.vx, b.z - b.vz);
          if (b.kind === 'pie') this.emit('creamed', {});
        }
        if (wall && way.hop && wall.n && wall.n[1] > 0.6 && b.life > 0) { b.vy = Math.max(2.4, -b.vy * way.hop); b.y += 0.02; this.emit('gumhop', { bolt: b }); continue; }
        /* A football comes back from walls as well. */
        if (wall && way.wall && wall.n && b.life > 0) { const [nx, , nz] = wall.n, k = 2 * (b.vx * nx + b.vz * nz); b.vx = (b.vx - k * nx) * way.wall; b.vz = (b.vz - k * nz) * way.wall; b.x += nx * 0.03; b.z += nz * 0.03; this.emit('gumhop', { bolt: b }); continue; }
        if (wall) {
          b.life = -1;
          if (way.spill) this.spill(b.x, b.z, b.y, ...way.spill);
          if (this.core && this.host) this.boltBase(b, wall);
          if (this.quest && this.host) this.quest.bolt(b, wall);
          const dist = way.burst && me && me.alive ? Math.hypot(me.x - b.x, Math.max(0, Math.abs(me.y - b.y) - 0.6), me.z - b.z) : FAR;
          if (dist < way.burst && end > 0) {
            me.hurt(b.dmg * (way.share || 1 - dist / 4), b.x, b.z);
            if (b.kind === 'snow') { if (!(me.chill > 0)) this.emit('chilled', {}); me.chill = 2.4; }
            if (b.kind === 'pie') this.emit('creamed', {});
          }
        }
        if (b.life <= 0) this.emit('boltend', { bolt: b, n: wall && wall.n });
      }
      this.bolts = this.bolts.filter((b) => b.life > 0);
    }

    /* It turns towards whoever is nearest, but not very fast, and not for ever. */
    seek(b, most) {
      let p = null, low = 16;
      if ((b.age = (b.age || 0) + 1) < 2 || b.life < 1.2) return;
      for (const q of this.players) if (q.alive) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < low) { low = d; p = q; } }
      if (!p || low < 0.9) return;
      const v = Math.hypot(b.vx, b.vy, b.vz) || 1, flat = Math.hypot(b.vx, b.vz), turn = clamp(wrap(Math.atan2(p.x - b.x, p.z - b.z) - Math.atan2(b.vx, b.vz)), -most, most), a = Math.atan2(b.vx, b.vz) + turn, up = clamp(((p.y + 1 - b.y) / low) * v, -v * 0.6, v * 0.6);
      b.vx = Math.sin(a) * flat; b.vz = Math.cos(a) * flat; b.vy = damp(b.vy, up, 2.2, most);
    }
    /* Works out the throw that lands a grenade on a chosen spot. */
    /* How something has to leave your hand to come down there. */
    lobbed(o, to) {
      const T = clamp(Math.hypot(to[0] - o[0], to[2] - o[2]) / 10, 0.42, 1.05);
      return { T, vx: (to[0] - o[0]) / T, vy: ((to[1] || 0.1) - o[1] + 0.5 * GRAVITY * T * T) / T, vz: (to[2] - o[2]) / T };
    }
    /* The way it will fly, up to the first thing it touches. */
    flight(o, to) {
      const { T, vx, vy, vz } = this.lobbed(o, to), n = 22, path = [o.slice()];
      let p = o;
      for (let i = 1; i <= n + 3; i++) {
        const t = (i / n) * T, q = [o[0] + vx * t, o[1] + vy * t - 0.5 * GRAVITY * t * t, o[2] + vz * t], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(...v) || 1e-6;
        const wall = this.rayWorld(p, v.map((k) => k / len), len + 0.08), k = wall ? Math.max(0, wall.t - 0.08) / len : 1;
        p = wall ? [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k] : q;
        path.push(p);
        if (wall) break;
      }
      return { path, at: [p[0], this.floorAt(p[0], p[2], p[1] + 0.1), p[2]] };
    }
    addNade(o, to, opt) {
      const { T, vx, vy, vz } = this.lobbed(o, to);
      const n = { x: o[0], y: o[1], z: o[2], vx, vy, vz, fuse: CS.TOSS && CS.TOSS[opt.kind] ? 4 : T + 0.22, spin: 0, ...opt };
      this.nades.push(n);
      return n;
    }

    stepNades(dt) {
      for (const n of this.nades) {
        /* Snowballs, rocks and balls of paint: see toss.js. */
        if (CS.TOSS && CS.TOSS[n.kind]) { this.stepToss(n, dt); continue; }
        n.vy -= GRAVITY * dt;
        const v = [n.vx * dt, n.vy * dt, n.vz * dt], len = Math.hypot(...v) || 1e-6, d = [v[0] / len, v[1] / len, v[2] / len];
        /* Through a portal, and on the other side it flies on. */
        const sent = this.portals.length > 1 && this.sendOn(n, d, len + 0.1), wall = !sent && this.rayWorld([n.x, n.y, n.z], d, len + 0.08);
        if (wall) {
          const go = Math.max(0, wall.t - 0.08), k = n.vx * wall.n[0] + n.vy * wall.n[1] + n.vz * wall.n[2];
          n.x += d[0] * go; n.y += d[1] * go; n.z += d[2] * go;
          n.vx = (n.vx - 2 * k * wall.n[0]) * 0.36; n.vy = (n.vy - 2 * k * wall.n[1]) * 0.36; n.vz = (n.vz - 2 * k * wall.n[2]) * 0.36;
          /* A bottle breaks on the first thing it meets. */
          if (n.kind === 'fire' || n.kind === 'shell') n.fuse = 0;
          else if (-k > 1.2) this.emit('bounce', { nade: n });
        } else if (!sent) { n.x += v[0]; n.y += v[1]; n.z += v[2]; }
        /* One from a launcher goes off as soon as it meets somebody. */
        if (n.kind === 'shell' && n.fuse > 0) this.stepShell(n, v, d, len);
        n.spin += dt * 9;
        n.fuse -= dt;
        if (n.fuse > 0) continue;
        const y = Math.max(0.15, n.y);
        if (n.kind === 'ice') this.freeze(n.x, y, n.z, n.radius, n.mine ? { by: n.by, weapon: 'icebomb' } : null, n.dmg);
        else if (n.kind === 'fire') this.addFire(n.x, y, n.z, n.radius, n.mine ? { by: n.by, weapon: 'firebomb' } : null, n.dmg);
        else if (n.kind === 'jelly') this.addJelly(n.x, n.y, n.z, { by: n.by, mine: n.mine, dmg: n.dmg });
        else if (n.kind === 'hole') this.addHole(n.x, n.y, n.z, { by: n.by, mine: n.mine, dmg: n.dmg, radius: n.radius });
        else this.blast(n.x, y, n.z, n.radius, n.dmg, n.mine ? { by: n.by, weapon: n.weapon || 'grenade' } : null);
      }
      this.nades = this.nades.filter((n) => n.fuse > 0);
    }

    /* ---------- fire, ice and mines ---------- */

    /* Sets somebody alight. Only the phone that did it counts the damage. */
    ignite(f, [dps, time], credit) {
      if (f.dead) return;
      const old = f.fire;
      f.fire = { dps: Math.max(dps, old ? old.dps : 0), t: Math.max(time, old ? old.t : 0), tick: old ? old.tick : 0.3, credit };
      if (!old) this.emit('alight', { foe: f });
    }
    scorch(f, dt) {
      const b = f.fire, mid = CS.ENEMIES[f.kind].height * 0.55;
      if (this.mode !== 'survival' && this.phase !== 'fight') { f.fire = null; return; }
      b.t -= dt;
      if ((b.tick -= dt) <= 0) { b.tick += 0.3; this.hurtFoe(f, b.dps * 0.3, { part: 'burn', at: [f.x, f.y + mid, f.z], dir: [0, 0.4, 0], ...b.credit }); }
      if (b.t <= 0) f.fire = null;
    }
    /* A patch of burning ground. */
    addFire(x, y, z, r, credit, dmg) {
      const [dps, time] = CS.WEAPONS.firebomb.burn, floor = this.floorAt(x, z, y + 0.2), fire = { x, y: floor, z, r, t: time, full: time, tick: 0, dps, credit };
      if (this.fires.length > 7) this.fires.shift();
      this.fires.push(fire);
      this.emit('blast', { x, y, z, radius: r, kind: 'fire', fire });
      if (credit) for (const f of this.foes.slice()) if (this.inFire(fire, f)) { this.hurtFoe(f, dmg, { part: 'blast', at: [f.x, f.y + 0.9, f.z], dir: [0, 0.5, 0], ...credit }); this.ignite(f, [dps * 0.5, 2], credit); }
      for (const s of this.solids) if (s.blast && !s.gone && Math.hypot(s.x - x, s.z - z) < r) s.lit = s.lit || { t: 0.5, credit };
    }
    inFire(q, f) { const def = CS.ENEMIES[f.kind]; return !f.dead && !def.flies && Math.abs(f.up - q.y) < 1.2 && Math.hypot(f.x - q.x, f.z - q.z) < q.r + def.size * 0.6; }
    stepFires(dt) {
      for (const q of this.fires) {
        q.t -= dt;
        if (!q.credit || (q.tick -= dt) > 0) continue;
        q.tick = 0.25;
        for (const f of this.foes) if (this.inFire(q, f)) this.ignite(f, [q.dps, 1.2], q.credit);
      }
      this.fires = this.fires.filter((q) => q.t > 0);
    }
    /* Everybody's phone works this out by itself from the same bomb, so all of them see the same ice. */
    freeze(x, y, z, radius, credit, dmg = 0) {
      this.emit('blast', { x, y, z, radius, kind: 'ice' });
      let n = 0;
      for (const f of this.foes.slice()) {
        const def = CS.ENEMIES[f.kind];
        if (f.dead || f.kind === 'human' || !(this.host || this.chills) || Math.hypot(f.x - x, f.y + def.height * 0.5 - y, f.z - z) - def.size > radius) continue;
        n++;
        f.ice = CS.WEAPONS.icebomb.freeze * (f.kind === 'boss' ? 0.4 : 1);
        f.shove = null;
        this.emit('frozen', { foe: f });
        if (credit && dmg) this.hurtFoe(f, dmg, { part: 'blast', at: [f.x, f.y + def.height * 0.6, f.z], dir: [0, 0.3, 0], ...credit });
      }
      if (credit && n) this.emit('froze', { n });
    }
    addMine(x, z, y, opt) {
      const m = { id: this.nextId++, x, y, z, age: 0, ...opt };
      if (this.mines.length > 7) this.mines.shift();
      this.mines.push(m);
      return m;
    }
    stepMines(dt) {
      for (const m of this.mines) {
        m.age += dt;
        if (m.age < 0.7 || m.remote) continue;
        if (!this.foes.some((f) => { const def = CS.ENEMIES[f.kind]; return !f.dead && f.state !== 'rise' && f.y - m.y < 2.4 && m.y - f.y < 1 && Math.hypot(f.x - m.x, f.z - m.z) < 1.25 + def.size; })) continue;
        m.gone = true;
        this.emit('minegone', { mine: m });
        this.blast(m.x, m.y + 0.2, m.z, m.radius, m.dmg, { by: m.by, weapon: 'mine' });
      }
      this.mines = this.mines.filter((m) => !m.gone);
    }

    /* ---------- rockets and flares ---------- */

    addRocket(o, d, opt) {
      const fast = CS.WEAPONS[opt.weapon || 'rocket'].launch, r = { x: o[0], y: o[1], z: o[2], vx: d[0] * fast, vy: d[1] * fast, vz: d[2] * fast, life: 2.6, ...opt };
      this.rockets.push(r);
      this.emit('launch', { rocket: r, by: r.by });
      return r;
    }
    stepRockets(dt) {
      for (const r of this.rockets) {
        const v = [r.vx * dt, r.vy * dt, r.vz * dt], len = Math.hypot(...v) || 1e-6, d = [v[0] / len, v[1] / len, v[2] / len], o = [r.x, r.y, r.z];
        if (this.portals.length > 1 && this.sendOn(r, d, len)) continue;
        const wall = this.rayWorld(o, d, len);
        let end = wall ? wall.t : len, met = Boolean(wall);
        for (const f of this.foes) { if (f.dead) continue; const h = this.hitFoe(f, o, d, end); if (h) { end = h.t; met = true; } }
        r.x += d[0] * end; r.y += d[1] * end; r.z += d[2] * end;
        r.life -= dt;
        if (!met && r.life > 0) continue;
        r.life = 0;
        this.blast(r.x - d[0] * 0.1, Math.max(0.15, r.y - d[1] * 0.1), r.z - d[2] * 0.1, r.radius, r.dmg, r.mine ? { by: r.by, weapon: r.weapon || 'rocket' } : null, r.weapon === 'flare' ? { kind: 'flare', burn: CS.WEAPONS.flare.burn } : undefined);
      }
      this.rockets = this.rockets.filter((r) => r.life > 0);
    }
    /* Leaves the rocket launcher on open ground, a short run away from somebody. */
    placeRocket() {
      const near = this.survivors, p = near[Math.floor(this.rand() * near.length)] || { x: this.start.x, z: this.start.z }, g = this.grid, flow = g.flood(p.x, p.z, new Uint16Array(g.n * g.n)), room = this.half ? this.half - 1.5 : 60;
      let spot = { x: p.x, z: p.z };
      for (let go = 0; go < 80; go++) {
        const a = this.rand() * Math.PI * 2, far = (this.half ? 6 : 2.4) + this.rand() * (this.half ? 6 : 1.6), x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far;
        if (Math.max(Math.abs(x), Math.abs(z)) > room || !g.inside(g.at(x), g.at(z)) || !g.open(x, z) || flow[g.at(z) * g.n + g.at(x)] === 65535 || this.solids.some((s) => (s.lift || s.door) && covers(s, x, z, 0.6))) continue;
        /* The middle of the square, so it never sits half inside something. */
        spot = { x: g.mid(g.at(x)), z: g.mid(g.at(z)) };
        break;
      }
      this.addDrop({ id: this.nextId++, type: 'rocket', ...spot });
    }

    /* `credit` is empty when somebody else's phone is counting this one. */
    blast(x, y, z, radius, dmg, credit, more = {}) {
      this.emit('blast', { x, y, z, radius, kind: more.kind });
      if (!credit) return;
      let kills = 0;
      for (const f of this.foes.slice()) {
        if (f.dead) continue;
        const def = CS.ENEMIES[f.kind], mid = f.y + def.height * 0.5 * (f.big || 1), d = Math.max(0, Math.hypot(f.x - x, mid - y, f.z - z) - def.size * (f.big ? f.big * 1.6 : 1));
        if (d > radius) continue;
        const cover = this.clear(x, y + 0.2, z, f.x, mid, f.z) ? 1 : 0.35;
        const len = Math.hypot(f.x - x, f.z - z) || 1;
        if (this.hurtFoe(f, dmg * (1 - (0.75 * d) / radius) * cover, { part: 'blast', at: [f.x, mid, f.z], dir: [(f.x - x) / len, 0.6, (f.z - z) / len], ...credit })) kills++;
        else if (more.burn) this.ignite(f, more.burn, credit);
      }
      if (kills >= 3) this.emit('multikill', { kills });
      for (const s of this.solids) if (s.task && !s.gone && Math.hypot(s.x - x, s.z - z) < radius + s.hw) this.quest.struck(s, dmg, credit);
      for (const s of this.solids) if (s.blast && !s.gone && Math.hypot(s.x - x, s.z - z) < radius) s.lit = s.lit || { t: 0.12 + Math.hypot(s.x - x, s.z - z) * 0.05, credit };
    }

    /* ---------- red barrels ---------- */

    hurtBarrel(s, dmg, credit) {
      if (s.gone) return;
      s.hp -= dmg;
      if (s.hp <= 0) this.burst(s, credit);
      else this.emit('clang', { solid: s });
    }
    burst(s, credit, by = null) {
      if (s.gone) return;
      s.gone = true;
      s.lit = null;
      this.grid.rebuild(this.solids);
      this.emit('barrel', { solid: s, mine: Boolean(credit) });
      this.blast(s.x, 0.5, s.z, 4, 150, credit && { ...credit, weapon: 'barrel' });
      const p = this.me, d = p ? Math.hypot(p.x - s.x, Math.max(0, p.y - s.y1), p.z - s.z) : 99;
      if (d < 3.6 && p.alive) p.hurt(26 * (1 - d / 4.6), s.x, s.z, credit ? credit.by : by);
    }
    restoreBarrels() {
      let any = false;
      for (const s of this.solids) if (s.blast && s.gone) { s.gone = false; s.hp = s.full; any = true; this.emit('restock', { solid: s }); }
      if (any) this.grid.rebuild(this.solids);
    }

    /* ---------- hurting and killing ---------- */

    /* Returns true if this was the final blow. */
    hurtFoe(f, dmg, info = {}) {
      if (f.dead || f.safe > 0 || (f.seat !== undefined && this.phase !== 'fight')) return false;
      if (f.kind === 'human') dmg *= ((CS.WEAPONS[info.weapon] || {}).vs || 1) * ((info.weapon && this.soft) || 1);
      dmg = Math.max(1, Math.round(dmg));
      const def = CS.ENEMIES[f.kind];
      f.flash = 0.1;
      f.rest = 0;
      this.emit('hurt', { foe: f, dmg, info });
      if (!this.host || f.remote) this.emit('claim', { foe: f, dmg, info });
      if (f.remote) return false;
      f.hp -= dmg;
      if (f.hp <= 0) { this.kill(f, info); return true; }
      f.pain = (f.pain || 0) + dmg;
      if (this.host && f.pain >= def.stun && f.state !== 'rise' && f.state !== 'stun' && !def.flies && f.kind !== 'human') { f.pain = 0; this.setState(f, 'stun'); }
      return false;
    }

    kill(f, info = {}) {
      if (f.dead) return;
      f.dead = true;
      f.hp = 0;
      this.emit('kill', { foe: f, info });
      const def = CS.ENEMIES[f.kind];
      if (this.core && this.host && !info.calm) this.metal += Math.max(1, Math.round(def.points * CS.BASE.worth));
      if (def.bang && !info.calm) this.goOff(f, def, info);
      if (this.host && def.splits && !info.calm) for (let i = 0; i < def.splits; i++) { const s = { x: f.x + Math.cos(f.yaw) * (i ? -0.45 : 0.45), z: f.z - Math.sin(f.yaw) * (i ? -0.45 : 0.45) }; this.slide(s, 0.3, f.up); this.spawn('mini', s, { up: f.up, look: f.look }); }
      /* In a boss rush the small ones go with the big one. */
      if (f.kind === 'boss' && this.play === 'rush' && this.host) { this.queue = []; for (const q of this.foes.slice()) if (!q.dead) this.kill(q, { calm: true }); }
      if (f.kind === 'human' && this.mode === 'duel') this.endRound('won');
      if (f.seat !== undefined) this.lostSeat(f, info);
      if (this.host && this.mode === 'survival') this.maybeDrop(f);
    }

    /* ---------- pick-ups ---------- */

    maybeDrop(f) {
      const sure = f.kind === 'boss' ? 3 : f.kind === 'brute' ? 1 : 0;
      this.dry = (this.dry || 0) + 1;
      const lucky = this.rand() < 0.14 + this.dry * 0.02;
      for (let i = 0; i < (sure || (lucky ? 1 : 0)); i++) {
        this.dry = 0;
        const roll = this.rand(), type = roll < 0.42 ? 'health' : roll < 0.82 ? 'ammo' : 'utility';
        const spot = { x: f.x + (i ? (this.rand() - 0.5) * 2 : 0), z: f.z + (i ? (this.rand() - 0.5) * 2 : 0) };
        this.slide(spot, 0.4);
        this.addDrop({ id: this.nextId++, type, x: spot.x, z: spot.z });
      }
    }
    addDrop(d) {
      /* The rocket launcher waits until somebody takes it. */
      d.life = d.type === 'rocket' ? Infinity : 25;
      d.age = 0;
      this.drops.push(d);
      this.emit('drop', { drop: d });
    }
    stepDrops(dt) {
      const p = this.me;
      for (const d of this.drops) {
        d.life -= dt;
        d.age += dt;
        if (p && p.alive && p.y < 1.7 && Math.hypot(p.x - d.x, p.z - d.z) < 1.5) this.take(d);
        else if (d.life <= 0) this.emit('dropend', { drop: d });
      }
      this.drops = this.drops.filter((d) => d.life > 0);
    }
    take(d) {
      if (d.life <= 0) return;
      d.life = 0;
      this.me.gain(d.type);
      this.emit('take', { drop: d, mine: true });
    }

    /* This phone takes over running the enemies, for example when the host leaves. */
    becomeHost() {
      this.host = true;
      if (this.mode === 'team') { for (const s of this.seats) if (s.who === 'bot') { if (s.f) s.f.remote = false; s.back = 2; } this.emit('host', {}); return; }
      for (const f of this.foes) { if (f.state !== 'rise') this.setState(f, 'move'); f.vx = f.vz = 0; f.next = f.next || 2; f.gait = f.gait || 1; }
      if (this.quest) this.quest.takeOver();
      else if (this.mode === 'survival' && this.phase === 'fight') {
        const missing = Math.max(0, this.left - this.foes.length);
        const rush = this.play === 'rush';
        this.queue = (rush ? CS.rushList(this.wave, this.players.length || 1, this.level, this.rand) : CS.waveList(this.wave, this.players.length || 1, this.level, this.rand, this.era)).filter((k) => k !== 'boss').slice(0, missing);
        while (this.queue.length < missing) this.queue.push('zombie');
        if (rush && !this.foes.some((f) => f.kind === 'boss')) this.queue.unshift('boss');
      }
      this.nextId += 5000;
      this.emit('host', {});
    }
  };

  /* ================= you ================= */

  CS.Player = class Player {
    constructor(game, loadout, id = 'me', name = 'You') {
      this.game = game;
      this.id = id;
      this.name = name;
      this.me = true;
      this.x = game.start.x;
      this.z = game.start.z;
      this.y = 0;
      this.vx = this.vy = this.vz = 0;
      this.grounded = true;
      this.off = this.wish = 0;
      this.running = false;
      /* Sliding: seconds left of it, until the next one, and how low you are (0 to 1). */
      this.skidding = this.skidRest = this.skidWish = this.low = 0;
      this.skidDir = { x: 0, z: 1, v: SKID.walk };
      /* Jumps in mid air since you last stood on something. */
      this.hopped = 0;
      /* What you stand on, the zip line you hang from, and how long a booster still carries you. */
      this.on = this.zip = null;
      this.flung = 0;
      /* With a job to do you start looking where to go. */
      this.yaw = game.quest ? game.start.yaw || 0 : 0;
      this.pitch = 0;
      this.eye = 1.45;
      this.hp = this.maxHp = 100;
      this.alive = true;
      this.mods = { dmg: 1, reload: 1, mag: 1, leech: 0, head: 1, blast: 1, speed: 1 };
      this.perks = [];
      /* Every weapon that is yours: loadout.earned names the ones you unlocked. Three are ready at a time, and each remembers its own bullets. */
      this.bag = {};
      const open = (id) => !CS.locked(id) || (loadout.earned || []).includes(id), gear = game.mode === 'survival' ? loadout.gear || [] : [];
      /* What you bought to wear only helps in waves, so duels stay fair. */
      this.pouch = gear.includes('pouch') ? 1.3 : 1;
      if (gear.includes('vest')) this.hp = this.maxHp = 120;
      if (gear.includes('boots')) this.mods.speed += 0.08;
      if (gear.includes('gloves')) this.mods.reload *= 0.88;
      this.belt = gear.includes('belt') ? 1 : 0;
      /* Scopes, silencers and big magazines work everywhere, extra damage only in waves. */
      this.parts = loadout.parts || {};
      for (const s of CS.SLOTS.slice(0, 3)) for (const id of s.picks) if (open(id)) this.own(id);
      this.guns = CS.SLOTS.slice(0, 3).map((s) => this.bag[loadout[s.id]] || this.bag[s.picks[0]]);
      const kit = CS.SLOTS[3].picks.includes(loadout.utility) && open(loadout.utility) ? loadout.utility : 'grenade';
      this.kit = { id: kit, def: CS.WEAPONS[kit], count: CS.WEAPONS[kit].count + this.belt };
      this.guard = null;
      this.spun = this.spinFor = 0;
      /* How far back the string of a bow is, from 0 to 1. */
      this.taut = 0;
      /* The tank of a jetpack, whether it burns right now, and the boomerang that has not come back yet: see gadgets.js. */
      this.fuel = 1;
      this.flying = this.thrust = this.pressed = false; this.lit = this.sent = this.rested = 0;
      this.rang = null;
      this.volley = null;
      this.slot = 0;
      this.cool = 0.3;
      this.kitCool = 0;
      this.reloading = 0;
      this.bloom = 0;
      /* wants: you asked to aim. scoped: you really are, which you cannot while you reload. */
      this.wants = this.scoped = false;
      this.queued = null;
      this.steps = 0;
      this.owed = 0;
      this.score = this.kills = this.heads = this.shots = this.hits = this.streak = this.combo = 0;
      this.comboFor = 0;
      this.waveHurt = 0;
    }

    get gun() { return this.guns[this.slot]; }
    own(id) { const def = this.parts[id] ? CS.tuned(id, this.parts[id], this.game.mode !== 'survival') : CS.WEAPONS[id]; this.bag[id] = { id, def, mag: def.mag || 0, spare: this.room({ def }) }; }
    /* Hard to hear. */
    get hush() { return Boolean(this.gun.def.quiet); }
    /* This one weapon and nothing else, with all the bullets you want: Gun game and Infection. */
    hold(id) {
      if (this.only === id && this.guns.length === 1) return;
      this.only = id;
      this.bag = { [id]: { id, def: CS.WEAPONS[id], mag: 0, spare: 0 } };
      const g = this.bag[id];
      g.mag = this.magSize(g); g.spare = g.def.mag ? 999 : 0;
      this.guns = [g];
      this.kit.count = 0;
      this.slot = 0; this.last = undefined;
      this.reloading = 0; this.wants = this.scoped = false; this.queued = this.volley = null; this.spun = this.spinFor = 0;
      this.cool = Math.max(this.cool, 0.35);
      this.game.emit('equip', { weapon: id });
    }
    /* An emote lasts until it is over, or until you do something else. */
    show(id) {
      if (!this.alive || !this.grounded || this.skidding > 0 || !CS.EMOTES.some((e) => e.id === id)) return false;
      this.aim(false);
      this.act = { id, at: this.game.time };
      this.game.emit('emote', { by: this.id, id });
      return true;
    }
    calm() { if (!this.act) return; this.act = null; this.game.emit('emote', { by: this.id, id: '' }); }
    /* How many spare bullets you carry for this weapon. */
    room(g) { return Math.round((g.def.spare || 0) * this.pouch); }
    /* Something you aim and throw, rather than use on the spot. */
    get sets() { return this.lobs || this.kit.id === 'mine' || Boolean(this.kit.def.pulls || this.kit.def.doors); }
    get lobs() { return this.kit.id === 'grenade' || Boolean(this.kit.def.throws); }
    magSize(g = this.gun) { return g.def.launch ? 1 : Math.round((g.def.mag || 0) * this.mods.mag); }
    /* One helping of bullets for this weapon. */
    pack(g) { return clamp(this.magSize(g), 5, 50); }
    /* Bullets go over your head while you slide. */
    get tall() { return ((this.thing ? 0.6 : 1) - 0.42 * this.low) * this.game.sizeOf(this); }
    /* How wide you are where you bump into things. A giant still fits through every gap that others fit through. */
    get girth() { return this.big ? 0.48 : 0.36; }
    /* Only from a walk or a run, never standing still. Steps you really take count too. */
    get canSkid() { return this.alive && this.skidding <= 0 && this.skidRest <= 0 && (Math.hypot(this.vx, this.vz) > 1.2 || this.owed > 0.1); }
    /* Standing on something, or in the air above it. */
    get high() { return this.grounded ? this.y > 0.6 : this.y > 1.3; }
    /* Every weapon you can change to right now. */
    get arsenal() { return CS.CYCLE.filter((id) => (id === 'rocket' ? this.guns[3] : this.bag[id])); }

    /* ---------- moving ---------- */
    /* ctl: { x, y, run } is the stick (right, ahead) and whether you want to sprint. */
    step(dt, ctl) {
      if (this.act && (Math.hypot(ctl.x, ctl.y) > 0.25 || !this.alive || !this.grounded || this.skidding > 0 || this.game.time - this.act.at > CS.EMOTES.find((e) => e.id === this.act.id).time)) this.calm();
      this.cool -= dt;
      this.kitCool -= dt;
      this.bloom = Math.max(0, this.bloom - dt * 0.09);
      this.chill = Math.max(0, (this.chill || 0) - dt);
      this.scorch(dt);
      if ((this.comboFor -= dt) <= 0) this.combo = 0;
      this.skidRest -= dt;
      this.skidWish -= dt;
      this.scoped = this.wants && this.canAim;
      if (!this.alive) { this.running = false; this.skidding = 0; this.zip = null; this.low = damp(this.low, 0, 9, dt); if (this.flying) this.burn(dt); this.leap(dt); return; }
      /* The button is held down: only a jetpack cares. */
      this.thrust = Boolean(ctl.up);
      this.flung = Math.max(0, this.flung - dt);
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), push = Math.min(1, Math.hypot(ctl.x, ctl.y)), len = Math.hypot(ctl.x, ctl.y) || 1;
      this.running = Boolean(ctl.run && ctl.y > 0.35 && !this.scoped);
      /* In the air you keep most of the speed you jumped with. */
      const speed = 3.5 * this.mods.speed * this.game.paceOf(this) * push * (this.chill > 0 ? 0.55 : 1) * (this.load ? CS.TEAM.load : 1) * (this.gun.def.swift || 1) * (this.spun > 0.1 ? this.gun.def.slow || 1 : 1) * (this.scoped ? (this.gun.def.glass && !this.gun.def.fitted ? 0.45 : 0.65) : this.running ? 1.6 : 1), sx = ctl.x / len, sy = ctl.y / len, grip = this.grounded ? 12 : this.flung > 0 ? 0.35 : 4;
      if (this.skidWish > 0 && this.grounded && this.canSkid) this.startSkid(s, c);
      if (this.skidding > 0) {
        const d = this.skidDir, v = (SKID.end + (d.v - SKID.end) * (this.skidding / SKID.time)) * this.mods.speed * (this.spun > 0.1 ? this.gun.def.slow || 1 : 1);
        this.vx = damp(this.vx, d.x * v, 22, dt);
        this.vz = damp(this.vz, d.z * v, 22, dt);
      } else {
        this.vx = damp(this.vx, (sx * c - sy * s) * speed, grip, dt);
        this.vz = damp(this.vz, (-sx * s - sy * c) * speed, grip, dt);
      }
      let mx = this.vx * dt, mz = this.vz * dt;
      /* Real footsteps, measured by the phone, are walked off smoothly. */
      if (this.owed > 0) {
        const go = Math.min(this.owed, dt * 3.4);
        this.owed -= go;
        mx -= s * go;
        mz -= c * go;
      }
      if (this.tug) { mx += this.tug.x * dt; mz += this.tug.z * dt; this.tug = null; }
      if (this.zip) mx = mz = 0;
      const far = Math.hypot(mx, mz), cuts = Math.max(1, Math.ceil(far / 0.2)), x0 = this.x, z0 = this.z;
      for (let i = 0; i < cuts && !this.zip; i++) { this.x += mx / cuts; this.z += mz / cuts; this.game.slide(this, this.girth, this.y); }
      /* It ends when the time is up, against a wall, and off an edge. */
      if (this.skidding > 0 && ((this.skidding -= dt) <= 0 || Math.hypot(this.x - x0, this.z - z0) < far * 0.35 || (!this.grounded && this.off > 0.1))) this.endSkid();
      this.low = damp(this.low, this.skidding > 0 ? 1 : 0, this.skidding > 0 ? 17 : 9, dt);
      for (const f of this.game.foes) {
        const e = CS.ENEMIES[f.kind], dx = this.x - f.x, dz = this.z - f.z, d = Math.hypot(dx, dz), k0 = f.big || 1, room = e.size * (f.big ? 1.7 : 1) + (this.big ? 0.6 : 0.34);
        if (this.zip || f.dead || e.flies || d >= room || f.y - this.y > 1.5 || this.y - f.y > e.height * 0.8 * k0) continue;
        const k = ((room - d) * Math.min(1, dt * 14)) / (d || 1);
        this.x += (dx || 0.01) * k; this.z += dz * k;
        this.game.slide(this, this.girth, this.y);
      }
      if (this.game.portals.length > 1) this.goThrough(dt);
      if (this.jets || this.flying) this.burn(dt);
      if (this.zip) this.glide(dt); else this.leap(dt);
      const { spin } = this.gun.def, was = this.spun;
      this.spinFor -= dt;
      this.spun = spin ? clamp(this.spun + (this.spinFor > 0 && this.reloading <= 0 ? dt / spin : -dt / 0.9), 0, 1) : 0;
      if (spin && !was && this.spun) this.game.emit('spin', { weapon: this.gun.id });
      if (this.volley && (this.volley.in -= dt) <= 0) this.salvo();
      if (this.taut) this.strain(dt);
      if (this.guard && (this.guard.t -= dt) <= 0) this.unguard();
      if (this.grounded && this.skidding <= 0) this.walked = (this.walked || 0) + far;
      if (this.reloading > 0 && (this.reloading -= dt) <= 0) this.finishReload();
      /* Fired the last rocket: back to the gun you had. */
      const tube = this.guns[3];
      if (tube && !tube.mag && !tube.spare && this.cool <= 0) { if (this.slot === 3) this.equip(this.last < 3 ? this.last : 0); this.guns.length = 3; if (this.last > 2) this.last = 1; this.game.emit('spent', {}); }
      if (this.queued && this.cool <= 0) { const q = this.queued; this.queued = null; if (q.until > this.game.time) this.fire(q.ray, q.slack); }
    }

    /* How many times you can jump again in mid air: the daggers do that, whatever you hold in your hands. */
    get hops() { const { mixed } = this.game; return (mixed && mixed.hops) || (this.guns[2] && this.guns[2].def.hops) || 0; }
    /* Ask for a jump. It counts for a moment, so pressing just before you land still works. */
    jump() {
      if (!this.alive) return;
      if (this.zip) { this.letGo(LEAP * 0.75); return; }
      const line = this.nearZip();
      if (line) this.grab(line); else this.wish = 0.16;
    }
    /* The end of a zip line you can reach from here, if there is one. It only goes down, or level both ways. */
    nearZip() {
      if (this.zip || !this.alive) return null;
      for (const z of this.game.zips) for (const [from, to] of [[z.a, z.b], [z.b, z.a]]) if (to[1] <= from[1] + 0.3 && Math.hypot(this.x - from[0], this.z - from[2]) < CS.ZIP.grab && Math.abs(this.y - from[1]) < 1.1) return { from, to, len: z.len };
      return null;
    }
    grab(line) {
      this.zip = { ...line, d: 0.5, v: Math.max(3.5, Math.hypot(this.vx, this.vz)) };
      this.grounded = false; this.on = null; this.wish = 0; this.vy = 0;
      if (this.skidding > 0) this.endSkid();
      this.game.emit('zip', { by: this.id, on: true });
    }
    letGo(vy = 1) {
      if (this.zip.rope) { this.unhook(vy); return; }
      const q = this.zip, k = q.v / q.len;
      this.zip = null;
      this.vx = (q.to[0] - q.from[0]) * k * 0.7; this.vz = (q.to[2] - q.from[2]) * k * 0.7; this.vy = vy;
      this.off = 1; this.hopped = 0;
      this.game.emit('zip', { by: this.id, on: false });
    }
    /* Hanging from the wire, all the way to the other end. */
    glide(dt) {
      if (this.zip.rope) { this.reelIn(dt); return; }
      const q = this.zip, { from, to, len } = q;
      q.v = Math.min(CS.ZIP.speed, q.v + 9 * dt);
      q.d += q.v * dt;
      const k = Math.min(1, q.d / len), sag = Math.sin(k * Math.PI) * Math.min(0.5, len * 0.03);
      this.x = lerp(from[0], to[0], k); this.z = lerp(from[2], to[2], k);
      this.y = Math.max(0, lerp(from[1], to[1], k) + 0.45 * Math.min(1, (1 - k) * 8, k * 8) - sag);
      this.vx = ((to[0] - from[0]) / len) * q.v; this.vz = ((to[2] - from[2]) / len) * q.v;
      this.grounded = false;
      this.eye = (1.45 - SKID.drop * this.low) * this.game.sizeOf(this) + this.y;
      if (q.d >= len - 0.5) this.letGo();
    }

    /* Ask for a slide. Pressed in the air, it starts as you land. */
    skid() { if (this.alive) this.skidWish = this.grounded ? 0.12 : 0.3; }
    startSkid(s, c) {
      const v = Math.hypot(this.vx, this.vz), d = this.skidDir;
      this.skidWish = 0;
      this.skidding = SKID.time;
      /* The way you are going. */
      if (v > 1.2) { d.x = this.vx / v; d.z = this.vz / v; } else { d.x = -s; d.z = -c; }
      d.v = v > 4.2 ? SKID.run : SKID.walk;
      this.game.emit('skid', { by: this.id });
    }
    endSkid() { this.skidding = 0; this.skidRest = SKID.rest; }

    /* Up, down, and standing on whatever is below. */
    leap(dt) {
      const game = this.game;
      this.wish -= dt;
      this.off = this.grounded ? 0 : this.off + dt;
      if (this.wish > 0 && (this.grounded || (this.off < 0.12 && this.vy <= 0))) {
        this.wish = 0;
        /* Jumping out of a slide keeps its speed. */
        if (this.skidding > 0) this.endSkid();
        this.vy = LEAP * (this.big ? 1.3 : 1);
        this.grounded = false;
        this.off = 1;
        game.emit('jump', { by: this.id });
      }
      const floor = game.floorAt(this.x, this.z, this.y), on = game.under, fast = this.vy;
      /* Once more in mid air. If your feet are about to touch down it waits for that, so you do not waste it. */
      if (this.wish > 0 && !this.grounded && this.hopped < this.hops && this.y - floor > Math.max(0, -this.vy) * 0.1) {
        this.wish = 0;
        this.hopped++;
        this.vy = Math.max(this.vy, LEAP);
        this.off = 1;
        game.emit('jump', { by: this.id, again: true });
      }
      if (this.vy <= 0 && this.y <= floor) {
        /* A low ledge: feet find it on their own. */
        if (this.y < floor) this.y = Math.min(floor, this.y + 5 * dt);
        this.vy = 0;
        this.grounded = true;
        this.hopped = 0;
        this.on = on;
        if (on && on.fling && this.alive) this.boost(on, floor);
      } else {
        this.grounded = false;
        this.on = null;
        this.vy -= FALL * game.pull * dt;
        this.y += this.vy * dt;
        if (this.vy <= 0 && this.y <= floor) {
          this.y = Math.max(this.y, floor - STEP);
          this.hopped = 0;
          if (on && on.bounce && this.alive) { this.vy = on.bounce; this.y = floor; this.off = 1; game.emit('spring', { solid: on }); }
          else if (on && on.fling && this.alive) this.boost(on, floor);
          else { this.vy = 0; this.grounded = true; this.on = on; if (this.y > floor - 0.2) this.y = floor; if (fast < -2.5) game.emit('landed', { fast: -fast }); }
        }
      }
      this.eye = (1.45 - SKID.drop * this.low) * this.game.sizeOf(this) + this.y;
      if (this.big) this.eye = game.duck(this, dt);
    }

    /* Lava does not wait: get off it, or jump over it. */
    scorch(dt) {
      this.hot = Math.max(0, (this.hot || 0) - dt);
      const { burns } = this.game;
      if (!burns.length || !this.alive || !this.grounded || this.y > 0.15 || this.hot > 0 || this.game.kind === 'hide' || !burns.some(([x, z, r]) => Math.hypot(this.x - x, this.z - z) < r)) return;
      this.hot = BURN.every;
      this.hurt(BURN.dmg, this.x, this.z);
      this.game.emit('scorched', {});
    }
    /* Off you go, the way the arrow points. */
    boost(on, floor) {
      const { v, x, z } = on.fling;
      if (this.skidding > 0) this.endSkid();
      this.vy = v * Math.sqrt(this.game.pull);
      this.vx = x * 8.4; this.vz = z * 8.4;
      this.y = Math.max(this.y, floor); this.grounded = false; this.on = null; this.off = 1; this.flung = 1.1;
      this.game.emit('spring', { solid: on });
    }

    /* A new round: back to your corner as good as new. */
    refill(spot) {
      Object.assign(this, { x: spot.x, z: spot.z, y: 0, vx: 0, vy: 0, vz: 0, yaw: spot.yaw, pitch: 0, eye: 1.45, grounded: true, wish: 0, owed: 0, skidding: 0, skidRest: 0, skidWish: 0, low: 0, hp: this.maxHp, alive: true, reloading: 0, bloom: 0, wants: false, scoped: false, queued: null, cool: 0.3, kitCool: 0, guard: null, volley: null, spun: 0, spinFor: 0, zip: null, on: null, flung: 0 });
      for (const id in this.bag) { const g = this.bag[id]; g.mag = this.magSize(g); g.spare = this.only && g.def.mag ? 999 : this.room(g); }
      this.kit.count = this.only ? 0 : this.kit.def.count === Infinity ? Infinity : 2;
      this.taut = this.sent = 0; this.fuel = 1; this.rang = null;
    }

    stride(metres) { this.steps++; this.owed = Math.min(2.4, this.owed + metres); }

    /* ---------- shooting ---------- */

    /* ray: { o:[x,y,z], d:[x,y,z] }. slack scales aim help (touch 1, mouse less). */
    fire(ray, slack = 1) {
      this.calm();
      const g = this.gun, def = g.def, game = this.game;
      /* Hide and seek: a crate has no gun, and somebody with closed eyes does not shoot. */
      if (this.thing || this.blind) return false;
      if (!this.alive || game.phase === 'over' || (game.mode !== 'survival' && game.phase !== 'fight')) return false;
      if (this.cool > 0) { if (this.cool < 0.16) this.queued = { ray, slack, until: game.time + 0.2 }; return false; }
      if (def.reach) return this.slash(ray, def);
      if (def.pitch) return this.pitchIt(ray, slack, def);
      if (def.comes) return this.throwRang(ray, slack, def);
      if (g.mag <= 0 && this.reloading > 0) return false;
      if (g.mag <= 0) {
        if (!this.reload()) { const next = this.guns[1]; game.emit('empty', {}); if (this.slot === 0 && next && next.mag + next.spare > 0) this.equip(1); else this.swap('pistol'); }
        this.cool = 0.2;
        return false;
      }
      if (this.reloading > 0) { if (!def.shells) return false; this.reloading = 0; }
      /* A bow: as long as you hold it, the string goes back. loose() lets the arrow go. */
      if (def.draw) return this.tension(ray, slack);
      /* The barrels have to turn first. Keep holding. */
      if (def.spin) { this.spinFor = 0.25; if (this.spun < 1) return false; }
      this.cool = def.spin || def.cone ? Math.max(this.cool, -0.5 * def.rate) + def.rate : def.rate;
      if (def.burst) this.volley = { id: g.id, left: Math.min(def.burst, g.mag) - 1, in: def.gap, slack };
      this.shoot(ray, slack);
      return true;
    }
    /* The rest of a burst, each along wherever you point by then. */
    salvo() {
      const v = this.volley;
      if (v.left <= 0 || this.gun.id !== v.id || this.gun.mag <= 0 || this.reloading > 0) { this.volley = null; return; }
      v.left--;
      v.in += this.gun.def.gap;
      const yaw = this.yaw + (this.veer || 0), pitch = this.pitch + (this.lift || 0), c = Math.cos(pitch);
      this.shoot(this.sight ? this.sight() : { o: [this.x, this.eye, this.z], d: [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c] }, v.slack);
    }
    shoot(ray, slack) {
      const g = this.gun, def = g.def, game = this.game;
      g.mag--;
      this.shots++;
      if (def.launch) { this.launch(ray, slack, def); if (g.mag <= 0) this.reload(); return; }
      if (def.cone) { this.torch(ray, def); if (g.mag <= 0) this.reload(); return; }
      if (def.lob) { this.lobIt(ray, slack, def); if (g.mag <= 0) this.reload(); return; }
      const base = !this.scoped ? def.spread : def.scoped !== undefined ? def.scoped : def.spread * (def.pellets ? 0.75 : 0.45), wide = (def.draw ? (1 - this.taut) * def.wild : 0) + base + this.bloom * (this.scoped ? 0.6 : 1) + Math.min(0.02, Math.hypot(this.vx, this.vz) * 0.0018);
      const lines = [], tally = new Map(), deep = def.draw && this.taut < 1 ? 1 : def.pierce || 1;
      for (let i = 0; i < (def.pellets || 1); i++) {
        const d = this.scatter(ray.d, wide), hit = game.trace(ray.o, d, { slack: def.assist * slack * (def.pellets ? 0.5 : 1), pierce: deep, doors: true, ...(def.far ? { range: def.far } : {}) });
        /* Through a portal: the line ends there, and goes on at the other one. */
        if (hit.door) { lines.push({ end: hit.door.at, hit: hit.hits.length > 0, wall: null }); game.emit('beyond', { by: this.id, weapon: g.id, ...hit.door }); } else lines.push({ end: hit.hits.length && deep < 2 ? hit.hits[0].at : hit.end, hit: hit.hits.length > 0, wall: hit.wall });
        for (const h of hit.hits) {
          const t = tally.get(h.foe) || { dmg: 0, best: h };
          const head = h.part === 'head' || h.part === 'eye';
          /* What goes through several of them goes through a plate as well. */
          if (h.part === 'plate' && deep > 1) h.mul = 0.6;
          let dmg = def.dmg * (def.draw ? 0.22 + 0.78 * this.taut * this.taut : 1) * h.mul * (head ? this.mods.head : 1) * this.mods.dmg;
          if (def.fall) dmg *= CS.lerp(1, def.fall[2], clamp((h.t - def.fall[0]) / (def.fall[1] - def.fall[0]), 0, 1));
          t.dmg += dmg;
          if (h.mul > t.best.mul) t.best = h;
          tally.set(h.foe, t);
        }
        if (hit.drop) game.take(hit.drop);
        if (hit.wall && hit.wall.solid && hit.wall.solid.task) game.quest.struck(hit.wall.solid, def.dmg * (def.fall ? 0.7 : 1) * this.mods.dmg, { by: this.id, weapon: g.id });
        if (hit.wall && hit.wall.solid && hit.wall.solid.blast) game.hurtBarrel(hit.wall.solid, def.dmg * 1.5, { by: this.id, weapon: g.id });
      }
      this.bloom = Math.min(0.04, this.bloom + def.bloom);
      game.emit('shot', { weapon: g.id, ray, lines, by: this.id, ...(def.draw ? { pull: this.taut } : {}) });
      if (tally.size) this.hits++;
      for (const [foe, t] of tally) if (t.best.mul <= 0) game.emit('plated', { foe, at: t.best.at, by: this.id }); else game.hurtFoe(foe, t.dmg, { part: t.best.part, at: t.best.at, dir: ray.d, by: this.id, weapon: g.id });
      if (tally.size && (def.burn || def.chill || def.arcs)) this.sting(def, tally, ray);
      if (g.mag <= 0) this.reload();
    }

    /* A tongue of fire: everything in front of you, as far as it reaches. */
    torch(ray, def) {
      const game = this.game, wall = game.rayWorld(ray.o, ray.d, def.cone), far = wall ? wall.t : def.cone, end = [0, 1, 2].map((i) => ray.o[i] + ray.d[i] * far), credit = { by: this.id, weapon: this.gun.id };
      let any = 0;
      for (const f of game.foes.slice()) {
        if (f.dead) continue;
        const e = CS.ENEMIES[f.kind], mid = f.y + (e.flies ? 0 : e.height * 0.55), v = [f.x - ray.o[0], mid - ray.o[1], f.z - ray.o[2]], d = Math.hypot(...v) || 0.001;
        const off = Math.acos(clamp((v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]) / d, -1, 1));
        if (d - e.size > def.cone || off > def.arc + Math.atan((e.size + e.height * 0.25) / d) || !game.clear(ray.o[0], ray.o[1], ray.o[2], f.x, Math.max(0.3, mid), f.z)) continue;
        any++;
        game.hurtFoe(f, def.dmg * this.mods.dmg, { part: 'body', at: [f.x, mid, f.z], dir: ray.d, ...credit });
        game.ignite(f, [def.burn[0] * this.mods.dmg, def.burn[1]], credit);
      }
      for (const s of game.solids) if (s.task && !s.gone && CS.covers(s, ray.o[0] + ray.d[0] * def.cone * 0.7, ray.o[2] + ray.d[2] * def.cone * 0.7, 0.6)) game.quest.struck(s, 8, credit);
      for (const s of game.solids) if (s.blast && !s.gone) { const dx = s.x - ray.o[0], dz = s.z - ray.o[2], d = Math.hypot(dx, dz); if (d < def.cone && Math.abs(wrap(Math.atan2(dx, dz) - Math.atan2(ray.d[0], ray.d[2]))) < 0.2) game.hurtBarrel(s, 5, credit); }
      if (any) this.hits++;
      game.emit('shot', { weapon: this.gun.id, ray, lines: [{ end, hit: any > 0, wall }], by: this.id });
    }

    /* The rocket leaves from beside your head and flies to the spot you point at. */
    launch(ray, slack, def) {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), from = [this.x - s * 0.5 + c * 0.2, this.eye - 0.1, this.z - c * 0.5 - s * 0.2];
      const hit = this.game.trace(ray.o, ray.d, { slack: def.assist * slack }), to = hit.hits.length ? hit.hits[0].at : hit.end, v = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...v) || 1;
      /* Nose against a wall: go off right there instead of on the other side of it. */
      const near = !this.game.clear(this.x, this.eye, this.z, ...from) || len < 0.8;
      this.hits += hit.hits.length ? 1 : 0;
      this.game.addRocket(near ? ray.o.slice() : from, near ? ray.d : v.map((q) => q / len), { mine: true, by: this.id, weapon: this.gun.id, dmg: def.dmg * this.mods.dmg * this.mods.blast, radius: def.radius * Math.sqrt(this.mods.blast) });
    }

    slash(ray, def) {
      const game = this.game, flat = Math.hypot(ray.d[0], ray.d[2]) || 1, fx = ray.d[0] / flat, fz = ray.d[2] / flat;
      this.cool = def.rate;
      this.shots++;
      let any = 0;
      for (const f of game.foes.slice()) {
        if (f.dead) continue;
        const e = CS.ENEMIES[f.kind], k = f.kind === 'human' ? game.sizeOf(f) : 1, mine = Math.max(1, game.sizeOf(this)), dx = f.x - this.x, dz = f.z - this.z, dist = Math.hypot(dx, dz) || 0.001;
        if (dist - e.size * k > def.reach || Math.abs(wrap(Math.atan2(dx, dz) - Math.atan2(fx, fz))) > def.arc + (e.size * k) / dist) continue;
        const mid = clamp(this.eye, f.y + 0.2, f.y + e.height * k);
        if (mid > this.y + 3.1 * mine || mid < this.y - 0.9 || !game.clear(this.x, this.y + 1.3 * mine, this.z, f.x, Math.max(0.6, mid - 0.3), f.z)) continue;
        any++;
        game.hurtFoe(f, def.dmg * this.mods.dmg, { part: 'body', at: [f.x - (dx / dist) * e.size, mid - 0.25, f.z - (dz / dist) * e.size], dir: [fx, 0.1, fz], by: this.id, weapon: this.gun.id });
        if (def.push && game.host && !f.dead && !f.remote && f.kind !== 'boss' && !e.flies) { const k = def.push * (f.kind === 'brute' ? 0.4 : 1); f.shove = { x: (dx / dist) * k, z: (dz / dist) * k }; }
      }
      for (const s of game.solids) if (s.task && !s.gone && CS.covers(s, this.x + fx * def.reach * 0.6, this.z + fz * def.reach * 0.6, 0.35)) game.quest.struck(s, def.dmg * 0.8 * this.mods.dmg, { by: this.id, weapon: this.gun.id });
      for (const s of game.solids) if (s.blast && !s.gone && this.y < s.y1 + 0.9 && Math.hypot(s.x - this.x, s.z - this.z) < def.reach) { if (Math.abs(wrap(Math.atan2(s.x - this.x, s.z - this.z) - Math.atan2(fx, fz))) < 0.5) game.hurtBarrel(s, 12, { by: this.id, weapon: this.gun.id }); }
      if (any) this.hits++;
      game.emit('slash', { weapon: this.gun.id, any, by: this.id });
      return true;
    }

    scatter(d, wide) {
      if (!wide) return d;
      const r = this.game.rand, a = r() * 6.283, k = Math.sqrt(r()) * wide;
      /* Two directions square to the shot. */
      const flat = Math.hypot(d[0], d[2]) || 1e-6, rx = d[2] / flat, rz = -d[0] / flat;
      const ux = -d[1] * rz, uy = d[0] * rz - d[2] * rx, uz = d[1] * rx, p = Math.cos(a) * k, q = Math.sin(a) * k;
      const v = [d[0] + rx * p - ux * q, d[1] - uy * q, d[2] + rz * p - uz * q], len = Math.hypot(...v);
      return [v[0] / len, v[1] / len, v[2] / len];
    }

    reload() {
      const g = this.gun;
      if (!g.def.mag || this.reloading > 0 || g.mag >= this.magSize() || g.spare <= 0) return false;
      this.reloadFor = this.reloading = g.def.reload * this.mods.reload + (g.def.shells ? 0.25 : 0);
      this.scoped = false;
      this.game.emit('reload', { weapon: g.id, time: this.reloading });
      return true;
    }
    finishReload() {
      const g = this.gun, room = this.magSize() - g.mag, n = Math.min(g.def.shells ? 1 : room, g.spare, room);
      g.mag += n;
      g.spare -= n;
      this.reloading = 0;
      this.game.emit(g.def.shells && g.mag < this.magSize() && g.spare > 0 ? 'shell' : 'loaded', { weapon: g.id });
      if (g.def.shells && g.mag < this.magSize() && g.spare > 0) this.reloadFor = this.reloading = g.def.reload * this.mods.reload;
    }

    equip(slot, anew) {
      if ((slot === this.slot && !anew) || !this.guns[slot]) return;
      if (slot !== this.slot) this.last = this.slot;
      this.slot = slot;
      this.reloading = 0;
      this.wants = this.scoped = false;
      this.queued = this.volley = null;
      this.spun = this.spinFor = this.taut = 0;
      this.cool = Math.max(this.cool, 0.28);
      this.game.emit('equip', { weapon: this.gun.id });
      if (this.gun.def.mag && this.gun.mag <= 0) this.reload();
    }

    /* Any weapon you own, straight into your hands. It takes the place of the one of its kind. */
    swap(id) {
      if (id === 'rocket') { this.equip(3); return; }
      const g = this.bag[id], slot = g ? CS.SLOTS.findIndex((s) => s.id === g.def.slot) : -1;
      if (slot < 0 || this.gun === g) return;
      const anew = this.guns[slot] !== g;
      this.guns[slot] = g;
      this.equip(slot, anew);
    }
    /* The next one along, or the one before it. */
    browse(by = 1) { const all = this.arsenal, n = all.length; this.swap(all[(all.indexOf(this.gun.id) + by + n) % n]); }

    /* Aim down the sights: closer, steadier and slower on your feet. After a reload you go back to it by yourself. */
    get canAim() { return this.alive && Boolean(this.gun.def.zoom) && this.reloading <= 0; }
    aim(on) {
      if (on) this.calm();
      this.wants = Boolean(on && this.gun.def.zoom);
      this.scoped = this.wants && this.canAim;
      return this.scoped;
    }

    /* ---------- grenade and medkit ---------- */

    /* Where a grenade would land. It goes for the enemy nearest your crosshair,
       then for the spot you point at, and never lands uselessly far away.        */
    nadeSpot(ray) {
      const game = this.game, [ox, , oz] = ray.o, flat = Math.hypot(ray.d[0], ray.d[2]) || 1, fx = ray.d[0] / flat, fz = ray.d[2] / flat;
      let best = null, low = 0.3;
      for (const f of game.foes) {
        if (f.dead) continue;
        const dx = f.x - ox, dz = f.z - oz, dist = Math.hypot(dx, dz);
        if (dist < 1.5 || dist > 15) continue;
        const off = Math.abs(wrap(Math.atan2(dx, dz) - Math.atan2(fx, fz)));
        if (off < low && game.clear(ox, ray.o[1], oz, f.x, Math.max(0.8, f.y), f.z)) { low = off; best = f; }
      }
      if (best) return [best.x + (best.vx || 0) * 0.5, best.up + 0.1, best.z + (best.vz || 0) * 0.5];
      const hit = game.rayWorld(ray.o, ray.d, 60);
      /* Pointing at a roof or the top of a crate: it stays up there. */
      if (hit && hit.solid && hit.n[1] > 0.5 && hit.t * flat < 14) return [ox + ray.d[0] * hit.t, hit.solid.y1 + 0.1, oz + ray.d[2] * hit.t];
      let far = hit ? hit.t * flat - (hit.solid ? 0.4 : 0) : 8;
      if (!hit && ray.d[1] > 0) far = 8 + ray.d[1] * 10;
      far = clamp(far, 2.5, 14);
      return [ox + fx * far, 0.1, oz + fz * far];
    }

    /* From your hand to where it lands. */
    toss(ray) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { from: [this.x - s * 0.55 - c * 0.24, this.eye - 0.08, this.z - c * 0.55 + s * 0.24], to: this.nadeSpot(ray) }; }
    /* On the floor just in front of your feet, and never inside something. */
    minePlace() {
      const game = this.game, s = Math.sin(this.yaw), c = Math.cos(this.yaw), spot = { x: this.x - s * 0.95, z: this.z - c * 0.95 };
      game.slide(spot, 0.2, this.y);
      return [spot.x, game.floorAt(spot.x, spot.z, this.y + 0.1), spot.z];
    }
    get reachOfKit() { return (this.kit.def.radius || 0) * Math.sqrt(this.mods.blast); }
    /* What you see before you let go: the way through the air, and the spot. */
    preview(ray) {
      if (this.kit.def.pulls) return this.hookLine(ray);
      if (this.kit.def.doors) return this.doorLine(ray);
      if (this.kit.id === 'mine') return { path: null, at: this.minePlace(), radius: this.reachOfKit };
      const { from, to } = this.toss(ray), { path, at } = this.game.flight(from, to);
      return { path, at, radius: this.reachOfKit };
    }

    useKit(ray) {
      this.calm();
      const k = this.kit, game = this.game;
      if (!this.alive || this.kitCool > 0 || game.phase === 'over' || (game.mode !== 'survival' && game.phase !== 'fight')) return false;
      if (k.count <= 0) { game.emit('nokit', { id: k.id }); return false; }
      if (k.id === 'medkit') {
        if (this.hp >= this.maxHp) { game.emit('full', {}); return false; }
        k.count--;
        this.kitCool = k.def.rate;
        this.heal(k.def.heal);
        game.emit('heal', {});
        return true;
      }
      if (k.id === 'shield') {
        if (this.guard && this.guard.hp >= k.def.holds) { game.emit('full', {}); return false; }
        k.count--;
        this.kitCool = k.def.rate;
        this.guard = { hp: k.def.holds, full: k.def.holds, t: k.def.lasts, long: k.def.lasts };
        game.emit('guard', { on: true });
        return true;
      }
      if (k.def.pulls) return this.shootHook(ray);
      if (k.def.doors) return this.openDoor(ray);
      /* You wear a jetpack. The button lifts you off, and holding it keeps you up. */
      if (k.def.jets) { if (this.grounded) this.jump(); return true; }
      if (k.id === 'mine') {
        const [x, y, z] = this.minePlace();
        k.count--;
        this.kitCool = k.def.rate;
        const mine = game.addMine(x, z, y, { by: this.id, dmg: k.def.dmg * this.mods.blast, radius: this.reachOfKit });
        game.emit('laid', { mine });
        return true;
      }
      k.count--;
      this.kitCool = k.def.rate;
      const { from, to } = this.toss(ray);
      const n = game.addNade(from, to, { mine: true, by: this.id, kind: k.def.throws, dmg: k.def.dmg * this.mods.blast, radius: this.reachOfKit });
      game.emit('throw', { nade: n, by: this.id });
      return true;
    }
    addUtility(n) { if (this.kit.def.pulls || this.kit.def.doors) this.kitCool = 0; if (this.kit.def.jets) this.fuel = 1; this.kit.count = Math.min(this.kit.def.max + (this.mods.blast > 1 ? 2 : 0) + this.belt, this.kit.count + n); }
    unguard() { this.guard = null; this.game.emit('guard', { on: false }); }

    /* ---------- health ---------- */

    heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
    /* by: who did it, for the score of a team battle. */
    hurt(dmg, x, z, by) {
      if (!this.alive || this.away || this.safe > 0 || this.game.phase === 'over' || this.game.mode === 'range' || (this.game.mode !== 'survival' && this.game.phase !== 'fight')) return;
      if (by) this.hitBy = { by, at: this.game.time };
      this.calm();
      dmg = Math.max(1, Math.round(dmg * (this.game.mode === 'survival' ? CS.LEVELS[this.game.level].dmg : 1)));
      if (this.guard) {
        const n = Math.min(this.guard.hp, dmg);
        this.guard.hp -= n;
        dmg -= n;
        this.game.emit('blocked', { n, x, z });
        if (this.guard.hp <= 0) this.unguard();
        if (!dmg) return;
      }
      this.hp = Math.max(0, this.hp - dmg);
      this.streak = 0;
      this.waveHurt += dmg;
      this.game.emit('ouch', { dmg, x, z });
      if (this.hp <= 0) { this.slain = by || null; this.alive = false; this.wants = this.scoped = false; this.reloading = this.spun = 0; this.volley = this.guard = null; this.game.emit('down', { x, z }); }
    }
    revive(share = 0.6) {
      if (this.alive) return;
      this.alive = true;
      this.hp = Math.round(this.maxHp * share);
      this.game.emit('revive', {});
    }

    /* ---------- rewards ---------- */

    gain(type) {
      if (type === 'health') this.heal(30);
      if (type === 'utility') this.addUtility(1);
      if (type === 'rocket') {
        const def = CS.WEAPONS.rocket, have = this.guns[3];
        if (have) have.spare += def.mag + def.spare;
        else { this.guns[3] = { id: 'rocket', def, mag: def.mag, spare: def.spare }; this.equip(3); this.cool = Math.max(this.cool, 0.45); }
      }
      if (type === 'ammo') for (const g of Object.values(this.bag)) if (g.def.mag) g.spare = Math.min(g.spare + this.pack(g) * 2, this.room(g) * 1.5);
    }
    credit(foe, info) {
      const def = CS.ENEMIES[foe.kind], head = info.part === 'head' || info.part === 'eye';
      this.combo = Math.min(10, this.combo + 1);
      this.comboFor = 4;
      this.kills++;
      this.streak++;
      if (head) this.heads++;
      const points = Math.round((def.points * (head ? 1.5 : 1) * (1 + (this.combo - 1) * 0.1)) / 5) * 5;
      this.score += points;
      if (this.mods.leech) this.heal(this.mods.leech);
      return points;
    }
    /* Between waves: a breather, some bullets and a bit of health. */
    resupply(wave) {
      this.revive();
      this.heal(20);
      this.addUtility(/medkit|shield|cloak/.test(this.kit.id) ? wave % 2 : Math.max(0, this.kit.def.count - this.kit.count) || 1);
      for (const g of Object.values(this.bag)) if (g.def.mag) g.spare = Math.min(g.spare + this.pack(g), Math.max(this.room(g), g.spare));
      this.score += wave * 50;
    }
    addPerk(id) {
      const perk = CS.PERKS.find((p) => p.id === id);
      if (!perk) return;
      perk.apply(this.mods, this);
      this.perks.push(id);
      this.game.emit('perk', { perk });
    }
  };

  CS.rays = { hitBall, hitRod, hitBox, hitDrum, covers };
  CS.Grid = Grid;
})(typeof window === 'undefined' ? globalThis : window);
