/* What hangs from your gun and what your feet leave behind: in the shop, in the save, in a gift, and on the way to your friends. */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, T, room, still } = require('./room');
const charms = CS.GOODS.filter((g) => g.kind === 'charm'), steps = CS.GOODS.filter((g) => g.kind === 'step');

test('fourteen charms and eleven footprints, dearer the rarer they are', () => {
  assert.equal(charms.length, 14); assert.equal(steps.length, 11);
  const order = Object.keys(CS.TIERS).filter((t) => t !== 'owner');
  for (const list of [charms, steps]) {
    for (let i = 1; i < list.length; i++) { assert.ok(list[i].price >= list[i - 1].price, list[i].id); assert.ok(order.indexOf(list[i].tier) >= order.indexOf(list[i - 1].tier), list[i].id); }
    assert.equal(new Set(list.map((g) => g.name)).size, list.length);
  }
  /* The rules of the database let these through as gifts and prizes. */
  for (const g of [...charms, ...steps]) assert.match(g.id, /^([a-z]{2,14}|[abd-z]-[a-z]{2,14}|c-[a-z0-9]{6})$/);
  for (const [no, at, list] of [[CS.charmNo, CS.charmAt, charms], [CS.stepNo, CS.stepAt, steps]]) { for (const g of list) assert.equal(at(no(g.id)), g.id); for (const bad of [undefined, null, -1, 99, 'x', {}, 1.5]) assert.equal(at(bad), ''); }
});

test('a save keeps them on the way to the account and back, and one from before 4.4 stays as it was', () => {
  const a = CS.tidySave({ total: { kills: 300000 }, own: ['p-tiger', 'h-crown', 'd-skull', 'd-gem', 't-fire', 't-paws'], hat: 'h-crown', charm: 'd-skull', step: 't-fire', cuts: { 'd-gem': 2, 't-paws': 1 }, more: { bonus: 90000, duos: 7, holes: 12, flips: 3, bosshouse: 1 }, when: 1798453353000 });
  assert.equal(a.charm, 'd-skull'); assert.equal(a.step, 't-fire');
  const sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
  for (const k of ['own', 'cuts', 'hat', 'charm', 'step', 'more', 'got']) assert.deepEqual(b[k], a[k], k);
  assert.equal(CS.coins(a), CS.coins(b)); assert.ok(sent.got.some((w) => w.startsWith('%4')), 'behind a mark of their own');
  /* Version 4.3 does not know that mark, keeps the words, and hands them on. */
  const rest = CS.tidySave({ ...sent, got: sent.got.filter((w) => !w.startsWith('%4')) });
  assert.ok(rest.own.includes('p-tiger') && rest.own.includes('h-crown') && rest.hat === 'h-crown'); assert.equal(rest.charm || '', ''); assert.equal(rest.more.duos || 0, 0);
  const old = CS.tidySave({ total: { kills: 5000 }, own: ['p-tiger'], more: { bonus: 400 }, when: 5 }); assert.ok(!CS.packSave(old).got.some((w) => w.startsWith('%4')));
  /* You cannot wear what you do not have. */
  assert.equal(CS.tidySave({ own: [], charm: 'd-gem', step: 't-bolt' }).charm || '', ''); assert.equal(CS.tidySave({ own: [], charm: 'd-gem', step: 't-bolt' }).step || '', '');
});

test('the shop of the day keeps its offers until the 9th of January, and then these come in', () => {
  const first = CS.GOODS.findIndex((g) => g.id === 'd-duck'), where = (id) => CS.GOODS.findIndex((q) => q.id === id), seen = new Set();
  for (let d = CS.NEW_DAYS - 5; d < CS.DAYS_44; d++) assert.ok(CS.salesOf(d).every((s) => where(s.id) < first), String(d));
  for (let d = CS.DAYS_44; d < CS.DAYS_44 + 300; d++) CS.salesOf(d).forEach((s) => seen.add(s.id));
  for (const g of [...charms, ...steps]) assert.ok(seen.has(g.id), g.id);
});

test('your friends see them, and nothing odd gets through', () => {
  const hub = room(), a = hub.phone('Ann'), b = hub.phone('Ben'); a.app.set.charm = 'd-duck'; a.app.set.step = 't-fire';
  a.app.open({ size: 2 }); hub.run(0.6); b.app.joinBattle(0); hub.run(0.8); still(a, b); hub.run(3.5);
  const ann = b.g.seatOf('Ann'); assert.equal(ann.body.charm, 'd-duck'); assert.equal(ann.body.step, 't-fire');
  const ben = a.g.seatOf('Ben'); assert.equal(ben.body.charm || '', ''); assert.equal(ben.body.step || '', '');
  const s = b.app.net.people.get('Ann').raw; assert.ok(Number.isInteger(s.hc) && Number.isInteger(s.fs)); assert.ok(hub.most < 3000, 'small enough ' + hub.most);
  a.link.send = (q) => { const p = JSON.stringify({ ...q, hc: '<b>', fs: -4, rd: 99 }); b.mail.push({ at: 0, id: 'Ann', text: p }); };
  hub.run(0.6); assert.equal(ann.body.charm, ''); assert.equal(ann.body.step, ''); assert.ok(ann.body.ride <= 2);
});

test('computer players have some of them too', () => {
  for (const id of T.charms) if (id) assert.ok(CS.good(id), id);
  for (const id of T.steps) if (id) assert.ok(CS.good(id), id);
  assert.equal(T.charms.length, T.bots.length); assert.equal(T.steps.length, T.bots.length);
});
