/* The two maps of 4.4: the house where you walk on the walls and the ceiling, and the time machine that changes while you play.
   Also: every kind of battle runs on both of them.                                                                              */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, T, DT, LOAD, battle } = require('./room');
for (const f of ['base', 'quest', 'tower', 'heist', 'bus']) require(`../web/js/${f}.js`);
const { abs, hypot, PI, sin, cos } = Math, F = CS.FOLD, near = (a, b, e = 1e-6, say = '') => assert.ok(abs(a - b) < e, `${say} ${a} ${b}`);

const solo = (more = {}) => {
  const g = new CS.Game({ world: 'house', mode: 'survival', seed: 4, level: 1, ...more }), me = new CS.Player(g, LOAD), log = [];
  g.on((t, d) => log.push([t, d])); g.players.push(me); g.queue = []; g.hold = true; g.foes = [];
  const run = (sec, ctl = { x: 0, y: 0 }, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { g.foes = g.foes.filter((f) => f.keep || f.dead); me.step(DT, ctl); g.step(DT); if (each) each(); } };
  return { g, me, log, run };
};
/* The line from your eyes to a spot on the strip, straight through the room. */
const look = (g, me, to) => { const a = CS.fold.into(me.x, me.eye), b = CS.fold.into(to[0], to[1]), f = CS.fold.frame(me.x), v = [b[0] - a[0], b[1] - a[1], to[2] - me.z], l = hypot(...v), d = [(v[0] * f.tx + v[1] * f.ty) / l, (v[1] * f.tx - v[0] * f.ty) / l, v[2] / l]; return { ray: { o: [me.x, me.eye, me.z], d }, far: l }; };

test('the strip closes to a room: floor, two walls and a ceiling, without a gap', () => {
  for (let x = -F.seam + 0.01; x < F.seam; x += 0.173) {
    const a = CS.fold.into(x, 0), b = CS.fold.into(x + 0.001, 0); assert.ok(hypot(a[0] - b[0], a[1] - b[1]) < 0.0011);
    for (const y of [0.1, 0.7, 1.4]) { const r = CS.fold.back(...CS.fold.into(x, y)); near(r[0], x, 1e-6, 'x'); near(r[1], y, 1e-6, 'y'); }
  }
  assert.deepEqual(CS.fold.into(0, 0), [0, 0]); near(CS.fold.into(F.seam, 0)[1], F.high); near(abs(CS.fold.into((F.foot + F.head) / 2, 0)[0]), F.side);
  /* Every line from the middle of the room meets something. */
  for (let a = 0; a < 6.28; a += 0.37) for (const z of [-0.9, 0, 0.9]) { const s = CS.fold.shell(0, F.high / 2, 0, cos(a), sin(a), z), t = s.t; assert.ok(t > 1 && t < 40); if (!s.end) near(CS.fold.back(cos(a) * t, F.high / 2 + sin(a) * t)[1], 0, 1e-6); }
});

test('only this map is folded', () => { for (const w of CS.PLACES) assert.equal(CS.folded(w), w === 'house', w); });

test('you hit whoever stands over your head, on the ceiling, and also on a wall', () => {
  for (const x of [F.seam - 2, -(F.foot + F.head) / 2, 2.5]) {
    const { g, me } = solo(); g.solids = []; g.sorted = null; me.x = 0; me.z = 0; me.y = 0; me.eye = 1.45;
    const f = g.spawn('zombie', { x, z: -2.5 }, { state: 'move', t: 1, y: 0, up: 0, hp: 50 }), aim = look(g, me, [x, 1, -2.5]); f.keep = true;
    const hit = g.trace(aim.ray.o, aim.ray.d, {}); assert.equal(hit.hits.length, 1, 'at ' + x); assert.equal(hit.hits[0].foe, f); assert.ok(aim.far < 9, 'the way through the air is short');
    const was = f.hp; me.cool = 0; me.fire(aim.ray, 0); assert.ok(f.hp < was);
  }
});

test('a big thing in the middle of the room stops a shot', () => {
  const { g, me } = solo(); me.x = 0; me.z = 0; me.eye = 1.45; g.solids = []; g.sorted = null;
  const f = g.spawn('zombie', { x: F.seam - 0.5, z: 0 }, { state: 'move', t: 1, y: 0, up: 0 }), aim = look(g, me, [f.x, 1, 0]); assert.equal(g.trace(aim.ray.o, aim.ray.d, {}).hits.length, 1); assert.ok(g.canSpot(aim.ray.o, f.x, 1, 0));
  g.solids = [{ id: 1, prop: 0, kind: 'test', gone: false, c: 1, s: 0, x: 0, z: 0, hw: 2, hd: 2, y0: 2.2, y1: 2.8 }]; g.sorted = null;
  assert.equal(g.trace(aim.ray.o, aim.ray.d, {}).hits.length, 0); assert.ok(!g.canSpot(aim.ray.o, f.x, 1, 0));
});

test('you walk from the floor up the wall onto the ceiling, and a high jump takes you there at once', () => {
  const { g, me, run, log } = solo(); g.solids = []; g.grid.rebuild(g.solids); me.x = 0; me.z = 8; me.yaw = -PI / 2;
  run(7, { x: 0, y: 1 }); assert.ok(me.x > F.head, 'came as far as ' + me.x); near(me.y, 0, 0.01, 'still has both feet on it');
  Object.assign(me, { x: 1, z: 8, y: 0, vx: 0, vy: 0, vz: 0, yaw: 0.4, grounded: true }); run(0.1);
  me.vy = 9; me.grounded = false; run(0.9); assert.equal(log.filter((e) => e[0] === 'flipped').length, 1); assert.ok(abs(me.x) > F.top, 'on the ceiling: ' + me.x); run(1); assert.ok(me.grounded && me.y < 0.05 && me.alive);
});

test('the enemies find you wherever you are', () => {
  for (const x of [0, (F.foot + F.head) / 2, F.seam - 1.5, -F.seam + 1.5]) {
    const { g, me, run } = solo(); me.x = x; me.z = 1.2; g.slide(me, 0.36, 0); g.mortal = true;
    for (let i = 0; i < 3; i++) { const f = g.spawn('zombie', { x: -x + i * 1.3 - 1.3, z: -12 }, { state: 'move', t: 1 }); f.keep = true; f.gait = 1.6; }
    let best = 99; run(24, undefined, () => { me.hp = 100; for (const f of g.foes) best = Math.min(best, hypot(f.x - me.x, f.z - me.z)); });
    assert.ok(best < 1.8, `at ${x.toFixed(1)}: ${best.toFixed(1)} away`);
  }
});

test('the clock strikes: dinosaurs, knights and the future, one after the other, and everybody sees the same', () => {
  const g = new CS.Game({ world: 'times', mode: 'survival', seed: 2 }); g.players.push(new CS.Player(g, LOAD)); const seen = [];
  for (let w = 1; w <= 7; w++) { g.wave = w; g.phase = 'fight'; seen.push(CS.eraOf(g)); } assert.equal(seen.join(), '0,1,2,0,1,2,0');
  const a = battle({ world: 'times' }), all = new Set(); for (let t = 0; t < 400; t += 5) { a.g.time = t; a.g.timeLeft = 400 - t; const e = CS.eraOf(a.g); assert.ok(e === 0 || e === 1 || e === 2); all.add(e); } assert.equal(all.size, 3);
});

test('every kind of battle runs on both maps, and nobody ends up outside', () => {
  for (const world of ['house', 'times']) for (const kind of T.kinds) {
    const b = battle({ kind, world, size: 3, seed: 6 }), { g, me } = b, half = g.half; let shots = 0;
    g.on((t) => { if (t === 'botshot') shots++; });
    b.run(26, () => { me.hp = Math.max(me.hp, 60); });
    for (const s of g.seats) if (s.f && !s.f.dead) { assert.ok(abs(s.f.x) <= half + 0.01 && abs(s.f.z) <= half + 0.01 && Number.isFinite(s.f.up), `${world} ${kind} ${s.f.x} ${s.f.z}`); }
    assert.ok(Number.isFinite(me.x + me.y + me.z), world + ' ' + kind);
    if (kind === 'fight' || kind === 'last') assert.ok(shots > 3, `${world} ${kind}: they shoot, ${shots}`);
  }
});

test('the two teams of a battle start apart, and with nothing in their way', () => {
  for (const world of ['house', 'times']) for (const kind of ['fight', 'flag']) {
    const b = battle({ kind, world, size: 3 }), { g } = b; b.run(0.05); const at = g.seats.map((s) => g.standing(s)), [A, B] = [0, 1].map((side) => g.seats.filter((s) => s.side === side).map((s) => at[s.n]));
    for (const p of A) for (const q of B) assert.ok(hypot(p.x - q.x, p.z - q.z) > 9, `${world} ${kind}`);
    for (const p of at) { const q = { x: p.x, z: p.z }; g.slide(q, 0.33, 0); assert.ok(hypot(q.x - p.x, q.z - p.z) < 0.05, `${world} ${kind} stands in something at ${p.x} ${p.z}`); }
  }
});

test('waves, base, robbery, bus, boss rush and duel start on both maps', () => {
  for (const world of ['house', 'times']) for (const opt of [{ mode: 'survival' }, { mode: 'survival', play: 'base' }, { mode: 'survival', play: 'heist' }, { mode: 'survival', play: 'bus' }, { mode: 'survival', play: 'rush' }, { mode: 'duel' }]) {
    const g = new CS.Game({ world: opt.play && CS.mapFor ? CS.mapFor(opt.play, world) : world, seed: 3, level: 1, ...opt }), me = new CS.Player(g, LOAD); g.players.push(me); if (g.startDuel) g.startDuel();
    for (let i = 0; i < 60 * 14; i++) { me.hp = 100; me.step(DT, { x: 0, y: 0 }); g.step(DT); }
    assert.ok(Number.isFinite(me.x) && g.time > 13, world + ' ' + (opt.play || opt.mode));
  }
});

/* This went wrong once: a function of the game had the same name as a list that team battles keep, and the battles stopped. */
test('nothing that is stored on a game hides one of its functions', () => {
  for (const kind of T.kinds) { const b = battle({ kind, world: 'times', size: 3 }); b.run(4); for (const [o, P] of [[b.g, CS.Game.prototype], [b.me, CS.Player.prototype]]) for (const k of Object.keys(o)) { const d = Object.getOwnPropertyDescriptor(P, k); assert.ok(!d || typeof d.value !== 'function' || typeof o[k] === 'function', kind + ' ' + k); } }
});

test('fire reaches whoever walks on the ceiling above you, and nobody around the corner', () => {
  const { g, me } = solo(), fire = (f) => { const ray = look(g, me, [f.x, 1, f.z]).ray, was = f.hp; me.torch(ray, CS.WEAPONS.flame); return f.hp < was; };
  g.solids = []; g.sorted = null; Object.assign(me, { x: 0, z: 3, y: 0, eye: 1.45 });
  const up = g.spawn('zombie', { x: F.seam - 0.5, z: 1 }, { state: 'move', t: 1, y: 0, up: 0 }); let said = null; g.on((t, d) => { if (t === 'shot') said = d; });
  assert.ok(fire(up)); assert.ok(said.lines[0].hit);
  g.foes.length = 0; const far = g.spawn('zombie', { x: F.seam - 0.5, z: -14 }, { state: 'move', t: 1, y: 0, up: 0 }); assert.ok(!fire(far), 'too far away');
});
