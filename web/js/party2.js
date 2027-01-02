/* Camera Shooter - Last one standing and Hide and seek on the screen: what the top of the screen says,
   what your buttons do while you look like a crate, and how it ended.
   It adds to the app in main.js and to the screen in hud.js. The rules are in last.js and hide.js.     */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id);
  const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  CS.nth = nth;
  /* Somebody who looks like a crate, and was not shot at a moment ago. */
  CS.veiled = (f, t) => (f.thing !== undefined || f.veil > 0) && t - (f.seenHurt === undefined ? -9 : f.seenHurt) > 2.6;

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The line at the top left. */
    lateLine() {
      const { game } = this, s = game.mySeat;
      if (!s) return '';
      if (game.kind === 'last') {
        if (game.phase === 'rest') return 'Starts in ' + Math.max(1, Math.ceil(game.clock));
        const z = game.zoneNow(), left = Math.ceil(z.left);
        return z.closing ? 'The zone gets smaller' : left > 0 ? `The zone shrinks in ${left}` : 'The zone is gone';
      }
      if (game.phase === 'rest') return 'Starts in ' + Math.max(1, Math.ceil(game.clock));
      if (game.kind === 'lava' || game.kind === 'mix') return this.wildLine();
      if (s.side) return game.hiding > 0 ? 'Eyes shut. No looking!' : 'Find them';
      return `You are ${CS.HIDE_NAMES[CS.HIDES[s.thing]]}`;
    },
    /* Every button, while you look like a crate or have your eyes shut. */
    actThing(name, data) {
      const { game, me } = this;
      if (me.blind || !me.alive) { if (!me.alive && /^(tap|trigger|jump)$/.test(name) && data !== false) this.watchNext(); return ''; }
      if (name === 'trigger' || name === 'browse' || name === 'kit' || name === 'kitdown') game.swapThing(1);
      if (name === 'wheel') game.swapThing(data);
      if (name === 'jump') me.jump();
      if (name === 'about') this.input.spin();
      if (name === 'step') { me.stride(data); this.sound.play(this.view.world.steps[me.steps % 2], { vol: 0.2 }); }
      return '';
    },
    on_swapped({ seat, mine }) { if (!mine) return; this.sound.play('poof', { vol: 0.5 }); this.buzz(12); this.hud.tip(`Now you are ${CS.HIDE_NAMES[CS.HIDES[seat.thing]]}`, 1.4); },
    on_fooled({ kind }) { this.hud.tip(`That was only ${CS.HIDE_NAMES[kind]}: -${CS.HIDE.cost} health`, 2); },
    on_pipe({ mine }) { if (mine) this.hud.tip('You had to whistle!', 1.8); },
    on_closing() { this.sound.play('siren', { vol: 0.55, vary: 0 }); this.hud.tip('The zone gets smaller', 2.4); },
    on_burnt({ lava }) { this.buzz(25); if (lava) { if (this.hud.tips.every((q) => q.text !== 'Out of the lava!')) this.hud.tip('Out of the lava!', 1.2); return; } if (this.hud.tips.every((q) => q.text !== 'Get back inside the zone!')) this.hud.tip('Get back inside the zone!', 1.6); },
    on_prize() { this.hud.tip(`+${CS.ZONE.prize} health${this.game.kind === 'lava' ? '' : ' and bullets'}`, 2); this.hands(); },
    hideTurned(seat, first, mine, left) {
      const { game } = this;
      if (mine) { this.hands(); this.hud.banner(first ? 'You are the seeker' : 'You were found', first ? `Wait ${CS.HIDE.first} seconds, then find them` : 'Now help to find the others', 3); this.buzz([60, 40, 90]); this.sound.play('level', { vol: 0.8 }); return; }
      if (first) { if (game.mySeat && !game.mySeat.side) { this.hud.banner('Hide!', `You look like ${CS.HIDE_NAMES[CS.HIDES[game.mySeat.thing]]}. Stand still next to something`, 3.4); this.hideHint(); } this.sound.play('level', { vol: 0.6 }); return; }
      if (left === 1 && game.uncaught()[0] === game.mySeat) this.hud.banner('Only you are left', 'Do not move', 2.6);
      else this.hud.tip(`${seat.name} was found. ${left} ${left === 1 ? 'is' : 'are'} still hidden`, 3);
      this.sound.play('level', { vol: 0.6, rate: 0.8 });
    },
    hideHint() {
      const t = this.input.isTouch, k = (id) => this.input.label(id);
      const text = t ? 'The blue button turns you into something else.' : `${this.input.isPad ? k('fire') : 'Click'} to turn into something else.`, { game } = this, say = (s) => { if (this.game === game) $('hint').textContent = s; };
      clearTimeout(this.hintT);
      this.hintT = setTimeout(() => { if (this.game !== game || !this.me.thing) return; say(text + ' If you move, they can see it.'); this.hintT = setTimeout(() => say(''), 9000); }, 3600);
    },
    /* Going down. k: whoever did it. */
    lateDown(k) {
      const { game } = this, s = game.mySeat;
      if (game.kind === 'hide') return;
      if (game.kind === 'mix') { this.hud.banner('Down', k ? k.name + ' got you' : '', 1.4); return; }
      this.hud.banner(`You came ${nth(s && s.place ? s.place : game.inGame().length + (s && s.out ? 1 : 0))}`, game.kind === 'lava' ? (k ? k.name + ' knocked you into the lava' : 'The lava got you') : k ? k.name + ' got you' : 'The zone got you', 2.6);
    },
    backIn(game) {
      const s = game.mySeat, n = Math.max(1, Math.ceil(s.back));
      if (CS.TEAM.once(game.kind)) { const n = game.inGame().length; return `${n} ${n === 1 ? 'is' : 'are'} still in it. ${this.input.isTouch ? 'Tap' : 'Click'} to see somebody else`; }
      return (game.kind === 'infect' ? 'You get up as a zombie in ' : game.kind === 'hide' && s.first === false ? 'You help to search in ' : 'Back in ') + n;
    },
    /* Out, so you look at the others. */
    watchLast(next) {
      const { game, me } = this, up = game.seats.map((s) => ({ s, f: s !== game.mySeat && game.standing(s) })).filter((q) => q.f);
      if (!up.length) return null;
      let i = up.findIndex((q) => q.s.n === this.watchSeat);
      if (i < 0) { const k = game.seatOf(me.slain); i = Math.max(0, up.findIndex((q) => q.s === k)); }
      if (next) i = (i + 1) % up.length;
      const { s, f } = up[i];
      this.watchSeat = s.n;
      return { id: f.id, name: s.name, x: f.x, y: f.up, z: f.z, yaw: f.yaw + Math.PI };
    },
    lateWin(r) {
      if (this.game.kind === 'lava') { this.tally('lavawins'); this.award('Hot Feet'); return; }
      if (this.game.kind === 'mix') { this.tally('mixwins'); this.award('Full of Surprises'); return; }
      if (this.game.kind === 'last') { this.tally('lastwins'); this.award('Last One Standing'); return; }
      if (r.left) { this.tally('unseen'); this.award('Master of Disguise'); } else this.award('Eagle Eye');
    },
    lateOver(r, aim, paid) {
      const { game, me, run, menu } = this, mine = game.mySeat || { n: -1, kills: 0, downs: 0 }, coins = ['Coins', '+' + paid.toLocaleString('en')], won = r.winner && r.winner.name;
      if (game.kind === 'mix') { this.mixOver(r, aim, coins); return; }
      if (CS.TEAM.once(game.kind)) {
        const lava = game.kind === 'lava', list = game.seats.slice().sort((a, b) => (a.out ? a.place : 0) - (b.out ? b.place : 0)).map((q) => ({ name: (q.out || q === r.winner ? '' : 'Still in: ') + q.name, kills: q === mine ? me.kills : q.kills, me: q === mine }));
        menu.result({ head: r.won ? 'Last one standing!' : `You came ${nth(r.place)}`, line: r.won ? (lava ? 'Everybody else fell into the lava.' : `You beat all ${r.of - 1} others.`) : `${nth(r.place)} of ${r.of}.${won ? ` ${won} was the last one standing.` : ''}`, facts: [['Takedowns', me.kills], ['Place', nth(r.place)], ...(lava ? [] : [['Aim', aim]]), coins], lists: [{ name: 'Everybody, and their takedowns', kind: 'all', list }] });
        return;
      }
      const seat = (q) => ({ name: q.name, kills: q.kills, me: q === mine }), left = game.uncaught(), seekers = game.seats.filter((q) => q.side);
      const head = left.length ? (mine.side ? (mine.first ? 'They stayed hidden' : 'They found you') : 'Never found') : mine.first ? 'You found everybody' : 'Everybody was found';
      menu.result({ head, line: left.length ? `Hide and seek: ${left.length} of ${game.seats.length - CS.seekersOf(game.size)} stayed hidden until the end.` : 'Hide and seek: nobody stayed hidden until the end.', facts: [['Found', mine.side ? mine.kills : 0], ['Went down', run.downs || mine.downs], coins], lists: [...(left.length ? [{ name: 'Never found', kind: 'blue', list: left.map(seat) }] : []), { name: 'Seekers, and who they found', kind: 'red', list: seekers.map(seat).sort((a, b) => b.kills - a.kills) }] });
    },
  });

  /* ---------- the screen while you play ---------- */
  const top = (h) => (parseFloat((h.safe || (h.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0) + 9 * h.u;
  Object.assign(CS.Hud.prototype, {
    twoBoxes(y, a, b, middle, warn) {
      const g = this.g, { u } = this, tall = this.h >= this.w, mid = (tall ? this.w / 2 + 50 * u : this.w / 2), gap = (tall ? 46 : 60) * u;
      const box = (x, color, n, name) => { g.fillStyle = 'rgba(8,11,12,.45)'; g.fillRect(x - 21 * u, y - 2, 42 * u, 32 * u + 4); g.fillStyle = color; g.fillRect(x - 19 * u, y, 38 * u, 32 * u); g.font = `800 ${Math.round(23 * u)}px Archivo, sans-serif`; g.fillStyle = '#fff'; g.fillText(n, x, y + 24 * u); this.write(name, x, y + 48 * u, (tall ? 11.5 : 12.5) * u, 700); };
      this.write(middle, mid, y + 23 * u, 19 * u, 750, warn ? '#ffd84a' : '#fff');
      box(mid - gap, ...a); box(mid + gap, ...b);
    },
    late(s, cx, cy, u) {
      if (s.game.kind === 'lava' || s.game.kind === 'mix') { this.wild(s, cx, cy, u, top(this)); return; }
      const { me, game, dt } = s, y = top(this), clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
      if (game.kind === 'last') {
        const z = game.zoneNow(), left = Math.max(0, Math.ceil(z.left)), n = game.inGame().length;
        this.twoBoxes(y, ['#2467c4', n, n === 1 ? 'Left' : 'Left'], ['#c4331f', me.kills, 'Beaten'], clock(left), z.closing && left % 2);
        if (me.alive && game.phase === 'fight') {
          const d = Math.hypot(me.x - game.zone.x, me.z - game.zone.z), out = d > z.r;
          this.out = clamp((this.out || 0) + (out ? dt * 4 : -dt * 4), 0, 1);
          if (out || (z.closing && d > z.to)) this.treasure(s, { x: game.zone.x, z: game.zone.z }, cx, cy, u, 'Safe zone', '#5aa9ff', '#cfe4ff');
        } else this.out = 0;
        if (this.out > 0) { const g = this.g, q = g.createRadialGradient(cx, cy, Math.min(cx, cy) * 0.6, cx, cy, Math.hypot(cx, cy)); q.addColorStop(0, 'rgba(38,108,255,0)'); q.addColorStop(1, `rgba(38,108,255,${0.55 * this.out})`); g.fillStyle = q; g.fillRect(0, 0, this.w, this.h); }
      } else {
        const hidden = game.uncaught().length, seekers = game.seats.length - hidden, wait = Math.ceil(game.hiding), left = Math.ceil(game.timeLeft);
        this.twoBoxes(y, ['#2467c4', game.phase === 'rest' ? '?' : hidden, 'Hidden'], ['#c4331f', game.phase === 'rest' ? '?' : seekers, seekers === 1 ? 'Seeker' : 'Seekers'], clock(wait > 0 && game.phase === 'fight' ? wait : left), (wait > 0 && wait <= 5) || (left <= 20 && left % 2));
        /* Eyes shut. */
        const g = this.g;
        this.shut = clamp((this.shut || 0) + (me.blind && me.alive ? dt * 3 : -dt * 2.4), 0, 1);
        if (this.shut > 0) {
          const k = this.shut * this.shut * (3 - 2 * this.shut), h = (this.h / 2 + 2) * k;
          g.fillStyle = '#07090a'; g.fillRect(0, 0, this.w, h); g.fillRect(0, this.h - h, this.w, h + 1);
          if (k > 0.95) { this.write(String(Math.max(1, wait)), cx, cy + 46 * u, 74 * u, 840, '#fff', 118); this.write('They are hiding. No looking!', cx, cy + 78 * u, 19 * u, 700, '#cfd6d3', 100, true); }
        }
      }
      this.news(dt, y + 12 * u, u);
    },
  });
})();
