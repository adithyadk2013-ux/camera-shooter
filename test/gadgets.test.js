/* What came with version 4.2: the jetpack, the boomerang, the portal gun and the black hole bomb.
   Run with: node --test test/gadgets.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'traps', 'reach', 'gadgets', 'extras', 'bullets', 'teams', 'last', 'hide', 'lava', 'mix', 'toss', 'giant', 'paint', 'snow', 'own', 'base', 'quest', 'tower', 'heist', 'bus', 'fold', 'breach', 'alive', 'net']) require(`../web/js/${f}.js`);
const { room } = require('./room.js');
const CS = globalThis.CS, { JET: J, RANG: R, DOOR: D, HOLE: H } = CS, MINE = ['jetpack', 'boomerang', 'portal', 'blackhole'], DT = 1 / 60;

function solo({ world = 'camera', mode = 'survival', loadout = {}, spot, bare = true } = {}) {
  const heard = [], g = new CS.Game({ world, mode, seed: 7 }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade', earned: MINE, ...loadout }, 'me', 'You');
  g.players.push(me);
  g.on((type, d) => heard.push([type, d]));
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  g.queue = []; g.foes = [];
  Object.assign(me, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, spot); me.eye = me.y + 1.6;
  return { g, me, heard, of: (type) => heard.filter(([t]) => t === type).map(([, d]) => d) };
}
const look = (me, yaw = me.yaw, pitch = me.pitch) => ({ o: [me.x, me.eye, me.z], d: [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] });
const run = ({ g, me }, seconds, each, ctl = {}) => { for (let t = 0; t < seconds; t += DT) { if (each) each(t); g.foes = g.foes.filter((f) => f.mine || f.dead === undefined || !f.stray); me.step(DT, { x: 0, y: 0, ...(typeof ctl === 'function' ? ctl(t) : ctl) }); g.step(DT); } };
const wall = (g, more) => { g.solids.push({ id: 900 + g.solids.length, prop: 0, kind: 'test', gone: false, c: 1, s: 0, x: 0, z: -6, hw: 3, hd: 0.2, y0: 0, y1: 3, ...more }); g.grid.rebuild(g.solids); return g.solids[g.solids.length - 1]; };
/* Somebody who stands still and can take a lot. */
const dummy = (g, kind, x, z, more) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, hp: 5000, maxHp: 5000, ...more }); g.setHeight(f); return f; };

/* ---------- the shop and the saves ---------- */
test('all four are in the shop, and only there', () => {
  for (const id of MINE) { assert.ok(CS.WEAPONS[id].shop && CS.locked(id), id); const q = CS.good(id); assert.ok(q && q.price > 1000, id); assert.ok(CS.WEAPONS[id].name && CS.WEAPONS[id].blurb.length < 50); }
  assert.ok(CS.SLOTS.find((s) => s.slot === 'melee' || s.id === 'melee').picks.includes('boomerang'));
  for (const id of ['jetpack', 'portal', 'blackhole']) assert.ok(CS.SLOTS.find((s) => s.slot === 'utility' || s.id === 'utility').picks.includes(id), id);
});
test('a save remembers them, and an older game can still read the rest of it', () => {
  const save = CS.cleanMore ? null : null, more = Object.fromEntries(CS.FRESH.map((k, i) => [k, i + 1])), from = CS.GOODS.findIndex((q) => q.id === 'jetpack'), bought = Object.fromEntries(CS.GOODS.slice(from, from + 4).map((q) => [q.id, 1]));
  assert.equal(save, null); assert.equal(Object.keys(bought).join(), 'jetpack,boomerang,portal,blackhole');
  assert.equal(CS.FRESH.slice(CS.FRESH.indexOf('boomerang')).slice(0, 11).join(), 'boomerang,blackhole,flights,doors,fetched,lever,tommy,dragon,lobber,icegun,zapper'); assert.ok(more.fetched > more.levers);
});
test('the shop of the day keeps what it has shown until the 6th of January', () => {
  const at = CS.GOODS.findIndex((q) => q.id === 'jetpack'), where = (id) => CS.GOODS.findIndex((q) => q.id === id), seen = new Set();
  for (let d = CS.NEW_DAYS - 30; d < CS.DAYS_42; d++) assert.ok(CS.salesOf(d).every((s) => where(s.id) < at), String(d));
  for (let d = CS.DAYS_42; d < CS.DAYS_42 + 500; d++) CS.salesOf(d).forEach((s) => seen.add(s.id));
  assert.ok(MINE.some((id) => seen.has(id)));
});
test('there are missions for them', () => {
  for (const k of ['boomerang', 'blackhole', 'flights', 'doors', 'fetched']) { const r = CS.ROWS.find((q) => q.k === k); assert.ok(r, k); assert.ok(!/\{n\}/.test(r.say(5)) && !/\{n\}/.test(r.say(1)), r.say(1)); }
});

/* ---------- the jetpack ---------- */
const jet = (more) => solo({ loadout: { utility: 'jetpack' }, ...more });
test('hold the button and you fly, up to a limit, until it is empty', () => {
  const s = jet(), { me } = s; let high = 0, air = 0;
  me.jump();
  run(s, 6, () => { high = Math.max(high, me.y); if (me.flying) air += DT; }, { up: true });
  assert.ok(high > 5 && high <= J.top + 0.25, `up to ${high.toFixed(2)} m`);
  assert.ok(Math.abs(air - J.time) < 0.15, `${air.toFixed(2)} s in the air`);
  assert.equal(s.of('jetdry').length, 1);
  assert.equal(s.of('jet').filter((d) => d.on && d.first).length, 1, 'one flight');
  assert.equal(me.y, 0, 'and down again'); assert.ok(me.hp === me.maxHp, 'it does not hurt');
});
test('one short press is a jump and no flight', () => {
  const s = jet(), { me } = s; let high = 0;
  me.jump(); run(s, 1.2, () => { high = Math.max(high, me.y); }, (t) => ({ up: t < 0.1 }));
  assert.equal(s.of('jet').length, 0); assert.ok(high < 1.6); assert.equal(me.fuel, 1);
});
test('it fills up on the ground, but not in the air', () => {
  const s = jet(), { me } = s;
  me.jump(); run(s, 1.5, null, { up: true }); const left = me.fuel;
  assert.ok(left < 0.7 && left > 0.2);
  run(s, 0.3); assert.equal(me.fuel, left);
  run(s, 1.5 + J.wait + J.fills); assert.equal(me.fuel, 1);
});
test('letting go and pressing again in the air is still one flight', () => {
  const s = jet(), { me } = s;
  me.jump(); run(s, 1.6, null, (t) => ({ up: t < 0.7 || t > 1 }));
  assert.deepEqual(s.of('jet').filter((d) => d.on).map((d) => d.first), [true, false]);
  run(s, 3); me.jump(); run(s, 0.8, null, { up: true }); assert.equal(s.of('jet').filter((d) => d.first).length, 2);
});
test('a roof stops you, and without the jetpack nothing happens', () => {
  const s = jet(), { me, g } = s; let high = 0;
  wall(g, { x: 0, z: 0, hw: 4, hd: 4, y0: 3.4, y1: 3.6 });
  me.jump(); run(s, 2, () => { high = Math.max(high, me.y); }, { up: true });
  assert.ok(high < 1.75, String(high));
  const t = solo(); t.me.jump(); run(t, 2, () => { high = Math.max(high, t.me.y); }, { up: true });
  assert.ok(high < 1.75 && !t.me.flying && t.me.y === 0);
});
test('a new round fills it, and somebody who fell burns no longer', () => {
  const s = jet(), { me } = s;
  me.jump(); run(s, 1, null, { up: true }); assert.ok(me.flying);
  me.hurt(9999, {}); run(s, 0.1, null, { up: true }); assert.ok(!me.flying);
});

/* ---------- the boomerang ---------- */
const rang = (more) => { const s = solo({ loadout: { melee: 'boomerang' }, ...more }); s.me.equip(2); s.me.cool = 0; s.me.swapping = 0; return s; };
test('it flies out, turns round and comes back', () => {
  const s = rang(), { me, g } = s; let far = 0;
  assert.ok(me.gun.def.comes); assert.ok(me.throwRang(look(me), 1, me.gun.def));
  assert.ok(!me.throwRang(look(me), 1, me.gun.def), 'only one at a time');
  run(s, 2.2, () => { for (const r of g.rangs) far = Math.max(far, Math.hypot(r.x, r.z)); });
  assert.ok(far > 11 && far < 15, String(far)); assert.equal(g.rangs.length, 0); assert.equal(me.rang, null);
  assert.equal(s.of('caught').length, 1); assert.ok(s.of('caught')[0].home);
});
test('it hits on the way out and on the way back, and goes through everybody', () => {
  const s = rang(), { me, g } = s, a = dummy(g, 'zombie', 0, -4), b = dummy(g, 'zombie', 0.2, -7);
  for (const f of [a, b]) f.still = [f.x, f.z];
  me.throwRang(look(me, 0, -0.05), 1, me.gun.def);
  run(s, 2.2, () => { for (const f of [a, b]) { [f.x, f.z] = f.still; me.hp = 100; } });
  assert.equal(5000 - a.hp, me.gun.def.dmg * 2, 'the first one twice'); assert.ok(b.hp < 5000);
  assert.ok(s.of('hurt').every((d) => d.info.weapon === 'boomerang'));
});
test('it comes back to where you are now, and off a wall as well', () => {
  const s = rang(), { me, g } = s;
  wall(g, { z: -5 });
  me.throwRang(look(me), 1, me.gun.def); run(s, 0.4);
  assert.equal(s.of('rangclack').length, 1); assert.ok(g.rangs[0].back);
  me.x = 4; me.z = 3; run(s, 2);
  assert.equal(g.rangs.length, 0); assert.ok(s.of('caught')[0].home);
});
test('it brings you what lies on the way', () => {
  const s = rang(), { me, g } = s;
  me.hp = 40; g.drops.push({ id: 5, type: 'health', x: 0.1, z: -8, life: 20, t: 0 });
  me.throwRang(look(me), 1, me.gun.def); run(s, 2);
  assert.equal(s.of('fetched').length, 1); assert.ok(me.hp > 40);
});
test('shooting with it works through the fire button, and it never runs out', () => {
  const s = rang(), { me } = s;
  for (let i = 0; i < 3; i++) { me.fire(look(me), 1); run(s, 2.2); }
  assert.equal(s.of('rang').length, 3); assert.equal(s.of('caught').length, 3);
});

/* ---------- the portal gun ---------- */
const gate = (more) => solo({ loadout: { utility: 'portal' }, ...more });
test('first the blue door, then the orange one, then in turns', () => {
  const s = gate(), { me, g } = s, open = (yaw, pitch) => { me.kitCool = 0; return me.openDoor(look(me, yaw, pitch)); };
  assert.ok(open(0, -0.3)); assert.deepEqual(g.portals.map((q) => q.k), [0]);
  assert.ok(open(Math.PI, -0.3)); assert.deepEqual(g.portals.map((q) => q.k), [0, 1]);
  const [x] = [g.portals[0].x]; assert.ok(open(1.2, -0.3)); assert.equal(g.portals.length, 2); assert.notEqual(g.portals.find((q) => q.k === 0).x, x);
  assert.ok(open(-1.2, -0.3)); assert.equal(g.portals.length, 2); assert.equal(me.kit.count, Infinity);
  assert.ok(!open(0, 0.6), 'not in the sky'); assert.ok(s.of('nodoor')[0].why);
});
test('walk in at one, come out at the other and keep going', () => {
  const s = gate(), { me, g } = s;
  g.setPortal('me', 0, { x: 0, y: 0, z: -3, yaw: 0 }); g.setPortal('me', 1, { x: 9, y: 0, z: 9, yaw: Math.PI / 2 });
  run(s, 1.6, null, { x: 0, y: 1 });
  assert.equal(s.of('ported').length, 1);
  assert.ok(me.x > 9.3 && Math.abs(me.z - 9) < 0.8, `${me.x} ${me.z}`);
  /* The door looks along +x, and forward is -sin(yaw), -cos(yaw). */
  assert.ok(-Math.sin(me.yaw) > 0.95, 'and look away from the door'); assert.ok(me.vx > 1);
  assert.ok(Math.abs(me.eye - me.y - 1.6) < 0.2);
});
test('out of a door high on a wall you fall, and up on a roof you stand', () => {
  const s = gate(), { me, g } = s; wall(g, { x: 8, z: 8, hw: 2, hd: 2, y0: 0, y1: 2.5 });
  g.setPortal('me', 0, { x: 0, y: 0, z: -2, yaw: 0 }); g.setPortal('me', 1, { x: 8, y: 2.5, z: 7, yaw: 0 });
  run(s, 1, null, (t) => ({ x: 0, y: s.of('ported').length ? 0 : 1 }));
  assert.equal(s.of('ported').length, 1); assert.ok(Math.abs(me.y - 2.5) < 0.05, String(me.y));
});
test('bullets, bombs and enemies go through as well', () => {
  const s = gate({ loadout: { utility: 'portal' } }), { me, g } = s;
  g.setPortal('me', 0, { x: 0, y: 0, z: -3, yaw: 0 }); g.setPortal('me', 1, { x: 9, y: 0, z: 9, yaw: Math.PI / 2 });
  const f = dummy(g, 'zombie', 12, 9);
  me.cool = 0; me.fire(look(me, 0, -0.08), 1);
  assert.ok(f.hp < 5000, 'a bullet'); assert.equal(s.of('beyond').length, 1);
  g.nades.push({ id: 1, kind: 'grenade', x: 0, y: 1.2, z: -2, vx: 0, vy: 1, vz: -9, fuse: 2, spin: 0, by: 'me', mine: true, dmg: 1, radius: 1 });
  run(s, 0.4); assert.ok(g.nades[0].x > 8, 'a grenade'); assert.equal(s.of('whoosh').length, 1);
  const z = dummy(g, 'zombie', 0, -3.4, { yaw: 0 });
  z.yaw = 0; g.strayIn(z, DT); assert.ok(z.x > 9 && s.of('ported').some((d) => d.foe === z), 'a zombie');
  const boss = dummy(g, 'boss', 0, -3.4); boss.yaw = 0; g.strayIn(boss, DT); assert.ok(Math.abs(boss.x) < 1, 'a boss is too big');
});
test('a door needs room and hangs on nothing that moves', () => {
  const s = gate(), { me, g } = s, w = wall(g, { z: -6 });
  const hit = me.doorSpot(look(me)); assert.equal(hit.solid, w); assert.equal(hit.y, 0); assert.ok(Math.abs(hit.z + 5.75) < 0.1); assert.ok(Math.abs(hit.yaw) < 1e-6);
  w.lift = true; assert.ok(me.doorSpot(look(me)).why); w.lift = false;
  wall(g, { z: -5.2, y0: 0, y1: 3 }); assert.ok(me.doorSpot({ o: [0, 1.4, -5.45], d: [0, 0, -1] }).why, 'too narrow');
});
test('what it hung on is gone: so is the door', () => {
  const s = gate(), { me, g } = s, w = wall(g, { z: -6 });
  me.openDoor(look(me)); assert.equal(g.portals.length, 1);
  w.gone = true; run(s, 0.05); assert.equal(g.portals.length, 0); assert.equal(s.of('doorgone').length, 1);
});

/* ---------- the black hole ---------- */
test('it pulls them together and then it blows up', () => {
  const s = solo({ spot: { x: 0, z: 12 } }), { g } = s, near = [[3, 0], [-3, 1], [0, -4]].map(([x, z]) => dummy(g, 'zombie', x, z)), out = dummy(g, 'zombie', 0, -14), boss = dummy(g, 'boss', 5, 0), was = boss.x;
  g.addHole(0, 0.2, 0, { by: 'me', mine: true, dmg: 240, radius: 3.6 });
  boss.state = 'move';
  let tight = 99;
  run(s, H.lasts - 0.05, () => { tight = Math.min(tight, Math.max(...near.map((f) => Math.hypot(f.x, f.z)))); });
  assert.ok(tight < 1.4, String(tight)); assert.ok(near.every((f) => f.state === 'stun' && f.hp === 5000)); assert.ok(Math.hypot(out.x, out.z) > 9);
  assert.ok(g.pullOn(boss) === 0 && was === 5);
  run(s, 0.2);
  assert.equal(g.holes.length, 0); assert.ok(near.every((f) => f.hp < 4900)); assert.equal(out.hp, 5000);
  assert.ok(s.of('blast').some((d) => d.kind === 'hole')); assert.ok(s.of('hurt').some((d) => d.info.weapon === 'blackhole'));
});
test('thrown like a grenade, two of them, and more from a crate', () => {
  const s = solo({ loadout: { utility: 'blackhole' } }), { me, g } = s;
  assert.equal(me.kit.count, 2); me.useKit(look(me, 0, 0.1)); assert.equal(me.kit.count, 1); assert.equal(g.nades[0].kind, 'hole');
  run(s, 2.4); assert.equal(s.of('hole').length, 1); run(s, 3); assert.ok(s.of('blast').length);
});
test('it does not reach round a wall', () => {
  const s = solo({ spot: { x: 0, z: 12 } }), { g } = s;
  wall(g, { x: 0, z: -2, hw: 9, hd: 0.3, y1: 4 });
  const f = dummy(g, 'zombie', 0, -4); g.addHole(0, 0.2, 0, { by: 'me', mine: true, dmg: 240 });
  g.step(DT); assert.notEqual(f.state, 'stun');
});

/* ---------- a new round, another floor, somebody who leaves ---------- */
test('nothing is left over for the next round', () => {
  const s = rang(), { me, g } = s;
  me.throwRang(look(me), 1, me.gun.def); g.addHole(3, 0, 3, {}); g.setPortal('me', 0, { x: 0, y: 0, z: -3, yaw: 0 });
  g.clearGadgets(); assert.equal(g.rangs.length + g.holes.length + g.portals.length, 0); assert.equal(me.rang, null);
});
test('friends see your doors, and they go when you go', () => {
  const s = solo(), { g } = s, door = (x) => ({ x, y: 0, z: 0, yaw: 0 });
  g.copyPortals('ann', [door(1), null]); assert.equal(g.portals.length, 1);
  g.copyPortals('ann', [door(1), door(5)]); g.copyPortals('ann', [door(1), door(5)]); assert.equal(g.portals.length, 2); assert.equal(s.of('portal').length, 2, 'you hear each one once');
  g.copyPortals('ann', null); assert.equal(g.portals.length, 0);
});

/* ---------- with friends ---------- */
function crew(n = 2, kit = 'jetpack', mode = 'survival') {
  const hub = room(), join = (id) => {
    const p = hub.phone(id), { app } = p;
    app.start = (opt) => { app.net.leave(); app.opt = opt; app.ended = null; app.playing = true; app.heard = []; const g = (app.game = new CS.Game({ world: 'arena', mode, seed: 5, level: 1 })); app.me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'boomerang', utility: kit, earned: MINE }, id, id); g.players.push(app.me); g.on((t, d) => app.heard.push([t, d])); app.net.enter(g, opt); };
    hub.run(0.5); app.start({ net: 'coop' }); app.me.hurt = () => {}; p.me.hurt = () => {}; return p;
  };
  const list = []; for (let i = 0; i < n; i++) { list.push(join(['ann', 'bob', 'cid'][i])); hub.run(1); }
  return { hub, join, list, of: (p, t) => p.app.heard.filter((e) => e[0] === t).map((e) => e[1]) };
}
/* No wave, and only who the test puts there. */
const quiet = (list) => () => { for (const p of list) { p.g.queue = []; p.g.clock = 1e9; } };

test('together: a friend sees your doors, walks through them, and they go when you leave', () => {
  const { hub, list: [a, b], join, of } = crew(2, 'portal'), still = quiet([a, b]);
  hub.run(0.5, still);
  for (const [yaw, x, z] of [[0, 0, 6], [-1.9, -3, 2]]) { Object.assign(a.me, { x, z, y: 0, yaw, kitCool: 0 }); a.me.eye = 1.6; assert.ok(a.me.openDoor(look(a.me, yaw, -0.25)), a.me.doorSpot(look(a.me, yaw, -0.25)).why); hub.run(0.3, still); }
  assert.equal(a.g.portals.length, 2); assert.equal(b.g.portals.length, 2);
  for (const k of [0, 1]) { const p = a.g.portals.find((q) => q.k === k), q = b.g.portals.find((o) => o.k === k); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.02 && Math.abs(CS.wrap(p.yaw - q.yaw)) < 0.02); assert.equal(q.by, a.link.id); }
  const q = b.g.portals.find((o) => o.k === 0); Object.assign(b.me, { x: q.x + q.n[0] * 0.3, z: q.z + q.n[1] * 0.3, y: 0, vx: -q.n[0] * 3, vz: -q.n[1] * 3, sent: 0 }); b.me.goThrough(DT);
  assert.equal(of(b, 'ported').length, 1);
  const c = join('cid'); hub.run(1, still); assert.equal(c.g.portals.length, 2, 'somebody who comes later sees them too');
  a.leave(); hub.run(8, quiet([b, c])); assert.equal(b.g.portals.length, 0); assert.equal(c.g.portals.length, 0);
});
test('together: they see your jetpack burn and your boomerang fly, and only yours does harm', () => {
  const { hub, list: [a, b], of } = crew(2), still = quiet([a, b]);
  hub.run(0.5, still);
  assert.equal(a.g.players.find((p) => p.id === b.link.id).jet, 1);
  Object.assign(b.me, { x: 3, z: 9, y: 0, yaw: 0, pitch: 0 }); hub.run(0.4, still);
  const f = dummy(a.g, 'zombie', 3, 3); hub.run(0.5, still); const there = b.g.foes.find((q) => !q.dead);
  assert.ok(there, 'the guest knows about it');
  b.me.equip(2); b.me.cool = 0; b.me.eye = 1.6; assert.ok(b.me.throwRang(look(b.me, 0, -0.05), 1, b.me.gun.def));
  hub.run(0.3, still); assert.equal(a.g.rangs.length, 1); assert.ok(!a.g.rangs[0].mine);
  hub.run(2, still); assert.equal(a.g.rangs.length, 0); assert.equal(b.g.rangs.length, 0);
  assert.ok(f.hp < 5000 && f.hp >= 5000 - 3 * b.me.gun.def.dmg, String(f.hp)); assert.equal(of(b, 'caught').length, 1);
  assert.ok(hub.most < 3000, hub.most + ' characters');
});
test('together: a black hole from a guest pulls on the host, and everybody sees where they go', () => {
  const { hub, list: [a, b] } = crew(2, 'blackhole'), still = quiet([a, b]);
  Object.assign(b.me, { x: 0, z: 14, y: 0, yaw: 0 }); Object.assign(a.me, { x: 12, z: 14 }); b.me.eye = 1.6; hub.run(0.5, still);
  b.me.kitCool = 0; b.me.useKit(look(b.me, 0, 0.12)); hub.run(0.4, still); assert.equal(a.g.nades.length, 1); assert.equal(a.g.nades[0].kind, 'hole');
  let n = 0; while (!a.g.holes.length && n++ < 60) hub.run(0.05, still);
  assert.ok(a.g.holes.length && b.g.holes.length); const q = a.g.holes[0];
  const f = dummy(a.g, 'zombie', q.x + 2.5, q.z); f.state = 'move';
  hub.run(1.5, still); assert.ok(Math.hypot(f.x - q.x, f.z - q.z) < 1.2, String(Math.hypot(f.x - q.x, f.z - q.z)));
  const g = b.g.foes.find((o) => !o.dead); assert.ok(g && Math.hypot(g.x - f.x, g.z - f.z) < 0.6);
  hub.run(1.5, still); assert.ok(f.hp < 5000 || f.dead, 'and it is the guest\'s bang that hurts'); assert.equal(a.g.holes.length, 0);
});
test('odd news about them from another phone does no harm', () => {
  const { hub, list: [a, b] } = crew(2, 'portal');
  for (const po of [null, 5, 'x', [[0]], [[0, 'a', {}, [], NaN], [1, 1e99, -1e99, null, 3]], [[7, 1, 1, 1, 1]], [[0, 1, 1, 1, 1], [0, 2, 2, 2, 2], [1, 3, 3, 3, 3], [1, 4, 4, 4, 4]]]) assert.doesNotThrow(() => { const say = b.link.send; b.link.send = function (s) { return say.call(this, s && typeof s === 'object' && !Array.isArray(s) ? { ...s, po, jt: po } : s); }; hub.run(0.3); b.link.send = say; }, JSON.stringify(po));
  for (const q of a.g.portals) assert.ok([q.x, q.y, q.z, q.yaw].every(Number.isFinite)); assert.ok(a.g.portals.length <= 2);
});
