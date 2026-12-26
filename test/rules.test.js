/* Run with: node --test test/ */
const test = require('node:test');
const assert = require('node:assert/strict');
require('../web/js/data.js');
require('../web/js/rules.js');
const CS = globalThis.CS;

const LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };
const DT = 1 / 60;
function setup({ world = 'camera', mode = 'survival', load = {}, seed = 7, level = 1, bare = true } = {}) {
  const g = new CS.Game({ world, mode, seed, level }), log = [];
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  g.on((type, data) => { log.push([type, data]); if (type === 'kill' && data.info.by === 'me') g.me.credit(data.foe, data.info); });
  const p = new CS.Player(g, { ...LOAD, ...load });
  g.players.push(p);
  const count = (t) => log.filter((e) => e[0] === t).length;
  const run = (sec, ctl = { x: 0, y: 0 }, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { p.step(DT, ctl); g.step(DT); if (each) each(i * DT); } };
  return { g, p, log, count, run };
}
/* An enemy that is fully out of the ground and stands still. */
function put(g, kind, x, z, extra = {}) {
  const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, ...extra });
  g.setHeight(f);
  return f;
}
function rayTo(p, x, y, z) {
  const o = [p.x, p.eye, p.z], v = [x - o[0], y - o[1], z - o[2]], l = Math.hypot(...v);
  return { o, d: v.map((c) => c / l) };
}
const level = (p) => ({ o: [p.x, p.eye, p.z], d: [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)] });

test('level fire hits the body, tilting up a little hits the head', () => {
  for (const far of [3, 6, 10]) {
    const { g, p } = setup();
    const f = put(g, 'zombie', 0, -far);
    assert.equal(g.trace(...Object.values(level(p))).hits[0].part, 'body', 'level at ' + far);
    const r = rayTo(p, 0, 1.62, -far + 0.14);
    assert.equal(g.trace(r.o, r.d).hits[0].part, 'head', 'tilted at ' + far);
    assert.equal(g.trace(r.o, r.d).hits[0].foe, f);
  }
});

test('a shot over the head is never a headshot, for any gun', () => {
  const { g, p } = setup();
  put(g, 'zombie', 0, -6);
  const r = rayTo(p, 0, 1.98, -5.86);
  assert.equal(g.trace(r.o, r.d).hits.length, 0);
  const helped = g.trace(r.o, r.d, { slack: 0.05 }).hits;
  assert.equal(helped.length, 1);
  assert.equal(helped[0].part, 'body');
  assert.ok(helped[0].mul <= 1);
});

test('whatever sticks out from behind a crate can be shot, the rest cannot', () => {
  const { g, p } = setup();
  g.solids = CS.makeSolids([{ kind: 'crate', x: 0, z: -4, rot: 0, size: 1.4 }]);
  const f = put(g, 'brute', 0, -7);
  const head = rayTo(p, 0, 2.08, -6.67), low = rayTo(p, 0, 0.9, -7);
  assert.equal(g.trace(head.o, head.d).hits[0].foe, f);
  assert.equal(g.trace(head.o, head.d).hits[0].part, 'head');
  assert.equal(g.trace(low.o, low.d).hits.length, 0);
  assert.equal(g.trace(low.o, low.d, { slack: 0.02 }).hits.length, 0, 'aim help does not shoot through crates');
});

test('a grenade thrown with the phone level lands on the enemy ahead', () => {
  for (const far of [4, 7, 12]) {
    const { g, p, run, count } = setup();
    const f = put(g, 'brute', 0.4, -far, { hp: 9999, max: 9999 });
    f.gait = 0;
    assert.ok(p.useKit(level(p)));
    let spot = null;
    g.on((t, d) => { if (t === 'blast') spot = d; });
    run(2);
    assert.equal(count('blast'), 1);
    assert.ok(Math.hypot(spot.x - f.x, spot.z - f.z) < 1.4, `landed ${Math.hypot(spot.x - f.x, spot.z - f.z).toFixed(2)} m away at ${far} m`);
    assert.ok(f.hp < 9999);
  }
});

test('with nobody ahead a level grenade lands a sensible 8 m away, not at the edge', () => {
  const { p } = setup();
  const s = p.nadeSpot(level(p));
  assert.ok(Math.abs(Math.hypot(s[0] - p.x, s[2] - p.z) - 8) < 0.01);
});

for (const world of CS.PLACES) test(world + ': enemies walk around the wrecks and never end up inside one', () => {
  const { g, p, run } = setup({ world, bare: false });
  g.phase = 'fight'; g.queue = ['zombie'];
  p.x = 0; p.z = 5; p.hp = p.maxHp = 1e6;
  const f = put(g, 'zombie', 1, 14.8);
  g.floodIn = 0;
  let near = 99;
  run(25, undefined, () => {
    near = Math.min(near, Math.hypot(f.x - p.x, f.z - p.z));
    for (const s of g.solids) if (s.y0 < 1.2) assert.ok(!CS.rays.covers(s, f.x, f.z, 0), 'inside ' + s.kind);
  });
  assert.ok(near < 1.7, 'got within ' + near.toFixed(2));
});

test('a zombie hits again and again while you stand there, and misses if you step back', () => {
  const a = setup();
  a.g.phase = 'fight'; a.g.queue = ['zombie']; a.g.spawnIn = 99;
  put(a.g, 'zombie', 0, -1.4);
  a.run(4);
  assert.ok(a.count('ouch') >= 3, 'hits ' + a.count('ouch'));
  const b = setup();
  b.g.phase = 'fight'; b.g.queue = ['zombie']; b.g.spawnIn = 99;
  put(b.g, 'zombie', 0, -1.5);
  b.run(1.1, { x: 0, y: -1 });
  assert.equal(b.count('ouch'), 0, 'walking back avoids the first swing');
});

test('drone bolts hit you when you stand still and miss when you sidestep', () => {
  const still = setup(), move = setup();
  for (const s of [still, move]) { s.g.phase = 'fight'; s.g.queue = ['zombie']; s.g.spawnIn = 999; const d = put(s.g, 'drone', 0, -7); d.next = 0; d.angle = Math.PI; }
  still.run(2.2);
  move.run(2.2, { x: 1, y: 0 });
  assert.ok(still.count('bolt') >= 1 && still.count('ouch') >= 1);
  assert.ok(move.count('bolt') >= 1);
  assert.equal(move.count('ouch'), 0);
});

test('reloading: magazines empty, refill from spare, shotgun loads shell by shell', () => {
  const { p, run } = setup();
  for (let i = 0; i < 30; i++) { p.cool = 0; assert.ok(p.fire(level(p))); }
  assert.equal(p.gun.mag, 0);
  assert.ok(p.reloading > 0, 'starts reloading by itself');
  assert.equal(p.fire(level(p)), false);
  assert.equal(p.slot, 0, 'does not swap guns while reloading');
  run(2);
  assert.equal(p.gun.mag, 30);
  assert.equal(p.gun.spare, 120);
  const s = setup({ load: { primary: 'shotgun' } });
  for (let i = 0; i < 6; i++) { s.p.cool = 0; s.p.fire(level(s.p)); }
  s.run(0.75);
  const partly = s.p.gun.mag;
  assert.ok(partly >= 1 && partly < 6, 'loaded ' + partly);
  s.p.cool = 0;
  assert.ok(s.p.fire(level(s.p)), 'can fire partway through');
});

test('out of bullets swaps to the sidearm, which never runs dry', () => {
  const { p, run } = setup();
  p.gun.mag = 0; p.gun.spare = 0; p.cool = 0;
  p.fire(level(p));
  assert.equal(p.gun.id, 'pistol');
  run(0.5);
  for (let i = 0; i < 100; i++) { p.cool = 0; if (!p.fire(level(p))) run(1.2); }
  assert.equal(p.gun.spare, Infinity);
});

test('all nine loadout items work', () => {
  for (const id of ['rifle', 'shotgun', 'sniper', 'pistol', 'revolver', 'katana', 'knife']) {
    const slot = CS.SLOTS.findIndex((s) => s.picks.includes(id)), { g, p, run } = setup({ load: { [CS.SLOTS[slot].id]: id } });
    if (slot) p.equip(slot);
    run(0.4);
    const f = put(g, 'zombie', 0, slot === 2 ? -1.8 : -5);
    if (id === 'sniper') p.aim(true);
    assert.ok(p.fire(level(p)), id + ' fires');
    assert.ok(f.hp < f.max, id + ' does damage');
  }
  const m = setup({ load: { utility: 'medkit' } });
  m.p.hp = 20;
  assert.ok(m.p.useKit(level(m.p)));
  assert.equal(m.p.hp, 65);
  assert.equal(m.p.kit.count, 1);
});

test('the sniper is exact through the scope and goes through a line of enemies', () => {
  const { g, p } = setup({ load: { primary: 'sniper' } });
  const a = put(g, 'zombie', 0, -5), b = put(g, 'zombie', 0, -8);
  p.cool = 0;
  p.aim(true);
  p.fire(level(p));
  assert.ok(a.hp <= 0 && b.hp <= 0);
});

for (const world of CS.PLACES) test(world + ': a red barrel explodes, sets off its neighbour and comes back next wave', () => {
  const { g, p, count, run } = setup({ world, bare: false });
  const [one, two] = g.solids.filter((s) => s.blast);
  p.x = one.x; p.z = one.z + 6;
  const f = put(g, 'zombie', one.x + 1.2, one.z - 0.6);
  g.hurtBarrel(one, 50, { by: 'me' });
  run(1);
  assert.ok(one.gone && two.gone, 'chain reaction');
  assert.ok(f.dead);
  assert.equal(count('barrel'), 2);
  g.restoreBarrels();
  assert.ok(!one.gone && !two.gone);
});

for (const world of CS.PLACES) test(world + ': someone who can aim gets through ten waves, meeting the Titan twice', () => {
  const { g, p, log } = setup({ world, bare: false, seed: 3 });
  p.hp = p.maxHp = 1e7;
  g.on((t, d) => { if (t === 'cleared') { p.resupply(d.wave); g.clock = 0.2; p.addPerk(CS.PERKS[d.wave % CS.PERKS.length].id); } });
  g.clock = 0.1;
  let most = 0, slow = 0;
  for (let i = 0; i < 60 * 1500 && g.wave < 11; i++) {
    const f = g.foes.filter((q) => !q.dead).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    most = Math.max(most, g.foes.length);
    if (f) { const e = CS.ENEMIES[f.kind], r = rayTo(p, f.x, f.y + e.height * (e.flies ? 0 : 0.66), f.z); p.yaw = Math.atan2(-r.d[0], -r.d[2]); p.fire(r); }
    const t = process.hrtime.bigint();
    p.step(DT, { x: Math.sin(i / 90), y: 0 });
    g.step(DT);
    slow = Math.max(slow, Number(process.hrtime.bigint() - t) / 1e6);
    for (const q of g.foes) assert.ok(Number.isFinite(q.x + q.z + q.y + q.yaw), 'position stays a number');
  }
  assert.equal(g.wave, 11);
  assert.equal(log.filter((e) => e[0] === 'spawn' && e[1].foe.kind === 'boss').length, 2);
  assert.ok(p.kills > 90, 'kills ' + p.kills);
  console.log(`   ten waves: ${p.kills} kills, most enemies at once ${most}, slowest tick ${slow.toFixed(1)} ms, game time ${(g.time / 60).toFixed(1)} min`);
});

for (const world of CS.PLACES) test(world + ': the bot is beatable, fights back, and moving helps', () => {
  const lose = [], dodge = [];
  for (let seed = 1; seed <= 8; seed++)
    for (const [list, ctl] of [[lose, { x: 0, y: 0 }], [dodge, { x: 1, y: 0 }]]) {
      const { g, p } = setup({ world, mode: 'duel', bare: false, seed });
      p.x = 0; p.z = 6;
      g.spawn('human', { x: 0, z: -9 });
      let t = 0;
      for (; t < 40 && p.alive; t += DT) { p.yaw = 0; p.step(DT, { x: ctl.x * Math.sign(Math.sin(t * 2.2)), y: 0 }); g.step(DT); }
      list.push(t);
    }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  console.log(`   a player who never shoots back lasts ${mean(lose).toFixed(1)} s standing still, ${mean(dodge).toFixed(1)} s strafing`);
  assert.ok(mean(lose) < 35, 'the bot does win against a sitting duck');
  assert.ok(mean(dodge) > mean(lose) * 1.2, 'dodging matters');
});

test('turned boxes: bullets, feet and the ground plan agree', () => {
  const { g } = setup();
  const [box] = (g.solids = CS.makeSolids([{ kind: 'bus', x: 2, z: -6, rot: 0.6, size: 1 }]));
  g.grid.rebuild(g.solids);
  for (let i = 0; i < 400; i++) {
    const a = i * 0.7, x = 2 + Math.sin(a) * 7, z = -6 + Math.cos(a) * 7, o = [x, 1.2, z], dx = 2 + Math.sin(i) * 0.8 - x, dz = -6 + Math.cos(i * 1.3) * 0.8 - z, l = Math.hypot(dx, dz), d = [dx / l, 0, dz / l];
    const hit = g.rayWorld(o, d, 20);
    assert.ok(hit && hit.solid === box);
    const px = x + d[0] * hit.t, pz = z + d[2] * hit.t;
    assert.ok(CS.rays.covers(box, px, pz, 0.01) && !CS.rays.covers(box, px, pz, -0.01), 'the hit is on the surface');
    assert.ok(hit.n[0] * d[0] + hit.n[2] * d[2] < 0 && Math.abs(Math.hypot(...hit.n) - 1) < 1e-9, 'the surface faces the shooter');
    const p = { x: px + d[0] * 0.3, z: pz + d[2] * 0.3 };
    g.slide(p, 0.36);
    assert.ok(!CS.rays.covers(box, p.x, p.z, 0.2), 'pushed clear');
  }
});

for (const world of CS.PLACES) test(world + ': every open spot on the map can be reached from the start', () => {
  const { g } = setup({ world, bare: false });
  const n = g.grid.n, dist = g.grid.flood(g.start.x, g.start.z, new Uint16Array(n * n));
  let open = 0, cut = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = g.grid.mid(i), z = g.grid.mid(j); if (Math.max(Math.abs(x), Math.abs(z)) > 15.8 || !g.grid.open(x, z)) continue; open++; if (dist[j * n + i] === 65535) cut++; }
  assert.ok(g.grid.open(g.start.x, g.start.z));
  /* Where a duel starts, and where friends appear next to each other. */
  for (const [x, z] of [[1.6, 7.6], [-1.6, -9.2], [-1.2, -9.4], [1.4, 3.5], [2.4, 3.5], [3.4, 3.5]]) assert.ok(g.solids.every((s) => s.y0 > 1.2 || !CS.rays.covers(s, x, z, 0.3)), 'blocked at ' + x + ', ' + z);
  assert.equal(cut, 0, cut + ' of ' + open + ' squares are walled off');
});

test('you can shoot under a wagon but not walk under it', () => {
  const { g } = setup();
  g.solids = CS.makeSolids([{ kind: 'wagon', x: 0, z: -6, rot: 0, size: 1 }]);
  g.grid.rebuild(g.solids);
  assert.equal(g.clear(-4, 0.5, -6, 4, 0.5, -6), true, 'under it');
  assert.equal(g.clear(-4, 1.5, -6, 4, 1.5, -6), false, 'through it');
  assert.equal(g.grid.open(0, -6), false);
  const p = { x: 1.2, z: -6 };
  g.slide(p, 0.36);
  assert.ok(Math.abs(p.x) >= 1.35 + 0.35);
});

test('names are tidied', () => {
  assert.equal(CS.cleanName('  Ada<script>  '), 'Adascript');
  assert.equal(CS.cleanName('\u202eabc\u0000'), 'abc');
  assert.equal(CS.cleanName(null), 'Player');
  assert.equal(CS.cleanName('a very long name indeed').length, 12);
});

test('usernames: which ones are allowed', () => {
  for (const ok of ['Ann', 'ann_7', 'A1234567890b', '___']) assert.equal(CS.nameFault(ok), '', ok);
  for (const bad of ['', 'ab', 'a'.repeat(13), 'a b c', 'an.n', 'Ann!', 'Zoë', '<b>x', 'guest1', 'GUESTY', null]) assert.notEqual(CS.nameFault(bad), '', String(bad));
  /* A guest's name can never be somebody's username. */
  const g = CS.guestName('some-id');
  assert.match(g, /^Guest\d{4}$/);
  assert.equal(CS.guestName('some-id'), g);
  assert.notEqual(CS.nameFault(g), '');
});

test('saved progress: odd things are put right', () => {
  const none = CS.tidySave(null);
  assert.deepEqual(none.best, { wave: 0, score: 0, at: 0 });
  assert.equal(Object.keys(none.loadout).length, CS.SLOTS.length);
  const s = CS.tidySave({ best: { wave: 4, score: 1200 }, total: { kills: 'x', duels: -3, games: 2.4 }, got: ['A', 'A', 5], look: 99, loadout: { primary: 'spoon' }, when: 'now' });
  assert.deepEqual(s.best, { wave: 4, score: 1200, at: 4 });
  assert.deepEqual(s.total, { kills: 0, duels: 0, games: 2 });
  assert.deepEqual(s.got, ['A']);
  assert.equal(s.look, 0);
  assert.equal(s.loadout.primary, none.loadout.primary);
  assert.equal(s.when, 0);
});

test('the same account on two phones keeps the best of both', () => {
  const a = { best: { wave: 9, score: 3000, at: 7 }, total: { kills: 50, duels: 1, games: 9 }, got: ['First Blood'], look: 2, when: 100 };
  const b = { best: { wave: 6, score: 4000, at: 6 }, total: { kills: 20, duels: 3, games: 4 }, got: ['Survivor'], look: 5, when: 200 };
  for (const m of [CS.mergeSaves(a, b), CS.mergeSaves(b, a)]) {
    assert.deepEqual(m.best, { wave: 9, score: 4000, at: 6 });
    assert.deepEqual(m.total, { kills: 50, duels: 3, games: 9 });
    assert.deepEqual([...m.got].sort(), ['First Blood', 'Survivor']);
    assert.equal(m.look, 5);
  }
  assert.deepEqual(CS.mergeSaves(a, {}).best, a.best);
});
