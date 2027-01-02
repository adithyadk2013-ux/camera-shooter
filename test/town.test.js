/* Run with: node --test test/town.test.js - what came with version 2.9: clans, tournaments, gift codes, presents, news and reports.
   What the database allows is in online.test.js; here is what the game makes of it. */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
globalThis.document = { getElementById: () => null };
globalThis.CS = {};
const need = (list) => list.forEach((f) => require(`../web/js/${f}.js`));
need(['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'alive', 'teams']);
const CS = globalThis.CS;
/* These two live in account.js, which needs a browser. */
CS.refused = (e) => e.status === 401;
CS.newId = (n) => 'abcdefghijkl'.slice(0, n);
need(['gifts', 'codes', 'clans', 'cups', 'players', 'news']);

test('presents you give are paid with your own coins, and no app forgets it', () => {
  const p = CS.tidySave({ total: { kills: 5000 } }), had = CS.coins(p);
  p.more.gave = 1200; p.more.treats = 2;
  assert.equal(CS.coins(p), had - 1200 + CS.ROWS.find((r) => r.k === 'treats').coins[0]);
  const back = CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(p))));
  assert.equal(back.more.gave, 1200); assert.equal(back.more.treats, 2); assert.equal(CS.coins(back), CS.coins(p));
  /* The other phone has not heard of it yet. */
  assert.equal(CS.mergeSaves(CS.tidySave({ total: { kills: 5000 } }), back).more.gave, 1200);
  assert.ok(CS.packSave(p).got.every((w) => w.length < 40));
});

test('clan names: letters, numbers and single spaces', () => {
  for (const ok of ['Red Foxes', 'abc', 'Team 7', 'A B C D', 'x'.repeat(16)]) assert.equal(CS.clanFault(ok), '', ok);
  for (const bad of ['', 'ab', 'x'.repeat(17), 'Red!', '<b>hi</b>', 'Füchse', '   ']) assert.ok(CS.clanFault(bad), bad);
  assert.equal(CS.clanKey('  Red   Foxes '), 'red_foxes');
  assert.equal(CS.readClan('red_foxes', { n: '<img>', c: 1 }), null); assert.equal(CS.readClan('Red', { n: 'Red', c: 1 }), null); assert.equal(CS.readClan('red', { n: 'Red', c: 99, s: 5, k: 1 }).name, 'Red');
});

/* The way Firebase would do it, for one clan. */
function town() {
  const db = { clans: {}, members: {}, clanof: {} }, a = Object.assign({ key: 'ann', name: 'Ann', uid: 'u' }, {});
  Object.defineProperties(a, Object.getOwnPropertyDescriptors(CS.ACCOUNT_ADDONS.find((q) => 'clanStep' in q)));
  let fail = 0;
  a.ask = async (path, { method = 'GET', body } = {}) => {
    if (method === 'GET') { const v = path.split('/').reduce((o, k) => (o ? o[k] : null), db); return v ? JSON.parse(JSON.stringify(v)) : null; }
    if (fail-- > 0) throw Object.assign(new Error('no'), { status: 401 });
    for (const [at, v] of Object.entries(body)) { const ks = at.split('/'), last = ks.pop(), o = ks.reduce((q, k) => (q[k] = q[k] || {}), db); if (v === null) delete o[last]; else o[last] = v; }
    const c = db.clans.red, list = Object.values(db.members.red || {});
    if (c) { assert.equal(c.k, list.length); assert.equal(c.s, list.reduce((s, m) => s + m.s, 0)); }
    return null;
  };
  return { db, a, busy: (n) => { fail = n; } };
}
test('the number and the points of a clan always fit its list, whoever comes, goes or gets better', async () => {
  const { db, a, busy } = town(), row = (n, s) => ({ n, s, t: 1 });
  assert.equal(await a.clanStep('red', () => ({ put: { ann: row('Ann', 100) }, set: { n: 'Red', c: 0, o: 'ann', l: false } })), '');
  assert.deepEqual([db.clans.red.k, db.clans.red.s, db.clanof.ann], [1, 100, 'red']);
  assert.equal(await a.clanStep('red', () => ({ put: { ben: row('Ben', 40) } })), ''); assert.equal(await a.clanStep('red', () => ({ put: { ben: row('Ben', 90) } })), ''); assert.equal(db.clans.red.s, 190);
  busy(2); assert.equal(await a.clanStep('red', () => ({ set: { l: true } })), '', 'somebody was faster: it tries again'); assert.equal(db.clans.red.l, true); assert.equal(db.clans.red.k, 2);
  assert.equal(await a.clanStep('red', () => 'This clan is full.'), 'This clan is full.');
  await a.clanStep('red', () => ({ put: { ann: null }, set: { o: 'ben' } })); assert.deepEqual([db.clans.red.k, db.clans.red.o, db.clanof.ann], [1, 'ben', undefined]);
  await a.clanStep('red', () => ({ put: { ben: null } })); assert.equal(db.clans.red, undefined); assert.equal(db.clanof.ben, undefined);
});

test('prizes, codes and gifts: only what the game knows, and it says where it came from', () => {
  const g = { uzi: true, 'j-fire': true, 'g-vest': true, 'c-abcdef': 500, nonsense: true, 'q-new': true, 'c-bad': 5, 'c-abcdeg': -4 };
  assert.deepEqual(CS.readPrize(g).map((q) => q.id || q.coins).sort(), [500, 'j-fire', 'uzi', 'vest'].sort());
  assert.equal(CS.giftLine(CS.readPrize({ 'j-fire': true, 'c-abcdef': 2000 })), 'Fire jacket and 2,000 coins'); assert.equal(CS.giftLine(CS.readPrize({ 'c-abcdef': 2000 })), '2,000 coins');
  const [a, b, c, d] = CS.readGifts({ uzi: { by: 'ben', k: 'PARTY50', t: 4 }, 'e-flip': { by: 'ben', f: 'ann', t: 3 }, 'c-abcdef': { by: 'ben', c: 'cup234', n: 5, t: 2 }, arx: { by: 'zoe', t: 1 } });
  assert.deepEqual([a.name, b.name, c.name, d.name], ['Gift code PARTY50', 'From ann', 'You won the tournament!', '']);
  assert.equal(CS.readGiftCode(' party-50 '), 'PARTY50'); assert.equal(CS.readGiftCode('abc'), ''); assert.equal(CS.readGiftCode('x'.repeat(13)), '');
});

test('tournaments: only on maps this app has, sorted by their end', () => {
  const now = Date.now(), q = (more) => ({ n: 'Cup', w: 'neon', u: now + 1000, g: { uzi: true }, t: 1, ...more });
  const list = CS.readCups({ abc234: q({ u: now + 9000 }), abc235: q({ top: { k: 'ben', n: 'Ben', s: 50 } }), abc236: q({ w: 'atlantis' }), bad: q(), abc237: null });
  assert.deepEqual(list.map((c) => c.id), ['abc235', 'abc234']); assert.equal(list[0].top.name, 'Ben'); assert.equal(CS.readCups(null).length, 0);
  assert.equal(CS.leftOf(now + 59 * 60000), '59 min'); assert.equal(CS.leftOf(now + 90 * 60000), '1 h 30 min'); assert.equal(CS.leftOf(now + 5 * 864e5), '5 days');
});

test('news: the newest first, nothing that is over, and never anything but text', () => {
  const now = 1e12, list = CS.readNews({ aaaaaa: { m: 'old', u: now + 1, t: 1 }, aaaaab: { m: ' new\u202e ', u: now + 1, t: 2 }, aaaaac: { m: 'over', u: now - 1, t: 3 }, x: { m: 'x', u: now + 1, t: 1 }, aaaaad: { m: '', u: now + 1 } }, now);
  assert.deepEqual(list.map((q) => q.text), ['new', 'old']); assert.equal(CS.readNews(null).length, 0);
  assert.equal(CS.REASONS.length, 4); assert.ok(CS.REASONS.length <= 5, 'the database takes numbers up to 4');
});
