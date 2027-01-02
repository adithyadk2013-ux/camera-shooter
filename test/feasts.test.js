/* Run with: node --test test/feasts.test.js - the holidays of version 3.7: when they are, what they sell, what you can find, and that saves stay whole. */
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'days', 'rules', 'teams', 'fold', 'breach', 'alive', 'controls']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, day = (y, m, d) => new Date(y, m - 1, d, 12), quiet = () => false;
const NEW = CS.FEAST_IDS.filter((id) => id !== 'newyear');

test('every holiday comes by itself on its own days, and nothing is on in between', () => {
  const on = (y, m, d) => CS.feastOf(quiet, day(y, m, d));
  for (let y = 2026; y < 2037; y++) {
    assert.equal(on(y, 2, 14), 'valentine'); assert.equal(on(y, 10, 31), 'halloween'); assert.equal(on(y, 12, 24), 'christmas'); assert.equal(on(y, 12, 31), 'newyear'); assert.equal(on(y, 1, 1), 'newyear');
    assert.equal(on(y, 7, 15), ''); assert.equal(on(y, 12, 28), ''); assert.equal(on(y, 9, 1), '');
    const e = CS.easter(y); assert.ok(e, String(y));
  }
  for (const [y, m, d] of [[2027, 3, 28], [2028, 4, 16], [2029, 4, 1], [2030, 4, 21], [2031, 4, 13], [2035, 3, 25]]) { assert.deepEqual(CS.easter(y), [m, d]); const id = on(y, m, d); assert.equal(id, 'easter'); assert.ok(on(y, m, d - 2)); }
  for (const [y, m, d] of [[2027, 3, 22], [2028, 3, 11], [2029, 3, 1]]) assert.equal(on(y, m, d), 'holi');
  for (const [y, m, d] of [[2028, 10, 17], [2029, 11, 5], [2027, 10, 29]]) assert.equal(on(y, m, d), 'diwali');
  /* Never most of the year. */
  let n = 0; for (let i = 0; i < 365; i++) if (CS.feastOf(quiet, new Date(2027, 0, 1 + i, 12))) n++;
  assert.ok(n > 20 && n < 45, String(n));
});

test('a super admin decides: what was started wins over the calendar, and a stopped day stays quiet', () => {
  const only = (...k) => (q) => k.includes(q);
  for (const id of CS.FEAST_IDS) { assert.equal(CS.feastOf(only(id), day(2027, 7, 1)), id); assert.equal(CS.feastOf(only(id), day(2027, 12, 25)), id); }
  assert.equal(CS.feastOf(only('nochristmas'), day(2027, 12, 25)), ''); assert.equal(CS.feastOf(only('noparty'), day(2027, 12, 31)), ''); assert.equal(CS.feastOf(only('noparty'), day(2027, 12, 25)), 'christmas');
  for (const id of CS.FEAST_IDS) { const f = CS.FEASTS[id]; for (const k of [id, f.off]) assert.match(k, /^[a-z]{3,12}$/, 'the database takes this kind of word'); assert.ok(f.name && f.text && f.when && f.thing.length === 2); }
});

test('there is one present for each holiday and year', () => {
  const more = {};
  for (const id of CS.FEAST_IDS) {
    const now = id === 'newyear' ? day(2027, 12, 31) : day(2027, 12, 25);
    assert.ok(CS.presentWaits(id, more, now)); more[CS.FEASTS[id].year] = CS.feastYear(id, now); assert.ok(!CS.presentWaits(id, more, now));
    assert.ok(CS.presentWaits(id, more, day(2028, id === 'newyear' ? 12 : 11, 30)), 'the next year there is another one');
  }
  assert.ok(!CS.presentWaits('', more)); assert.equal(more.nyear, 2028, 'the present of New Year counts the year that begins');
});

test('what a holiday sells is for sale only then, never in the shop of the day, and fits the database', () => {
  for (const id of NEW) {
    const list = CS.GOODS.filter((g) => g.season === id); assert.ok(list.length >= 2 && list.length <= 5, id);
    for (const g of list) {
      for (const s of ['', 'newyear', ...NEW]) { CS.season = s; assert.equal(CS.offerOf(g).open, s === id, `${g.id} in ${s}`); }
      assert.ok(g.price >= 400 && g.name && (g.kind === 'paint' || g.kind === 'jacket' || CS.TIERS[g.tier]), g.id); assert.ok(CS.GIFTS.includes(g.id)); assert.match(g.id, /^([a-z]{2,14}|[abd-z]-[a-z]{2,14})$/);
    }
  }
  CS.season = '';
  for (let d = CS.today(); d < CS.today() + 120; d++) assert.ok(CS.salesOf(d).every((q) => !CS.good(q.id).season));
});

const dressed = (more = {}) => CS.tidySave({ total: { kills: 300000 }, own: ['bat', 'h-crown', ...CS.GOODS.filter((g) => g.season).map((g) => g.id)], more: { hunted: 77, yvalentine: 2027, ychristmas: 2028, yholi: 2029 }, when: 1798453353000, ...more });
test('everything new is worn, travels to the account and comes back the same', () => {
  for (const g of CS.GOODS.filter((q) => q.season)) {
    const wear = { hat: { hat: g.id }, pack: { pack: g.id }, win: { win: g.id }, edge: { edge: g.id }, jacket: { look: g.look }, suit: { look: g.look } }[g.kind] || {};
    const a = dressed(wear), sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
    for (const k of Object.keys(wear)) assert.equal(a[k], wear[k], `${g.id} ${k}`);
    for (const k of ['own', 'look', 'pack', 'hat', 'win', 'edge', 'more']) assert.deepEqual(b[k], a[k], `${g.id} ${k}`);
    assert.equal(CS.coins(a), CS.coins(b)); assert.ok(sent.look < 6, 'older apps only see a jacket they know');
    assert.ok(sent.got.every((w) => w.length < 40)); assert.ok(JSON.stringify(sent).length < 3000);
  }
});
test('version 3.6 leaves the new words alone and keeps everything else, and two phones add up', () => {
  const a = dressed({ hat: 'h-santa', pack: 'k-sack' }), sent = CS.packSave(a), fresh = sent.got.filter((g) => g.startsWith('$7'));
  assert.ok(fresh.length >= 2);
  const rest = CS.tidySave({ ...sent, got: sent.got.filter((g) => !g.startsWith('$7')) });
  assert.ok(rest.own.includes('h-crown') && !rest.own.includes('h-santa')); assert.equal(rest.total.kills, 300000);
  for (const w of sent.got.filter((g) => /^(#|\$[1-6])/.test(g))) assert.ok(!fresh.includes(w));
  const x = dressed({ own: ['h-witch'], more: { hunted: 12, yeaster: 2028 } }), y = dressed({ own: ['h-chick'], more: { hunted: 30, ydiwali: 2027 } }), both = CS.mergeSaves(x, y);
  assert.ok(both.own.includes('h-witch') && both.own.includes('h-chick')); assert.equal(both.more.hunted, 30); assert.equal(both.more.yeaster, 2028); assert.equal(both.more.ydiwali, 2027);
  assert.ok(CS.coins(CS.tidySave({ total: { kills: 5000 }, own: ['bat'] })) >= 0);
});
test('what 3.6 saved is exactly what 3.7 reads', () => {
  const before = { total: { kills: 1234, duels: 4, games: 9 }, tally: { heads: 300, boss: 6 }, more: { zombies: 900, waves: 40, nyear: 2027, bonus: 500 }, own: ['bat', 'p-snow', 'h-year'], got: ['First Blood', 'Boss Down'] }, s = CS.tidySave(before);
  assert.deepEqual(s.own, ['bat', 'p-snow', 'h-year']); assert.equal(s.more.nyear, 2027); assert.equal(s.more.bonus, 500); assert.ok(!CS.presentWaits('newyear', s.more, day(2026, 12, 31)));
});

test('ten hidden things on every map, all of them where you can walk', () => {
  for (const world of CS.PLACES) for (let seed = 1; seed <= 6; seed++) {
    const g = new CS.Game({ world, mode: 'survival', seed, level: 1 }), spots = CS.huntSpots(g, seed), again = CS.huntSpots(g, seed);
    assert.equal(spots.length, CS.HUNT.all, `${world} ${seed}`); assert.deepEqual(spots, again, 'everybody in a room has the same ones');
    const way = g.grid.flood(g.start.x, g.start.z, new Uint16Array(g.grid.n * g.grid.n));
    for (const q of spots) {
      const i = g.grid.at(q.x), j = g.grid.at(q.z); assert.ok(way[j * g.grid.n + i] < 65535, `${world} ${seed}: you can get there`);
      assert.ok(Math.abs(q.x) < g.half && Math.abs(q.z) < g.half); assert.ok(Math.hypot(q.x - g.start.x, q.z - g.start.z) >= 4);
      for (const o of spots) if (o !== q) assert.ok(Math.hypot(o.x - q.x, o.z - q.z) >= 3);
    }
  }
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(CS.huntShows), [3, 5, 7, 9, 10, 10]);
});

test('the melodies fill their bars, and every note can be played on a small speaker', () => {
  CS.Music = { songs: {} }; globalThis.window = globalThis.window || globalThis; window.CS = CS; require('../web/js/tunes.js');
  for (const id of CS.FEAST_IDS) {
    const s = CS.Music.songs[id]; assert.ok(s, id); assert.equal(s.line.end, s.bars * 4, id); assert.ok(s.line.every(([k, n, len]) => k >= 0 && n >= 59 && n <= 90 && len > 0), id);
    const secs = s.bars * 4 * 60 / s.bpm; assert.ok(secs > 30 && secs < 48, `${id} ${secs}`);
    let count = 0; const b = new Proxy({}, { get: (o, k) => (t, ...rest) => { count++; assert.ok(t >= 0 && t < secs + 0.01 && rest.flat().every((v) => v === undefined || typeof v === 'boolean' || Number.isFinite(v)), `${id} ${String(k)} ${t}`); } });
    s.write(b, (bar, k) => (bar * 4 + k) * 60 / s.bpm, 60 / s.bpm, 0); assert.ok(count > 200 && count < 2600, `${id} ${count}`);
  }
});
