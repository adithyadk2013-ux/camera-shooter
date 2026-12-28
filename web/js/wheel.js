/* Camera Shooter - emotes and quick signals while you play: the panel you pick them from, and what happens then.
   It adds to the app in main.js. The panel never stops the game.                                               */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id);
  const BUBBLE = 'M4 4h16v11.500H12.500L8 20v-4.500H4z';
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* What you can pick, in order: the signals first, then your emotes. */
    get wheelList() { return [...CS.SIGNALS.map((s) => ({ ...s, signal: true })), ...CS.emotesOf(CS.owned(this.set))]; },
    wheel(open) {
      if (Boolean(this.wheelOn) === open) return;
      this.wheelOn = open;
      $('wheel').hidden = !open;
      $('emote').setAttribute('aria-expanded', open);
      if (!open) return;
      const { input } = this, mouse = !input.isTouch && !input.isPad;
      this.wheelAt = -1; this.wheelSince = performance.now();
      /* The tap that opened this can end on a button that was not there when it began. */
      this.wheelTouched = false; $('wheel').onpointerdown = () => { this.wheelTouched = true; };
      this.strip(false);
      $('says').textContent = $('moves').textContent = '';
      this.wheelList.forEach((q, i) => {
        const b = make('button', { textContent: q.name }), t = CS.TIERS[q.tier];
        if (q.signal) b.prepend(Object.assign(make('span', { className: 'say' }), { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${BUBBLE}"/></svg>` }));
        if (t) b.style.setProperty('--tier', t.color);
        if (mouse && i < 10) b.prepend(make('kbd', { textContent: (i + 1) % 10 }));
        /* On release, so a long list can be scrolled with a finger. */
        b.addEventListener('click', (e) => { e.preventDefault(); if (this.wheelTouched || !e.detail) this.wheelPick(i); });
        $(q.signal ? 'says' : 'moves').append(b);
      });
      $('wheelnote').textContent = input.isTouch ? '' : input.isPad ? `Go to one with the arrows, ${CS.padName('jump', input.padId)} picks it` : `Move the mouse and click, or press a number. ${input.label('emote')} closes this.`;
      const box = $('wheel').getBoundingClientRect(), dot = $('cursor');
      this.wheelBox = box; this.wheelX = box.width / 2; this.wheelY = box.height * 0.36;
      dot.hidden = !mouse;
      if (mouse) this.wheelMove(0, 0);
    },
    /* The mouse is caught by the game, so it moves a little dot of ours instead. */
    wheelMove(dx, dy) {
      const box = $('wheel').getBoundingClientRect();
      this.wheelX = clamp(this.wheelX + dx, 4, box.width - 4); this.wheelY = clamp(this.wheelY + dy, 4, box.height - 4);
      $('cursor').style.transform = `translate(${this.wheelX}px,${this.wheelY}px)`;
      const x = box.left + this.wheelX, y = box.top + this.wheelY;
      let best = -1, low = 40;
      this.wheelButtons.forEach((b, i) => { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < low) { low = d; best = i; } });
      if (dx || dy) this.wheelMark(best);
    },
    get wheelButtons() { return [...$('wheel').querySelectorAll('button')]; },
    wheelMark(i) { this.wheelAt = i; this.wheelButtons.forEach((b, j) => b.classList.toggle('on', i === j)); const b = this.wheelButtons[i]; if (b) b.scrollIntoView({ block: 'nearest' }); },
    wheelStep(d) { const n = this.wheelButtons.length; this.wheelMark(this.wheelAt < 0 ? (d > 0 ? 0 : n - 1) : clamp(this.wheelAt + d, 0, n - 1)); },
    /* Holding the key, going to one and letting go picks it as well. */
    wheelLet() { if (this.wheelOn && this.wheelAt >= 0 && performance.now() - this.wheelSince > 260) this.wheelPick(); },
    wheelPick(i = this.wheelAt) {
      const q = this.wheelList[i];
      this.wheel(false);
      if (!q || !this.playing || !this.me) return;
      if (q.signal) { this.signal(q); return; }
      if (!this.me.alive) return;
      if (!this.me.show(q.id)) { this.hud.tip('Stand still for an emote'); return; }
      this.tally('emotes'); this.missions();
    },
    signal(q) {
      const { me, game } = this, now = performance.now();
      if (now - (this.saidAt || -9e9) < 1200) { this.hud.tip('Wait a moment'); return; }
      this.saidAt = now;
      let at = null;
      if (q.place) { const { o, d } = this.ray(), hit = game.rayWorld(o, d, 60); at = hit ? [o[0] + d[0] * hit.t, o[2] + d[2] * hit.t] : [o[0] + d[0] * 20, o[2] + d[2] * 20]; at = at.map((v) => clamp(v, -game.half, game.half)); }
      game.emit('signal', { by: me.id, name: this.name, id: q.id, at, mine: true });
    },
    on_emote({ by }) { if (this.me && by === this.me.id) this.buzz(15); },
    on_signal({ by, name, id, at, who, mine }) {
      const q = CS.SIGNALS.find((s) => s.id === id);
      if (!q) return;
      this.hud.call({ by, name: mine ? 'You' : name, text: q.name, at, who, mine });
      this.sound.play(mine ? 'tick' : 'beep', { vol: mine ? 0.4 : 0.7, rate: 1.5 });
      if (!mine) this.buzz(25);
    },
  });
})();
