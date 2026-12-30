/* Camera Shooter - modes with a job to do, new in version 4.0: the endless tower, the treasure robbery and saving the bus.
   Here is what the three have in common. Each of them has a file of its own: tower.js, heist.js and bus.js.
   They are survival games with another way to win and to lose. The phone that runs the enemies also runs the job; every
   other phone copies a short list of numbers from it. What happens is worked out from how those numbers change, so all
   phones tell their players the same. No drawing and no page in here, so it can be tested on its own.                    */
(function (root) {
  const CS = root.CS, { clamp } = CS;

  CS.QUESTS = {};
  /* Two of them bring a map of their own, which cannot be picked anywhere else. */
  CS.mapFor = (play, world) => (CS.QUESTS[play] && CS.QUESTS[play].map) || world;

  CS.Quest = class Quest {
    constructor(game) {
      this.game = game;
      this.stage = '';
      this.clock = 0;
      this.t = 0;
      this.feedIn = 0;
      this.was = {};
      this.end = null;
      /* Whom the host already saw go down, and who does not come back any more. */
      this.fallen = new Set();
      this.outs = [];
    }
    /* What happened, for the screen, the picture and the sound: main.js, scenes.js. */
    say(what, more = {}) { this.game.emit('quest', { what, ...more }); }
    go(stage, clock = 0) { this.stage = stage; this.clock = clock; this.t = 0; }

    /* ---------- the usual answers; each job gives its own where it matters ---------- */
    step() {}
    target() { return null; }
    spot() { return null; }
    tough() { return 1; }
    get lair() { const b = CS.baseOf(this.game.world); return CS.BOSSES[b] ? b : 'arena'; }
    pace() { return 1; }
    bite() {}
    bolt() {}
    blast() {}
    struck() {}
    down() {}
    ask() {}
    takeOver() {}
    pack() { return []; }
    copy() {}
    /* The first news from the host. Whoever comes in later does not get to hear all that happened before. */
    late() { this.was = {}; }
    /* For the screen: a line of words, a bar { share, hot, n, word }, what your hands are doing { text, share },
       and where to go: watch() gives { marks: [{ x, z, text, color }] }. */
    line() { return ''; }
    bar() { return null; }
    work() { return null; }
    watch() { return { marks: [] }; }
    /* What to look at while you are down: { id, name, x, z, far }. */
    show() { return null; }

    /* ---------- what all of them need ---------- */
    get up() { return this.game.players.filter((p) => p.alive && !p.away); }
    get crew() { return Math.max(1, this.game.players.length); }
    near(x, z, r) { return this.up.filter((p) => Math.hypot(p.x - x, p.z - z) < r); }
    /* Enemies one by one for as long as it takes: never more than `most` at once. pick() says which. */
    feed(dt, most, gap, pick) {
      const { game } = this;
      game.left = game.foes.filter((f) => !f.dead).length;
      if ((this.feedIn -= dt) > 0 || game.left >= most) return;
      this.feedIn = gap * (0.7 + game.rand() * 0.6);
      /* What a boss called for comes first. */
      const kind = game.queue.length ? game.queue.shift() : pick();
      if (kind) game.spawn(kind);
    }
    /* Somebody like in wave n, but never a big one. */
    someone(n) {
      const { game } = this, list = CS.waveList(clamp(Math.round(n), 1, 40), 1, 1, game.rand, game.era).filter((k) => k !== 'boss');
      return list[Math.floor(game.rand() * list.length)] || 'zombie';
    }
    /* You get up again after a while. Every phone does this for its own player. */
    comeBack(dt, secs, spot) {
      const { me } = this.game;
      if (!me) return;
      if (me.alive || this.outs.includes(me.id)) { me.backIn = undefined; return; }
      if ((me.backIn = (me.backIn === undefined ? secs : me.backIn) - dt) > 0) return;
      me.backIn = undefined; me.refill(spot); me.safe = 2;
      this.game.emit('back', {});
    }
    /* The host calls this every step: down(p) once for everybody who has just gone down. */
    countDown() {
      for (const p of this.game.players) {
        if (p.alive) this.fallen.delete(p.id);
        else if (!this.fallen.has(p.id)) { this.fallen.add(p.id); this.down(p); }
      }
    }
    /* r: { won, ... } */
    finish(r) {
      const { game } = this;
      if (game.phase === 'over') return;
      this.end = r;
      game.phase = 'over';
      game.queue = [];
      for (const f of game.foes.slice()) if (r.won && !f.dead) game.kill(f, { calm: true });
      game.emit('questover', r);
    }
    /* Calls fn(now, before) when a value is another one than last time. */
    turn(key, now, fn) { const had = key in this.was, old = this.was[key]; if (had && old === now) return; this.was[key] = now; if (had) fn(now, old); }
    /* A spot on open ground that people can walk to. ok(x, z) may say no. */
    openSpot(ok, tries = 60) {
      const { game } = this, { grid, half } = game;
      for (let i = 0; i < tries; i++) {
        const x = (game.rand() * 2 - 1) * (half - 1.2), z = (game.rand() * 2 - 1) * (half - 1.2);
        if (grid.open(x, z) && ok(x, z, i / tries)) return { x, z };
      }
      return null;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
