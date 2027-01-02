/* Camera Shooter - what the screen says in Hot bomb and Guard the king, new in version 4.5: the words, the numbers at the top,
   the red edges while you hold the bomb, the arrows to the bomb and to the two kings, and how it ended.
   It adds to the app in main.js and to the screen in hud.js. The rules are in hotbomb.js and king.js, the looks in bombshow.js. */
(function () {
  const CS = window.CS, { clamp } = CS, NEW = ['bomb', 'king'], isNew = (game) => NEW.includes(game.kind), old = {}, ADD = (CS.ADDONS = CS.ADDONS || []);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  for (const k of ['openWords', 'lateLine', 'lateDown', 'backIn', 'lateWin', 'lateOver']) old[k] = ADD.map((q) => q[k]).filter(Boolean).pop();
  ADD.push({
    openWords(game) {
      if (!isNew(game)) return old.openWords.call(this, game);
      return game.kind === 'bomb' ? 'Whoever holds it: touch somebody, quick!' : `Get their king ${game.goal} times, and keep yours safe`;
    },
    /* ---------- while you play ---------- */
    lateLine() {
      const { game } = this, s = game.mySeat;
      if (!s || !isNew(game)) return old.lateLine.call(this);
      if (game.phase === 'rest') return 'Starts in ' + Math.max(1, Math.ceil(game.clock));
      if (game.kind === 'bomb') { const h = game.holder; return h === s ? 'You have the bomb! Touch somebody' : h ? `${h.name} has the bomb. Run!` : 'The next bomb is on its way'; }
      return game.isKing(s) ? 'You are the king. Stay with your team' : `Your king is ${game.kingOf(game.side).name}`;
    },
    on_bombgot({ seat, from, mine }) {
      if (!this.game.mySeat) return;
      if (mine) { this.hands(); this.buzz([90, 40, 90]); this.hud.banner('You have the bomb!', from ? `From ${from.name}. Touch somebody else` : 'Touch somebody, quick', 1.9); return; }
      if (from === this.game.mySeat) { this.hands(); return; }
      if (!from) this.hud.banner(`${seat.name} has the bomb`, 'Keep away', 1.6);
    },
    on_passed({ to }) {
      this.hands(); this.buzz(40); this.tally('passes'); this.missions();
      this.hud.tip(`${to.name} has it now. Run!`, 2);
    },
    on_bombed({ seat, mine }) { if (!mine) { const n = this.game.inGame().length - (seat.out ? 0 : 1); this.hud.tip(`Boom! ${seat.name} is out. ${n} ${n === 1 ? 'is' : 'are'} left`, 2.6); this.buzz(30); } },
    on_ticked({ k, mine }) { if (mine) { this.buzz(12 + Math.round(20 * (1 - k))); this.hud.redBeat = 1; } },

    on_crowned({ side, seat, old: was, fell, mine }) {
      const { game } = this, ours = side === game.side, s = game.mySeat;
      if (mine || was === s) this.hands();
      if (mine) { this.hud.banner('You are the king!', 'You have no gun. Stay with your team', 3); this.buzz([60, 40, 60, 40, 120]); return; }
      if (!fell) return;
      if (ours) this.hud.banner(was === s ? 'The king is down' : 'They got your king', `${seat.name} is the king now`, 2.4); else this.hud.tip(`Their new king is ${seat.name}`, 3);
    },
    on_gotking({ victim }) {
      this.tally('kings'); this.missions(); this.buzz([40, 30, 80]);
      this.hud.banner('You got their king!', victim.name + ' has lost the crown', 2.2); this.sound.play('award', { vol: 0.8 });
    },
    on_guarding() { if (!this.run || this.run.guarded) return; this.run.guarded = true; this.hud.tip('Close to your king you both get better', 4); },

    /* Going down. k: whoever did it. */
    lateDown(k) {
      const { game } = this, s = game.mySeat;
      if (!isNew(game)) { old.lateDown.call(this, k); return; }
      if (game.kind === 'bomb') { this.hud.banner('Boom!', `You came ${CS.nth(s && s.place ? s.place : game.inGame().length + (s && s.out ? 1 : 0))}`, 2.8); return; }
      this.hud.banner('Down', k ? k.name + ' got you' : '', 1.8);
    },

    /* ---------- how it ended ---------- */
    lateWin(r) {
      const { kind } = this.game;
      if (!isNew(this.game)) { old.lateWin.call(this, r); return; }
      this.tally(kind === 'bomb' ? 'bombwins' : 'kingwins'); this.award(kind === 'bomb' ? 'Hot Potato' : 'Royal Guard');
    },
    lateOver(r, aim, paid) {
      const { game, me, run, menu } = this, mine = game.mySeat || { n: -1, kills: 0, downs: 0, side: 0 }, coins = ['Coins', '+' + paid.toLocaleString('en')];
      if (!isNew(game)) { old.lateOver.call(this, r, aim, paid); return; }
      if (game.kind === 'bomb') {
        const w = r.winner, list = game.seats.slice().sort((a, b) => (a.out ? a.place : 0) - (b.out ? b.place : 0)).map((q) => ({ name: (q.out || q === w ? '' : 'Still in: ') + q.name, kills: q.passed || 0, me: q === mine }));
        menu.result({ head: r.won ? 'You win!' : `You came ${CS.nth(r.place)}`, line: r.won ? `Hot bomb: everybody else went boom. All ${r.of - 1} of them.` : `Hot bomb: ${CS.nth(r.place)} of ${r.of}.${w ? ` ${w.name} was the last one left.` : ''}`, facts: [['Place', CS.nth(r.place)], ['Passed on', mine.passed || 0], coins], lists: [{ name: 'Everybody, and how often they passed it on', kind: 'all', list }] });
        return;
      }
      const a = game.points[game.side], b = game.points[1 - game.side], seat = (q) => ({ name: q.name + (game.isKing(q) ? ', king' : ''), kills: q === mine ? me.kills : q.kills, me: q === mine }), sum = (q) => q.map(seat).sort((x, y) => y.kills - x.kills);
      menu.result({ head: r.draw ? 'A draw' : r.won ? 'Your team wins' : 'They win', line: `Guard the king: your team got their king ${many(a, 'time', 'times')}, and they got yours ${many(b, 'time', 'times')}.`, facts: [['Takedowns', me.kills], ['Went down', run.downs || mine.downs], ['Aim', aim], coins], lists: [0, 1].map((k) => ({ name: k ? 'The others' : 'Your team', kind: k ? 'red' : 'blue', list: sum(game.seats.filter((q) => (q.side === game.side) === !k)) })) });
    },
  });

  /* ================= the screen while you play ================= */

  const H = CS.Hud.prototype, { late } = H, top = (h) => (parseFloat((h.safe || (h.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0) + 9 * h.u, clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  Object.assign(H, {
    late(s, cx, cy, u) {
      const { game, dt } = s;
      if (!isNew(game)) { late.call(this, s, cx, cy, u); return; }
      const y = top(this), left = Math.max(0, Math.ceil(game.timeLeft)), hurry = left <= 20 && game.phase === 'fight' && left % 2 === 1, mine = game.mySeat || { n: -1, side: game.side };
      if (game.kind === 'bomb') this.bombPage(s, y, cx, cy, u, clock(left), hurry, mine); else this.kingPage(s, y, cx, cy, u, clock(left), hurry, mine);
      this.news(dt, y + 12 * u, u);
    },
    bombPage(s, y, cx, cy, u, time, hurry, mine) {
      const { me, game, dt } = s, h = game.holder, p = h && game.standing(h), have = h === mine && me.alive;
      this.twoBoxes(y, ['#2467c4', game.inGame().length, 'Left'], ['#c4331f', mine.passed || 0, 'Passed'], time, hurry);
      this.redBeat = Math.max(0, (this.redBeat || 0) - (dt || 0) * 3.2);
      this.redK = clamp((this.redK || 0) + (have ? 1 : -1) * (dt || 0) * 5, 0, 1);
      if (this.redK > 0) this.redEdges(this.redK * (0.28 + 0.6 * this.redBeat));
      if (!me.alive || game.phase !== 'fight') return;
      if (have) {
        this.write('Touch somebody!', cx, cy + Math.min(96 * u, this.h * 0.2), 21 * u, 800, this.redBeat > 0.4 ? '#ffd84a' : '#fff');
        /* Whoever is closest, and can be given the bomb. */
        const q = game.bomb, near = game.seats.filter((o) => o !== mine && !o.out && !(o.n === q.from && q.no > 0)).map((o) => ({ o, f: game.standing(o) })).filter((o) => o.f && !(o.f.veil > 0)).sort((a, b) => Math.hypot(a.f.x - me.x, a.f.z - me.z) - Math.hypot(b.f.x - me.x, b.f.z - me.z))[0];
        if (near) this.treasure(s, near.f, cx, cy, u, near.o.name, '#ffd84a', '#fff0b8');
      } else if (p && !(p.veil > 0)) this.treasure(s, p, cx, cy, u, h.name + ' has it', '#ff4a30', '#ffd0c4');
    },
    /* Red all around the picture. */
    redEdges(a) {
      const g = this.g, { w, h } = this, wide = Math.min(w, h) * 0.2;
      for (const [x0, y0, x1, y1, x, y, ww, hh] of [[0, 0, wide, 0, 0, 0, wide, h], [w, 0, w - wide, 0, w - wide, 0, wide, h], [0, 0, 0, wide, 0, 0, w, wide], [0, h, 0, h - wide, 0, h - wide, w, wide]]) {
        const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, `rgba(255,40,16,${(a * 0.8).toFixed(3)})`); q.addColorStop(1, 'rgba(255,40,16,0)');
        g.fillStyle = q; g.fillRect(x, y, ww, hh);
      }
    },
    kingPage(s, y, cx, cy, u, time, hurry, mine) {
      const { me, game } = s;
      this.twoBoxes(y, ['#2467c4', game.points[game.side], 'You'], ['#c4331f', game.points[1 - game.side], 'They'], time, hurry);
      if (!me.alive || game.phase !== 'fight') return;
      const own = game.kingOf(game.side), other = game.kingOf(1 - game.side), a = own !== mine && game.standing(own), b = game.standing(other), health = (p) => Math.max(1, Math.ceil(p.hp === undefined ? CS.KING.hp : p.hp));
      if (a) this.treasure(s, a, cx, cy, u, `${own.name}, your king`, health(a) < 60 && Math.floor(game.time * 4) % 2 ? '#ffffff' : '#5aa9ff', '#cfe4ff');
      if (b && !(b.veil > 0)) this.treasure(s, b, cx, cy, u, 'Their king', '#ff4a30', '#ffd0c4', a ? 104 : 74);
    },
  });
})();
