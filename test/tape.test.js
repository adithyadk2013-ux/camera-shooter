/* What is new in 4.2.1: recording everything. Run with: node --test test/tape.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), web = path.join(__dirname, '..', 'web');
globalThis.window = globalThis;
for (const f of ['data', 'controls', 'mp4']) require(`../web/js/${f}.js`);
const CS = globalThis.CS;
CS.device = CS.device || { kind: 'web' }; CS.store = CS.store || { get: () => null, set() {} };
require('../web/js/record.js');

const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], word = (s) => [...s].map((c) => c.charCodeAt(0)), box = (type, ...parts) => { const b = parts.flat(); return [...u32(b.length + 8), ...word(type), ...b]; }, full = (type, flags, ...parts) => box(type, u32(flags), ...parts), zero = (n) => new Array(n).fill(0);
/* What a browser delivers: how it begins, then pieces with a picture track and a sound track. look: which kind of picture. */
const head = (look = 0) => {
  const list = () => ['stts', 'stsc', 'stco'].flatMap((t) => full(t, 0, u32(0))).concat(full('stsz', 0, u32(0), u32(0)));
  const trak = (id, kind, scale) => box('trak', full('tkhd', 0, zero(8), u32(id), zero(4), u32(0), zero(60)), box('mdia', full('mdhd', 0, zero(8), u32(scale), u32(0), zero(4)), full('hdlr', 0, zero(4), word(kind), zero(12)), box('minf', kind === 'vide' ? full('vmhd', 1, zero(8)) : full('smhd', 0, zero(4)), box('stbl', full('stsd', 0, u32(0), look), list()))));
  const trex = (id, dur) => full('trex', 0, u32(id), u32(1), u32(dur), u32(0), u32(id === 1 ? 0x1010000 : 0x2000000));
  return Uint8Array.from([...box('ftyp', word('iso5'), u32(0), word('iso5')), ...box('moov', full('mvhd', 0, zero(8), u32(1000), u32(0), zero(80)), trak(1, 'vide', 30000), trak(2, 'soun', 48000), box('mvex', trex(1, 1000), trex(2, 960)))]);
};
/* key: begins with a whole picture. */
const piece = (n, at, films, sounds, key = true) => {
  const make = (a, b) => box('moof', full('mfhd', 0, u32(n)),
    box('traf', full('tfhd', 0x20000, u32(1)), full('tfdt', 0, u32(at * 1000)), key ? full('trun', 0x205, u32(films.length), u32(a), u32(0x2000000), films.map((q) => u32(q.length)).flat()) : full('trun', 0x201, u32(films.length), u32(a), films.map((q) => u32(q.length)).flat())),
    box('traf', full('tfhd', 0x20000, u32(2)), full('tfdt', 0, u32(at * 1600)), full('trun', 0x201, u32(sounds.length), u32(b), sounds.map((q) => u32(q.length)).flat())));
  const from = make(0, 0).length + 8;
  return Uint8Array.from([...make(from, from + films.flat().length), ...box('mdat', films.flat(), sounds.flat())]);
};
const cat = (...all) => Uint8Array.from(all.flatMap((b) => [...b]));
/* Reads a finished video the way a player does: every picture and sound, with its time. */
const watch = (b) => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), kids = (from, to) => { const out = []; for (let at = from; at + 8 <= to; at += v.getUint32(at)) out.push({ type: String.fromCharCode(...b.subarray(at + 4, at + 8)), at: at + 8, end: at + v.getUint32(at) }); return out; };
  const top = kids(0, b.length), moov = top.filter((q) => q.type === 'moov'), get = (q, ...way) => way.reduce((x, t) => x && kids(x.at, x.end).find((c) => c.type === t), q), n = (q, i) => v.getUint32(q.at + 4 + i * 4);
  assert.equal(top[0].type, 'ftyp'); assert.equal(moov.length, 1); assert.equal(top.at(-1).end, b.length); assert.ok(!top.some((q) => q.type === 'moof'));
  return { top: top.map((q) => q.type), long: n(get(moov[0], 'mvhd'), 3), tracks: kids(moov[0].at, moov[0].end).filter((q) => q.type === 'trak').map((t) => {
    const st = (x) => get(t, 'mdia', 'minf', 'stbl', x), sizes = Array.from({ length: n(st('stsz'), 1) }, (_, i) => n(st('stsz'), 2 + i)), places = Array.from({ length: n(st('stco'), 0) }, (_, i) => n(st('stco'), 1 + i)), runs = Array.from({ length: n(st('stsc'), 0) }, (_, i) => [n(st('stsc'), 1 + i * 3), n(st('stsc'), 2 + i * 3)]);
    const times = []; let clock = 0; for (let i = 0; i < n(st('stts'), 0); i++) for (let j = 0; j < n(st('stts'), 1 + i * 2); j++) { times.push(clock); clock += n(st('stts'), 2 + i * 2); }
    const bits = []; places.forEach((p, i) => { let many = 0; for (const [from, q] of runs) if (i + 1 >= from) many = q; for (let j = 0; j < many; j++) { bits.push([...b.subarray(p, p + sizes[bits.length])]); p += sizes[bits.length - 1]; } });
    return { bits, times, clock, keys: st('stss') ? Array.from({ length: n(st('stss'), 0) }, (_, i) => n(st('stss'), 1 + i)) : null };
  }) };
};
/* The way record.js uses it. cut: how big the bits are that arrive. most: how big a file may get. */
const film = (stream, { cut = stream.length, most = Infinity } = {}) => {
  let t = new CS.LongFilm(), out = [t.top]; const files = [], end = () => { files.push(cat(...out, t.tail())); };
  for (let i = 0; i < stream.length; i += cut) for (const q of t.feed(stream.slice(i, i + cut))) {
    if (q.head) { if (!t.begin(q.head)) { end(); t = new CS.LongFilm(q.head); out = [t.top]; } continue; }
    if (t.size && q.key && t.size + q.data.length > most) { end(); t = t.next(); out = [t.top]; }
    out.push(q.data); t.take(q.moof, q.data.length);
  }
  end();
  return { files, t };
};
const A = [[1, 1, 1], [2, 2], [3]], B = [[4, 4, 4, 4], [5, 5]], S1 = [[101], [102], [103, 103], [104], [105]], S2 = [[106], [107, 107, 107], [108]];

test('a long video: every picture and sound is where the list says, however the bytes arrive', () => {
  const stream = cat(head(), piece(1, 0, A, S1), piece(2, 3, B, S2, false));
  for (const cut of [1, 7, 100, 333, stream.length]) {
    const { files: [f], t } = film(stream, { cut }), w = watch(f), [p, s] = w.tracks;
    assert.deepEqual(w.top, ['ftyp', 'mdat', 'mdat', 'moov']);
    assert.deepEqual(p.bits, [...A, ...B]); assert.deepEqual(s.bits, [...S1, ...S2]);
    assert.deepEqual(p.times, [0, 1000, 2000, 3000, 4000]); assert.deepEqual(p.keys, [1]); assert.equal(s.keys, null, 'every sound stands for itself');
    assert.ok(Math.abs(w.long - 167) <= 1, w.long); assert.ok(Math.abs(t.time - 8 * 0.02) < 0.01);
  }
});
test('after a break it goes on in the same video, right behind what was there', () => {
  const { files } = film(cat(head(), piece(1, 0, A, S1), head(), piece(1, 0, B, S2))), w = watch(files[0]), [p, s] = w.tracks;
  assert.equal(files.length, 1); assert.deepEqual(p.bits, [...A, ...B]); assert.deepEqual(s.bits, [...S1, ...S2]); assert.deepEqual(p.keys, [1, 4]);
  for (const t of [p, s]) assert.ok(t.times.every((x, i) => !i || x > t.times[i - 1]), String(t.times));
  /* The sound was a little longer than the pictures. Both begin again together. */
  assert.ok(Math.abs(p.times[3] / 30000 - s.times[5] / 48000) < 0.001);
});
test('another kind of picture gets a file of its own, and a file that is full makes room for the next', () => {
  const two = film(cat(head(), piece(1, 0, A, S1), head(9), piece(1, 0, B, S2))).files.map(watch);
  assert.deepEqual(two.map((w) => w.tracks[0].bits), [A, B]);
  const many = film(cat(head(), piece(1, 0, A, S1), piece(2, 3, B, S2, false), piece(3, 5, A, S1), piece(4, 8, B, S2)), { most: 60 }).files.map(watch);
  assert.deepEqual(many.map((w) => w.tracks[0].bits), [[...A, ...B], A, B], 'only cut where a whole picture is'); assert.ok(many.every((w) => w.tracks[0].times[0] === 0 && w.tracks[0].keys[0] === 1 && w.long < 200));
});
test('the list can be had at any time, and what comes later goes behind it', () => {
  const t = new CS.LongFilm(), out = [t.top], add = (b) => { for (const q of t.feed(b)) if (q.head) t.begin(q.head); else { out.push(q.data); t.take(q.moof, q.data.length); } };
  assert.equal(t.tail(), null); assert.equal(t.time, 0); add(head()); assert.equal(t.tail(), null, 'nothing to see yet');
  add(piece(1, 0, A, S1)); const first = t.tail(); assert.deepEqual(watch(cat(...out, first)).tracks[0].bits, A);
  /* The way the Android app does it: the old list becomes empty space. */
  out.push(first); t.size += first.length; add(piece(2, 3, B, S2)); const last = t.tail(); first.set(word('free'), 4);
  const w = watch(cat(...out, last)); assert.deepEqual(w.top, ['ftyp', 'mdat', 'free', 'mdat', 'moov']); assert.deepEqual(w.tracks.map((q) => q.bits), [[...A, ...B], [...S1, ...S2]]);
});
test('a video of another sort is noticed at once', () => {
  assert.throws(() => new CS.LongFilm().feed(Uint8Array.from([...box('ftyp', word('mp42')), ...u32(9e6), ...word('mdat'), 1, 2, 3])), /another sort/);
  assert.throws(() => new CS.LongFilm().feed(Uint8Array.from([...u32(0), ...word('mdat'), 1, 2, 3])));
  const t = new CS.LongFilm(), p = piece(1, 0, A, S1); t.begin(head().slice(20)); assert.throws(() => t.take(p.slice(0, new DataView(p.buffer).getUint32(0)), 12), /missing/);
});
test('an hour of it: the list stays small, and beyond four gigabytes it still finds everything', () => {
  const t = new CS.LongFilm(head().slice(20)), films = Array.from({ length: 30 }, (_, i) => (i ? [1] : [1, 1])), sounds = Array.from({ length: 50 }, () => [1]), one = piece(1, 0, films, sounds), at = new DataView(one.buffer).getUint32(0), moof = one.slice(0, at), v = new DataView(moof.buffer);
  const spots = []; for (let i = 0; i + 4 <= moof.length; i++) if (String.fromCharCode(...moof.subarray(i, i + 4)) === 'tfdt') spots.push(i + 8);
  for (let s = 0; s < 3600; s++) { v.setUint32(spots[0], s * 30000); v.setUint32(spots[1], s * 48000); t.take(moof, 1.5e6); }
  const b = t.tail(), text = Buffer.from(b).toString('latin1'); assert.ok(Math.abs(t.time - 3600) < 0.1, t.time); assert.ok(b.length < 1.8e6, b.length); assert.ok(text.includes('co64') && !text.includes('stco'));
  const i = text.indexOf('co64'), w = new DataView(b.buffer); assert.equal(w.getUint32(i + 8), 3600); const last = i + 12 + 3599 * 8; assert.equal(w.getUint32(last) * 4294967296 + w.getUint32(last + 4), t.top.length + 3599 * 1.5e6 + 8);
});

test('how big the video gets, and how its time is written', () => {
  for (const [w, h, o, want] of [[844, 390, {}, [1392, 640]], [390, 844, {}, [640, 1392]], [1366, 768, {}, [1280, 720]], [667, 375, {}, [1280, 720]], [1920, 1080, { big: true, ratio: 1 }, [1920, 1080]], [1366, 768, { big: true, ratio: 1 }, [1366, 768]], [1366, 768, { big: true, ratio: 2 }, [1920, 1078]], [3840, 2160, { big: true, ratio: 1 }, [1920, 1080]], [1920, 1080, {}, [1280, 720]]]) assert.deepEqual(CS.recSize(w, h, o), want, `${w} by ${h}`);
  for (const w of [320, 568, 667, 740, 915, 1024, 2000]) for (const h of [300, 390, 768, 1200]) { const [a, b] = CS.recSize(w, h); assert.ok(a * b <= 1280 * 720 && a % 16 === 0 && b % 16 === 0 && a * b > 1280 * 720 * 0.88 && Math.abs(a / b / (w / h) - 1) < 0.012, `${w} by ${h}: ${a} by ${b}`); }
  assert.deepEqual([0, 9.9, 60, 754, 3600, 7325].map(CS.recClock), ['0:00', '0:09', '1:00', '12:34', '1:00:00', '2:02:05']);
});
test('the key for it is O, and gives way to a key you had already chosen', () => {
  assert.deepEqual(CS.readKeys().record, ['KeyO', 'O']); assert.equal(CS.actionOf(CS.readKeys(), 'KeyO'), 'record');
  const mine = CS.readKeys({ ...CS.plainKeys(), record: undefined, reload: ['KeyO', 'O'] }); assert.deepEqual(mine.reload, ['KeyO', 'O']); assert.ok(mine.record[0] && mine.record[0] !== 'KeyO'); assert.equal(new Set(Object.values(mine).map((k) => k[0]).filter(Boolean)).size, Object.values(mine).filter((k) => k[0]).length);
});
test('everything it needs is on the page and in the app', () => {
  const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(web, 'js', 'record.js'), 'utf8'), at = (f) => html.indexOf(`js/${f}.js`);
  for (const [, id] of js.matchAll(/\$\('([a-z]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
  for (const id of ['recgo', 'recset', 'recpill', 'taped']) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(at('film') < at('record') && at('mp4') < at('record') && at('painter') < at('record') && at('record') < at('menu') && at('record') < at('main'));
  const java = fs.readFileSync(path.join(__dirname, '..', 'android/app/src/main/java/app/camerashooter/Bridge.java'), 'utf8'), asked = new Set([...js.matchAll(/AN\.(tape\w+)\(/g)].map((q) => q[1])); assert.equal(asked.size, 5);
  for (const f of asked) assert.match(java, new RegExp(`@JavascriptInterface\\s*(public )?[\\s\\S]{0,40}\\b${f}\\(`), f);
  assert.equal(java.match(/tapeAdd\(([^)]*)\)/)[1].split(',').length, 2); assert.equal(java.match(/tapeSeal\(([^)]*)\)/)[1].split(',').length, 2);
});
