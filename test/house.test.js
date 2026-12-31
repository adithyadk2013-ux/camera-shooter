/* What came with version 4.3: the clan house, how many people play, and asking everybody. Run with: node --test test/house.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { CS } = require('./room.js');
const kept = {};
CS.store = { json: (k, or) => (kept[k] ? JSON.parse(kept[k]) : or), set: (k, v) => { kept[k] = v; }, get: (k, or) => kept[k] ?? or };
CS.isMade = CS.isMade || (() => false);
for (const f of ['plans', 'movers', 'reach', 'clans', 'wars', 'asks', 'numbers', 'clanhouse']) try { require(`../web/js/${f}.js`); } catch (e) { if (['clanhouse', 'asks', 'numbers', 'clans', 'wars'].includes(f)) throw e; }
const DEN = CS.DEN, DT = 1 / 60, DAY = 864e5, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };
const addon = (list, name) => list.find((q) => Object.getOwnPropertyDescriptor(q, name));

function hall() {
  const g = new CS.Game({ world: 'den', mode: 'range', level: 1, seed: 2 }), log = [], me = new CS.Player(g, LOAD); g.on((t, d) => log.push([t, d])); g.players.push(me);
  Object.assign(me, CS.MAPS.den.start);
  const go = (x, y, sec, each) => { for (let i = 0; i < sec / DT; i++) { me.step(DT, { x, y }); g.step(DT); if (each) each(); } };
  return { g, me, log, go, stand(x, z, y = 0, yaw = 0) { Object.assign(me, { x, z, y, yaw, vx: 0, vz: 0, vy: 0 }); go(0, 0, 0.2); } };
}

/* ================= The hall ================= */

test('hall: nobody fights in there, and nothing comes for you', () => {
  const { g, me, log, go } = hall();
  assert.equal(g.calm, true); assert.equal(g.phase, 'rest'); assert.ok(!CS.PLACES.includes('den'), 'you cannot choose it as a map for a game');
  me.fire([0, 0, -1], 1); if (me.trigger) me.trigger(); go(0, 0, 30);
  assert.equal(g.phase, 'rest'); assert.equal(g.foes.length, 0); assert.equal(me.hp, me.maxHp); assert.ok(!log.some(([t]) => t === 'shot' || t === 'swing' || t === 'throw'));
});
test('hall: everything stands inside, and nothing stands in something else', () => {
  const { g } = hall(), half = DEN.half + 0.4, solid = g.solids.filter((s) => !s.gone);
  assert.ok(solid.length > 30);
  for (const p of CS.MAPS.den.props) assert.ok(Math.abs(p.x) <= half && Math.abs(p.z) <= half, p.kind);
  for (const p of CS.MAPS.den.props) assert.ok(CS.PROPS[p.kind], p.kind);
  const start = CS.MAPS.den.start, m = hall().me; m.x = start.x; m.z = start.z; const x = m.x, z = m.z; m.game.slide(m, 0.36); assert.ok(Math.hypot(m.x - x, m.z - z) < 0.01, 'you do not begin inside something');
});
test('hall: you can walk up to every trophy, and the card knows which one it is', () => {
  const h = hall();
  assert.equal(DEN.spots.length, 12);
  assert.deepEqual([...new Set(DEN.spots.map((s) => s.n))].sort((a, b) => a - b), [...Array(12).keys()]);
  for (const s of DEN.spots) {
    h.stand(Math.sign(s.x) * 8.4, s.z, 0, s.x < 0 ? Math.PI / 2 : -Math.PI / 2); h.go(0, 1, 2);
    const near = Math.hypot(s.x - h.me.x, s.z - h.me.z); assert.ok(near < 2, `${DEN.trophies[s.n].id} from ${near.toFixed(2)}`);
    const best = [...DEN.spots].sort((a, b) => Math.hypot(a.x - h.me.x, a.z - h.me.z) - Math.hypot(b.x - h.me.x, b.z - h.me.z))[0]; assert.equal(best.n, s.n);
    const prop = CS.MAPS.den.props.find((p) => p.kind === 'plinth' && p.x === s.x && p.z === s.z); assert.equal(prop.look, s.n, 'the shape there is the one on the card');
  }
});
test('hall: up the stairs to the gallery, over to the zip line, and onto the stage', () => {
  const h = hall(), { me } = h;
  h.stand(-10.95, 4, 0, Math.PI); h.go(0, 1, 2.6);
  assert.ok(Math.abs(me.y - DEN.up) < 0.05, `up at ${me.y.toFixed(2)}`); assert.ok(me.z > 9, `z ${me.z.toFixed(2)}`);
  me.yaw = -Math.PI / 2; h.go(0, 1, 5.5); assert.ok(me.x > 2, `along the gallery to ${me.x.toFixed(1)}`); assert.ok(Math.abs(me.y - DEN.up) < 0.05);
  const z = hall(); z.stand(3.2, 9.7, DEN.up); let ride = false; z.me.jump(); z.go(0, 0, 4, () => { ride = ride || Boolean(z.me.zip); }); assert.ok(ride, 'on the wire'); assert.ok(z.me.z < -5, `over the dance floor to z ${z.me.z.toFixed(1)}`); assert.ok(z.me.y < 0.4);
  const s = hall(); s.stand(0, -6.6, 0, 0); s.go(0, 1, 1.2); assert.ok(Math.abs(s.me.y - DEN.stage[2]) < 0.02, 'on the stage without a jump');
  const j = hall(); let top = 0; Object.assign(j.me, { x: -5.7, z: 5.7, y: 0.9 }); j.go(0, 0, 3, () => { top = Math.max(top, j.me.y); }); assert.ok(top > 1.5, `the bouncy castle throws you ${top.toFixed(1)} up`);
});

/* ================= The trophies ================= */

test('trophies: what a clan has done is what it has, and what it had stays', () => {
  const none = CS.denTrophies({ count: 1, score: 0, robots: 0, wins: 0, cups: 0 });
  assert.deepEqual(Object.keys(none.won).filter((k) => none.won[k]), ['key']);
  const some = CS.denTrophies({ count: 10, score: 50000, robots: 1, wins: 1, cups: 0 });
  assert.deepEqual(Object.keys(some.won).filter((k) => some.won[k]).sort(), ['bronze', 'five', 'key', 'robots', 'silver', 'swords', 'ten']);
  assert.deepEqual(some.far.gold, [50000, 250000]); assert.deepEqual(some.far.crown, [1, 5]);
  const all = CS.denTrophies({ count: 20, score: 1e6, robots: 3, wins: 5, cups: 1 }); assert.ok(DEN.trophies.every((q) => all.won[q.id]));
  assert.ok(CS.denTrophies({ count: 2, score: 0, robots: 0, wins: 0, cups: 0 }, ['ten']).won.ten, 'it stays when somebody leaves');
  const ids = DEN.trophies.map((q) => q.id); assert.equal(new Set(ids).size, 12); for (const q of DEN.trophies) assert.ok(q.name.length <= 16 && q.how.length <= 40, q.id);
});
test('trophies: a battle only counts when it is over and yours was better', () => {
  const now = 1e12, w = CS.readWar('warabcdefg1', { a: 'night_owls', b: 'red_foxes', n: 'Night Owls', m: 'Red Foxes', c: 6, e: 0, t: now - 6 * DAY, g: now - 5 * DAY });
  const hit = (c, s) => ({ c, n: 'x', s, w: 3 }), mine = { ann: hit('night_owls', 900), bob: hit('red_foxes', 500) };
  assert.equal(CS.denWar(w, mine, 'night_owls', now), 'c'); assert.equal(CS.denWar(w, mine, 'red_foxes', now), ''); assert.equal(CS.denWar(w, {}, 'night_owls', now), '', 'a draw is no win');
  assert.equal(CS.denWar({ ...w, began: now - DAY }, mine, 'night_owls', now), null, 'it still goes on');
  const r = CS.readWar('warabcdefg2', { a: 'night_owls', b: '-', n: 'Night Owls', c: 6, l: 0, r: 800, t: now - 6 * DAY, g: now - 5 * DAY }); assert.equal(CS.denWar(r, mine, 'night_owls', now), 'r'); assert.equal(CS.denWar({ ...r, goal: 5000 }, mine, 'night_owls', now), '');
});

/* ================= The room of a clan ================= */

test('room: the same six letters for the same clan, and hardly ever the same for two', () => {
  const all = new Set(), names = Array.from({ length: 5000 }, (_, i) => 'clan_' + i.toString(36));
  for (const n of names) { const c = CS.denCode(n); assert.match(c, /^[A-HJ-NP-Z2-9]{6}$/); assert.ok(!CS.OPEN_ROOMS.includes(c)); all.add(c); }
  assert.ok(all.size >= names.length - 2, `${names.length - all.size} twice`);
  assert.equal(CS.denCode('night_owls'), CS.denCode('night_owls')); assert.notEqual(CS.denCode('night_owls'), CS.denCode('night_owl'));
});
test('room: only signed names from the list of the clan come in, and a new one after another look at the list', async () => {
  const q = addon(CS.ADDONS, 'denKnows'); let asked = 0;
  const app = { denKnows: q.denKnows, account: { ask: async () => { asked++; return { ann: {}, bob: {}, cleo: {} }; } } };
  CS.den = { ...DEN.nobody, id: 'night_owls', keys: new Set(['ann', 'bob']) };
  assert.equal(app.denKnows({ signed: true, name: 'Ann' }), true); assert.equal(app.denKnows({ signed: false, name: 'Ann' }), false, 'a name without an account could be anybody'); assert.equal(asked, 0);
  assert.equal(app.denKnows({ signed: true, name: 'Cleo' }), false); await new Promise((r) => setTimeout(r, 5));
  assert.equal(app.denKnows({ signed: true, name: 'Cleo' }), true); assert.equal(app.denKnows({ signed: true, name: 'Eve' }), false); assert.equal(app.denKnows({ signed: true, name: 'Eve' }), false); assert.equal(asked, 1, 'not again and again');
  CS.den = null;
});
test('room: you see each other walk and dance, nobody leads, and a stranger is not there', () => {
  const seen = new Map(), mk = (id, name) => {
    const app = { id, name, set: { look: 3, level: 1 }, place: 'arena', log: [], menu: { people() {}, asked() {}, duelNote() {} }, view: { sound: { play() {} } }, joined(n) { this.log.push('+' + n); }, left(n) { this.log.push('-' + n); }, denKnows: (p) => p.signed && ['Ann', 'Bob'].includes(p.name) };
    app.game = new CS.Game({ world: 'den', mode: 'range', level: 1, seed: 2 }); app.me = new CS.Player(app.game, LOAD, id, name); app.game.players.push(app.me); Object.assign(app.me, CS.MAPS.den.start);
    app.net = new CS.Net(app); app.net.born = 1000 + seen.size; app.net.link = { id, ready: true, codes: true, send(s) { seen.set(id, { id, name, state: JSON.parse(JSON.stringify(s)) }); app.sent = (app.sent || 0) + 1; }, peers: () => [...seen.values()].filter((q) => q.id !== id) };
    app.net.enter(app.game, { net: 'den', gid: 'night_owls' }); seen.set(id, { id, name, state: null }); return app;
  };
  const a = mk('a', 'Ann'), b = mk('b', 'Bob'), e = mk('e', 'Eve'), step = (sec, f) => { for (let i = 0; i < sec / DT; i++) { for (const q of [a, b, e]) { if (q.away) continue; q.me.step(DT, { x: 0, y: f && q === b ? 1 : 0 }); q.game.step(DT); q.net.update(DT); } } };
  step(4); assert.deepEqual(a.game.players.map((p) => p.name), ['Ann', 'Bob']); assert.deepEqual(b.game.players.map((p) => p.name), ['Bob', 'Ann']); assert.deepEqual(a.log, ['+Bob']);
  const z = b.me.z; step(0.8, true); step(1.2); const p = a.game.players[1]; assert.ok(z - b.me.z > 1.5); assert.ok(Math.hypot(p.x - b.me.x, p.z - b.me.z) < 0.1, 'where they really are');
  assert.ok(b.me.show('clap')); step(0.6); assert.equal(p.act && p.act.id, 'clap');
  const s = seen.get('b').state; assert.equal(s.s, 'den'); assert.equal(s.h, undefined, 'nobody is the host'); assert.ok(JSON.stringify(s).length < 220);
  a.sent = 0; step(10); assert.ok(a.sent <= 9, `standing still sends ${a.sent} times in ten seconds`);
  b.away = true; seen.delete('b'); step(12); assert.deepEqual(a.game.players.map((q) => q.name), ['Ann']); assert.deepEqual(a.log, ['+Bob', '-Bob']);
});
test('room: with more people everybody sends a little less', () => { const all = [0, 1, 3, 4, 8, 9, 19].map(CS.denBeat); assert.ok(all[0] > 1); for (let i = 2; i < all.length; i++) assert.ok(all[i] >= all[i - 1]); assert.ok(all[1] < 0.13 && all[6] <= 0.25); });

/* ================= Asking everybody ================= */

test('votes: open questions first, then what was decided, and nothing broken', () => {
  const now = 1e12, q = (more) => ({ q: 'Which map next?', a: { a: 'Beach', b: 'Zoo', c: 'Castle' }, n: { a: 3, b: 5 }, t: now - 1000, u: now + DAY, ...more });
  const list = CS.readAsks({ aaaaaa: q({ u: now - 1000, t: now - 5 }), bbbbbb: q({ t: now - 9000 }), cccccc: q({ t: now - 100 }), dddddd: q({ u: now - 4 * DAY }), eeeeee: q({ a: { a: 'One' } }), ffffff: null, 'BAD ID': q() }, now);
  assert.deepEqual(list.map((x) => x.id), ['cccccc', 'bbbbbb', 'aaaaaa']); assert.deepEqual(list.map((x) => x.open), [true, true, false]);
  assert.equal(list[0].sum, 8); assert.deepEqual(list[0].a.map((x) => x.n), [3, 5, 0]); assert.deepEqual(list[0].a.map((x) => x.wins), [false, true, false]); assert.equal(CS.askLine(list[0]), 'Zoo wins.');
  assert.equal(CS.askLine(CS.readAsks({ gggggg: q({ n: { a: 2, b: 2 } }) }, now)[0]), 'A tie between Beach and Zoo.'); assert.equal(CS.askLine(CS.readAsks({ gggggg: q({ n: null }) }, now)[0]), 'Nobody voted.');
  assert.deepEqual(CS.readAsks(null), []);
});
test('votes: one vote each, and the phone remembers which', async () => {
  const q = addon(CS.ADDONS, 'vote'), sent = [], app = Object.assign(Object.create(q), { account: { key: 'ann', ask: async (p, o) => { sent.push(o); } } });
  const ask = CS.readAsks({ aaaaaa: { q: 'Which map next?', a: { a: 'Beach', b: 'Zoo' }, n: {}, t: 1, u: Date.now() + DAY } })[0];
  assert.equal(await app.vote(ask, 'b'), ''); assert.deepEqual(Object.keys(sent[0].body).sort(), ['asks/aaaaaa/n/b', 'voted/aaaaaa/ann']); assert.deepEqual(app.votes(), { aaaaaa: 'b' }); assert.equal(ask.sum, 1); assert.equal(ask.a[1].part, 1);
  app.account.key = ''; assert.equal(await app.vote(ask, 'a'), 'Log in to vote.'); assert.equal(sent.length, 1);
});

/* ================= How many people play ================= */

test('numbers: games are counted for the day, the map and the mode, without a name', () => {
  assert.deepEqual([{ mode: 'survival', play: '' }, { mode: 'survival', play: 'rush' }, { mode: 'survival', cup: 'x' }, { mode: 'team', kind: 'flag' }, { mode: 'duel' }, { mode: 'coop' }, { mode: 'range' }, { mode: 'range', den: 'x' }, { mode: 'survival', testing: true }].map(CS.modeKey), ['waves', 'rush', 'cup', 'flag', 'duel', 'coop', '', '', '']);
  let books = CS.countIn([], 100, 'arena', 'waves', { first: true, fresh: true }); books = CS.countIn(books, 100, 'arena', 'flag'); books = CS.countIn(books, 101, 'moon', 'waves', { first: true });
  assert.deepEqual(books, [{ d: 100, p: 1, n: 1, g: 2, m: { arena: 2 }, k: { waves: 1, flag: 1 } }, { d: 101, p: 1, n: 0, g: 1, m: { moon: 1 }, k: { waves: 1 } }]);
  assert.equal(CS.countIn(books, 104, 'moon', 'waves').length, 1, 'too old to send');
  const body = CS.countBody(books[0]); assert.deepEqual(Object.keys(body).sort(), ['d', 'g', 'k/flag', 'k/waves', 'm/arena', 'n', 'p']); assert.deepEqual(body.g, { '.sv': { increment: 2 } });
});
test('numbers: thirty days, also the empty ones, and what they like most', () => {
  const r = CS.readNumbers({ 200: { p: 5, n: 2, g: 20, m: { arena: 12, moon: 8 }, k: { waves: 20 } }, 198: { p: 3, g: 7, m: { moon: 7 }, k: { flag: 7 } }, 100: { p: 99 } }, 200, 30);
  assert.equal(r.list.length, 30); assert.equal(r.list[29].p, 5); assert.equal(r.list[28].p, 0); assert.equal(r.sums.p, 8); assert.equal(r.sums.g, 27); assert.deepEqual(r.maps, [['moon', 15], ['arena', 12]]); assert.deepEqual(r.modes[0], ['waves', 20]);
  assert.deepEqual(CS.readNumbers(null, 200, 7).list.map((d) => d.g), [0, 0, 0, 0, 0, 0, 0]);
});
