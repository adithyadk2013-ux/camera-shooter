/* Emotes for two: asking, joining in, riding on somebody's back. On one phone with computer players, and over the net. */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS, DT, battle, calm, room, still } = require('./room');
const { hypot, PI, abs } = Math, twins = (a, b) => hypot(a.x - b.x, a.z - b.z);

test('they stand at the end of the list, and nobody has to buy them', () => {
  const ids = CS.EMOTES.map((e) => e.id);
  assert.deepEqual(ids.slice(-9), ['five', 'back', 'pair', 'five1', 'five2', 'back1', 'back2', 'pair1', 'pair2']);
  assert.equal(ids.indexOf('aura'), ids.length - 10, 'older apps count on that order');
  for (const e of CS.EMOTES.slice(-9)) { assert.ok(!e.price && !e.tier); assert.equal(CS.good('e-' + e.id), undefined); }
  assert.ok(!CS.emotesOf([]).some((e) => e.duo || e.half));
  assert.deepEqual(CS.duoOf('pair2'), { kind: 'pair', role: 2 }); assert.deepEqual(CS.duoOf('back'), { kind: 'back', role: 0 }); assert.equal(CS.duoOf('backflip'), null);
});

test('a computer player on your side joins in, stands right in front of you, and goes on playing after that', () => {
  const b = battle({ size: 3, seed: 8 }), { g, me } = b; b.run(4);
  const mate = g.seats.find((s) => s.side === g.side && s.who === 'bot'), foe = g.seats.find((s) => s.side !== g.side);
  g.foes = []; Object.assign(mate.f, { x: me.x + 2, z: me.z, hp: 100 }); Object.assign(foe.f, { x: me.x, z: me.z + 2 });
  assert.equal(g.canAsk('five'), ''); assert.ok(me.show('five'));
  b.run(1.1);
  assert.equal(me.act.id, 'five1'); assert.equal(mate.f.act.id, 'five2'); assert.equal(me.act.at, mate.f.act.at, 'both at the same moment');
  assert.equal(b.count('duo', (d) => d.kind === 'five' && d.role === 1), 1);
  b.run(0.5);
  const q = CS.duoAt(mate.f); assert.ok(abs(twins(me, q) - CS.DUOS.five.gap) < 0.12, 'apart ' + twins(me, q));
  assert.ok(Math.cos(q.yaw - me.yaw + PI) > 0.98, 'face to face'); assert.equal(g.mateOf(me).name, mate.name);
  b.run(2.2); assert.equal(me.act, null); assert.equal(mate.f.duo, null); assert.ok(!mate.f.act);
});

test('nobody from the other side comes, and a ride is not for computer players', () => {
  const b = battle({ size: 2, seed: 4 }), { g, me } = b; b.run(3.6); calm(b);
  for (const s of g.seats) if (s.f) Object.assign(s.f, { x: me.x + (s.side === g.side ? 40 : 1.5), z: me.z });
  me.show('pair'); b.run(2); assert.equal(me.act.id, 'pair'); assert.equal(b.count('botduo'), 0);
  const mate = g.seats.find((s) => s.side === g.side && s.who === 'bot'); Object.assign(mate.f, { x: me.x + 1.2, z: me.z });
  me.calm(); me.show('back'); b.run(2); assert.equal(b.count('botduo'), 0); assert.ok(!me.ride);
});

test('where you cannot carry anybody, you are told', () => {
  for (const [kind, ok] of [['fight', true], ['flag', true], ['hide', false], ['lava', false], ['guns', false], ['infect', false]]) { const { g } = battle({ kind, size: 3 }); assert.equal(g.canAsk('back') === '', ok, kind); }
  const g = new CS.Game({ world: 'arena', mode: 'survival', seed: 2 }); g.players.push(new CS.Player(g, { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' }));
  assert.match(g.canAsk('five'), /friend/);
});

/* Two people in one team, a few steps apart. */
const two = (hub, kind = 'fight') => {
  const a = hub.phone('Ann'), b = hub.phone('Ben'); a.app.open({ kind, size: 2 }); hub.run(0.6); b.app.joinBattle(0); hub.run(0.8); still(a, b); hub.run(3.2);
  assert.equal(b.g.mySeat.side, a.g.mySeat.side);
  Object.assign(a.me, { x: 0, z: 3, yaw: 0 }); Object.assign(b.me, { x: 2.4, z: 3, yaw: 1 }); hub.run(1);
  return [a, b];
};

test('two phones: one asks, the other joins, and both see both of them', () => {
  const hub = room(), [a, b] = two(hub);
  for (const kind of ['five', 'pair']) {
    assert.ok(a.me.show(kind)); hub.run(0.4);
    const ask = b.g.askNear(); assert.ok(ask, kind); assert.equal(ask.name, 'Ann'); assert.equal(ask.kind, kind);
    assert.ok(b.me.join(ask)); hub.run(0.5);
    assert.equal(a.me.act.id, kind + '1'); assert.equal(b.me.act.id, kind + '2');
    assert.equal(a.g.seatOf('Ben').body.act.id, kind + '2'); assert.equal(b.g.seatOf('Ann').body.act.id, kind + '1');
    for (const p of [a, b]) { const m = p.g.mateOf(p.me); assert.ok(m, 'sees the other one'); assert.ok(abs(m.act.at - p.me.act.at) < 0.05, 'at the same moment on each phone'); }
    assert.ok(abs(twins(a.me, b.me) - CS.DUOS[kind].gap) < 0.15, kind + ' ' + twins(a.me, b.me));
    hub.run(9.5); assert.equal(a.me.act, null); assert.equal(b.me.act, null);
  }
});

test('a piggyback ride: you sit on top, go along, and get off again', () => {
  const hub = room(), [a, b] = two(hub);
  a.me.show('back'); hub.run(0.4);
  assert.ok(b.me.join()); hub.run(0.9);
  assert.equal(a.me.ride.role, 1); assert.equal(b.me.ride.role, 2); assert.equal(a.g.seatOf('Ben').body.ride, 2); assert.equal(b.g.seatOf('Ann').body.ride, 1);
  assert.ok(b.me.y > 0.4 && twins(a.me, b.me) < 0.5);
  const x0 = a.me.x, z0 = a.me.z; a.stick = { x: 0, y: 1 }; hub.run(1.4); a.stick = null; hub.run(0.7);
  const went = hypot(a.me.x - x0, a.me.z - z0); assert.ok(went > 2.5, 'walked ' + went); assert.ok(twins(a.me, b.me) < 0.5, 'still there ' + twins(a.me, b.me));
  const seen = a.g.seatOf('Ben').body; assert.ok(abs(twins(seen, a.me) - CS.DUO.behind) < 0.02, 'drawn right on the back');
  /* The stick of the one on top does nothing. Jumping gets them off. */
  b.stick = { x: 1, y: 0 }; hub.run(0.6); assert.ok(twins(a.me, b.me) < 0.5); b.stick = null;
  b.me.jump(); hub.run(1); assert.equal(b.me.ride, null); assert.ok(b.me.grounded && b.me.y < 0.05); hub.run(2.2); assert.equal(a.me.ride, null, 'and the other one notices');
  /* And it ends when the one below falls. */
  a.me.show('back'); hub.run(0.4); b.me.join(); hub.run(3.2); assert.ok(a.me.ride && b.me.ride);
  a.me.safe = 0; a.me.hurt(500, 0, 0); hub.run(0.8); assert.equal(a.me.ride, null); assert.equal(b.me.ride, null); assert.ok(b.me.alive); hub.run(1); assert.ok(b.me.grounded);
});

test('the host sends a computer player, and a guest sees it come', () => {
  const hub = room(), a = hub.phone('Ann'), b = hub.phone('Ben'); a.app.open({ size: 3 }); hub.run(0.6); b.app.joinBattle(0); hub.run(4);
  for (const p of [a, b]) for (const s of p.g.seats) if (s.f) s.f.safe = 99;
  const bot = a.g.seats.find((s) => s.side === b.g.mySeat.side && s.who === 'bot'); still(b); const { thinkSeat } = a.g; a.g.thinkSeat = function (f, d, dt) { if (f.duo) Object.getPrototypeOf(a.g).thinkSeat.call(this, f, d, dt); };
  Object.assign(b.me, { x: 0, z: 4 }); Object.assign(a.me, { x: 20, z: 20 }); Object.assign(bot.f, { x: 1.8, z: 4 }); hub.run(0.8);
  b.me.show('five'); hub.run(1.6);
  assert.equal(b.me.act && b.me.act.id, 'five1'); assert.equal(b.g.seats[bot.n].f.act.id, 'five2'); assert.ok(twins(b.me, b.g.seats[bot.n].f) < 1.4);
});

test('if somebody else was faster, you stop waiting', () => {
  const hub = room(), [a, b] = two(hub); a.me.show('five'); hub.run(0.4); b.me.join(); a.me.calm(); hub.run(2.4);
  assert.equal(b.me.act, null); assert.equal(a.me.act, null);
});
