/* What the tests of the battles share: one battle on its own, and a room full of phones that play one together. */
globalThis.window = globalThis;
for (const f of ['data', 'lands', 'lands2', 'lands3', 'lands4', 'progress', 'rules', 'traps', 'teams', 'last', 'hide', 'lava', 'mix', 'toss', 'giant', 'paint', 'snow', 'own', 'hotbomb', 'king', 'gadgets', 'extras', 'bullets', 'fold', 'breach', 'alive', 'duo', 'net']) require(`../web/js/${f}.js`);
const CS = globalThis.CS, T = CS.TEAM, DT = 1 / 60, LOAD = { primary: 'rifle', secondary: 'pistol', melee: 'katana', utility: 'grenade' };

function battle({ kind = 'fight', size = 2, world = 'arena', seat = 0, seed = 3, level = 1, luck = 1, own = 0 } = {}) {
  const g = new CS.Game({ world, mode: 'team', kind, size, seed, level, luck, own }), log = [], me = new CS.Player(g, LOAD);
  g.on((t, d) => log.push([t, d]));
  g.players.push(me);
  g.sitDown(seat);
  const run = (sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { me.step(DT, { x: 0, y: 0 }); g.step(DT); if (each) each(); } };
  return { g, me, log, run, count: (t, f = () => true) => log.filter((e) => e[0] === t && f(e[1])).length };
}
/* Nobody but you: every bot stays where it is and holds its fire. */
const calm = (b) => { b.g.thinkSeat = () => {}; return b; };

/* A room where everything arrives a little later. */
function room({ lag = 0.09 } = {}) {
  const phones = [], hub = { now: 0, phones, most: 0, bytes: 0 };
  hub.phone = (id, { born } = {}) => {
    const seen = new Map(), link = { id, ready: true, codes: true, send(s) { const text = JSON.stringify(s); hub.most = Math.max(hub.most, text.length); hub.bytes += text.length; for (const q of phones) if (q !== p && !q.gone) q.mail.push({ at: hub.now + lag, id, text }); }, peers: () => [...seen].map(([k, v]) => ({ id: k, state: v })) };
    const app = {
      id, set: { look: 3, level: 1 }, place: 'arena', name: id, ended: null, log: [], playing: false,
      menu: { people() {}, asked() {}, duelNote() {} }, view: { sound: { play() {} } },
      joined(n) { this.log.push('+' + n); }, left(n) { this.log.push('-' + n); }, crowded() { this.log.push('full'); }, finish() {},
      start(opt) {
        this.net.leave(); this.opt = opt; this.ended = null; this.playing = true;
        const g = (this.game = new CS.Game({ world: opt.world || 'arena', mode: 'team', kind: opt.kind, size: opt.size, luck: opt.luck, own: opt.own, seed: 5 + phones.length, level: 1 }));
        this.me = new CS.Player(g, LOAD, id, id); g.players.push(this.me); g.sitDown(opt.seat || 0);
        this.felled = []; this.flagged = [];
        g.on((t, d) => { if (this.game !== g) return; if (t === 'felled') this.felled.push(d.victim.n + '<' + (d.killer ? d.killer.n : '-')); if (t === 'flag') this.flagged.push(d.what); if (t === 'teamover') this.ended = d; });
        this.net.enter(g, opt);
      },
      open(opt = {}) { this.start({ net: 'team', gid: 'g' + id + hub.now.toFixed(1), kind: 'fight', size: 2, ...opt }); },
      joinBattle(side) { const b = this.net.battle(); if (!b || b.full) return b ? 'full' : 'none'; this.start({ net: 'team', guest: true, gid: b.gid, kind: b.kind, size: b.size, luck: b.luck, own: b.own, world: b.world, seat: this.net.freeSeat(b, side) }); return 'in'; },
    };
    app.net = new CS.Net(app); app.net.link = link; app.net.born = born || 1000 + phones.length;
    const p = { app, link, seen, mail: [], gone: false, get g() { return app.game; }, get me() { return app.me; }, seat: (n) => app.game.seats[n], leave() { this.gone = true; for (const q of phones) q.seen.delete(id); } };
    phones.push(p);
    return p;
  };
  hub.run = (sec, each) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      hub.now += DT;
      for (const p of phones) {
        if (p.gone) continue;
        p.mail = p.mail.filter((m) => { if (m.at > hub.now) return true; const from = phones.find((q) => q.link.id === m.id); if (!from.gone) p.seen.set(m.id, JSON.parse(m.text)); return false; });
        if (p.frozen) continue;
        p.app.net.update(DT);
        if (p.g && p.app.net.mode) { p.me.step(DT, p.stick || { x: 0, y: 0 }); p.g.step(DT); }
      }
      if (each) each();
    }
  };
  return hub;
}
const still = (...list) => list.forEach((p) => { p.g.thinkSeat = () => {}; });

module.exports = { CS, T, DT, LOAD, battle, calm, room, still };
