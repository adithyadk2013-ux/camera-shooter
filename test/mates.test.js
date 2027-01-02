/* Missions with a friend (mates.js), stickers (sprays.js) and what goes with them. */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, room } = require('./room.js');
require('../web/js/controls.js'); require('../web/js/mates.js');
const ADD = CS.ADDONS.find((a) => a.mateCount), DAY = CS.today();

test('three friend missions a day, the same for everybody, never two of a kind, and all of them come round', () => {
  const seen = new Set();
  for (let d = DAY; d < DAY + 30; d++) {
    const list = CS.mates(d);
    assert.equal(list.length, 3); assert.equal(new Set(list.map((m) => m.k)).size, 3); assert.deepEqual(list, CS.mates(d));
    assert.ok(list[0].coins < list[1].coins && list[1].coins < list[2].coins);
    for (const m of list) { seen.add(m.text); assert.ok(m.n > 0 && m.n < 1000, m.text); assert.ok([...CS.COUNTED, ...CS.TALLY, 'kills'].includes(m.k), m.k); assert.equal(m.same, ['waves', 'boss', 'floors', 'heists', 'buses', 'diners', 'teams', 'duos'].includes(m.k)); }
  }
  assert.ok(seen.size >= 26, String(seen.size));
});

test('a friend mission pays once, is saved, and an old day counts for nothing', () => {
  const more = {}, m = CS.mates(DAY)[1];
  assert.deepEqual(CS.mateAt(more), [0, 0, 0]);
  if (m.n > 1) { assert.deepEqual(CS.countMates(more, m.k, m.n - 1).news, []); assert.equal(CS.mateAt(more)[1], m.n - 1); }
  assert.deepEqual(CS.countMates(more, m.k, 5).news, [m]); assert.equal(CS.mateAt(more)[1], m.n);
  assert.deepEqual(CS.countMates(more, m.k, 5).news, []);
  assert.deepEqual(CS.mateAt(more, DAY + 1), [0, 0, 0]);
  for (const i of [0, 2]) { const q = CS.mates(DAY)[i], r = CS.countMates(more, q.k, q.n); assert.equal(r.news.length, 1); assert.equal(r.all, i === 2); }
  /* On another phone too: the best of both. */
  const a = CS.tidySave(CS.packSave(CS.tidySave({ more }))); assert.deepEqual(CS.mateAt(a.more), CS.mates(DAY).map((q) => q.n));
  const b = {}; CS.countMates(b, m.k, 1); const both = CS.mergeSaves ? CS.mergeSaves(a, CS.tidySave({ more: b })) : a; assert.equal(CS.mateAt(both.more)[1], m.n);
});

/* A phone in the room that counts friend missions. */
const mate = (p) => {
  const { app } = p; app.set.more = app.set.more || {}; app.told = [];
  Object.defineProperties(app, Object.getOwnPropertyDescriptors({ ...ADD, mateHere: undefined })); Object.defineProperty(app, 'mateHere', Object.getOwnPropertyDescriptor(ADD, 'mateHere'));
  app.save = () => {}; app.missions = () => {}; app.buzz = () => {}; app.hud = { tip: (t) => app.told.push(t) }; app.sound = { play() {} };
  return p;
};

test('what two friends do counts together on both phones, and both get the coins', () => {
  const day = CS.today(), i = CS.mates(day).findIndex((m) => !m.same), m = CS.mates(day)[i], hub = room(), a = mate(hub.phone('ann')), b = mate(hub.phone('bob'));
  a.app.open({ kind: 'fight', size: 2 }); hub.run(1.5);
  a.app.mate(m.k, 3); assert.equal(CS.mateAt(a.app.set.more)[i], 0, 'not alone, and not with computer players');
  b.app.joinBattle(a.me && a.g.side); hub.run(2);
  const same = a.g.side === b.g.side; if (!same) { assert.equal(a.app.mateHere, null); return; }
  assert.equal(a.app.mateHere.id, 'bob'); assert.equal(b.app.mateHere.id, 'ann');
  const half = Math.floor(m.n / 2);
  for (let k = 0; k < half; k++) { a.app.mate(m.k, 1); hub.run(0.05); }
  hub.run(1); assert.equal(CS.mateAt(a.app.set.more)[i], half); assert.equal(CS.mateAt(b.app.set.more)[i], half);
  for (let k = half; k < m.n; k++) { b.app.mate(m.k, 1); hub.run(0.05); }
  hub.run(1);
  for (const p of [a, b]) { assert.equal(CS.mateAt(p.app.set.more)[i], m.n); assert.equal(p.app.set.more.bonus, m.coins); assert.equal(p.app.set.more.pals, 1); assert.equal(p.app.told.length, 1); }
  assert.match(a.app.told[0], /for you and bob/);
  a.app.mate(m.k, 9); hub.run(1); assert.equal(b.app.set.more.bonus, m.coins);
});

test('odd words from another phone do no harm to the friend missions', () => {
  const hub = room(), a = mate(hub.phone('ann')), p = { id: 'x', inGame: true };
  for (const odd of [undefined, 5, 'x', [1], [DAY, 1, 2], [DAY, 1, 2, '3'], [DAY, -1, 0, 0], [DAY, 1e9, 0, 0], [DAY, NaN, 1, 1]]) a.app.mateHear(p, odd);
  assert.deepEqual(p.mated, [DAY, 0, 0, 0]); assert.deepEqual(CS.mateAt(a.app.set.more), [0, 0, 0]);
});

test('stickers: one key of their own, a free one if that was taken, and a place in the shop', () => {
  assert.deepEqual(CS.readKeys().spray, ['KeyX', 'X']);
  for (const kept of [{ reload: ['KeyX', 'X'] }, { jump: ['KeyX', 'X'], photo: ['KeyB', 'B'] }]) { const mine = CS.readKeys(kept), used = Object.values(mine).map((k) => k[0]).filter(Boolean); assert.ok(mine.spray[0] && mine.spray[0] !== 'KeyX'); assert.equal(new Set(used).size, used.length); for (const id in kept) assert.deepEqual(mine[id], kept[id]); }
  assert.ok(CS.AT_ONCE.includes('spray'));
  assert.equal(CS.SPRAY_LIST.length, 13);
  for (const id of CS.SPRAY_LIST) { assert.match(id, /^a-[a-z]{2,14}$/); assert.equal(CS.sprayAt(CS.sprayNo(id)), id); const s = CS.tidySave(CS.packSave(CS.tidySave({ own: [id], spray: id }))); assert.equal(s.spray, id); assert.ok(s.own.includes(id)); }
  assert.equal(CS.tidySave({ spray: 'a-crown', own: [] }).spray, ''); assert.equal(CS.sprayNo(''), 0); assert.equal(CS.sprayAt(99), '');
});
