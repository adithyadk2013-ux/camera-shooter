/* The secret places of version 3.4, and what you get for them. Run with: node --test test/secret.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'fold', 'breach', 'alive']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, IDS = Object.keys(CS.SECRETS);

/* The ground you can get to on a map, and whether you can see a spot from there. */
function ground(world) {
  const g = new CS.Game({ world }), n = g.grid.n, far = g.grid.flood(g.start.x, g.start.z, new Uint16Array(n * n)), spots = [];
  const near = (x, z) => g.grid.open(x, z) && far[g.grid.at(z) * n + g.grid.at(x)] < 65535;
  for (let x = -15.5; x <= 15.5; x += 0.5) for (let z = -15.5; z <= 15.5; z += 0.5) if (near(x, z)) spots.push([x, z]);
  return { g, near, spots };
}

test('every map with a boss has a secret place, and none is missing', () => {
  assert.deepEqual([...IDS].sort(), [...CS.PLACES].sort());
  assert.equal(new Set(IDS.map((id) => CS.SECRETS[id].hint)).size, IDS.length);
});

for (const id of IDS) test(`${id}: you can find the golden camera, and walk to the door`, () => {
  const { g, near, spots } = ground(id), { cam: [x, y, z], door: [dx, dz] } = CS.SECRETS[id], mid = y + 0.35;
  const seen = spots.filter(([a, b]) => Math.hypot(a - x, b - z) > 0.7 && Math.hypot(a - x, b - z) < 14 && g.clear(a, 1.6, b, x, mid, z));
  assert.ok(seen.length >= 12, `seen from ${seen.length} spots`);
  assert.ok(seen.length < spots.length * 0.25, `not hidden: seen from ${seen.length} of ${spots.length}`);
  /* Nothing stands on the lid, and there is room to step on it. */
  for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) assert.ok(near(dx + a, dz + b), 'the door is blocked');
  assert.ok(Math.hypot(dx - x, dz - z) > 8, 'the door is somewhere else');
  assert.ok(!(g.props || []).some((p) => p.to && Math.hypot(p.x - dx, p.z - dz) < 1), 'no zip line on top of it');
});

test('finding them pays once, gives prizes at 5, 10, 15 and 20, and stays with your account', () => {
  const save = CS.tidySave({ total: { kills: 10 } }), start = CS.coins(save);
  save.more['sec' + IDS[0]] = 1;
  assert.equal(CS.secretsIn(save), 1); assert.equal(CS.coins(save) - start, 400);
  save.more['sec' + IDS[0]] = 9;
  assert.equal(CS.coins(save) - start, 400, 'a second visit pays nothing');
  const prizes = CS.GOODS.filter((g) => g.secret);
  assert.deepEqual(prizes.map((g) => g.secret), [5, 10, 15, 20]);
  for (let n = 0; n <= IDS.length; n++) {
    const s = CS.tidySave({}); IDS.slice(0, n).forEach((id) => { s.more['sec' + id] = 1; });
    const back = CS.tidySave(JSON.parse(JSON.stringify(CS.packSave(s))));
    assert.equal(CS.secretsIn(back), n, 'comes back from the account');
    for (const g of prizes) assert.equal(CS.owned(back).includes(g.id), n >= g.secret, `${g.id} with ${n}`);
    assert.equal(CS.coins(back), CS.coins(s));
  }
});

test('the prizes are never for sale', () => {
  for (const g of CS.GOODS.filter((q) => q.secret)) for (let d = CS.today() - 3; d < CS.today() + 200; d++) {
    assert.ok(!CS.offerOf(g, d).open); assert.ok(!CS.salesOf(d).some((q) => q.id === g.id));
  }
});

test('a save with every number at its highest still fits', () => {
  const s = CS.tidySave({}); for (const k of CS.COUNTED) s.more[k] = 99999; for (const k of CS.TALLY) s.tally[k] = 99999;
  s.own = CS.GOODS.filter((g) => !g.secret && g.road === undefined).map((g) => g.id);
  const text = JSON.stringify(CS.packSave(CS.tidySave(s)));
  assert.ok(text.length < 3000, `${text.length} characters`);
});

test('nobody goes after somebody who is in a secret room, and nothing hurts them', () => {
  const g = new CS.Game({ world: 'castle', seed: 3 }); g.hold = true; g.clock = 1e9;
  const p = new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }), q = { id: 'two', x: 9, y: 0, z: 9, alive: true };
  p.id = 'one'; p.alive = true; g.players.push(p, q);
  const f = g.spawn('zombie', { x: p.x + 2, z: p.z });
  assert.equal(g.target(f), p);
  p.away = true;
  assert.equal(g.target(f), q);
  const hp = p.hp; p.hurt(50, 0, 0); assert.equal(p.hp, hp);
});
