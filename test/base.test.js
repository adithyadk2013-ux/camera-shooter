/* Build your base: the core, what you build, what the enemies do to it, and how it travels between phones. */
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'teams', 'last', 'hide', 'base', 'fold', 'breach', 'alive', 'controls']) require(`../web/js/${f}.js`);
const { CS } = globalThis, B = CS.BASE, DT = 1 / 30;

const start = (world = 'arena', more = {}) => {
  const game = new CS.Game({ world, mode: 'survival', play: 'base', seed: 5, level: 1, ...more }), me = new CS.Player(game, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' });
  game.players.push(me);
  const seen = [];
  game.on((type, d) => seen.push([type, d]));
  return { game, me, seen, of: (type) => seen.filter((e) => e[0] === type) };
};
const run = (game, seconds, each = () => {}) => { for (let i = 0; i < seconds * 30 && game.phase !== 'over'; i++) { each(); for (const p of game.players) if (p.step) p.step(DT, { x: 0, y: 0 }); game.step(DT); } };
/* Somewhere around the core where this piece fits. */
const room = (game, n, near = 3, far = 6) => { for (let r = near; r <= far; r += 0.5) for (let i = 0; i < 24; i++) { const x = Math.round((game.core.x + Math.sin(i * 0.262) * r) * 2) / 2, z = Math.round((game.core.z + Math.cos(i * 0.262) * r) * 2) / 2; if (!game.fits(n, x, z, 0)) return { x, z }; } return null; };
const put = (game, id, near, far) => { const n = CS.partAt(id), at = room(game, n, near, far); assert.ok(at, 'room for ' + id); assert.equal(game.askBuild(n, at.x, at.z, 0, 'me'), ''); return game.parts[game.parts.length - 1]; };

test('every map has a good place for the core, the same on every phone', () => {
  for (const world of CS.PLACES) {
    const { game } = start(world), other = start(world, { seed: 99 }).game, { core } = game;
    assert.deepEqual([core.x, core.z], [other.core.x, other.core.z], world);
    assert.ok(Math.hypot(core.x, core.z) < game.half * 0.6, world + ': near the middle');
    assert.ok(Math.hypot(game.start.x - core.x, game.start.z - core.z) < 3, world + ': you start next to it');
    let open = 0;
    for (let i = 0; i < 24; i++) if (game.grid.open(core.x + Math.sin(i * 0.262) * 2.4, core.z + Math.cos(i * 0.262) * 2.4)) open++;
    assert.ok(open >= 16, `${world}: ${open} of 24 spots around it are open`);
    for (const id of ['wall', 'gun', 'spikes', 'aid']) assert.ok(room(game, CS.partAt(id)), `${world}: a place for ${id}`);
    /* They can come from every side, and they can walk to the core from there. */
    for (let i = 0; i < 12; i++) { game.sides = [i * 0.52]; const at = game.baseSpot('zombie'); assert.ok(at, `${world}: side ${i}`); assert.ok(Math.hypot(at.x - core.x, at.z - core.z) > 7, 'not on top of it'); }
  }
});

test('building costs metal, and only works where there is room', () => {
  const { game, me } = start(), wall = put(game, 'wall');
  assert.equal(game.metal, B.start - 30);
  assert.equal(wall.hp, 280);
  assert.ok(game.solids.includes(wall.solid));
  assert.equal(game.askBuild(0, wall.x, wall.z, 0, 'me'), 'Something is in the way');
  assert.equal(game.askBuild(0, game.core.x, game.core.z, 0, 'me'), 'Too close to the core');
  assert.equal(game.askBuild(0, game.half, 0, 0, 'me'), 'Too close to the edge');
  assert.equal(game.askBuild(0, me.x, me.z, 0, 'me') === '', false, 'nobody gets walled in');
  game.metal = 10;
  const at = room(game, 0);
  assert.equal(game.askBuild(0, at.x, at.z, 0, 'me'), 'Not enough metal');
  assert.equal(game.parts.length, 1);
  assert.equal(game.askBuild(77, at.x, at.z, 0, 'me'), 'Not now');
});

test('there is a limit to guns and to everything together', () => {
  const { game } = start();
  game.metal = 1e6;
  for (let i = 0; i < 8; i++) put(game, 'gun', 3, 14);
  const at = room(game, 1, 3, 14);
  assert.equal(at, null); assert.match(game.fits(1, 5, 5, 0), /You can have 8/);
  for (let i = 0; i < B.most - 8; i++) put(game, 'wall', 3, 18);
  assert.match(game.fits(0, 5, 5, 0), /all you can build/);
});

test('repair, make it stronger, take it away', () => {
  const { game, of } = start(), p = put(game, 'wall');
  game.metal = 500;
  assert.deepEqual(game.workOn(p), { what: 'up', cost: 40 });
  assert.equal(game.askWork(p, 'me'), ''); assert.equal(p.level, 1); assert.equal(p.max, 520); assert.equal(p.hp, 520); assert.equal(game.metal, 460);
  p.hp = 260;
  const w = game.workOn(p);
  assert.equal(w.what, 'fix'); assert.ok(w.cost > 5 && w.cost < 40);
  game.askWork(p, 'me'); assert.equal(p.hp, 520); assert.equal(p.level, 1, 'that was only the repair');
  game.askWork(p, 'me'); assert.equal(p.level, 2); assert.equal(game.workOn(p), null); assert.equal(game.askWork(p, 'me'), 'Nothing to do here');
  const before = game.metal;
  assert.equal(game.askDrop(p), ''); assert.equal(game.parts.length, 0); assert.equal(game.metal, before + 70); assert.equal(p.solid.gone, true); assert.ok(!game.solids.includes(p.solid));
  assert.equal(of('partgone')[0][1].how, 'sold');
  game.core.hp = 900; game.metal = 20;
  assert.equal(game.askWork(game.core, 'me'), ''); assert.equal(game.core.hp, 940, 'as far as the metal goes'); assert.equal(game.metal, 0);
});

test('they go for the core, and it is over when it breaks', () => {
  const { game, me, of } = start();
  me.x = me.z = game.half - 1; game.clock = 0.1;
  run(game, 90, () => { me.hp = 100; });
  assert.equal(game.phase, 'over'); assert.equal(game.core.hp, 0);
  assert.ok(of('corehit').length > 5); assert.equal(of('corefell').length, 1); assert.equal(of('over').length, 1);
});

test('a wall in the way gets broken, and then they go on', () => {
  const { game, of } = start();
  game.clock = 1e9; game.metal = 1e5;
  game.players[0].x = game.half - 1; game.players[0].z = game.half - 1;
  /* A ring of walls around the core. */
  const { core } = game;
  for (let r = 3; r < 4.6; r += 0.5) for (let i = 0; i < 32; i++) for (let t = 0; t < 4; t++) game.askBuild(0, Math.round((core.x + Math.sin(i * 0.196) * r) * 2) / 2, Math.round((core.z + Math.cos(i * 0.196) * r) * 2) / 2, t, 'me');
  assert.ok(game.parts.length > 10);
  game.phase = 'fight'; game.wave = 1; game.queue = [];
  const f = game.spawn('zombie', { x: core.x + 7, z: core.z }, {}), hp = game.parts.reduce((s, p) => s + p.hp, 0);
  f.hp = f.max = 1e6;
  run(game, 14, () => { game.players[0].hp = 100; });
  assert.ok(game.parts.reduce((s, p) => s + p.hp, 0) < hp - 50, 'it bites');
  run(game, 60, () => { game.players[0].hp = 100; });
  assert.ok(of('partgone').some((e) => e[1].how === 'broken')); assert.ok(core.hp < core.max, 'it got through');
});

test('ghosts float through walls, a bang hurts everything around', () => {
  const { game } = start();
  game.clock = 1e9; game.metal = 1e5;
  const a = put(game, 'wall', 4), b = put(game, 'gun', 4, 9);
  const f = game.spawn('ghost', { x: a.x, z: a.z }, {}); f.state = 'move';
  assert.equal(game.gnawAt(f, CS.ENEMIES.ghost, a, 0, 1), false);
  game.blastBase(a.x, a.z, 4, 60);
  assert.ok(a.hp < a.max); game.blastBase(b.x, b.z, 4, 60); assert.ok(b.hp < b.max);
});

test('guns shoot by themselves, spikes hurt, and both give metal but no points', () => {
  const { game, me, of } = start();
  game.clock = 1e9; game.metal = 1e5; me.x = me.z = game.half - 1;
  const gun = put(game, 'gun', 3), f = game.spawn('zombie', { x: gun.x, z: gun.z + 4 }, {});
  f.x = gun.x + 3; f.z = gun.z;
  game.metal = 0; game.phase = 'fight'; game.wave = 1; game.queue = [];
  run(game, 20, () => { me.hp = 100; });
  assert.ok(of('gunfire').length > 3); assert.ok(f.dead, 'the gun got it'); assert.ok(game.metal >= 10); assert.equal(me.kills, 0); assert.equal(me.score, 0);
  const s = put2(game, 'spikes'), g = game.spawn('brute', { x: s.x, z: s.z }, {});
  g.state = 'move'; g.done = true; g.x = s.x; g.z = s.z; const hp = g.hp;
  game.stepSpikes(s, B.parts[2], 1);
  assert.ok(g.hp < hp); assert.ok(s.hp < s.max, 'they wear out');
  const d = game.spawn('drone', { x: s.x, z: s.z }, {}); d.state = 'move'; const was = d.hp; s.cool = 0; game.stepSpikes(s, B.parts[2], 1); assert.equal(d.hp, was, 'not in the air');
});
function put2(game, id) { game.metal += 1000; const p = put(game, id, 3, 9); game.metal -= 1000; return p; }

test('first aid heals you, but not from far away', () => {
  const { game, me } = start();
  game.clock = 1e9;
  const p = put(game, 'aid');
  me.x = p.x + 1; me.z = p.z; me.hp = 40;
  game.stepBase(1); assert.equal(me.hp, 47);
  me.x = p.x + 9; game.stepBase(1); assert.equal(me.hp, 47);
});

test('you come back next to the core, and the game goes on without you', () => {
  const { game, me, of } = start();
  game.clock = 1e9; game.phase = 'fight'; game.wave = 1; game.queue = []; game.spawn('zombie', { x: game.half - 2, z: 0 }, {}).hp = 1e6;
  me.safe = 0; me.hurt(1000, 0, 0, 'x');
  assert.equal(me.alive, false);
  run(game, 4); assert.equal(me.alive, false); assert.equal(game.phase, 'fight');
  run(game, 5); assert.equal(me.alive, true); assert.equal(of('back').length, 1);
  assert.ok(Math.hypot(me.x - game.core.x, me.z - game.core.z) < 6);
});

test('metal after every wave, and the next sides are known in advance', () => {
  const { game } = start();
  game.wave = 3; game.phase = 'fight'; game.queue = []; game.left = 0;
  const before = game.metal;
  game.endWave();
  assert.equal(game.phase, 'rest'); assert.equal(game.clock, B.rest); assert.equal(game.metal, before + B.each + 3 * B.more);
  assert.equal(game.sides.length, 2); game.wave = 9; game.pickSides(); assert.equal(game.sides.length, 3);
});

test('a guest gets exactly the same base, and asks for changes', () => {
  const a = start('neon'), b = start('neon', { host: false });
  b.game.host = false;
  a.game.metal = 1e5;
  for (const id of ['wall', 'gun', 'spikes', 'aid', 'wall', 'wall']) put(a.game, id, 3, 9);
  a.game.askWork(a.game.parts[1], 'me');
  a.game.parts[0].hp = 100;
  const text = a.game.packParts();
  assert.equal(text.length, 9 * 6);
  b.game.copyParts(text);
  assert.deepEqual(b.game.parts.map((p) => [p.id, p.kind, p.x, p.z, p.turn, p.level]), a.game.parts.map((p) => [p.id, p.kind, p.x, p.z, p.turn, p.level]));
  assert.ok(Math.abs(b.game.parts[0].hp - 100) < 6);
  /* Something is gone, and something else got better. */
  a.game.askDrop(a.game.parts[2]); a.game.askWork(a.game.parts[0], 'me'); a.game.askWork(a.game.parts[0], 'me');
  b.game.copyParts(a.game.packParts());
  assert.equal(b.game.parts.length, 5); assert.equal(b.game.parts[0].level, 1); assert.equal(b.game.parts[0].hp, 520);
  /* Asking. */
  b.game.metal = 1000; b.game.parts[0].hp = 100;
  const at = room(b.game, 0, 3, 9);
  assert.equal(b.game.askBuild(0, at.x, at.z, 2, 'me'), ''); assert.equal(b.game.askWork(b.game.parts[0], 'me'), ''); assert.equal(b.game.askDrop(b.game.parts[1]), ''); b.game.core.hp = 500; b.game.askWork(b.game.core, 'me');
  assert.equal(b.game.parts.length, 5, 'only the host changes anything'); assert.equal(b.game.metal, 1000);
  assert.deepEqual(b.of('wantpart').map((e) => [e[1].do, ...e[1].a]), [['b', 0, Math.round(at.x * 100), Math.round(at.z * 100), 2], ['u', b.game.parts[0].id], ['x', b.game.parts[1].id], ['u', 0]]);
  /* Rubbish does no harm. */
  for (const bad of [undefined, 7, 'abc', '!'.repeat(9), '_'.repeat(9 * 40), 'x'.repeat(9 * 41)]) b.game.copyParts(bad);
  assert.ok(b.game.parts.every((p) => B.parts[p.n]));
});

test('all of it fits in one message, on the biggest map', () => {
  const { game } = start();
  game.metal = 1e6;
  for (let i = 0; i < B.most; i++) put(game, i % 5 ? 'wall' : 'spikes', 3, 20);
  assert.equal(game.packParts().length, 360);
  assert.ok(Math.max(...CS.PLACES.map((p) => CS.MAPS[p].half)) <= 31, 'two letters are enough for a place on the map');
});

test('whoever takes over has the same base and can go on building', () => {
  const a = start('moon'), b = start('moon');
  b.game.host = false; a.game.metal = 1e5;
  put(a.game, 'wall'); put(a.game, 'gun');
  b.game.copyParts(a.game.packParts()); b.game.metal = 400;
  b.game.becomeHost();
  const p = put(b.game, 'wall');
  assert.ok(p.id > Math.max(...a.game.parts.map((q) => q.id)));
  assert.equal(b.game.metal, 370);
});

test('waves get tougher, and pointing at things works', () => {
  assert.ok(B.tough(10) > B.tough(5)); assert.equal(B.tough(1), 1); assert.equal(B.hard(2), 1);
  const { game, me } = start();
  const p = put(game, 'wall', 4);
  me.x = p.x; me.z = p.z + 2; me.eye = 1.45;
  const ray = (dx, dy, dz) => { const l = Math.hypot(dx, dy, dz); return { o: [me.x, 1.45, me.z], d: [dx / l, dy / l, dz / l] }; };
  assert.equal(game.pointAt(ray(0, -0.8, -2), 0).part, p);
  const far = game.pointAt(ray(0, 0.2, 1), 0);
  assert.ok(!far.part && Math.hypot(far.x - me.x, far.z - me.z) <= B.reach + 0.5);
  assert.equal(game.pointAt(ray(0, -1, 1), 0).turn, 0); assert.equal(game.pointAt(ray(1, -1, 1), 0).turn, 1); assert.equal(game.pointAt(ray(1, -1, 1), 0, 3).turn, 4);
  assert.equal(game.pointAt(ray(0.45, -1, 1), 0, 0, 0).face, 0, 'it does not flicker'); 
});

test('the key for building never takes the place of your own keys', () => {
  const plain = CS.readKeys(null); assert.equal(plain.build[0], 'KeyB');
  /* Somebody whose emotes moved to B in an earlier version. */
  const kept = { ...CS.plainKeys(), kit: ['KeyT', 'T'], emote: ['KeyB', 'B'] }; delete kept.build;
  const now = CS.readKeys(kept);
  assert.equal(now.emote[0], 'KeyB'); assert.equal(now.kit[0], 'KeyT'); assert.notEqual(now.build[0], 'KeyB'); assert.ok(now.build[0]);
  const twice = { ...CS.plainKeys(), jump: ['KeyT', 'T'], slide: ['KeyB', 'B'] }; delete twice.build; delete twice.emote;
  const both = CS.readKeys(twice), codes = Object.values(both).map((k) => k[0]).filter(Boolean);
  assert.equal(both.jump[0], 'KeyT'); assert.equal(both.slide[0], 'KeyB'); assert.equal(new Set(codes).size, codes.length);
});
