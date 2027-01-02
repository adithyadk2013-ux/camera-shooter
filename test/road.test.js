/* Run with: node --test test/road.test.js - what came with version 3.2: the reward road, and the best moment of a game. */
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'alive', 'teams']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, M = CS.roadMonth();
const player = (more = {}) => CS.tidySave({ total: { kills: 1000, duels: 4 }, more: { waves: 50, minutes: 90, dailies: 6, teams: 2, takedowns: 10 }, ...more });
/* What the app does when it opens. */
const begin = (s) => CS.tidySave({ ...s, road: CS.roadFor(s) }), play = (s, kills) => CS.tidySave({ ...s, total: { ...s.total, kills: s.total.kills + kills } });
const take = (s, i) => { const q = CS.takeStop(s, i); return q ? CS.tidySave({ ...s, ...q.change }) : null; };
const trip = (s) => CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(s))));

test('stars come from playing, and a road begins at nothing', () => {
  const s = player();
  assert.equal(CS.starsOf(s), 1000 + 10 * 3 + 50 * 5 + 90 * 2 + (4 + 2) * 25 + 6 * 40);
  const r = begin(s);
  assert.equal(CS.roadStars(r), 0); assert.deepEqual(CS.roadWaits(r), []);
  assert.equal(CS.coins(r), CS.coins(s), 'a road changes no coins by itself');
  const p = play(r, 160);
  assert.equal(CS.roadStars(p), 160); assert.deepEqual(CS.roadWaits(p), [0, 1]);
});

test('every month has fifteen prizes, and the last one belongs to that month alone', () => {
  const last = new Set();
  for (let m = M; m < M + 60; m++) {
    const list = CS.roadPrizes(m);
    assert.equal(list.length, 15); assert.deepEqual(list.map((p) => p.stars), CS.ROAD);
    const ids = list.filter((p) => p.id).map((p) => p.id);
    assert.equal(ids.length, 5); assert.equal(new Set(ids).size, 5);
    for (const p of list) assert.ok(p.coins >= 100 && p.coins <= 1500, JSON.stringify(p));
    for (const id of ids.slice(0, 4)) { const g = CS.good(id); assert.ok(g && !g.daily && !g.season && g.road === undefined && !['gun', 'blade', 'gadget', 'gear'].includes(g.kind)); }
    assert.equal(CS.good(ids[4]).road, m % 12);
    if (m < M + 12) last.add(ids[4]);
  }
  assert.equal(last.size, 12);
  for (let i = 1; i < CS.ROAD.length; i++) assert.ok(CS.ROAD[i] > CS.ROAD[i - 1]);
  /* Four of them change every month. */
  const things = new Set(); for (let m = M; m < M + 12; m++) CS.roadPrizes(m).forEach((p) => p.id && things.add(p.id));
  assert.ok(things.size > 40, String(things.size));
});

test('the months go on and on, and the first road opened early', () => {
  const at = (y, m, d) => CS.roadMonth(new Date(y, m - 1, d, 12).getTime());
  assert.equal(at(2026, 12, 28), 2027 * 12); assert.equal(at(2027, 1, 31), 2027 * 12); assert.equal(at(2027, 2, 1), 2027 * 12 + 1); assert.equal(at(2028, 1, 1), 2028 * 12);
  assert.equal(CS.roadName(at(2027, 2, 1)), 'February');
  assert.deepEqual(CS.roadEnds(at(2027, 1, 31)), new Date(2027, 1, 1)); assert.deepEqual(CS.roadEnds(at(2027, 12, 3)), new Date(2028, 0, 1));
});

test('you take a prize once, when you have reached it, and it costs nothing', () => {
  let s = play(begin(player()), 6000);
  assert.equal(CS.roadWaits(s).length, 15);
  const list = CS.roadPrizes(s.road.m), rich = CS.coins(s);
  const a = take(s, 0);
  assert.equal(CS.coins(a), rich + list[0].coins); assert.equal(take(a, 0), null, 'only once');
  const i = list.findIndex((p) => p.id), b = take(a, i);
  assert.ok(b.own.includes(list[i].id) && b.free.includes(list[i].id)); assert.equal(CS.spentCoins(b), CS.spentCoins(a), 'a thing costs no coins');
  assert.equal(take(begin(player()), 0), null, 'not before you are there');
  let all = s, sum = 0, paid = CS.playedCoins(s);
  list.forEach((p, j) => { const q = CS.takeStop(all, j); assert.ok(q, 'stop ' + j); sum += q.coins; all = CS.tidySave({ ...all, ...q.change }); });
  /* Some missions are about what you own, and pay as well. */
  assert.equal(CS.coins(all) - (CS.playedCoins(all) - paid), rich + sum); assert.equal(all.free.length, 5); assert.deepEqual(CS.roadWaits(all), []);
  assert.ok(all.own.includes(list[14].id));
});

test('something that you have already turns into coins', () => {
  const list = CS.roadPrizes(M), i = list.findIndex((p) => p.id), id = list[i].id;
  let s = play(begin(player({ total: { kills: 90000 }, own: [id] })), 6000);
  const was = CS.coins(s), q = CS.takeStop(s, i);
  assert.equal(q.had, id); assert.equal(q.coins, Math.round(CS.good(id).price / 20) * 10);
  s = CS.tidySave({ ...s, ...q.change });
  assert.equal(CS.coins(s), was + q.coins); assert.deepEqual(s.free, [], 'you still paid for the one you bought');
  assert.equal(CS.coins(trip(s)), CS.coins(s));
  /* The same for a thing an admin gave you. */
  const g = play(begin(player({ given: [id] })), 6000); assert.equal(CS.takeStop(g, i).had, id);
});

test('the road travels with the account, and an old app does not lose it', () => {
  let s = play(begin(player()), 2000);
  for (const i of [0, 1, 2, 4]) s = take(s, i);
  s.hat = ''; const back = trip(s);
  assert.deepEqual(back.road, s.road); assert.deepEqual(back.free, s.free); assert.deepEqual(back.own, s.own); assert.equal(CS.coins(back), CS.coins(s)); assert.equal(CS.roadStars(back), CS.roadStars(s));
  /* An app of 3.1 carries the words along and counts on. */
  const doc = JSON.parse(JSON.stringify(CS.packSave(s))); doc.total.kills += 300;
  const later = CS.tidySave(doc); assert.equal(CS.roadStars(later), CS.roadStars(s) + 300);
  for (const w of CS.packSave(s).got) assert.ok(w.length < 40, w);
});

test('two phones on one account: who came furthest counts, and nothing is lost', () => {
  const old = player(), a = play(begin(old), 700), b = begin(play(old, 700));
  assert.equal(CS.roadStars(b), 0);
  for (const m of [CS.mergeSaves(a, b), CS.mergeSaves(b, a), CS.mergeSaves(trip(a), trip(b))]) assert.equal(CS.roadStars(m), 700);
  /* A guest on a new phone who logs in does not run off with the whole road. */
  const guest = play(begin(CS.tidySave({})), 120), m = CS.mergeSaves(guest, a);
  assert.equal(CS.roadStars(m), 700); assert.equal(CS.mergeSaves(a, guest).total.kills, a.total.kills);
  /* Prizes taken on both. */
  const c = take(a, 0), d = take(a, 1), e = CS.mergeSaves(c, d); assert.equal(e.road.t, 3); assert.equal(CS.roadCoins(e.road), 100); assert.equal(e.free.length, 1);
  /* An account without a road yet. */
  assert.equal(CS.roadStars(CS.mergeSaves(a, old)), 700); assert.equal(CS.roadStars(CS.mergeSaves(old, a)), 700);
});

test('a new month: the coins stay, the road begins again', () => {
  let s = play(begin(player()), 1200); for (const i of CS.roadWaits(s)) s = take(s, i);
  const coins = CS.coins(s), next = CS.tidySave({ ...s, road: CS.roadFor(s, M + 1) });
  /* A phone that is a month ahead has a wrong clock: its road does not count, its coins do. */
  if (CS.roadMonth(Date.now() + 2 * 864e5) < M + 1) assert.equal(next.road.m, 0);
  assert.equal(CS.coins(next), coins); assert.deepEqual(next.own, s.own); assert.deepEqual(next.free, s.free);
  const q = CS.roadFor(s, M + 1); assert.equal(q.t, 0); assert.equal(CS.roadStars(s, q), 0); assert.equal(q.c, CS.roadCoins(s.road));
  assert.equal(CS.roadFor(s, M), s.road);
});

test('rubbish in a save does no harm', () => {
  for (const road of [null, 7, 'x', {}, { m: 1e9, s: -4, t: 1e9, x: 1e9, c: 1e9 }, { m: M, s: 1e9, t: 'a' }, { m: M, t: 1, x: 6 }]) { const s = CS.tidySave({ road, free: [1, 'nope', 'h-crown'] }); assert.ok(CS.coins(s) >= 0); assert.deepEqual(s.free, ['h-crown']); assert.equal(s.road.x & ~s.road.t, 0); assert.equal(CS.roadStars(s, s.road), 0); }
  assert.ok(CS.tidySave({ got: ['$2r', '$2rzz', '$2f', '$2f0', '$2rx.y.z'] }).road.m === 0);
});

test('the prizes of the road are never for sale, but you can wear them and get them as a gift', () => {
  const list = CS.GOODS.filter((g) => g.road !== undefined);
  assert.equal(list.length, 12); assert.deepEqual(list.map((g) => g.road), [...Array(12).keys()]);
  for (const g of list) { assert.equal(CS.offerOf(g).open, false); assert.ok(CS.GIFTS.includes(g.id)); assert.match(g.id, /^[abd-z]-[a-z]{2,14}$/); }
  for (let d = CS.today(); d < CS.today() + 400; d++) assert.ok(CS.salesOf(d).every((s) => CS.good(s.id).road === undefined));
  let s = CS.tidySave({ own: list.map((g) => g.id), hat: 'h-snowman', paint: 'p-love', edge: 'b-blossom', when: 5 });
  assert.equal(s.hat, 'h-snowman'); s = trip(s); assert.equal(s.hat, 'h-snowman'); assert.equal(s.paint, 'p-love'); assert.equal(s.edge, 'b-blossom');
  /* What an app of 3.1 makes of it: it cannot read the new hat, but leaves the time alone. */
  const doc = CS.packSave(s); doc.got = doc.got.map((w) => (/^(\$1w|#w)/.test(w) ? w.split('.')[0] + '.0.0' : w)); const back = CS.tidySave(doc);
  assert.equal(back.hat, 'h-snowman'); assert.equal(back.paint, 'p-love');
  /* And when you chose something else there, that counts. */
  const crown = CS.packSave(CS.tidySave({ own: ['h-crown'], hat: 'h-crown', when: 9 })); crown.got = [...crown.got, ...doc.got.filter((w) => w.startsWith('$2'))];
  assert.equal(CS.tidySave(crown).hat, 'h-crown');
});

/* ---------- the best moment ---------- */
for (const f of ['last', 'hide', 'lava', 'mix', 'base', 'plans', 'replay']) require(`../web/js/${f}.js`);
const near = (g) => g.foes.filter((f) => !f.dead && f.state !== 'rise').sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0];
/* Somebody who looks at the nearest one and shoots. */
const match = (o = {}, much = 3, shoots = true, limit = 90) => {
  const game = new CS.Game({ world: 'arena', mode: 'survival', seed: 11, level: 1, rounds: 1, host: true, ...o }), me = new CS.Player(game, { primary: 'rifle', secondary: 'pistol', melee: 'knife', utility: 'grenade' }, 'me', 'Me');
  game.players.push(me); if (o.mode === 'team') game.sitDown(0); if (o.mode === 'duel') { me.refill(CS.DUEL_SPOTS[0]); game.spawn('human', CS.DUEL_SPOTS[2], { name: 'Maya', look: 2 }); }
  const tape = new CS.Tape(game, me, () => ({ look: 1, hat: 'h-party' }));
  me.hurt = () => {};
  let kills = 0; game.on((t, d) => { if (t === 'kill' && d.info.by === me.id) kills++; });
  const run = (s) => { for (let t = 0; t < s; t += 1 / 30) { me.step(1 / 30, { x: 0, y: 0 }); game.step(1 / 30); tape.step(1 / 30); } };
  for (let t = 0; t < limit && kills < much; t += 1 / 30) {
    const f = near(game);
    if (f && shoots && game.phase === 'fight') { const top = (f.kind === 'drone' ? f.y : (f.up || 0) + CS.ENEMIES[f.kind].height * 0.6), dx = f.x - me.x, dz = f.z - me.z; me.yaw = Math.atan2(-dx, -dz); me.pitch = Math.atan2(top - me.eye, Math.hypot(dx, dz)); const c = Math.cos(me.pitch); me.fire({ o: [me.x, me.eye, me.z], d: [-Math.sin(me.yaw) * c, Math.sin(me.pitch), -Math.cos(me.yaw) * c] }, 1); }
    run(1 / 31);
  }
  return { game, me, tape, run, get kills() { return kills; } };
};

test('a harder shot is a better moment, and it says why', () => {
  const at = (q) => CS.momentOf({ kind: 'zombie', name: 'Zombie', part: 'body', far: 5, chain: 1, ...q }), plain = at({});
  assert.equal(plain.line, 'Zombie down');
  for (const more of [{ part: 'head' }, { far: 25 }, { air: true }, { slide: true }, { weak: true }, { chain: 2 }, { last: true }, { kind: 'boss' }, { spin: true }, { blade: true }]) assert.ok(at(more).score > plain.score, JSON.stringify(more));
  assert.equal(at({ chain: 4, part: 'head', air: true, far: 30 }).line, '4 in a row, in mid-air, headshot');
  assert.equal(at({ part: 'head', far: 24.4 }).line, 'Zombie down, headshot, 24 metres away');
});

test('the tape keeps the best one, and never more than a few seconds', () => {
  const m = match({}, 4);
  assert.ok(m.kills >= 4, 'kills ' + m.kills);
  assert.ok(m.tape.frames.length < 200 && m.tape.frames.length > 60, String(m.tape.frames.length));
  m.run(2);
  const c = m.tape.take();
  assert.ok(c && c.frames.length > 8 && /down|in a row/.test(c.line), c && c.line);
  assert.ok(c.from < c.at && c.at < c.to && c.to - c.from < 7.3 && c.at - c.from > 0.4);
  assert.ok(c.marks.some((q) => q.type === 'mine') && c.marks.some((q) => q.type === 'kill'));
  assert.ok(c.marks.every((q) => q.at >= c.from && q.at <= c.to));
  assert.equal(m.tape.take(), c, 'you can see it again');
  const n = m.tape.clock; m.tape.step(1); assert.equal(m.tape.clock, n, 'and nothing is taped any more');
});

test('who beats nobody sees nothing', () => { const m = match({}, 1, false, 12); assert.equal(m.kills, 0); assert.equal(m.tape.take(), null); });

test('playing it changes nothing in the game itself, and the one who went down goes down', () => {
  for (const o of [{}, { mode: 'duel', rounds: 5 }, { mode: 'team', kind: 'fight', size: 2 }, { mode: 'team', kind: 'last', size: 4 }, { mode: 'team', kind: 'guns', size: 3 }, { world: 'neon' }, { world: 'ship' }]) {
    const m = match(o, 1); assert.ok(m.kills, JSON.stringify(o)); m.run(1.6);
    const clip = m.tape.take(); assert.ok(clip, JSON.stringify(o));
    const now = () => JSON.stringify([m.game.time, m.game.foes.map((f) => [f.id, f.x, f.z, f.hp, f.state, f.yaw, f.dead]), m.me.x, m.me.yaw, m.me.me, m.game.players.length, m.game.solids.map((s) => [s.x, s.y0, s.y1])]), before = now();
    const reel = new CS.Reel(clip, m.game), told = [];
    let real = 0, slow = 1, seen = 0;
    while (!reel.done && real < 30) {
      const rate = reel.rate(); slow = Math.min(slow, rate); real += 1 / 30;
      for (const e of reel.step(rate / 30)) { told.push(e.type); if (e.type === 'kill') assert.ok(!m.game.foes.includes(e.d.foe), 'a stand-in goes down'); }
      const c = reel.look(1 / 30, 1.6);
      for (const v of [...c.eye, c.yaw, c.pitch, c.zoom]) assert.ok(Number.isFinite(v));
      if (m.game.half) assert.ok(Math.abs(c.eye[0]) <= m.game.half + 1 && Math.abs(c.eye[2]) <= m.game.half + 1, 'the camera stays on the map');
      assert.equal(reel.game.players[0].hat, 'h-party'); assert.equal(reel.game.players[0].me, false);
      if (reel.game.foes.some((f) => f === reel.ghosts.get(clip.foe))) { seen++; assert.ok(reel.t < clip.at + 0.06, 'it is gone afterwards'); }
    }
    assert.ok(reel.done && real < 11, 'takes ' + real); assert.ok(slow < 0.35 && seen > 5);
    assert.equal(told.filter((t) => t === 'kill').length >= 1, true); assert.equal(reel.share, 1);
    assert.equal(now(), before, JSON.stringify(o));
  }
});

test('a new round starts a new tape: nobody flies across the map', () => {
  const m = match({ mode: 'duel', rounds: 5 }, 2), clip = (m.run(1.6), m.tape.take()), f = clip.frames;
  for (let i = 1; i < f.length; i++) assert.ok(Math.hypot(f[i].me.x - f[i - 1].me.x, f[i].me.z - f[i - 1].me.z) < 1);
});
