/* Hot bomb and Guard the king, new in version 4.5: run with  node --test test/royal.test.js */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, T, battle, calm, room, still } = require('./room.js');
const flat = (g) => { g.solids = []; g.grid.rebuild([]); };
/* A battle without you: your place goes to a bot, and nobody minds that only bots are left. */
const bots = (opt) => { const b = battle(opt), { g, me } = b; g.mySeat.who = 'bot'; g.players = g.players.filter((p) => p !== me); Object.defineProperty(g, 'lull', { get: () => 0, set() {} }); b.end = (max = 330) => { for (let t = 0; t < max && g.phase !== 'over'; t += 1 / 60) g.step(1 / 60); return b.log.find((e) => e[0] === 'teamover'); }; return b; };
const put = (p, x, z) => { Object.assign(p, { x, z, vx: 0, vz: 0, vy: 0 }); if (p.me) { p.y = 0; p.grounded = true; } else { p.up = 0; p.y = 0; } };

/* ================= Hot bomb ================= */

test('hot bomb: somebody gets it, touching passes it on, and it cannot come straight back', () => {
  const b = calm(battle({ kind: 'bomb', size: 2 })), { g, me } = b; flat(g); b.run(5); assert.equal(g.phase, 'fight'); assert.equal(g.bomb.by, -1); assert.equal(me.gun.id, 'glove');
  b.run(CS.BOMB.first); assert.ok(g.holder); assert.equal(b.count('bombgot'), 1); assert.ok(g.bomb.t > 7 && g.bomb.t <= 20);
  g.seats.forEach((s, i) => { if (s.f) put(s.f, i * 5, 10); }); put(me, 0, 0); g.give(g.mySeat.n); g.bomb.t = g.bomb.full = 15; assert.equal(me.gun.id, 'hotbomb'); b.run(1);
  const s = g.seats[1]; put(s.f, 0.9, 0); b.run(0.05); assert.equal(g.bomb.by, 1); assert.equal(me.gun.id, 'glove'); assert.equal(s.f.gun, 'hotbomb'); assert.equal(g.mySeat.passed, 1); assert.equal(b.count('passed'), 1);
  /* Not straight back, but to somebody else. */
  b.run(1); assert.equal(g.handOver(s, g.mySeat), false); assert.ok(g.handOver(s, g.seats[2])); assert.equal(g.bomb.by, 2);
  b.run(2.4); g.give(1, 0); b.run(CS.BOMB.back + 0.1); assert.ok(g.handOver(s, g.mySeat)); assert.equal(me.gun.id, 'hotbomb');
});

test('hot bomb: it goes off, whoever holds it is out, and whoever passed it on gets the takedown', () => {
  const b = calm(battle({ kind: 'bomb', size: 2 })), { g, me } = b; flat(g); b.run(6); g.seats.forEach((s, i) => { if (s.f) put(s.f, i * 6, 10); }); put(me, 0, 0);
  g.give(1, 0); g.bomb.t = 0.3; b.run(0.5); assert.ok(g.seats[1].out); assert.equal(g.seats[1].place, 4); assert.equal(g.mySeat.kills, 1); assert.equal(b.count('bombed'), 1); assert.equal(g.bomb.by, -1); assert.equal(me.hp, 100);
  b.run(CS.BOMB.pause + 0.3); assert.ok(g.holder && !g.holder.out);
  g.give(g.mySeat.n, 2); g.bomb.t = 0.2; b.run(0.4); assert.equal(me.alive, false); assert.equal(g.mySeat.place, 3); assert.equal(g.seats[2].kills, 1); b.run(1); assert.equal(g.phase, 'fight'); assert.equal(g.outs, true);
});

test('hot bomb: gloves push and hurt nobody, a swing with the bomb passes it on, and falling down a hole means a new round', () => {
  const b = calm(battle({ kind: 'bomb', size: 2 })), { g, me } = b; flat(g); b.run(6); g.seats.forEach((s, i) => { if (s.f) put(s.f, i * 6, 10); }); put(me, 0, 0); me.yaw = 0; g.give(3); const f = g.seats[1].f; put(f, 0, -2);
  me.cool = 0; assert.ok(me.fire({ o: [0, 1.45, 0], d: [0, 0, -1] }, 1)); assert.ok(f.vz < -5, String(f.vz)); b.run(0.1); assert.equal(f.hp, 100); assert.equal(b.count('knocked'), 1); assert.equal(g.bomb.by, 3);
  g.give(g.mySeat.n); g.bomb.t = 9; b.run(1); put(f, 0, -2); me.cool = 0; me.fire({ o: [0, 1.45, 0], d: [0, 0, -1] }, 1); assert.equal(g.bomb.by, 1);
  g.kill(f, { by: '' }); b.run(0.8); assert.equal(g.bomb.by, -1); b.run(1.3); assert.ok(g.holder && g.holder.n !== 1);
});

test('hot bomb: only bots, they pass it on, and in the end one is left', () => {
  const passes = [];
  for (const [size, seed, world] of [[2, 1, 'arena'], [3, 2, 'neon'], [4, 3, 'isles'], [4, 5, 'school']]) {
    if (!CS.MAPS[world]) continue;
    const b = bots({ kind: 'bomb', size, seed, world }), over = b.end(250); assert.ok(over, world); assert.ok(b.g.timeLeft > 0, world + ' ' + b.g.timeLeft); assert.equal(b.g.inGame().length, 1); assert.ok(over[1].winner); assert.equal(b.count('bombed'), size * 2 - 1, world);
    passes.push(b.g.seats.reduce((n, s) => n + (s.passed || 0), 0) / b.count('bombed')); assert.ok(b.g.seats.every((s) => s.out || s.f));
  }
  console.log('passes per bomb', passes.map((n) => n.toFixed(1)).join(' ')); assert.ok(passes.every((n) => n > 0.8), passes.join());
});

test('hot bomb on three phones: everybody knows who has it, and everybody sees it go off', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'bomb', size: 2 }); a.g.clock = 5; r.run(0.4); assert.equal(b.app.net.battle().kind, 'bomb'); b.app.joinBattle(); r.run(0.4); c.app.joinBattle(); r.run(0.6); still(a); r.run(4.4);
  assert.ok(all.every((p) => p.g.phase === 'fight')); for (const p of all) flat(p.g);
  const seat = (p, n) => p.g.seatOf(n), at = (p, x, z) => put(p.me, x, z); at(a, 0, 0); at(b, 6, 0); at(c, 0, 6); const bot = a.g.seats.find((s) => s.who === 'bot'); put(bot.f, 12, 12); r.run(3);
  a.g.give(seat(a, 'Bob').n); a.g.bomb.n++; a.g.bomb.t = a.g.bomb.full = 30; r.run(1.1); for (const p of all) assert.equal(p.g.holder, seat(p, 'Bob'), p.link.id); assert.equal(b.me.gun.id, 'hotbomb'); assert.ok(Math.abs(b.g.bomb.t - a.g.bomb.t) < 0.4);
  /* Bob walks up to Cat: both are guests. */
  at(b, 0.5, 5.6); r.run(0.05); assert.equal(b.g.holder, seat(b, 'Cat')); r.run(0.6); for (const p of all) assert.equal(p.g.holder, seat(p, 'Cat'), p.link.id); assert.equal(c.me.gun.id, 'hotbomb'); assert.equal(b.me.gun.id, 'glove');
  at(b, 9, 0); a.g.bomb.t = 0.4; r.run(1.4); assert.equal(c.me.alive, false); for (const p of all) { assert.ok(seat(p, 'Cat').out, p.link.id); assert.equal(seat(p, 'Bob').kills, 1, p.link.id); assert.equal(p.g.inGame().length, 3); }
  /* The one who opened it leaves with the bomb in their hands. */
  r.run(3); a.g.give(seat(a, 'Ada').n); a.g.bomb.n++; a.g.bomb.t = 12; r.run(0.5); a.leave(); r.run(9); const host = [b, c].find((p) => p.g.host); assert.ok(host); assert.ok(r.most < 1800, String(r.most)); r.run(60); assert.equal(b.g.phase, 'over'); assert.equal(c.g.phase, 'over'); assert.equal((b.app.ended.winner || {}).n, (c.app.ended.winner || {}).n);
});

/* ================= Guard the king ================= */

test('guard the king: one on each side, with more health and no gun, and the crown goes on to the next', () => {
  const b = calm(battle({ kind: 'king', size: 2, luck: 1 })), { g, me } = b; flat(g); b.run(5); assert.deepEqual(g.kings, [0, 2]); assert.ok(g.isKing(g.mySeat)); assert.equal(me.gun.id, 'sceptre'); assert.equal(me.maxHp, CS.KING.hp); assert.equal(me.hp, CS.KING.hp); assert.equal(me.kit.count, 0); assert.equal(g.seats[2].f.gun, 'sceptre'); assert.equal(g.seats[2].f.max, CS.KING.hp); assert.equal(g.seats[1].f.max, 100);
  assert.equal(g.party, false); assert.equal(g.seats[1].body.hat, T.hats[1]);
  me.safe = 0; me.hurt(999, 1, 0, 'seat2'); b.run(0.1); assert.deepEqual(g.points, [0, 1]); assert.deepEqual(g.kings, [1, 2]); assert.deepEqual(g.falls, [1, 0]); assert.equal(g.seats[1].f.max, CS.KING.hp); assert.ok(g.seats[1].f.safe > 2); assert.equal(g.seats[1].body.hat, 'h-crown'); assert.equal(b.count('crowned', (d) => d.fell), 1);
  /* Back as an ordinary fighter with your own weapons. */
  b.run(4.5); assert.ok(me.alive); assert.equal(me.maxHp, 100); assert.equal(me.hp, 100); assert.equal(me.gun.id, 'rifle'); assert.equal(me.guns.length, 3); assert.ok(me.kit.count > 0); assert.ok(me.gun.spare > 0);
  g.seats[1].f.safe = 0; g.hurtFoe(g.seats[1].f, 999, { by: 'seat2' }); b.run(0.1); assert.deepEqual(g.kings, [0, 2]); assert.equal(me.gun.id, 'sceptre'); assert.equal(me.hp, CS.KING.hp); assert.ok(me.safe > 2);
});

test('guard the king: beating their king is a point, three are enough, and nobody else counts', () => {
  const b = calm(battle({ kind: 'king', size: 3, luck: 3 })), { g, me } = b; flat(g); b.run(5); const mine = me.id, hit = (s) => { s.f.safe = 0; g.hurtFoe(s.f, 999, { by: mine }); b.run(0.1); };
  hit(g.seats.find((s) => s.side && !g.isKing(s))); assert.deepEqual(g.points, [0, 0]); assert.equal(b.count('gotking'), 0);
  for (let i = 1; i <= 3; i++) { const k = g.kingOf(1); assert.ok(k.f && !k.f.dead); hit(k); assert.deepEqual(g.points, [i, 0]); if (i < 3) b.run(5.5); assert.equal(b.count('gotking'), i); }
  assert.equal(g.phase, 'over'); assert.equal(b.log.find((e) => e[0] === 'teamover')[1].won, true);
});

test('guard the king: whoever stays close gets health, and so does the king', () => {
  const b = calm(battle({ kind: 'king', size: 2, luck: 3 })), { g, me } = b; flat(g); b.run(5); const k = g.kingOf(0); assert.notEqual(k, g.mySeat); put(k.f, 2, 0); put(me, 0, 0); me.hp = 50; k.f.hp = 100; b.run(4); assert.ok(me.hp > 70 && me.hp < 82, String(me.hp)); assert.ok(k.f.hp > 110 && k.f.hp < 120, String(k.f.hp)); me.safe = 0; me.hurt(10, 5, 5); const low = me.hp; b.run(2); assert.equal(me.hp, low, 'not while somebody shoots at you'); b.run(2); assert.ok(me.hp > low);
  put(me, 12, 12); me.hp = 50; b.run(3); assert.equal(me.hp, 50); assert.ok(b.count('guarding') > 5);
});

test('guard the king: only bots, points are made, and it comes to an end', () => {
  for (const [size, seed, world] of [[2, 1, 'arena'], [3, 2, 'neon'], [4, 4, 'school']]) {
    const b = bots({ kind: 'king', size, seed, world }), over = b.end(310), p = b.g.points; assert.ok(over, world); assert.ok(p[0] + p[1] >= 2, world + ' ' + p); console.log(world, p.join(':'), Math.round(300 - b.g.timeLeft) + ' s', 'takedowns', b.count('felled')); assert.ok(b.count('felled') < 120);
  }
});

test('guard the king on three phones: everybody sees the same crowns and the same score, also when the host goes', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'king', size: 2, luck: 1 }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(1); r.run(0.4); c.app.joinBattle(0); r.run(0.6); still(a); r.run(4.6); for (const p of all) { flat(p.g); assert.deepEqual(p.g.kings, [0, 2]); }
  assert.equal(a.me.gun.id, 'sceptre'); assert.equal(b.me.gun.id, 'sceptre'); assert.equal(c.me.gun.id, 'rifle'); assert.equal(a.g.seatOf('Bob').f.max, CS.KING.hp);
  b.me.safe = 0; b.me.hurt(999, 0, 0, 'Cat'); r.run(0.6); for (const p of all) { assert.deepEqual(p.g.points, [1, 0], p.link.id); assert.deepEqual(p.g.kings, [0, 3], p.link.id); assert.deepEqual(p.g.falls, [0, 1]); assert.equal(p.g.seatOf('Cat').kills, 1); }
  r.run(4.5); assert.equal(b.me.gun.id, 'rifle'); assert.equal(b.me.maxHp, 100);
  a.me.safe = 0; a.me.hurt(999, 0, 0, 'Bob'); r.run(0.6); assert.equal(c.me.gun.id, 'sceptre'); assert.equal(c.me.hp, CS.KING.hp); for (const p of all) { assert.deepEqual(p.g.points, [1, 1]); assert.deepEqual(p.g.kings, [1, 3]); }
  a.leave(); r.run(9); const host = [b, c].find((p) => p.g.host); assert.ok(host); assert.deepEqual(host.g.falls, [1, 1]); assert.equal(b.g.phase, 'fight'); still(host); b.me.safe = 9; c.me.safe = 0; c.me.hurt(999, 0, 0, 'Bob'); r.run(1); assert.deepEqual(b.g.points, [1, 2]); assert.deepEqual(c.g.points, [1, 2]); assert.deepEqual(b.g.kings, c.g.kings); assert.ok(r.most < 1800, String(r.most));
});

/* ================= both ================= */

test('nonsense from another phone does not break either of them', () => {
  for (const kind of ['bomb', 'king']) {
    const r = room(), a = r.phone('Ada'), b = r.phone('Bob'); r.run(0.3); a.app.open({ kind, size: 2 }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(); r.run(6);
    const bad = [['p'], ['p', 99, 1e12], ['p', 'x', null], ['p', -4, -4], ['k', 99], ['z', -1, 'x']]; let seq = 9000; const send = b.link.send; b.link.send = (s) => send({ ...s, e: bad.map((d) => [++seq, ...d]) }); r.run(1); b.link.send = send;
    const say = a.link.send; a.link.send = (s) => say({ ...s, hb: ['x', null, 1e9, -5, 1e4, 99, {}], kg: [NaN, 'x', null, 1e9] }); r.run(1.5); a.link.send = say; r.run(1);
    for (const p of [a, b]) { assert.ok(Number.isFinite(p.me.x) && Number.isFinite(p.me.hp), kind); for (const s of p.g.seats) if (s.f) assert.ok(Number.isFinite(s.f.x) && Number.isFinite(s.f.hp), kind); if (p.g.kings) assert.ok(p.g.kings.every((n, side) => p.g.seats[n].side === side), kind); }
  }
  assert.equal(T.word('bomb'), 'party5'); assert.equal(T.word('king'), 'party5'); assert.equal(T.party('king'), false); assert.equal(T.party('bomb'), true); assert.deepEqual(T.kinds.slice(8), ['giant', 'paint', 'snow', 'own', 'bomb', 'king']);
});

test('the new modes pay coins like the older ones', () => {
  const none = CS.earnedCoins(CS.tidySave({})), pays = (more) => CS.earnedCoins(CS.tidySave({ more })) - none, first = (key) => CS.ROWS.filter((r) => r.k === key && r.ns[0] === 1).reduce((s, r) => s + r.coins[0], 0);
  for (const [key, n] of [['bombwins', 50], ['kingwins', 50], ['diners', 50], ['ghostwins', 30]]) assert.equal(pays({ [key]: 1 }), n + first(key), key);
  assert.equal(pays({ passes: 2 }), 6); assert.equal(pays({ kings: 1 }) - first('kings'), 10); assert.equal(pays({ fed: 9 }), 18);
});
