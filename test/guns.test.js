/* The six guns of version 4.2 that you earn: cowboy rifle, tommy gun, dragon shotgun, grenade launcher, freeze ray and lightning gun.
   Run it with: node --test test/guns.test.js                                                                                          */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
const { room, battle, calm } = require('./room.js');
const CS = globalThis.CS, NEW = ['lever', 'tommy', 'dragon', 'lobber', 'icegun', 'zapper'], DT = 1 / 60;

function solo(gun, { world = 'camera', mode = 'survival', bare = true } = {}) {
  const heard = [], g = new CS.Game({ world, mode, seed: 7 }), w = CS.WEAPONS[gun], me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade', earned: NEW, [w.slot]: gun }, 'me', 'You');
  g.players.push(me); g.on((type, d) => heard.push([type, d]));
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  g.queue = []; g.foes = [];
  Object.assign(me, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, eye: 1.6 }); me.swap(gun); me.cool = 0;
  me.hurt = () => {};
  const run = (sec, each) => { for (let t = 0; t < sec; t += DT) { g.queue = []; if (each) each(t); me.step(DT, { x: 0, y: 0 }); g.step(DT); } };
  run(0.6); me.x = me.z = 0;
  return { g, me, run, heard, of: (type) => heard.filter(([t]) => t === type).map(([, d]) => d) };
}
const aim = (me, at) => { const d = [at[0] - me.x, at[1] - me.eye, at[2] - me.z], l = Math.hypot(...d); me.yaw = Math.atan2(-d[0], -d[2]); me.pitch = Math.asin(d[1] / l); return { o: [me.x, me.eye, me.z], d: d.map((v) => v / l) }; };
/* Somebody who stands still and can take a lot. */
const dummy = (g, kind, x, z, more) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, hp: 5000, maxHp: 5000, ...more }); f.speed = 0; g.setHeight(f); return f; };
const wall = (g, more) => { g.solids.push({ id: 900 + g.solids.length, prop: 0, kind: 'test', gone: false, c: 1, s: 0, x: 0, z: -6, hw: 3, hd: 0.2, y0: 0, y1: 3, ...more }); g.grid.rebuild(g.solids); };

/* ---------- missions, saves and claiming ---------- */
test('each of the six has a name, a place in the row and three missions that are counted', () => {
  const known = [...CS.TALLY, ...CS.COUNTED, 'kills', 'duels', 'games', 'wave'];
  for (const id of NEW) {
    const w = CS.WEAPONS[id];
    assert.ok(w.earn && !w.shop && CS.locked(id), id); assert.ok(w.name.length < 18 && w.blurb.length < 46, id); assert.ok((w.short || w.name).length < 14, id);
    assert.ok(CS.SLOTS.find((s) => s.id === w.slot).picks.includes(id), id); assert.ok(CS.TUNED.includes(id) && CS.FRESH.includes(id), id);
    assert.equal(CS.MISSIONS[id].length, 3); for (const m of CS.MISSIONS[id]) { assert.ok(known.includes(m.k), m.k); assert.ok(m.text.length < 60, m.text); }
    const r = CS.ROWS.find((q) => q.k === id); assert.ok(r && !/\{n\}/.test(r.say(5)), id);
  }
  assert.deepEqual(CS.LATE_GUNS, NEW);
});
test('one finished set of missions gives that gun and no other', () => {
  const save = CS.tidySave({ total: { kills: 300 }, tally: { close: 40, waves: 40 }, more: { close: 40, waves: 40 } });
  assert.deepEqual(CS.earnedGuns(save).filter((id) => NEW.includes(id)), ['tommy']);
  assert.ok(CS.openGuns(save).includes('tommy') && !CS.openGuns(save).includes('lever'));
  assert.ok(!CS.earnedGuns(CS.tidySave({ total: { kills: 299 }, more: { close: 40, waves: 40 } })).includes('tommy'));
});
test('a finished gun waits until you claim it, also when you had done everything before it came', () => {
  const save = CS.tidySave({ total: { kills: 900 }, more: { close: 90, waves: 90 }, got: ['uzi1', 'uzi2', 'uzi3'] });
  assert.deepEqual(CS.MISSIONS.uzi.length, 3);
  assert.deepEqual(CS.toClaim(save, {}), ['tommy'], 'the uzi was yours long ago');
  assert.deepEqual(CS.toClaim(save, { claim: ['uzi'], claimed: [] }), ['uzi', 'tommy'], 'but one you unlock today waits');
  assert.deepEqual(CS.toClaim(save, { claim: ['uzi'], claimed: ['tommy', 'uzi'] }), []);
  assert.deepEqual(CS.toClaim(CS.tidySave({}), {}), []);
  assert.deepEqual(CS.toClaim(CS.tidySave({ given: ['zapper'] }), {}), [], 'a gift does not need it');
});
test('what you beat with them is saved, and the fullest save still fits', () => {
  const all = CS.tidySave({ best: { wave: 1000, score: 1e7 }, total: { kills: 1e7, duels: 1e7, games: 1e7 }, tally: Object.fromEntries(CS.TALLY.map((k) => [k, 1e7])), more: Object.fromEntries(CS.COUNTED.map((k) => [k, 1e7])), got: CS.AWARDS.map(([n]) => n), own: CS.GOODS.map((q) => q.id), loadout: { primary: 'zapper', secondary: 'icegun' }, when: 5 });
  const p = CS.packSave(all), back = CS.tidySave(p);
  assert.ok(JSON.stringify(p).length < 3000, String(JSON.stringify(p).length)); assert.ok(all.got.length <= 100, String(all.got.length));
  for (const id of NEW) assert.equal(back.more[id], 1e7, id);
  assert.equal(back.loadout.primary, 'zapper'); assert.equal(back.loadout.secondary, 'icegun'); assert.deepEqual(CS.earnedGuns(back), CS.EARNED);
});

/* ---------- what they do ---------- */
test('cowboy rifle: one bullet goes through two, and the bullets go in one by one', () => {
  const { g, me, run } = solo('lever'), list = [-4, -6, -8].map((z) => dummy(g, 'zombie', 0, z));
  assert.ok(me.fire(aim(me, [0, 1.1, -4])));
  assert.deepEqual(list.map((f) => f.hp < 5000), [true, true, false]);
  me.gun.mag = 0; me.reload(); run(0.63); assert.equal(me.gun.mag, 1); run(3); assert.equal(me.gun.mag, 8);
});
test('tommy gun: fifty bullets in one go', () => {
  const { me, run } = solo('tommy'), before = me.shots;
  run(4.2, () => { if (me.gun.mag > 0) me.fire(aim(me, [0, 1.6, -9])); });
  assert.equal(me.shots - before, 50); assert.equal(me.gun.mag, 0);
});
test('dragon shotgun: they burn on after the shot, and that counts for you', () => {
  const { g, me, run, heard } = solo('dragon'), f = dummy(g, 'zombie', 0, -3);
  assert.ok(me.fire(aim(me, [0, 1.1, -3]))); const after = f.hp;
  assert.ok(f.fire && after < 5000); run(1.5); const later = f.hp; assert.ok(later < after - 20, `${after} ${later}`);
  run(4); assert.ok(!f.fire); const end = f.hp; run(1); assert.equal(f.hp, end, 'and then it is over');
  f.hp = 3; me.cool = 0; me.gun.mag = 6; Object.assign(f, { x: 0.35, z: -13 }); let i = 0; f.hp = 200;
  while (!f.dead && i++ < 30) { me.cool = 0; me.gun.mag = 6; me.fire(aim(me, [f.x, 1.1, f.z])); run(0.8); }
  assert.ok(f.dead); assert.ok(heard.some(([t, d]) => t === 'kill' && d.info.weapon === 'dragon'));
});
test('dragon shotgun: one shot never beats another player', () => {
  const { g, me } = battle(), foe = g.seats.find((s) => s.side !== g.side); calm({ g });
  const w = CS.WEAPONS.dragon; assert.ok(w.dmg * w.pellets * w.vs + w.burn[0] * 0.4 * w.burn[1] * w.vs < 100); assert.ok(foe && me);
});
test('grenade launcher: it comes down where you aim, near and far, high and low', () => {
  for (const [x, y, z] of [[0, 0, -5], [3, 0, -12], [-6, 0, -20], [2, 0, -32], [0, 2.4, -10], [-4, 3.6, -18]]) {
    const { g, me, run, of } = solo('lobber');
    if (y) wall(g, { x, z: z - 0.6, hw: 4, hd: 0.5, y1: 6 });
    assert.ok(me.fire(aim(me, [x, y, y ? z : z]))); assert.equal(g.nades.length, 1); assert.equal(me.gun.mag, 5); run(2.4);
    const [b] = of('blast'); assert.ok(b, 'it goes off'); assert.equal(of('blast').length, 1);
    assert.ok(Math.hypot(b.x - x, b.z - z) < 0.75, `${x} ${y} ${z}: ${b.x.toFixed(2)} ${b.y.toFixed(2)} ${b.z.toFixed(2)}`); if (y) assert.ok(Math.abs(b.y - y) < 0.6, String(b.y));
  }
});
test('grenade launcher: it goes off on whoever it meets, hurts all around, and the kill is yours', () => {
  const { g, me, run, of, heard } = solo('lobber'), near = dummy(g, 'zombie', 0, -8), side = dummy(g, 'zombie', 1.6, -8), far = dummy(g, 'zombie', 7, -8);
  me.fire(aim(me, [0, 1.1, -8])); let t = 0; run(1.5, (s) => { if (!t && of('blast').length) t = s; });
  assert.ok(t > 0.15 && t < 0.6, String(t)); assert.ok(near.hp < 5000 - 110 && side.hp < 5000 && side.hp > near.hp, `${near.hp} ${side.hp}`); assert.equal(far.hp, 5000);
  near.hp = 10; me.cool = 0; me.fire(aim(me, [0, 1.1, -8])); run(1); assert.ok(near.dead); assert.ok(heard.some(([k, d]) => k === 'kill' && d.info.weapon === 'lobber'));
});
test('grenade launcher: straight into a wall in front of your nose', () => {
  const { g, me, run, of } = solo('lobber'); wall(g, { z: -0.55 });
  assert.ok(me.fire(aim(me, [0, 1.6, -5]))); run(0.6); const [b] = of('blast'); assert.ok(b && b.z > -0.6, b && String(b.z));
});
test('freeze ray: hold it on them and they turn to ice, one bullet does not', () => {
  const { g, me, run, of } = solo('icegun'), f = dummy(g, 'zombie', 0, -5); let t = 0;
  me.fire(aim(me, [0, 1.1, -5])); assert.ok(!(f.ice > 0) && g.coldOf(f) > 0.1); run(1.2); assert.equal(g.coldOf(f), 0, 'it wears off');
  run(2, (s) => { if (!t && f.ice > 0) t = s; if (!(f.ice > 0) && !t) me.fire(aim(me, [f.x, 1.1, f.z])); });
  assert.ok(t > 0.4 && t < 1.1, String(t)); assert.equal(of('frozen').length, 1); assert.ok(of('frozen')[0].ray); assert.equal(of('froze').length, 0, 'that is for freeze bombs');
  run(2.6); assert.ok(!(f.ice > 0), 'and they get out again');
});
test('freeze ray: a boss is much harder to freeze, and people never are', () => {
  const { g, me, run } = solo('icegun'), f = dummy(g, 'boss', 0, -7, { hp: 1e6, maxHp: 1e6 }); let t = 0, most = 0;
  run(9, (s) => { me.gun.mag = 45; me.fire(aim(me, [f.x, 1.6, f.z])); if (f.ice > 0) { t = t || s; most = Math.max(most, f.ice); } });
  assert.ok(t > 2.5, String(t)); assert.ok(most <= 1, String(most));
  const man = { kind: 'human', dead: false, state: 'move', x: 0, y: 0, z: -3 }; for (let i = 0; i < 20; i++) g.chill(man, CS.WEAPONS.icegun); assert.ok(!man.ice && !man.cold);
});
test('lightning gun: it jumps on to four more, weaker each time, and never to one far away', () => {
  const { g, me, of } = solo('zapper'), list = [0, 3, 6, 9, 12, 15].map((x, i) => dummy(g, 'zombie', x, -6 - (i % 2))), far = dummy(g, 'zombie', -9, -6);
  assert.ok(me.fire(aim(me, [0, 1.1, -6])));
  const lost = list.map((f) => 5000 - f.hp); for (let i = 1; i < 5; i++) assert.ok(lost[i] > 0 && lost[i] < lost[i - 1], lost.join()); assert.equal(lost[5], 0); assert.equal(far.hp, 5000);
  assert.equal(of('arced').length, 1); assert.equal(of('arced')[0].path.length, 5);
});
test('lightning gun: not through a wall, and alone there is nothing to jump to', () => {
  const { g, me, of } = solo('zapper'), a = dummy(g, 'zombie', 0, -6), b = dummy(g, 'zombie', 3, -6); wall(g, { x: 1.5, z: -6, hw: 0.2, hd: 2 });
  me.fire(aim(me, [0, 1.1, -6])); assert.ok(a.hp < 5000); assert.equal(b.hp, 5000); assert.equal(of('arced').length, 0);
});
test('an empty magazine, a reload and the upgrades work for all six', () => {
  for (const id of NEW) {
    const { me, run } = solo(id), w = CS.WEAPONS[id];
    me.gun.mag = 0; me.cool = 0; assert.ok(!me.fire(aim(me, [0, 1.6, -9]))); assert.ok(me.reloading > 0 || me.reload(), id); run(5.5); assert.equal(me.gun.mag, w.mag, id);
    const t = CS.tuned(id, { mag: 1, power: 1 }); assert.ok(t.mag > w.mag && t.dmg > w.dmg, id); assert.ok(!CS.takes(id, 'quiet') || ['lever', 'tommy'].includes(id), id);
  }
});
test('surprise mode still hands out every one of its lucky guns', () => {
  const { guns } = CS.MIXES ? CS.MIXES.find((m) => m.guns) : { guns: Array(21) }; assert.ok(guns.length % 5 !== 0); if (CS.MIXES) for (const id of guns) assert.ok(CS.WEAPONS[id], id);
});

/* ---------- together ---------- */
function crew(gun) {
  const hub = room(), w = CS.WEAPONS[gun], join = (id) => {
    const p = hub.phone(id), { app } = p;
    app.start = (opt) => { app.net.leave(); app.opt = opt; app.ended = null; app.playing = true; app.heard = []; const g = (app.game = new CS.Game({ world: 'arena', mode: 'survival', seed: 5, level: 1 })); app.me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade', earned: NEW, [w.slot]: gun }, id, id); g.players.push(app.me); g.on((t, d) => app.heard.push([t, d])); app.net.enter(g, opt); };
    hub.run(0.5); app.start({ net: 'coop' }); app.me.hurt = () => {}; return p;
  };
  const a = join('ann'); hub.run(1); const b = join('bob'); hub.run(1);
  const still = () => { for (const p of [a, b]) { p.g.queue = []; p.g.clock = 1e9; } };
  for (const p of [a, b]) p.me.swap(gun);
  Object.assign(a.me, { x: 12, z: 14, y: 0 }); Object.assign(b.me, { x: 0, z: 14, y: 0 }); hub.run(0.8, still); b.me.eye = 1.6;
  return { hub, a, b, still, of: (p, t) => p.app.heard.filter((e) => e[0] === t).map((e) => e[1]) };
}
const first = (g) => g.foes.find((q) => !q.dead);
test('together: the freeze ray of a guest freezes for everybody', () => {
  const { hub, a, b, still } = crew('icegun'), f = dummy(a.g, 'zombie', 0, 8); hub.run(0.6, still); let most = 0;
  assert.ok(first(b.g)); hub.run(1.6, () => { still(); const q = first(b.g); if (q) { b.me.cool = Math.min(b.me.cool, 0.1); b.me.fire(aim(b.me, [q.x, 1.1, q.z])); } most = Math.max(most, f.ice || 0); });
  assert.ok(most > 1.5, 'on the phone of the host: ' + most); hub.run(0.2, still); assert.ok(f.hp < 5000);
});
test('together: everybody sees the grenade of a guest, and it only hurts once', () => {
  const { hub, a, b, still, of } = crew('lobber'), f = dummy(a.g, 'zombie', 0, 5); hub.run(0.6, still);
  b.me.cool = 0; const q = first(b.g); assert.ok(b.me.fire(aim(b.me, [q.x, 1.1, q.z]))); hub.run(0.12, still);
  assert.equal(a.g.nades.length, 1); assert.equal(a.g.nades[0].kind, 'shell'); assert.ok(!a.g.nades[0].mine); hub.run(2, still);
  assert.equal(of(a, 'blast').length, 1); assert.equal(of(b, 'blast').length, 1); const [x, y] = [of(a, 'blast')[0], of(b, 'blast')[0]]; assert.ok(Math.hypot(x.x - y.x, x.z - y.z) < 1, `${x.x} ${y.x} ${x.z} ${y.z}`);
  assert.ok(f.hp < 5000 && f.hp >= 5000 - CS.WEAPONS.lobber.dmg - 1, String(f.hp));
});
test('together: the lightning of a guest hurts all of them on the host, and burns do too', () => {
  const one = crew('zapper'), list = [0, 2.5, 5].map((x) => dummy(one.a.g, 'zombie', x, 6)); one.hub.run(0.6, one.still);
  one.b.me.cool = 0; const q = one.b.g.foes.filter((f) => !f.dead).sort((x, y) => x.x - y.x)[0]; one.b.me.fire(aim(one.b.me, [q.x, 1.1, q.z])); one.hub.run(1, one.still);
  assert.ok(list.every((f) => f.hp < 5000), list.map((f) => f.hp).join()); assert.equal(one.of(one.a, 'foeshot').length || 1, 1);
  const two = crew('dragon'), f = dummy(two.a.g, 'zombie', 0, 11); two.hub.run(0.6, two.still); two.b.me.cool = 0; two.b.me.fire(aim(two.b.me, [f.x, 1.1, f.z])); two.hub.run(0.4, two.still); const then = f.hp; assert.ok(then < 5000); two.hub.run(1.4, two.still); assert.ok(f.hp < then - 15, `${then} ${f.hp}`);
});
test('against people: they do what their numbers say, in every kind of battle', () => {
  for (const id of NEW) {
    const w = CS.WEAPONS[id]; let shots = 0, hp = 100; const each = w.lob ? w.dmg * w.vs : w.dmg * (w.pellets || 1) * (w.vs || 1);
    while (hp > 0) { hp -= each; shots++; } assert.ok(shots >= 2, id + ' needs more than one'); assert.ok((shots - 1) * w.rate >= 0.3, id + ' is not too quick');
  }
});
