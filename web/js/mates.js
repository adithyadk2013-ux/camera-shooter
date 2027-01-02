/* Camera Shooter - missions with a friend, new in version 4.5. Three every day, the same three for everybody, and they only count while
   you play together with somebody. What you both do counts together, and both of you get the coins.
   Each phone counts for itself and tells the others what it did, so nobody has to be the boss of it.                                    */
(function (root) {
  const CS = root.CS;
  /* k: what is counted, from the lists in progress.js. */
  const POOLS = [
    [['kills', 40, 'Beat 40 enemies together'], ['heads', 15, 'Make 15 headshots together'], ['waves', 5, 'Clear 5 waves together'], ['jumps', 80, 'Jump 80 times together'], ['slides', 30, 'Slide 30 times together'], ['sprays', 6, 'Spray 6 stickers together'], ['boxes', 10, 'Pick up 10 things together'], ['duos', 2, 'Do 2 emotes for two'], ['zombies', 30, 'Beat 30 zombies together']],
    [['kills', 100, 'Beat 100 enemies together'], ['boss', 1, 'Beat a boss together'], ['waves', 10, 'Clear 10 waves together'], ['heads', 40, 'Make 40 headshots together'], ['runners', 25, 'Beat 25 runners together'], ['floors', 5, 'Clear 5 floors of the Endless tower together'], ['levers', 4, 'Switch on 4 traps together'], ['bags', 10, 'Bring 10 bags of gold to the van together'], ['fed', 15, 'Feed 15 hungry zombies together'], ['air', 15, 'Beat 15 enemies together while you are in the air']],
    [['boss', 3, 'Beat 3 bosses together'], ['kills', 220, 'Beat 220 enemies together'], ['waves', 18, 'Clear 18 waves together'], ['heists', 1, 'Get away with a robbery together'], ['buses', 1, 'Bring the bus home together'], ['floors', 10, 'Clear 10 floors of the Endless tower together'], ['diners', 1, 'Finish a night in the Zombie restaurant together'], ['teams', 2, 'Win 2 team battles on the same side'], ['heads', 90, 'Make 90 headshots together']],
  ];
  const PAY = [120, 220, 350];
  CS.MATE_BONUS = 200;
  /* These happen to everybody at once, so every phone counts them only once. The others add up. */
  const SAME = ['waves', 'boss', 'floors', 'heists', 'buses', 'diners', 'teams', 'duos'];
  const known = new Map();
  CS.mates = (day) => {
    if (!(day > 0)) return [];
    if (!known.has(day)) {
      const taken = new Set();
      known.set(day, POOLS.map((pool, i) => {
        /* Shuffled, and gone through in order, so nothing comes back until all of it has had its day. */
        const n = pool.length, r = CS.random(Math.floor(day / n) * 53 + i * 17 + 3), order = pool.map((_, j) => j);
        for (let j = n - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [order[j], order[q]] = [order[q], order[j]]; }
        let at = day % n;
        while (taken.has(pool[order[at]][0])) at = (at + 1) % n;
        const { 0: k, 1: most, 2: text } = pool[order[at]];
        taken.add(k);
        return { k, n: most, text, coins: PAY[i], same: SAME.includes(k) };
      }));
      if (known.size > 40) known.delete(known.keys().next().value);
    }
    return known.get(day);
  };
  /* How far along each one is stands in one number, together with the day, so that an old day counts for nothing by itself. */
  const FROM = 20800, mark = (day, n) => (day - FROM) * 1000 + Math.min(999, Math.floor(n));
  CS.mateAt = (more, day = CS.today()) => [1, 2, 3].map((i) => { const v = (more || {})['pal' + i] || 0; return Math.floor(v / 1000) + FROM === day ? v % 1000 : 0; });
  /* Counts something. Gives back which ones that finished, and whether all three are done now. */
  CS.countMates = (more, k, n = 1, day = CS.today()) => {
    const list = CS.mates(day), was = CS.mateAt(more, day), news = [];
    list.forEach((m, i) => {
      if (m.k !== k || was[i] >= m.n) return;
      const now = Math.min(m.n, was[i] + n);
      more['pal' + (i + 1)] = mark(day, now);
      if (now >= m.n) news.push(m);
      was[i] = now;
    });
    return { news, all: news.length > 0 && list.every((m, i) => was[i] >= m.n) };
  };

  const count = (q) => Number.isInteger(q) && q >= 0 && q < 1e5;
  (CS.ADDONS = CS.ADDONS || []).push({
    /* Who you play with, on the same side. Computer players are not friends. */
    get mateHere() {
      const { net, game } = this;
      if (!net || !game || this.training || this.ended || (net.mode !== 'coop' && net.mode !== 'team') || net.gaze) return null;
      for (const p of net.people.values()) {
        if (!p.inGame) continue;
        if (net.mode === 'coop') return p;
        const seat = game.seats && game.seats.find((s) => s.who === p.id), me = game.mySeat;
        if (seat && me && (game.party || seat.side === me.side)) return p;
      }
      return null;
    },
    /* Something you did, see day in main.js. */
    mate(k, n = 1) {
      const day = CS.today(), list = CS.mates(day), i = list.findIndex((m) => m.k === k);
      if (i < 0 || !this.mateHere) return;
      if (!list[i].same) {
        /* The others hear of it from here: see describe and hear in net.js. */
        if (!this.mateSent || this.mateSent[0] !== day) this.mateSent = [day, 0, 0, 0];
        this.mateSent[i + 1] += n;
      }
      this.mateCount(k, n, day);
    },
    mateCount(k, n, day) {
      const { set } = this, { news, all } = CS.countMates(set.more, k, n, day);
      if (!news.length) return;
      const paid = news.reduce((s, m) => s + m.coins, 0) + (all ? CS.MATE_BONUS : 0), p = this.mateHere, name = p ? p.name : 'your friend';
      set.more.bonus = (set.more.bonus || 0) + paid;
      set.more.pals = (set.more.pals || 0) + news.length;
      this.save();
      this.hud.tip(all ? `All three friend missions done: +${paid} coins for you and ${name}` : `Friend mission. ${news[0].text}: +${paid} coins for you and ${name}`, 4.6);
      this.sound.play('coin', { vol: 0.9, gap: 0.3 }); this.buzz([30, 30, 60]);
      this.missions();
    },
    /* What a friend says they have done so far. What they did before you met does not count. */
    mateHear(p, list) {
      /* Nothing done yet. */
      if (list === undefined) { if (!p.mated) p.mated = [CS.today(), 0, 0, 0]; return; }
      if (!Array.isArray(list) || list.length !== 4 || !list.every(count)) return;
      const day = CS.today(), was = p.mated; p.mated = list;
      if (!was || was[0] !== list[0] || list[0] !== day || !this.mateHere) return;
      CS.mates(day).forEach((m, i) => { const n = list[i + 1] - was[i + 1]; if (n > 0 && !m.same) this.mateCount(m.k, Math.min(n, 30), day); });
    },
    /* Once a match, as soon as somebody is there: which one you could do now. */
    mateHint() {
      const { game } = this, p = this.mateHere;
      if (!p || this.mateTold === game || game.time < 7) return;
      this.mateTold = game;
      const at = CS.mateAt(this.set.more), i = CS.mates(CS.today()).findIndex((m, j) => at[j] < m.n && this.mateFits(m.k));
      if (i < 0) return;
      const m = CS.mates(CS.today())[i];
      this.hud.tip(`Friend mission with ${p.name}: ${m.text.charAt(0).toLowerCase() + m.text.slice(1)}${at[i] ? ` (${at[i]} of ${m.n})` : ''}`, 5);
    },
    /* Can you do that one in this match? */
    mateFits(k) {
      const { game } = this, play = game.play || '', waves = game.mode === 'survival' || this.net.mode === 'coop';
      if (k === 'teams') return this.net.mode === 'team';
      if (k === 'waves') return waves && !['heist', 'bus', 'diner', 'tower'].includes(play);
      const own = { floors: 'tower', heists: 'heist', bags: 'heist', buses: 'bus', diners: 'diner', fed: 'diner' }[k];
      if (own) return play === own;
      if (k === 'levers') return Boolean(game.traps && game.traps.length);
      if (['boss', 'zombies', 'runners'].includes(k)) return waves && play !== 'diner';
      return play !== 'diner' || ['jumps', 'slides', 'sprays', 'duos'].includes(k);
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The three lines, on the page of the missions and on the one of your friends. */
    mateRows() {
      const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
      const at = CS.mateAt(this.app.set.more);
      return CS.mates(CS.today()).map((m, i) => {
        const bar = make('i'), done = at[i] >= m.n; bar.style.transform = `scaleX(${at[i] / m.n})`;
        return make('li', { className: done ? 'got' : '' }, make('b', { textContent: m.text }), done ? make('strong', { textContent: 'Done' }) : CS.cash(m.coins), make('div', {}, bar), make('small', { textContent: `${at[i]} / ${m.n}` }));
      });
    },
    mateBox() {
      const box = document.getElementById('matebox');
      if (!box) return;
      document.getElementById('matelist').replaceChildren(...this.mateRows());
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
