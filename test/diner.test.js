/* Zombie restaurant: diner.js. */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS } = require('./room.js');
for (const f of ['quest', 'toss', 'diner']) require(`../web/js/${f}.js`);
const D = CS.DINER, DT = 1 / 30, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'knife', utility: 'grenade' };

const start = ({ seed = 5, level = 1, more = 0 } = {}) => {
  const game = new CS.Game({ world: 'diner', mode: 'survival', play: 'diner', seed, level }), me = new CS.Player(game, LOAD), seen = [];
  game.players.push(me); for (let i = 0; i < more; i++) game.players.push({ id: 'p' + i, alive: true, x: 3, z: 8, y: 0, yaw: 0, tall: 1 });
  game.on((type, d) => seen.push([type, d]));
  return { game, me, q: game.quest, seen, said: (w) => seen.filter((e) => e[0] === 'quest' && e[1].what === w).length, over: () => (seen.find((e) => e[0] === 'questover') || [])[1] };
};
/* A cook: whoever has the least time left gets their food first. slow: seconds to think before every throw. */
function cook(b, { slow = 0.5, wrong = 0 } = {}) {
  const { me, game, q } = b, rnd = CS.random(77); let rest = 0, pick = null;
  return (dt) => {
    const ctl = { x: 0, y: 0, run: true }; rest -= dt;
    const list = [...q.guests.values()].filter((g) => g.mode !== 'out' && q.foeOf(g)).sort((x, y) => (x.mode === 'mad' ? -1 : x.mode === 'boss' ? 0.5 : x.left) - (y.mode === 'mad' ? -1 : y.mode === 'boss' ? 0.5 : y.left));
    const g = list.find((o) => me.plates > 0 && o.want === me.dish) && (!list[0] || list[0].left > 0.35) ? list.find((o) => o.want === me.dish) : list[0];
    let tx = me.x, tz = 5.7;
    if (g) {
      if (g.want !== me.dish || !me.plates) tx = D.spots[g.want]; else if (rest <= 0) {
        const f = q.foeOf(g), y = CS.ENEMIES[f.kind].height * 0.66 - q.sits(f), dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1; if (pick !== g.id + ':' + g.n) { pick = g.id + ':' + g.n; rest = slow; } else {
          me.yaw = Math.atan2(-dx, -dz); me.pitch = 0; const e = (rnd() - 0.5) * 0.06, a = me.yaw + e, dy = (y - me.eye) / d; const l = Math.hypot(1, dy);
          if (wrong && rnd() < wrong) me.dish = (me.dish + 1) % q.open;
          if (me.fire({ o: [me.x, me.eye, me.z], d: [-Math.sin(a) / l, dy / l, -Math.cos(a) / l] }, 1)) pick = null;
        }
      }
    }
    const dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz);
    if (d > 0.25) { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), ux = dx / d, uz = dz / d; ctl.x = ux * c - uz * s; ctl.y = -(ux * s + uz * c); }
    return ctl;
  };
}
const play = (b, secs, go) => { for (let i = 0; i < secs * 30 && b.game.phase !== 'over'; i++) { const c = go ? go(DT) : { x: 0, y: 0 }; b.me.step(DT, c); b.game.step(DT); } return b.over(); };

test('everybody finds a chair: every seat can be reached from the door, and none is taken twice', () => {
  const { game } = start(), { grid } = game, flow = grid.flood(0, -10.6, new Uint16Array(grid.n ** 2));
  for (const s of D.seats) { let best = 65535; for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, -0.5], [0, 0.5]]) best = Math.min(best, flow[grid.nearestOpen(s.x + a, s.z + b)]); assert.ok(best < 400, JSON.stringify(s)); }
  for (const x of D.spots) assert.ok(grid.open(x, D.bar + 1.4), 'you can stand at ' + x);
  const q = start({ seed: 3 }); let most = 0;
  play(q, 60, () => { const seats = [...q.q.guests.values()].filter((g) => g.mode !== 'out').map((g) => g.seat); assert.equal(new Set(seats).size, seats.length); most = Math.max(most, seats.length); q.me.hp = 100; q.q.stars = 5; return { x: 0, y: 0 }; });
  assert.ok(most >= 3);
});

test('you walk to the food and it is on your tray, throw it and a guest is happy', () => {
  const b = start(), { me, q, game } = b; play(b, 0.1);
  assert.equal(me.gun.id, 'tray'); assert.equal(me.plates, 0); me.x = D.spots[1]; me.z = 5.5; play(b, 0.5);
  assert.equal(me.dish, 1); assert.equal(me.plates, 3); me.x = D.spots[3]; play(b, 1); assert.equal(me.dish, 1, 'the milkshakes come later');
  while (![...q.guests.values()].some((g) => g.mode === 'sit')) play(b, 0.1);
  const g = [...q.guests.values()].find((o) => o.mode === 'sit'), f = q.foeOf(g); me.dish = g.want; me.plates = 3; me.x = 0; me.z = 5.6;
  const toss = () => { const y = 0.8, d = Math.hypot(f.x - me.x, y - me.eye, f.z - me.z); me.cool = 0; assert.ok(me.fire({ o: [me.x, me.eye, me.z], d: [(f.x - me.x) / d, (y - me.eye) / d, (f.z - me.z) / d] }, 1)); play(b, 1.2); };
  me.dish = (g.want + 1) % 2; const was = g.left; toss(); assert.ok(g.left < was - 0.2, 'not what they wanted'); assert.equal(q.fed, 0);
  me.dish = g.want; toss(); assert.equal(q.fed, 1); assert.equal(g.mode, 'out'); assert.equal(b.said('yum'), 1); play(b, 12); assert.ok(f.dead, 'gone home'); assert.equal(me.kills, 0);
});

test('nobody in the kitchen: they get angry one after the other, and the diner closes', () => {
  const b = start(), r = play(b, 240); assert.ok(r && !r.won); assert.equal(r.stars, 0); assert.ok(b.said('mad') >= 3); assert.equal(b.q.fed, 0);
});

test('an angry one calms down when it gets its food, and the star comes back; the tray helps too', () => {
  const b = start(), { q, me, game } = b; while (![...q.guests.values()].some((g) => g.mode === 'sit')) play(b, 0.1);
  const g = [...q.guests.values()].find((o) => o.mode === 'sit'), f = q.foeOf(g); me.safe = 9e9;
  game.hurtFoe(f, 48, { by: me.id, weapon: 'tray' }); assert.equal(f.hp, f.max, 'who only waits is not hurt'); g.left = 0.001; play(b, 0.2); assert.equal(g.mode, 'mad'); assert.equal(q.stars, 4);
  const x = f.x, z = f.z; play(b, 1.5); assert.ok(Math.hypot(f.x - x, f.z - z) > 0.3, 'it gets up');
  assert.equal(q.serve(f, g.want, me.id), 'yes'); assert.equal(q.stars, 5); assert.equal(g.mode, 'out');
  const h = game.spawn('zombie', { x: 0, z: 0 }, { state: 'move' }); q.guests.set(h.id, { id: h.id, want: 0, n: 1, left: 0, full: 30, mode: 'mad', seat: 1 }); for (let i = 0; i < 3; i++) game.hurtFoe(h, 48, { by: me.id, weapon: 'tray' }); assert.ok(h.dead);
});

for (const [level, seed] of [[0, 1], [1, 2], [1, 9], [2, 3]]) test(`a good cook gets to the end, level ${level}, seed ${seed}`, () => {
  const b = start({ level, seed }), r = play(b, 600, cook(b, { slow: 0.35 })); assert.ok(r, 'it ends: ' + b.q.round + ' ' + b.q.stage); assert.ok(r.won, `round ${b.q.round}, fed ${b.q.fed}`); assert.ok(r.fed >= 33, String(r.fed)); assert.equal(b.q.said, undefined);
  console.log('level', level, 'time', Math.round(b.game.time), 'fed', r.fed, 'stars', r.stars, 'down', b.seen.filter((e) => e[0] === 'down').length);
});
test('a slow cook has a harder time', () => { const out = [1, 2, 3, 4].map((seed) => { const b = start({ seed }), r = play(b, 600, cook(b, { slow: 1.6, wrong: 0.12 })); return [r && r.won, b.q.round, b.q.fed, Math.round(b.game.time)]; }); console.log(JSON.stringify(out)); });

test('another phone sees the same', () => {
  const a = start({ seed: 4 }), b = start({ seed: 99 }); b.game.host = false; const go = cook(a, { slow: 0.4 }); let n = 0;
  for (let i = 0; i < 90 * 30; i++) { a.me.step(DT, go(DT)); a.game.step(DT); b.game.step(DT); if (i % 10) continue; n++;
    b.q.copy(JSON.parse(JSON.stringify(a.q.pack())), { phase: a.game.phase, left: a.game.left }); for (const f of a.game.foes) if (!b.game.foes.some((o) => o.id === f.id)) b.game.spawn(f.kind, f, { id: f.id, state: f.state }); for (const f of b.game.foes) { const o = a.game.foes.find((x) => x.id === f.id); if (o) Object.assign(f, { x: o.x, z: o.z }); else b.game.kill(f, {}); }
    assert.equal(b.q.stars, a.q.stars); assert.equal(b.q.round, a.q.round); assert.equal(b.q.line(), a.q.line()); }
  assert.ok(a.q.fed > 5); assert.equal(b.said('yum'), a.said('yum')); assert.ok(JSON.stringify(a.q.pack()).length < 400);
});
