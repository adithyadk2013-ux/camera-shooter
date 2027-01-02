/* What came with version 4.5: the umbrella, the jelly grenade and the invisible cloak.
   Run with: node --test test/extras.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'traps', 'reach', 'gadgets', 'extras', 'bullets', 'teams', 'last', 'hide', 'lava', 'mix', 'toss', 'giant', 'paint', 'snow', 'own', 'hotbomb', 'king', 'base', 'quest', 'tower', 'heist', 'bus', 'fold', 'breach', 'alive', 'net']) require('../web/js/' + f + '.js');
const { room, still, battle } = require('./room.js');
const CS = globalThis.CS, { BROLLY: B, JELLY: J, CLOAK: C } = CS, MINE = ['umbrella', 'jelly', 'cloak'], DT = 1 / 60;

function solo({ world = 'camera', mode = 'survival', kit = 'umbrella', spot, bare = true } = {}) {
  const heard = [], g = new CS.Game({ world, mode, seed: 7 }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: kit, earned: MINE }, 'me', 'You');
  g.players.push(me); g.on((type, d) => heard.push([type, d]));
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  g.queue = []; g.foes = [];
  Object.assign(me, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, spot); me.eye = me.y + 1.45;
  return { g, me, heard, of: (type) => heard.filter(([t]) => t === type).map(([, d]) => d) };
}
const look = (me) => ({ o: [me.x, me.eye, me.z], d: [-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch)] });
const run = ({ g, me }, seconds, each, ctl = {}) => { for (let t = 0; t < seconds; t += DT) { if (each) each(t); me.step(DT, { x: 0, y: 0, ...ctl }); g.queue = []; g.clock = 99; g.step(DT); } };
const dummy = (g, kind, x, z, more) => { const f = g.spawn(kind, { x, z }, { hp: 5000, max: 5000, ...more }); f.state = 'move'; f.done = true; g.setHeight(f); return f; };

test('all three are in the shop, a save keeps them, and they have missions', () => {
  for (const id of MINE) { const q = CS.good(id); assert.ok(CS.WEAPONS[id].shop && q && q.price > 1000 && CS.SLOTS[3].picks.includes(id), id); assert.ok(CS.WEAPONS[id].blurb.length < 50); assert.ok(CS.GIFTS.includes(id), id + ' can be a present'); }
  for (const id of ['glove', 'hotbomb', 'sceptre']) assert.ok(CS.WEAPONS[id].hidden && !CS.GOODS.some((g) => g.id === id), id);
  assert.ok(CS.WEAPON_IDS.length < 64, 'a save has one letter for each weapon');
  const save = CS.tidySave({ own: [...MINE, 'a-crown'], more: { shades: 321, boings: 7, pal3: 12007 }, loadout: { utility: 'cloak' }, spray: 'a-crown', when: 5 }), back = CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(save))));
  assert.deepEqual([...MINE, 'a-crown'].filter((id) => !back.own.includes(id)), []); assert.equal(back.more.shades, 321); assert.equal(back.more.pal3, 12007); assert.equal(back.loadout.utility, 'cloak'); assert.equal(back.spray, 'a-crown');
  for (const k of ['jelly', 'shades', 'veils', 'boings']) { const r = CS.ROWS.find((q) => q.k === k); assert.ok(r, k); assert.ok(!/\{n\}/.test(r.say(5)) && !/\{n\}/.test(r.say(1)), r.say(1)); }
});
test('the shop of the day and the missions of the day stay as they were until the 13th of January', () => {
  const first = CS.GOODS.findIndex((g) => g.id === 'umbrella'), where = (id) => CS.GOODS.findIndex((g) => g.id === id), seen = new Set();
  for (let d = CS.NEW_DAYS - 5; d < CS.DAYS_45; d++) assert.ok(CS.salesOf(d).every((s) => where(s.id) < first), String(d));
  for (let d = CS.DAYS_45; d < CS.DAYS_45 + 400; d++) CS.salesOf(d).forEach((s) => seen.add(s.id));
  assert.ok([...seen].some((id) => where(id) >= first));
});

/* ---------- the umbrella ---------- */
test('an open umbrella stops what comes from the front, and nothing from behind', () => {
  const s = solo(), { me, g } = s;
  assert.ok(me.useKit(look(me))); assert.equal(me.shade, 1);
  me.hurt(30, 0, -8); assert.equal(me.hp, 100); assert.equal(s.of('shaded').length, 1);
  me.hurt(30, 6, -3); assert.equal(me.hp, 100, 'a little from the side');
  me.hurt(30, 0, 8); assert.ok(me.hp < 100, 'from behind');
  const hp = me.hp; run(s, 0.4); me.useKit(look(me)); assert.equal(me.shade, 0); me.hurt(10, 0, -8); assert.ok(me.hp < hp, 'closed'); assert.ok(g);
});
test('it turns inside out after a while, and then it takes some time', () => {
  const s = solo({ mode: 'duel' }), { me, g } = s; g.phase = 'fight';
  me.useKit(look(me));
  for (let i = 0; i < 20 && me.shade; i++) me.hurt(20, 0, -8);
  assert.equal(me.shade, 0); assert.equal(s.of('brollytorn').length, 1); assert.ok(me.hp >= 80, 'only what was left over went through: ' + me.hp);
  run(s, 1); assert.equal(me.useKit(look(me)), false); assert.equal(s.of('nobrolly').length, 1);
  run(s, B.torn + 0.2); assert.ok(me.useKit(look(me))); assert.equal(me.shade, 1);
});
test('shooting closes it first', () => {
  const s = solo(), { me } = s; run(s, 0.5); me.useKit(look(me));
  assert.equal(me.fire(look(me)), false); assert.equal(me.shade, 0); const n = me.gun.mag; run(s, 0.3); assert.ok(me.fire(look(me))); assert.equal(me.gun.mag, n - 1);
});
test('from high up you float down, and under a closed one you fall', () => {
  const fall = (open) => { const s = solo({ spot: { y: 8 } }), { me } = s; me.grounded = false; if (open) me.useKit(look(me)); let t = 0; run(s, 9, () => { if (me.y > 0) t += DT; }); return { t, s }; };
  const slow = fall(true), fast = fall(false);
  assert.ok(fast.t < 1.4, 'falling ' + fast.t.toFixed(1)); assert.ok(slow.t > 3.5 && slow.t < 6, 'floating ' + slow.t.toFixed(1)); assert.equal(slow.s.of('floating').length, 1); assert.equal(slow.s.me.y, 0);
});

/* ---------- the jelly ---------- */
test('a thrown jelly lies there for a while and throws you up again and again', () => {
  const s = solo({ kit: 'jelly' }), { me, g } = s;
  run(s, 0.3); me.pitch = -0.5; assert.ok(me.useKit(look(me))); assert.equal(me.kit.count, 2);
  run(s, 2.2); assert.equal(s.of('jelly').length, 1); const q = g.jellies[0]; assert.ok(q && q.y === 0 && q.mine);
  Object.assign(me, { x: q.x, z: q.z, y: 0, vy: 0, grounded: true }); let high = 0;
  run(s, 4, () => { high = Math.max(high, me.y); });
  assert.ok(high > 2.6 && high < 4, 'up to ' + high.toFixed(1)); assert.ok(s.of('boing').filter((d) => d.me).length >= 3);
  run(s, J.lasts); assert.equal(g.jellies.length, 0); assert.equal(s.of('jellygone').length, 1); run(s, 1); assert.equal(me.y, 0);
});
test('zombies bounce on it, it hurts them a bit, and the boss does not care', () => {
  const s = solo({ kit: 'jelly', spot: { x: 0, z: 14 } }), { g } = s;
  const a = dummy(g, 'zombie', 0.3, 0.2), b = dummy(g, 'boss', 0, 1.2); g.addJelly(0, 0, 0, { by: 'me', mine: true, dmg: 60 });
  let high = 0, boss = 0; run(s, 1.5, () => { high = Math.max(high, a.up); boss = Math.max(boss, b.up); });
  assert.ok(high > 1.6, 'up to ' + high.toFixed(1)); assert.equal(boss, 0); assert.ok(a.hp <= 4940); assert.equal(s.of('boing').filter((d) => d.foe === a).length >= 1, true);
  run(s, 2); assert.ok(a.up < 3 && !Number.isNaN(a.x));
  for (let i = 0; i < 9; i++) g.addJelly(i * 3, 0, 0); assert.equal(g.jellies.length, J.most);
});

/* ---------- the cloak ---------- */
test('under the cloak nobody goes after you, until you shoot or the time is up', () => {
  const s = solo({ kit: 'cloak' }), { me, g } = s, z = dummy(g, 'zombie', 0, -7);
  run(s, 0.5); assert.ok(z.z > -7, 'it comes'); assert.ok(me.useKit(look(me))); assert.ok(me.veil > 6);
  const at = z.z; run(s, 2); assert.ok(Math.abs(z.z - at) < 0.3, 'it has lost you'); assert.equal(g.target(z), null);
  assert.ok(me.fire(look(me))); assert.equal(me.veil, 0); assert.equal(g.target(z), me);
  run(s, 1); me.useKit(look(me)); run(s, 7.2); assert.equal(me.veil, 0); assert.equal(s.of('veil').filter((d) => !d.on).length, 2); assert.equal(me.kit.count, 0); assert.equal(me.useKit(look(me)), false);
});
test('somebody right next to you notices you anyway', () => {
  const s = solo({ kit: 'cloak' }), { me, g } = s, z = dummy(g, 'zombie', 0, -C.near + 0.2);
  me.useKit(look(me)); assert.equal(g.target(z), me);
});
test('a bot in a duel shoots at where it saw you last', () => {
  const s = solo({ mode: 'duel', kit: 'cloak' }), { me, g } = s; g.phase = 'fight';
  const f = dummy(g, 'human', 0, -9, { id: 'bot' }); f.hp = f.max = 1e6; run(s, 1.5); const ran = () => { Object.assign(me, { x: 9, z: 6 }); };
  me.hp = 100; me.useKit(look(me)); run(s, 0.1); ran(); const hp = me.hp; run(s, 5, () => ran()); assert.equal(me.hp, hp, 'not one bullet'); assert.ok(f.saw && Math.hypot(f.saw.x, f.saw.z) < 3);
  run(s, 3); assert.equal(f.saw, null);
});
test('in a team battle the bots forget you', () => {
const { g, me, run: go } = battle({ world: 'neon', size: 2 }); me.kit = { id: 'cloak', def: CS.WEAPONS.cloak, count: 2 }; go(0.2); g.phase = 'fight';
  assert.ok(g.rivals(1).includes(me)); me.kitCool = 0; me.useKit(look(me)); assert.ok(!g.rivals(1).includes(me)); assert.ok(g.rivals(1).length > 0);
});

/* ---------- together ---------- */
test('your friends see the umbrella, the cloak and the jelly', () => {
  const hub = room(), a = hub.phone('a'), b = hub.phone('b'); hub.run(0.5); a.app.open({ size: 2 }); hub.run(1); b.app.joinBattle(); hub.run(6); still(a, b);
  const mine = b.g.mySeat.n, seen = () => { const q = a.seat(mine); return q.f || q.body; };
  for (const p of [a, b]) p.g.phase = 'fight';
  b.me.kit = { id: 'umbrella', def: CS.WEAPONS.umbrella, count: Infinity }; b.me.kitCool = 0; assert.ok(b.me.useKit(look(b.me))); hub.run(0.6); assert.equal(seen().shade, 1);
  b.me.kit = { id: 'cloak', def: CS.WEAPONS.cloak, count: 2 }; b.me.kitCool = 0; b.me.useKit(look(b.me)); hub.run(0.6); assert.equal(seen().shade, 0); assert.equal(seen().veil, 1);
  b.me.kit = { id: 'jelly', def: CS.WEAPONS.jelly, count: 2 }; b.me.kitCool = 0; b.me.pitch = -0.4; assert.ok(b.me.useKit(look(b.me))); hub.run(0.2); assert.equal(a.g.nades.length && a.g.nades[0].kind, 'jelly');
  hub.run(3); assert.equal(a.g.jellies.length, 1); assert.equal(b.g.jellies.length, 1); assert.ok(Math.hypot(a.g.jellies[0].x - b.g.jellies[0].x, a.g.jellies[0].z - b.g.jellies[0].z) < 1.2); assert.equal(seen().veil, 0, 'throwing ends the cloak');
});
