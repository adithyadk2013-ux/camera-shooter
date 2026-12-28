/* Camera Shooter - Build your base on the screen: the Build button, what your buttons do while you build,
   the core and your metal at the top left, and how it ended.
   It adds to the app in main.js and to the screen in hud.js. The rules are in base.js, the drawing in fort.js. */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id), B = CS.BASE;
  const ICON = {
    wall: 'M2 5h20v4H2zM2 10.500h6v4H2zm7.500 0h12.500v4H9.500zM2 16h12v4H2zm13.500 0H22v4h-6.500z',
    gun: 'M3 6h9V4h3v2h8v3h-8v3h-3.200l3.700 9h-3l-2.900-7-2.900 7h-3l3.700-9H3z',
    spikes: 'M2 21L5.500 6 9 17l3-13 3 13 3.500-11L22 21z',
    aid: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The four things you can build, in the place of your weapons. */
    forgeStart() {
      if (!this.forgeReady) { this.forgeReady = true; $('gonow').addEventListener('pointerdown', (e) => { e.preventDefault(); this.hurry(); }); }
      B.parts.forEach((d, n) => {
        const b = document.createElement('button'), k = document.createElement('kbd'), c = document.createElement('span');
        b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[d.id]}"/></svg>`;
        k.textContent = n + 1; c.textContent = d.cost;
        b.dataset.part = n; b.setAttribute('aria-label', `${d.name}, ${d.cost} metal`);
        b.append(c, k);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.pointerType !== 'mouse') this.input.touchy(true); this.forgePick(n); });
        $('slots').append(b);
      });
    },
    /* Building on or off. */
    forgeTurn(on = !this.forge) {
      const { game, me } = this;
      if (on === Boolean(this.forge) || (on && (!game || !game.core || !me.alive || game.phase === 'over'))) return;
      if (on) { me.aim(false); this.strip(false); }
      this.forge = on ? { n: this.forgeLast || 0, twist: 0, at: null, wait: 0 } : null;
      this.view.forge = this.forge;
      if (on) this.forgePick(this.forge.n, true);
      this.sound.play('rack', { vol: 0.5, rate: on ? 1.2 : 0.9 });
      this.forgeHint();
      if (this.input.isTouch && this.set.spots) this.input.place();
    },
    forgePick(n, quiet) {
      const f = this.forge;
      if (!f || !B.parts[n]) return;
      f.n = this.forgeLast = n; f.at = null;
      for (const b of $('slots').querySelectorAll('[data-part]')) b.setAttribute('aria-pressed', +b.dataset.part === n);
      if (!quiet) { this.sound.play('tap', { vol: 0.5 }); this.hud.tip(`${B.parts[n].name}: ${B.parts[n].line.toLowerCase()}`, 2); }
    },
    /* On a computer the keys are always there to read. On a phone it says what the buttons do the first two times. */
    forgeHint() {
      const { game, input } = this, k = (id) => input.label(id);
      let text = '';
      if (this.forge && input.isTouch && (this.forgeTold = (this.forgeTold || 0) + 1) <= 2) text = 'The big button puts it there. The arrow turns it, the bin takes it away.';
      if (this.forge && !input.isTouch) text = `${input.isPad ? k('fire') : 'Click'}: put it there. ${k('reload')}: turn it. ${k('kit')}: take away. ${k('browse')}: next. ${k('build')}: done`;
      if (!this.forge && game && game.core && game.wave < 2) text = input.isTouch ? 'Tap the hammer to build' : `Press ${k('build')} to build`;
      clearTimeout(this.hintT);
      $('hint').textContent = text;
      if (input.isTouch && text) this.hintT = setTimeout(() => { if (this.game === game) $('hint').textContent = ''; }, 7000);
    },
    /* Every button, while you build. True if there is nothing left to do for the others. */
    actForge(name, data) {
      const f = this.forge, many = B.parts.length;
      if (name === 'build') { this.forgeTurn(); return true; }
      if (!f) return false;
      if (name === 'trigger' || name === 'tap') { this.forgeDo(name === 'tap' ? this.ray(data.x, data.y) : null); return true; }
      if (name === 'reload') { f.twist = (f.twist + 1) % 8; this.sound.play('tick', { vol: 0.6 }); return true; }
      if (name === 'kitdown') { this.forgeDrop(); return true; }
      if (name === 'browse' || name === 'wheel') { this.forgePick((f.n + (name === 'wheel' ? data : 1) + many) % many); return true; }
      if (name === 'slot') { this.forgePick(data); return true; }
      if (name === 'last') { this.forgeTurn(false); return true; }
      return name === 'scope' || name === 'kit' || name === 'pick';
    },
    forgeSay(why) {
      if (!why) return;
      this.sound.play('empty', { vol: 0.6, gap: 0.25 });
      this.hud.tip(why, 1.5);
    },
    /* Put it there, or work on what is there already. */
    forgeDo(ray) {
      const { game, me, forge: f } = this;
      if (!me.alive) return;
      const at = game.pointAt(ray || this.ray(), f.n, f.twist, f.face);
      f.wait = 0.35;
      if (at.part) {
        const w = game.workOn(at.part);
        if (!w) { this.forgeSay(at.part.core ? 'The core is in good shape' : 'It cannot get any stronger'); return; }
        this.forgeSay(game.askWork(at.part, me.id));
      } else if (at.why) this.sound.play('empty', { vol: 0.6, gap: 0.25 }); /* The reason is on the screen already. */
      else this.forgeSay(game.askBuild(f.n, at.x, at.z, at.turn, me.id));
    },
    forgeDrop() {
      const { game, forge: f } = this, at = game.pointAt(this.ray(), f.n, f.twist, f.face);
      if (!at.part || at.part.core) { this.forgeSay('Point at something you built'); return; }
      this.forgeSay(game.askDrop(at.part));
    },
    /* Once for every picture. */
    forgeStep(dt) {
      const { game, me, forge: f, input } = this;
      if (!game.core) return;
      if (f && (!me.alive || game.phase === 'over')) { this.forgeTurn(false); return; }
      if (!f) return;
      f.at = game.pointAt(this.ray(), f.n, f.twist, f.face);
      if (f.at.face !== undefined) f.face = f.at.face;
      /* Hold it, and you put down a whole row. It never spends metal on what stands there already. */
      if ((f.wait -= dt) <= 0 && input.firing && !f.at.part && !f.at.why && game.metal >= B.parts[f.n].cost) { f.wait = 0.22; this.forgeSay(game.askBuild(f.n, f.at.x, f.at.z, f.at.turn, me.id)); }
    },
    /* Ready early? Alone you do not have to wait for the next wave. */
    canHurry() { const { game } = this; return Boolean(this.playing && game && game.core && game.phase === 'rest' && game.clock > 3.6 && this.solo); },
    hurry() { if (this.canHurry()) { this.game.clock = 3.4; this.sound.play('tap', { vol: 0.7 }); } },

    /* ---------- what happens ---------- */
    baseLine() {
      const { game } = this, n = Math.max(1, Math.ceil(game.clock));
      return game.phase === 'rest' ? `Wave ${game.wave + 1} in ${n}` : `Wave ${game.wave}. ${game.left} left`;
    },
    baseWave(wave, boss) {
      this.hud.banner('Wave ' + wave, boss ? CS.BOSSES[this.game.lair].line : wave === 1 ? 'Keep them away from the core' : '');
      if (!this.forge) $('hint').textContent = '';
      if (wave >= 10) this.award('Architect');
      this.missions();
    },
    baseClear(wave) {
      this.tally('bases'); this.tally('basebest', wave); this.missions(); this.save();
      this.hud.banner('Clear', 'Time to build', 1.6);
      this.sound.play('clear', { vol: 0.8 });
      if (wave < 2) this.forgeHint();
    },
    on_built({ part, by }) { if (by === this.me.id) { this.run.built = (this.run.built || 0) + 1; this.buzz(18); } if (part.kind === 'gun' && !this.toldGun) { this.toldGun = true; this.hud.tip('It shoots by itself', 2); } },
    on_worked({ part, what, by }) { if (by !== this.me.id) return; this.buzz(18); this.hud.tip(what === 'up' ? `${B.parts[part.n].name}: level ${part.level + 1}` : 'As good as new', 1.4); },
    on_partgone({ part, how }) { if (how === 'broken' && B.parts[part.n].cost > 60) this.hud.tip(`${B.parts[part.n].name} lost`, 2); },
    on_corehit() {
      const { time } = this.game;
      if (time - (this.coreTold || -99) < 6 && time >= (this.coreTold || 0)) return;
      this.coreTold = time;
      this.hud.tip('They are at the core!', 2.2); this.sound.play('siren', { vol: 0.5, vary: 0 }); this.buzz([40, 40, 40]);
    },
    on_corefell() { this.buzz([120, 60, 200]); this.hud.tips = []; this.hud.banner('The core is gone', '', 2); },
    baseOver(paid) {
      const { game, me, run, set } = this, top = set.more.basebest || 0, held = Math.max(0, game.wave - 1), fresh = held > (run.top || 0);
      this.menu.result({
        head: fresh ? 'New best base' : `The core broke in wave ${game.wave || 1}`,
        line: fresh ? `You held out for ${held} ${held === 1 ? 'wave' : 'waves'}.` : top ? `You held out for ${held} ${held === 1 ? 'wave' : 'waves'}. Your best is ${top}.` : 'Walls first, then guns behind them.',
        facts: [['Waves held', held], ['Kills', me.kills], ['Built', run.built || 0], ['Coins', '+' + paid.toLocaleString('en')]], canShare: false,
      });
    },
  });

  /* ================= on the screen ================= */

  Object.assign(CS.Hud.prototype, {
    /* The ordinary page elements. */
    basePanel(s) {
      const { game, forge: f } = s, { core } = game;
      this.flag('hud', 'base', Boolean(core));
      this.flag('hud', 'building', Boolean(core && f));
      this.flag('hud', 'loud', Boolean(core && this.big));
      this.hide('corebar', !core);
      this.hide('build', !core);
      this.hide('gonow', !(core && s.hurry));
      if (!core) return;
      this.bar('corehp', core.hp / core.max);
      this.flag('corebar', 'weak', core.hp < core.max * 0.35 || core.flash > 0);
      this.text('metal', Math.floor(game.metal).toLocaleString('en'));
      if (!f) { if (this.shown.price) { this.shown.price = ''; this.shown.ammo = ''; } return; }
      const at = f.at || {}, w = at.part && game.workOn(at.part), d = B.parts[f.n], cost = at.part ? (w ? w.cost : 0) : d.cost;
      const word = at.part ? (!w ? (at.part.core ? 'Power core' : B.parts[at.part.n].name) : w.what === 'fix' ? 'Repair' : `Level ${at.part.level + 2}`) : d.name, key = cost + word;
      if (this.shown.price !== key) { this.shown.price = key; this.shown.ammo = ''; const [b, r] = $('ammo').children; b.textContent = cost || ''; r.textContent = word; }
      this.flag('ammo', 'low', cost > game.metal);
    },
    /* Bars over what is damaged, from where they come, and the way back to the core. */
    baseMarks(s, cx, cy, u) {
      const { me, game, view, forge: f } = s, { core } = game, aim = f && f.at && f.at.part, low = this.w > this.h ? 100 : 170;
      const bar = (p, h, v, wide) => { const at = view.place(p.x, h, p.z); if (at) this.health(p === aim ? clamp(at.x, 80 * u, this.w - 80 * u) : at.x, p === aim ? clamp(at.y, (low + 27) * u, cy - 17 * u) : at.y, wide * u, v, 1, true, v < 0.35 ? '#ff5a3c' : '#8fe0ff'); return at; };
      for (const p of game.parts) if (p === aim || (p.hp < p.max && view.t - (p.hitAt || -9) < 2.6)) { const d = Math.hypot(p.x - view.eye.x, p.z - view.eye.z); if (d < 26) bar(p, B.parts[p.n].h + 0.55, p.hp / p.max, clamp(200 / d, 24, 64)); }
      if (aim && !aim.core) { const at = view.place(aim.x, B.parts[aim.n].h + 0.55, aim.z); if (at) this.write(`${B.parts[aim.n].name}, level ${aim.level + 1}`, clamp(at.x, 80 * u, this.w - 80 * u), clamp(at.y - 9 * u, (low + 18) * u, cy - 26 * u), 14 * u, 700); }
      if (f && f.at && !f.at.part && f.at.why) this.write(f.at.why, cx, cy + 34 * u, 14 * u, 700, '#ffb3a0');
      if (!me.alive) return;
      if (game.phase === 'rest') for (const a of game.sides) { const far = Math.min(17, game.half * 0.8 || 17); this.treasure(s, { x: core.x + Math.sin(a) * far, z: core.z + Math.cos(a) * far }, cx, cy, u, 'They come from here', '#ff5a3c', '#ffc9bb', low); }
      else if (Math.hypot(core.x - me.x, core.z - me.z) > 6) this.treasure(s, core, cx, cy, u, 'Core', core.hp < core.max * 0.35 || core.flash > 0 ? '#ff5a3c' : '#5cc8ff', '#d5f1ff');
    },
  });
})();
