/* What came with the maps of version 4.5: the museum that wakes up at night, the carts of the gold mine, the lucky boxes of the pixel world and the
   tricks of their three bosses. Run with: node --test test/alive.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS, room } = require('./room.js');
const DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }, N = CS.NIGHT, L = CS.LIVING, C = CS.CART;

function alone({ world = 'museum', play = '', mode = 'survival', kind } = {}) {
  const g = new CS.Game({ world, mode, play, kind, size: 2, seed: 4, level: 1 }), log = [], me = new CS.Player(g, LOAD, 'me', 'me');
  g.on((t, d) => log.push([t, d])); g.players.push(me); if (mode === 'team') g.sitDown(0); g.clock = 1e9; g.phase = 'fight'; g.hold = true;
  const put = (x, z, y = 0) => Object.assign(me, { x, z, y, vx: 0, vy: 0, vz: 0, grounded: true, hp: 100, maxHp: 100, alive: true, guard: 0, tug: null });
  /* A wave goes on for as long as somebody is left: this one stands far away and does nothing. */
  const last = () => { let z = g.foes.find((f) => f.idle); if (!z) { z = g.spawn('zombie', { x: -13, z: 13 }, { state: 'move', t: 1 }); z.idle = true; } Object.assign(z, { x: -13, z: 13, up: 0, hp: 9999, maxHp: 9999, dead: false }); };
  const run = (sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { g.phase = 'fight'; if (mode === 'survival') last(); me.step(DT, { x: 0, y: 0 }); g.step(DT); if (each) each(); } };
  const foe = (kind, x, z, extra = {}) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, ...extra }); Object.assign(f, { x, z, up: 0, y: f.y || 0, state: 'move' }); return f; };
  return { g, me, log, run, foe, put, of: (t) => log.filter((e) => e[0] === t).map((e) => e[1]), count: (t) => log.filter((e) => e[0] === t).length };
}
/* In front of something on show, so many metres away. */
const before = (q, far, side = 0) => [q.x + Math.sin(q.rot) * far + Math.cos(q.rot) * side, q.z + Math.cos(q.rot) * far - Math.sin(q.rot) * side];

test('the museum sleeps, strikes, wakes up and falls asleep again, over and over', () => {
  const b = alone(), { g } = b; b.put(0, 0); b.foe('zombie', 13, 13, { slow: 99 });
  assert.ok(g.exhibits.some((q) => q.kind === 'bigrex') && g.exhibits.filter((q) => q.kind === 'armour').length >= 2 && g.exhibits.some((q) => q.kind === 'stormart'));
  assert.ok(!g.awake); assert.equal(g.nightLeft, N.asleep);
  const keep = () => { for (const f of g.foes) Object.assign(f, { x: 13, z: 13, hp: 999 }); b.me.hp = 100; };
  b.run(N.asleep - 0.3, keep); assert.ok(!g.awake); assert.equal(b.count('strikes'), 1); assert.equal(b.count('chop') + b.count('snap') + b.count('gale'), 0, 'nothing moves while it sleeps');
  b.run(0.6, keep); assert.ok(g.awake); assert.deepEqual(b.of('wakes').map((d) => d.on), [true]);
  b.run(N.awake - 1, keep); assert.ok(b.count('chop') >= 4 && b.count('snap') >= 3 && b.count('gale') >= 2);
  b.run(1.2, keep); assert.ok(!g.awake); assert.deepEqual(b.of('wakes').map((d) => d.on), [true, false]);
});
test('a knight hits whoever stands close, friend or foe, and nobody further away', () => {
  const b = alone(), { g, me } = b, q = g.exhibits.find((e) => e.kind === 'armour'), at = before(q, 1.5), off = before(q, 3.4);
  for (const [p, hurt] of [[at, true], [off, false]]) {
    b.put(...p); const z = b.foe('zombie', ...before(q, hurt ? 1.5 : 3.6, 1)), hp = z.hp; g.night = N.asleep + 0.8 + q.n * 0.45 + L.armour.at - 0.05; q.done = -1;
    b.run(0.12, () => { me.x = p[0]; me.z = p[1]; });
    assert.equal(me.hp < 100, hurt); assert.equal(z.hp < hp || z.dead === true || !g.foes.includes(z), hurt); g.foes.length = 0;
  }
});
test('the dinosaur snaps at the one who is closest: with a zombie in front of you, you are safe', () => {
  const b = alone(), { g, me } = b, q = g.exhibits.find((e) => e.kind === 'bigrex');
  const go = () => { q.done = -1; g.night = N.asleep + 0.8 + L.bigrex.at - 0.05; b.run(0.12); };
  b.put(...before(q, 3)); const z = b.foe('zombie', ...before(q, 2.2)), hp = z.hp; go();
  assert.equal(me.hp, 100); assert.ok(z.dead || z.hp < hp || !g.foes.includes(z)); assert.equal(b.of('snap').at(-1).me, false);
  g.foes.length = 0; b.put(...before(q, 3)); go(); assert.ok(me.hp < 100); assert.equal(b.of('snap').at(-1).me, true);
  b.put(...before(q, 6)); go(); assert.equal(me.hp, 100); assert.equal(b.of('snap').at(-1).caught, false);
});
test('the wind blows out of a painting, first on one side and then on the other', () => {
  const b = alone(), { g, me } = b, q = g.exhibits.find((e) => e.kind === 'stormart'), way = (s) => [q.x + Math.cos(q.rot) * s * 2, q.z - Math.sin(q.rot) * s * 2];
  const pushed = [];
  for (const n of [0, 1]) for (const s of [1, -1]) {
    b.put(...way(s)); g.night = N.asleep + 0.8 + n * L.stormart.every + L.stormart.at; q.felt = null; q.done = -1; const old = [me.x, me.z]; b.run(0.6);
    pushed.push(Math.round((me.x - old[0]) * Math.cos(q.rot) * s - (me.z - old[1]) * Math.sin(q.rot) * s));
    assert.equal(me.hp, 100, 'wind does not hurt');
  }
  assert.deepEqual([pushed[0] > 0, pushed[1] > 0], [pushed[3] > 0, pushed[2] > 0]); assert.notEqual(pushed[0] > 0, pushed[1] > 0); assert.ok(b.count('blown') >= 2);
});
test('carts stand at their stops, take you along the rails, all the way round and back', () => {
  const b = alone({ world: 'mine' }), { g, me } = b, { rails } = g;
  assert.ok(rails && g.carts.length >= 2);
  for (const c of g.carts) {
    const [x, y, z] = rails.at(c.d); b.put(x, z, y); c.off = 0;
    assert.ok(me.nearZip() && me.nearZip().cart === c); me.jump(); assert.ok(me.zip && me.zip.cart); assert.ok(c.off > 0, 'that cart is gone for a moment');
    let worst = 0, top = 0, sec = 0; while (me.zip && sec < 60) { b.run(0.1, () => { if (!me.zip) return; const k = rails.near(me.x, me.z), p = rails.at(k); worst = Math.max(worst, Math.hypot(p[0] - me.x, p[2] - me.z)); top = Math.max(top, me.zip.v); }); sec += 0.1; }
    assert.ok(worst < 0.3, `you stay on the rails (${worst.toFixed(2)})`); assert.ok(top > 7 && top <= C.speed * 1.26); assert.ok(!me.zip && sec < 40, `round in ${sec.toFixed(1)} s`);
    b.run(1.5); assert.ok(Math.hypot(me.x - x, me.z - z) < 9, 'back where you got in'); assert.ok(me.alive && me.hp === 100);
    assert.ok(g.grid.open(me.x, me.z), 'you do not end up in something');
  }
  assert.equal(b.count('cart'), g.carts.length * 2);
});
test('jump gets you out of a cart anywhere, and you never get stuck', () => {
  const b = alone({ world: 'mine' }), { g, me } = b, { rails } = g, n = g.grid.n, far = g.grid.flood(g.start.x, g.start.z, new Uint16Array(n * n));
  for (let d = 0; d < rails.len; d += 4) {
    const c = g.carts[0], [x, y, z] = rails.at(c.d); b.put(x, z, y); c.off = 0; me.jump(); assert.ok(me.zip); me.zip.d = d; me.zip.v = 9; b.run(0.05); me.jump(); assert.ok(!me.zip); b.run(2.2);
    assert.ok(me.y > -0.1 && me.y < 6 && Math.abs(me.x) < g.half && Math.abs(me.z) < g.half);
    let near = 65535; for (const [i, k] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) near = Math.min(near, far[g.grid.at(me.z + k * 0.5) * n + g.grid.at(me.x + i * 0.5)]);
    assert.ok(me.y > 0.3 || near < 65535, `out at ${d} m you stand at ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`);
  }
});
test('whoever stands on the rails is knocked over by your cart, once', () => {
  const b = alone({ world: 'mine' }), { g, me } = b, c = g.carts[0], [x, y, z] = g.rails.at(c.d), p = g.rails.at(c.d + 9); b.put(x, z, y);
  const f = b.foe('brute', p[0], p[2]); f.hp = f.maxHp = 5000; me.jump(); b.run(2.5, () => { if (g.foes.includes(f)) { f.x = p[0]; f.z = p[2]; } });
  assert.equal(b.count('rammed'), 1); assert.ok(5000 - f.hp >= 100);
});
test('a lucky box gives something when you jump up against it, and is full again later', () => {
  const b = alone({ world: 'pixel' }), { g, me } = b; assert.ok(g.boxes.length >= 3);
  for (const q of g.boxes) {
    const n = b.count('luckyhit'); b.put(q.x, q.z, g.floorAt(q.x, q.z, 0.6)); me.jump(); b.run(1); assert.equal(b.count('luckyhit'), n + 1, `box ${q.n}`); assert.ok(q.back > CS.LUCKY.back - 1.1);
    me.jump(); b.run(1); assert.equal(b.count('luckyhit'), n + 1, 'empty now');
  }
  assert.equal(b.of('bonk').filter((d) => !d.full).length, g.boxes.length);
  const q = g.boxes[0]; b.run(CS.LUCKY.back + 0.2); assert.equal(q.back, 0); b.put(q.x, q.z); me.hp = 30; me.jump(); b.run(0.6); assert.ok(me.hp > 30, 'hurt? then it is always health'); assert.equal(b.of('luckyhit').at(-1).gives, 'health');
});
test('in jobs and in hide and seek everything stands still', () => {
  for (const o of [{ world: 'museum', mode: 'team', kind: 'hide' }, { world: 'mine', mode: 'team', kind: 'hide' }]) { const { g } = alone(o); assert.equal(g.exhibits.length, 0); assert.equal(g.carts.length, 0); assert.ok(!g.awake); }
});

/* ----- the three bosses ----- */
function act(world, dist = 6, extra = 0) {
  const b = alone({ world }), { g, me } = b, f = b.foe('boss', 0, 0); g.solids = g.solids.filter((s) => Math.hypot(s.x, s.z) > 9); if (g.grid && g.grid.flood) { /* the floor around them is free */ }
  Object.assign(f, { base: world, x: 0, z: 0, up: 0, yaw: 0, state: 'throw', t: 0, done: false, fell: false, n: 1, hp: 5000, maxHp: 5000 }); b.put(0, dist); if (extra) me.x = extra;
  return { ...b, f };
}
test('King Bonesaurus: bones come up in three rows, and between two rows you are safe', () => {
  const a = act('museum'); assert.equal(a.g.trickOf(a.f), 'bones'); a.run(2.6, () => { a.me.x = 0; a.me.z = 6; }); assert.ok(a.count('spike') > 12); assert.ok(a.me.hp < 100, 'in a row it hurts'); assert.ok(a.me.hp > 60, 'but only once');
  /* Step aside when he has made up his mind: he looks at you until then. */
  const s = act('museum'), q = CS.TRICKS.bones, t = q.apart / 2; s.run(2.6, () => { const a = s.f.t < q.at ? 0 : t; s.me.x = Math.sin(a) * 9; s.me.z = Math.cos(a) * 9; }); assert.equal(s.me.hp, 100, 'between two rows');
});
test('Old Molehead: under the ground nobody can hit him, he comes your way and bursts out', () => {
  const a = act('mine', 7), { g, f } = a, hit = () => g.hitFoe(f, [f.x, 1.5, f.z + 6], [0, 0, -1], 60); assert.ok(hit(), 'before he digs you can');
  a.run(CS.TRICKS.burrow.at + 0.6, () => { f.hp = 5000; }); assert.ok(g.dug(f)); assert.equal(hit(), null); a.run(2.6, () => { a.me.x = 0; a.me.z = 7; });
  assert.ok(Math.hypot(f.x, f.z) > 3, 'he came closer'); assert.equal(a.count('burst'), 1); assert.ok(a.me.hp < 100); assert.ok(!g.dug(f));
});
test('Mega Glitch: a snake follows you, goes round things, bites once, and you can jump over it', () => {
  const a = act('pixel', 7), { g } = a; a.run(1.2); assert.equal(g.snakes.length, 1);
  let steps = 0; a.run(6.5, () => { a.f.x = 0; a.f.z = -9; a.me.x = 0; a.me.z = 7; if (g.snakes[0]) { const [h, n] = g.snakes[0].cells; steps = Math.max(steps, Math.abs(h[0] - n[0]) + Math.abs(h[1] - n[1])); } }); assert.equal(steps, 1, 'one block at a time');
  assert.equal(a.count('snakebit'), 1); assert.ok(a.me.hp < 100 && a.me.hp > 60); assert.equal(g.snakes.length, 0);
  const j = act('pixel', 7); j.run(5, () => { j.f.x = 0; j.f.z = j.f.t > 1.1 || j.f.state !== 'throw' ? -9 : 0; j.me.x = 0; j.me.z = 7; j.me.y = 1.2; j.me.vy = 0; }); assert.equal(j.me.hp, 100, 'above it nothing happens');
});

/* ----- several phones ----- */
test('the clock in the museum is the same for everybody, also when the one who opened it leaves', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'), c = r.phone('Cat'); r.run(0.3); a.app.open({ kind: 'fight', size: 2, world: 'museum' }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(); r.run(6);
  a.g.night = N.asleep + 3; r.run(1.5); assert.ok(a.g.awake && b.g.awake); assert.ok(Math.abs(a.g.night - b.g.night) < 0.6);
  c.app.joinBattle(); r.run(1.5); assert.ok(Math.abs(a.g.night - c.g.night) < 0.6, 'somebody who comes later too'); assert.ok(r.most < 1800, String(r.most));
  const was = b.g.night; a.leave(); r.run(9); const host = [b, c].find((p) => p.g.host); assert.ok(host); assert.ok(b.g.night > was + 5 && Math.abs(b.g.night - c.g.night) < 0.7);
});
test('you see who sits in a cart, and where the cart is', () => {
  const r = room(), a = r.phone('Ada'), b = r.phone('Bob'); r.run(0.3); a.app.open({ kind: 'fight', size: 2, world: 'mine' }); a.g.clock = 5; r.run(0.4); b.app.joinBattle(); r.run(6);
  const go = a.g.carts[0], [x, y, z] = a.g.rails.at(go.d); Object.assign(a.me, { x, y, z, vx: 0, vz: 0, vy: 0 }); a.me.jump(); assert.ok(a.me.zip); r.run(1.6);
  const s = b.g.seatOf('Ada'), f = s.f || s.body; assert.equal(f.cart, 1); const at = CS.cartOf(b.g, f.x, f.z); assert.ok(Math.hypot(at[0] - f.x, at[2] - f.z) < 0.9, 'on the rails there too');
  a.me.jump(); r.run(1); assert.equal(f.cart, 0);
});
