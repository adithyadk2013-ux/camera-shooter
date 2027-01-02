/* What came with version 3.8: the monster book, the present of the day, photo mode and the pace. Run with: node --test test/book.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'teams', 'last', 'hide', 'lava', 'mix', 'fold', 'breach', 'alive']) require(`../web/js/${f}.js`);
globalThis.window = globalThis;
require('../web/js/gifts.js');
/* The page parts only need these to be there. */
globalThis.THREE = { MeshBasicMaterial: class {}, Color: class {} };
globalThis.document = { getElementById: () => null, body: { classList: { add() {}, remove() {} } } };
globalThis.innerWidth = 800; globalThis.innerHeight = 400;
const CS = globalThis.CS;
require('../web/js/replay.js');
CS.Mirror = class {};
require('../web/js/book.js');
require('../web/js/photo.js');
require('../web/js/pace.js');

const save = (more = {}, tally = {}, rest = {}) => CS.tidySave({ total: { kills: 10 }, more, tally, when: 5, ...rest });
const round = (s) => CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(s))));

/* ---------- the monster book ---------- */
test('a page for every enemy and every boss, each with a count that is really kept', () => {
  assert.equal(CS.PAGES.length, 36); assert.equal(new Set(CS.PAGES.map((p) => p.id)).size, 36);
  const kinds = Object.keys(CS.ENEMIES).filter((k) => !['boss', 'human', 'dummy', 'mini'].includes(k));
  assert.deepEqual(CS.PAGES.filter((p) => p.kind !== 'boss').map((p) => p.kind).sort(), kinds.sort());
  assert.deepEqual(CS.PAGES.filter((p) => p.kind === 'boss').map((p) => p.at), CS.PLACES);
  for (const p of CS.PAGES) { assert.ok(CS.TALLY.includes(p.k) || CS.COUNTED.includes(p.k), p.k); const a = CS.pageAbout(p); assert.ok(a.name && a.tip.length > 20 && a.tip.length < 100, p.id); }
});
test('the book says the right wave for every enemy', () => {
  for (const p of CS.PAGES.filter((q) => q.kind !== 'boss')) {
    const { wave } = CS.pageAbout(p), comes = (w) => { for (let s = 1; s < 60; s++) if (CS.waveList(w, 1, 1, CS.random(s)).includes(p.kind)) return true; return false; };
    assert.ok(comes(wave), `${p.kind} comes in wave ${wave}`); for (let w = 1; w < wave; w++) assert.ok(!comes(w), `${p.kind} is there in wave ${w} already`);
  }
});
test('pages open with the first one, stars come at their numbers, and old numbers count', () => {
  const p = CS.PAGES[0], n = (v) => CS.pageOf(save(CS.TALLY.includes(p.k) ? {} : { [p.k]: v }, CS.TALLY.includes(p.k) ? { [p.k]: v } : {}), p);
  assert.deepEqual([0, 1, 24, 25, 149, 150, 9999].map((v) => n(v).stars), [0, 1, 1, 2, 2, 3, 3]);
  const some = save(Object.fromEntries(CS.PAGES.slice(0, 13).map((q) => [q.k, 1])), Object.fromEntries(CS.PAGES.slice(0, 13).map((q) => [q.k, 1])));
  assert.equal(CS.pagesIn(some), 13); assert.ok(CS.owned(some).includes('h-ranger')); assert.ok(!CS.owned(some).includes('s-ranger'));
  const all = save(Object.fromEntries(CS.PAGES.map((q) => [q.k, 1])), Object.fromEntries(CS.PAGES.map((q) => [q.k, 1]))); assert.equal(CS.pagesIn(all), 36); assert.ok(CS.owned(all).includes('s-ranger'));
  assert.deepEqual(CS.owned(round(all)).sort(), CS.owned(all).sort());
});
test('what you can only win is never for sale, on the road, or in a bought list', () => {
  const won = CS.GOODS.filter((g) => g.pages || g.days); assert.equal(won.length, 6);
  for (const g of won) {
    assert.ok(CS.wonOnly(g)); assert.ok(!CS.offerOf(g).open, g.id);
    for (let d = CS.today(); d < CS.today() + 60; d++) assert.ok(!CS.salesOf(d).some((q) => q.id === g.id));
    assert.ok(!save({}, {}, { own: [g.id] }).own.includes(g.id), g.id + ' cannot be written into a save');
  }
});

/* ---------- the present of the day ---------- */
test('a prize in every seventh present, never less than the day before in between, and nothing is lost', () => {
  const days = CS.GOODS.filter((g) => g.days).map((g) => g.days); assert.deepEqual(days, [7, 14, 21, 28]);
  for (let n = 2; n < 60; n++) if (n % 7 && (n - 1) % 7) assert.ok(CS.giftOf(n).coins >= CS.giftOf(n - 1).coins, n);
  for (let n = 7; n < 60; n += 7) assert.ok(CS.giftOf(n).id || CS.giftOf(n).coins === 1000);
  assert.deepEqual(CS.giftWeek(9).map((q) => q.n), [8, 9, 10, 11, 12, 13, 14]); assert.deepEqual(CS.giftWeek(7).map((q) => q.n), [1, 2, 3, 4, 5, 6, 7]);
  const s = save({}, {}, { gift: { d: CS.today() - 30, n: 13 } }), next = CS.giftNow(s.gift); assert.ok(next.ready); assert.equal(next.n, 14); assert.equal(next.id, 'p-wrap');
});
test('the presents are kept, also when an older version was used in between', () => {
  const d = CS.today(), s = save({ gifts: 15 }, {}, { gift: { d, n: 15 }, paint: 'p-wrap' }), b = round(s);
  assert.deepEqual(b.gift, { d, n: 15 }); assert.equal(b.more.gifts, 15); assert.equal(b.paint, 'p-wrap'); for (const id of ['h-gift', 'p-wrap']) assert.ok(CS.owned(b).includes(id));
  /* Version 3.7 begins again after a gap. The count does not. */
  const sent = CS.packSave(s), old = CS.tidySave({ ...sent, gift: { d: d + 1, n: 1 } }); assert.equal(old.gift.n, 15); assert.ok(CS.owned(old).includes('p-wrap'));
  assert.ok(CS.packSave(s).got.filter((w) => w[0] === '$').every((w) => w.length < 40));
});
test('the new hats, bags and outfits can be worn and come back', () => {
  const full = save({ gifts: 28, ...Object.fromEntries(CS.PAGES.map((q) => [q.k, 1])) }, Object.fromEntries(CS.PAGES.map((q) => [q.k, 1])), { hat: 'h-ranger', pack: 'k-balloons', look: 30 }), b = round(full);
  assert.equal(b.hat, 'h-ranger'); assert.equal(b.pack, 'k-balloons'); assert.equal(b.look, 30); assert.equal(round({ ...full, look: 31 }).look, 31);
  const none = save({}, {}, { hat: 'h-ranger', pack: 'k-balloons', look: 30 }); assert.notEqual(none.hat, 'h-ranger'); assert.notEqual(none.look, 30);
});

/* ---------- photo mode ---------- */
test('the colours of a finished photo are the ones you saw', () => {
  const near = (a, b, d, say) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= d, `${say}: ${a} and ${b}`)), one = (steps, ...rgb) => [...CS.tintPixels(new Uint8ClampedArray([...rgb, 255]), steps)].slice(0, 3);
  near(one([], 10, 200, 77), [10, 200, 77], 0, 'nothing');
  /* What a browser makes of these. */
  near(one([['grayscale', 1]], 255, 0, 0), [54, 54, 54], 1, 'grey'); near(one([['sepia', 1]], 100, 100, 100), [135, 120, 94], 1, 'brown'); near(one([['saturate', 2]], 100, 100, 100), [100, 100, 100], 1, 'grey stays grey');
  near(one([['contrast', 2]], 128, 64, 200), [128, 0, 255], 1, 'contrast'); near(one([['brightness', 1.5]], 100, 200, 10), [150, 255, 15], 1, 'light'); near(one([['hue-rotate', 180]], 255, 0, 0), [0, 109, 109], 2, 'round the circle');
  for (const [, name, steps] of CS.PHOTO.LOOKS) { const q = one(steps, 120, 130, 140); assert.ok(q.every(Number.isFinite), name); }
});
test('a photo can go back in time, but not to before the fence, and the tape goes on', () => {
  const g = new CS.Game({ world: 'arena', mode: 'survival', seed: 3 }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }); g.players.push(me);
  const t = new CS.Tape(g, me); let now = 0;
  for (let i = 0; i < 200; i++) { me.x = i * 0.01; g.time = now; t.step(1 / 60); now += 1 / 60; }
  const c = t.now(); assert.ok(c.frames.length > 40, String(c.frames.length)); assert.ok(c.to - c.from > 2.5 && c.to === c.at); assert.ok(c.frames.every((f) => f.at >= c.from));
  t.fence = 2; const d = t.now(); assert.ok(d.from >= 2 - 1e-6 && d.from < 2.1);
  t.closed = true; assert.equal(t.now(), null);
});

/* ---------- downloading a video or photo, on every kind of phone ---------- */
function phone({ AN, UA = 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile', share, kind = 'web', uses, touches = 5 } = {}) {
  const log = [], links = [], nav = { userAgent: UA, maxTouchPoints: touches, ...(share ? { canShare: () => true, share } : {}) };
  const box = { console, setTimeout: (f, ms) => (ms < 1000 ? setTimeout(f, ms) : 0), Uint8Array, btoa, Blob, Promise, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, navigator: nav, HTMLCanvasElement: class {}, CS: { clamp: CS.clamp, CONFIG: { site: 'https://example.test/' }, Sound: class {}, device: { kind, touch: true, use: async () => uses } }, CSAndroid: AN && AN(log),
    document: { getElementById: () => null, createElement: () => ({ click() { links.push(this.download); }, remove() {} }), body: { append() {} }, addEventListener() {}, removeEventListener() {} } };
  box.window = box; const vm = require('node:vm'), stand = box.CS.device; box.matchMedia = () => ({ matches: true }); vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/js/device.js'), 'utf8'), box);
  Object.assign(box.CS.device, stand); vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/js/film.js'), 'utf8'), box);
  return { box, log, links, device: box.CS.device };
}
const film = (type = 'video/mp4', name = 'v.mp4') => Object.assign(new Blob([new Uint8Array(900000)], { type }), { name });
const app = (more) => (log) => ({ filmStart: (t) => log.push('start ' + t), filmPart: (p) => { log.push(p.length); return true; }, filmSend: () => { log.push('send'); return true; }, filmSaves: () => true, filmSave: () => { log.push('save'); return true; }, ...more(log) });
const saved = async (p, file, want, ok = true) => { const q = await p.device.saveFilm(file); assert.match(q.text, want); assert.equal(q.ok, ok, q.text); };
const DATED = /^v-20\d{6}-\d{6}\.mp4$/;
test('in the Android app the download goes to the gallery, or where you say', async () => {
  const a = phone({ kind: 'android', AN: app(() => ({ photos: () => true, filmKeep: () => { throw new Error('not needed'); } })) }), v = film();
  assert.deepEqual({ ...(await a.device.ways(v)) }, { send: true, save: true, old: false }); await saved(a, v, /^Downloaded! .*video .*Camera Shooter/); assert.equal(a.log[0], 'start video/mp4'); assert.equal(a.log.at(-1), 'save'); assert.equal(a.log.filter((q) => typeof q === 'number').length, 3);
  await saved(a, film('image/jpeg', 'p.jpg'), /^Downloaded! .*photo/);
  /* Android 9: it asks where. */
  for (const [how, want, ok] of [['yes', /^Downloaded!/, true], ['no', /did not save/, false], ['', /^Not saved yet/, false]]) { const b = phone({ kind: 'android', AN: app((log) => ({ filmSaves: () => false, photos: () => true, filmKeep: () => { log.push('keep'); setTimeout(() => b.box.onAndroidKept(how), 5); return true; } })) }); await saved(b, film(), want, ok); assert.ok(b.log.includes('keep')); }
  /* The app files of 3.6 and 3.7 on Android 9: the list of apps. */
  const c = phone({ kind: 'android', AN: app(() => ({ filmSaves: () => false })) }); await saved(c, film(), /^Choose where/, false); assert.equal(c.log.at(-1), 'send');
  await saved(c, film('image/jpeg', 'p.jpg'), /still 3\.6\.0.*newest app file/, false);
});
test('whatever goes wrong while downloading, there is always something to read', async () => {
  const boom = () => { throw new Error('Java exception was raised'); }, quiet = console.warn; console.warn = () => {};
  try {
    for (const more of [{ filmStart: boom }, { filmPart: boom }, { filmPart: () => false }, { filmSaves: boom }, { filmSave: boom }, { filmSave: () => false, filmKeep: boom }, { filmSave: () => false, filmKeep: () => false }, { filmSave: () => false, filmSend: () => false }]) {
      const a = phone({ kind: 'android', AN: app(() => ({ photos: () => true, ...more })) }), q = await a.device.saveFilm(film()); assert.equal(q.ok, false); assert.ok(q.text.length > 20, JSON.stringify(more)); assert.doesNotMatch(q.text, /undefined|\[object/);
    }
    for (const code of ['declined', 'rate_limited', 'host_unavailable', 'something_new', undefined]) { const c = phone({ kind: 'claude', uses: { save: async () => { throw { code }; } } }); await c.device.ways(film()); const q = await c.device.saveFilm(film()); assert.equal(q.ok, false); assert.ok(q.text.length > 20, String(code)); }
    const none = phone(); none.box.URL.createObjectURL = boom; assert.match((await none.device.saveFilm(film())).text, /did not work .*Java exception/);
    assert.match(await phone({ kind: 'android', AN: app(() => ({ filmSend: boom, photos: () => true })) }).device.sendFilm(film(), 'x'), /did not work/);
  } finally { console.warn = quiet; }
});
test('after a download the newest app can open it, older ones do not offer that', () => {
  const a = phone({ kind: 'android', AN: app(() => ({ filmOpen: () => true })) }); assert.equal(a.device.opensFilm, true); assert.equal(a.device.openFilm(), true);
  const b = phone({ kind: 'android', AN: app(() => ({})) }); assert.equal(b.device.opensFilm, false); assert.equal(b.device.openFilm(), false); assert.equal(phone().device.opensFilm, false);
});
test('an app file from before that says what to do, and never nothing', async () => {
  const a = phone({ kind: 'android', AN: () => ({ share() {} }) }), v = film(), ways = await a.device.ways(v); assert.ok(ways.save && ways.old && !ways.send);
  assert.match(a.device.wayWords(v, ways), /still 2\.7\.1.*newest app file.*progress stays.*Chrome/); const q = await a.device.saveFilm(v); assert.equal(q.text, a.device.wayWords(v, ways)); assert.match(q.brief, /still 2\.7\.1/); assert.equal(q.ok, false);
});
test('the game knows which app file is around it, because only a newer file can save more', () => {
  const film = { filmSend() {} }, is = (AN) => { const q = phone({ kind: AN ? 'android' : 'web', AN: AN && (() => AN) }).device; return [q.appFile, q.appFileOld]; };
  assert.deepEqual(is(), ['', false]); assert.deepEqual(is({}), ['2.7.1', true]); assert.deepEqual(is(film), ['3.6.0', true]); assert.deepEqual(is({ ...film, photos() {} }), ['3.8.0', false]);
  assert.deepEqual(is({ ...film, photos() {}, filmOpen() {} }), ['3.9.1', false]); assert.deepEqual(is({ ...film, photos() {}, filmOpen() {}, version: () => '4.2.0' }), ['4.2.0', false]);
});
test('in a browser on a phone the file is downloaded, an iPhone gets its list, and little browsers say so', async () => {
  const a = phone(), v = film(); await saved(a, v, /^Downloading/); assert.equal(a.links.length, 1); assert.match(a.links[0], DATED);
  const got = [], i = phone({ UA: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari', share: async (q) => { got.push(q.files[0].name); } }); await saved(i, v, /Save Video/, false); assert.deepEqual(got, ['v.mp4']); assert.deepEqual(i.links, []);
  const no = phone({ UA: 'iPhone Safari', share: async () => { throw Object.assign(new Error(), { name: 'NotAllowedError' }); } }); await saved(no, v, /^Downloading/); assert.match(no.links[0], DATED);
  const w = phone({ UA: 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) Chrome/140 Mobile Instagram 300' }); await saved(w, v, /Open the game in Chrome/, false); assert.deepEqual(w.links, []);
  const c = phone({ kind: 'claude', uses: { save: async ({ filename }) => { got.push(filename); } } }); assert.equal((await c.device.ways(v)).save, true); await saved(c, v, /^Downloaded!/); assert.match(got.at(-1), DATED);
});

/* ---------- a newer app file ---------- */
/* A zip with the files not packed, the way an app file has its version in it. */
function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, text, packed = 0] of files) {
    const n = Buffer.from(name), d = Buffer.from(text), l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(packed, 8); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26); l.writeUInt16LE(3, 28);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(packed, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(l, n, Buffer.alloc(3), d); list.push(c, n); at += 33 + n.length + d.length;
  }
  const end = Buffer.alloc(22), dir = Buffer.concat(list); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, dir, end]));
}
const { createHash } = require('node:crypto'), SAYS = (q) => ['assets/version.appfile', JSON.stringify({ app: 'app.camerashooter', v: '3.9.9', c: 40, ...q })], sha = (u) => createHash('sha256').update(u).digest('hex');
/* The game with an app file around it, and a database with a newer one. */
function shell({ mine = '3.9.3', AN = {}, file = zip([['a.txt', 'x'.repeat(500000)], SAYS()]), lose = 0, change = (s) => s } = {}) {
  const log = [], vm = require('node:vm'), got = [], n = Math.ceil(file.length / 196608), on = { v: '3.9.9', c: 40, n, s: file.length, h: sha(file), t: 5 };
  const native = { version: () => mine, photos: () => true, appStart: () => { got.length = 0; log.push('start'); return true; }, appPart: (s) => { got.push(Buffer.from(s, 'base64')); return true; }, appInstall: (h) => { const all = Buffer.concat(got), why = !all.length ? 'none' : sha(all) === h ? '' : 'broken'; log.push('install ' + (why || 'asks')); return why; }, ...AN };
  const box = { console, atob, btoa, crypto: globalThis.crypto, TextDecoder, TextEncoder, Uint8Array, DataView, Blob, Promise, setTimeout: (f) => setTimeout(f, 0), navigator: { userAgent: 'Android' }, matchMedia: () => ({ matches: true }), localStorage: { getItem: () => null, setItem() {} }, document: {}, CSAndroid: native };
  box.window = box; box.CS = { clamp: CS.clamp, CONFIG: { site: '' }, refused: (e) => e.status === 401 || e.status === 403 };
  for (const f of ['device', 'appfile']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, `../web/js/${f}.js`), 'utf8'), box);
  const app = Object.create(null, Object.getOwnPropertyDescriptors(box.CS.ADDONS[0]));
  app.menu = { fileRow() {} };
  app.account = { on: true, ask: async (at) => { if (at === 'appfile/now') return on; if (lose-- > 0) throw new Error('lost'); const i = +at.split('/')[3]; log.push(i); return change(Buffer.from(file.subarray(i * 196608, (i + 1) * 196608)).toString('base64'), i); } };
  return { CS: box.CS, app, log, got, file, on };
}
test('3.10 is newer than 3.9.3, and the same is not newer', () => {
  const { newerThan } = shell().CS; for (const [a, b, want] of [['3.10', '3.9.3', true], ['3.9.3', '3.10', false], ['4.0', '3.9.9', true], ['3.9.3', '3.9.3', false], ['4.0', '4.0.0', false], ['4.0.1', '4.0', true], ['2.7.1', '3.6.0', false]]) assert.equal(newerThan(a, b), want, a + ' ' + b);
});
test('an app file says which version it is, anything else is not one', () => {
  const read = (u) => { const q = shell().CS.readAppFile(u); return q && { ...q }; };
  assert.deepEqual(read(zip([['x', 'y'], SAYS(), ['z', 'z']])), { v: '3.9.9', c: 40 });
  for (const bad of [zip([['x', 'y']]), zip([SAYS({ app: 'other.app' })]), zip([SAYS({ v: '<b>' })]), zip([SAYS({ c: 'x' })]), zip([[...SAYS(), 8]]), new Uint8Array(0), new Uint8Array(5000).fill(7), zip([SAYS()]).subarray(9)]) assert.equal(read(bad), null);
});
test('odd things in the database count as no app file', () => {
  const { CS: C, on } = shell(); assert.equal(C.readAppNow(on).v, '3.9.9');
  for (const bad of [null, 'x', 5, {}, { ...on, v: '<img>' }, { ...on, n: 61 }, { ...on, n: on.n + 1 }, { ...on, s: 0 }, { ...on, h: 'zz' }, { ...on, c: 1.5 }]) assert.equal(C.readAppNow(bad), null);
});
test('the app fetches every piece once, checks it, and Android asks', async () => {
  const p = shell(); await p.app.lookAppFile(); assert.equal(p.app.newerFile.v, '3.9.9'); const seen = [], q = await p.app.fetchAppFile((x) => seen.push(x));
  assert.equal(q.ok, true); assert.match(q.text, /tap Update/); assert.deepEqual(p.log, ['install none', 'start', 0, 1, 2, 'install asks']); assert.equal(seen.at(-1), 1); assert.deepEqual(new Uint8Array(Buffer.concat(p.got)), p.file);
  /* Not installed yet: the second time it is there already. */
  p.log.length = 0; assert.equal((await p.app.fetchAppFile(() => {})).ok, true); assert.deepEqual(p.log, ['install asks']);
});
test('a piece that gets lost is asked for again, and without internet it says so', async () => {
  const p = shell({ lose: 2 }); await p.app.lookAppFile(); assert.equal((await p.app.fetchAppFile(() => {})).ok, true);
  const q = shell({ lose: 99 }); await q.app.lookAppFile(); await assert.rejects(q.app.fetchAppFile(() => {}), /lost/);
});
test('a changed file is never handed to Android, and every refusal has words', async () => {
  const p = shell({ change: (s, i) => (i === 1 ? s.replace(/^..../, 'AAAA') : s) }); await p.app.lookAppFile(); const q = await p.app.fetchAppFile(() => {}); assert.equal(q.ok, false); assert.match(q.text, /not arrive in one piece/); assert.equal(p.log.at(-1), 'install broken');
  for (const [why, want] of [['other', /not from Camera Shooter/], ['old', /already has/], ['no', /website/]]) { const b = shell({ AN: { appInstall: () => why } }); await b.app.lookAppFile(); const r = await b.app.fetchAppFile(() => {}); assert.equal(r.ok, false); assert.match(r.text, want); }
  const full = shell({ AN: { appStart: () => false } }); await full.app.lookAppFile(); assert.match((await full.app.fetchAppFile(() => {})).text, /no room/);
});
test('nobody is asked to update to the same or an older app file', async () => {
  for (const mine of ['3.9.9', '3.10', '4.0']) { const p = shell({ mine }); await p.app.lookAppFile(); assert.equal(p.app.newerFile, null, mine); assert.equal((await p.app.fetchAppFile(() => {})).ok, false); assert.deepEqual(p.log, []); }
  const a = shell({ mine: '2.7.1', AN: { appInstall: undefined } }); await a.app.lookAppFile(); assert.ok(a.app.newerFile); assert.equal(a.CS.device.renewsFile, false); assert.equal(shell().CS.device.renewsFile, true);
});

/* ---------- faster on old phones ---------- */
test('the grades of the pace do not get in the way of the shop', () => {
  assert.ok(Array.isArray(CS.GRADES)); assert.ok(CS.TIERS.common && CS.TIERS.mythic);
});
test('old phones begin with the lightest picture, new ones with the richest', () => {
  const T = CS.guessTier;
  assert.equal(T({ chip: 'Mali-T720', mem: 2, cores: 8, touch: true }), 'tiny'); assert.equal(T({ chip: 'Adreno (TM) 308', mem: 2, cores: 4, touch: true }), 'tiny'); assert.equal(T({ chip: 'PowerVR Rogue GE8320', mem: 4, cores: 8, touch: true }), 'low');
  assert.equal(T({ chip: 'Google SwiftShader', mem: 8, cores: 8 }), 'tiny'); assert.equal(T({ chip: 'Adreno (TM) 740', mem: 8, cores: 8, touch: true }), 'high'); assert.equal(T({ chip: 'NVIDIA GeForce GTX 1650', mem: 8, cores: 12 }), 'high'); assert.equal(T({}), 'high'); assert.equal(T({ mem: 1 }), 'tiny');
});
test('how many pictures a second: everything on a computer, 60 at most on a phone, 30 to save battery', () => {
  const S = CS.skipOf;
  assert.equal(S({ hz: 60 }), 1); assert.equal(S({ hz: 144 }), 1); assert.equal(S({ hz: 60, touch: true }), 1); assert.equal(S({ hz: 120, touch: true }), 2); assert.equal(S({ hz: 90, touch: true }), 1);
  assert.equal(S({ hz: 60, saver: true, touch: true }), 2); assert.equal(S({ hz: 120, saver: true, touch: true }), 4); assert.equal(S({ hz: 60, rest: true, touch: true }), 2); assert.equal(S({ hz: 60, rest: true }), 1); assert.equal(S({ hz: 60, half: true }), 2); assert.equal(S({ hz: 24, half: true }), 1);
});
test('when it stutters it gets easier step by step, and the steps end', () => {
  let q = { level: 'high', scale: 1, half: false }, n = 0; const seen = [];
  while (q && n < 40) { seen.push(q.level); const next = CS.easier(q); if (next) { assert.ok(CS.GRADES.indexOf(next.level) <= CS.GRADES.indexOf(q.level)); assert.ok(next.scale >= 0.6 && next.scale <= 1); } q = next; n++; }
  assert.ok(n < 20, String(n)); for (const l of CS.GRADES) assert.ok(seen.includes(l), l);
});
test('every page script is in the page, and the page asks for nothing that is not there', () => {
  const web = path.join(__dirname, '..', 'web'), html = fs.readFileSync(path.join(web, 'index.html'), 'utf8'), want = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]);
  for (const f of want) assert.ok(fs.existsSync(path.join(web, f)), f);
  for (const f of fs.readdirSync(path.join(web, 'js'))) assert.ok(want.includes('js/' + f) || ['config.js'].includes(f), f + ' is not in the page');
  /* Every $('…') there is belongs to something on the page. */
  for (const f of ['photo', 'book', 'daily']) for (const [, id] of fs.readFileSync(path.join(web, 'js', f + '.js'), 'utf8').matchAll(/\$\('([a-z]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), `${f}.js asks for #${id}`);
});
