/* Floor is lava and Surprise mode: the rules, and several phones playing them together.
   Run with: node --test test/wild.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS, T, battle, calm, room, still } = require('./room.js');
const L = CS.LAVA, M = CS.MIX;

/* A place with nothing near it. */
const room4 = (g) => { for (let r = 3; r < 14; r += 0.5) for (let a = 0; a < 6.28; a += 0.2) { const x = Math.sin(a) * r, z = Math.cos(a) * r; if (g.solids.every((s) => Math.abs(s.x - x) > s.hw + 2.2 || Math.abs(s.z - z) > s.hd + 2.2)) return { x, z }; } return assert.fail('no room'); };

/* ================= Floor is lava ================= */

test('lava: every map has towers that you can reach and climb, the same on every phone', () => {
  for (const world of CS.PLACES) for (const luck of [2, 9, 40]) {
    const { g } = battle({ kind: 'lava', size: 4, world, luck }), other = battle({ kind: 'lava', size: 4, world, luck, seed: 99 }).g, n = g.grid.n, tag = world + ' ' + luck;
    assert.deepEqual(g.towers, other.towers); assert.ok(g.towers.length >= 3, tag + ': ' + g.towers.length);
    const flow = g.grid.flood(g.starts[0].x, g.starts[0].z, new Uint16Array(n * n)), way = (q) => g.grid.open(q.x, q.z) && flow[g.grid.at(q.z) * n + g.grid.at(q.x)] < 65535;
    for (const s of g.starts) assert.ok(way(s), tag + ': nobody is shut in');
    for (const t of g.towers) {
      assert.ok(t.foot.some(way), tag + ': you get to it');
      /* A jump takes you 1.29 metres up, so no step may be higher than that. */
      t.steps.forEach((s, i) => { assert.ok(s.h - (i ? t.steps[i - 1].h : 0) < 1.1); assert.ok(g.solids.some((q) => !q.gone && Math.abs(q.x - s.x) < 0.01 && Math.abs(q.z - s.z) < 0.01 && Math.abs(q.y1 - s.h) < 0.01), tag + ' step ' + i); });
    }
    for (const s of g.solids) assert.ok(!s.blast, 'no barrels go off');
  }
});

test('lava: somebody with thumbs can climb a tower', () => {
  const b = calm(battle({ kind: 'lava', size: 2 })), { g, me } = b, t = g.towers[0]; b.run(5.2);
  me.x = t.foot[0].x; me.z = t.foot[0].z; let n = 0;
  for (let i = 0; i < 60 * 12 && n < 4; i++) {
    const s = t.steps[n]; me.yaw = Math.atan2(-(s.x - me.x), -(s.z - me.z));
    if (me.grounded && me.y < s.h - 0.3) me.jump();
    me.step(1 / 60, { x: 0, y: Math.hypot(s.x - me.x, s.z - me.z) > 0.15 ? 0.7 : 0 }); g.step(1 / 60);
    if (me.grounded && Math.abs(me.y - s.h) < 0.05 && Math.hypot(s.x - me.x, s.z - me.z) < 0.4) n++;
  }
  assert.equal(n, 4, 'on top'); assert.ok(me.y > L.tops[3]);
});

test('lava: it comes higher every time, there is always a step that stays dry, and at the end none', () => {
  const { g } = battle({ kind: 'lava' }); let was = '', tops = [], y = 0, floods = 0;
  for (let t = 0; t < T.time.lava; t += 0.05) {
    const now = g.lavaNow(t); assert.ok(now.y >= 0 && now.left >= 0 && Math.abs(now.y - y) < 0.2, 'it never jumps'); y = now.y;
    if (now.is !== was) { if (now.is === 'warn') floods++; if (now.is === 'stay') tops.push(now.top); if (now.is === 'rise' || now.is === 'last') assert.equal(was, 'warn'); was = now.is; }
    if (now.is === 'stay') assert.ok(CS.STEPS[g.drySteps(now.top)][2] > now.y + 0.1);
  }
  assert.deepEqual(tops, L.tops); assert.equal(floods, 5); assert.equal(was, 'last'); assert.ok(y > CS.STEPS[3][2] + 1, 'nobody stays dry forever');
});

test('lava: it hurts whoever is too low, the bat throws you, and whoever knocked you in gets the point', () => {
  const b = calm(battle({ kind: 'lava', size: 2 })), { g, me } = b, t = g.towers[0]; b.run(5.2);
  assert.equal(me.gun.id, 'bat'); assert.equal(g.phase, 'fight');
  /* Hit: it costs next to nothing, but you fly. */
  const f = g.foes[0]; f.safe = me.safe = 0; const s = room4(g); Object.assign(f, s); me.x = s.x; me.z = s.z + 1.2; me.y = 0;
  const hp = f.hp; me.yaw = 0; me.cool = 0; me.fire({ o: [me.x, me.eye, me.z], d: [0, 0, -1] }); b.run(0.4);
  assert.ok(f.hp < hp && f.hp > hp * 0.7, 'only a little: ' + f.hp); assert.ok(b.count('knocked') >= 1); assert.equal(f.hitBy.by, me.id);
  me.hurt(5, me.x - 1, me.z, f.id); assert.ok(me.vx > 5 && me.vy > 2, 'away from whoever hit you'); assert.equal(b.count('knocked', (d) => d.mine), 1);
  /* Up on a step you are fine, down there you are not. */
  me.x = t.steps[1].x; me.z = t.steps[1].z; me.y = t.steps[1].h; me.vx = me.vz = me.vy = 0; me.hp = 100;
  g.timeLeft = T.time.lava - L.calm - L.rise - 0.5; f.hitBy.at = g.time; b.run(2, () => { Object.assign(f, s, { up: 0 }); });
  assert.equal(me.hp, 100); assert.ok(f.hp < hp * 0.7); b.run(6, () => { if (!f.dead) { Object.assign(f, s, { up: 0 }); if (f.hitBy) f.hitBy.at = Math.max(f.hitBy.at, g.time - 1); } });
  assert.ok(f.dead); assert.equal(g.mySeat.kills, 1); assert.equal(b.log.find((e) => e[0] === 'felled')[1].killer, g.mySeat); assert.ok(b.count('prize') === 1);
  /* The others stand in it as well, and nobody pushed them. */
  assert.ok(b.count('felled', (d) => !d.killer) >= 1);
});

test('lava: bots climb in time, fight up there, and one of them is left', () => {
  let dry = 0, all = 0, beaten = 0;
  for (const [size, world, seed] of [[2, 'arena', 1], [3, 'desert', 2], [4, 'neon', 3], [4, 'castle', 4], [4, 'park', 5]]) {
    const b = battle({ kind: 'lava', size, world, seed, luck: seed * 7 }), { g, me } = b, top = g.towers[0].steps[3];
    for (let i = 0; i < 40 && g.phase !== 'over'; i++) b.run(4, () => {
      if (me.alive) { me.hp = 100; me.x = top.x; me.z = top.z; me.y = Math.max(top.h, g.lavaNow().y); me.vx = me.vz = 0; }
      if (g.lavaNow().is === 'stay') for (const s of g.seats) if (s.f && !s.f.dead) { all++; if (s.f.up > g.lavaNow().y - 0.12) dry++; }
    });
    assert.equal(g.phase, 'over', world); const end = b.log.find((e) => e[0] === 'teamover')[1];
    assert.equal(end.won, true, world); assert.deepEqual(g.seats.map((s) => s.place).sort(), g.seats.map((_, i) => i + 1));
    assert.equal(b.count('felled'), size * 2 - 1); beaten += b.count('felled', (d) => d.killer);
  }
  assert.ok(dry / all > 0.85, 'they know what lava is: ' + (dry / all).toFixed(2)); assert.ok(beaten >= 5, 'and what a bat is for: ' + beaten);
});

test('lava on three phones: the same towers and the same lava, and everybody agrees who is out', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'lava', size: 2, luck: 31 }); a.g.clock = 8; r.run(0.4);
  assert.equal(a.app.net.describe().s, 'party3', 'older apps do not know this word');
  assert.equal(b.app.joinBattle(), 'in'); r.run(0.4); c.app.joinBattle(); r.run(0.8); still(a);
  for (const p of all) { assert.equal(p.g.kind, 'lava'); assert.deepEqual(p.g.towers, a.g.towers); }
  r.run(7.5); for (const p of all) { assert.equal(p.g.phase, 'fight'); assert.equal(p.me.gun.id, 'bat'); }
  const up = (p, n) => { const s = p.g.towers[n].steps[3]; Object.assign(p.me, { x: s.x, z: s.z, y: s.h, vx: 0, vz: 0, vy: 0 }); };
  const bot = a.g.seats.find((s) => s.who === 'bot').n;
  /* Bob hits the bot, which lives on Ada's phone. It flies there, and then the lava comes. */
  b.me.x = 4; b.me.z = 5.2; r.run(0.4); Object.assign(a.g.seats[bot].f, { x: 4, z: 4, safe: 0 }); r.run(0.5);
  b.g.hurtFoe(b.seat(bot).f, 40, { by: 'Bob', weapon: 'bat', dir: [0, 0, -1], x: 4, y: 1, z: 4 }); r.run(0.3);
  assert.equal(a.g.seats[bot].f.hitBy.by, 'Bob'); assert.ok(a.g.seats[bot].f.vz < -5 && a.g.seats[bot].f.dazed > 0, 'it flies');
  up(a, 0); up(b, 1); r.run(0.1);
  a.g.timeLeft = T.time.lava - L.calm - 0.2; r.run(1); for (const p of all) assert.ok(Math.abs(p.g.lavaNow().y - a.g.lavaNow().y) < 0.15);
  r.run(10, () => { if (a.g.seats[bot].f && a.g.seats[bot].f.hitBy) a.g.seats[bot].f.hitBy.at = a.g.time; });
  for (const p of all) { assert.equal(p.g.seats[bot].out, true); assert.equal(p.g.seats[c.g.mySeat.n].out, true, 'Cat stayed down there'); assert.equal(p.g.seatOf('Bob').kills, 1); assert.equal(p.g.inGame().length, 2); }
  b.me.x = 0; b.me.z = 9; b.me.y = 0; a.g.timeLeft = T.time.lava - L.calm - 21.5; r.run(9);
  for (const p of all) { assert.equal(p.g.phase, 'over', p.link.id); assert.equal(p.app.ended.winner.who, 'Ada'); }
  assert.deepEqual(all.map((p) => p.app.ended.won), [true, false, false]); assert.ok(r.most < 1500, String(r.most));
});

/* ================= Surprise mode ================= */

/* A battle in which one rule is on from the start. */
const ruled = (id, opt) => { const b = battle({ kind: 'mix', size: 2, ...opt }), { g } = b; g.rules[0] = CS.MIXES.find((m) => m.id === id); g.takeRule(0, true); g.arm(); return b; };

test('surprise: five different rounds, the same ones on every phone, and in the end all of them turn up', () => {
  const seen = new Set();
  for (let luck = 1; luck <= 60; luck++) {
    const { g } = battle({ kind: 'mix', luck }), other = battle({ kind: 'mix', luck, seed: 50, size: 4 }).g;
    assert.deepEqual(g.rules, other.rules); assert.equal(new Set(g.rules).size, M.rounds); g.rules.forEach((q) => seen.add(q.id));
  }
  assert.equal(seen.size, CS.MIXES.length); assert.equal(CS.MIXES.length, 12);
  for (const q of CS.MIXES) for (const id of q.guns || [q.gun]) assert.ok(CS.WEAPONS[id], q.id + ' ' + id);
  assert.equal(new Set(CS.MIXES.map((q) => q.id)).size, 12); assert.ok(CS.MIXES.every((q) => q.name.length < 16 && q.line.length < 60));
});

test('surprise: a new round means new rules, a new gun and full health', () => {
  const b = calm(battle({ kind: 'mix', size: 2, luck: 6 })), { g, me } = b; b.run(5.2);
  assert.equal(me.gun.id, g.rules[0].gun || me.gun.id); me.hp = 20;
  for (let n = 1; n < M.rounds; n++) {
    g.timeLeft = T.time.mix - n * M.long + 0.5; b.run(1); me.hp = Math.max(me.hp, 60);
    assert.equal(g.mixed, g.rules[n]); assert.equal(b.count('mixed'), n); assert.equal(g.grown, g.rules[n].size || 1); assert.equal(g.quick, g.rules[n].quick || 1);
    if (g.rules[n].gun) { assert.equal(me.gun.id, g.rules[n].gun); assert.ok(g.foes.every((f) => f.gun === g.rules[n].gun)); }
  }
  g.timeLeft = 0.3; g.mySeat.kills = 3; b.run(0.6); assert.equal(g.phase, 'over'); const end = b.log.find((e) => e[0] === 'teamover')[1]; assert.equal(end.won, true); assert.equal(end.winner, g.mySeat);
});

test('surprise: what every rule does', () => {
  const high = (id) => { const b = calm(ruled(id)); b.run(5.3); b.me.x = 0; b.me.z = 9; b.run(0.3); let top = 0; b.me.jump(); b.run(3, () => { top = Math.max(top, b.me.y); }); return top; };
  const usual = high('heads'); assert.ok(usual < 1.4); assert.ok(high('moon') > usual * 2.4, 'light as a feather');
  const far = (id) => { const b = calm(ruled(id)); b.run(5.3); Object.assign(b.me, { x: 0, z: 0, y: 0 }); for (const s of b.g.solids) s.gone = true; b.g.grid.rebuild([]); b.me.yaw = 0; for (let i = 0; i < 60; i++) { b.me.step(1 / 60, { x: 0, y: 1 }); b.g.step(1 / 60); } return Math.hypot(b.me.x, b.me.z); };
  const walk = far('heads'); assert.ok(far('fast') > walk * 1.5); assert.ok(far('tiny') < walk);
  /* How big: your eyes, what can be hit, and the heads. */
  const tall = (id) => { const b = calm(ruled(id)); b.run(5.3); const { g, me } = b, f = g.foes[0]; Object.assign(f, { x: 0, z: 0, up: 0, y: 0, vx: 0, vz: 0, yaw: 0, safe: 0 }); for (const s of g.solids) s.gone = true; const at = (y, x = 0) => { const h = g.trace([x, y, 5], [0, 0, -1], { slack: 0, range: 20 }).hits[0]; return h ? (h.part === 'head' ? 'head' : 'body') : ''; }; return { eye: me.eye, at }; };
  const n = tall('one'), t = tall('tiny'), big = tall('giants'), head = tall('heads');
  assert.ok(t.eye < n.eye * 0.6 && big.eye > n.eye * 1.3); assert.equal(n.at(1.2), 'body'); assert.equal(t.at(1.2), ''); assert.notEqual(t.at(0.5), ''); assert.equal(n.at(2.2), ''); assert.notEqual(big.at(2.2), '');
  assert.equal(n.at(1.65, 0.24), ''); assert.equal(head.at(1.65, 0.24), 'head');
  /* One hit. */
  { const b = calm(ruled('one')), { g, me } = b; b.run(5.3); const f = g.foes[0]; f.safe = 0; g.hurtFoe(f, CS.WEAPONS.revolver.dmg, { by: me.id, weapon: 'revolver' }); assert.ok(f.dead); }
  /* Rockets hurt, but not everybody at once. */
  { const b = calm(ruled('rockets')), { g, me } = b; b.run(5.3); assert.equal(me.gun.id, 'rocket'); const f = g.foes[0]; f.safe = 0; g.hurtFoe(f, CS.WEAPONS.rocket.dmg || 300, { by: me.id, weapon: 'rocket' }); assert.ok(!f.dead || (CS.WEAPONS.rocket.dmg || 300) * 0.17 >= 100, 'hp ' + f.hp); }
  /* Frogs jump in the air. */
  { const b = calm(ruled('hops')), { me } = b; b.run(5.3); let hops = 0; me.jump(); for (let i = 0; i < 6; i++) { b.run(0.35); const { vy } = me; me.jump(); b.run(0.05); if (me.vy > vy + 1) hops++; } assert.ok(hops >= 4, 'jumps in the air: ' + hops); }
  /* Vampires. */
  { const b = calm(ruled('thirst')), { g, me } = b; b.run(5.3); me.safe = 0; me.hp = 50; b.run(2); assert.ok(me.hp < 40, 'thirsty: ' + me.hp); b.run(20); assert.ok(me.hp >= 1 && me.alive, 'it does not kill you'); const f = g.foes[0]; f.safe = 0; const hp = me.hp; g.hurtFoe(f, 30, { by: me.id, weapon: 'uzi' }); assert.ok(me.hp > hp + 10); }
  /* A new gun again and again. */
  { const b = calm(ruled('lucky')), { g, me } = b, guns = []; b.run(5.05); b.run(30, () => { if (guns[guns.length - 1] !== me.gun.id) guns.push(me.gun.id); assert.ok(g.foes.every((f) => f.dead || f.gun === me.gun.id)); }); assert.ok(guns.length >= 5, guns.join()); assert.equal(new Set(guns).size, guns.length); }
});

test('surprise: bots play all twelve rules, everybody gets points, and it ends on time', () => {
  for (const { id } of CS.MIXES) {
    const b = ruled(id, { size: 3, seed: id.length, luck: 4 }), { g, me } = b; b.run(5.1); let bad = 0; const was = b.count('felled');
    b.run(28, () => { if (me.alive) me.hp = Math.max(me.hp, 60); for (const s of g.seats) if (s.f && !Number.isFinite(s.f.x + s.f.z + s.f.up + s.f.hp)) bad++; });
    assert.equal(bad, 0, id); assert.ok(b.count('felled') - was >= 4, id + ': ' + (b.count('felled') - was));
  }
});

test('surprise on three phones: the same rule for everybody, and takedowns count', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'), all = [a, b, c];
  r.run(0.3); a.app.open({ kind: 'mix', size: 2, luck: 12 }); a.g.clock = 8; r.run(0.4); assert.equal(a.app.net.describe().s, 'party3');
  assert.equal(b.app.joinBattle(), 'in'); r.run(0.4); c.app.joinBattle(); r.run(0.8); still(a); r.run(8);
  for (let n = 0; n < M.rounds; n++) {
    a.g.timeLeft = T.time.mix - n * M.long - 4; r.run(1.5);
    for (const p of all) { assert.equal(p.g.mixed, a.g.rules[n], p.link.id + ' ' + n); assert.equal(p.me.gun.id, a.me.gun.id); assert.equal(p.g.grown, a.g.grown); }
    const v = n % 2 ? c : a; v.me.safe = 0; b.g.hurtFoe(b.g.seatOf(v.link.id).f, 900, { by: 'Bob', weapon: b.me.gun.id }); r.run(0.6);
    for (const p of all) assert.equal(p.g.seatOf('Bob').kills, n + 1, 'round ' + n);
    r.run(M.back + 1); assert.ok(v.me.alive, 'and up again');
  }
  a.g.timeLeft = 0.2; r.run(1.5);
  for (const p of all) { assert.equal(p.g.phase, 'over'); assert.equal(p.app.ended.winner.who, 'Bob'); assert.equal(p.app.ended.won, p === b); }
  assert.ok(r.most < 1500, String(r.most));
});

test('both count for coins, missions and awards, and older versions keep the words they do not know', () => {
  const s = CS.tidySave({ more: { lavawins: 3, mixwins: 2, lastwins: 1 } }), none = CS.tidySave({});
  /* 50 for every win, and the first mission of each of the three. */
  assert.equal(CS.earnedCoins(s) - CS.earnedCoins(none), 6 * 50 + 3 * 100);
  const sent = CS.packSave(s), words = sent.got.filter((w) => w.startsWith('$3')); assert.ok(words.length >= 1); assert.deepEqual(CS.tidySave(sent).more, s.more);
  assert.deepEqual(CS.tidySave({ ...sent, got: sent.got.filter((w) => !w.startsWith('$3')) }).more.lavawins || 0, 0);
  for (const n of ['Hot Feet', 'Full of Surprises']) assert.ok(CS.AWARDS.some(([q]) => q === n));
});
