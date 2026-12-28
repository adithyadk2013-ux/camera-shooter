/* Team battles: the rules, and several phones playing one battle together.
   Run with: node --test test/teams.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'progress', 'rules', 'teams', 'net']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, T = CS.TEAM, DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };

function battle({ kind = 'fight', size = 2, world = 'arena', seat = 0, seed = 3, level = 1 } = {}) {
  const g = new CS.Game({ world, mode: 'team', kind, size, seed, level }), log = [], me = new CS.Player(g, LOAD);
  g.on((t, d) => log.push([t, d]));
  g.players.push(me);
  g.sitDown(seat);
  const run = (sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { me.step(DT, { x: 0, y: 0 }); g.step(DT); if (each) each(); } };
  return { g, me, log, run, count: (t, f = () => true) => log.filter((e) => e[0] === t && f(e[1])).length };
}
/* Nobody but you: every bot stays where it is and holds its fire. */
const calm = (b) => { b.g.thinkSeat = () => {}; return b; };

test('every map has room for both teams and a way from flag to flag', () => {
  for (const world of CS.PLACES) {
    const { g } = battle({ world, kind: 'flag', size: 3 }), n = g.grid.n, flow = g.grid.flood(g.spots[0].flag.x, g.spots[0].flag.z, new Uint16Array(n * n));
    for (const [k, side] of g.spots.entries()) for (const q of [side.flag, ...side.start]) {
      assert.ok(g.grid.open(q.x, q.z), world + ' open'); assert.ok(flow[g.grid.at(q.z) * n + g.grid.at(q.x)] < 65535, world + ' within reach');
      assert.ok(k ? q.z < -8 : q.z > 8, world + ' at its own end');
    }
    const all = g.spots.flatMap((s) => [s.flag, ...s.start]);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1.4)));
    assert.ok(Math.hypot(g.spots[0].flag.x - g.spots[1].flag.x, g.spots[0].flag.z - g.spots[1].flag.z) > 20);
  }
});

test('bots fill both teams, fight, and somebody wins', () => {
  for (const [kind, size] of [['fight', 2], ['fight', 3], ['flag', 2], ['flag', 3]]) {
    const b = battle({ kind, size, world: kind === 'flag' ? 'desert' : 'neon' });
    b.run(1);
    assert.equal(b.g.foes.length, size); assert.equal(b.g.players.length, size); assert.equal(b.g.phase, 'rest');
    b.run(4.2);
    assert.equal(b.g.phase, 'fight');
    for (let i = 0; i < 90 && b.g.phase !== 'over'; i++) b.run(5);
    assert.equal(b.g.phase, 'over'); assert.equal(b.count('teamover'), 1);
    assert.ok(Math.max(...b.g.points) === b.g.goal || b.g.timeLeft === 0);
    if (kind === 'fight') assert.equal(b.g.points[0] + b.g.points[1], b.count('felled'));
  }
});

test('you go down, the others get the point, and you are back at your own end', () => {
  const b = calm(battle()), { g, me } = b;
  b.run(6.5);
  me.x = 0; me.z = -6;
  const rook = g.foes[0];
  me.hurt(60, rook.x, rook.z, rook.id); me.hurt(60, rook.x, rook.z, rook.id);
  assert.equal(me.alive, false);
  b.run(0.1);
  assert.deepEqual(g.points, [0, 1]);
  const d = b.log.find((e) => e[0] === 'felled')[1];
  assert.equal(d.victim, g.mySeat); assert.equal(d.killer, g.seats[rook.seat]); assert.equal(g.seats[rook.seat].kills, 1);
  b.run(T.back + 0.1);
  assert.ok(me.alive); assert.equal(me.hp, 100); assert.ok(me.z > 8); assert.equal(b.count('back'), 1);
  /* For a moment nobody can hurt you. */
  me.hurt(50, 0, 0, rook.id); assert.equal(me.hp, 100);
  b.run(T.safe + 0.1); me.hurt(50, 0, 0, rook.id); assert.equal(me.hp, 50);
  assert.deepEqual(g.points, [0, 1]);
});

test('a bot you beat is a point for you, never two, and it comes back', () => {
  const b = calm(battle()), { g, me } = b;
  b.run(6.5);
  const f = g.foes[0], seat = g.seats[f.seat];
  g.hurtFoe(f, 60, { by: me.id }); g.hurtFoe(f, 60, { by: me.id }); g.hurtFoe(f, 60, { by: me.id });
  assert.deepEqual(g.points, [1, 0]); assert.equal(g.mySeat.kills, 1); assert.equal(seat.downs, 1);
  b.run(0.1); assert.equal(g.foes.length, 1);
  b.run(T.back + 1.2); assert.equal(g.foes.length, 2); assert.ok(seat.f !== f && seat.f.hp === 100 && seat.f.z < -8);
});

test('bullets go through friends without hurting them', () => {
  const b = calm(battle()), { g, me } = b;
  b.run(6.5);
  const mate = g.seats[1], foe = g.foes[0];
  Object.assign(me, { x: 0, z: 9, yaw: 0 }); Object.assign(mate.f, { x: 0, z: 6 }); Object.assign(foe, { x: 0, z: 2 });
  me.cool = 0; me.fire({ o: [0, me.eye, 9], d: [0, 0, -1] }, 1); b.run(0.05);
  assert.equal(mate.f.hp, 100); assert.ok(foe.hp < 100);
});

test('capture the flag: take it, carry it, bring it home', () => {
  const b = calm(battle({ kind: 'flag' })), { g, me } = b, what = () => b.log.filter((e) => e[0] === 'flag').map((e) => e[1].what);
  b.run(6.5);
  const [mine, theirs] = g.flags;
  /* Your own flag at home is not yours to take. */
  Object.assign(me, { x: mine.x, z: mine.z }); b.run(0.1); assert.equal(mine.at, 'home');
  for (const f of g.foes) Object.assign(f, { x: 12, z: 0 });
  Object.assign(me, { x: theirs.x, z: theirs.z }); b.run(0.1);
  assert.equal(theirs.at, 'held'); assert.equal(theirs.by, 0); assert.ok(me.load);
  Object.assign(me, { x: 0, z: 0 }); b.run(0.1); assert.ok(Math.hypot(theirs.x, theirs.z) < 0.5);
  Object.assign(me, { x: g.spots[0].flag.x, z: g.spots[0].flag.z }); b.run(0.1);
  assert.deepEqual(g.points, [1, 0]); assert.equal(theirs.at, 'home'); assert.equal(theirs.x, g.spots[1].flag.x);
  b.run(0.1); assert.ok(!me.load);
  assert.deepEqual(what(), ['taken', 'scored']);
});

test('capture the flag: a dropped flag can be saved, picked up, or goes home by itself', () => {
  const b = calm(battle({ kind: 'flag' })), { g, me } = b;
  b.run(6.5);
  const [mine, theirs] = g.flags, foe = g.foes[0];
  for (const s of g.seats) if (s.f) Object.assign(s.f, { x: 12 + s.n * 0.5, z: 0 });
  Object.assign(foe, { x: mine.x, z: mine.z }); Object.assign(me, { x: -10, z: 4 }); b.run(0.1);
  assert.equal(mine.at, 'held'); assert.equal(mine.by, foe.seat);
  Object.assign(foe, { x: 0, z: 1 }); b.run(0.1);
  g.hurtFoe(foe, 500, { by: me.id });
  assert.equal(mine.at, 'down'); assert.ok(Math.abs(mine.z - 1) < 0.3);
  assert.deepEqual(g.points, [0, 0]);
  b.run(1); Object.assign(me, { x: mine.x, z: mine.z }); b.run(0.1); assert.equal(mine.at, 'home');
  /* Down with their flag in your hands, and nobody comes for it. */
  me.safe = 0; Object.assign(me, { x: theirs.x, z: theirs.z }); b.run(0.1); assert.equal(theirs.at, 'held');
  Object.assign(me, { x: 0, z: 3 }); b.run(0.1); me.hurt(500, 0, 0, 'seat3'); b.run(0.1);
  assert.equal(theirs.at, 'down'); b.run(T.lie); assert.equal(theirs.at, 'home');
});

test('nothing of a team battle leaks into duels and waves', () => {
  const g = new CS.Game({ world: 'arena', mode: 'duel', seed: 1 }), me = new CS.Player(g, LOAD);
  g.players.push(me); g.spawn('human', CS.DUEL_SPOTS[2], { name: 'Rook' });
  for (let i = 0; i < 400; i++) { me.step(DT, { x: 0, y: 0 }); g.step(DT); }
  assert.equal(g.seats, undefined); assert.equal(g.mySeat, undefined); assert.equal(g.phase === 'fight' || g.phase === 'over', true);
});

/* ---------- without teams: Gun game and Infection ---------- */

test('gun game: everybody alone, a new gun for every takedown, and the last gun wins', () => {
  for (const size of [2, 3]) for (const world of ['arena', 'moon']) {
    const b = battle({ kind: 'guns', size, world, seed: size }), { g, me } = b;
    assert.equal(g.seats.length, size * 2); assert.equal(new Set(g.seats.map((s) => s.side)).size, size * 2);
    assert.equal(me.gun.id, 'pistol'); assert.equal(me.guns.length, 1); assert.equal(me.kit.count, 0);
    b.run(1);
    assert.equal(g.foes.length, size * 2 - 1, 'they are all against you'); assert.equal(g.players.length, 1);
    for (const f of g.foes) for (const e of g.foes) assert.ok(f === e || Math.hypot(f.x - e.x, f.z - e.z) > 3);
    for (let i = 0; i < 110 && g.phase !== 'over'; i++) b.run(5);
    assert.equal(g.phase, 'over'); assert.equal(b.count('teamover'), 1);
    const end = b.log.find((e) => e[0] === 'teamover')[1], top = Math.max(...g.seats.map((s) => s.kills));
    if (end.winner) assert.equal(end.winner.kills, top); else assert.ok(end.draw === false || end.draw === true);
    assert.ok(top === g.goal || g.timeLeft === 0, `${top} of ${g.goal}`);
  }
});
test('gun game: your own way up the ladder, and the same gun after you went down', () => {
  const b = calm(battle({ kind: 'guns', size: 2 })), { g, me } = b, want = CS.ladder(2);
  assert.equal(want.length, T.goal.guns[2]); assert.equal(CS.ladder(3).length, T.goal.guns[3]);
  b.run(6);
  for (let n = 0; n < want.length; n++) {
    assert.equal(me.gun.id, want[n], 'step ' + n);
    if (n === 3) { me.safe = 0; const f = g.foes.find((q) => !q.dead); me.hurt(500, f.x, f.z, f.id); b.run(T.back + 0.2); assert.ok(me.alive); assert.equal(me.gun.id, want[3]); assert.ok(me.gun.spare > 500); }
    b.run(5.5);
    const f = g.foes.find((q) => !q.dead && !(q.safe > 0));
    g.hurtFoe(f, 500, { by: me.id, weapon: me.gun.id });
  }
  b.run(0.1);
  assert.equal(g.phase, 'over'); assert.ok(b.log.find((e) => e[0] === 'teamover')[1].won);
  assert.equal(b.count('level'), want.length - 1);
});
test('infection: one starts, everybody caught changes sides, and it ends', () => {
  const ends = [];
  for (let seed = 1; seed <= 6; seed++) {
    const b = battle({ kind: 'infect', size: seed % 2 ? 2 : 3, seed, seat: 1 }), { g } = b;
    b.run(1); assert.ok(g.seats.every((s) => s.side === 0)); assert.equal(g.foes.length, 0, 'friends until it starts');
    b.run(4); assert.equal(g.seats.filter((s) => s.side).length >= 1, true); assert.ok(g.first >= 0);
    let was = 1;
    for (let i = 0; i < 40 && g.phase !== 'over'; i++) { b.run(5); const now = g.seats.filter((s) => s.side).length; assert.ok(now >= was); was = now; }
    assert.equal(g.phase, 'over');
    const end = b.log.find((e) => e[0] === 'teamover')[1];
    assert.ok(g.timeLeft === 0 ? end.left > 0 : end.left === 0 && end.winner === g.seats[g.lastLeft]);
    ends.push(end.left);
    for (const s of g.seats) if (s.f && !s.f.dead) assert.equal(s.f.look, s.side ? T.zed : g.side ? T.theirs : T.ours);
  }
});
test('infection: when you are caught you get up right there, with claws, and hunt the others', () => {
  const b = calm(battle({ kind: 'infect', size: 2, seat: 0 })), { g, me } = b;
  g.rand = () => 0.9; b.run(5);
  assert.equal(g.first, 3); assert.equal(g.foes.length, 1); assert.equal(g.players.length, 3);
  me.x = 3; me.z = 2; me.safe = 0; b.run(2);
  const z = g.foes[0]; me.hurt(500, z.x, z.z, z.id); b.run(0.1);
  assert.equal(g.side, 1); assert.equal(g.foes.length, 2, 'the two who are left are your prey now'); assert.equal(g.players.length, 2, 'you and the other zombie');
  assert.ok(g.foes.every((f) => f.look === T.theirs) && g.players[1].look === T.zed);
  b.run(3); assert.ok(me.alive); assert.equal(me.gun.id, 'claws'); assert.ok(Math.hypot(me.x - 3, me.z - 2) < 0.5);
  for (const n of [1, 2]) { b.run(2); const f = g.foes.find((q) => q.seat === n); f.x = me.x; f.z = me.z - 1.6; me.yaw = 0; me.cool = 0; f.safe = 0; for (let i = 0; i < 3; i++) { me.cool = 0; me.fire({ o: [me.x, me.eye, me.z], d: [0, 0, -1] }); } b.run(0.1); }
  assert.equal(g.phase, 'over'); const end = b.log.find((e) => e[0] === 'teamover')[1];
  assert.equal(end.left, 0); assert.equal(end.winner, g.seats[2]); assert.equal(end.won, false, 'you were caught first');
});

/* ================= several phones ================= */

/* A room where everything arrives a little later. */
function room({ lag = 0.09 } = {}) {
  const phones = [], hub = { now: 0, phones, most: 0, bytes: 0 };
  hub.phone = (id, { born } = {}) => {
    const seen = new Map(), link = { id, ready: true, codes: true, send(s) { const text = JSON.stringify(s); hub.most = Math.max(hub.most, text.length); hub.bytes += text.length; for (const q of phones) if (q !== p && !q.gone) q.mail.push({ at: hub.now + lag, id, text }); }, peers: () => [...seen].map(([k, v]) => ({ id: k, state: v })) };
    const app = {
      id, set: { look: 3, level: 1 }, place: 'arena', name: id, ended: null, log: [], playing: false,
      menu: { people() {}, asked() {}, duelNote() {} }, view: { sound: { play() {} } },
      joined(n) { this.log.push('+' + n); }, left(n) { this.log.push('-' + n); }, crowded() { this.log.push('full'); }, finish() {},
      start(opt) {
        this.net.leave(); this.opt = opt; this.ended = null; this.playing = true;
        const g = (this.game = new CS.Game({ world: opt.world || 'arena', mode: 'team', kind: opt.kind, size: opt.size, seed: 5 + phones.length, level: 1 }));
        this.me = new CS.Player(g, LOAD, id, id); g.players.push(this.me); g.sitDown(opt.seat || 0);
        this.felled = []; this.flagged = [];
        g.on((t, d) => { if (this.game !== g) return; if (t === 'felled') this.felled.push(d.victim.n + '<' + (d.killer ? d.killer.n : '-')); if (t === 'flag') this.flagged.push(d.what); if (t === 'teamover') this.ended = d; });
        this.net.enter(g, opt);
      },
      open(opt = {}) { this.start({ net: 'team', gid: 'g' + id + hub.now.toFixed(1), kind: 'fight', size: 2, ...opt }); },
      joinBattle(side) { const b = this.net.battle(); if (!b || b.full) return b ? 'full' : 'none'; this.start({ net: 'team', guest: true, gid: b.gid, kind: b.kind, size: b.size, world: b.world, seat: this.net.freeSeat(b, side) }); return 'in'; },
    };
    app.net = new CS.Net(app); app.net.link = link; app.net.born = born || 1000 + phones.length;
    const p = { app, link, seen, mail: [], gone: false, get g() { return app.game; }, get me() { return app.me; }, seat: (n) => app.game.seats[n], leave() { this.gone = true; for (const q of phones) q.seen.delete(id); } };
    phones.push(p);
    return p;
  };
  hub.run = (sec, each) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      hub.now += DT;
      for (const p of phones) {
        if (p.gone) continue;
        p.mail = p.mail.filter((m) => { if (m.at > hub.now) return true; const from = phones.find((q) => q.link.id === m.id); if (!from.gone) p.seen.set(m.id, JSON.parse(m.text)); return false; });
        if (p.frozen) continue;
        p.app.net.update(DT);
        if (p.g && p.app.net.mode) { p.me.step(DT, p.stick || { x: 0, y: 0 }); p.g.step(DT); }
      }
      if (each) each();
    }
  };
  return hub;
}
const still = (...list) => list.forEach((p) => { p.g.thinkSeat = () => {}; });

test('a friend takes a bot\'s place, and both phones see the same battle', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob');
  r.run(0.5); a.app.open(); r.run(1.5);
  const info = b.app.net.battle();
  assert.equal(info.host.id, 'Ada'); assert.deepEqual(info.seats, ['Ada', null, null, null]); assert.equal(info.full, false);
  assert.equal(b.app.joinBattle(1), 'in'); r.run(1);
  assert.equal(b.g.mySeat.n, 2); assert.equal(b.g.side, 1); assert.equal(b.g.host, false);
  assert.equal(a.seat(2).who, 'Bob'); assert.equal(b.seat(0).who, 'Ada'); assert.equal(a.seat(1).who, 'bot');
  assert.deepEqual(a.app.log, ['+Bob']);
  still(a); r.run(6);
  assert.equal(a.g.phase, 'fight'); assert.equal(b.g.phase, 'fight'); assert.ok(Math.abs(a.g.timeLeft - b.g.timeLeft) < 0.5);
  b.me.x = 3; b.me.z = -3; a.me.x = -3; a.me.z = 5; r.run(1);
  const seen = a.seat(2).f; assert.ok(Math.hypot(seen.x - 3, seen.z + 3) < 0.2 && seen.remote && !seen.ours);
  assert.ok(Math.hypot(b.seat(0).f.x + 3, b.seat(0).f.z - 5) < 0.2);
  /* The bots stand in the same place on both. */
  for (const n of [1, 3]) assert.ok(Math.hypot(a.seat(n).f.x - b.seat(n).f.x, a.seat(n).f.z - b.seat(n).f.z) < 0.4);
  assert.equal(b.seat(3).f.ours, true); assert.equal(b.seat(1).f.ours, false);
});

test('shots between phones count once, for the right person', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob');
  r.run(0.3); a.app.open(); r.run(0.5); b.app.joinBattle(1); r.run(1); still(a); r.run(6);
  a.g.hurtFoe(a.seat(2).f, 30, { by: 'Ada', part: 'body' }); a.g.hurtFoe(a.seat(2).f, 10, { by: 'Ada', part: 'head' });
  r.run(1); assert.equal(b.me.hp, 60); assert.ok(Math.abs(a.seat(2).f.hp - 60) < 1);
  a.g.hurtFoe(a.seat(2).f, 70, { by: 'Ada' }); r.run(3);
  assert.equal(b.me.alive, false);
  for (const p of [a, b]) { assert.deepEqual(p.app.felled, ['2<0']); assert.deepEqual(p.g.points, [1, 0]); }
  assert.equal(a.g.mySeat.kills, 1); assert.equal(b.seat(0).kills, 1);
  r.run(3); assert.ok(b.me.alive); assert.ok(a.seat(2).f && !a.seat(2).f.dead && a.seat(2).f.z < -6);
  /* A guest beats a bot that lives on the host's phone. */
  b.g.hurtFoe(b.seat(1).f, 60, { by: 'Bob' }); r.run(0.1); b.g.hurtFoe(b.seat(1).f, 60, { by: 'Bob' }); r.run(1);
  for (const p of [a, b]) { assert.deepEqual(p.app.felled, ['2<0', '1<2']); assert.deepEqual(p.g.points, [1, 1]); assert.ok(p.seat(1).f.dead); }
});

test('bots on the host\'s phone can hurt a guest, and get the point', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob');
  r.run(0.3); a.app.open(); r.run(0.5); b.app.joinBattle(1); r.run(7);
  let low = 100;
  a.me.x = 14; a.me.z = 14;
  r.run(25, () => { if (b.me.alive) { const f = b.seat(1).f; if (f && !f.dead) { b.me.x = Math.max(-12, Math.min(12, f.x + 2)); b.me.z = Math.max(-12, Math.min(12, f.z + 2)); } low = Math.min(low, b.me.hp); } });
  assert.ok(low < 100, 'was hit'); assert.deepEqual(a.g.points, b.g.points);
  assert.deepEqual(a.app.felled, b.app.felled);
});

test('six phones, a flag, and nobody is a bot', () => {
  const r = room(), all = ['Ada', 'Bob', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus'].map((n) => r.phone(n));
  r.run(0.3); all[0].app.open({ kind: 'flag', size: 3 }); r.run(0.5);
  for (const p of all.slice(1, 6)) { assert.equal(p.app.joinBattle(), 'in'); r.run(0.6); }
  assert.equal(all[6].app.joinBattle(), 'full');
  r.run(6);
  const seats = all[0].g.seats.map((s) => s.who);
  assert.equal(new Set(seats).size, 6); assert.ok(!seats.includes('bot'));
  for (const p of all.slice(0, 6)) { assert.deepEqual(p.g.seats.map((s) => (s === p.g.mySeat ? p.link.id : s.who)), seats); assert.equal(p.g.players.length, 3); assert.equal(p.g.foes.length, 3); }
  /* Sides filled up evenly, so the second one in plays against the first. */
  assert.equal(all[1].g.side, 1); assert.equal(all[2].g.side, 0);
  const b = all[1], flag = b.g.spots[0].flag, home = b.g.spots[1].flag;
  for (const p of all) if (p.g && p !== b) { p.me.x = 12; p.me.z = 0; }
  b.me.x = flag.x; b.me.z = flag.z; r.run(1);
  for (const p of all.slice(0, 6)) { assert.equal(p.g.flags[0].at, 'held'); assert.equal(p.g.seats[p.g.flags[0].by], p.g.seatOf('Bob')); }
  assert.ok(b.me.load); b.me.x = home.x; b.me.z = home.z; r.run(1);
  for (const p of all.slice(0, 6)) { assert.deepEqual(p.g.points, [0, 1]); assert.deepEqual(p.app.flagged, ['taken', 'scored']); assert.equal(p.g.flags[0].at, 'home'); }
  assert.ok(r.most < 1500, 'messages stay small: ' + r.most);
});

test('two people grab the same place: both get one', () => {
  const r = room({ lag: 0.3 }), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat');
  r.run(1); a.app.open(); r.run(1); b.app.joinBattle(1); c.app.joinBattle(1); assert.equal(b.g.mySeat.n, c.g.mySeat.n);
  r.run(2);
  assert.deepEqual(a.g.seats.map((s) => s.who), ['Ada', 'bot', 'Bob', 'Cat']); assert.equal(c.g.mySeat.n, 3); assert.equal(b.g.mySeat.n, 2);
});

test('two people open a battle at the same moment: they end up in one', () => {
  for (const flip of [false, true]) {
    const r = room({ lag: 0.4 }), a = r.phone(flip ? 'Zed' : 'Ada'), b = r.phone('Bob');
    r.run(1); a.app.open({ kind: 'fight' }); r.run(0.2); b.app.open({ kind: 'flag', size: 3 }); r.run(5);
    assert.equal(a.g.seats.length, b.g.seats.length); assert.equal(a.app.net.gid, b.app.net.gid); assert.equal(a.g.host !== b.g.host, true);
    assert.ok(a.g.seatOf('Bob')); assert.equal(a.g.kind, b.g.kind);
  }
});

test('three people open a battle at the same moment: nobody is left alone', () => {
  const r = room({ lag: 0.5 }), all = ['Cat', 'Ada', 'Bob', 'Dan'].map((n) => r.phone(n));
  r.run(1); for (const p of all) { p.app.open({ size: 3 }); r.run(0.15); } r.run(7);
  assert.equal(new Set(all.map((p) => p.app.net.gid)).size, 1); assert.equal(all.filter((p) => p.g.host).length, 1);
  for (const p of all) assert.equal(p.g.seats.filter((s) => s.who !== 'bot').length, 4);
});

test('the host leaves: the next one takes over, and the score stays', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat');
  r.run(0.3); a.app.open({ size: 3 }); r.run(0.4); b.app.joinBattle(); r.run(0.4); c.app.joinBattle(); r.run(1); still(a); r.run(6);
  a.g.points = [4, 7]; r.run(1); assert.deepEqual(c.g.points, [4, 7]);
  a.leave(); r.run(10);
  assert.equal(b.g.host, true); assert.equal(c.g.host, false); assert.ok(Math.max(b.g.points[0], b.g.points[1]) >= 7);
  assert.deepEqual(b.g.points, c.g.points); assert.equal(b.g.seats[0].who, 'bot'); assert.equal(c.g.seats[0].who, 'bot');
  assert.deepEqual(b.app.log.slice(-1), ['-Ada']);
  /* The bots go on, now run by the new host. */
  const at = b.g.seats.filter((s) => s.who === 'bot').map((s) => s.f && [s.f.x, s.f.z]); r.run(3);
  assert.ok(b.g.seats.filter((s) => s.who === 'bot').some((s, i) => at[i] && s.f && Math.hypot(s.f.x - at[i][0], s.f.z - at[i][1]) > 0.5));
  for (const s of c.g.seats) if (s.who === 'bot' && s.f && !s.f.dead && b.g.seats[s.n].f && !b.g.seats[s.n].f.dead) assert.ok(Math.hypot(s.f.x - b.g.seats[s.n].f.x, s.f.z - b.g.seats[s.n].f.z) < 1.5);
});

test('somebody drops out for a while: a bot steps in, and makes room again', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob');
  r.run(0.3); a.app.open(); r.run(0.4); b.app.joinBattle(1); r.run(6);
  b.frozen = true; r.run(7); assert.equal(a.g.seats[2].who, 'bot'); assert.ok(a.g.seats[2].f);
  b.frozen = false; r.run(1); assert.equal(a.g.seats[2].who, 'Bob'); assert.equal(b.g.mySeat.n, 2);
});

test('it ends on every phone, and the next battle is a new one', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob');
  r.run(0.3); a.app.open(); r.run(0.4); b.app.joinBattle(1); r.run(6);
  a.g.points = [14, 3]; still(a); a.g.hurtFoe(a.seat(3).f, 200, { by: 'Ada' }); r.run(1);
  assert.deepEqual([a.app.ended.won, b.app.ended.won], [true, false]); assert.deepEqual(b.g.points, [15, 3]);
  assert.equal(b.app.net.battle(), null, 'a finished battle is not offered');
  b.app.open({ kind: 'flag' }); r.run(1);
  assert.equal(a.app.net.battle().host.id, 'Bob'); assert.equal(a.app.joinBattle(1), 'in'); r.run(1);
  assert.equal(b.g.seats[2].who, 'Ada'); assert.equal(a.g.kind, 'flag');
});

test('nonsense from another phone does not break a battle', () => {
  const r = room(), a = r.phone('Ada'), bad = r.phone('Bad');
  r.run(0.3); a.app.open({ kind: 'flag' }); r.run(6);
  const junk = [null, -1, 99, 1e9, 'x', [], {}, NaN];
  bad.frozen = true;
  for (let i = 0; i < 120; i++) {
    const j = () => junk[(i * 7 + Math.floor(Math.random() * 8)) % junk.length];
    bad.link.send({ v: 2, n: 'Bad', j: 5, s: 'team', g: a.app.net.gid, i, y: j(), h: i % 2 ? j() : undefined, p: [j(), j(), j(), j(), j(), j(), j(), j()], w: [j(), j(), j(), j(), j(), j()], f: [[j(), j(), j()], j()], l: [[j(), j(), j()], j()], u: j(), e: [[i * 9 + 1, 'k', j()], [i * 9 + 2, 'z', j(), j()], [i * 9 + 3, 'q', j(), j(), j(), j(), j(), j(), j()], [i * 9 + 4, 'h', j(), j(), j(), j(), j()], [i * 9 + 5, 's', j()], [i * 9 + 6, 'g', j()], j()] });
    r.run(0.1);
  }
  for (const v of [a.me.x, a.me.z, a.me.hp, a.g.timeLeft, ...a.g.points, ...a.g.flags.flatMap((q) => [q.x, q.z])]) assert.ok(Number.isFinite(v));
  for (const s of a.g.seats) if (s.f) assert.ok(Number.isFinite(s.f.x + s.f.z + s.f.hp));
});

test('gun game on three phones: the same steps for everybody, and one winner', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat');
  r.run(0.3); a.app.open({ kind: 'guns' }); r.run(0.5);
  const info = b.app.net.battle(); assert.equal(info.kind, 'guns'); assert.equal(a.app.net.describe().s, 'party', 'older apps do not know this word');
  b.app.joinBattle(); r.run(0.5); c.app.joinBattle(); r.run(1); still(a); r.run(6);
  assert.equal(new Set([a, b, c].map((p) => p.g.mySeat.n)).size, 3);
  for (const p of [a, b, c]) { assert.equal(p.g.foes.length, 3); assert.equal(p.g.phase, 'fight'); assert.equal(p.me.gun.id, 'pistol'); }
  const bot = a.g.seats.find((s) => s.who === 'bot');
  for (let i = 0; i < T.goal.guns[2]; i++) {
    r.run(T.back + 2.5);
    /* Bob beats the bot, which lives on Ada's phone, and once Cat, on a phone of her own. */
    const n = i === 4 ? c.g.mySeat.n : bot.n;
    b.g.hurtFoe(b.seat(n).f, 60, { by: 'Bob' }); r.run(0.2); b.g.hurtFoe(b.seat(n).f, 60, { by: 'Bob' }); r.run(0.8);
    assert.equal(b.g.mySeat.kills, i + 1); assert.equal(a.g.seatOf('Bob').kills, i + 1); assert.equal(c.g.seatOf('Bob').kills, i + 1);
    if (i < T.goal.guns[2] - 1) { assert.equal(b.me.gun.id, CS.ladder(2)[i + 1]); assert.equal(c.g.seatOf('Bob').f.gun, CS.ladder(2)[i + 1]); }
  }
  assert.deepEqual([a, b, c].map((p) => p.app.ended && p.app.ended.won), [false, true, false]);
  for (const p of [a, c]) assert.equal(p.app.ended.winner.who, 'Bob');
});

test('infection on three phones: everybody sees who is a zombie', () => {
  for (const first of [0.05, 0.3, 0.8]) {
    const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
    r.run(0.3); a.app.open({ kind: 'infect' }); r.run(0.5); b.app.joinBattle(); r.run(0.5); c.app.joinBattle(); r.run(0.8); still(a);
    const rand = a.g.rand; a.g.rand = () => first; r.run(6); a.g.rand = rand;
    const sides = () => all.map((p) => p.g.seats.map((s) => s.side).join('')), n = Math.floor(first * 4);
    assert.equal(new Set(sides()).size, 1); assert.equal(a.g.seats[n].side, 1); for (const p of all) { assert.equal(p.g.first, n); assert.equal(p.g.side, p.g.mySeat.side); }
    r.run(2);
    /* The zombie catches one after the other. */
    const who = (k) => all.find((p) => p.g.mySeat.n === k);
    for (let k = 0, by = n; k < 4; k++) {
      if (k === n) continue;
      const v = who(k), z = v ? v.seat(by).f : null;
      if (v) { v.me.safe = 0; v.me.hurt(500, z ? z.x : 0, z ? z.z : 0, by === v.g.mySeat.n ? null : v.g.seats[by].who === 'bot' ? 'seat' + by : v.g.seats[by].who); }
      else { a.g.seats[k].f.safe = 0; a.g.hurtFoe(a.g.seats[k].f, 500, { by: a.g.seats[by].who === 'bot' ? 'seat' + by : a.g.seats[by].who }); if (!a.g.side) { a.g.kill(a.g.seats[k].f, { by: a.g.seats[by].who }); } }
      r.run(1); assert.equal(new Set(sides()).size, 1, sides().join(' ')); assert.equal(a.g.seats[k].side, 1);
      if (k < (n === 3 ? 2 : 3)) { r.run(3); for (const p of all) { assert.ok(p.me.alive); for (const s of p.g.seats) if (s !== p.g.mySeat) { assert.ok(s.f && !s.f.dead, 'seat ' + s.n); assert.equal(s.f.ours, s.side === p.g.side); assert.equal(p.g.foes.includes(s.f), !s.f.ours); assert.equal(p.g.players.includes(s.body), s.f.ours); } } }
    }
    const last = n === 3 ? 2 : 3;
    for (const p of all) { assert.ok(p.app.ended, 'over'); assert.equal(p.app.ended.left, 0); assert.equal(p.app.ended.winner.n, last); assert.equal(p.app.ended.won, p.g.mySeat.n === last || p.g.mySeat.n === n); }
  }
});
