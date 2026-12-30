/* Version 4.0: the endless tower, the treasure robbery and saving the bus. */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, room } = require('./room.js');
for (const f of ['base', 'quest', 'tower', 'heist', 'bus']) require(`../web/js/${f}.js`);
const { wrap } = CS, DT = 1 / 30, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'knife', utility: 'grenade' };

const start = (play, { world = 'arena', seed = 5, level = 1 } = {}) => {
  const game = new CS.Game({ world: CS.mapFor(play, world), mode: 'survival', play, seed, level }), me = new CS.Player(game, LOAD), seen = [];
  game.players.push(me); game.on((type, d) => seen.push([type, d]));
  return { game, me, q: game.quest, seen, said: (what) => seen.filter((e) => e[0] === 'quest' && e[1].what === what).length, over: () => (seen.find((e) => e[0] === 'questover') || [])[1] };
};
const step = (b, seconds, each = () => {}) => { for (let i = 0; i < seconds * 30 && b.game.phase !== 'over'; i++) { each(); b.me.step(DT, { x: 0, y: 0 }); b.game.step(DT); } };
/* Somebody who plays: walks where the job is and shoots at whoever comes near, not very well. */
function player(game, me, seed = 1) {
  const rnd = CS.random(seed + 99), flow = new Uint16Array(game.grid.n ** 2), out = { x: 0, z: 0 }, q = game.quest;
  let last = '', wait = 0, side = 1;
  const goal = () => {
    if (q.id === 'tower') return q.stage === 'lift' ? { x: 0, z: -9.3 } : null;
    if (q.id === 'heist') { const n = q.loadOf(me); return n >= 2 || (n && !q.bags) || q.stage === 'away' || (q.stage === 'grab' && (q.clock < 12 || (!q.bags && q.gem !== 'in'))) ? q.rear : q.door; }
    /* From behind the bus nobody can hit the wreck in front of it. */
    return q.stage === 'fix' ? q.nose : q.stage === 'wreck' ? CS.BUS.beside(q.at, 2.6, 5.4) : CS.BUS.beside(q.at, 3, 1);
  };
  return (dt) => {
    const to = goal(), eye = me.y + 1.45, ctl = { x: 0, y: 0, run: false };
    let foe = null, low = 1e9;
    for (const f of game.foes) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (!f.dead && f.state !== 'rise' && d < low && game.clear(me.x, eye, me.z, f.x, f.y + CS.ENEMIES[f.kind].height * 0.6, f.z)) { low = d; foe = f; } }
    let shot = foe && { x: foe.x, y: foe.y + CS.ENEMIES[foe.kind].height * 0.62, z: foe.z };
    if (q.stage === 'wreck' && !q.wreck.gone && (!foe || low > 3.5)) shot = { x: q.wreck.x, y: 0.8, z: q.wreck.z };
    if (to && Math.hypot(to.x - me.x, to.z - me.z) > 0.8 && !(foe && low < 4 && q.stage !== 'grab')) {
      if ((wait -= dt) <= 0 || last !== to.x + ',' + to.z) { wait = 0.5; last = to.x + ',' + to.z; game.grid.flood(to.x, to.z, flow); }
      const d = Math.hypot(to.x - me.x, to.z - me.z);
      if (!game.grid.downhill(me.x, me.z, flow, out) || d < 3 || (q.id === 'tower' && me.z < -7)) { out.x = (to.x - me.x) / d; out.z = (to.z - me.z) / d; }
      const s = Math.sin(me.yaw), c = Math.cos(me.yaw); ctl.x = out.x * c - out.z * s; ctl.y = -(out.x * s + out.z * c); ctl.run = low > 8;
    } else if (foe && low < 6) { if (rnd() < 0.01) side = -side; ctl.x = side * 0.8; ctl.y = -0.6; }
    if (shot) {
      const dx = shot.x - me.x, dz = shot.z - me.z, turn = wrap(Math.atan2(-dx, -dz) - me.yaw);
      me.yaw += Math.max(-7 * dt, Math.min(7 * dt, turn)); me.pitch += (Math.atan2(shot.y - eye, Math.hypot(dx, dz)) - me.pitch) * 0.3;
      if (Math.abs(turn) < 0.12) { const a = me.yaw + (rnd() - 0.5) * 0.07, p = me.pitch + (rnd() - 0.5) * 0.07; me.fire({ o: [me.x, eye, me.z], d: [-Math.sin(a) * Math.cos(p), Math.sin(p), -Math.cos(a) * Math.cos(p)] }, 1); }
    } else if (ctl.x || ctl.y) me.yaw += Math.max(-5 * dt, Math.min(5 * dt, wrap(Math.atan2(-out.x, -out.z) - me.yaw)));
    return ctl;
  };
}

test('each job knows its map, and the two of its own cannot be picked for anything else', () => {
  assert.equal(CS.mapFor('tower', 'moon'), 'tower'); assert.equal(CS.mapFor('bus', 'moon'), 'route'); assert.equal(CS.mapFor('heist', 'moon'), 'moon'); assert.equal(CS.mapFor('', 'moon'), 'moon'); assert.equal(CS.mapFor(undefined, 'moon'), 'moon');
  for (const id of ['tower', 'route']) { assert.ok(CS.MAPS[id]); assert.ok(!CS.PLACES.includes(id)); }
});

const playOn = (b, limit, seed) => { const go = player(b.game, b.me, seed); for (let i = 0; i < limit * 30 && b.game.phase !== 'over'; i++) { b.me.step(DT, go(DT)); b.game.step(DT); } return b.over(); };

/* ---------- the endless tower ---------- */

test('the tower: every floor for every luck can be walked all over, and looks the same on every phone', () => {
  const { q, game } = start('tower'), T = CS.TOWER;
  for (const luck of [1, 7, 1234, 99991]) for (let floor = 1; floor <= 60; floor++) {
    const list = T.build(floor, luck); assert.deepEqual(list, T.build(floor, luck)); assert.ok(list.props.length >= 5, 'floor ' + floor);
    q.luck = luck; q.furnish(floor);
    const { grid } = game, n = grid.n, flow = grid.flood(0, -7.4, new Uint16Array(n * n));
    let open = 0, shut = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = grid.mid(i), z = grid.mid(j); if (Math.abs(x) > T.half - 0.6 || Math.abs(z) > T.half - 0.6 || !grid.open(x, z)) continue; if (flow[j * n + i] === 65535) shut++; else open++; }
    assert.ok(open > 500 && shut < open * 0.02, `floor ${floor}, luck ${luck}: ${shut} spots are shut off, ${open} open`);
  }
});

test('the tower: a boss every ten floors, something special in between, and always harder', () => {
  const T = CS.TOWER;
  for (let n = 1; n <= 100; n++) { assert.equal(T.isBoss(n), n % 10 === 0); assert.ok(!(T.isBoss(n) && T.twist(n))); if (T.twist(n)) assert.ok(T.twists[T.twist(n)].line); }
  assert.equal(new Set([1, 11, 21, 31, 41, 51, 61, 71, 81, 91].map((n) => T.zone(n).name)).size, 10);
  const weigh = (n) => T.list(n, 1, 1, CS.random(3)).reduce((s, k) => s + CS.ENEMIES[k].hp, 0);
  assert.ok(weigh(5) > weigh(1) && weigh(25) > weigh(5) && weigh(55) > weigh(25));
});

test('the tower: up, fight, into the lift, up again, and back on your feet with every new floor', () => {
  const b = start('tower'), { game, q, me } = b;
  assert.equal(q.stage, 'ride'); step(b, 4); assert.equal(q.stage, 'fight'); assert.equal(q.floor, 1);
  step(b, 40, () => { me.hurt = () => {}; if (q.stage === 'fight') { me.x = 4; me.z = 4; for (const f of game.foes) if (!f.dead) game.kill(f, { by: me.id }); } });
  assert.ok(q.floor >= 1 && b.said('doors') + b.said('lift') > 0, 'the lift comes'); const floor = q.floor;
  step(b, 60, () => { if (q.stage === 'lift') { me.x = 0; me.z = -9.3; } if (q.stage === 'fight') { me.x = 4; me.z = 4; for (const f of game.foes) if (!f.dead) game.kill(f, { by: me.id }); } });
  assert.ok(q.floor > floor, `floor ${q.floor} after ${floor}`); assert.ok(b.seen.some((e) => e[0] === 'cleared'));
  /* Alone and down: that was it. */
  me.alive = false; step(b, 5); assert.equal(game.phase, 'over'); assert.deepEqual([b.over().won, b.over().floor], [false, q.floor]);
});

test('the tower: played for real, a few floors on an easy day', () => {
  const b = start('tower', { level: 0, seed: 3 }), r = playOn(b, 170, 3);
  assert.ok(b.q.floor >= 4, 'floor ' + b.q.floor); if (r) assert.equal(r.floor, b.q.floor);
});

/* ---------- the treasure robbery ---------- */

test('the robbery: the safe and the van have room on every map, and you can walk from one to the other', () => {
  for (const world of CS.PLACES) {
    const { q, game } = start('heist', { world }), again = start('heist', { world, seed: 88 }).q, { grid } = game, n = grid.n;
    assert.deepEqual([q.safe, q.van], [again.safe, again.van], world + ': the same on every phone');
    const flow = grid.flood(q.door.x, q.door.z, new Uint16Array(n * n)), way = (at) => flow[grid.at(at.z) * n + grid.at(at.x)];
    assert.ok(way(q.rear) < 65535 && way(game.start) < 65535, world + ': the way is open');
    assert.ok(Math.hypot(q.van.x - q.safe.x, q.van.z - q.safe.z) > 9, world + ': not next to each other');
  }
});

test('the robbery: the drill gets stuck, gold makes you slow, falls when you do, and counts in the van', () => {
  const b = start('heist'), { game, q, me } = b, H = CS.HEIST, put = (at) => { me.x = at.x; me.z = at.z; me.y = 0; };
  me.hurt = () => {}; const calm = () => { for (const f of game.foes) if (!f.dead) game.kill(f, { by: me.id }); };
  step(b, 2); assert.equal(q.stage, 'go'); assert.ok(q.pace(me) === 1);
  step(b, 90, () => { calm(); if (q.stage !== 'grab') put(q.door); });
  assert.equal(q.stage, 'grab'); assert.ok(b.said('jam') > 0 && b.said('fixed') === b.said('jam')); assert.equal(b.said('open'), 1);
  const bags = q.bags; assert.ok(bags <= H.bags[0]);
  put(q.door); step(b, 0.9 * H.most + 0.4, calm); assert.equal(q.loadOf(me), H.most); assert.ok(q.pace(me) < 1);
  /* Down: whatever you had lies there. */
  me.alive = false; const at = { x: me.x, z: me.z }; step(b, 0.3, calm); assert.equal(q.loadOf(me), 0); assert.equal(q.piles.reduce((s, p) => s + p[2], 0), H.most); assert.ok(Math.hypot(q.piles[0][0] - at.x, q.piles[0][1] - at.z) < 2);
  assert.equal(q.lives, H.lives(1) - 1);
  step(b, H.back + 1, calm); assert.ok(me.alive, 'you are back');
  put({ x: q.piles[0][0], z: q.piles[0][1] }); step(b, 0.5, calm); assert.ok(q.loadOf(me) > 0);
  put(q.rear); step(b, 0.5, calm); assert.equal(q.loadOf(me), 0); assert.ok(q.stash > 0);
  /* All of it, the diamond too. */
  step(b, 60, () => { calm(); if (q.loadOf(me) >= H.most || !(q.bags || q.gem === 'in')) put(q.piles.length ? { x: q.piles[0][0], z: q.piles[0][1] } : q.rear); else put(q.door); if (q.loadOf(me) && !q.bags && q.gem !== 'in') put(q.rear); });
  const r = b.over(); assert.ok(r && r.won, JSON.stringify(r)); assert.ok(r.gem && r.gold > H.gem, JSON.stringify(r));
});

test('the robbery: whoever misses the van goes home with less, and without lives it is over', () => {
  const b = start('heist', { seed: 9 }), { game, q, me } = b;
  step(b, 20, () => { if (q.stage === 'go') { me.x = q.door.x; me.z = q.door.z; } }); assert.equal(q.stage, 'drill');
  step(b, 60, () => { me.alive = false; });
  assert.equal(game.phase, 'over'); assert.equal(b.over().won, false); assert.equal(q.lives, 0);
});

test('the robbery: played for real', () => { const b = start('heist', { level: 0, seed: 4 }), r = playOn(b, 260, 4); assert.ok(r, 'it ends'); assert.ok(r.won, JSON.stringify(r)); });

/* ---------- the bus ---------- */

test('the bus: its road is free all the way, with a stop, a wreck, an engine that dies and a gate', () => {
  const { q, game } = start('bus'), B = CS.BUS, own = new Set([...q.solids, q.wreck]);
  assert.deepEqual(B.plan.map((p) => p.is).filter((v) => v === 'stop').length, 3); for (const is of ['wreck', 'fix', 'gate']) assert.ok(B.plan.some((p) => p.is === is), is);
  for (let d = 7; d < B.plan.at(-1).at; d += 0.5) {
    const at = B.pose(d), c = Math.cos(at.yaw), s = Math.sin(at.yaw);
    for (let lx = -1.3; lx <= 1.31; lx += 0.65) for (let lz = -4.6; lz <= 4.7; lz += 0.6) for (const o of game.solids) if (!own.has(o) && !o.gone && o.y0 < 2.4 && o.y1 > 0.3) assert.ok(!CS.covers(o, at.x + lx * c + lz * s, at.z - lx * s + lz * c, 0), `something stands on the road at ${d} m`);
  }
});

test('the bus: it takes along whoever stands on its roof', () => {
  const b = start('bus'), { q, me } = b; me.hurt = () => {}; q.hurt = () => {};
  step(b, 6.2); const top = Math.max(...q.solids.map((s) => s.y1)); me.x = q.at.x; me.z = q.at.z; me.y = top; me.vy = 0;
  const from = { x: me.x, z: me.z }; step(b, 6);
  assert.ok(Math.hypot(me.x - from.x, me.z - from.z) > 5, 'it moved'); assert.ok(me.y > 2 && Math.hypot(me.x - q.at.x, me.z - q.at.z) < 0.6, `still on it: ${me.y.toFixed(2)}`);
});

test('the bus: nobody gets on while they are close, it waits for you, and the end counts the people', () => {
  const b = start('bus'), { game, q, me } = b; me.hurt = () => {};
  const calm = () => { for (const f of game.foes) if (!f.dead) game.kill(f, { by: me.id }); }, by = () => { const s = q.stage === 'fix' ? q.nose : CS.BUS.beside(q.at, 3, 0); me.x = s.x; me.z = s.z; me.y = 0; if (q.stage === 'wreck' && !q.wreck.gone) q.struck(q.wreck, 40, { by: me.id }); };
  step(b, 8, calm); me.x = 28; me.z = 28; step(b, 3, () => { calm(); me.x = 28; me.z = 28; }); assert.ok(q.waits, 'it waits'); const d = q.d; step(b, 3, () => { calm(); me.x = 28; me.z = 28; }); assert.ok(q.d - d < 1.2);
  step(b, 200, () => { calm(); by(); });
  const r = b.over(); assert.ok(r && r.won, JSON.stringify([q.stage, q.d, r])); assert.equal(r.people, CS.BUS.all); assert.ok(r.all);
});

test('the bus: it breaks down when nobody helps', () => { const b = start('bus', { level: 2 }), { me } = b; me.hurt = () => {}; step(b, 400, () => { me.x = b.q.at.x; me.z = b.q.at.z; me.y = 2.6; }); assert.equal(b.game.phase, 'over'); assert.equal(b.over().won, false); });
test('the bus: played for real, up on the roof', () => {
  const b = start('bus', { seed: 2 }), { q, me } = b, go = player(b.game, me, 2);
  for (let i = 0; i < 330 * 30 && b.game.phase !== 'over'; i++) {
    if (me.alive && q.stage === 'fix' && me.y > 1) { me.x = q.nose.x; me.z = q.nose.z; me.y = 0; me.on = null; }
    if (me.alive && q.stage !== 'fix' && me.y < 2) { me.x = q.at.x; me.z = q.at.z; me.y = 2.56; me.grounded = true; }
    go(DT); me.step(DT, { x: 0, y: 0 }); b.game.step(DT);
  }
  const r = b.over(); assert.ok(r, 'it ends'); assert.ok(r.won, JSON.stringify(r)); assert.ok(r.people >= CS.BUS.aboard);
});

/* ---------- together ---------- */

function crew(play, n = 2) {
  const hub = room(), join = (id) => {
    const p = hub.phone(id), { app } = p;
    app.start = (opt) => { app.net.leave(); app.opt = opt; app.ended = null; app.playing = true; const g = (app.game = new CS.Game({ world: opt.world, mode: 'survival', play: opt.play, seed: 5 + hub.phones.length, level: 1 })); app.me = new CS.Player(g, LOAD, id, id); g.players.push(app.me); app.said = []; g.on((t, d) => { if (app.game !== g) return; if (t === 'questover') app.ended = d; if (t === 'quest') app.said.push(d.what); }); app.net.enter(g, opt); app.me.hurt = () => {}; };
    app.together = () => { throw new Error('two games of the same kind in one room'); };
    /* A moment to hear who is there. */
    hub.run(0.5); const o = app.net.together(play); app.start({ net: 'coop', ...o }); return p;
  };
  const list = [join('ann')]; hub.run(1); for (let i = 1; i < n; i++) list.push(join(['bob', 'cid', 'dee'][i - 1])); hub.run(1);
  return { hub, join, list };
}
const clean = (p) => { for (const f of p.g.foes) if (!f.dead) p.g.kill(f, { by: p.link.id }); };

for (const play of ['tower', 'heist', 'bus']) test('together: ' + play + ' is the same job on every phone, small enough to send, and goes on when the first one leaves', () => {
  const { hub, join, list: [a, b] } = crew(play), qa = a.g.quest, qb = b.g.quest;
  assert.ok(a.g.host && !b.g.host); assert.equal(a.g.world, CS.mapFor(play, 'arena')); assert.equal(b.g.world, a.g.world); assert.equal(b.app.opt.play, play); assert.equal(a.g.players.length, 2);
  const go = () => { clean(a); if (play === 'tower') { for (const p of [a, b]) if (p.g.quest.stage === 'lift') { p.me.x = p === a ? -0.5 : 0.5; p.me.z = -9.3; } else if (p.g.quest.stage === 'fight') { p.me.x = p === a ? 4 : -4; p.me.z = 4; } }
    if (play === 'heist') { b.me.x = qa.door.x; b.me.z = qa.door.z; a.me.x = qa.rear.x; a.me.z = qa.rear.z; }
    if (play === 'bus') { const s = qa.stage === 'fix' ? qa.nose : CS.BUS.beside(qa.at, 3, 0); for (const p of [a, b]) { p.me.x = s.x; p.me.z = s.z; } if (qb.stage === 'wreck' && !qb.wreck.gone) qb.struck(qb.wreck, 20, { by: 'bob' }); } };
  hub.run(45, go);
  const same = () => { assert.equal(qb.stage, qa.stage); if (play === 'tower') { assert.ok(qa.floor > 2); assert.equal(qb.floor, qa.floor); assert.equal(qb.luck, qa.luck); assert.deepEqual(b.g.solids.map((s) => [s.x, s.z]), a.g.solids.map((s) => [s.x, s.z])); } if (play === 'heist') { assert.ok(Math.abs(qa.drill - qb.drill) < 0.05 && qa.drill > 0.3); assert.deepEqual([qb.bags, qb.lives], [qa.bags, qa.lives]); } if (play === 'bus') { assert.ok(Math.abs(qa.d - qb.d) < 0.4 && qa.d > 30, `${qa.d} ${qb.d}`); assert.deepEqual([qb.people, qb.act], [qa.people, qa.act]); } };
  hub.run(0.4); if (play !== 'tower') same(); assert.ok(hub.most < 3000, hub.most + ' characters');
  /* Somebody comes later. */
  const c = join('cid'); hub.run(1.2, go); hub.run(0.4); const qc = c.g.quest; assert.ok(!c.g.host); assert.equal(qc.stage, qa.stage); assert.ok(c.app.said.length < 4, 'not everything that happened before: ' + c.app.said);
  if (play === 'bus') assert.ok(Math.hypot(c.me.x - qa.at.x, c.me.z - qa.at.z) < 13, 'starts at the bus'); if (play === 'tower') assert.equal(qc.floor, qa.floor);
  /* The first one leaves in the middle of it. */
  const was = { floor: qa.floor, drill: qa.drill, d: qa.d, people: qa.people }; a.leave(); hub.run(12);
  const h = [b, c].find((p) => p.g.host), o = h === b ? c : b; assert.ok(h && !o.g.host, 'one of the others runs it now'); assert.equal(h.g.phase === 'over', false);
  if (play === 'tower') assert.ok(h.g.quest.floor >= was.floor); if (play === 'heist') assert.ok(h.g.quest.drill >= was.drill - 0.05); if (play === 'bus') { assert.ok(h.g.quest.d >= was.d - 1); assert.ok(h.g.quest.people >= was.people); }
  assert.equal(o.g.quest.stage, h.g.quest.stage);
});

test('together: gold travels. What a guest carries, loses and brings home counts for everybody', () => {
  const { hub, list: [a, b] } = crew('heist'), qa = a.g.quest, qb = b.g.quest, H = CS.HEIST;
  hub.run(95, () => { clean(a); if (qa.stage === 'go' || qa.stage === 'drill') { b.me.x = qa.door.x; b.me.z = qa.door.z; a.me.x = qa.door.x + 0.4; a.me.z = qa.door.z; } });
  assert.equal(qa.stage, 'grab'); assert.equal(qb.stage, 'grab'); assert.equal(qa.full, H.bags[1]);
  hub.run(3, () => clean(a)); assert.equal(qa.loads.bob, H.most); assert.equal(qb.loadOf(b.me), H.most); assert.ok(qb.pace(b.me) < 1);
  hub.run(2, () => { clean(a); b.me.x = qa.rear.x; b.me.z = qa.rear.z; }); assert.ok(qa.stash >= H.most); assert.equal(qb.stash, qa.stash);
  hub.run(120, () => { clean(a); for (const p of [a, b]) { p.me.x = qa.rear.x; p.me.z = qa.rear.z; } });
  assert.ok(a.app.ended && a.app.ended.won && b.app.ended, 'both hear about it'); assert.deepEqual(b.app.ended, a.app.ended);
});

test('odd news from another phone does no harm', () => {
  for (const play of ['tower', 'heist', 'bus']) for (const a of [[], [null], [-5, 'x', 99, {}, [], 1e99], Array(20).fill(NaN), Array(20).fill(1e12), Array(20).fill('<b>')]) {
    const b = start(play); b.game.host = false; assert.doesNotThrow(() => { b.q.copy(a, { phase: 'fight', wave: 3, left: 2 }); step(b, 1); }, play + JSON.stringify(a)); assert.ok(Number.isFinite(b.me.x) && Number.isFinite(b.me.z), play);
    b.q.line(); b.q.bar(); b.q.work(); b.q.watch(); b.q.show(); if (b.q.still) JSON.stringify(b.q.still());
  }
});

/* ---------- what you keep ---------- */

test('what the new modes count is kept, and version 3.9 leaves it alone', () => {
  const save = CS.tidySave({ name: 'ann', got: [], more: { towerbest: 14, floors: 60, heists: 3, heistbest: 17, bags: 40, buses: 2, people: 25 } }), sent = CS.packSave(save), back = CS.tidySave(JSON.parse(JSON.stringify(sent)));
  for (const k of ['towerbest', 'floors', 'heists', 'heistbest', 'bags', 'buses', 'people']) { assert.equal(back.more[k], save.more[k], k); assert.ok(save.more[k] > 0, k); }
  assert.ok(sent.got.some((g) => g.startsWith('%1'))); assert.ok(sent.got.every((g) => g.length < 40));
});

test('no two counters share a name, and a save from 4.0.0 does not turn revolver kills into bags', () => {
  assert.equal(new Set(CS.COUNTED).size, CS.COUNTED.length); assert.equal(new Set(CS.ROWS.map((r) => r.k)).size, CS.ROWS.length);
  /* What 4.0.0 wrote: its seven numbers, with the revolver in the fifth place. */
  const now = CS.packSave(CS.tidySave({ name: 'ann', got: [], more: { gold: 77, towerbest: 9, floors: 8, heists: 3, heistbest: 11, spare40: 77, buses: 2, people: 25 } }));
  const back = CS.tidySave(JSON.parse(JSON.stringify(now)));
  assert.deepEqual([back.more.gold, back.more.bags, back.more.towerbest, back.more.buses, back.more.people], [77, 0, 9, 2, 25]);
});
