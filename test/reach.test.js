/* What came with version 3.5: the bow, the grappling hook, how well you know a weapon, outfits and backpacks.
   Run with: node --test test/reach.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'reach', 'teams', 'fold', 'breach', 'alive']) require(`../web/js/${f}.js`);
const CS = globalThis.CS;

function solo({ world = 'camera', loadout = { primary: 'rifle', utility: 'hook' }, spot, bare = false } = {}) {
  const heard = [], g = new CS.Game({ world, mode: 'survival', seed: 7 }), me = new CS.Player(g, { secondary: 'pistol', melee: 'katana', utility: 'grenade', earned: ['bow', 'hook'], ...loadout }, 'me', 'You');
  g.players.push(me);
  g.on((type, d) => heard.push([type, d]));
  if (bare) { g.solids = []; g.grid.rebuild([]); }
  if (spot) Object.assign(me, spot);
  return { g, me, heard, of: (type) => heard.filter(([t]) => t === type).map(([, d]) => d) };
}
const look = (me, yaw = me.yaw, pitch = me.pitch) => ({ o: [me.x, me.eye, me.z], d: [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] });
const run = ({ g, me }, seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { if (each) each(t); me.step(1 / 60, { x: 0, y: 0 }); g.step(1 / 60); } };

/* ---------- the bow ---------- */
/* How hard the arrow hits after pulling for so long. */
function arrow(seconds) {
  const s = solo({ bare: true, loadout: { primary: 'bow' }, spot: { x: 0, z: 6, y: 0, yaw: 0, pitch: 0 } }), { g, me } = s;
  me.eye = 1.45; me.cool = 0;
  const f = g.spawn('zombie', { x: 0, z: 0 }, { state: 'move', t: 1, hp: 9999, maxHp: 9999 });
  g.setHeight(f);
  const was = me.gun.mag;
  me.scoped = true;
  for (let t = 0; t < seconds; t += 1 / 60) { me.fire(look(me, 0, -0.08), 1); me.strain(1 / 60); }
  assert.equal(me.gun.mag, was, 'nothing flies while you hold');
  me.loose();
  return { hurt: 9999 - f.hp, me, s, was };
}
test('a bow: hold to pull, let go to shoot, and a full pull hits hardest', () => {
  const quick = arrow(0.05), half = arrow(0.32), full = arrow(1.2);
  assert.ok(quick.hurt > 0 && quick.hurt < half.hurt && half.hurt < full.hurt, [quick.hurt, half.hurt, full.hurt].join(' < '));
  assert.ok(full.hurt > quick.hurt * 2.5);
  assert.equal(full.s.of('drawn').length, 1, 'you hear once that it is ready'); assert.equal(half.s.of('drawn').length, 0);
  assert.equal(full.me.taut, 0); assert.ok(full.me.reloading > 0, 'the next arrow goes on the string');
  assert.equal(full.s.of('shot')[0].pull, 1);
  assert.ok(!full.me.loose(), 'only once');
});
test('a bow in a new round or after a change of weapon is not pulled', () => {
  const s = solo({ bare: true, loadout: { primary: 'bow' } }), { me } = s;
  me.cool = 0; me.fire(look(me)); assert.ok(me.taut > 0);
  me.swap('pistol'); run(s, 0.6); assert.ok(!me.taut); assert.equal(s.of('shot').length, 0);
});

/* ---------- the hook ---------- */
/* Everything on a map that you can stand on, tried from all sides: where does the hook take you? */
function tries(world) {
  const s = solo({ world }), { g, me } = s, out = [];
  for (const r of g.solids) {
    if (r.gone || r.tall || r.lift || r.door || r.y1 < 1.2 || r.y1 > CS.HOOK.high) continue;
    for (let a = 0; a < 6.28; a += 0.7) for (const far of [4.5, 8.5]) {
      const x = r.x + Math.sin(a) * far, z = r.z + Math.cos(a) * far;
      if (Math.abs(x) > 15 || Math.abs(z) > 15 || !g.grid.open(x, z)) continue;
      Object.assign(me, { x, z, y: 0, eye: 1.45, zip: null, kitCool: 0 });
      const yaw = Math.atan2(x - r.x, z - r.z), pitch = Math.atan2(r.y1 - 0.12 - 1.45, far - 0.4), ray = look(me, yaw, pitch), spot = me.hookSpot(g.fold ? g.along(ray) : ray);
      if (spot) out.push({ x, z, yaw, pitch, spot, r });
    }
  }
  return { s, out };
}
for (const world of CS.PLACES) test(`${world}: the hook takes you up, and never into or behind something`, () => {
  const { s, out } = tries(world), { g, me } = s, up = out.filter((t) => t.spot.over);
  assert.ok(up.length >= 5, `only ${up.length} ways up`);
  for (const t of out) {
    const [x, y, z] = t.spot.land;
    assert.ok(Math.abs(x) <= 16.4 && Math.abs(z) <= 16.4, 'still on the map'); assert.ok(y <= CS.HOOK.high + 0.01);
    if (!t.spot.pole) assert.ok(Math.abs(g.floorAt(x, z, y + 0.05) - y) < 0.51, `something to stand on at ${t.spot.land}`);
    for (const q of g.solids) if (!q.gone && !t.spot.pole) assert.ok(!(q.y1 > y + 0.4 && q.y0 < y + 1.2 && CS.covers(q, x, z, -0.05)), `inside something at ${t.spot.land}`);
  }
  /* And fly a few of them for real. */
  for (const t of up.filter((_, i) => i % Math.ceil(up.length / 6) === 0)) {
    Object.assign(me, { x: t.x, z: t.z, y: 0, eye: 1.45, yaw: t.yaw, pitch: t.pitch, zip: null, kitCool: 0, vx: 0, vy: 0, vz: 0, grounded: true, on: null });
    assert.ok(me.useKit(look(me)) !== false && me.zip, 'it goes');
    let long = 0; while (me.zip && long++ < 240) { me.step(1 / 60, { x: 0, y: 0 }); assert.ok(Number.isFinite(me.x + me.y + me.z)); }
    assert.ok(!me.zip, 'you arrive'); assert.ok(Math.abs(me.y - t.spot.land[1]) < 0.55, `up: ${me.y} ${t.spot.land[1]}`); assert.ok(me.grounded);
  }
});
test('the hook: again and again, but not into the sky, not too far, and you can let go on the way', () => {
  const { s, out } = tries('arena'), { me } = s, t = out.find((q) => q.spot.over && q.r.y1 > 2);
  Object.assign(me, { x: t.x, z: t.z, y: 0, eye: 1.45, zip: null, kitCool: 0, yaw: t.yaw, pitch: 1.5 });
  me.useKit(look(me)); assert.ok(!me.zip); assert.ok(me.kitCool <= 0.31, 'a miss costs nothing'); assert.equal(s.of('nohold').length, 1);
  me.kitCool = 0; me.pitch = t.pitch; me.useKit(look(me)); assert.ok(me.zip);
  me.useKit(look(me)); assert.equal(s.of('hook').length, 1, 'one rope at a time');
  for (let i = 0; i < 240 && !(me.zip.d > me.zip.len * 0.4); i++) me.step(1 / 60, { x: 0, y: 0 });
  me.jump(); assert.ok(!me.zip); assert.ok(me.vy > 0 && Math.hypot(me.vx, me.vz) > 1, 'you fly on');
  for (let i = 0; i < 300; i++) me.step(1 / 60, { x: 0, y: 0 });
  assert.ok(me.grounded); assert.equal(me.kit.count, Infinity);
});
test('no hook in duels, teams and the other games between players', () => {
  for (const mode of ['duel', 'team']) { const g = new CS.Game({ world: 'arena', mode, seed: 3, kind: 'fight' }), me = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }, 'me', 'You'); assert.notEqual(me.kit.id, 'hook'); }
  const src = require('fs').readFileSync(`${__dirname}/../web/js/main.js`, 'utf8');
  assert.match(src, /if \(opt\.mode !== 'survival'\) load\.utility = 'grenade'/);
});

/* ---------- how well you know a weapon ---------- */
test('mastery: five steps, fewer for blades and the bow, and none for what you throw', () => {
  const at = (id, n) => CS.masterOf(CS.tidySave(CS.TALLY.includes(id) ? { tally: { [id]: n } } : { more: { [id]: n } }), id);
  assert.deepEqual([0, 49, 50, 200, 600, 1500, 4000, 99999].map((n) => at('rifle', n).level), [0, 0, 1, 2, 3, 4, 5, 5]);
  assert.deepEqual([24, 25, 2000].map((n) => at('bow', n).level), [0, 1, 5]); assert.equal(at('katana', 25).level, 1);
  assert.equal(at('sniper', 700).name, 'Gold'); assert.equal(at('rifle', 700).next, 1500); assert.equal(at('rifle', 4000).next, 0);
  for (const id of ['grenade', 'hook', 'rocket', 'nothing']) assert.equal(CS.masterOf(CS.tidySave({}), id), null);
  for (const id of CS.WEAPON_IDS) { const w = CS.WEAPONS[id]; if (['primary', 'secondary', 'melee'].includes(w.slot) && !w.hidden && id !== 'rocket') assert.ok(CS.TALLY.includes(id) || CS.COUNTED.includes(id), `${id} is counted`); }
  assert.deepEqual(CS.marksOf(CS.tidySave({ more: { rifle: 700, shotgun: 3 }, tally: { sniper: 60 } })), { rifle: 3, sniper: 1 });
});

/* ---------- outfits and backpacks ---------- */
const mine = (more = {}) => CS.tidySave({ total: { kills: 90000 }, own: ['bow', 'hook', 's-dino', 'k-drake', 'k-school', 'h-crown'], look: CS.good('s-dino').look, pack: 'k-drake', hat: 'h-crown', loadout: { primary: 'bow', utility: 'hook' }, more: { hooks: 12, bow: 300 }, when: 1798453353000, ...more });
test('outfits and backpacks are in the shop, travel to the account and come back the same', () => {
  const shop = CS.GOODS.filter((g) => !g.owner && !g.wars && !g.season && !g.pages && !g.days && !g.secret), suits = shop.filter((g) => g.kind === 'suit'), packs = shop.filter((g) => g.kind === 'pack');
  assert.equal(suits.length, 8); assert.equal(packs.length, 9);
  for (const g of [...suits, ...packs]) { assert.ok(CS.offerOf(g).open, g.id); assert.ok(g.name && g.price > 0); }
  assert.deepEqual(suits.map((g) => g.look), [18, 19, 20, 21, 22, 23, 24, 25]);
  packs.forEach((g, i) => { assert.equal(CS.packNo(g.id), i + 1); assert.equal(CS.packAt(i + 1), g.id); });
  assert.equal(CS.packNo(''), 0); for (const n of [0, 99, -1, '1', null, undefined, 1.5]) assert.equal(CS.packAt(n), '');
  const a = mine(), sent = JSON.parse(JSON.stringify(CS.packSave(a))), b = CS.tidySave(sent);
  assert.equal(a.look, 24); assert.equal(a.pack, 'k-drake'); assert.equal(a.loadout.primary, 'bow'); assert.equal(a.loadout.utility, 'hook');
  for (const k of ['own', 'look', 'pack', 'hat', 'more', 'loadout']) assert.deepEqual(b[k], a[k], k);
  assert.equal(CS.coins(a), CS.coins(b)); assert.equal(sent.pack, undefined);
  assert.ok(sent.look < 6, 'older apps only see a jacket they know');
  for (const m of [CS.mergeSaves(a, CS.tidySave({})), CS.mergeSaves(CS.tidySave({}), b)]) { assert.equal(m.look, 24); assert.equal(m.pack, 'k-drake'); assert.deepEqual(m.own, a.own); }
});
test('nobody wears what they do not own, and a present can be worn', () => {
  assert.equal(CS.tidySave({ look: 24 }).look, 0); assert.equal(CS.tidySave({ pack: 'k-drake' }).pack, ''); assert.equal(CS.tidySave({ pack: 'h-crown', own: ['h-crown'] }).pack, '');
  const s = CS.tidySave({ given: ['s-hero', 'k-wings', 'bow', 'hook'], look: 25, pack: 'k-wings', loadout: { primary: 'bow', utility: 'hook' } });
  assert.deepEqual([s.look, s.pack, s.loadout.primary, s.loadout.utility], [25, 'k-wings', 'bow', 'hook']);
  for (const id of ['s-hero', 'k-wings', 'bow', 'hook']) assert.match(id, /^([a-z]{2,14}|[abd-z]-[a-z]{2,14})$/, 'the database knows this kind of word');
});
test('version 3.4 leaves the new words alone and keeps everything else', () => {
  const a = mine(), sent = CS.packSave(a), fresh = sent.got.filter((g) => g.startsWith('$5'));
  assert.ok(fresh.length >= 2); assert.ok(fresh.every((g) => g.length < 40));
  /* 3.4 hands on every word it does not know, just as it came. */
  const there = CS.tidySave({ ...sent, got: [...sent.got].reverse() }); assert.deepEqual(there.own, a.own); assert.equal(there.look, a.look);
  const all = CS.packSave(CS.tidySave({ ...a, own: CS.GOODS.map((g) => g.id), cuts: Object.fromEntries(CS.GOODS.map((g) => [g.id, 3])), more: Object.fromEntries(CS.COUNTED.map((k) => [k, 9999999])) }));
  assert.ok(JSON.stringify(all).length < 3000, String(JSON.stringify(all).length));
});
