/* Race your ghost: how a game is written down and read again (race.js). */
const test = require('node:test'), assert = require('node:assert/strict');
const { CS } = require('./room.js');
require('../web/js/race.js');
const { Track, RACE } = CS;

/* A game of so many seconds: you walk in a circle, jump now and then and get 50 points every two seconds. */
const play = (sec, { pts = 50, x = 0 } = {}) => {
  const t = new Track(), me = { x, y: 0, z: 0, yaw: 0, pitch: 0, low: 0, alive: true, score: 0, gun: { id: 'uzi' } };
  for (let i = 0; i <= sec * 60; i++) { const s = i / 60; Object.assign(me, { x: x + Math.sin(s / 3) * 9, z: Math.cos(s / 3) * 9, y: s % 10 < 1 ? 0.8 : 0, yaw: s / 2, pitch: -0.3, low: s % 20 > 18 ? 1 : 0, score: Math.floor(s / 2) * pts }); t.add(me, s, 1 + Math.floor(s / 30)); }
  return { t, me };
};

test('a game comes back the way it was, smoothly in between', () => {
  const { t } = play(70), back = Track.read(JSON.parse(JSON.stringify(t.pack())));
  assert.equal(back.n, t.n); assert.ok(Math.abs(back.long - 70) < 0.6); assert.equal(back.score, 35 * 50); assert.equal(back.wave, 3);
  for (const s of [0, 3.1, 17.77, 42, 69.3]) {
    const p = back.at(s); assert.ok(Math.hypot(p.x - Math.sin(s / 3) * 9, p.z - Math.cos(s / 3) * 9) < 0.06, `${s}: ${p.x}, ${p.z}`);
    let d = Math.abs(((p.yaw - s / 2) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); assert.ok(d < 0.03, `${s}: turned ${d}`);
    assert.equal(p.holds, 'uzi'); assert.ok(Math.abs(p.pitch + 0.3) < 0.02); assert.ok(p.alive && !p.over);
  }
  assert.ok(back.at(10.5).y > 0.7); assert.equal(back.at(5).y, 0); assert.equal(back.at(19).low, 1); assert.ok(back.at(71).over);
  assert.equal(back.had(9), 200); assert.equal(back.had(0.5), 0); assert.equal(back.had(500), 35 * 50); assert.equal(back.waveAt(31), 2); assert.equal(back.waveAt(3), 1);
});

test('a very long game is cut off, but its points are all there, and it stays small', () => {
  const { t } = play(RACE.long + 200), text = JSON.stringify(t.pack()), back = Track.read(JSON.parse(text));
  assert.ok(back.long <= RACE.long + 1); assert.equal(back.score, Math.floor((RACE.long + 200) / 2) * 50); assert.equal(back.had(RACE.long + 100), (RACE.long + 100) / 2 * 50); assert.ok(text.length < 60000, String(text.length));
});

test('only the best game of a map is kept, and not of too many maps', () => {
  const a = play(30).t, b = play(40).t; let kept = CS.keepTrack({}, 'arena1', a, { t: 1 });
  assert.equal(kept.arena1.s, 750); assert.equal(CS.keepTrack(kept, 'arena1', play(20).t), null); assert.equal(CS.keepTrack(kept, 'arena1', a), null, 'a draw changes nothing');
  kept = CS.keepTrack(kept, 'arena1', b, { t: 2, hat: 'h-cap' }); assert.equal(kept.arena1.s, 1000); assert.equal(kept.arena1.hat, 'h-cap');
  for (let i = 0; i < 20; i++) kept = CS.keepTrack(kept, 'map' + i, a, { t: 10 + i });
  assert.equal(Object.keys(kept).length, RACE.maps); assert.ok(kept.map19 && !kept.arena1);
  assert.equal(CS.keepTrack({}, 'x', new Track()), null); assert.equal(CS.keepTrack(null, 'x', play(3, { pts: 0 }).t), null);
  for (const odd of [null, undefined, 5, {}, { b: 'x' }, { b: '%%%', s: 5 }, { b: '', s: 5 }, { b: 5, s: 9 }]) assert.equal(Track.read(odd), null);
});

test('a jump to another place does not slide through walls', () => {
  const t = new Track(), me = { x: 0, y: 0, z: 0, yaw: 0, alive: true, score: 5 };
  for (let i = 0; i < 40; i++) { if (i === 20) me.x = 20; t.add(me, i / 4); }
  const back = Track.read(t.pack()), xs = Array.from({ length: 90 }, (_, i) => back.at(i / 9).x); assert.ok(xs.every((x) => x < 0.01 || x > 19.9), xs.join());
});
