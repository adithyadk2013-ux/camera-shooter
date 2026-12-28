/* Run with: node --test test/newyear.test.js - what came with version 2.8: five enemies, Boss rush, win effects, the New Year party. */
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['data', 'progress', 'rules', 'teams', 'controls']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };
function setup({ world = 'arena', wave = 5, bare = world === 'arena' } = {}) {
  const g = new CS.Game({ world, mode: 'survival', seed: 3, level: 1 }), log = [];
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  g.on((type, d) => log.push([type, d]));
  const p = new CS.Player(g, { ...LOAD }); g.players.push(p);
  Object.assign(g, { phase: 'fight', wave, queue: [], clock: 1e9, spawnIn: 1e9 });
  return { g, p, log, of: (t) => log.filter(([q]) => q === t).map(([, d]) => d), run: (s, fn) => { for (let t = 0; t < s; t += DT) { if (fn) fn(); g.spawnIn = 1e9; g.phase = 'fight'; p.step(DT, { x: 0, y: 0 }); g.step(DT); } } };
}
const put = (g, kind, x, z, ex = {}) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, ...ex }); g.setHeight(f); return f; };

test('the new enemies come one kind at a time, and never to an app that cannot draw them', () => {
  assert.deepEqual(CS.ENEMY_IDS.slice(-5), ['exploder', 'ghost', 'medic', 'splitter', 'mini']);
  const names = (wave, era) => new Set(Array.from({ length: 40 }, (_, i) => CS.waveList(wave, 2, 1, CS.random(i + 1), era)).flat()), NEW = ['exploder', 'ghost', 'medic', 'splitter'];
  for (const [kind, first] of [['splitter', 2], ['exploder', 4], ['ghost', 6], ['medic', 8]]) { for (let w = 1; w < first; w++) assert.ok(!names(w).has(kind), `${kind} in wave ${w}`); for (let w = first; w < first + 9; w += 3) assert.ok(names(w).has(kind) || w === first + 3, `${kind} in wave ${w}`); }
  for (let w = 1; w < 25; w++) for (const k of NEW) { assert.ok(!names(w, 27).has(k)); assert.ok(!names(w, 26).has(k)); }
  assert.ok(!names(9).has('mini'), 'little ones only come out of big ones');
});

test('an exploder goes off when it reaches you, and when you shoot it, and hurts whoever is near', () => {
  const { g, p, of, run } = setup(); p.x = 0; p.z = 0;
  const f = put(g, 'exploder', 0, -1.4);
  run(2.2);
  assert.ok(f.dead && p.hp < 100 && p.hp > 40, 'you lose some health: ' + p.hp);
  const b = setup(); b.p.x = 0; b.p.z = 9; const e = put(b.g, 'exploder', 0, 0), z = put(b.g, 'zombie', 1, 0.6);
  b.g.hurtFoe(e, 999, { by: b.p.id, weapon: 'rifle' });
  assert.ok(e.dead && z.dead, 'the blast is yours'); assert.equal(b.p.hp, 100, 'and you stood far enough away');
  assert.equal(b.of('kill').find((k) => k.foe === z).info.by, b.p.id);
  assert.ok(of('kill').length >= 1);
});

test('two exploders side by side set each other off, once each', () => {
  const { g, p, of } = setup(); p.z = 12;
  const list = [0, 1, 2, 3].map((i) => put(g, 'exploder', i * 1.2, 0));
  g.hurtFoe(list[0], 999, { by: p.id, weapon: 'rifle' });
  for (let i = 0; i < 30; i++) g.step(DT);
  assert.ok(list.every((f) => f.dead)); assert.equal(of('kill').length, 4);
});

test('a ghost comes through walls and up to you, and the edge of the map holds it', () => {
  const { g, p, run } = setup({ world: 'station' });
  const box = g.solids.find((s) => s.y1 > 2 && s.y0 < 0.2 && Math.hypot(s.x, s.z) < 14);
  p.x = box.x; p.z = box.z + Math.max(box.hw, box.hd) + 2.5; p.maxHp = p.hp = 1e6;
  const f = put(g, 'ghost', box.x, box.z - Math.max(box.hw, box.hd) - 2); let inside = false;
  run(9, () => { p.x = box.x; p.z = box.z + Math.max(box.hw, box.hd) + 2.5; if (Math.abs(f.x - box.x) < box.hw && Math.abs(f.z - box.z) < box.hd) inside = true; });
  assert.ok(inside, 'it went straight through'); assert.ok(p.hp < 1e6, 'and reached you');
});

test('a healer mends the others, not itself, and a boss only a little', () => {
  const { g, p, of, run } = setup(); p.x = 0; p.z = 14; p.maxHp = p.hp = 1e6;
  const m = put(g, 'medic', 0, -6), z = put(g, 'brute', 2, -6), boss = put(g, 'boss', -3, -6), far = put(g, 'brute', 0, 12);
  z.hp = 20; boss.hp = boss.max / 2; far.hp = 20; m.hp = 60; m.next = 0;
  run(1.6);
  assert.equal(of('mend').length, 1); assert.ok(z.hp > 20 + z.max * 0.3 && z.hp <= z.max); assert.ok(boss.hp > boss.max / 2 && boss.hp < boss.max * 0.56);
  assert.equal(m.hp, 60); assert.equal(far.hp, 20);
  /* With nobody hurt it does not waste its time. */
  const b = setup(); b.p.z = 14; const m2 = put(b.g, 'medic', 0, -6); put(b.g, 'zombie', 1, -6); m2.next = 0; b.run(2); assert.equal(b.of('mend').length, 0);
});

test('a big jelly falls apart into two small ones, and those are the end of it', () => {
  const { g, p, of } = setup(); p.z = 12;
  const f = put(g, 'splitter', 0, 0, { look: 7 });
  g.hurtFoe(f, 999, { by: p.id, weapon: 'rifle' });
  const small = g.foes.filter((q) => q.kind === 'mini' && !q.dead);
  assert.equal(small.length, 2); assert.ok(small.every((q) => q.look === 7 && Math.hypot(q.x - f.x, q.z - f.z) < 1.2));
  for (const q of small) g.hurtFoe(q, 999, { by: p.id, weapon: 'rifle' });
  assert.equal(g.foes.filter((q) => !q.dead).length, 0); assert.equal(of('kill').length, 3);
  /* On a phone that only watches, the host sends them. */
  const b = setup(); b.g.host = false; b.p.z = 12; const f2 = put(b.g, 'splitter', 0, 0); b.g.kill(f2, {}); assert.equal(b.g.foes.filter((q) => q.kind === 'mini').length, 0);
});

test('Boss rush: six bosses in a row, each with its own looks and move, and a clock that stops in the breaks', () => {
  const g = new CS.Game({ world: 'desert', mode: 'survival', seed: 5, level: 1, play: 'rush' }), p = new CS.Player(g, { ...LOAD }), log = [], bosses = [], heights = [];
  g.on((type, d) => { log.push([type, d]); if (type === 'spawn' && d.foe.kind === 'boss') { bosses.push(d.foe.base); heights.push(d.foe.max); } });
  g.players.push(p); p.maxHp = p.hp = 1e9; g.clock = 0.5;
  let rest = 0;
  for (let t = 0; t < 400 && g.phase !== 'over'; t += 1 / 30) {
    const was = g.raced, phase = g.phase; g.step(1 / 30); p.hp = 1e9;
    if (phase === 'rest' && g.phase === 'rest') { assert.equal(g.raced, was); rest++; }
    const b = g.foes.find((f) => f.kind === 'boss' && !f.dead);
    if (b && b.state !== 'rise' && b.t > 0.5) { assert.equal(g.lair, b.base); g.hurtFoe(b, 1e6, { by: p.id, weapon: 'rifle' }); }
  }
  assert.deepEqual(bosses, CS.RUSH); assert.deepEqual([...CS.RUSH].sort(), [...CS.PLACES].sort());
  assert.equal(g.phase, 'over'); assert.ok(g.beaten && g.raced > 0 && rest > 30);
  assert.equal(log.filter(([t]) => t === 'rushed').length, 1); assert.equal(log.filter(([t]) => t === 'cleared').length, 5);
  for (let i = 1; i < 6; i++) assert.ok(heights[i] > heights[i - 1], 'each is tougher');
  assert.equal(g.foes.filter((f) => !f.dead).length, 0, 'the small ones went with it');
});

test('Boss rush: a time is kept so that the fastest counts, on two phones as well', () => {
  assert.ok(CS.rushMark(95.4) > CS.rushMark(120)); assert.equal(CS.rushTime(CS.rushMark(95.4)), 95.4); assert.equal(CS.rushTime(0), 0); assert.ok(CS.rushMark(1e6) >= 1); assert.deepEqual([0, 9.96, 95.4, 719.95].map(CS.clock), ['0:00.0', '0:10.0', '1:35.4', '12:00.0']);
  const m = CS.mergeSaves({ more: { rushbest: CS.rushMark(200), rushes: 2, nyear: 2027 } }, { more: { rushbest: CS.rushMark(150), rushes: 1 } });
  assert.equal(CS.rushTime(m.more.rushbest), 150); assert.equal(m.more.rushes, 2); assert.equal(m.more.nyear, 2027);
});

/* ---------- saving ---------- */
const NEW = CS.GOODS.slice(80).map((g) => g.id), rich = (more = {}) => CS.tidySave({ total: { kills: 5000 }, best: { wave: 9, score: 100 }, own: ['p-snow', 'e-rat', ...NEW], win: 'w-hole', paint: 'p-midnight', cuts: { 'w-bolt': 2, 'e-rat': 1, 'p-snow': 3 }, more: { bonus: 90000, ghosts: 41, rushes: 3, rushbest: 34000, nyear: 2027 }, got: ['First Blood', 'Titan Slayer'], when: 1798453353000, ...more });
test('what came with 2.8 travels to the account and back', () => {
  assert.equal(CS.GOODS[80].id, 'w-confetti'); assert.equal(CS.GOODS[79].kind, 'emote');
  const a = rich(), sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
  assert.equal(a.win, 'w-hole'); assert.equal(a.paint, 'p-midnight');
  for (const k of ['own', 'cuts', 'win', 'paint', 'look', 'more', 'loadout', 'got']) assert.deepEqual(b[k], a[k], k);
  assert.equal(sent.win, undefined); assert.equal(CS.coins(a), CS.coins(b));
  assert.ok(sent.got.every((g) => g.length < 40)); assert.ok(JSON.stringify(sent).length < 3000);
});

/* What tidySave and packSave of version 2.7.2 do to words they do not know. */
const old272 = (sent) => { const OLD = /^[~+=*]/, p = JSON.parse(JSON.stringify(sent)), keep = [...new Set(p.got.filter((g) => typeof g === 'string' && g.length < 40 && !OLD.test(g)))].slice(0, 100); return { ...p, got: [...p.got.filter((g) => OLD.test(g)), ...keep] }; };
test('an older app in between loses nothing of it', () => {
  const a = rich(), through = CS.tidySave(old272(CS.packSave(a)));
  for (const k of ['own', 'cuts', 'win', 'paint', 'more']) assert.deepEqual(through[k], a[k], k);
  /* It chose another jacket there, so that is newer. The win effect stays, because it cannot know about it. */
  const sent = old272(CS.packSave(a)), later = CS.tidySave({ ...sent, when: a.when + 5000, got: sent.got.filter((g) => !g.startsWith('~w') && !g.startsWith('*p')) });
  assert.equal(later.win, 'w-hole'); assert.equal(later.paint, '', 'the paint of that time is over');
  /* Two apps, two words of one kind: the best of both counts. */
  const x = CS.packSave(rich({ own: ['w-snow'], win: 'w-snow', more: { ghosts: 50 } })), y = CS.packSave(rich({ own: ['w-hole', 'w-bolt'], win: 'w-hole', more: { ghosts: 9, medics: 7 }, when: 1798453354000 })), both = CS.tidySave({ ...y, got: [...x.got, ...y.got] });
  assert.deepEqual(both.own.filter((id) => id.startsWith('w-')), ['w-snow', 'w-bolt', 'w-hole']); assert.equal(both.more.ghosts, 50); assert.equal(both.more.medics, 7); assert.equal(both.win, 'w-hole');
});

test('odd things in a save do no harm, and nobody wears what they do not own', () => {
  assert.equal(CS.tidySave({ win: 'w-hole', own: [] }).win, ''); assert.equal(CS.tidySave({ win: 'p-snow', own: ['p-snow'] }).win, ''); assert.equal(CS.tidySave({ win: 7, own: ['w-hole'] }).win, '');
  assert.equal(CS.tidySave({ win: 'w-hole', own: [], given: ['w-hole'] }).win, 'w-hole', 'a gift counts too');
  for (const w of ['#o', '#o0', '#oZZZZ', '#c0zzzzzzz', '#w', '#w..', '#wzz.zz.zz.zz', '#9AAAA', '#0', '##', '#w-1.5.5.5']) { const s = CS.tidySave({ got: [w], when: 3 }); assert.ok(!s.got.includes(w) && Array.isArray(s.own) && s.own.every((id) => CS.good(id)), w); assert.deepEqual(CS.tidySave(CS.packSave(s)).own, s.own); }
});

test('nobody loses coins with the update, and everything new can be given away', () => {
  const before = { total: { kills: 1234, duels: 4, games: 9 }, tally: { heads: 300, boss: 6 }, more: { zombies: 900, waves: 40 }, own: ['bat', 'p-snow'], got: ['First Blood', 'Boss Down'] };
  const s = CS.tidySave(before); assert.ok(CS.coins(s) > 0); assert.deepEqual(s.own, ['bat', 'p-snow']);
  for (const g of CS.GOODS.filter((q) => q.kind === 'win')) { assert.ok(CS.GIFTS.includes(g.id)); assert.ok(CS.TIERS[g.tier] && g.price >= 400 && g.win); }
  const prices = Object.keys(CS.TIERS).map((t) => CS.GOODS.filter((g) => g.kind === 'win' && g.tier === t && !g.season).map((g) => g.price));
  for (let i = 1; i < prices.length; i++) assert.ok(Math.min(...prices[i]) > Math.max(...prices[i - 1]), 'a better class costs more');
});

test('things for the New Year are for sale while it is on, and never in the shop of the day', () => {
  const list = CS.GOODS.filter((g) => g.season);
  assert.equal(list.length, 2);
  for (const g of list) { CS.season = ''; assert.ok(!CS.offerOf(g).open); CS.season = 'newyear'; assert.ok(CS.offerOf(g).open); assert.equal(CS.offerOf(g).price, g.price); CS.season = ''; }
  for (let d = CS.today(); d < CS.today() + 120; d++) assert.ok(CS.salesOf(d).every((q) => !CS.good(q.id).season));
});
