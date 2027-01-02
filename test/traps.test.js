/* What came with version 4.1: traps you can switch on, and the five new bosses with a trick of their own. Run with: node --test test/traps.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS, room, still } = require('./room.js');
const DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }, Q = CS.TRAP, NEW = ['bedroom', 'train', 'hospital', 'stadium', 'islands'];

/* A wave game in which nothing comes by itself. */
function alone({ world = 'arena', play = '', mode = 'survival', kind, guest = false, load = LOAD } = {}) {
  const g = new CS.Game({ world, mode, play, kind, size: 2, seed: 4, level: 1 }), log = [], me = new CS.Player(g, load, 'me', 'me');
  g.on((t, d) => log.push([t, d])); g.players.push(me); if (mode === 'team') g.sitDown(0); g.clock = 1e9; g.host = !guest;
  const run = (sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { me.step(DT, { x: 0, y: 0 }); g.step(DT); if (each) each(); } };
  const foe = (kind, x, z, extra = {}) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, ...extra }); Object.assign(f, { x, z, up: 0, y: f.y || 0 }); return f; };
  return { g, me, log, run, foe, count: (t, f = () => true) => log.filter((e) => e[0] === t && f(e[1])).length };
}
/* How far (x, z) is from the side of a solid. */
const gap = (s, x, z) => { const dx = x - s.x, dz = z - s.z; return s.round ? Math.hypot(dx, dz) - s.round : Math.hypot(Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.hw), Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.hd)); };
const away = (b) => { const { g, me } = b, far = g.traps.reduce((s, q) => [s[0] + q.x / 2, s[1] + q.z / 2], [0, 0]); Object.assign(me, { x: far[0] > 0 ? -13 : 13, z: far[1] > 0 ? -13 : 13, y: 0 }); };
const lookAt = (me, x, y, z) => { me.yaw = Math.atan2(me.x - x, me.z - z); me.pitch = Math.atan2(y - me.eye, Math.hypot(me.x - x, me.z - z)); };

for (const id of CS.PLACES) test(`${id}: two different traps, with nothing on them, and a switch you can walk to and shoot at`, () => {
  const { g } = alone({ world: id }), list = g.traps, n = g.grid.n, far = g.grid.flood(g.start.x, g.start.z, new Uint16Array(n * n)), near = (x, z) => g.grid.open(x, z) && far[g.grid.at(z) * n + g.grid.at(x)] < 65535;
  assert.equal(list.length, 2); assert.notEqual(list[0].kind, list[1].kind);
  for (const q of list) {
    const d = CS.TRAPS[q.kind]; assert.ok(d, q.kind);
    let open = 0, all = 0;
    for (let x = q.x - 3; x <= q.x + 3; x += 0.25) for (let z = q.z - 3; z <= q.z + 3; z += 0.25) if (CS.onTrap(q, x, z, -0.1)) { all++; if (near(x, z)) open++; }
    assert.ok(all > 45 && open >= all * 0.9, `${q.kind}: ${open} of ${all} are free`);
    const low = g.solids.filter((s) => s.y0 < 1.3); for (let x = q.x - 3; x <= q.x + 3; x += 0.12) for (let z = q.z - 3; z <= q.z + 3; z += 0.12) if (CS.onTrap(q, x, z)) assert.ok(low.every((s) => gap(s, x, z) > 0), `${q.kind}: something stands on it at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const p of CS.trapPosts(q)) for (const s of g.solids) if (s.y0 < 4) assert.ok(gap(s, p.x, p.z) > 0.2, `${q.kind}: ${s.kind} stands where the mast is`);
    assert.ok(near(q.sx, q.sz), q.kind + ': the switch stands in something');
    const far = Math.hypot(q.sx - q.x, q.sz - q.z); assert.ok(far > 2.6 && far < 7, `${q.kind}: the switch is ${far.toFixed(1)} m away`);
    assert.ok(!list.some((o) => CS.onTrap(o, q.sx, q.sz, 0.5)), 'you do not stand on a trap to switch one on');
    let seen = 0; for (let a = 0; a < 24; a++) for (const r of [3, 5, 7, 9]) { const x = q.sx + Math.sin(a * 0.2618) * r, z = q.sz + Math.cos(a * 0.2618) * r; if (near(x, z) && g.clear(x, 1.6, z, q.sx, Q.tall, q.sz)) seen++; }
    assert.ok(seen >= 24, `${q.kind}: the switch is seen from ${seen} spots`);
    for (const p of CS.MAPS[id].props) if (['booster', 'lift'].includes(p.kind)) assert.ok(!CS.onTrap(q, p.x, p.z, 0.6), 'nobody is thrown out of it by a jump pad');
    const { door } = CS.SECRETS[id]; assert.ok(!CS.onTrap(q, door[0], door[1], 0.6) && Math.hypot(q.sx - door[0], q.sz - door[1]) > 1, 'the secret door is somewhere else');
  }
  assert.ok(Math.hypot(list[0].x - list[1].x, list[0].z - list[1].z) > 5, 'not both in one place');
});

test('traps are in the wave games and the battles they fit in, and nowhere else', () => {
  for (const play of ['', 'rush']) assert.equal(alone({ play }).g.traps.length, 2, play || 'waves');
  const kinds = Object.keys(CS.TEAM.goal), with_ = kinds.filter((kind) => alone({ mode: 'team', kind }).g.traps.length === 2);
  assert.deepEqual(with_.sort(), [...Q.teams].sort()); for (const kind of kinds) if (!Q.teams.includes(kind)) assert.equal(alone({ mode: 'team', kind }).g.traps.length, 0, kind);
  assert.equal(new CS.Game({ world: 'arena', mode: 'duel', seed: 1 }).traps.length, 0, 'a duel is only you and somebody else');
  assert.equal(CS.trapsFor('m-abc').length, 0, 'none on a map somebody made');
});

test('a switch works when you walk up to it, shoot it or slash it, and then the trap has to rest', () => {
  const b = alone(), { g, me } = b, [q, o] = g.traps; b.run(0.5); assert.equal(q.on, 0);
  /* Walk up to it. */
  Object.assign(me, { x: q.sx + 0.5, z: q.sz, y: 0 }); b.run(0.1); assert.equal(q.on, 0, 'not when you only run past'); b.run(0.4); assert.ok(q.on > 8); assert.equal(b.count('trapon', (d) => d.mine), 1);
  b.run(Q.on); assert.equal(q.on, 0); assert.ok(q.rest > 20); assert.equal(b.count('trapoff'), 1);
  assert.equal(g.switchOn(q, true), false, 'it rests'); b.run(Q.rest + 1); assert.equal(q.rest, 0); assert.equal(b.count('trapready'), 1);
  assert.equal(b.count('trapon'), 1, 'whoever stands there all the time has to step away first');
  Object.assign(me, { x: q.sx + 3 }); b.run(0.2); Object.assign(me, { x: q.sx + 0.4 }); b.run(0.5); assert.equal(b.count('trapon'), 2);
  /* Shoot the other one. */
  const s = [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]].map(([x, z]) => [o.sx + x, o.sz + z]).find(([x, z]) => g.grid.open(x, z) && g.clear(x, 1.6, z, o.sx, Q.tall, o.sz));
  Object.assign(me, { x: s[0], z: s[1], y: 0 }); b.run(0.2); const fire = (up) => { lookAt(me, o.sx, Q.tall + up, o.sz); const c = Math.cos(me.pitch); me.fire({ o: [me.x, me.eye, me.z], d: [-Math.sin(me.yaw) * c, Math.sin(me.pitch), -Math.cos(me.yaw) * c] }, 1); };
  fire(1.4); assert.equal(o.on, 0, 'a miss is a miss'); b.run(0.6); fire(0); assert.ok(o.on > 0, 'shot');
  const c = alone(), k = c.g.traps[0]; Object.assign(c.me, { x: k.sx + 1.4, z: k.sz, y: 0 }); lookAt(c.me, k.sx, 1, k.sz); c.g.emit('slash', { by: 'me' }); assert.ok(k.on > 0, 'slashed');
  c.g.emit('slash', { by: 'me' }); assert.equal(c.count('trapon'), 1);
});

test('every trap hurts what stands on it, and nothing else, and never you', () => {
  const seen = new Set();
  for (const id of CS.PLACES) for (const n of [0, 1]) {
    const b = alone({ world: id }), { g, me } = b, q = g.traps[n]; if (seen.has(q.kind)) continue; seen.add(q.kind);
    away(b); const hp = me.hp, on = b.foe('brute', q.x, q.z), off = b.foe('brute', q.x, q.z), was = on.hp; g.thinkFoe = () => {}; g.think = () => {};
    const stay = () => { Object.assign(on, { x: q.x, z: q.z, shove: null }); Object.assign(off, { x: me.x + 2, z: me.z, shove: null }); };
    stay(); b.run(1, stay); assert.equal(on.hp, was, q.kind + ' is off'); assert.ok(g.switchOn(q, true)); b.run(3, stay);
    assert.ok(on.hp < was - 60 || on.dead, `${q.kind}: ${was} to ${on.hp}`); assert.equal(off.hp, was); assert.equal(me.hp, hp);
    if (q.kind === 'ice') assert.equal(b.count('frozen') > 0, true, 'and it freezes');
    if (q.kind === 'fire') assert.ok(on.fire || on.dead, 'and it burns');
  }
  assert.deepEqual([...seen].sort(), [...CS.TRAP_KINDS].sort(), 'all five kinds are somewhere');
});

test('what a trap beats counts for you, as a trap, and three at once is a multikill', () => {
  const b = alone({ world: 'bedroom' }), { g } = b, q = g.traps.find((t) => t.kind === 'stamp'); away(b); g.think = () => {};
  for (const d of [-0.6, 0, 0.6]) b.foe('zombie', q.x + d, q.z); g.switchOn(q, true); b.run(1.2);
  assert.equal(b.count('kill', (d) => d.info.weapon === 'trap' && d.info.by === 'me'), 3); assert.equal(b.count('multikill', (d) => d.kills === 3), 1);
  assert.equal(CS.masterOf(CS.tidySave({}), 'trap'), null, 'a trap is not a weapon to get better with');
  /* A boss only feels some of it. */
  const c = alone({ world: 'bedroom' }), t = c.g.traps.find((k) => k.kind === 'stamp'), f = c.foe('boss', t.x, t.z), was = f.hp; away(c); c.g.think = () => {}; c.g.switchOn(t, true); c.run(1, () => Object.assign(f, { x: t.x, z: t.z })); assert.ok(was - f.hp > 60 && was - f.hp < 180, 'lost ' + (was - f.hp));
});

test('a friend sees your trap run, and only one of you does the damage', () => {
  const r = room(), a = r.phone('a'), b = r.phone('b'); a.app.open({ kind: 'fight' }); r.run(1); b.app.joinBattle(); r.run(2); still(a);
  const q = a.g.traps[1], p = b.g.traps[1]; assert.ok(a.g.switchOn(q, true)); r.run(1);
  assert.ok(p.on > 6, 'it runs there too'); assert.equal(p.mine, false); assert.equal(p.by, 'a'); assert.equal(q.mine, true);
  r.run(Q.on); assert.equal(p.on, 0); assert.ok(p.rest > 15); assert.equal(b.g.switchOn(p, true), false, 'it rests for both of you');
});

/* ================= the new bosses ================= */

test('every map has a boss with a name, and the five new ones all have a trick of their own', () => {
  assert.equal(CS.PLACES.length, 25); assert.deepEqual(CS.PLACES.slice(15, 20), NEW); assert.deepEqual(CS.PLACES.slice(20), ['house', 'times', 'museum', 'mine', 'pixel']);
  const tricks = CS.PLACES.map((id) => CS.BOSSES[id].trick), names = CS.PLACES.map((id) => CS.BOSSES[id].name);
  assert.equal(new Set(names).size, 25); for (const id of CS.PLACES) assert.ok(CS.TRICKS[CS.BOSSES[id].trick], id);
  for (const id of [...NEW, 'house', 'times', 'museum', 'mine', 'pixel']) assert.equal(tricks.filter((t) => t === CS.BOSSES[id].trick).length, 1, id);
});

/* The boss of a map at (0, 0) with you somewhere, and one go of the trick. */
function trick(world, x, z, { sec = 4.2, n = 1, clear = true, each } = {}) {
  const b = alone({ world }), { g, me } = b; if (clear) { for (const s of g.solids) s.gone = true; g.grid.rebuild([]); }
  const f = b.foe('boss', 0, 0, { yaw: Math.atan2(x, z) }); let hurt = 0; me.hurt = (d) => { hurt += d; };
  f.n = n; f.yaw = Math.atan2(x, z); g.setState(f, 'throw'); f.n = n; f.target = undefined; const { hp } = f; void hp;
  b.run(sec, () => { if (each) each(b, f); else Object.assign(me, { x, z, y: 0 }); }); return { ...b, f, hurt };
}

test('Big Ted: the yo-yo hits whoever stands in its lane, and you can step aside or jump', () => {
  assert.equal(CS.BOSSES.bedroom.trick, 'yoyo'); const hit = trick('bedroom', 0, 7); assert.ok(hit.hurt >= CS.TRICKS.yoyo.dmg, 'hit for ' + hit.hurt);
  const f = trick('bedroom', 0, 7, { each: (b, q) => Object.assign(b.me, q.t < CS.TRICKS.yoyo.at ? { x: 0, z: 7, y: 0 } : { x: 3.2, z: 7, y: 0 }) }); assert.equal(f.hurt, 0, 'a step aside is enough');
  assert.equal(trick('bedroom', 0, 7, { each: (b) => Object.assign(b.me, { x: 0, z: 7, y: 1.6, vy: 0 }) }).hurt, 0, 'over it');
});

test('The Conductor: steam out of every other row, and then out of the rows between', () => {
  const q = CS.TRICKS.steam, times = (row) => { let list = []; const r = trick('train', 0, row * q.wide, { each: (b, f) => { Object.assign(b.me, { x: 0, z: row * q.wide, y: 0 }); b.me.hurt = () => list.push(f.t); } }); void r; return list; };
  const even = times(2), odd = times(3); assert.ok(even.length && odd.length, 'nobody can stand still through all of it');
  assert.ok(Math.abs(Math.min(...even) - Math.min(...odd)) > 1, 'but never both at the same time');
  assert.ok(Math.min(...even, ...odd) >= q.at, 'and not before the warning is over');
});

test('Doctor Dread: the bottles leave puddles that hurt, and then dry up', () => {
  const r = trick('hospital', 0, 8, { sec: 3 }); assert.ok(r.count('spill') >= 2, r.count('spill') + ' puddles'); assert.ok(r.hurt > 0); assert.ok(r.g.spills.length >= 1);
  r.run(12); assert.equal(r.g.spills.length, 0);
});

test('Captain Kick: one hard ball along the ground', () => {
  const r = trick('stadium', 0, 9, { sec: 3 }); assert.equal(r.count('bolt', (d) => (d.bolt || d).kind === 'ball') || r.count('bolt'), 1); assert.ok(r.hurt > 0);
  const m = trick('stadium', 0, 9, { sec: 3, each: (b, f) => Object.assign(b.me, f.t < 1 ? { x: 0, z: 9, y: 0 } : { x: 3, z: 9, y: 0 }) }); assert.equal(m.hurt, 0);
});

test('Stormbeak: the storm pushes you and hurts, unless something stands between you', () => {
  const r = trick('islands', 0, 6, { each: () => {} }); void r;
  const b = alone({ world: 'islands' }), { g, me } = b; for (const s of g.solids) s.gone = true; g.grid.rebuild([]);
  let hurt = 0; me.hurt = (d) => { hurt += d; }; const f = b.foe('boss', 0, 0); Object.assign(me, { x: 0, z: 5, y: 0 }); f.yaw = 0; f.n = 1; g.setState(f, 'throw'); f.n = 1; b.run(3.2); assert.ok(hurt > 0); assert.ok(Math.hypot(me.x, me.z) > 7, 'blown to ' + me.z.toFixed(1));
  const c = alone({ world: 'islands' }); let cut = 0; c.me.hurt = (d) => { cut += d; }; const e = c.foe('boss', 0, 0); c.g.clear = () => false; Object.assign(c.me, { x: 0, z: 5, y: 0 }); e.yaw = 0; e.n = 1; c.g.setState(e, 'throw'); e.n = 1; c.run(3.2); assert.equal(cut, 0, 'safe behind it');
});

test('what a trap and a switch are counted under is saved, and nothing old is lost', () => {
  for (const k of ['trap', 'levers', ...NEW.flatMap((id) => ['boss' + id, 'on' + id, 'sec' + id])]) assert.ok(CS.FRESH.includes(k), k);
  const s = CS.tidySave({ total: { kills: 90 }, more: { trap: 12, levers: 3, bosstrain: 1, secislands: 1 } }), back = CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(s)))); for (const k of ['trap', 'levers', 'bosstrain', 'secislands']) assert.equal(back.more[k], s.more[k], k);
  assert.equal(new Set(CS.FRESH).size, CS.FRESH.length, 'no two of them share a name');
});
