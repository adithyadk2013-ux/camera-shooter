/* Camera Shooter - what the screen says in the four modes of version 3.9: Against the giant, Paint battle, Snowball fight
   and Your own rules. The words, the numbers at the top, the page where you make your own rules, and how it ended.
   It adds to the app in main.js, the menu in menu.js and the screen in hud.js. The rules are in giant.js, paint.js, snow.js and own.js. */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id), NEW = ['giant', 'paint', 'snow', 'own'], isNew = (game) => NEW.includes(game.kind);
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`, big = (s) => s.charAt(0).toUpperCase() + s.slice(1), and = (list) => list.join(', ').replace(/, ([^,]*)$/, ' and $1');
  /* How many lives somebody has left. */
  const livesOf = (game, s) => (s.out ? 0 : Math.max(0, game.lives - s.downs));
  CS.ownSays = (code) => big(and(CS.ownWords(code)));

  const old = {}, ADD = (CS.ADDONS = CS.ADDONS || []);
  /* The words of the modes before: whatever is not new here goes to them. */
  for (const k of ['lateLine', 'lateDown', 'backIn', 'lateWin', 'lateOver', 'on_hurt']) old[k] = ADD.map((q) => q[k]).filter(Boolean).pop();
  ADD.push({
    /* ---------- before it starts ---------- */
    openWords(game) {
      return {
        giant: 'One of you is about to become huge', paint: 'Shoot the floor. The team with more colour wins', snow: `One hit, and they are a snowman. First team to ${game.goal}`, own: game.own === undefined ? '' : CS.ownSays(game.own),
      }[game.kind];
    },
    /* The rules you picked, as one number. Kept on this phone. */
    get house() { return CS.ownPicks(this.set.house); },
    /* Weapons that only exist in one mode have no picture until they are needed. */
    picture(...ids) {
      const list = ids.filter((id) => id && !this.pics[id] && CS.WEAPONS[id] && CS.WEAPONS[id].hidden);
      if (!list.length) return;
      Object.assign(this.pics, CS.takePictures(this.renderer, list));
      this.fit();
    },

    /* ---------- while you play ---------- */
    lateLine() {
      const { game } = this, s = game.mySeat;
      if (!s || !isNew(game)) return old.lateLine.call(this);
      if (game.phase === 'rest') return 'Starts in ' + Math.max(1, Math.ceil(game.clock));
      if (game.kind === 'paint') return 'Paint the floor';
      if (game.kind === 'snow') return `First team to ${game.goal}`;
      const n = livesOf(game, s), left = game.lives ? (n ? many(n, 'life left', 'lives left') : 'No lives left') : '';
      if (game.kind === 'own') return left || 'Your own rules';
      return !game.giant ? 'Somebody is about to grow' : s.side ? 'You are the giant' : left;
    },
    giantTurned(seat, mine) {
      const { input } = this, k = (id) => input.label(id);
      this.hands();
      if (mine) { this.hud.banner('You are the giant!', 'Jump, and the ground shakes', 3.4); this.buzz([80, 40, 120]); this.hud.tip(input.isTouch ? 'The button with the rock throws rocks' : `${k('kit')} throws a rock`, 5); return; }
      this.hud.banner(`${seat.name} is the giant!`, `Beat the giant together. You have ${CS.GIANT.lives} lives`, 3.4); this.buzz(60);
      this.hud.tip('Jump over the ring on the ground', 5);
    },
    /* Going down. k: whoever did it. */
    lateDown(k) {
      const { game } = this, s = game.mySeat;
      if (!isNew(game)) { old.lateDown.call(this, k); return; }
      if (game.kind === 'snow') { this.hud.banner('You are a snowman', k ? k.name + ' hit you' : '', 1.8); return; }
      if (game.kind === 'giant' && s && s.side) { this.hud.banner('The giant is down', '', 2.2); return; }
      /* This one is only counted a moment later. */
      const n = s && game.lives ? Math.max(0, livesOf(game, s) - (s.down ? 0 : 1)) : -1;
      this.hud.banner(n === 0 ? 'Out of lives' : 'Down', n > 0 ? `You have ${many(n, 'life', 'lives')} left` : k ? k.name + ' got you' : '', 1.8);
    },
    backIn(game) {
      const s = game.mySeat;
      if (!isNew(game)) return old.backIn.call(this, game);
      const n = Math.max(1, Math.ceil(s.back));
      if (s.out && game.lives) { const up = (game.kind === 'giant' ? game.small().filter((q) => !q.out) : game.inGame()).length; return `${up} ${up === 1 ? 'is' : 'are'} still in it. ${this.input.isTouch ? 'Tap' : 'Click'} to see somebody else`; }
      return game.kind === 'snow' ? `A friend can touch you, or you thaw in ${n}` : 'Back in ' + n;
    },
    on_thawed({ seat, saved }) {
      if (saved) { this.run.saved = (this.run.saved || 0) + 1; this.tally('thawed'); this.hud.tip(`You saved ${seat.name}`, 2); this.buzz(20); this.missions(); }
    },
    on_hurt(d) { const { foe, dmg, info } = d; old.on_hurt.call(this, d); if (foe && foe.big && info && info.by === this.me.id && this.run) this.run.dealt = (this.run.dealt || 0) + dmg; },
    /* Where your own snowman stands, or somebody else once you have no lives left. */
    lateWatch() {
      const { game, me } = this, s = game.mySeat, q = s && s.icy;
      if (game.kind === 'snow' && q) return { id: 'icy', name: 'Snowman', x: q.x, y: q.y, z: q.z, yaw: q.turn + Math.PI + 0.5, orbit: true };
      return s && s.out && game.lives ? this.watchLast() : undefined;
    },

    /* ---------- how it ended ---------- */
    lateWin(r) {
      const { game } = this, key = { giant: 'giantwins', paint: 'paintwins', snow: 'snowwins', own: 'ownwins' }[game.kind];
      if (!key) { old.lateWin.call(this, r); return; }
      this.tally(key);
      this.award({ giant: game.mySeat && game.mySeat.side ? 'Big Foot' : 'Giant Slayer', paint: 'Painter', snow: 'Cold Hands', own: 'House Rules' }[game.kind]);
    },
    lateOver(r, aim, paid) {
      const { game, me, run, menu } = this, mine = game.mySeat || { n: -1, kills: 0, downs: 0, side: 0 };
      if (!isNew(game)) { old.lateOver.call(this, r, aim, paid); return; }
      const coins = ['Coins', '+' + paid.toLocaleString('en')], downs = run.downs || mine.downs, seat = (q) => ({ name: q.name, kills: q === mine ? me.kills : q.kills, me: q === mine }), sum = (q) => q.map(seat).sort((a, b) => b.kills - a.kills);
      if (game.kind === 'paint' || game.kind === 'snow') {
        const a = game.points[game.side], b = game.points[1 - game.side], paint = game.kind === 'paint';
        menu.result({ head: r.draw ? 'A draw' : r.won ? 'Your team wins' : 'They win', line: paint ? `Your team painted ${a}% of the floor, and they painted ${b}%.` : `Snowball fight: ${a} to ${b}.`, facts: [[paint ? 'Takedowns' : 'Hits', me.kills], [paint ? 'Went down' : 'Snowman', downs], ...(paint ? [] : [['Friends saved', run.saved || 0]]), coins], lists: [0, 1].map((k) => ({ name: k ? 'The others' : 'Your team', kind: k ? 'red' : 'blue', list: sum(game.seats.filter((q) => (q.side === game.side) === !k)) })) });
        return;
      }
      if (game.kind === 'giant') {
        const g = r.winner, small = game.small(), left = small.filter((q) => !q.out).length, head = r.beaten ? (mine.side ? 'They beat you' : 'The giant is down!') : mine.side ? 'Nobody can stop you' : 'The giant wins';
        menu.result({ head, line: r.beaten ? `${many(left, 'player was', 'players were')} still standing at the end.` : left ? 'The time was up before the giant went down.' : `${mine.side ? 'You' : g ? g.name : 'The giant'} beat everybody.`, facts: [...(mine.side ? [['Takedowns', me.kills]] : [['Damage', Math.round(run.dealt || 0)], ['Aim', aim]]), ...(mine.side ? [] : [['Lives left', livesOf(game, mine)]]), coins], lists: [{ name: 'Against the giant, and their lives left', kind: 'blue', list: small.map((q) => ({ name: q.name, kills: livesOf(game, q), me: q === mine })).sort((a, b) => b.kills - a.kills) }, ...(g ? [{ name: 'The giant, and takedowns', kind: 'red', list: [seat(g)] }] : [])] });
        return;
      }
      const w = r.winner, last = game.lives > 0 && r.of;
      menu.result({ head: r.won ? (last ? 'Last one standing!' : 'You win') : r.draw ? 'A draw' : w ? `${w.name} wins` : 'A draw', line: `Your own rules: ${and(CS.ownWords(game.own))}.`, facts: [['Takedowns', me.kills], ['Went down', downs], ['Aim', aim], coins], lists: [{ name: 'Everybody, and their takedowns', kind: 'all', list: sum(game.seats) }] });
    },
  });

  /* ================= the page where you make the rules ================= */

  const { teams } = CS.Menu.prototype;
  Object.assign(CS.Menu.prototype, {
    ownStart() {
      const { app } = this, box = $('ownrows');
      CS.OWN.forEach((row, i) => {
        const pick = make('div', { className: 'pick' });
        pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', row.name);
        row.list.forEach(([word], k) => { const b = make('button', { textContent: word }); b.dataset.v = k; b.setAttribute('role', 'radio'); pick.append(b); });
        this.choice(pick, () => String(app.house[i]), (v) => { const now = app.house; now[i] = +v; app.set.house = now; app.save(); this.teams(); });
        box.append(make('div', { className: 'field' }, make('span', { textContent: row.name }), pick));
      });
    },
    teams() {
      const { app } = this, own = app.set.team === 'own';
      teams.call(this);
      $('ownrows').hidden = !own;
      if (own) { $('teamnote').textContent = `Everybody for themselves, and you make the rules: ${and(CS.ownWords(CS.ownCode(app.house)))}.`; }
    },
  });

  /* ================= the screen while you play ================= */

  const H = CS.Hud.prototype, { late } = H, top = (h) => (parseFloat((h.safe || (h.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0) + 9 * h.u, clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  /* Where the bar at the top goes. Upright, only the clock fits next to the pause button, so the bar goes under it. */
  const room = (h, y, u) => {
    if (h.h < h.w) { const wide = Math.min(h.w * 0.4, 330 * u); return { x: (h.w - wide) / 2, wide, t: y + 24 * u, at: h.w / 2 }; }
    const from = 184, to = h.w - 24; return { x: from, wide: to - from, t: y + 70 * u, at: (from + h.w - 74) / 2 };
  };
  Object.assign(H, {
    late(s, cx, cy, u) {
      const { me, game, dt } = s, y = top(this), left = Math.max(0, Math.ceil(game.timeLeft)), hurry = left <= 20 && game.phase === 'fight' && left % 2;
      if (!isNew(game)) { late.call(this, s, cx, cy, u); return; }
      const mine = game.mySeat || { kills: 0, n: -1, side: game.side };
      if (game.kind === 'paint') { this.paintBar(s, y, u, clock(left), hurry); this.news(dt, y + 20 * u, u); return; }
      if (game.kind === 'snow') {
        this.twoBoxes(y, ['#2467c4', game.points[game.side], 'You'], ['#c4331f', game.points[1 - game.side], 'They'], clock(left), hurry);
        /* A friend who is a snowman: go there. */
        if (me.alive && game.phase === 'fight') {
          const pal = game.seats.filter((q) => q.side === game.side && q !== mine && q.icy && !game.standing(q)).map((q) => ({ q, d: Math.hypot(q.icy.x - me.x, q.icy.z - me.z) })).sort((a, b) => a.d - b.d)[0];
          if (pal && pal.d < 14 && pal.d > 1.4) this.treasure(s, pal.q.icy, cx, cy, u, `Touch ${pal.q.name}`, '#5aa9ff', '#cfe4ff');
        }
      } else if (game.kind === 'giant') this.giantBar(s, y, u, clock(left), hurry);
      else {
        const still = game.lives ? game.inGame() : null, best = game.seats.filter((q) => q !== mine).reduce((a, q) => (q.kills > a.kills ? q : a));
        if (still) this.twoBoxes(y, ['#2467c4', livesOf(game, mine), 'Lives'], ['#c4331f', Math.max(0, still.length - (mine.out ? 0 : 1)), 'Others'], clock(left), hurry);
        else this.twoBoxes(y, ['#2467c4', mine.kills, 'You'], ['#c4331f', best.kills, best.name], clock(left), hurry);
      }
      this.news(dt, y + (game.kind === 'giant' ? 30 : 12) * u, u);
    },
    /* How much of the floor is whose: blue from the left, red from the right. */
    paintBar(s, y, u, time, warn) {
      const { game, dt } = s, g = this.g, { x, wide, t, at } = room(this, y, u), mid = x + wide / 2, h = 24 * u, a = game.points[game.side] || 0, b = game.points[1 - game.side] || 0;
      this.share = this.share || [0, 0];
      [a, b].forEach((v, i) => { this.share[i] += (v - this.share[i]) * (1 - Math.exp(-6 * (dt || 0))); });
      const k = this.share.map((v) => clamp(v / 100, 0, 1));
      this.write(time, at, y + 17 * u, 18 * u, 750, warn ? '#ffd84a' : '#fff');
      g.fillStyle = 'rgba(8,11,12,.55)'; g.fillRect(x - 2, t - 2, wide + 4, h + 4);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, t, wide, h);
      g.fillStyle = '#2467c4'; g.fillRect(x, t, wide * k[0], h);
      g.fillStyle = '#c4331f'; g.fillRect(x + wide * (1 - k[1]), t, wide * k[1], h);
      g.textAlign = 'left'; this.write(a + '%', x + 7 * u, t + 17.5 * u, 16 * u, 800); g.textAlign = 'right'; this.write(b + '%', x + wide - 7 * u, t + 17.5 * u, 16 * u, 800); g.textAlign = 'center';
    },
    giantBar(s, y, u, time, warn) {
      const { game } = s, g = this.g, { x, wide, t, at } = room(this, y, u), mid = x + wide / 2, giant = game.giant;
      this.write(time, at, y + 17 * u, 18 * u, 750, warn ? '#ffd84a' : '#fff');
      if (!giant) return;
      const p = game.standing(giant), full = game.giantFull || (p && (p.max || p.maxHp)) || 1, v = giant.fell ? 0 : clamp((p ? p.hp : giant.left === undefined ? full : giant.left) / full, 0, 1), h = 17 * u, n = game.small().filter((q) => !q.out).length;
      g.fillStyle = 'rgba(8,11,12,.55)'; g.fillRect(x - 2, t - 2, wide + 4, h + 4);
      g.fillStyle = '#ff3b28'; g.fillRect(x, t, wide * v, h);
      this.write(giant === game.mySeat ? 'You' : giant.name, mid, t + 13.5 * u, 13 * u, 800);
      this.write(`${many(n, 'player', 'players')} left`, mid, t + h + 16 * u, 13 * u, 650);
    },
  });
})();
