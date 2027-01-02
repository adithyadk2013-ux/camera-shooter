/* Camera Shooter - emotes and quick signals while you play: the panel you pick them from, and what happens then.
   It adds to the app in main.js. The panel never stops the game.                                               */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id);
  const BUBBLE = 'M4 4h16v11.500H12.500L8 20v-4.500H4z';
  /* Two people next to each other. */
  const TWO = 'M7.500 11a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600zM16.500 11a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600zM1 20v-2.500C1 14.500 4 12.700 7.500 12.700c1.700 0 3.300.4 4.500 1.200 1.200-.8 2.800-1.200 4.500-1.200 3.500 0 6.500 1.800 6.500 4.800V20z';
  /* A spray can. */
  const CAN = 'M7 9h9a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a2 2 0 0 1 2-2zM8.500 5h6v3h-6zM10 2h3v2h-3zM15.500 2.200h2v1.600h-2zM19 1h2v1.600h-2zM19 3.600h2v1.600h-2z';
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* What you can pick, in order: the signals first, then what you do with somebody else, then your emotes. */
    /* Your sticker is in here only for fingers and controllers: on a computer it has a key. */
    get wheelList() { const { input } = this, can = input && (input.isTouch || input.isPad) && this.view && !this.view.world.real; return [...CS.SIGNALS.map((s) => ({ ...s, signal: true })), ...CS.EMOTES.filter((e) => e.duo), ...(can ? [{ id: 'spray', name: 'Spray sticker', spray: true }] : []), ...CS.emotesOf(CS.owned(this.set))]; },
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
      $('says').textContent = $('twos').textContent = $('moves').textContent = '';
      this.wheelList.forEach((q, i) => {
        const b = make('button', { textContent: q.name }), t = CS.TIERS[q.tier];
        if (q.signal) b.prepend(Object.assign(make('span', { className: 'say' }), { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${BUBBLE}"/></svg>` }));
        if (q.duo) b.prepend(Object.assign(make('span', { className: 'say' }), { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TWO}"/></svg>` }));
        if (q.spray) b.prepend(Object.assign(make('span', { className: 'say' }), { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CAN}"/></svg>` }));
        if (t) b.style.setProperty('--tier', t.color);
        if (mouse && i < 10) b.prepend(make('kbd', { textContent: (i + 1) % 10 }));
        /* On release, so a long list can be scrolled with a finger. */
        b.addEventListener('click', (e) => { e.preventDefault(); if (this.wheelTouched || !e.detail) this.wheelPick(i); });
        $(q.signal ? 'says' : q.duo || q.spray ? 'twos' : 'moves').append(b);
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
      if (q.duo) { this.duoAsk(q); return; }
      if (q.spray) { this.spray(); return; }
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
