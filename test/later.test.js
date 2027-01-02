/* What came with version 2.7. Run with: node --test test/later.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
require('../web/js/data.js');
require('../web/js/lands.js');
require('../web/js/lands2.js');
require('../web/js/lands3.js');
require('../web/js/lands4.js');
require('../web/js/progress.js');
require('../web/js/rules.js');
require('../web/js/teams.js');
require('../web/js/last.js');
require('../web/js/hide.js');
require('../web/js/lava.js');
require('../web/js/mix.js');
require('../web/js/plans.js');
require('../web/js/controls.js');
globalThis.window = globalThis;
require('../web/js/gifts.js');
require('../web/js/fold.js');
require('../web/js/alive.js');
require('../web/js/breach.js');
const CS = globalThis.CS;

const LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }, DT = 1 / 60, STILL = { x: 0, y: 0 };
function setup({ world = 'camera', mode = 'survival', load = {}, seed = 7, props, rest = true, ...more } = {}) {
  const g = new CS.Game({ world, mode, seed, ...more }), log = [];
  if (props) {
    g.solids = CS.makeSolids(props.map((p) => ({ rot: 0, size: 1, ...p })));
    g.zips = props.filter((p) => p.to).map((p) => ({ prop: p, a: [p.x, p.y || 0, p.z], b: p.to, len: Math.hypot(p.to[0] - p.x, p.to[1] - (p.y || 0), p.to[2] - p.z) }));
    g.grid.rebuild(g.solids);
  }
  if (rest) { g.hold = true; g.clock = 1e9; }
  g.on((type, data) => log.push([type, data]));
  const p = new CS.Player(g, { ...LOAD, ...load });
  g.players.push(p);
  const count = (t, ok = () => true) => log.filter((e) => e[0] === t && ok(e[1])).length;
  const run = (sec, ctl = STILL, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { p.step(DT, ctl); g.step(DT); if (each && each(i * DT) === false) return i * DT; } return sec; };
  return { g, p, log, count, run };
}
const put = (g, kind, x, z, extra = {}) => { const f = g.spawn(kind, { x, z }, { state: 'move', t: 1, ...extra }); g.setHeight(f); return f; };

/* ---------- things that move ---------- */

test('a lift takes you up when you step on it, waits, and brings you down again', () => {
  const { g, p, run } = setup({ props: [{ kind: 'lift', x: 0, z: 0, up: 3 }] }), s = g.solids.find((q) => q.lift);
  p.x = 3; p.z = 0.2; run(3);
  assert.ok(Math.abs(s.y1 - 0.16) < 1e-9, 'nobody on it: it stays below');
  p.x = 0; p.z = 0.2; run(0.4);
  assert.ok(p.grounded && p.y > 0.1);
  let bumpy = 0, top = 0;
  run(4, STILL, () => { if (p.grounded) bumpy = Math.max(bumpy, Math.abs(p.y - s.y1)); top = Math.max(top, p.y); });
  assert.ok(Math.abs(top - 3) < 0.05, 'to the top: ' + top.toFixed(2));
  assert.ok(bumpy < 0.12, 'you stand on it all the way: ' + bumpy.toFixed(2));
  run(6, STILL, () => s.lift.go !== 'low');
  assert.ok(p.y < 0.3 && p.grounded, 'and down again');
});
test('a lift never crushes anybody and enemies walk underneath', () => {
  const { g, p, run } = setup({ props: [{ kind: 'lift', x: 0, z: 0, up: 3 }] }), s = g.solids.find((q) => q.lift);
  s.y1 = 2; s.lift.go = 'down'; p.x = 0; p.z = 0.2; p.y = 0;
  run(2);
  assert.ok(p.alive && Math.hypot(p.x, p.z) > 0.9, 'pushed aside');
  assert.ok(g.grid.open(0, 0.4), 'the way goes through');
});
test('a door opens for you, closes behind you, and enemies have to break it', () => {
  const { g, p, run, count } = setup({ props: [{ kind: 'hut', x: 0, z: 0 }] }), d = g.solids.find((q) => q.door);
  p.x = 0; p.z = 6; run(1);
  assert.equal(d.door.shut, 1);
  p.z = 3; run(0.6);
  assert.ok(d.door.shut < 0.05, 'open');
  p.yaw = 0; run(1.6, { x: 0, y: 1 });
  assert.ok(p.z < 0.2 && Math.abs(p.x) < 1.6, 'inside: ' + p.z.toFixed(2));
  p.z = -1.2; run(2);
  assert.equal(d.door.shut, 1, 'shut again');
  const f = put(g, 'zombie', 0, 5), hp = p.hp;
  const t = run(20, STILL, () => p.hp === hp);
  assert.ok(count('thud') > 1 && count('broken') === 1, 'it beat on the door');
  assert.ok(t > 3 && t < 19, 'and then it got to you after ' + t.toFixed(1) + ' s');
  assert.ok(Math.hypot(f.x, f.z) < 2.4);
});
test('jump next to a zip line and you slide to the other end, jump again to let go', () => {
  const props = [{ kind: 'zip', x: 0, z: 0, y: 3, to: [0, 0, -12] }], one = setup({ props });
  one.p.x = 0.6; one.p.z = 0.4; one.p.y = 0; one.p.jump();
  assert.equal(one.p.zip, null, 'not from below');
  one.run(1.5);
  Object.assign(one.p, { x: 0.6, z: 0.4, y: 3, vy: 0 });
  one.p.jump();
  assert.ok(one.p.zip);
  let last = 0, back = 0;
  const t = one.run(4, STILL, () => { back = Math.max(back, one.p.z - last); last = one.p.z; return Boolean(one.p.zip); });
  one.run(0.8);
  assert.ok(t > 1 && t < 2.6, 'it takes ' + t.toFixed(1) + ' s');
  assert.ok(back <= 1e-9 && one.p.z < -10.8 && one.p.y === 0, 'at the other end');
  const two = setup({ props });
  Object.assign(two.p, { x: 0, z: 0, y: 3, vy: 0 }); two.p.jump(); two.run(0.7); two.p.jump();
  assert.equal(two.p.zip, null);
  two.run(2);
  assert.ok(two.p.z > -9 && two.p.y === 0);
  const up = setup({ props });
  Object.assign(up.p, { x: 0, z: -12 }); up.p.jump();
  assert.equal(up.p.zip, null, 'never uphill');
});
test('a booster throws you the way it points, whether you walk or jump onto it', () => {
  for (const jump of [false, true]) {
    const { p, run } = setup({ props: [{ kind: 'booster', x: 0, z: 0, rot: Math.PI / 2 }] });
    p.x = 0; p.z = 0.3; p.y = jump ? 1 : 0;
    let top = 0;
    run(2.5, STILL, () => { top = Math.max(top, p.y); });
    assert.ok(p.x > 6 && p.x < 11 && Math.abs(p.z - 0.3) < 0.5, `lands at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    assert.ok(top > 2.4 && top < 3.4);
  }
});
test('every map has something of each kind, and it is the last thing on the list', () => {
  for (const w of CS.PLACES) {
    const kinds = CS.MAPS[w].props.map((q) => q.kind), first = kinds.findIndex((k) => CS.PROPS[k].moves);
    for (const k of ['hut', 'lift', 'zip', 'booster']) assert.ok(kinds.includes(k), w + ' ' + k);
    /* Only the walls you can blow up came after that, so the numbers of everything before them stayed the same. */
    assert.ok(kinds.slice(first).every((k, i, all) => CS.PROPS[k].moves || (k === 'weakwall' && all.slice(i).every((q) => q === 'weakwall'))), w);
  }
});
test('you can ride every lift onto a roof and take every zip line', () => {
  for (const w of CS.PLACES) {
    const { g, p, run } = setup({ world: w }), s = g.solids.find((q) => q.lift);
    Object.assign(p, { x: s.x, z: s.z, y: s.y1 });
    run(6, STILL, () => s.lift.go !== 'high');
    assert.ok(p.y > 2.5, w);
    const roof = g.solids.find((q) => q !== s && !q.tall && !q.lift && Math.abs(q.y1 - p.y) < 0.45 && Math.hypot(q.x - s.x, q.z - s.z) - Math.hypot(q.hw, q.hd) < 2);
    assert.ok(roof, w + ': a roof close by');
    const z = g.zips[0];
    Object.assign(p, { x: z.a[0], z: z.a[2], y: z.a[1] });
    p.jump();
    assert.ok(p.zip, w);
    run(6, STILL, () => Boolean(p.zip)); run(1);
    assert.ok(Math.hypot(p.x - z.b[0], p.z - z.b[2]) < 2.6, w + ': at the end');
  }
});

/* ---------- three new enemies ---------- */

test('the new ones come one after the other, and stay away when an old app is in the game', () => {
  const names = (wave, era) => new Set(Array.from({ length: 30 }, (_, i) => CS.waveList(wave, 2, 1, CS.random(i + 1), era)).flat());
  assert.ok(!names(3).has('spitter') && CS.waveList(4, 1, 1, CS.random(1)).includes('spitter'));
  assert.ok(!names(5).has('leaper') && CS.waveList(6, 1, 1, CS.random(1)).includes('leaper'));
  assert.ok(!names(6).has('riot') && CS.waveList(7, 1, 1, CS.random(1)).includes('riot'));
  for (const k of ['spitter', 'leaper', 'riot']) assert.ok(!names(12, false).has(k));
  assert.deepEqual(CS.ENEMY_IDS.slice(0, 9), ['zombie', 'runner', 'drone', 'brute', 'boss', 'human', 'spitter', 'riot', 'leaper']);
});
test('the spitter keeps away and spits, and you can dodge it', () => {
  const { g, p, run, count, log } = setup();
  put(g, 'spitter', 0, -9);
  run(6);
  const spat = log.filter((e) => e[0] === 'bolt' && e[1].bolt.kind === 'spit').length;
  assert.ok(spat >= 1, 'it spits');
  assert.ok(count('ouch') >= 1 && p.hp < 100, 'and hits you when you stand still');
  assert.ok(g.foes.every((f) => Math.hypot(f.x - p.x, f.z - p.z) > 3.5), 'from a distance');
  const two = setup(); put(two.g, 'spitter', 0, -9);
  let dir = 1; two.run(9, STILL, (t) => { dir = Math.floor(t / 1.6) % 2 ? 1 : -1; two.p.vx = 0; two.p.step(0, STILL); two.p.x += dir * 3.4 * DT; });
  assert.ok(two.p.hp > p.hp - 25);
});
test('the plate stops bullets from the front, not from the side, and not a blade or a bomb', () => {
  const shot = (yaw, load = {}, act) => { const s = setup({ load }), f = put(s.g, 'riot', 0, -4, { remote: false }); s.g.host = false; f.yaw = yaw; const ray = { o: [0, 1.2, 0], d: [0, 0, -1] }; if (act) act(s, f, ray); else { s.p.cool = 0; s.p.fire(ray, 0); } return { lost: f.max - f.hp, plated: s.count('plated') }; };
  const front = shot(0), side = shot(Math.PI / 2 + 0.6), behind = shot(Math.PI);
  assert.ok(front.lost === 0 && front.plated === 1, JSON.stringify(front));
  assert.ok(side.lost > 0 && behind.lost > 0 && !behind.plated);
  assert.ok(shot(0, {}, (s, f) => { s.p.z = -2.2; s.p.equip(2); s.p.cool = 0; s.p.fire({ o: [0, 1.3, -2.2], d: [0, 0, -1] }); }).lost > 0, 'a blade');
  assert.ok(shot(0, {}, (s) => s.g.blast(0, 0.3, -3.2, 5, 130, { by: 'me', weapon: 'grenade' })).lost > 0, 'a bomb');
});
test('it turns slowly, so you can run round it', () => {
  const { g, p, run } = setup(), f = put(g, 'riot', 0, 0), seen = [];
  p.x = 0; p.z = 3; f.yaw = 0;
  run(2.2, STILL, (t) => { const a = t * 1.9; p.x = f.x + Math.sin(a) * 2.6; p.z = f.z + Math.cos(a) * 2.6; const o = [p.x, 1.2, p.z], d = [-Math.sin(a), 0, -Math.cos(a)], h = g.trace(o, d).hits[0]; seen.push(h && h.part); });
  assert.ok(seen.slice(0, 5).every((k) => k === 'plate') && seen.slice(-10).every((k) => k !== 'plate'), String(seen.slice(-3)));
});
test('the jumper gets onto a roof that others have to climb', () => {
  const { g, p, run, count } = setup({ props: [{ kind: 'container', x: 0, z: 0, rot: 0 }] });
  Object.assign(p, { x: 0, z: 0, y: 2.59 });
  const f = put(g, 'leaper', 5, 0, { next: 0.2 });
  const t = run(8, STILL, () => !(f.up > 2.4 && f.state !== 'throw'));
  assert.ok(t < 6, 'up there after ' + t.toFixed(1) + ' s');
  assert.ok(count('leap') >= 1);
  run(3);
  assert.ok(p.hp < 100, 'and it bites');
});
test('ten waves with everything in them can be finished on every map', () => {
  for (const w of CS.PLACES) {
    const { g, p, run } = setup({ world: w, rest: false, seed: 3 });
    for (let wave = 1; wave <= 8; wave++) {
      p.hp = p.maxHp = 1e6; g.clock = 0.01;
      const t = run(170, STILL, () => { p.hp = 1e6; for (const f of g.foes) if (f.state !== 'rise' && (f.old = (f.old || 0) + DT) > 3) g.hurtFoe(f, 60, { by: 'me' }); return g.phase === 'fight' || g.wave < wave; });
      assert.ok(t < 169, `${w} wave ${wave}`);
      assert.ok(g.foes.every((f) => Number.isFinite(f.x + f.z + f.up)));
    }
  }
});
test('an event brings a boss every second wave, or makes you light', () => {
  assert.ok(CS.waveList(2, 1, 1, CS.random(1), CS.ERA, true).includes('boss') && !CS.waveList(2, 1, 1, CS.random(1)).includes('boss'));
  const high = (twist) => { const { p, run } = setup({ twist }); let top = 0; p.jump(); run(3, STILL, () => { top = Math.max(top, p.y); }); return top; };
  assert.ok(high('moon') > high('') * 1.7);
});

/* ---------- the practice range ---------- */
test('targets stand up again, nothing hurts you, and no waves come', () => {
  CS.MAPS.test = { base: 'arena', half: 16, start: { x: 0, z: 0 }, props: [], targets: [{ x: 0, z: -5 }, { x: 2, z: -9, go: 2, pace: 1 }] };
  const { g, p, run, count } = setup({ world: 'test', mode: 'range', rest: false });
  run(1);
  assert.equal(g.foes.length, 2);
  g.hurtFoe(g.foes[0], 1000, { by: 'me' });
  run(0.2); assert.equal(g.foes.length, 1); run(2); assert.equal(g.foes.length, 2);
  p.hurt(50, 0, 0); assert.equal(p.hp, 100);
  p.fire({ o: [0, 1.2, 0], d: [0, 0, -1] }, 0); assert.ok(count('hurt') > 1);
  run(20); assert.equal(count('wave'), 0);
  delete CS.MAPS.test;
});

/* ---------- the shop of the day, and saving what came with 2.7 ---------- */
const rich = (more = {}) => CS.tidySave({ best: { wave: 9, score: 900 }, total: { kills: 1000 }, own: ['e-bow', 'p-tiger', 'j-galaxy', 'uzi'], paint: 'p-tiger', look: 16, cuts: { 'e-bow': 2, 'p-tiger': 1 }, gift: { d: CS.today(), n: 4 }, more: { bonus: 90000, zips: 12, emotes: 3, gunwins: 2 }, when: 5, ...more });
test('four offers a day: the same for everybody, cheaper, and each thing comes round', () => {
  const day = CS.today(), seen = new Set();
  assert.deepEqual(CS.salesOf(day), CS.salesOf(day));
  for (let d = day; d < day + 260; d++) {
    const s = CS.salesOf(d);
    assert.equal(s.length, 4); assert.equal(new Set(s.map((q) => q.id)).size, 4);
    for (const q of s) { const g = CS.good(q.id), o = CS.offerOf(g, d); seen.add(q.id); assert.ok(o.open && o.cut >= 1 && o.price < g.price && o.price > g.price * 0.45 && Number.isInteger(o.price), q.id); }
  }
  for (const g of CS.GOODS.filter((q) => !q.season && !q.owner && !CS.wonOnly(q) && q.road === undefined)) assert.ok(seen.has(g.id), g.id + ' is never on offer');
  const only = CS.GOODS.filter((g) => g.daily);
  assert.ok(only.length >= 6 && only.some((g) => !CS.offerOf(g, day).open), 'some things are only there now and then');
  for (const g of CS.GOODS) if (!CS.salesOf(day).some((q) => q.id === g.id)) assert.equal(CS.offerOf(g, day).price, g.price);
});
test('a present once a day, a better one every time, and a gap costs nothing', () => {
  const d = CS.today(); let q = null; const got = [];
  for (let i = 0; i < 9; i++) { const g = CS.giftNow(q, d + i); assert.ok(g.ready); got.push(g.coins); q = { d: g.d, n: g.n }; assert.ok(!CS.giftNow(q, d + i).ready); }
  assert.deepEqual(got, [50, 75, 100, 125, 150, 175, 500, 225, 250]);
  assert.equal(CS.giftNow(q, d + 20).n, 10); assert.equal(CS.giftNow(q, d + 20).coins, 275);
  assert.ok(!CS.giftNow(q, d).ready, 'a clock turned back gives nothing');
  assert.equal(CS.tidySave({ gift: { d: d + 400, n: 9 } }).gift.d, 0, 'nor does one far ahead');
});
test('everything new gets to the account and back, and coins stay the same', () => {
  const a = rich(), sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
  for (const k of ['own', 'cuts', 'gift', 'more', 'look', 'paint', 'best', 'got']) assert.deepEqual(b[k], a[k], k);
  assert.equal(CS.coins(b), CS.coins(a));
  assert.ok(sent.got.every((w) => typeof w === 'string' && w.length < 40), String(sent.got));
  assert.ok(sent.look < 14, 'an older app gets a jacket it knows');
  const full = CS.tidySave({ own: CS.GOODS.map((g) => g.id), cuts: Object.fromEntries(CS.GOODS.map((g) => [g.id, 3])), gift: { d: CS.today(), n: 9999 }, more: Object.fromEntries(CS.COUNTED.map((k) => [k, 1e7])) }), all = CS.packSave(full);
  assert.ok(all.got.filter((w) => /^[~+=*]/.test(w)).every((w) => w.length < 40));
  assert.deepEqual(CS.tidySave(all).cuts, full.cuts); assert.equal(CS.tidySave(all).own.length, CS.GOODS.filter((g) => !g.owner && !g.wars && !g.pages && !g.days).length);
  assert.ok(JSON.stringify(all).length < 3000, 'it fits into an account: ' + JSON.stringify(all).length);
});
test('what came with 2.7.1 gets to the account and back too, also when an older app was used in between', () => {
  const a = CS.tidySave({ total: { kills: 1000 }, own: ['e-bow', 'p-aurora', 'e-rat', 'e-thunder', 'p-desert'], paint: 'p-aurora', cuts: { 'e-rat': 3, 'e-bow': 1 }, more: { bonus: 90000 }, when: 77 }), sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
  for (const k of ['own', 'cuts', 'paint', 'more']) assert.deepEqual(b[k], a[k], k);
  assert.equal(CS.coins(b), CS.coins(a)); assert.ok(sent.got.filter((w) => w[0] === '*').length === 3);
  /* Version 2.7 carries words it does not know along, but writes the rest anew, with a time of its own when something else was chosen. */
  const back = CS.tidySave({ ...sent, when: 99 }); assert.equal(back.paint, ''); assert.deepEqual(back.own, a.own);
  /* Bought more since: there are two words of a kind, and both count. */
  const more = CS.packSave(CS.tidySave({ own: ['p-zebra'] })), both = CS.tidySave({ ...sent, got: [...more.got, ...sent.got] }); for (const id of [...a.own, 'p-zebra']) assert.ok(both.own.includes(id), id);
  for (const junk of ['*', '*o', '*oéé', '*c~~~~', '*p', '*p.', '*pzzz.21', '*p0.0', '*x1']) { const s = CS.tidySave({ got: [junk] }); assert.ok(Number.isFinite(CS.coins(s)), junk); assert.equal(s.paint, ''); }
  /* The order of what travels never changes. */
  assert.deepEqual(CS.GOODS.slice(34, 56).map((g) => g.id).join(), 'e-thumbs,e-shrug,e-bow,e-cheer,e-salute,e-bounce,e-strong,e-chicken,e-robot,e-twirl,e-flip,e-moonwalk,e-groove,e-headspin,e-sparks,e-float,p-tiger,p-galaxy,p-rainbow,j-tiger,j-galaxy,j-rainbow');
  assert.equal(CS.EMOTES.slice(0, 18).map((e) => e.id).join(), 'wave,clap,thumbs,shrug,bow,cheer,salute,bounce,strong,chicken,robot,twirl,flip,moonwalk,groove,headspin,sparks,float');
});
test('two phones: nothing bought is lost, a lower price stays, one gift counts once', () => {
  const a = rich({ when: 9 }), b = rich({ own: ['e-robot'], cuts: { 'e-robot': 3 }, paint: '', look: 0, gift: { d: CS.today(), n: 2 }, when: 4 }), m = CS.mergeSaves(a, b);
  for (const id of ['e-bow', 'p-tiger', 'j-galaxy', 'uzi', 'e-robot']) assert.ok(m.own.includes(id) || id === 'uzi', id);
  assert.deepEqual(m.cuts, { 'e-bow': 2, 'p-tiger': 1, 'e-robot': 3 });
  assert.equal(m.gift.n, 4); assert.equal(m.more.bonus, 90000);
  assert.equal(CS.spentCoins(m), CS.spentCoins(a) + CS.priceOf(CS.good('e-robot'), 3));
  assert.deepEqual(CS.mergeSaves(m, a).own, m.own);
});
test('nonsense in a save does no harm', () => {
  for (const junk of ['=', '=o', '=oéé', '=c~~~~', '=g', '=g.', '=gzzzzzzzz.zz', '=9AAAA', '=x12', '=0' + 'z'.repeat(36)]) { const s = CS.tidySave({ got: [junk] }); assert.ok(Number.isFinite(CS.coins(s)), junk); assert.ok(s.own.every((id) => CS.good(id))); }
  assert.deepEqual(CS.tidySave({ cuts: { 'e-bow': 3 } }).cuts, {}, 'no discount for what is not yours');
});

/* ---------- emotes ---------- */
test('an emote ends by itself, and when you walk, shoot, jump or get hurt', () => {
  const start = () => { const s = setup(); assert.ok(s.p.show('wave')); s.run(0.3); assert.equal(s.p.act.id, 'wave'); return s; };
  const a = start(); a.run(3); assert.equal(a.p.act, null); assert.equal(a.count('emote'), 2);
  const b = start(); b.run(0.1, { x: 0, y: 1 }); assert.equal(b.p.act, null);
  const c = start(); c.p.fire({ o: [0, 1.2, 0], d: [0, 0, -1] }); assert.equal(c.p.act, null);
  const d = start(); d.p.jump(); d.run(0.1); assert.equal(d.p.act, null);
  const e = start(); e.p.hurt(5, 0, 0); assert.equal(e.p.act, null);
});
test('emotes cost more the rarer they are, and each one is in the shop', () => {
  const order = Object.keys(CS.TIERS), of = (t) => CS.EMOTES.filter((e) => e.tier === t).map((e) => e.price);
  for (let i = 1; i < order.length; i++) assert.ok(Math.min(...of(order[i])) > Math.max(...of(order[i - 1])), order[i]);
  for (const e of CS.EMOTES) { assert.ok(e.time >= 1.5 || /^back[12]$/.test(e.id), e.id); if (e.price) { const g = CS.good('e-' + e.id); assert.equal(g.price, e.price); assert.equal(g.tier, e.tier); } }
  assert.deepEqual(CS.emotesOf([]).map((e) => e.id), ['wave', 'clap']);
  assert.ok(CS.emotesOf(['e-bow']).some((e) => e.id === 'bow'));
});
test('the key to see yourself is V, and gives way to a key you had already chosen', () => {
  assert.equal(CS.readKeys().behind[0], 'KeyV'); assert.ok(CS.SPOTS.includes('behind'));
  for (const kept of [{ reload: ['KeyV', 'V'] }, { reload: ['KeyV', 'V'], jump: ['KeyX', 'X'], kit: ['KeyB', 'B'] }]) {
    const mine = CS.readKeys(kept), used = CS.ACTIONS.map((a) => mine[a.id][0]).filter(Boolean);
    for (const id in kept) assert.deepEqual(mine[id], kept[id]); assert.ok(mine.behind[0] && mine.behind[0] !== 'KeyV'); assert.equal(new Set(used).size, used.length);
  }
  const slid = CS.readKeys(undefined, ['KeyV', 'V']); assert.equal(slid.slide[0], 'KeyV'); assert.ok(slid.behind[0] && slid.behind[0] !== 'KeyV');
});
test('the photo key is F, and gives way to a key you had already chosen', () => {
  assert.deepEqual(CS.readKeys().photo, ['KeyF', 'F']);
  for (const kept of [{ reload: ['KeyF', 'F'] }, { jump: ['KeyF', 'F'], behind: ['KeyX', 'X'], kit: ['KeyB', 'B'] }, { ...CS.plainKeys(), photo: undefined, slide: ['KeyF', 'F'] }]) {
    const mine = CS.readKeys(JSON.parse(JSON.stringify(kept))), used = CS.ACTIONS.map((a) => mine[a.id][0]).filter(Boolean);
    for (const id in kept) if (kept[id]) assert.deepEqual(mine[id], kept[id]); assert.ok(mine.photo[0] && mine.photo[0] !== 'KeyF'); assert.equal(new Set(used).size, used.length);
  }
  const slid = CS.readKeys(undefined, ['KeyF', 'F']); assert.equal(slid.slide[0], 'KeyF'); assert.ok(slid.photo[0] && slid.photo[0] !== 'KeyF');
  assert.deepEqual(CS.readKeys({ photo: ['', ''] }).photo, ['', ''], 'no key at all is fine too');
});
test('every key in the list does something', () => {
  const held = ['forward', 'back', 'left', 'right', 'run', 'kit', 'fire', 'aim'];
  for (const { id } of CS.ACTIONS) assert.ok(CS.AT_ONCE.includes(id) || held.includes(id) || /^gun[123]$/.test(id), id);
  for (const id of CS.AT_ONCE) assert.ok(CS.ACTIONS.some((a) => a.id === id), id);
});
test('the emote key is T, can be changed, and gives way to a key you had already chosen', () => {
  assert.equal(CS.readKeys().emote[0], 'KeyT');
  const mine = CS.readKeys({ reload: ['KeyT', 'T'] });
  assert.equal(mine.reload[0], 'KeyT'); assert.ok(mine.emote[0] && mine.emote[0] !== 'KeyT', String(mine.emote));
  const used = CS.ACTIONS.map((a) => mine[a.id][0]).filter(Boolean); assert.equal(new Set(used).size, used.length);
  assert.equal(CS.setKey(CS.readKeys(), 'emote', 'KeyB', 'B').keys.emote[0], 'KeyB');
});

/* ---------- maps that people make ---------- */
const PLAN = (items, base = 'arena') => ({ base, items: items.map(([n, x, z, turn = 0]) => ({ n, x, z, turn })) });
const block = (name) => { const n = CS.BLOCKS.findIndex((b) => b.name === name); assert.ok(n >= 0, name); return n; };

test('a map can be written down and read back', () => {
  const plan = PLAN([[0, -5, -5, 3], [1, -5, -5, 1], [block('High wall'), 6.4, -2.1, 23], [block('Zip line'), -5, -5, 6]], 'moon');
  CS.settlePlan(plan.items);
  assert.equal(plan.items[1].y, 1.25); assert.equal(plan.items[3].y, 2.1);
  const text = CS.writePlan({ v: 4, ...plan }), back = CS.readPlan(text);
  assert.equal(back.v, 4); assert.equal(back.base, 'moon'); assert.deepEqual(back.items, plan.items);
  const full = CS.writePlan({ v: 99999, base: 'station', items: Array.from({ length: CS.PLAN.most }, () => ({ n: 35, x: -15.9, z: -15.9, turn: 23, y: 6.99 })) });
  assert.ok(full.length < 8000, 'a full map fits: ' + full.length); assert.ok(CS.readPlan(full));
});
test('nonsense is no map', () => {
  const bad = ['', 'x', '{}', 'null', '[]', '{"v":1,"b":"arena"}', '{"v":0,"b":"arena","p":[]}', '{"v":1,"b":"nowhere","p":[]}', '{"v":1,"b":"arena","p":[[0,0,0]]}', '{"v":1,"b":"arena","p":[[0,999,0,0]]}', '{"v":1,"b":"arena","p":[[0,0,0,24]]}', '{"v":1,"b":"arena","p":[[-1,0,0,0]]}', '{"v":1,"b":"arena","p":[[0,0.5,0,0]]}', '{"v":1,"b":"arena","p":[["0",0,0,0]]}', '{"v":1,"b":"__proto__","p":[]}', JSON.stringify({ v: 1, b: 'arena', p: Array(141).fill([0, 0, 0, 0]) }), 5, null, 'x'.repeat(9000)];
  for (const b of bad) assert.equal(CS.readPlan(b), null, String(b).slice(0, 50));
  assert.equal(CS.readPlan('{"v":1,"b":"arena","p":[[500,0,0,0],[0,10,10,0]]}').items.length, 1);
  for (const id of ['ABC234:1', 'ZZZZZZ:12345']) assert.ok(CS.isMade(id));
  for (const id of ['ABC23:1', 'ABC234', 'ABC10I:1', 'arena', 3, null, 'ABC234:1x', 'ABC234:123456']) assert.ok(!CS.isMade(id));
});
test('a map is only good when everybody can get to each other', () => {
  const wall = block('High wall'), some = [[0, -8, 0], [0, 8, 0], [0, 6, 6], [0, -6, 6]];
  assert.equal(CS.planFault(PLAN(some)), '');
  assert.match(CS.planFault(PLAN(some.slice(0, 2))), /few more/);
  assert.match(CS.planFault(PLAN([...some, [0, 0, 3.5]])), /red circles/);
  const ring = []; for (let i = -1; i <= 1; i++) ring.push([wall, i * 3.7, 0, 0], [wall, i * 3.7, 11, 0], [wall, -5.5, 5.5 + i * 3.7, 6], [wall, 5.5, 5.5 + i * 3.7, 6]);
  assert.match(CS.planFault(PLAN([...some, ...ring])), /walled in/);
  assert.equal(CS.planFault(PLAN([...some, ...ring.slice(1)])), '');
});
test('you can walk up a ramp onto a platform, and under it', () => {
  CS.MAPS.trial = CS.planMap('Trial', 'Me', PLAN([[block('Ramp'), -8, 0, 0], [block('Platform'), -8, 3.4, 0]]));
  const g = new CS.Game({ world: 'trial' }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' });
  g.players.push(me); g.hold = true;
  Object.assign(me, { x: -8, z: -3, yaw: Math.PI });
  for (let i = 0; i < 240 && me.z < 3.2; i++) { me.step(1 / 60, { x: 0, y: 1 }); g.step(1 / 60); }
  assert.ok(me.y > 2.5, `on top: ${me.y.toFixed(2)} at z ${me.z.toFixed(1)}`);
  Object.assign(me, { x: -11, z: 3.4, y: 0, yaw: -Math.PI / 2, vy: 0, grounded: true });
  for (let i = 0; i < 200 && me.x < -6; i++) { me.step(1 / 60, { x: 0, y: 1 }); g.step(1 / 60); }
  assert.ok(me.x > -6.2 && me.y < 0.1, `under it: x ${me.x.toFixed(1)} y ${me.y.toFixed(2)}`);
  delete CS.MAPS.trial;
});
test('ten waves on a map somebody made', () => {
  const r = CS.random(5), items = Array.from({ length: 60 }, () => [Math.floor(r() * CS.BLOCKS.length), Math.round((r() * 30 - 15) * 10) / 10, Math.round((r() * 30 - 15) * 10) / 10, Math.floor(r() * 24)]).filter(([, x, z]) => CS.PLAN.free.every((f) => Math.hypot(f.x - x, f.z - z) > 5));
  for (const base of CS.PLACES) {
    const plan = PLAN(items, base); CS.settlePlan(plan.items);
    CS.MAPS.trial = CS.planMap('Trial', 'Me', plan);
    const g = new CS.Game({ world: 'trial', seed: 4 }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' });
    g.players.push(me); me.hurt = () => {};
    let t = 0;
    for (; t < 600 && g.wave < 10; t += 1 / 30) { me.step(1 / 30, { x: 0, y: 0 }); g.step(1 / 30); if (Math.floor(t * 30) % 45 === 0) for (const f of g.foes) if (!f.dead && f.state !== 'rise' && !f.remote) { assert.ok(Number.isFinite(f.x + f.z + f.y)); g.hurtFoe(f, 400, { weapon: 'rifle', part: 'body', by: 'me', at: [f.x, 1, f.z], dir: [0, 0, -1] }); } }
    assert.ok(g.wave >= 10, base + ' got to wave ' + g.wave);
    for (const mode of ['fight', 'flag', 'guns', 'infect']) { const b = new CS.Game({ world: 'trial', mode: 'team', kind: mode, size: 3 }), p = new CS.Player(b, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }); b.players.push(p); b.sitDown(0); for (let i = 0; i < 300; i++) { p.step(1 / 30, { x: 0, y: 0 }); b.step(1 / 30); } assert.ok(b.seats.every((s) => !s.f || Number.isFinite(s.f.x + s.f.z))); }
  }
  delete CS.MAPS.trial;
});
test('the practice range has every gun, targets that come back, and nobody gets hurt', () => {
  globalThis.window = globalThis; globalThis.document = { getElementById: () => null };
  require('../web/js/range.js');
  const g = new CS.Game({ world: 'range', mode: 'range' }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade', earned: Object.keys(CS.WEAPONS) });
  g.players.push(me);
  const run = (s) => { for (let i = 0; i < s * 30; i++) { me.step(1 / 30, { x: 0, y: 0 }); g.step(1 / 30); } };
  run(1); assert.equal(g.foes.length, CS.MAPS.range.targets.length); assert.ok(me.arsenal.length >= 25);
  const f = g.foes[0]; g.hurtFoe(f, 9999, { weapon: 'rifle', part: 'body', by: 'me', at: [0, 1, 0], dir: [0, 0, -1] }); assert.ok(f.dead);
  run(3); assert.equal(g.foes.filter((q) => !q.dead).length, CS.MAPS.range.targets.length);
  me.hurt(50, {}); assert.equal(me.hp, 100); assert.equal(g.wave, 0);
});

/* ---------- gifts ---------- */
test('gifts: what there is to give is there, and every bundle holds only that', () => {
  assert.equal(new Set(CS.GIFTS).size, CS.GIFTS.length);
  for (const g of CS.GOODS) assert.equal(CS.GIFTS.includes(g.id), !g.owner, g.id);
  for (const id of CS.GIFTS) assert.ok(CS.giftName(id).length > 2, id);
  for (const b of CS.BUNDLES) { assert.ok(b.things.length > 1 && b.name.length <= 20, b.name); assert.equal(new Set(b.things).size, b.things.length); for (const id of b.things) assert.ok(CS.GIFTS.includes(id), `${b.name}: ${id}`); }
  assert.deepEqual([...CS.BUNDLES.at(-1).things].sort(), [...CS.GIFTS].sort());
  /* Keys as the rules know them, and what is not one is left out. */
  const by = 'zoe', t = 5, all = { arx: { by, t }, 'e-flip': { by, t }, 'g-vest': { by, t }, 'u-arx': { by, t }, 'c-abc234': { by, t, n: 700, b: ' Party\u202e  pack ' }, vest: { by, t }, rifle: { by, t }, 'e-nothing': { by, t }, 'c-abc235': { by, t, n: -5 }, 'c-x': { by, t, n: 5 }, bat: null, axe: 3 };
  assert.deepEqual(CS.readGifts(all).map((q) => q.id || q.coins), ['arx', 'e-flip', 'vest', 'u-arx', 700]);
  assert.equal(CS.readGifts(all).at(-1).name, 'Party pack');
  for (const odd of [null, undefined, 'x', 5, [], true]) assert.deepEqual(CS.readGifts(odd), []);
});
test('gifts: emotes, jackets, paint, gear, upgrades and coins are yours without paying, and go when they are taken back', () => {
  const before = CS.tidySave({ total: { kills: 3000 }, own: ['bat', 'e-bow'], parts: { arx: { mag: 1 } } }), coins = CS.coins(before);
  const now = CS.tidySave({ ...before, given: ['e-flip', 'j-space', 'p-galaxy', 'vest', 'start', 'u-arx', 'arx', 'e-bow', 'rubbish'], present: 1500, look: 12, paint: 'p-galaxy' });
  assert.equal(now.look, 12); assert.equal(now.paint, 'p-galaxy'); assert.ok(!now.given.includes('rubbish'));
  assert.equal(CS.coins(now), coins + 1500); assert.deepEqual(now.own, before.own);
  assert.ok(CS.emotesOf(CS.owned(now)).some((e) => e.id === 'flip')); assert.ok(CS.looksOf(CS.owned(now)).includes(12));
  assert.deepEqual(CS.owned(now).filter((id) => CS.good(id).kind === 'gear').sort(), ['start', 'vest']);
  assert.deepEqual(CS.partsWith(now).arx, CS.allParts('arx')); assert.equal(CS.nextPart(now, 'arx', 'mag'), null);
  for (const gun of CS.TUNED) for (const [part, n] of Object.entries(CS.allParts(gun))) { assert.ok(CS.takes(gun, part)); assert.equal(CS.nextPart({ parts: { [gun]: { [part]: n } } }, gun, part), null); }
  /* The account keeps what you wear, not the gift itself. */
  const far = JSON.parse(JSON.stringify(CS.packSave({ ...now, when: 50 })));
  assert.equal(far.given, undefined); assert.equal(far.present, undefined);
  const same = CS.mergeSaves({ ...now, when: 40 }, far); assert.equal(same.look, 12); assert.equal(same.paint, 'p-galaxy'); assert.equal(CS.coins(same), coins + 1500); assert.deepEqual(same.parts, { arx: { mag: 1 } });
  const gone = CS.mergeSaves({ given: [] }, far); assert.notEqual(gone.look, 12); assert.equal(gone.paint, ''); assert.equal(CS.coins(gone), coins); assert.deepEqual(gone.own, before.own); assert.equal(CS.partsWith(gone).arx.mag, 1);
  /* Coins you spent before they were taken back never leave you below nothing. */
  assert.equal(CS.coins(CS.tidySave({ ...now, own: ['p-gold', 'j-gold', 'e-float'], present: 0 })), 0);
  for (const present of [-5, 'x', null, NaN, {}]) assert.equal(CS.tidySave({ present }).present, 0);
});
test('gifts: what was given at one moment is one bag', () => {
  const q = (id, t, more = {}) => ({ key: id, id, coins: 0, by: 'zoe', name: '', t, ...more });
  const bags = CS.giftBags([q('e-flip', 9, { name: 'Pack' }), q('uzi', 5), q('', 9, { name: 'Pack', coins: 500 }), q('arx', 9, { name: 'Pack' }), q('arx', 9, { name: 'Pack', who: 'ben' })]);
  assert.equal(bags.length, 3); assert.equal(bags.at(-1).items[0].id, 'uzi');
  const pack = bags.find((b) => b.name && !b.who); assert.deepEqual(pack.items.map((i) => i.id || i.coins), ['arx', 'e-flip', 500]);
  assert.equal(CS.giftLine(pack.items), 'ARX, Backflip emote and 500 coins');
});
