/* What came with version 3.9: against the giant, paint battle, snowball fight and your own rules. Run with: node --test test/crowd.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS, T, battle, calm, room, still } = require('./room.js');
const G = CS.GIANT, P = CS.PAINT, S = CS.SNOW;

/* A battle without you: your place goes to a bot, but nobody counts as gone. */
function bots(opt) {
  const b = battle(opt), { g, me } = b;
  g.mySeat.who = 'bot'; g.players = g.players.filter((p) => p !== me);
  Object.defineProperty(g, 'lull', { get: () => 0, set() {} });
  b.end = (max = 300) => { for (let t = 0; t < max && g.phase !== 'over'; t += 1 / 60) g.step(1 / 60); return (b.log.find((e) => e[0] === 'teamover') || [])[1]; };
  return b;
}
const flat = (g) => { for (const s of g.solids) s.gone = true; g.grid.rebuild([]); };
/* You are the giant, or somebody else is. */
const giantIs = (b, who) => { const { g } = b; g.clock = 0.1; g.pickGiant = () => g.turn(who === 'me' ? g.mySeat : g.seats.find((s) => s.who === 'bot'), true); b.run(0.3); return g.giant; };

/* ================= Against the giant ================= */

test('giant: one of all is chosen, big, strong and with a club, and the others know it', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) { const b = battle({ kind: 'giant', size: 2, seed, world: CS.PLACES[seed] }), { g } = b; b.run(5); assert.equal(g.phase, 'fight'); assert.equal(g.seats.filter((s) => s.side).length, 1); assert.equal(b.count('turned'), 1); seen.add(g.first); }
  assert.ok(seen.size >= 3, 'not always the same place');
  const b = calm(battle({ kind: 'giant', size: 3 })), { g, me } = b, bot = giantIs(b, 'bot');
  assert.equal(bot.f.big, G.size); assert.equal(bot.f.hp, g.giantHp()); assert.equal(bot.f.gun, 'club'); assert.equal(me.big, undefined); assert.equal(me.maxHp, 100); assert.ok(!me.only, 'you keep your own weapons');
  assert.equal(g.foes.length, 1); assert.equal(g.rivals(0).length, 1); assert.equal(g.rivals(1).length, 5);
  const c = calm(battle({ kind: 'giant', size: 2 })), h = c.me; giantIs(c, 'me');
  assert.equal(h.big, G.size); assert.equal(h.gun.id, 'club'); assert.equal(h.kit.id, 'boulder'); assert.equal(h.hp, c.g.giantHp()); assert.ok(h.eye - h.y > 3.2, 'you look down on them'); assert.equal(c.g.foes.length, 3);
});

test('giant: more people against it, more health', () => {
  const hp = (size, me) => { const b = calm(battle({ kind: 'giant', size })); giantIs(b, me); return b.g.giantHp(); };
  assert.ok(hp(3, 'bot') > hp(2, 'bot') && hp(4, 'bot') > hp(3, 'bot')); assert.ok(hp(2, 'bot') > hp(2, 'me'), 'a person hits harder than a bot');
});

test('giant: a big body is easy to hit, up to the head, and only there', () => {
  const b = calm(battle({ kind: 'giant', size: 2 })), { g, me } = b, bot = giantIs(b, 'bot'); flat(g);
  Object.assign(bot.f, { x: 0, z: 0, up: 0, y: 0, safe: 0, yaw: 0 }); Object.assign(me, { x: 0, z: 10, y: 0 }); b.run(0.05);
  const at = (y, x = 0) => { const o = [0, 1.45, 10], v = [x, y - 1.45, -10], l = Math.hypot(...v); return g.trace(o, v.map((q) => q / l)).hits.map((h) => h.part); };
  assert.deepEqual(at(1.64 * G.size), ['head']); assert.deepEqual(at(2.8), ['body']); assert.deepEqual(at(0.9), ['legs']); assert.deepEqual(at(5.6), []); assert.deepEqual(at(2.8, 2.2), []);
  const hp = bot.f.hp; g.hurtFoe(bot.f, 40, { by: 'me', part: 'body', dir: [0, 0, -1] }); assert.equal(bot.f.hp, hp - 40);
  assert.ok(Math.abs(bot.f.x) < 0.01, 'nobody pushes a giant');
});

test('giant: the club throws you, a jump shakes the ground, and whoever jumps in time gets away', () => {
  const b = calm(battle({ kind: 'giant', size: 2 })), { g, me } = b, bot = giantIs(b, 'bot'); flat(g);
  Object.assign(bot.f, { x: 0, z: 0, up: 0, y: 0, yaw: 0, safe: 0 }); Object.assign(me, { x: 0, z: 2.6, y: 0, safe: 0 });
  g.clubAll(bot.f, bot, [me]); assert.equal(me.hp, 100 - G.swing); b.run(0.25); assert.ok(me.z > 4 && me.y > 0.3, 'off you go');
  const ring = (jump) => { Object.assign(me, { x: 0, z: 6, y: 0, vx: 0, vy: 0, vz: 0, hp: 100, safe: 0, flung: 0 }); g.quakeIn = 0; g.rings.length = 0; g.quake(0, 0, 0, bot.f.id); b.run(1.4, () => { const o = g.rings[0]; if (jump && o && me.y === 0 && 6 - o.r < 1.4 && 6 - o.r > 0) me.jump(); }); return me.hp; };
  assert.equal(ring(false), 100 - G.ring.dmg); assert.equal(ring(true), 100); assert.equal(b.count('stomp'), 2);
  /* You are the giant: your own ring does nothing to you. */
  const c = calm(battle({ kind: 'giant', size: 2 })), h = c.me; giantIs(c, 'me'); flat(c.g); const small = c.g.foes[0]; Object.assign(h, { x: 0, z: 0, y: 0 }); Object.assign(small, { x: 0, z: 5, up: 0, safe: 0 });
  h.jump(); c.run(2.6); assert.equal(c.count('stomp'), 1); assert.equal(h.hp, h.maxHp); assert.ok(small.hp < 100 || c.count('foejump'), 'it got them, or they jumped');
});

test('giant: you swing the club at everybody in front of you, and throw rocks', () => {
  const b = calm(battle({ kind: 'giant', size: 2 })), { g, me } = b; giantIs(b, 'me'); flat(g);
  const [p, q] = g.foes; Object.assign(me, { x: 0, z: 0, y: 0, yaw: 0, pitch: -0.4, cool: 0 }); Object.assign(p, { x: 0.5, z: -3.2, up: 0, safe: 0 }); Object.assign(q, { x: 0, z: 3, up: 0, safe: 0 }); b.run(0.05);
  me.fire({ o: [0, me.eye, 0], d: [0, -0.4, -0.92] }); assert.ok(p.hp < 60, 'hit'); assert.equal(q.hp, 100, 'not behind you'); assert.ok(p.vz < -5 && p.dazed > 0, 'and it flies');
  Object.assign(p, { x: 0, z: -10, up: 0, vx: 0, vz: 0, hp: 100 }); me.kitCool = 0; me.useKit({ o: [0, me.eye, 0], d: [0, -0.3, -0.95] }); assert.equal(g.nades[0].kind, 'rock'); b.run(2); assert.ok(p.hp < 100 || p.dead); assert.equal(g.nades.length, 0);
  assert.equal(me.kit.count, Infinity);
});

test('giant: three lives, then you look on, and a giant that falls is the end', () => {
  const b = calm(battle({ kind: 'giant', size: 2 })), { g, me } = b, bot = giantIs(b, 'bot');
  for (let i = 1; i <= G.lives; i++) { me.safe = 0; me.hurt(500, 0, 0, bot.f.id); b.run(0.1); assert.equal(g.mySeat.downs, i); assert.equal(Boolean(g.mySeat.out), i === G.lives); if (i < G.lives) { b.run(5); assert.ok(me.alive); } }
  b.run(6); assert.equal(me.alive, false); assert.equal(g.phase, 'fight', 'the others are still there');
  g.hurtFoe(bot.f, 99999, { by: g.seats.find((s) => s.who === 'bot' && !s.side).f.id, part: 'body', dir: [0, 0, 1] }); b.run(0.1);
  assert.equal(g.phase, 'over'); const end = b.log.find((e) => e[0] === 'teamover')[1]; assert.equal(end.beaten, true); assert.equal(end.won, true, 'also when you were out');
  /* All of the others are out: the giant wins. */
  const c = calm(battle({ kind: 'giant', size: 2 })); giantIs(c, 'me');
  for (let i = 0; i < 40 && c.g.phase !== 'over'; i++) c.run(1, () => { for (const f of c.g.foes) if (!f.dead) { f.safe = 0; c.g.hurtFoe(f, 500, { by: 'me', part: 'body', dir: [0, 0, 1] }); } });
  assert.equal(c.g.phase, 'over'); assert.equal(c.log.find((e) => e[0] === 'teamover')[1].won, true); assert.equal(c.g.mySeat.kills, 3 * G.lives);
  /* Nobody was beaten in time: the giant is still standing. */
  const d = calm(battle({ kind: 'giant', size: 2 })); giantIs(d, 'bot'); d.g.timeLeft = 0.2; d.run(0.5); assert.equal(d.log.find((e) => e[0] === 'teamover')[1].won, false);
});

test('giant: bots know what to do on both sides, and both sides can win', () => {
  let beaten = 0; const n = 12;
  for (let i = 0; i < n; i++) { const b = bots({ kind: 'giant', size: 2 + (i % 3), world: CS.PLACES[1 + i], seed: i * 11 + 2 }), end = b.end(); assert.ok(end, 'it ends'); if (end.beaten) beaten++; assert.ok(b.count('stomp') > 0 && b.count('throw') > 0); }
  assert.ok(beaten >= 2 && beaten <= n - 2, `the giant fell ${beaten} times of ${n}`);
});

test('giant on three phones: the same giant, the same health, and everybody agrees how it ends', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'giant', size: 2 }); a.g.clock = 5; r.run(0.4); assert.equal(a.app.net.describe().s, 'party4', 'older apps do not know this word');
  assert.equal(b.app.joinBattle(), 'in'); r.run(0.4); c.app.joinBattle(); r.run(0.6); still(a);
  a.g.pickGiant = () => a.g.turn(a.g.seatOf('Bob'), true); r.run(5);
  for (const p of all) { assert.equal(p.g.phase, 'fight'); assert.equal(p.g.giant.who, 'Bob'); }
  assert.equal(b.me.big, G.size); assert.equal(b.me.gun.id, 'club'); assert.ok(b.me.maxHp > 2000); assert.equal(a.app.net.battle, a.app.net.battle);
  const seen = (p) => p.g.giant.f; for (const p of [a, c]) { assert.equal(seen(p).big, G.size); assert.ok(Math.abs(seen(p).max - b.me.maxHp) < 2); assert.ok(Math.abs(seen(p).hp - b.me.hp) < 2, 'its health travels'); }
  /* Cat shoots at the giant, who is on Bob's phone. */
  b.me.safe = 0; r.run(2); const hp = b.me.hp; for (let i = 0; i < 6; i++) { c.g.hurtFoe(seen(c), 90, { by: 'Cat', weapon: 'rifle', part: 'body', dir: [0, 0, -1] }); r.run(0.2); } r.run(0.4); assert.ok(Math.abs(hp - 540 - b.me.hp) < 2, String(b.me.hp - hp)); assert.ok(Math.abs(seen(a).hp - b.me.hp) < 30);
  /* Bob jumps: the others see the ring, and it hurts them on their own phones. */
  for (const p of all) flat(p.g); Object.assign(b.me, { x: 0, z: 0, y: 0 }); Object.assign(c.me, { x: 0, z: 5, y: 0, safe: 0, hp: 100 }); Object.assign(a.me, { x: 12, z: 0, y: 0, safe: 0, hp: 100 }); r.run(0.4);
  b.g.quakeIn = 0; b.g.quake(0, 0, 0, 'Bob'); r.run(1.6); assert.equal(c.me.hp, 100 - G.ring.dmg); assert.equal(a.me.hp, 100, 'too far away'); assert.equal(b.me.hp > 0, true);
  /* A rock from Bob flies on all phones. */
  Object.assign(c.me, { x: 0, z: -8, y: 0, hp: 100, vx: 0, vz: 0 }); b.me.yaw = 0; b.me.kitCool = 0; r.run(0.4); b.me.useKit({ o: [0, b.me.eye, 0], d: [0, -0.35, -0.94] }); r.run(0.3); assert.ok(c.g.nades.some((n) => n.kind === 'rock' && !n.mine)); r.run(1.6); assert.ok(c.me.hp < 100, 'it landed on Cat ' + c.me.hp);
  /* The end. */
  c.g.hurtFoe(seen(c), 400, { by: 'Cat', weapon: 'rifle', part: 'body', dir: [0, 0, -1] }); b.me.hp = 200; r.run(0.6);
  for (const p of all) { assert.equal(p.g.phase, 'over', p.link.id); assert.equal(p.app.ended.beaten, true, p.link.id); }
  assert.deepEqual(all.map((p) => p.app.ended.won), [true, false, true]); assert.ok(r.most < 1700, String(r.most));
});

/* ================= Snowball fight ================= */

test('snow: only snowballs, one hit and you are a snowman, and it is a point', () => {
  const b = calm(battle({ kind: 'snow', size: 2 })), { g, me } = b; b.run(5); flat(g);
  assert.equal(me.gun.id, 'snowball'); assert.equal(me.kit.count, 0); assert.ok(g.foes.every((f) => f.gun === 'snowball'));
  const f = g.foes[0]; Object.assign(me, { x: 0, z: 6, y: 0, yaw: 0, pitch: 0 }); Object.assign(f, { x: 0, z: -4, up: 0, safe: 0 }); for (const q of g.foes.slice(1)) Object.assign(q, { x: 12, z: 12 }); b.run(0.05);
  me.cool = 0; assert.equal(me.fire({ o: [0, me.eye, 6], d: [0, -0.04, -1] }), true); assert.equal(b.count('throw'), 1); assert.equal(f.hp, 100, 'it takes a moment to get there'); b.run(0.9);
  assert.ok(f.dead); assert.deepEqual(g.points, [1, 0]); assert.equal(g.mySeat.kills, 1); const s = g.seats[f.seat]; assert.ok(s.icy); assert.ok(Math.abs(s.icy.x) < 0.5 && Math.abs(s.icy.z + 4) < 0.6);
  assert.equal(b.count('kill', (d) => d.info.weapon === 'snowball'), 1);
  /* It thaws by itself, right there. */
  b.run(S.thaw - 1.5); assert.ok(!g.standing(s)); b.run(1.6); assert.ok(g.standing(s)); assert.ok(Math.hypot(s.f.x - 0, s.f.z + 4) < 0.7); assert.equal(s.icy, null); assert.equal(b.count('thawed', (d) => !d.saved), 1);
});

test('snow: a friend frees you, walls stop snowballs, and friends are never hit', () => {
  const b = calm(battle({ kind: 'snow', size: 2 })), { g, me } = b; b.run(5); flat(g);
  const pal = g.seats.find((s) => s !== g.mySeat && !s.side), foe = g.seats.find((s) => s.side); Object.assign(me, { x: 5, z: 5, y: 0, safe: 0 }); Object.assign(pal.f, { x: -8, z: -8, up: 0, safe: 0 }); Object.assign(foe.f, { x: 5, z: -3, up: 0, safe: 0 }); b.run(0.05);
  g.pitch(foe, 'snow', [5, 1.5, -3], g.arc([5, 1.5, -3], [5, 1.1, 5], 0.5)); b.run(0.8); assert.equal(me.alive, false); assert.deepEqual(g.points, [0, 1]); assert.ok(g.mySeat.icy);
  b.run(1); Object.assign(pal.f, { x: 5.6, z: 5.4 }); b.run(0.3); assert.ok(me.alive, 'free again'); assert.ok(Math.hypot(me.x - 5, me.z - 5) < 0.6); assert.ok(me.safe > 0); b.run(0.6); assert.equal(b.count('thawed', (d) => d.seat === g.mySeat), 1);
  /* Your own snowball flies through your friend. */
  Object.assign(pal.f, { x: 5, z: 2, up: 0, safe: 0 }); me.cool = 0; b.run(0.05); me.fire({ o: [5, me.eye, 5], d: [0, -0.02, -1] }); b.run(1); assert.ok(g.standing(pal)); assert.equal(foe.f.dead, true, 'and hits who is behind');
  const c = calm(battle({ kind: 'snow', size: 2, world: 'arena' })); c.run(5); const s = c.g.solids.find((q) => q.y1 > 2.4 && q.hw > 1 && !q.lift && !q.door), fr = [s.x + 6, 1.2, s.z], n = c.g.pitch(c.g.mySeat, 'snow', fr, c.g.arc(fr, [s.x - 6, 1.2, s.z], 0.6), { by: 'me' }); c.run(1.5); assert.equal(c.g.nades.length, 0); assert.ok(c.count('splash') === 1 && n.x > s.x - 5);
});

test('snow: bots throw, duck in and out, save each other, and it ends at the goal', () => {
  let saves = 0;
  for (const [size, world, seed] of [[2, 'neon', 4], [3, 'castle', 5], [4, 'desert', 6]]) { const b = bots({ kind: 'snow', size, world, seed }), end = b.end(); assert.ok(end); assert.ok(Math.max(...b.g.points) >= T.goal.snow[size] || b.g.timeLeft <= 0); assert.ok(Math.min(...b.g.points) >= 5, 'a close one ' + b.g.points); saves += b.count('thawed'); assert.equal(b.count('thawed') <= b.count('felled'), true); }
  assert.ok(saves > 20);
});

test('snow on three phones: snowballs fly everywhere, a hit counts once, and friends free each other', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'snow', size: 2, seat: 0 }); a.g.clock = 5; r.run(0.4); assert.equal(b.app.joinBattle(0), 'in'); r.run(0.4); c.app.joinBattle(1); r.run(0.6); still(a); r.run(4.6);
  for (const p of all) { assert.equal(p.g.phase, 'fight'); assert.equal(p.me.gun.id, 'snowball'); flat(p.g); }
  assert.equal(a.g.side, b.g.side); assert.notEqual(a.g.side, c.g.side);
  Object.assign(a.me, { x: 0, z: 8, y: 0, safe: 0, yaw: 0 }); Object.assign(b.me, { x: 9, z: 9, y: 0, safe: 0 }); Object.assign(c.me, { x: 0, z: -2, y: 0, safe: 0 }); for (const s of a.g.seats) if (s.who === 'bot') Object.assign(s.f, { x: -12, z: -12, safe: 0 }); r.run(2);
  a.me.cool = 0; a.me.fire({ o: [0, a.me.eye, 8], d: [0, -0.03, -1] }); r.run(0.25); for (const p of [b, c]) assert.equal(p.g.nades.filter((n) => n.kind === 'snow').length, 1, 'they see it fly'); r.run(1.2);
  for (const p of all) { assert.equal(p.g.points[a.g.side], 1, p.link.id); const s = p.g.seatOf('Cat'); assert.ok(s.icy, p.link.id); assert.ok(Math.abs(s.icy.z + 2) < 0.7); assert.equal(p.g.seatOf('Ada').kills, 1); }
  assert.equal(c.me.alive, false);
  /* The bot on Cat's side walks by, on Ada's phone. Cat is free on all phones. */
  r.run(0.8); const bot = a.g.seats.find((s) => s.who === 'bot' && s.side === c.g.side); Object.assign(bot.f, { x: 0.4, z: -2.6 }); r.run(1.2); assert.ok(c.me.alive, 'free'); r.run(0.6); for (const p of all) assert.equal(p.g.seatOf('Cat').icy, null, p.link.id);
  /* The bot throws at Bob: it is Ada's phone that throws, and Bob's phone that hears it. */
  Object.assign(bot.f, { x: 9, z: 2, up: 0 }); b.me.safe = 0; r.run(0.4); a.g.pitch(bot, 'snow', [9, 1.5, 2.4], a.g.arc([9, 1.5, 2.4], [9, 1.1, 9], 0.45)); r.run(1.2); assert.equal(b.me.alive, false); for (const p of all) { assert.equal(p.g.points[c.g.side], 1, p.link.id); assert.equal(p.g.seats[bot.n].kills, 1); }
  assert.ok(r.most < 1700, String(r.most)); a.g.points = [0, T.goal.snow[2]]; r.run(0.6); for (const p of all) { assert.equal(p.g.phase, 'over'); assert.equal(p.app.ended.won, p.g.side === 1); }
});

/* ================= Paint battle ================= */

test('paint: shots colour the floor, on your own colour you are fast, and the score is how much you have', () => {
  const b = calm(battle({ kind: 'paint', size: 2 })), { g, me } = b; b.run(5);
  assert.equal(me.gun.id, 'paintgun'); assert.equal(me.kit.id, 'paintbomb'); assert.equal(me.kit.count, 2); assert.ok(g.floor.many > 900 && g.floor.many <= g.floor.n ** 2); assert.deepEqual(g.floor.has, [0, 0]);
  flat(g); Object.assign(me, { x: 0, z: 8, y: 0, cool: 0 }); b.run(0.05); me.fire({ o: [0, me.eye, 8], d: [0, -0.2, -0.98] }); const hit = b.log.filter((e) => e[0] === 'shot').at(-1)[1].lines[0].end;
  assert.equal(g.colourAt(hit[0], hit[2]), 1); assert.ok(g.floor.has[0] > 5); assert.ok(g.floor.has[1] === 0);
  /* Over it again in the other colour. */
  const mine = g.floor.has[0]; g.streak(1, [0, 1.4, 6], hit); assert.equal(g.colourAt(hit[0], hit[2]), 2); assert.ok(g.floor.has[0] < mine); assert.equal(g.floor.has[0] + g.floor.has[1], g.floor.own.reduce((n, q, i) => n + (q && g.floor.open[i] ? 1 : 0), 0));
  const walk = (side) => { g.floor.own.fill(side); Object.assign(me, { x: 0, z: 12, y: 0, yaw: 0, vx: 0, vz: 0 }); for (let i = 0; i < 60; i++) { me.step(1 / 60, { x: 0, y: 1 }); g.step(1 / 60); } return 12 - me.z; };
  const usual = walk(0); assert.ok(walk(1) > usual * 1.1); assert.ok(walk(2) < usual * 0.85);
  assert.equal(CS.WEAPONS.paintgun.far, 14); assert.ok(g.points.every((p) => p >= 0 && p <= 99));
});

test('paint: a bomb makes a big splash, whoever goes down leaves one, and more colour wins', () => {
  const b = calm(battle({ kind: 'paint', size: 2 })), { g, me } = b; b.run(5); flat(g); Object.assign(me, { x: 0, z: 8, y: 0, safe: 0 }); b.run(0.05);
  me.kitCool = 0; me.useKit({ o: [0, me.eye, 8], d: [0, -0.25, -0.97] }); assert.equal(g.nades[0].kind, 'paint'); b.run(1.6); const big = g.floor.has[0]; assert.ok(big > 28, String(big)); assert.equal(me.kit.count, 1);
  me.hurt(500, 0, 0, g.foes[0].id); b.run(0.1); assert.equal(g.colourAt(0, 8), 2); assert.deepEqual(g.points.map((p) => p < 10), [true, true], 'takedowns are no points'); b.run(P.back + 0.3); assert.ok(me.alive); assert.equal(me.kit.count, 2);
  g.timeLeft = 0.2; b.run(0.4); assert.equal(g.phase, 'over'); assert.equal(b.log.find((e) => e[0] === 'teamover')[1].won, true);
});

test('paint: bots colour nearly everything, together with their friends', () => {
  for (const [size, world, seed] of [[2, 'castle', 4], [3, 'orbit', 5], [4, 'mall', 6]]) { const b = bots({ kind: 'paint', size, world, seed }), end = b.end(), [x, y] = b.g.points; assert.ok(end); assert.ok(x + y > 75, `${world} ${x} ${y}`); assert.ok(Math.min(x, y) > 20, `${world} ${x} ${y}`); assert.ok(b.count('felled') > 2); assert.equal(end.draw, x === y); }
});

test('paint: rows travel as letters and come back the same', () => {
  const b = calm(battle({ kind: 'paint', size: 2 })), { g } = b, o = calm(battle({ kind: 'paint', size: 2 })).g; b.run(5); o.time = 50;
  for (let i = 0; i < 90; i++) g.splat(Math.sin(i * 7) * 15, Math.cos(i * 3) * 15, 1.4, i % 2);
  for (let i = 0; i < Math.ceil(g.floor.n / P.rows); i++) { const s = JSON.parse(JSON.stringify(g.packRows())); assert.ok(JSON.stringify(s).length < 70); o.readRows(s); }
  assert.deepEqual([...o.floor.own], [...g.floor.own]); assert.deepEqual(o.floor.has, g.floor.has);
  for (const bad of [[NaN, 'x'], [2, 5], [-1, 'aaa'], [999, 'aaaa'], [], [1, 'é\u0000~~~'.repeat(20)]]) o.readRows(bad); assert.ok([...o.floor.own].every((q) => q <= 2));
});

test('paint on three phones: the same floor for everybody, soon after', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'paint', size: 2, seat: 0 }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(0); r.run(0.4); c.app.joinBattle(1); r.run(0.6); r.run(4.6);
  for (const p of all) { assert.equal(p.g.phase, 'fight'); assert.equal(p.me.gun.id, 'paintgun'); }
  r.run(14, () => { for (const p of all) { p.me.safe = 1; p.me.yaw += 0.02; if (p.me.cool <= 0 && p.me.gun.mag) p.me.fire({ o: [p.me.x, p.me.eye, p.me.z], d: [-Math.sin(p.me.yaw) * 0.95, -0.3, -Math.cos(p.me.yaw) * 0.95] }); else if (!p.me.gun.mag) p.me.reload(); } });
  for (const p of all) p.me.cool = 99; still(a); r.run(4); const own = [...a.g.floor.own]; assert.ok(a.g.points[0] > 5 && a.g.points[1] > 5, String(a.g.points));
  for (const p of [b, c]) { assert.deepEqual([...p.g.floor.own], own, p.link.id); assert.deepEqual(p.g.points, a.g.points); }
  /* Bob shoots, and Cat sees the colour before the host has sent it. */
  assert.ok(r.most < 1700, String(r.most)); a.g.timeLeft = 0.3; r.run(1); for (const p of all) assert.equal(p.g.phase, 'over'); assert.equal(a.app.ended.won, b.app.ended.won); assert.ok(a.app.ended.draw || a.app.ended.won !== c.app.ended.won);
});

/* ================= Your own rules ================= */

test('own: what you pick is one small number, and nonsense becomes the usual', () => {
  const usual = CS.ownUsual(); assert.deepEqual(CS.ownRead(CS.ownCode(usual)), usual); assert.deepEqual(CS.ownPicks(['x', 99, -1, null]), usual); assert.deepEqual(CS.ownPicks(undefined), usual);
  for (let i = 0; i < CS.OWN.length; i++) for (let k = 0; k < CS.OWN[i].list.length; k++) { const p = usual.slice(); p[i] = k; assert.deepEqual(CS.ownRead(CS.ownCode(p)), p); for (const id of [CS.OWN[i].list[k][1].gun, ...(CS.OWN[i].list[k][1].guns || [])]) if (id) assert.ok(CS.WEAPONS[id], id); }
  for (const bad of [NaN, -5, 1e30, 'x', null, undefined, {}]) { const p = CS.ownRead(bad); assert.equal(p.length, CS.OWN.length); p.forEach((k, i) => assert.ok(CS.OWN[i].list[k])); }
  assert.ok(CS.ownCode(CS.OWN.map((q) => q.list.length - 1)) < 2 ** 26); assert.ok(CS.ownWords(CS.ownCode([0, 9, 3, 1, 0])).join(', ').length < 110); assert.deepEqual(CS.ownWords(CS.ownCode(usual)), ['as many lives as you want']);
});

test('own: gravity, weapon, speed and size do what they say', () => {
  const at = (...p) => { const b = calm(battle({ kind: 'own', own: CS.ownCode(p) })); b.run(5); flat(b.g); Object.assign(b.me, { x: 0, z: 8, y: 0, yaw: 0, vx: 0, vz: 0, safe: 0 }); return b; };
  const high = (b) => { let top = 0; b.me.jump(); b.run(3, () => { top = Math.max(top, b.me.y); }); return top; }, far = (b) => { for (let i = 0; i < 60; i++) { b.me.step(1 / 60, { x: 0, y: 1 }); b.g.step(1 / 60); } return 8 - b.me.z; };
  const usual = high(at(2, 0, 1, 0, 1)); assert.ok(high(at(0, 0, 1, 0, 1)) > usual * 2.2); assert.ok(high(at(3, 0, 1, 0, 1)) < usual * 0.75);
  const walk = far(at(2, 0, 1, 0, 1)); assert.ok(far(at(2, 0, 0, 0, 1)) < walk * 0.8); assert.ok(far(at(2, 0, 3, 0, 1)) > walk * 1.6);
  const plain = at(2, 0, 1, 0, 1); assert.ok(!plain.me.only, 'everybody picks'); assert.equal(plain.me.guns.length, 3); assert.equal(at(2, 3, 1, 0, 1).me.gun.id, 'sniper'); assert.ok(at(2, 11, 1, 0, 1).g.foes.every((f) => f.gun === 'bat'));
  assert.ok(at(2, 0, 1, 0, 0).me.eye < 0.9); assert.ok(at(2, 0, 1, 0, 2).me.eye > 1.9);
  const luck = at(2, 12, 1, 0, 1), seen = new Set(); luck.run(60, () => seen.add(luck.me.gun.id)); assert.ok(seen.size >= 5, String(seen.size)); assert.ok(luck.count('lucky') >= 6);
  assert.equal(luck.g.mixed.id, 'own'); assert.ok(luck.g.timeLeft > T.time.own - 80);
});

test('own: with three lives the last one standing wins, without an end the most takedowns do', () => {
  const b = calm(battle({ kind: 'own', size: 2, own: CS.ownCode([2, 0, 1, 2, 1]) })), { g, me } = b; b.run(5); assert.equal(g.lives, 3); assert.equal(g.outs, true);
  for (let i = 0; i < 3; i++) { me.safe = 0; me.hurt(500, 0, 0, g.foes[0].id); b.run(4); } assert.ok(g.mySeat.out); assert.equal(g.mySeat.place, 4); assert.equal(me.alive, false);
  const [x, y] = g.seats.filter((s) => s !== g.mySeat); for (let i = 0; i < 3 && g.phase !== 'over'; i++) for (const s of [x, y]) { if (!s.f.dead) { s.f.safe = 0; g.hurtFoe(s.f, 500, { by: 'nobody', part: 'body', dir: [0, 0, 1] }); } b.run(2.2); }
  b.run(0.5); assert.equal(g.phase, 'over'); const end = b.log.find((e) => e[0] === 'teamover')[1]; assert.equal(end.won, false); assert.equal(g.seats[g.winner].out, undefined);
  /* Points stay fair when somebody with many takedowns is out: whoever is left counts. */
  const c = calm(battle({ kind: 'own', size: 2, own: CS.ownCode([2, 0, 1, 2, 1]) })); c.run(5); c.g.foes[0] && (c.g.seats[c.g.foes[0].seat].kills = 9); c.g.seats[c.g.foes[0].seat].out = true; c.g.mySeat.kills = 2; c.g.timeLeft = 0.1; c.run(0.3); assert.equal(c.g.winner, c.g.mySeat.n);
  const d = bots({ kind: 'own', size: 3, own: CS.ownCode([1, 0, 2, 0, 1]) }), over = d.end(); assert.ok(over); assert.ok(d.g.timeLeft <= 0); assert.ok(d.g.seats.every((s) => s.kills > 2));
});

test('own on three phones: everybody plays by the rules of whoever opened it, also when the host goes', () => {
  const own = CS.ownCode([0, 9, 2, 3, 0]), r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'own', size: 2, own }); a.g.clock = 5; r.run(0.4); assert.equal(b.app.net.battle().own, own); b.app.joinBattle(); r.run(0.4); c.app.joinBattle(); r.run(0.6); still(a); r.run(4.6);
  for (const p of all) { assert.equal(p.g.own, own); assert.deepEqual(p.g.mixed, a.g.mixed); assert.equal(p.me.gun.id, 'rocket'); assert.equal(p.g.lives, 5); assert.equal(p.g.pull, a.g.pull); assert.ok(p.g.pull < 0.5); }
  for (let i = 0; i < 5; i++) { c.me.safe = 0; c.me.hurt(500, 0, 0, 'Bob'); r.run(3.2); } for (const p of all) { assert.equal(p.g.seatOf('Cat').out, true, p.link.id); assert.equal(p.g.seatOf('Bob').kills, 5, p.link.id); assert.equal(p.g.inGame().length, 3); }
  a.leave(); r.run(9); const host = [b, c].find((p) => p.g.host); assert.ok(host); assert.equal(host.app.net.describe().w[10], own); assert.equal(b.g.phase, 'fight'); assert.ok(r.most < 1700, String(r.most));
});

/* ================= all of them ================= */

test('nonsense from another phone does not break any of the four', () => {
  for (const kind of ['giant', 'paint', 'snow', 'own']) {
    const r = room(), a = r.phone('Ada'), b = r.phone('Bob'); r.run(0.3); a.app.open({ kind, size: 2 }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(); r.run(5);
    const bad = [['g', NaN, 1, 2, 3, 4, 5, 6, 7, 3, 99], ['g', 0, 0, 0, 1e9, 1e9, 1e9, 1e9, 1e9, 5, -4], ['g', 1, 2], ['l'], ['l', 'x', null, 1e12], ['q', 99, 0, 0, 0, 1, 99, 1e9, 2], ['q', 0, 0, 0, 0, 1, b.g.mySeat.n, 1e9, 2], ['k', 99], ['z', -1, 'x']];
    let seq = 9000; const send = b.link.send; b.link.send = (s) => send({ ...s, w: ['x', null, 1e9, -5, 99, 99, 9, 'q', {}, [], 'zz'], z: [9, 'x', null, -1], pt: [1e9, 5], a: [NaN, 1e12, 'x', null, 1e30, -4, 1, 9999, 'z', 1e9], e: bad.map((d) => [++seq, ...d]) }); r.run(1.5); b.link.send = send; r.run(1);
    const m = b.g; for (const p of [a, b]) { assert.ok(Number.isFinite(p.me.x) && Number.isFinite(p.me.hp), kind); assert.ok(['fight', 'over'].includes(p.g.phase)); for (const s of p.g.seats) if (s.f) assert.ok(Number.isFinite(s.f.x) && Number.isFinite(s.f.hp), kind); } assert.ok(m.nades.length < 45);
  }
});

test('four on each side: everybody has their own place to start, and nothing changed for the older modes', () => {
  for (const world of CS.PLACES) {
    const { g } = battle({ kind: 'snow', size: 4, world }); for (const side of [0, 1]) { const list = g.seats.filter((s) => s.side === side).map((s) => g.startOf(s)); assert.equal(list.length, 4); for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) assert.ok(Math.hypot(list[i].x - list[k].x, list[i].z - list[k].z) > 0.8, world); for (const s of list) assert.ok(g.grid.open(s.x, s.z), world); }
    assert.equal(CS.teamSpots(battle({ kind: 'fight', size: 3, world }).g)[0].start.length, 3);
  }
  assert.deepEqual(T.kinds.slice(0, 8), ['fight', 'flag', 'guns', 'infect', 'last', 'hide', 'lava', 'mix']); assert.deepEqual(T.kinds.map((k) => T.word(k)), ['team', 'team', 'party', 'party', 'party2', 'party2', 'party3', 'party3', 'party4', 'party4', 'party4', 'party4', 'party5', 'party5']);
  for (const id of ['snowball', 'paintgun', 'paintbomb', 'club', 'boulder']) { assert.ok(CS.WEAPONS[id].hidden); assert.ok(CS.WEAPON_IDS.indexOf(id) > CS.WEAPON_IDS.indexOf('hook')); for (const s of CS.SLOTS) assert.ok(!s.picks.includes(id)); }
});
