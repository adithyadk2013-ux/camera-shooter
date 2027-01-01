/* Walls that break: a hole in a wall, on every map, and the same one on every phone. Run with: node --test test/breach.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS, room, still } = require('./room.js');
const DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }, Q = CS.CRACK;

/* A battle in which nothing comes by itself. */
function alone({ world = 'arena', mode = 'survival', play = '', kind, guest = false } = {}) {
  const g = new CS.Game({ world, mode, play, kind, size: 2, seed: 4, level: 1 }), log = [], me = new CS.Player(g, LOAD, 'me', 'me');
  g.on((t, d) => log.push([t, d])); g.players.push(me); if (mode === 'team') g.sitDown(0); g.clock = 1e9; g.host = !guest;
  const run = (sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { me.step(DT, { x: 0, y: 0 }); g.step(DT); if (each) each(); } };
  return { g, me, log, run, count: (t, f = () => true) => log.filter((e) => e[0] === t && f(e[1])).length };
}
/* Two spots in front of a wall and behind it. */
const sides = (s, far = 1.1) => { const a = s.crack.side ? [s.c, -s.s] : [s.s, s.c]; return [1, -1].map((q) => [s.x + a[0] * far * q, s.z + a[1] * far * q]); };
const bang = (g, s, more = {}) => { const [[x, z]] = sides(s, 0.7); g.blast(x, 0.3, z, 4, 90, { by: 'me', weapon: 'grenade', ...more }); };
const gap = (s, x, z) => { const dx = x - s.x, dz = z - s.z; return s.round ? Math.hypot(dx, dz) - s.round : Math.hypot(Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.hw), Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.hd)); };

for (const id of CS.PLACES) test(`${id}: walls to break, in nobody's way, and with a hole you can walk, see and shoot through`, () => {
  const { g, me } = alone({ world: id }), list = g.cracks, free = list.filter((s) => s.kind === 'weakwall'), n = g.grid.n;
  const hut = list.length - free.length; assert.ok(hut <= 3 && (hut >= 1 || id === 'jungle'), `${hut} walls of the hut`); /* In the jungle it stands between a shrine and a big tree. */ assert.equal(g.solids.filter((s) => s.whole).length, 3 - hut); assert.ok(free.length >= 2); assert.ok(list.length <= 14, 'they fit in the number the host sends');
  const flood = (x, z) => { const far = g.grid.flood(x, z, new Uint16Array(n * n)); return (a, b) => far[g.grid.at(b) * n + g.grid.at(a)]; };
  for (const s of free) {
    for (const o of g.solids) if (o.kind !== 'weakwall' && o.y0 < 2.5) for (let u = -1.7; u <= 1.7; u += 0.17) for (const v of [-0.17, 0.17]) assert.ok(gap(o, s.x + u * s.c + v * s.s, s.z - u * s.s + v * s.c) > 0.04, `it stands in a ${o.kind}`);
    for (const q of g.traps) { for (let u = -1.7; u <= 1.7; u += 0.17) assert.ok(!CS.onTrap(q, s.x + u * s.c, s.z - u * s.s, 0.5), 'on a trap'); assert.ok(gap(s, q.sx, q.sz) > 1.2); }
    for (const p of CS.MAPS[id].props) if (['booster', 'lift'].includes(p.kind)) assert.ok(gap(s, p.x, p.z) > 1.6, p.kind);
    for (const p of CS.DUEL_SPOTS) assert.ok(gap(s, p.x, p.z) > 1.5); const { door } = CS.SECRETS[id]; assert.ok(gap(s, door[0], door[1]) > 1.5);
  }
  for (const s of list) {
    const [a, b] = sides(s, s.kind === 'hut' ? 0.9 : 1.1); assert.ok(g.grid.open(...a) && g.grid.open(...b), 'there is room on both sides');
    const before = flood(...a)(...b); assert.ok(before < 65535, 'there is another way round'); assert.ok(before > 80, 'the wall is in the way');
    assert.equal(g.clear(a[0], 1.4, a[1], b[0], 1.4, b[1]), false);
    assert.equal(g.breach(s, { mine: true }), true); assert.equal(g.breach(s), false, 'only once');
    const after = flood(...a)(...b); assert.ok(after <= 60, `a short cut: ${after}`); assert.ok(g.clear(a[0], 1.4, a[1], b[0], 1.4, b[1]), 'you see through it');
    /* Walk through. */
    const dx = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]), past = (off) => (off ? Math.abs((me.x - s.x) * dz - (me.z - s.z) * dx) : (me.x - s.x) * dx + (me.z - s.z) * dz);
    Object.assign(me, { x: a[0], z: a[1], y: 0, vx: 0, vz: 0, hp: 100 }); me.yaw = Math.atan2(a[0] - b[0], a[1] - b[1]); for (let i = 0; i < 60; i++) { me.step(DT, { x: 0, y: 1 }); g.step(DT); if (past() > 0.6) break; } assert.ok(past() > 0.6 && past(1) < 0.8, `you walk through: ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`);
    Object.assign(me, { x: g.start.x, z: g.start.z }); assert.equal(g.wall(s), true); assert.equal(g.clear(a[0], 1.4, a[1], b[0], 1.4, b[1]), false); assert.equal(flood(...a)(...b), before);
  }
});

test('a bomb close by breaks it, one far away does not, and bullets never do', () => {
  const b = alone(), { g, me } = b, [s] = g.cracks; Object.assign(me, { x: 13, z: -13 });
  const [[x, z]] = sides(s, 3.4); g.blast(x, 0.3, z, 4, 90, { by: 'me', weapon: 'grenade' }); assert.equal(s.gone, false, 'too far');
  g.blast(s.x, 0.3, s.z, 4, 90, null); assert.equal(s.gone, false, 'the phone of whoever threw it says so, not this one');
  bang(g, s); assert.equal(s.gone, true); assert.equal(b.count('breach', (d) => d.mine && d.tell && d.solid === s), 1); bang(g, s); assert.equal(b.count('breach', (d) => d.solid === s), 1);
  const c = alone({ world: 'castle' }), w = c.g.cracks.find((q) => q.kind === 'weakwall'), [[px, pz]] = sides(w, 2); Object.assign(c.me, { x: px, z: pz, y: 0, yaw: Math.atan2(px - w.x, pz - w.z), pitch: 0 });
  for (let i = 0; i < 60; i++) { c.me.fire({ o: [px, 1.5, pz], d: [-Math.sin(c.me.yaw), -0.05, -Math.cos(c.me.yaw)] }, 1); c.g.step(DT); } assert.equal(w.gone, false);
});

test('a wave later the wall stands again, but never around somebody in the hole', () => {
  const b = alone(), { g, me } = b, s = g.cracks.find((q) => q.kind === 'weakwall'); g.breach(s); b.run(3); assert.equal(s.gone, true, 'it stays open as long as the wave goes on');
  Object.assign(me, { x: s.x, z: s.z, y: 0 }); g.restoreBarrels(); b.run(1.5, () => Object.assign(me, { x: s.x, z: s.z })); assert.equal(s.gone, true, 'you stand in it');
  Object.assign(me, { x: 0, z: 7 }); b.run(1.2); assert.equal(s.gone, false); assert.equal(b.count('walled'), 1); assert.ok(s.crack.bits.every((q) => q.gone));
  const t = alone({ mode: 'team', kind: 'fight' }), w = t.g.cracks[0]; t.g.thinkSeat = () => {}; t.g.breach(w); t.run(Q.back - 2); assert.equal(w.gone, true); t.run(4); assert.equal(w.gone, false, 'in a battle it is back after a while');
});

test('a brute that runs into it goes through, and it does not count for you', () => {
  const b = alone({ world: 'castle' }), { g } = b, s = g.cracks.find((q) => q.kind === 'weakwall'), [[x, z]] = sides(s, 0.6), f = { x, z, up: 0, yaw: Math.atan2(s.x - x, s.z - z) };
  g.emit('crash', { foe: { ...f, yaw: f.yaw + Math.PI, x: x + (x - s.x) * 3, z: z + (z - s.z) * 3 } }); assert.equal(s.gone, false);
  g.emit('crash', { foe: f }); assert.equal(s.gone, true); assert.equal(b.count('breach', (d) => !d.mine && d.tell), 1);
  const c = alone({ world: 'castle', guest: true }), w = c.g.cracks.find((q) => q.kind === 'weakwall'); c.g.emit('crash', { foe: f }); assert.equal(w.gone, false, 'a guest waits for the word of the host');
});

test('which walls are open fits in a number, next to the red barrels', () => {
  const { g } = alone(), list = g.cracks; g.breach(list[1]); g.breach(list[list.length - 1]); const m = g.holesNow(); assert.ok(m < 1 << 30 && m > 0); assert.equal(m & 0xffff, 0, 'the first sixteen belong to the barrels');
  for (const id of CS.PLACES) assert.ok(new CS.Game({ world: id, mode: 'survival', seed: 1 }).solids.filter((s) => s.blast).length <= Q.first, id);
  const o = alone({ guest: true }).g; o.holesAre(m, () => true); assert.deepEqual(o.cracks.map((s) => s.gone), list.map((s) => s.gone)); o.holesAre(0, () => true); assert.ok(o.cracks.every((s) => !s.gone));
  o.breach(o.cracks[0]); o.holesAre(0, (s) => s !== o.cracks[0]); assert.equal(o.cracks[0].gone, true, 'this phone knows better for a moment');
});

/* ---------- online ---------- */
test('online: the same hole on every phone, in a battle', () => {
  const hub = room(), a = hub.phone('a'), b = hub.phone('b'); hub.run(0.5); a.app.open(); hub.run(1.5); assert.equal(b.app.joinBattle(1), 'in'); still(a, b); hub.run(1);
  const s = a.g.cracks[0], t = b.g.cracks[0]; assert.equal(s.id, t.id); const seen = []; b.g.on((k, d) => { if (k === 'breach') seen.push(d); });
  bang(a.g, s, { by: a.me.id }); assert.equal(s.gone, true); hub.run(0.5); assert.equal(t.gone, true, 'the other phone heard it'); assert.equal(seen.filter((d) => d.solid === t).length, 1); assert.ok(seen.every((d) => !d.mine), 'it counts for the one who did it');
  hub.run(Q.back + 2); assert.equal(s.gone, false); assert.equal(t.gone, false);
});
