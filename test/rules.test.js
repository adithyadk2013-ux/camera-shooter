/* Run with: node --test test/rules.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
require('../web/js/data.js');
require('../web/js/lands.js');
require('../web/js/lands2.js');
require('../web/js/lands3.js');
require('../web/js/lands4.js');
require('../web/js/progress.js');
require('../web/js/rules.js');
require('../web/js/bullets.js');
require('../web/js/teams.js');
require('../web/js/last.js');
require('../web/js/hide.js');
require('../web/js/controls.js');
require('../web/js/fold.js');
require('../web/js/alive.js');
const CS = globalThis.CS;

const LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };
const DT = 1 / 60;
function setup({ world = 'camera', mode = 'survival', load = {}, seed = 7, level = 1, bare = true, rounds = 1 } = {}) {
  const g = new CS.Game({ world, mode, seed, level, rounds }), log = [];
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

/* ---------- moving ---------- */

const box = (g, list) => { g.solids = CS.makeSolids(list.map((p) => ({ rot: 0, size: 1, ...p }))); g.grid.rebuild(g.solids); };

test('sprinting is faster, only forwards, and not while you look through a scope', () => {
  const far = (ctl, load) => { const s = setup({ load }); if (load) s.p.aim(true); s.run(2, ctl); return Math.hypot(s.p.x, s.p.z); };
  const walk = far({ x: 0, y: 1 }), run = far({ x: 0, y: 1, run: true });
  assert.ok(run > walk * 1.5 && run < walk * 1.7, `${walk.toFixed(1)} m walking, ${run.toFixed(1)} m sprinting`);
  assert.ok(Math.abs(far({ x: 0, y: -1, run: true }) - far({ x: 0, y: -1 })) < 0.01, 'not backwards');
  assert.ok(far({ x: 0, y: 1, run: true }, { primary: 'sniper' }) < walk * 0.6, 'not while scoped');
});

test('a jump goes up about 1.3 m and comes down again, once per press', () => {
  const { p, run, count } = setup();
  let top = 0, eye = 0;
  p.jump();
  run(2, undefined, () => { top = Math.max(top, p.y); eye = Math.max(eye, p.eye); });
  assert.ok(top > 1.15 && top < 1.4, 'height ' + top.toFixed(2));
  assert.ok(Math.abs(eye - top - 1.45) < 1e-9, 'you see from up there');
  assert.equal(p.y, 0);
  assert.equal(count('jump'), 1);
  p.jump(); run(0.3); p.jump(); run(1.5);
  assert.equal(count('jump'), 2, 'no jumping in the air');
});

test('you can jump onto a crate, stand on it, and walk off the other side', () => {
  const { g, p, run } = setup();
  box(g, [{ kind: 'crate', x: 0, z: -2.4, size: 1.35 }]);
  run(1.2, { x: 0, y: 1 });
  assert.ok(p.z > -1.5 && p.y === 0, 'walking alone is stopped by it');
  p.jump();
  run(0.9, { x: 0, y: 0.6 });
  assert.ok(Math.abs(p.y - 1.35) < 1e-6 && p.grounded, 'standing at ' + p.y.toFixed(2));
  run(0.5);
  assert.ok(Math.abs(p.y - 1.35) < 1e-6, 'and staying there');
  run(1.5, { x: 0, y: 1 });
  assert.equal(p.y, 0);
  assert.ok(p.z < -3.4, 'down on the far side');
});

test('trees, lamps and pillars cannot be stood on', () => {
  const { g, p, run } = setup();
  box(g, [{ kind: 'tree', x: 0, z: 0 }]);
  Object.assign(p, { x: 0, z: 0, y: 4, grounded: false });
  run(2);
  assert.equal(p.y, 0);
  assert.ok(Math.hypot(p.x, p.z) > 0.5, 'beside the trunk');
});

test('tyres throw you onto a roof', () => {
  const { g, p, run, count } = setup();
  box(g, [{ kind: 'tyres', x: 0, z: -1.6 }, { kind: 'bus', x: 0, z: -3.9, rot: Math.PI / 2 }]);
  p.jump();
  run(0.5, { x: 0, y: 0.9 });
  run(0.5, { x: 0, y: 0 });
  assert.ok(count('spring') >= 1, 'bounced');
  let top = 0;
  run(1.8, { x: 0, y: 0.6 }, () => { top = Math.max(top, p.y); });
  assert.ok(top > 3, 'height ' + top.toFixed(2));
  assert.ok(Math.abs(p.y - 2.97) < 1e-6, 'standing at ' + p.y.toFixed(2));
});

/* What can be reached by jumping from thing to thing, starting on the ground. */
for (const world of CS.PLACES) test(world + ': there is a way up onto every roof', () => {
  const g = new CS.Game({ world }), up = new Map();
  /* You step off a lift where it stops. */
  for (const s of g.solids) if (s.lift) { s.y0 += s.lift.hi - s.y1; s.y1 = s.lift.hi; up.set(s, 'a lift'); }
  const tops = g.solids.filter((s) => !s.tall && !s.blast);
  const gap = (a, b) => { let low = 99; for (let i = 0; i < 24; i++) for (const k of [0, 0.5, 1]) { const t = i * 0.2618, x = a.x + Math.sin(t) * a.hw * k, z = a.z + Math.cos(t) * a.hd * k, dx = x - b.x, dz = z - b.z, u = Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.hw), v = Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.hd); low = Math.min(low, Math.hypot(u, v)); } return low; };
  for (const s of tops) if (s.y0 < 0.2 && s.y1 <= 1.6) up.set(s, 'the ground');
  for (let more = true; more; ) {
    more = false;
    for (const a of [...up.keys()]) for (const b of tops) if (!up.has(b) && b.y1 - a.y1 <= (a.bounce ? 3.1 : 1.55) && gap(a, b) < (a.bounce ? 2.2 : 1.7)) { up.set(b, a.kind); more = true; }
  }
  const missed = tops.filter((s) => !up.has(s));
  console.log(`   ${world}: ${up.size} of ${tops.length} tops can be reached` + (missed.length ? ', not: ' + missed.map((s) => `${s.kind} ${s.y1.toFixed(1)} m at ${s.x.toFixed(0)},${s.z.toFixed(0)}`).join('; ') : ''));
  for (const s of tops) if (/bus|car|van|container|wagon|house/.test(s.kind)) assert.ok(up.has(s), `no way onto the ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('standing on a roof is no hiding place: zombies climb up and hit you', () => {
  for (const [kind, high] of [['car', 1.38], ['bus', 2.97], ['container', 2.59]]) for (const foe of ['zombie', 'runner', 'brute']) {
    const { g, p, run, count } = setup({ world: 'arena' });
    box(g, [{ kind, x: 0, z: -4 }]);
    g.phase = 'fight'; g.queue = ['zombie']; g.spawnIn = 999;
    Object.assign(p, { x: 0, z: -4, y: high, hp: 1e6, maxHp: 1e6 });
    const f = put(g, foe, 3, 3);
    let at = 0;
    run(24, undefined, (t) => { if (!at && count('ouch')) at = t; });
    assert.ok(Math.abs(p.y - high) < 0.01, 'still up there');
    assert.ok(count('ouch') >= 2, `${foe} never got to the top of the ${kind}: at ${f.x.toFixed(1)}, ${f.z.toFixed(1)}, height ${f.up.toFixed(1)}`);
  }
  /* And once you hop down, so do they. */
  const { g, p, run } = setup({ world: 'arena' });
  box(g, [{ kind: 'bus', x: 0, z: -4 }]);
  g.phase = 'fight'; g.queue = ['zombie']; g.spawnIn = 999;
  Object.assign(p, { x: 0, z: -4, y: 2.97, hp: 1e6, maxHp: 1e6 });
  const f = put(g, 'zombie', 2, 1.5);
  run(19);
  assert.ok(f.up > 2.9, 'on the roof at ' + f.up.toFixed(2));
  Object.assign(p, { x: 5, z: 6, y: 0 });
  run(14);
  assert.equal(f.up, 0);
  assert.ok(Math.hypot(f.x - p.x, f.z - p.z) < 2);
});

test('drones and the bot can hit you up there too', () => {
  const a = setup();
  a.g.phase = 'fight'; a.g.queue = ['zombie']; a.g.spawnIn = 999;
  box(a.g, [{ kind: 'crate', x: 0, z: 0, size: 1.35 }]);
  a.p.y = 1.35;
  put(a.g, 'drone', 0, -7).next = 0;
  a.run(3);
  assert.ok(a.count('ouch') >= 1, 'drone');
  const b = setup({ mode: 'duel' });
  box(b.g, [{ kind: 'crate', x: 0, z: 0, size: 1.35 }]);
  b.p.y = 1.35;
  b.g.spawn('human', { x: 0, z: -9 });
  b.run(20);
  assert.ok(b.count('ouch') >= 1, 'bot');
});

/* ---------- weapons ---------- */

test('changing weapons: every one in turn, and each keeps its own bullets', () => {
  const { p, run, log } = setup();
  assert.deepEqual(p.arsenal, ['rifle', 'shotgun', 'sniper', 'pistol', 'revolver', 'katana', 'knife']);
  p.cool = 0; p.fire(level(p)); p.cool = 0; p.fire(level(p));
  const seen = [];
  for (let i = 0; i < 7; i++) { p.browse(1); seen.push(p.gun.id); run(0.1); }
  assert.deepEqual(seen, ['shotgun', 'sniper', 'pistol', 'revolver', 'katana', 'knife', 'rifle']);
  assert.equal(p.gun.mag, 28, 'no free refill');
  p.browse(-1);
  assert.equal(p.gun.id, 'knife');
  p.swap('sniper');
  assert.equal(p.gun.id, 'sniper');
  assert.equal(p.guns[0].id, 'sniper');
  assert.equal(p.guns.length, 3);
  assert.equal(log.filter((e) => e[0] === 'equip').length, 9);
  p.swap('rocket');
  assert.equal(p.gun.id, 'sniper', 'no rocket launcher until you find one');
});

test('the rocket launcher: three rockets, a huge blast, then back to your gun', () => {
  const { g, p, run, count } = setup();
  p.equip(1);
  g.addDrop({ id: 5, type: 'rocket', x: 0.5, z: 0 });
  run(0.6);
  assert.equal(p.gun.id, 'rocket');
  assert.ok(p.arsenal.includes('rocket'));
  const pack = [-1.5, 0, 1.5].map((x) => put(g, 'brute', x, -9));
  assert.ok(p.fire(level(p)));
  run(0.6);
  assert.equal(count('blast'), 1);
  assert.ok(pack.every((f) => f.dead), 'one rocket clears a group of brutes');
  assert.equal(p.hp, 100, 'it does not hurt you');
  for (let i = 0; i < 2; i++) { run(1.8); assert.ok(p.fire(level(p)), 'rocket ' + (i + 2)); }
  run(1.2);
  assert.equal(p.gun.id, 'pistol');
  assert.equal(p.guns.length, 3);
  assert.equal(count('spent'), 1);
  assert.ok(!p.arsenal.includes('rocket'));
  /* Close to a wall it goes off on this side of it. */
  const near = setup();
  box(near.g, [{ kind: 'container', x: 0, z: -3.6 }]);
  near.p.gain('rocket'); near.p.cool = 0; near.p.fire(level(near.p));
  let at = null;
  near.g.on((t, d) => { if (t === 'blast') at = d; });
  near.run(0.5);
  assert.ok(at && at.z > -0.7, 'blast on your side');
});

for (const world of [...CS.PLACES, 'camera']) test(world + ': the rocket launcher turns up exactly twice, waits for you, and is within reach', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { g, p, log } = setup({ world, bare: false, seed });
    p.hp = p.maxHp = 1e9;
    g.clock = 0.1;
    g.on((t) => { if (t === 'cleared') g.clock = 0.1; });
    for (let i = 0; i < 60 * 200 && g.wave < 8; i++) { g.step(DT); for (const f of g.foes) if (f.state !== 'rise') g.kill(f, {}); if (i % 60 === 0) g.spawnIn = 0; }
    assert.equal(g.wave, 8);
    const got = log.filter((e) => e[0] === 'drop' && e[1].drop.type === 'rocket').map((e) => e[1].drop);
    assert.equal(got.length, 2);
    for (const d of got) {
      assert.ok(g.solids.every((s) => s.y0 > 1.5 || !CS.rays.covers(s, d.x, d.z, 0.3)), 'not inside anything');
      const far = Math.hypot(d.x - p.x, d.z - p.z);
      assert.ok(far > 1.5 && far < 13, 'a short run away: ' + far.toFixed(1));
      assert.ok(g.drops.includes(d), 'still there waves later');
    }
  }
});

/* ---------- duels ---------- */

test('a duel is five rounds, with 3, 2, 1 before each and everyone back at full strength', () => {
  const { g, p, log, count, run } = setup({ mode: 'duel', rounds: CS.DUEL_ROUNDS, world: 'arena', bare: false });
  g.spawn('human', { x: -1.2, z: -9.4 }, { name: 'Rook', look: 3 });
  const plan = ['won', 'lost', 'won', 'won', 'lost'];
  plan.forEach((how, i) => {
    const before = count('count');
    for (let t = 0; g.phase !== 'fight' && t < 12; t += DT) { p.step(DT, { x: 0, y: 0 }); g.step(DT); }
    assert.equal(g.phase, 'fight', 'round ' + (i + 1) + ' starts');
    assert.equal(g.round, i + 1);
    assert.deepEqual(log.filter((e) => e[0] === 'count').slice(before).map((e) => e[1].n), [3, 2, 1]);
    assert.equal(p.hp, 100);
    assert.equal(p.gun.mag, 30);
    assert.equal(g.foes.length, 1);
    assert.equal(g.foes[0].name, 'Rook');
    assert.equal(g.foes[0].hp, 100);
    assert.ok(Math.hypot(p.x - g.foes[0].x, p.z - g.foes[0].z) > 12, 'at opposite ends');
    p.cool = 0; p.fire(level(p));
    if (how === 'won') g.hurtFoe(g.foes[0], 500, { by: 'me' }); else p.hurt(500, 0, 0);
    p.step(DT, { x: 0, y: 0 }); g.step(DT);
    assert.equal(g.ends[i], how);
    if (i < 4) { assert.equal(g.phase, 'rest'); assert.equal(p.fire(level(p)), false, 'nobody shoots between rounds'); }
  });
  assert.equal(g.phase, 'over');
  assert.equal(count('match'), 1);
  assert.equal(count('round'), 5);
  assert.equal(g.won, 3); assert.equal(g.lost, 2);
  run(8);
  assert.equal(count('go'), 5, 'no sixth round');
  assert.equal(count('drop'), 0, 'and never a rocket launcher');
});

test('a duel with an older app is still a single round', () => {
  const { g, p, count, run } = setup({ mode: 'duel' });
  g.spawn('human', { x: 0, z: -9 }, { name: 'Rook' });
  run(5);
  g.hurtFoe(g.foes[0], 500, { by: 'me' });
  run(1);
  assert.equal(g.phase, 'over');
  assert.equal(count('match'), 1);
  assert.ok(p.alive);
});

test('two phones: the quicker one waits at 3, and going down together is a draw', () => {
  const { g, p, run, log } = setup({ mode: 'duel', rounds: 5 });
  g.spawn('human', { x: 0, z: -9 }, { id: 'rival', remote: true, name: 'Ann' });
  g.wait = true;
  run(6);
  assert.equal(g.phase, 'rest');
  assert.ok(!log.some((e) => e[0] === 'count' && e[1].n < 3));
  g.wait = false;
  run(3.2);
  assert.equal(g.phase, 'fight');
  p.hurt(500, 0, 0);
  run(0.1);
  assert.equal(g.lost, 1);
  g.drawn(1);
  assert.equal(g.lost, 0); assert.equal(g.won, 0);
  run(CS.DUEL_PAUSE - 3.2);
  assert.equal(g.round, 2);
  assert.equal(g.foes.length, 1);
  assert.equal(g.foes[0].id, 'rival');
  assert.ok(p.alive && p.hp === 100);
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
  assert.deepEqual(s.got, ['A', 'uzi3'], 'wave 4 was reached, so that mission is done');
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
    assert.deepEqual([...m.got].sort(), ['First Blood', 'Survivor', 'crossbow3', 'uzi3']);
    assert.equal(m.look, 5);
  }
  assert.deepEqual(CS.mergeSaves(a, {}).best, a.best);
});

/* ---------- missions and guns you unlock ---------- */

test('a gun you have not unlocked is nowhere to be found', () => {
  const { p } = setup({ load: { primary: 'lmg', secondary: 'uzi' } });
  assert.equal(p.guns[0].id, 'rifle');
  assert.equal(p.guns[1].id, 'pistol');
  for (const id of CS.EARNED) { assert.ok(!p.arsenal.includes(id)); p.swap(id); assert.notEqual(p.gun.id, id); }
});

test('unlocked guns can be carried, picked and fired', () => {
  for (const id of CS.EARNED.filter((q) => q !== 'daggers')) {
    const slot = CS.SLOTS.findIndex((s) => s.picks.includes(id)), { g, p, run } = setup({ load: { [CS.SLOTS[slot].id]: id, earned: [id] } });
    p.equip(slot);
    run(0.4);
    assert.equal(p.gun.id, id);
    const f = put(g, 'zombie', 0, -5);
    assert.ok(p.fire(level(p)), id + ' fires');
    if (p.gun.def.lob) run(0.6);
    assert.ok(f.hp < f.max, id + ' does damage');
    p.gun.mag = 0;
    assert.ok(p.reloading > 0 || p.reload(), id + ' reloads');
    run(4);
    assert.equal(p.gun.mag, p.gun.def.mag, id + ' is full again');
  }
});

test('a gun you unlock while playing is there at once, in its place in the row', () => {
  const { p } = setup();
  p.own('uzi');
  assert.deepEqual(p.arsenal, ['rifle', 'shotgun', 'sniper', 'pistol', 'revolver', 'uzi', 'katana', 'knife']);
  p.swap('uzi');
  assert.equal(p.gun.id, 'uzi');
});

test('an empty Uzi hands over to the pistol, which never runs dry', () => {
  const { p, run } = setup({ load: { secondary: 'uzi', earned: ['uzi'] } });
  for (const g of [p.guns[0], p.guns[1]]) g.mag = g.spare = 0;
  p.cool = 0;
  p.fire(level(p));
  run(0.5);
  assert.equal(p.gun.id, 'pistol');
  assert.ok(p.fire(level(p)));
});

test('ammo crates help every gun a fair amount', () => {
  const { p } = setup({ load: { primary: 'lmg', earned: CS.EARNED } });
  for (const g of Object.values(p.bag)) g.spare = Math.min(g.spare, 0);
  p.gain('ammo');
  assert.equal(p.bag.lmg.spare, 100);
  assert.equal(p.bag.crossbow.spare, 10);
  assert.equal(p.bag.rifle.spare, 60);
  assert.equal(p.bag.sniper.spare, 10);
});

test('missions: finishing all of them unlocks the gun, and it stays unlocked', () => {
  const save = (more) => CS.tidySave({ total: { kills: 75 }, tally: { heads: 24 }, best: { wave: 4 }, loadout: { secondary: 'uzi' }, ...more });
  const near = save();
  assert.deepEqual(CS.progressOf('uzi', near).map((m) => m.done), [true, false, true]);
  assert.equal(CS.progressOf('uzi', near)[1].at, 24);
  assert.deepEqual(CS.earnedGuns(near), []);
  assert.equal(near.loadout.secondary, 'pistol', 'a locked gun cannot be chosen');
  const got = save({ tally: { heads: 25 } });
  assert.deepEqual(CS.earnedGuns(got), ['uzi']);
  assert.equal(got.loadout.secondary, 'uzi');
  /* An older version of the app forgets the counting, but keeps the list of awards. */
  const { tally, ...older } = got;
  older.total = { kills: 0, duels: 0, games: 0 }; older.best = { wave: 0, score: 0, at: 0 };
  assert.deepEqual(CS.earnedGuns(CS.tidySave(older)), ['uzi']);
});

test('missions: ten awards unlock the gold revolver', () => {
  const names = CS.AWARDS.map(([n]) => n);
  assert.equal(new Set(names).size, names.length);
  assert.ok(!CS.earnedGuns(CS.tidySave({ got: names.slice(0, 9) })).includes('gold'));
  assert.ok(CS.earnedGuns(CS.tidySave({ got: names.slice(0, 10) })).includes('gold'));
  assert.equal(CS.awardsIn([...names.slice(0, 3), 'uzi1', 'crossbow2']), 3, 'missions are not counted as awards');
});

test('missions: every one can be counted, and everything fits in a saved account', () => {
  const known = [...CS.TALLY, ...CS.COUNTED, 'kills', 'duels', 'games', 'wave', 'awards'];
  for (const [id, list] of Object.entries(CS.MISSIONS)) { assert.ok(CS.WEAPONS[id].earn); for (const m of list) { assert.ok(known.includes(m.k), m.k); assert.ok(m.n > 0 && m.text); } }
  assert.deepEqual(Object.keys(CS.MISSIONS), CS.EARNED);
  const all = CS.tidySave({ best: { wave: 1000, score: 1e7 }, total: { kills: 1e7, duels: 1e7, games: 1e7 }, tally: Object.fromEntries(CS.TALLY.map((k) => [k, 1e7])), more: Object.fromEntries(CS.COUNTED.map((k) => [k, 1e7])), got: CS.AWARDS.map(([n]) => n), loadout: { primary: 'crossbow', secondary: 'raygun' }, when: Date.now() });
  assert.deepEqual(CS.earnedGuns(all), CS.EARNED);
  /* The database takes 3000 letters. An app keeps the first 100 words that are awards or missions, and there are never that many. */
  assert.ok(JSON.stringify(CS.packSave(all)).length < 2700);
  assert.ok(all.got.length < 100);
  assert.deepEqual(CS.tidySave(CS.packSave(all)).got.slice().sort(), all.got.slice().sort());
});

test('missions: two phones on one account keep the most of each count', () => {
  const m = CS.mergeSaves({ tally: { heads: 9, drones: 2 }, got: ['uzi1'] }, { tally: { heads: 4, drones: 7 }, got: ['Survivor'] });
  assert.equal(m.tally.heads, 9);
  assert.equal(m.tally.drones, 7);
  assert.ok(m.got.includes('uzi1') && m.got.includes('Survivor'));
});

test('only what you beat from on top of something counts as up high', () => {
  const { p } = setup();
  assert.ok(!p.high);
  p.y = 1; p.grounded = false;
  assert.ok(!p.high, 'an ordinary jump does not count');
  p.grounded = true;
  assert.ok(p.high);
});

/* ---------- progress, coins and the shop ---------- */

const later = (o) => JSON.parse(JSON.stringify(o));

test('progress from before the shop is kept whole, and becomes coins', () => {
  const old = { best: { wave: 9, score: 12345, at: 8 }, total: { kills: 640, duels: 6, games: 31 }, tally: { heads: 90, sniper: 35, blades: 22, high: 12, blast: 4, boss: 1, drones: 33 }, got: ['First Blood', 'Duelist', 'uzi1', 'uzi2', 'uzi3', 'crossbow1', 'crossbow2', 'crossbow3'], look: 5, loadout: { primary: 'crossbow', secondary: 'uzi', melee: 'knife', utility: 'medkit' }, when: 1700000000000 };
  const s = CS.tidySave(old);
  for (const k of ['best', 'total', 'tally', 'look', 'loadout', 'when']) assert.deepEqual(s[k], old[k], k);
  for (const g of old.got) assert.ok(s.got.includes(g), g);
  assert.deepEqual(s.own, []);
  assert.ok(CS.coins(s) > 640, CS.coins(s) + ' coins to start with');
  assert.deepEqual(CS.tidySave(later(CS.packSave(s))), s, 'through the account and back');
});

test('everything there is fits in an account, and comes back the same', () => {
  const top = 1e7, all = (keys) => Object.fromEntries(keys.map((k) => [k, top]));
  const full = CS.tidySave({ best: { wave: top, score: top, at: top }, total: { kills: top, duels: top, games: top }, tally: all(CS.TALLY), more: all([...CS.MORE, ...CS.LATER]), own: CS.GOODS.map((g) => g.id), got: CS.AWARDS.map(([name]) => name), parts: Object.fromEntries(CS.TUNED.map((id) => [id, { scope: 1, quiet: 1, mag: 2, power: 3 }])), daily: { d: CS.today(), p: [600, 60, 60], base: 999999 }, look: 13, paint: 'p-gold', loadout: { primary: 'arx', secondary: 'flare', melee: 'saber', utility: 'shield' }, when: 1798300000000 });
  assert.equal(full.look, 13); assert.equal(full.paint, 'p-gold'); assert.equal(full.loadout.primary, 'arx');
  const sent = JSON.stringify(CS.packSave(full));
  assert.ok(sent.length < 2000, sent.length + ' letters, and 3000 fit');
  assert.deepEqual(CS.tidySave(JSON.parse(sent)), full);
  /* What an older app does with it: it keeps only what it knows, and the first 40 of the list. */
  const { best, total, tally, got, look, loadout, when } = JSON.parse(sent), back = CS.tidySave({ best, total, tally, got: got.filter((g) => g.length < 40).slice(0, 40), look, loadout, when });
  for (const k of ['more', 'own', 'paint', 'look', 'loadout']) assert.deepEqual(back[k], full[k], k);
  assert.equal(CS.coins(back) > 0, true);
});

test('two phones: nothing bought or counted is lost or doubled', () => {
  const base = CS.tidySave({ total: { kills: 3000, duels: 2, games: 9 }, more: { bat: 4, waves: 12 }, own: ['bat'], when: 100 });
  const a = CS.tidySave({ ...later(base), own: ['bat', 'burst'], more: { ...base.more, burst: 40 }, loadout: { ...base.loadout, primary: 'burst' }, when: 200 });
  const b = CS.tidySave({ ...later(base), own: ['bat', 'mine'], more: { ...base.more, waves: 15 }, when: 150 });
  const m = CS.mergeSaves(a, later(CS.packSave(b))), n = CS.mergeSaves(b, later(CS.packSave(a)));
  assert.deepEqual(m, n);
  assert.deepEqual(m.own, ['burst', 'bat', 'mine']);
  assert.equal(m.more.burst, 40); assert.equal(m.more.waves, 15); assert.equal(m.loadout.primary, 'burst');
  assert.equal(CS.earnedCoins(m) - CS.spentCoins(m), CS.coins(m));
  assert.deepEqual(CS.mergeSaves(m, m), m);
});

test('nobody can wear or carry what they do not own', () => {
  const s = CS.tidySave({ own: ['nonsense', 'bat'], look: 13, paint: 'p-gold', loadout: { primary: 'minigun', secondary: 'flare', melee: 'bat', utility: 'shield' } });
  assert.deepEqual(s.own, ['bat']); assert.equal(s.look, 0); assert.equal(s.paint, '');
  assert.deepEqual(s.loadout, { primary: 'rifle', secondary: 'pistol', melee: 'bat', utility: 'grenade' });
});

test('there are over 200 new missions, each can be done, and none ever pays less', () => {
  const extra = CS.ROWS.reduce((n, r) => n + r.ns.length, 0);
  assert.ok(extra >= 200, extra + ' missions');
  assert.equal(new Set(CS.ROWS.map((r) => r.id)).size, CS.ROWS.length);
  const counted = new Set([...CS.COUNTED, ...CS.TALLY, 'kills', 'duels', 'games', 'wave', 'awards', 'owned', 'parts', 'secrets', 'pages']);
  for (const r of CS.ROWS) {
    assert.ok(counted.has(r.k), r.k); assert.equal(r.ns.length, r.coins.length, r.id); assert.ok(r.hint || r.text.includes('{n}'), r.id);
    for (let i = 1; i < r.ns.length; i++) { assert.ok(r.ns[i] > r.ns[i - 1], r.id); assert.ok(r.coins[i] >= r.coins[i - 1], r.id); }
  }
  for (const k of CS.COUNTED.filter((q) => !['bonus', 'rushbest', 'nyear', 'gave', 'clanwins', 'gifts', 'spare40', 'pal1', 'pal2', 'pal3', 'dinerbest'].includes(q) && !/^y[a-z]{4,}$/.test(q))) assert.ok(CS.ROWS.some((r) => r.k === k), k + ' is counted for nothing');
  assert.ok(CS.ROWS.find((r) => r.k === 'owned').ns.at(-1) <= CS.GOODS.length);
  assert.ok(CS.ROWS.find((r) => r.k === 'awards').ns.at(-1) <= CS.AWARDS.length);
  assert.ok(CS.ROWS.find((r) => r.k === 'parts').ns.at(-1) <= CS.TUNED.reduce((n, id) => n + CS.PARTS.filter((q) => CS.takes(id, q.id)).reduce((m, q) => m + q.price.length, 0), 0));
});

/* ---------- parts for guns, and the missions of the day ---------- */

test('parts: each does what it says, extra damage never counts between players', () => {
  const all = { scope: 1, quiet: 1, mag: 2, power: 3 };
  assert.deepEqual([...CS.TUNED].sort(), CS.WEAPON_IDS.filter((id) => id !== 'bow' && !CS.WEAPONS[id].hidden && ['primary', 'secondary'].includes(CS.WEAPONS[id].slot)).sort());
  for (const id of CS.TUNED) {
    const w = CS.WEAPONS[id], on = Object.fromEntries(Object.entries(all).filter(([k]) => CS.takes(id, k))), q = CS.tuned(id, on), fair = CS.tuned(id, on, true);
    if (on.scope) assert.ok(q.zoom > w.zoom && q.glass && q.scoped <= w.spread, id);
    if (on.quiet) assert.ok(q.quiet && q.kick < w.kick, id);
    if (on.mag) assert.equal(q.mag, w.mag * 2, id);
    assert.ok(Math.abs(q.dmg / w.dmg - 1.35) < 1e-9, id);
    assert.equal(fair.dmg, w.dmg, id); assert.deepEqual(fair.burn, w.burn, id);
    assert.deepEqual(CS.tuned(id, {}), { ...w }, id);
  }
  const wave = setup({ load: { parts: { rifle: all } } }), duel = setup({ mode: 'duel', load: { parts: { rifle: all } } });
  assert.equal(wave.p.gun.def.dmg, CS.WEAPONS.rifle.dmg * 1.35); assert.equal(duel.p.gun.def.dmg, CS.WEAPONS.rifle.dmg);
  assert.equal(wave.p.gun.mag, 60); assert.ok(wave.p.hush); assert.ok(!setup().p.hush);
});

test('parts: paid for step by step, and only what fits', () => {
  const s = CS.tidySave({ total: { kills: 9000 } }), had = CS.coins(s);
  const step = CS.nextPart(s, 'rifle', 'power');
  assert.deepEqual([step.level, step.price], [1, 500]);
  s.parts = { rifle: { power: 1, scope: 1 } };
  assert.equal(CS.nextPart(s, 'rifle', 'power').price, 1200);
  assert.equal(CS.nextPart(s, 'rifle', 'scope'), null); assert.equal(CS.nextPart(s, 'flame', 'scope'), null);
  /* Two parts are also a mission. */
  assert.equal(CS.coins(s), had - 900 + 50);
  const odd = CS.tidySave({ parts: { rifle: { power: 99, scope: -4, nonsense: 3 }, flame: { scope: 1 }, nogun: { mag: 1 }, pistol: 'x' } });
  assert.deepEqual(odd.parts, { rifle: { power: 3 } });
});

const OLD_DAYS = ['kills25,high25,blast4', 'boxes6,far15,wave6', 'heads10,shotgun40,duels2'];

test('the missions of the day: the same for everybody, three different ones, and they can all be done', () => {
  const known = new Set([...CS.MORE, ...CS.LATER, ...CS.TALLY, ...CS.FRESH, 'kills', 'duels', 'games', 'wave']), seen = new Set(), day = CS.NEW_DAYS - 200, young = CS.PLACES.slice(CS.OLD_PLACES).map((id) => 'on' + id), newest = CS.PLACES.slice(15).map((id) => 'on' + id);
  for (let d = day; d < day + 400; d++) {
    const list = CS.dailies(d);
    assert.equal(new Set(list.map((m) => m.k)).size, 3, 'day ' + d);
    for (const m of list) { assert.ok(known.has(m.k), m.k); assert.ok(m.n > 0 && m.coins > 0 && m.text); assert.ok(!CS.WEAPONS[m.k] || !CS.locked(m.k), m.k + ' is not everybody\'s'); seen.add(m.text); assert.ok((d >= CS.NEW_DAYS || !young.includes(m.k)) && (d >= CS.DAYS_41 || !newest.includes(m.k)), 'a map that was not there yet'); }
    assert.notDeepEqual(list, CS.dailies(d + 1));
  }
  assert.ok(seen.size > 35, seen.size + ' different ones');
  for (const id of CS.PLACES) assert.ok([...seen].some((t) => t.includes(CS.MAPS[id].where)), id);
  /* What version 3.0 gave on these days. Somebody may have done them, so they must never change. */
  assert.deepEqual([20815, 20816, 20817].map((d) => CS.dailies(d).map((m) => m.k + m.n).join()), OLD_DAYS);
});

test('the missions of the day: they pay once, a new day starts at nothing and keeps the coins', () => {
  const day = CS.today(), list = CS.dailies(day);
  let q = CS.dayFor(null, day), news = 0, all = 0;
  for (const m of list) for (let i = 0; i < 2; i++) { const r = CS.countDay(q, m.k, m.n); q = r.daily; news += r.news.length; all += r.all ? 1 : 0; }
  assert.equal(news, 3); assert.equal(all, 1);
  const paid = list.reduce((s, m) => s + m.coins, CS.DAY_BONUS);
  assert.equal(CS.dailyCoins(q), paid);
  const next = CS.dayFor(q, day + 1);
  assert.deepEqual(next, { d: day + 1, p: [0, 0, 0], base: paid }); assert.equal(CS.dailyCoins(next), paid);
  assert.equal(CS.dayFor(next, day), next, 'a clock that goes back changes nothing');
  assert.ok(CS.earnedCoins(CS.tidySave({ daily: q })) >= paid);
});

test('the missions of the day: two phones, a wrong clock and nonsense', () => {
  const day = CS.today(), list = CS.dailies(day), full = (i) => list.map((m, j) => (i === j ? m.n : 0));
  const a = CS.tidySave({ daily: { d: day, p: full(0), base: 100 } }), b = CS.tidySave({ daily: { d: day, p: full(1), base: 40 } }), old = CS.tidySave({ daily: { d: day - 3, p: CS.dailies(day - 3).map((m) => m.n), base: 0 } });
  const m = CS.mergeSaves(a, later(CS.packSave(b)));
  assert.deepEqual(m.daily, { d: day, p: [list[0].n, list[1].n, 0], base: 100 }); assert.deepEqual(m, CS.mergeSaves(b, later(CS.packSave(a))));
  assert.equal(CS.mergeSaves(b, old).daily.base, CS.dailyCoins(old.daily));
  assert.deepEqual(CS.tidySave({ daily: { d: day + 50, p: [0, 0, 0], base: 70 } }).daily, { d: 0, p: [0, 0, 0], base: 70 });
  for (const odd of [null, 4, 'x', { d: 'a', p: 'b', base: -5 }, { d: -1 }]) assert.deepEqual(CS.tidySave({ daily: odd }).daily, { d: 0, p: [0, 0, 0], base: 0 });
});

test('version 2.5 in between: it knows nothing of parts and daily missions, and loses none of it', () => {
  const day = CS.today(), s = CS.tidySave({ total: { kills: 7000, duels: 3, games: 40 }, tally: { heads: 90 }, more: { teams: 6, flags: 11, bossneon: 2, waves: 9 }, own: ['burst'], parts: { rifle: { scope: 1, power: 2 }, uzi: { mag: 1 } }, daily: { d: day, p: [2, 1, 1], base: 480 }, got: ['First Blood', 'Full Day', 'Gunsmith', 'uzi1'], when: 5 });
  /* What it does: words that start with ~ are its own, everything else in the list is kept as it is, and then it adds to its counts. */
  const sent = later(CS.packSave(s)), its = sent.got.filter((g) => g[0] !== '~'), back = CS.tidySave({ ...sent, total: { ...sent.total, kills: 7100 }, got: [...sent.got.filter((g) => g[0] === '~'), ...its] });
  assert.ok(its.every((g) => g.length < 40));
  assert.equal(back.total.kills, 7100);
  for (const k of ['parts', 'daily', 'more', 'own', 'got', 'tally']) assert.deepEqual(back[k], s[k], k);
  /* Two words of one kind, from a phone that was offline: the best of both. */
  const other = later(CS.packSave({ ...s, parts: { rifle: { power: 3 } }, more: { ...s.more, teams: 2, flags: 20 } })), both = CS.tidySave({ ...sent, got: [...sent.got, ...other.got] });
  assert.deepEqual(both.parts, { rifle: { scope: 1, power: 3 }, uzi: { mag: 1 } }); assert.equal(both.more.teams, 6); assert.equal(both.more.flags, 20);
});

test('the ARX is for 500,000 enemies and nothing less', () => {
  const s = CS.tidySave({ total: { kills: 499999 } });
  assert.ok(!CS.earnedGuns(s).includes('arx'));
  s.total.kills++;
  assert.ok(CS.earnedGuns(s).includes('arx'));
  assert.ok(!CS.GOODS.some((g) => g.id === 'arx'), 'not for sale');
});

test('every weapon in the shop has a price, and everything with a price is something', () => {
  for (const id of CS.WEAPON_IDS) assert.equal(Boolean(CS.WEAPONS[id].shop), CS.GOODS.some((g) => g.id === id), id);
  for (const g of CS.GOODS) { assert.ok(g.price > 0 && CS.goodName(g), g.id); assert.ok(CS.KINDS.some(([k]) => k === CS.shelfOf(g.kind)), g.id); }
  /* Older apps know weapons and maps by their number, so the old ones must stay where they were. */
  assert.deepEqual(CS.WEAPON_IDS.slice(0, 15), ['rifle', 'shotgun', 'sniper', 'pistol', 'revolver', 'katana', 'knife', 'grenade', 'medkit', 'rocket', 'uzi', 'crossbow', 'lmg', 'raygun', 'gold']);
  assert.deepEqual(CS.PLACES.slice(0, 3), ['arena', 'station', 'desert']);
});

/* ---------- what the new weapons do ---------- */

const armed = (id, extra) => { const slot = CS.WEAPONS[id].slot; return setup({ load: { [slot]: id, earned: [id], ...extra } }); };
const hold = (s, id) => { s.p.swap(id); s.p.cool = 0; return s.p.gun; };

test('burst rifle: one press is three bullets', () => {
  const s = armed('burst'), g = hold(s, 'burst');
  assert.equal(s.p.fire(rayTo(s.p, 0, 1, -8)), true);
  s.run(0.4);
  assert.equal(g.mag, g.def.mag - 3);
  assert.equal(s.count('shot'), 3);
  s.p.fire(rayTo(s.p, 0, 1, -8)); s.p.swap('pistol'); s.run(0.3);
  assert.equal(g.mag, g.def.mag - 4, 'putting it away stops it');
});

test('minigun: turns first, then fires fast, and slows you down', () => {
  const s = armed('minigun'), g = hold(s, 'minigun'), ray = rayTo(s.p, 0, 1, -8);
  let first = 0;
  for (let t = 0; t < 2; t += DT) { if (s.p.fire(ray) && !first) first = t; s.run(DT); }
  assert.ok(first > 0.5 && first < 0.75, first.toFixed(2) + ' s before the first bullet');
  const shot = g.def.mag - g.mag;
  assert.ok(shot > 26 && shot < 34, shot + ' bullets in the rest of two seconds');
});

test('flamethrower: hurts what is in front, close and in sight, and leaves it burning', () => {
  const s = armed('flame'); hold(s, 'flame');
  const near = put(s.g, 'zombie', 0, -4), far = put(s.g, 'zombie', 0, -12), back = put(s.g, 'zombie', 0, 4);
  s.p.fire(rayTo(s.p, 0, 1, -4));
  assert.ok(near.hp < near.max && near.fire, 'the near one burns');
  assert.equal(far.hp, far.max); assert.equal(back.hp, back.max);
  const hp = near.hp; s.run(1);
  assert.ok(near.hp < hp - 15, 'still burning');
  s.run(4); assert.ok(near.dead || !near.fire, 'and then it goes out');
});

test('rail gun: straight through everybody in line', () => {
  const s = armed('rail'); hold(s, 'rail');
  const row = [-4, -6, -8, -10].map((z) => put(s.g, 'zombie', 0, z));
  s.p.fire(rayTo(s.p, 0, 1, -10));
  assert.ok(row.every((f) => f.dead));
});

test('flare gun: a hit burns, and the next one is always there', () => {
  const s = armed('flare'), g = hold(s, 'flare'), f = put(s.g, 'brute', 0, -7);
  s.p.fire(rayTo(s.p, 0, 1.2, -7)); s.run(0.6);
  assert.ok(f.hp < f.max && f.fire);
  s.run(1.2); assert.equal(g.mag, 1); assert.equal(g.spare, Infinity);
});

test('fire bomb: burns the ground, and whoever walks in', () => {
  const s = armed('firebomb'), f = put(s.g, 'zombie', 0, -6);
  s.p.useKit(rayTo(s.p, 0, 0.5, -6)); s.run(1.6);
  assert.equal(s.g.fires.length, 1);
  assert.ok(f.dead || f.hp < f.max);
  const late = put(s.g, 'brute', s.g.fires[0].x, s.g.fires[0].z); s.run(1);
  assert.ok(late.hp < late.max && late.fire);
  s.run(8); assert.equal(s.g.fires.length, 0);
});

test('freeze bomb: nobody moves or hits for a while, then they do', () => {
  const s = armed('icebomb'), f = put(s.g, 'zombie', 0, -5);
  s.g.addNade([0, 1, -4], [0, 0.1, -5], { mine: true, by: s.p.id, kind: 'ice', dmg: 12, radius: 5 }); s.run(1.4);
  assert.ok(f.ice > 0, 'frozen'); assert.equal(s.count('froze'), 1);
  const x = f.x, z = f.z; s.run(2);
  assert.equal(f.x, x); assert.equal(f.z, z);
  s.run(3); assert.ok(Math.hypot(f.x - x, f.z - z) > 0.5, 'and off it goes again');
});

test('mine: waits for somebody, then goes off once', () => {
  const s = armed('mine'); s.p.yaw = 0;
  assert.equal(s.p.useKit(rayTo(s.p, 0, 0, -5)), true);
  s.run(2); assert.equal(s.g.mines.length, 1, 'your own feet do not set it off');
  const m = s.g.mines[0], f = put(s.g, 'zombie', m.x, m.z - 0.8); s.run(0.2);
  assert.ok(f.dead); assert.equal(s.g.mines.length, 0); assert.equal(s.count('minegone'), 1);
});

test('shield: takes the blows first, and runs out', () => {
  const s = armed('shield'); s.p.useKit(rayTo(s.p, 0, 1, -5));
  s.p.hurt(100, 0, 0); assert.equal(s.p.hp, 100);
  s.p.hurt(50, 0, 0); assert.equal(s.p.hp, 70); assert.equal(s.p.guard, null);
  s.run(1); s.p.useKit(rayTo(s.p, 0, 1, -5)); s.run(15); assert.equal(s.p.guard, null, 'it does not last for ever');
});

test('what you wear helps in waves and does nothing in a duel', () => {
  const gear = ['vest', 'boots', 'belt', 'pouch', 'gloves'], w = setup({ load: { gear } }).p, d = setup({ mode: 'duel', load: { gear } }).p, plain = setup({ mode: 'duel' }).p;
  assert.equal(w.maxHp, 120); assert.equal(w.kit.count, CS.WEAPONS.grenade.count + 1); assert.ok(w.guns[0].spare > CS.WEAPONS.rifle.spare);
  assert.equal(d.maxHp, plain.maxHp); assert.equal(d.kit.count, plain.kit.count); assert.equal(d.mods.speed, plain.mods.speed); assert.equal(d.guns[0].spare, plain.guns[0].spare);
});

test('on the moon you jump higher and land later', () => {
  const top = (world) => { const s = setup({ world, bare: true }); s.p.jump(); let y = 0, t = 0; for (; t < 4; t += DT) { s.run(DT); y = Math.max(y, s.p.y); if (s.p.grounded && t > 0.1) break; } return [y, t]; };
  const [low, short] = top('arena'), [high, long] = top('moon');
  assert.ok(high > low * 1.6 && long > short * 1.6, `${low.toFixed(1)} m and ${high.toFixed(1)} m`);
});

/* ---------- sliding ---------- */

test('a slide only starts while you walk or run', () => {
  const { p, run, count } = setup({ bare: true }), still = { x: 0, y: 0, run: false }, walk = { x: 0, y: 1, run: false };
  run(0.5, still); p.skid(); run(0.5, still);
  assert.equal(count('skid'), 0, 'standing still');
  run(0.5, walk); p.skid(); run(0.1, walk);
  assert.equal(count('skid'), 1);
  assert.ok(p.skidding > 0 && p.eye < 1.2, 'low down');
  p.skid(); run(0.3, walk);
  assert.equal(count('skid'), 1, 'one at a time');
  run(1.5, walk);
  assert.ok(p.skidding <= 0 && Math.abs(p.eye - 1.45) < 0.03, 'up again');
  p.skid(); run(0.1, walk);
  assert.equal(count('skid'), 2);
});

test('a slide is faster than a sprint, goes on without the stick, and a jump ends it', () => {
  const { p, run } = setup({ bare: true }), go = { x: 0, y: 1, run: true }, none = { x: 0, y: 0, run: false };
  p.x = 0; p.z = 15; run(0.6, go);
  let z = p.z; run(0.5, go); const sprint = z - p.z;
  p.skid(); run(DT, go); z = p.z; run(0.5, none);
  assert.ok(z - p.z > sprint * 1.1, `${z - p.z} against ${sprint}`);
  p.jump(); run(0.1, none);
  assert.ok(p.skidding <= 0 && !p.grounded);
});

test('bullets at head height go over somebody who slides', () => {
  const { g } = setup({ mode: 'duel', bare: true }), f = put(g, 'human', 0, 0, { id: 'rival', remote: true });
  Object.assign(f, { x: 0, y: 0, z: 0, up: 0, yaw: 0, low: 0 });
  const over = (y) => Boolean(g.hitFoe(f, [0, y, 8], [0, 0, -1], 30));
  assert.ok(over(1.64) && over(1.2) && over(0.5));
  f.low = 1;
  assert.ok(!over(1.64) && !over(1.35) && over(0.95) && over(0.5));
  for (const z of g.zones(f)) assert.ok(z.a.concat(z.b).every(Number.isFinite));
});

/* ---------- aiming ---------- */

test('every gun can be aimed, blades cannot, and it comes back after a reload', () => {
  for (const id of CS.CYCLE) assert.equal(Boolean(CS.WEAPONS[id].zoom), !(CS.WEAPONS[id].reach || CS.WEAPONS[id].comes), id);
  const { p, run } = setup();
  assert.ok(p.aim(true)); run(0.1);
  assert.ok(p.scoped);
  p.gun.mag = 3; p.reload(); run(0.1);
  assert.ok(!p.scoped, 'not while reloading');
  run(p.reloadFor + 0.2);
  assert.ok(p.scoped, 'back again');
  p.equip(2);
  assert.ok(!p.scoped && !p.aim(true));
});

test('aiming makes a gun more exact and you slower', () => {
  const far = (on) => { const { p, run } = setup(); p.z = 15; if (on) p.aim(true); run(1, { x: 0, y: 1, run: true }); return 15 - p.z; };
  assert.ok(far(true) < far(false) * 0.6);
  const wide = (on) => { const { p, log } = setup({ seed: 3 }); let most = 0; if (on) p.aim(true); for (let i = 0; i < 24; i++) { p.cool = 0; p.bloom = 0; p.fire(level(p), 0); const d = log.filter((e) => e[0] === 'shot').at(-1)[1].lines[0].end; most = Math.max(most, Math.abs(d[0] / d[2])); } return most; };
  assert.ok(wide(true) < wide(false) * 0.7, `${wide(true)} against ${wide(false)}`);
});

test('the white mark is where the throw really lands', () => {
  for (const id of ['grenade', 'icebomb', 'firebomb']) for (const pitch of [-0.5, -0.2, 0, 0.2]) {
    const { g, p, run } = setup({ load: { utility: 'grenade' }, world: 'arena', bare: false });
    p.kit = { id, def: CS.WEAPONS[id], count: 3 }; p.x = 0; p.z = 9; p.pitch = pitch;
    const c = Math.cos(pitch), ray = { o: [p.x, p.eye, p.z], d: [0, Math.sin(pitch), -c] }, see = p.preview(ray), ends = [];
    assert.ok(p.useKit(ray));
    const n = g.nades[0];
    for (let i = 0; i < 120 && n.fuse > 0; i++) { const near = Math.hypot(n.x - see.at[0], n.z - see.at[2]); ends.push(near); run(DT); }
    assert.ok(Math.min(...ends) < 0.3, `${id} ${pitch}: ${Math.min(...ends)}`);
    assert.ok(Math.hypot(n.x - see.at[0], n.z - see.at[2]) < 1.6, `${id} ${pitch} went off ${Math.hypot(n.x - see.at[0], n.z - see.at[2])} away`);
    assert.ok(see.path.length > 5 && Math.hypot(see.path[0][0] - n.x, 0) < 5);
  }
});

test('the Android app can open every kind of file the game uses, and every map has a picture', () => {
  const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
  const java = fs.readFileSync(path.join(root, 'android/app/src/main/java/app/camerashooter/Files.java'), 'utf8');
  const known = [...java.matchAll(/TYPES\.put\("(\w+)"/g)].map((m) => m[1]);
  /* These belong to the website alone. */
  const site = ['sw.js', 'manifest.webmanifest'];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(path.join(root, 'web'))) if (!site.includes(path.basename(f)) && !path.basename(f).startsWith('.')) assert.ok(known.includes(path.extname(f).slice(1)), `the Android app does not know ${path.basename(f)}`);
  for (const id of CS.PLACES) assert.ok(fs.existsSync(path.join(root, `web/maps/${id}.jpg`)), `no picture of ${id}`);
});

test('a computer mouse can shoot while the right button is held to aim', () => {
  /* This file expects a browser, but only looks at it when a game starts. */
  globalThis.window = globalThis;
  try { require('../web/js/input.js'); } finally { delete globalThis.window; }
  const did = [], me = Object.assign(Object.create(CS.Input.prototype), { app: { playing: true, act: (...a) => did.push(a.join(' ')) }, set: { aimTap: false }, clicks: 0, locked: true, firing: false });
  /* What a browser sends: only the first press is a pointerdown and only the last release a pointerup. */
  const send = (type, button, buttons) => { me.mouse({ type, button, buttons }); return `${me.firing ? 'fires' : 'quiet'} ${me.squint ? 'aims' : 'hip'}`; };
  assert.equal(send('pointerdown', 2, 2), 'quiet aims');
  assert.equal(send('pointermove', -1, 2), 'quiet aims');
  assert.equal(send('pointermove', 0, 3), 'fires aims');
  assert.equal(send('pointermove', -1, 3), 'fires aims');
  assert.equal(send('pointermove', 0, 2), 'quiet aims');
  assert.equal(send('pointermove', 0, 3), 'fires aims');
  assert.equal(send('pointermove', 2, 1), 'fires hip');
  assert.equal(send('pointerup', 0, 0), 'quiet hip');
  assert.deepEqual(did, ['scope true', 'trigger', 'trigger', 'scope false']);
  /* In a menu a press does nothing, and moving on with it into the game does not fire either. */
  me.app.playing = false; assert.equal(send('pointerdown', 0, 1), 'quiet hip');
  me.app.playing = true; assert.equal(send('pointermove', -1, 1), 'quiet hip');
});

/* A boss about to do its own move, a little way off. */
function bossOn(world, z = -9) {
  const s = setup({ world, level: 1 });
  s.g.world = world;
  s.g.clock = 1e9;
  s.g.rand = () => 0.5;
  s.p.maxHp = s.p.hp = 1e5;
  s.p.x = s.p.z = s.p.y = 0;
  s.boss = put(s.g, 'boss', 0, z, { yaw: 0 });
  s.boss.next = 1e9;
  s.boss.n = 1;
  s.g.setState(s.boss, 'throw');
  s.hurt = () => 1e5 - s.p.hp;
  s.has = (t) => s.log.filter((e) => e[0] === t).map((e) => e[1]);
  return s;
}

test('every map has a boss of its own, with its own move', () => {
  const tricks = CS.PLACES.map((w) => CS.bossOf(w).trick), names = CS.PLACES.map((w) => CS.bossOf(w).name);
  assert.equal(new Set(names).size, CS.PLACES.length);
  assert.equal(new Set(tricks).size, CS.PLACES.length);
  for (const t of tricks) assert.ok(CS.TRICKS[t], t);
  for (const w of CS.PLACES) assert.ok(CS.ENEMIES[CS.bossOf(w).minions], w);
  assert.equal(CS.bossOf('camera').name, CS.bossOf('arena').name);
  /* Every third move is a roar, one is its own and one is a rock. */
  const { g } = setup({ world: 'desert' });
  g.world = 'desert';
  assert.deepEqual([1, 2, 4, 5].map((n) => g.trickOf({ n })), ['curse', 'rocks', 'curse', 'rocks']);
});

test('the Yeti throws three snowballs that slow you down for a moment', () => {
  const s = bossOn('station');
  s.run(1.2);
  assert.deepEqual(s.has('bolt').map((e) => e.bolt.kind), ['snow', 'snow', 'snow']);
  s.run(1.4);
  assert.ok(s.hurt() > 0 && s.hurt() < 60, 'hurt ' + s.hurt());
  assert.ok(s.p.chill > 0);
  assert.equal(s.count('chilled'), 1);
  const walk = (p, run) => { const z = p.z; run(0.5, { x: 0, y: 1 }); return Math.abs(p.z - z); };
  const slow = walk(s.p, s.run);
  s.run(3);
  assert.equal(s.p.chill, 0);
  assert.ok(slow < walk(s.p, s.run) * 0.7);
});

test('the Mummy King sends a fan of five you can step out of', () => {
  const s = bossOn('desert');
  s.run(1.1);
  assert.equal(s.has('bolt').length, 5);
  s.run(2.5);
  const still = s.hurt();
  assert.ok(still >= 10 && still <= 16, 'one of the five hits: ' + still);
  const t = bossOn('desert');
  t.run(1.1);
  t.p.x += 0.95;
  t.run(2.5);
  assert.equal(t.hurt(), 0, 'between two of them you are safe');
});

test('the Mega Robot sweeps with its laser, and cover stops it', () => {
  const s = bossOn('neon');
  s.run(3.2);
  assert.ok(s.has('bolt').length >= 8 && s.has('bolt').every((e) => e.bolt.kind === 'laser'));
  assert.ok(s.hurt() >= 40 && s.hurt() <= 90, 'hurt ' + s.hurt());
  const t = bossOn('neon');
  t.g.solids = CS.makeSolids([{ kind: 'container', x: 0, z: -3, rot: 0 }]);
  t.run(3.2);
  assert.equal(t.hurt(), 0);
});

test('the Moon Beast leaps at you, and running away saves you', () => {
  const s = bossOn('moon', -10);
  let top = 0;
  s.run(1.7, undefined, () => { top = Math.max(top, s.boss.y); });
  assert.ok(top > 3, 'it goes up ' + top);
  assert.ok(Math.hypot(s.boss.x - s.p.x, s.boss.z - s.p.z) < 3.2, 'it lands by you');
  assert.ok(s.hurt() > 10, 'hurt ' + s.hurt());
  s.run(0.2);
  assert.ok(Math.abs(s.boss.y) < 0.1);
  const t = bossOn('moon', -10);
  t.p.yaw = Math.PI;
  t.run(0.7);
  t.run(1.2, { x: 0, y: 1, run: true });
  assert.equal(t.hurt(), 0);
});

test('Captain Bones throws three bombs: one at you, one on each side', () => {
  const s = bossOn('ship');
  s.run(3);
  assert.deepEqual(s.has('bolt').map((e) => e.bolt.kind), ['bomb', 'bomb', 'bomb']);
  assert.equal(s.count('boltend'), 3);
  assert.ok(s.hurt() > 10 && s.hurt() < 60, 'hurt ' + s.hurt());
  /* Walk away as soon as you see them and nothing happens. */
  const t = bossOn('ship');
  t.p.yaw = Math.PI;
  t.run(1);
  t.run(2, { x: 0, y: 1, run: true });
  assert.equal(t.hurt(), 0);
});

test('Giggles throws five pies, and one in the face covers your screen', () => {
  const s = bossOn('park');
  s.run(3);
  assert.deepEqual(s.has('bolt').map((e) => e.bolt.kind), Array(5).fill('pie'));
  assert.ok(s.count('creamed') >= 1, 'cream');
  assert.ok(s.hurt() >= 5 && s.hurt() <= 30, 'hurt ' + s.hurt());
});

test('the Lava Lord lets it rain rocks, and running gets you out from under them', () => {
  const s = bossOn('volcano');
  s.run(4.5);
  assert.ok(s.has('bolt').length >= 6 && s.has('bolt').every((e) => e.bolt.kind === 'meteor'), s.has('bolt').length + ' rocks');
  assert.ok(s.hurt() > 20, 'hurt ' + s.hurt());
  assert.equal(s.count('bolt'), s.count('boltend'));
});

test('the Dark Knight charges: step aside, and a wall leaves him dizzy', () => {
  const s = bossOn('castle');
  s.run(2.4);
  assert.equal(s.hurt(), Math.max(1, Math.round(CS.TRICKS.charge.dmg * CS.LEVELS[1].dmg)), 'once, not every step');
  const t = bossOn('castle');
  t.run(1.02);
  t.p.x = 3.4;
  t.run(0.9);
  assert.equal(t.hurt(), 0, 'he runs straight past');
  assert.equal(t.count('charge'), 1);
  const u = bossOn('castle');
  u.g.solids = CS.makeSolids([{ kind: 'container', x: 0, z: -2.5, rot: Math.PI / 2 }]);
  u.run(1.9);
  assert.equal(u.count('crash'), 1);
  assert.equal(u.boss.state, 'stun');
  assert.equal(u.hurt(), 0);
});

test('the Gummy King rolls five balls that hop: jump over them or stand between them', () => {
  const s = bossOn('candy');
  s.run(4.5);
  assert.deepEqual(s.has('bolt').map((e) => e.bolt.kind), Array(5).fill('gum'));
  assert.ok(s.count('gumhop') >= 5, s.count('gumhop') + ' hops');
  assert.ok(s.hurt() > 10 && s.hurt() < 40, 'hurt ' + s.hurt());
  const t = bossOn('candy');
  t.run(1.1);
  t.p.x += 1;
  t.run(3.4);
  assert.equal(t.hurt(), 0, 'between two of them you are safe');
});

test('lava burns while you stand in it, not in the air above it, and nobody hides in it', () => {
  const s = setup({ mode: 'survival', world: 'volcano' }), [x, z, r] = CS.MAPS.volcano.burns[0];
  s.g.hold = true; s.g.clock = 1e9;
  s.p.hp = s.p.maxHp = 1e4;
  Object.assign(s.p, { x, z, y: 0 });
  s.run(2.05);
  const lost = 1e4 - s.p.hp;
  assert.ok(lost >= 14 && lost <= 40, 'lost ' + lost);
  assert.ok(s.log.some((e) => e[0] === 'scorched'));
  Object.assign(s.p, { x: x + r + 1, z });
  const hp = s.p.hp;
  s.run(1);
  assert.ok(s.p.hp >= hp, 'beside it you are fine');
  for (const id of CS.PLACES) for (const [bx, bz, br] of CS.MAPS[id].burns || []) assert.ok(Math.hypot(bx - CS.MAPS[id].start.x, bz - CS.MAPS[id].start.z) > br + 2, 'not where you start');
});

test('the Stone Guardian shakes the ground: jump over the ring', () => {
  const s = bossOn('jungle');
  s.run(2.4);
  assert.equal(s.hurt(), Math.max(1, Math.round(CS.TRICKS.quake.dmg * CS.LEVELS[1].dmg)), 'once, not every step');
  const t = bossOn('jungle');
  t.run(2.4, undefined, () => { const o = t.g.rings[0]; if (o && o.r > 7 && t.p.grounded && !t.p.up) { t.p.jump(); t.p.up = true; } });
  assert.equal(t.hurt(), 0);
  assert.equal(t.g.rings.length, 1);
  t.run(1);
  assert.equal(t.g.rings.length, 0);
});

test('a phone that does not run the enemies feels the same leap and the same ring', () => {
  for (const world of ['moon', 'jungle']) {
    const s = bossOn(world, -2.5);
    s.g.host = false;
    s.boss.tx = s.boss.x; s.boss.tz = s.boss.z; s.boss.tyaw = 0; s.boss.tup = 0;
    s.run(2.5);
    assert.ok(s.hurt() > 0, world);
    assert.equal(s.has('bolt').length, 0);
  }
});

test('keys: one key does one thing, and odd saves fall back', () => {
  const plain = CS.plainKeys();
  assert.equal(new Set(Object.values(plain).map((k) => k[0]).filter(Boolean)).size, Object.values(plain).filter((k) => k[0]).length);
  assert.deepEqual(CS.readKeys(undefined), plain);
  /* The slide key somebody chose before there were others. */
  assert.deepEqual(CS.readKeys(undefined, ['KeyV', 'V']).slide, ['KeyV', 'V']);
  assert.deepEqual(CS.readKeys(undefined, ['F5', 'F5']).slide, ['KeyC', 'C']);
  assert.deepEqual(CS.readKeys({ jump: ['KeyL', 'L'], run: 7, kit: ['ControlLeft', 'x'], odd: ['KeyZ', 'Z'] }), { ...plain, jump: ['KeyL', 'L'] });
  assert.deepEqual(CS.readKeys({ jump: ['KeyE', 'E'] }), plain, 'two things on one key');
  /* Taking a key from something else swaps the two. */
  const one = CS.setKey(plain, 'slide', 'KeyE', 'E');
  assert.equal(one.had, 'browse');
  assert.deepEqual([one.keys.slide, one.keys.browse], [['KeyE', 'E'], ['KeyC', 'C']]);
  const two = CS.setKey(one.keys, 'aim', 'KeyR', 'R');
  assert.deepEqual([two.keys.aim, two.keys.reload], [['KeyR', 'R'], ['', '']]);
  assert.deepEqual(CS.readKeys(JSON.parse(JSON.stringify(two.keys))), two.keys);
  assert.equal(CS.actionOf(plain, 'KeyW'), 'forward');
  assert.equal(CS.actionOf(plain, 'ArrowUp'), 'forward');
  assert.equal(CS.actionOf(CS.setKey(plain, 'jump', 'ArrowUp', 'Up').keys, 'ArrowUp'), 'jump');
  assert.equal(CS.actionOf(plain, 'Digit4'), 'kit');
  assert.equal(CS.actionOf(plain, 'Escape'), 'pause');
  assert.equal(CS.actionOf(plain, 'KeyZ'), '');
  for (const code of ['Escape', 'F1', 'ControlLeft', 'AltLeft', 'MetaLeft']) assert.ok(CS.keyProblem(code), code);
  for (const code of ['Space', 'ShiftLeft', 'KeyZ', 'Tab', 'ArrowUp', 'Numpad5']) assert.equal(CS.keyProblem(code), '', code);
});

test('buttons: places are kept for each way up, and odd ones are dropped', () => {
  const kept = { wide: { fire: [0.9, 0.8, 1.2], jump: [2, 0.5, 1], kit: 'x', nope: [0, 0, 1], run: [0.5, 0.5, 9] }, tall: null };
  assert.deepEqual(CS.readSpots(kept), { wide: { fire: [0.9, 0.8, 1.2], run: [0.5, 0.5, 1] }, tall: {} });
  assert.deepEqual(CS.readSpots(undefined), { wide: {}, tall: {} });
  const flip = CS.flipSpots(CS.readSpots(kept));
  assert.ok(Math.abs(flip.wide.fire[0] - 0.1) < 1e-9);
  for (const id of CS.SPOTS) assert.ok(CS.SPOT_NAMES[id], id);
});

test('a controller: read safely, with a dead middle', () => {
  const pad = (o) => ({ getGamepads: () => [null, { connected: true, mapping: 'standard', id: 'Pad', axes: [0.05, -1, NaN, 3], buttons: [{ pressed: true, value: 1 }, { pressed: false, value: 0.5 }, { pressed: false, value: 0.1 }], ...o }] });
  const g = CS.readPad(pad());
  assert.deepEqual(g.axes, [0.05, -1, 0, 1]);
  assert.deepEqual(g.buttons.slice(0, 4), [true, true, false, false]);
  assert.equal(g.buttons.length, 16);
  assert.equal(CS.readPad({ getGamepads: () => { throw new Error('not here'); } }), null);
  assert.equal(CS.readPad({ getGamepads: () => [null, null] }), null);
  assert.equal(CS.readPad({}), null);
  assert.deepEqual(CS.thumb(0.1, 0.1), [0, 0]);
  assert.deepEqual(CS.thumb(0, 1).map((v) => +v.toFixed(3)), [0, 1]);
  assert.equal(CS.padName('jump', 'Xbox 360 Controller'), 'A');
  assert.equal(CS.padName('jump', 'Wireless Controller (Vendor: 054c Product: 0ce6)'), 'Cross');
});

test('on a touchpad a right click can switch the aim on and off instead', () => {
  const me = Object.assign(Object.create(CS.Input.prototype), { set: { aimTap: true }, clicks: 0, locked: true, firing: false });
  me.app = { playing: true, me: { wants: false }, act: (name, v) => { if (name === 'scope') me.app.me.wants = v; } };
  const send = (type, button, buttons) => { me.mouse({ type, button, buttons }); return `${me.firing ? 'fires' : 'quiet'} ${me.app.me.wants ? 'aims' : 'hip'}`; };
  assert.equal(send('pointerdown', 2, 2), 'quiet aims');
  assert.equal(send('pointerup', 2, 0), 'quiet aims');
  assert.equal(send('pointerdown', 0, 1), 'fires aims');
  assert.equal(send('pointerup', 0, 0), 'quiet aims');
  assert.equal(send('pointerdown', 2, 2), 'quiet hip');
  assert.equal(send('pointerup', 2, 0), 'quiet hip');
});

test('a gun from an admin is yours without coins, and goes when it is taken back', () => {
  const before = CS.tidySave({ total: { kills: 400 }, own: ['bat'] }), coins = CS.coins(before);
  const now = CS.tidySave({ ...before, given: ['rail', 'arx', 'rifle', 'nonsense', 'rail'], loadout: { primary: 'arx' } });
  assert.deepEqual([...now.given].sort(), ['arx', 'rail']);
  assert.ok(['rail', 'arx', 'bat'].every((id) => CS.openGuns(now).includes(id)));
  assert.equal(CS.openGuns(now).length, 3);
  assert.equal(now.loadout.primary, 'arx'); assert.equal(CS.coins(now), coins); assert.deepEqual(now.got, before.got);
  /* The account does not carry them along, but it does keep that you chose one. */
  const far = JSON.parse(JSON.stringify(CS.packSave({ ...now, when: 50 })));
  assert.equal(far.given, undefined); assert.ok(JSON.stringify(far).length < 3000);
  assert.equal(CS.mergeSaves({ given: ['arx'] }, far).loadout.primary, 'arx');
  const gone = CS.mergeSaves({ given: [] }, far); assert.notEqual(gone.loadout.primary, 'arx'); assert.deepEqual(gone.given, []); assert.deepEqual(gone.own, ['bat']);
  assert.deepEqual(CS.tidySave({ given: 'arx' }).given, []);
});

test('daggers: a second jump in mid air, and again after you land', () => {
  const lift = (load, presses, map) => {
    const { p, g } = setup({ load: { ...load, earned: ['daggers'] }, map });
    g.foes = []; let top = 0, jumps = 0; g.on((t) => { if (t === 'jump') jumps++; });
    for (let i = 0; i < 150; i++) { if (presses.includes(i)) p.jump(); p.step(1 / 60, { x: 0, y: 0 }); top = Math.max(top, p.y); }
    return { top, jumps, p };
  };
  const none = lift({ melee: 'katana' }, [5, 30]), once = lift({ melee: 'daggers' }, [5]), twice = lift({ melee: 'daggers' }, [5, 30]), thrice = lift({ melee: 'daggers' }, [5, 25, 45]);
  assert.equal(none.jumps, 1); assert.equal(once.jumps, 1); assert.equal(twice.jumps, 2); assert.equal(thrice.jumps, 2);
  assert.ok(Math.abs(once.top - none.top) < 0.01); assert.ok(twice.top > once.top * 1.7 && twice.top < once.top * 2.1, `${once.top} ${twice.top}`);
  assert.ok(twice.p.grounded && twice.p.y === 0 && twice.p.hopped === 0);
  /* After landing it works again, also with a gun in your hands, and a press just before you land is a normal jump. */
  const { p, g } = setup({ load: { melee: 'daggers', earned: ['daggers'] } }), log = [];
  g.on((t, d) => { if (t === 'jump') log.push(d.again ? 'air' : 'ground'); });
  const run = (n) => { for (let i = 0; i < n; i++) p.step(1 / 60, { x: 0, y: 0 }); };
  assert.equal(p.slot, 0);
  for (let i = 0; i < 2; i++) { p.jump(); run(20); p.jump(); run(110); }
  assert.deepEqual(log, ['ground', 'air', 'ground', 'air']);
  p.jump(); run(1); while (!(p.vy < 0 && p.y < 0.3)) run(1);
  p.jump(); run(12); assert.deepEqual(log.slice(4), ['ground', 'ground']);
  /* Another blade: no more second jump. */
  run(120); p.swap('katana'); assert.equal(p.hops, 0); p.swap('daggers'); assert.equal(p.hops, 1);
});

test('daggers are earned with three missions, and old accounts keep every coin', () => {
  const save = CS.tidySave({ total: { kills: 200 }, tally: { blades: 40 }, more: { jumps: 149, air: 10 } });
  assert.deepEqual(CS.progressOf('daggers', save).map((m) => m.done), [false, true, true]); assert.ok(!CS.openGuns(save).includes('daggers'));
  const now = CS.tidySave({ ...save, more: { ...save.more, jumps: 150, daggers: 7 }, loadout: { melee: 'daggers' } });
  assert.ok(CS.openGuns(now).includes('daggers')); assert.equal(now.loadout.melee, 'daggers');
  const back = CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(now)))); assert.equal(back.more.daggers, 7); assert.equal(back.loadout.melee, 'daggers');
  assert.equal(CS.WEAPON_IDS.indexOf('daggers'), 31, 'at the end, so older apps still understand the others');
});

test('double jumps never carry you out of a map or leave you stuck', () => {
  for (const world of CS.PLACES) {
    const g = new CS.Game({ world, mode: 'survival', seed: 4 }), p = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'daggers', utility: 'grenade', earned: ['daggers'] }), r = CS.random(9), edge = g.half || CS.MAPS[world].half || 40;
    g.players.push(p); g.clock = 1e9;
    let high = 0, moved = 0, spots = new Set();
    for (let i = 0; i < 60 * 90; i++) {
      if (i % 50 === 0) p.yaw = r() * 6.28;
      if (i % 9 === 0 && r() < 0.6) p.jump();
      const x = p.x, z = p.z;
      p.step(1 / 60, { x: 0, y: 1, run: true });
      moved += Math.hypot(p.x - x, p.z - z); high = Math.max(high, p.y); spots.add(Math.round(p.x) + ',' + Math.round(p.z));
      assert.ok(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.x) <= edge && Math.abs(p.z) <= edge && p.y >= 0, world);
    }
    assert.ok(high > 1.9 && high < 14, `${world}: up to ${high.toFixed(1)} m`); assert.ok(moved > 150 && spots.size > 90, `${world} ${moved.toFixed(0)} m, ${spots.size} places`);
    for (let i = 0; i < 600; i++) p.step(1 / 60, { x: 0, y: 0 });
    assert.ok(p.grounded, world + ': stands still again');
  }
});
