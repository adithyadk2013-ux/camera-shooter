/* What is new in 3.6: the rarest things, the clan battles and the tidy video. Run with: node --test test/glow.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'alive', 'gifts', 'wars', 'mp4']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, DAY = 864e5, back = (p) => CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(CS.tidySave(p)))));

/* ---------- the rarest things ---------- */
test('the glow in the dark things are seven, never for sale, and in nothing you can win', () => {
  assert.deepEqual([...CS.CROWN].sort(), ['e-aura', 'e-glow', 'h-glow', 'j-glow', 'k-glow', 's-glow', 'w-glow']);
  const seen = new Set();
  for (let d = CS.today(); d < CS.today() + 500; d++) for (const q of CS.salesOf(d)) seen.add(q.id);
  for (const id of CS.CROWN) {
    assert.ok(!CS.offerOf(CS.good(id)).open, id); assert.ok(!seen.has(id), id); assert.ok(!CS.GIFTS.includes(id), id); assert.match(id, /^[a-z]-(glow|aura)$/, 'the rules of the database look for this');
    for (const b of CS.BUNDLES) assert.ok(!b.things.includes(id), b.name);
  }
  /* Nothing else has a name like that, or nobody else could give it. */
  for (const id of CS.GIFTS) assert.ok(!/^[a-z]-(glow|aura)$/.test(id), id);
});
test('they are worn by whoever was given them, and by nobody else', () => {
  const on = { look: CS.good('s-glow').look, hat: 'h-glow', pack: 'k-glow', win: 'w-glow' }, a = back({ ...on, given: CS.CROWN }), mine = { ...JSON.parse(JSON.stringify(CS.packSave(CS.tidySave({ ...on, given: CS.CROWN })))), given: CS.CROWN };
  assert.deepEqual([a.look, a.hat, a.pack, a.win], [0, '', '', ''], 'the account says what was given, not the save');
  const b = CS.tidySave(mine); assert.deepEqual([b.look, b.hat, b.pack, b.win], [on.look, 'h-glow', 'k-glow', 'w-glow']);
  assert.ok(!b.own.some((id) => CS.CROWN.includes(id))); assert.ok(!CS.tidySave({ own: CS.CROWN }).own.length); assert.ok(CS.owned(b).includes('e-aura'));
  assert.equal(CS.coins(CS.tidySave({ given: CS.CROWN })), CS.coins(CS.tidySave({})), 'a present is not paid for');
});

/* ---------- clan battles ---------- */
const N = 1.8e12, ID = 'mjrwy00qabc', raw = (more) => ({ a: 'foxes', b: 'owls', n: 'Foxes', m: 'Owls', c: 3, e: 7, t: N - DAY, g: N, ...more });
const hit = (c, s, w = 5, more) => ({ n: 'X', c, s, w, t: N, ...more });
test('a battle begins with a yes, lasts two days, and a challenge does not wait for ever', () => {
  const w = CS.readWar(ID, raw()), q = CS.readWar(ID, raw({ g: undefined }));
  assert.equal(CS.warState(q, N), 'asked'); assert.equal(CS.warState(q, N + 2.1 * DAY), 'gone');
  assert.equal(CS.warState(w, N + 1), 'on'); assert.equal(CS.warState(w, N + 2 * DAY - 1), 'on'); assert.equal(CS.warState(w, N + 2 * DAY + 1), 'last'); assert.equal(CS.warState(w, N + 2 * DAY + CS.WAR.late), 'over');
  for (const bad of [null, 5, {}, raw({ a: 'x' }), raw({ b: 'foxes' }), raw({ b: 7 })]) assert.equal(CS.readWar(ID, bad), null);
  assert.equal(CS.readWar('short', raw()), null);
});
test('the best five of each clan are added up, and everybody who played gets coins', () => {
  const w = CS.readWar(ID, raw()), end = N + 3 * DAY, hits = { ann: hit('foxes', 9000), ben: hit('foxes', 8000), cleo: hit('owls', 12000), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ['owl_' + i, hit('owls', i * 100)])), liar: hit('cats', 99999), odd: hit('foxes', '5'), minus: hit('foxes', -5) };
  const t = CS.warTable(w, hits, end);
  assert.equal(t.a.sum, 17000); assert.equal(t.a.list.length, 2); assert.equal(t.b.sum, 12000 + 600 + 500 + 400 + 300); assert.equal(t.lead, 'a'); assert.equal(t.b.list.filter((p) => p.top).length, 5);
  assert.equal(CS.warPrize(w, hits, 'ann', N + DAY), null, 'not before it is over');
  assert.deepEqual(CS.warPrize(w, hits, 'ann', end), { is: 'won', side: 'a', coins: 500 }); assert.deepEqual(CS.warPrize(w, hits, 'owl_1', end), { is: 'lost', side: 'b', coins: 100 }); assert.equal(CS.warPrize(w, hits, 'liar', end), null);
  assert.equal(CS.warPrize(w, { ann: hit('foxes', 50), cleo: hit('owls', 50) }, 'cleo', end).is, 'drew'); assert.equal(CS.warTable(w, null, end).lead, '');
});
test('robots gather points for two days and end where they said', () => {
  const w = CS.readWar(ID, raw({ b: '-', m: 'Robots', l: 1, r: 12000 })); let last = 0;
  for (let h = 0; h <= 50; h++) { const { sum } = CS.warTable(w, {}, N + h * 36e5).b; assert.ok(sum >= last && sum <= 12000); last = sum; }
  assert.equal(CS.warTable(w, {}, N).b.sum, 0); assert.equal(last, 12000); assert.equal(CS.warPrize(w, { ann: hit('foxes', 13000) }, 'ann', N + 3 * DAY).coins, 350);
});
test('what a clan sees: the battle that is on, the newest that is over, and who asks', () => {
  const r = (id, more) => CS.readWar(id, raw(more)), now = N + DAY, list = [r('aaaaaaaaaa1'), r('aaaaaaaaaa2', { g: N - 3 * DAY }), r('aaaaaaaaaa3', { g: undefined, t: now }), r('aaaaaaaaaa4', { g: undefined, t: now, a: 'cats', b: 'foxes' }), r('aaaaaaaaaa5', { g: N - 30 * DAY })], p = CS.warPick(list, 'foxes', now);
  assert.equal(p.on.id, 'aaaaaaaaaa1'); assert.equal(p.over.id, 'aaaaaaaaaa2'); assert.deepEqual(p.sent.map((q) => q.id), ['aaaaaaaaaa3']); assert.deepEqual(p.got.map((q) => q.id), ['aaaaaaaaaa4']);
});
test('the laurel comes with the first battle you win, the flag with the third, and they stay', () => {
  for (const [n, want] of [[0, []], [1, ['h-laurel']], [2, ['h-laurel']], [3, ['h-laurel', 'k-banner']]]) assert.deepEqual(CS.owned(CS.tidySave({ more: { clanwins: n } })).filter((id) => /laurel|banner/.test(id)), want);
  const s = back({ more: { clanwins: 3 }, hat: 'h-laurel', pack: 'k-banner', when: 1798453353000 }); assert.deepEqual([s.more.clanwins, s.hat, s.pack], [3, 'h-laurel', 'k-banner']); assert.equal(CS.tidySave({ hat: 'h-laurel' }).hat, '');
  for (const id of ['h-laurel', 'k-banner']) assert.ok(!CS.offerOf(CS.good(id)).open);
  const sent = CS.packSave(CS.tidySave({ more: { clanwins: 3 } })).got.filter((g) => g.startsWith('$6')); assert.ok(sent.length && sent.every((g) => g.length < 40), 'behind its own mark, so older versions hand it on');
});

/* ---------- the video ---------- */
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], word = (s) => [...s].map((c) => c.charCodeAt(0)), box = (type, ...parts) => { const b = parts.flat(); return [...u32(b.length + 8), ...word(type), ...b]; }, full = (type, flags, ...parts) => box(type, u32(flags), ...parts), zero = (n) => new Array(n).fill(0);
/* Two pieces, as a browser records them: three pictures, then two more, each with a byte of its own in it. */
function pieces() {
  const list = ['stts', 'stsc', 'stco'].flatMap((t) => full(t, 0, u32(0))).concat(full('stsz', 0, u32(0), u32(0)));
  const head = [...box('ftyp', word('iso5'), u32(0), word('iso5')), ...box('moov', full('mvhd', 0, zero(8), u32(1000), u32(0), zero(80)), box('trak', full('tkhd', 0, zero(8), u32(1), zero(4), u32(0), zero(60)), box('mdia', full('mdhd', 0, zero(8), u32(30000), u32(0), zero(4)), full('hdlr', 0, zero(4), word('vide'), zero(12)), box('minf', full('vmhd', 1, zero(8)), box('stbl', full('stsd', 0, u32(0)), list)))), box('mvex', full('trex', 0, u32(1), u32(1), u32(0), u32(0), u32(0x10000))))];
  const piece = (n, at, bytes) => { const make = (from) => box('moof', full('mfhd', 0, u32(n)), box('traf', full('tfhd', 0x20000, u32(1)), full('tfdt', 0, u32(at)), full('trun', 0x000305, u32(bytes.length), u32(from), u32(0x2000000), ...bytes.map((b) => [...u32(1000), ...u32(b.length)])))); return [...make(make(0).length + 8), ...box('mdat', bytes.flat())]; };
  return { head, data: Uint8Array.from([...head, ...piece(1, 0, [[1, 1, 1], [2, 2], [3]]), ...piece(2, 3000, [[4, 4, 4, 4], [5, 5]])]) };
}
const find = (b, path, from = 0, to = b.length) => { const v = new DataView(b.buffer, b.byteOffset), [type, ...more] = path; for (let at = from; at + 8 <= to; at += v.getUint32(at)) if (String.fromCharCode(...b.subarray(at + 4, at + 8)) === type) return more.length ? find(b, more, at + 8, at + v.getUint32(at)) : { v, at: at + 8, end: at + v.getUint32(at) }; return null; };
test('a video in pieces becomes an ordinary one: the same pictures in the same order, with the right length', () => {
  const { data } = pieces(), out = CS.tidyFilm(data), st = (t) => find(out, ['moov', 'trak', 'mdia', 'minf', 'stbl', t]);
  assert.ok(find(data, ['moof'])); assert.equal(find(out, ['moof']), null); assert.equal(find(out, ['moov', 'mvex']), null);
  const z = st('stsz'), n = z.v.getUint32(z.at + 8), sizes = Array.from({ length: n }, (_, i) => z.v.getUint32(z.at + 12 + i * 4)); assert.deepEqual(sizes, [3, 2, 1, 4, 2]);
  const c = st('stco'), first = c.v.getUint32(c.at + 8), second = c.v.getUint32(c.at + 12); assert.equal(c.v.getUint32(c.at + 4), 2);
  assert.deepEqual([...out.subarray(first, first + 6)], [1, 1, 1, 2, 2, 3]); assert.deepEqual([...out.subarray(second, second + 6)], [4, 4, 4, 4, 5, 5]);
  const m = find(out, ['moov', 'mvhd']), s = st('stts'); assert.ok(Math.abs(m.v.getUint32(m.at + 16) - (5000 / 30000) * 1000) <= 1); assert.deepEqual([s.v.getUint32(s.at + 4), s.v.getUint32(s.at + 8), s.v.getUint32(s.at + 12)], [1, 5, 1000]);
  const k = st('stss'); assert.deepEqual([k.v.getUint32(k.at + 4), k.v.getUint32(k.at + 8), k.v.getUint32(k.at + 12)], [2, 1, 4], 'where the whole pictures are');
  assert.equal(CS.tidyFilm(out), out, 'an ordinary one stays as it is');
});
test('a broken video is said to be broken', () => {
  const { head, data } = pieces(); assert.throws(() => CS.tidyFilm(new Uint8Array(20))); assert.throws(() => CS.tidyFilm(data.subarray(0, data.length - 3)));
  assert.equal(CS.tidyFilm(Uint8Array.from(head)).length, head.length); assert.throws(() => CS.tidyFilm(Uint8Array.from([...head, ...box('moof', full('mfhd', 0, u32(1)))])));
});
