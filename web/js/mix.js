/* Camera Shooter - Surprise mode: everybody for themselves, and every round there is another rule.
   Five rounds, picked from the list below. Which ones and in what order comes from the number of the battle (luck),
   and which one is on from the clock, so every phone knows both by itself.
   One more kind for teams.js. No drawing and no page in here.                                                  */
(function (root) {
  const CS = root.CS, T = CS.TEAM;
  /* gun: what everybody has in their hands. pull: share of the usual gravity, quick: how fast you walk, size: how big everybody is,
     head: how big heads are, hops: how often you can jump again in the air, force and soft: how hard the gun hits, easy: how much
     more room bots leave you, foe: what a hit of a bot costs, far: how far bots can see.
     Two phones must pick the same rounds, so a list that changes needs another word than party3 in net.js (see TEAM.word). */
  CS.MIXES = [
    { id: 'moon', name: 'Low gravity', line: 'Everybody is as light as a feather', gun: 'rifle', pull: 0.32 },
    { id: 'blades', name: 'Only blades', line: 'No guns this time. Get close', gun: 'saber', quick: 1.3 },
    { id: 'tiny', name: 'Tiny players', line: 'Everybody is only half as big', gun: 'uzi', size: 0.5, quick: 0.9 },
    { id: 'fast', name: 'Super fast', line: 'Everybody runs like crazy', gun: 'shotgun', quick: 1.75 },
    { id: 'one', name: 'One hit', line: 'A single hit is enough, so do not miss', gun: 'revolver', force: 9, easy: 2.6, foe: 100 },
    { id: 'hops', name: 'Frog legs', line: 'Jump again and again, even in the air', gun: 'burst', hops: 9 },
    { id: 'heads', name: 'Big heads', line: 'You cannot miss heads like these', gun: 'pistol', head: 2.3 },
    { id: 'lucky', name: 'Lucky guns', line: 'A new gun every six seconds', every: 6, guns: ['rifle', 'shotgun', 'revolver', 'uzi', 'crossbow', 'lmg', 'raygun', 'arx', 'burst', 'double', 'minigun', 'rail', 'twin', 'katana', 'bat', 'sniper', 'lever', 'tommy', 'dragon', 'zapper', 'icegun'] },
    { id: 'thirst', name: 'Vampires', line: 'You get weaker all the time. Hits make you strong again', gun: 'uzi', drain: 7, sip: 0.6 },
    { id: 'fog', name: 'Thick fog', line: 'You only see what is close', gun: 'double', far: 8 },
    { id: 'rockets', name: 'Rocket party', line: 'Rockets for everybody', gun: 'rocket', soft: 0.17, easy: 2.4, foe: 40, burst: 3 },
    { id: 'giants', name: 'Giants', line: 'Everybody is huge', gun: 'minigun', size: 1.45, quick: 1.1 },
  ];
  /* How many rounds, how long each one is, and how long nobody can hurt you when a new one begins. */
  CS.MIX = { rounds: 5, long: 36, safe: 2.6, back: 2.4 };
  T.time.mix = CS.MIX.rounds * CS.MIX.long;

  Object.assign(CS.Game.prototype, {
    setMix() {
      const rand = CS.random(this.luck * 19 + 23), list = CS.MIXES.slice();
      this.rules = Array.from({ length: CS.MIX.rounds }, () => list.splice(Math.floor(rand() * list.length), 1)[0]);
      this.pull0 = this.pull;
      this.mixAt = this.drawAt = -1;
      this.takeRule(0, true);
      this.on((type, d) => {
        const { me } = this, rule = this.mixed;
        /* Vampires: a hit gives you some of it back. */
        if (rule.sip && type === 'hurt' && me && me.alive && d.info.by === me.id) me.hp = Math.min(me.maxHp, me.hp + Math.max(4, d.dmg * rule.sip));
        /* What a bot's rocket looks like where it lands. */
        if (rule.burst && type === 'foeshot' && d.foe && this.seats[d.foe.seat] && this.seats[d.foe.seat].who === 'bot') this.blast(d.to[0], d.to[1], d.to[2], 2.4, 0, null);
      });
    },
    /* n: which round it is, left: how long until the next one. */
    mixNow(t = this.phase === 'rest' ? 0 : T.time.mix - this.timeLeft) { const n = Math.min(CS.MIX.rounds - 1, Math.max(0, Math.floor(t / CS.MIX.long))); return { n, left: (n + 1) * CS.MIX.long - t, at: t - n * CS.MIX.long }; },
    /* The gun of this moment. */
    mixGun() { const { every, guns, gun } = this.mixed; return every ? guns[(this.luck + (this.mixAt * 7 + Math.max(0, this.drawAt)) * 5) % guns.length] : gun || ''; },
    takeRule(n, quiet) {
      const rule = this.rules[n], { me } = this;
      this.mixAt = n;
      this.drawAt = -1;
      this.mixed = rule;
      this.pull = Math.min(this.pull0, rule.pull || 9);
      this.soft = rule.soft || rule.force || 1;
      if (quiet) return;
      this.rockets.length = 0;
      this.arm();
      /* A fresh start for everybody. Whoever is down gets up at once. */
      for (const s of this.seats) { s.back = 0; if (s.f && !s.f.dead && !s.f.remote) { s.f.hp = s.f.max; s.f.safe = CS.MIX.safe; } }
      if (me && me.alive) { me.hp = me.maxHp; me.safe = CS.MIX.safe; }
      this.emit('mixed', { rule, n, of: CS.MIX.rounds });
    },
    /* The same gun for everybody. */
    arm() { for (const s of this.seats) if (s.f) { s.f.gun = this.armOf(s); if (s.body) s.body.gun = s.f.gun; if (s.f.bot) s.f.bot.mag = 24; } if (this.me && this.me.alive && this.mySeat) this.armMe(); },
    stepMix(dt) {
      const now = this.mixNow(), { me, mixed: rule } = this;
      if (now.n > this.mixAt) { this.takeRule(now.n); return; }
      if (rule.every && now.n === this.mixAt) { const k = Math.floor(now.at / rule.every); if (k > this.drawAt) { const first = this.drawAt < 0; this.drawAt = k; this.arm(); if (!first || k) this.emit('lucky', { weapon: this.mixGun() }); } }
      /* It never kills you by itself, but then one hit does. */
      if (rule.drain) {
        if (me && me.alive && !(me.safe > 0)) me.hp = Math.max(1, me.hp - rule.drain * dt);
        if (this.host) for (const s of this.seats) if (s.who === 'bot' && s.f && !s.f.dead && s.f.hp > 25) s.f.hp -= rule.drain * dt * 0.5;
      }
    },
  });
  /* How big and how fast everybody is. */
  Object.defineProperties(CS.Game.prototype, {
    grown: { get() { return (this.mixed && this.mixed.size) || 1; }, configurable: true },
    quick: { get() { return (this.mixed && this.mixed.quick) || 1; }, configurable: true },
  });
})(typeof window !== 'undefined' ? window : globalThis);
