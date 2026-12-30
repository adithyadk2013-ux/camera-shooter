/* Camera Shooter - the practice range: every gun and gadget there is, on targets that do not hit back.
   Nothing you do here counts, so there are no coins, missions or awards. It adds to main.js and menu.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), { at } = CS;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  CS.MAPS.range = {
    name: 'Practice range', where: 'at the practice range', load: 'Putting up the targets', line: 'Try any gun you like.',
    base: 'arena', half: 16.4, start: { x: 0, z: 11.2 },
    props: [
      ...[-6.2, -3.4, 3.4, 6.2].map((x) => at('sandbags', x, 9.4, 90)),
      at('container', -9.6, 4.2, 0, { color: 'blue' }), at('container', -9.6, -3.6, 0, { color: 'green' }), at('container', 9.6, 4.2, 0, { color: 'rust' }), at('container', 9.6, -3.6, 0, { color: 'blue' }),
      at('crate', -5.6, -4.4, 8, { size: 1.2 }), at('crate', 5.4, -1.6, -12, { size: 1.2 }), at('tyres', -7, 11.6), at('crate', 7.4, 12.2, 20, { size: 1.1 }),
      at('bus', -4.4, -13.4, 88), at('wall', 7.6, -13.6, 90), at('car', -12.6, 11, 12, { color: 'rust' }), at('car', 12.8, 11.4, -20, { color: 'blue' }),
    ],
    targets: [
      { x: -2.1, z: 6 }, { x: 2.3, z: 3.2 }, { x: -3.4, z: -0.8 }, { x: 0.9, z: -4.8 },
      { x: 3.6, z: -9.6 }, { x: -5.4, z: -10.2 }, { x: 0, z: -7.2, go: 4.6, pace: 0.75 }, { x: 5.4, z: -1.6, y: 1.2 },
    ],
  };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Nothing counts here, and not while you try out a map you are building. */
    get training() { return Boolean(!this.idle && this.opt && (this.opt.mode === 'range' || this.opt.testing)); },
    /* id: what you want to try. */
    async practise(id) {
      const w = CS.WEAPONS[id];
      this.menu.trail = [];
      await this.start({ mode: 'range', world: 'range', level: 1, trying: w ? id : this.set.loadout.primary });
    },
    /* Everything is in your hands, with bullets that never run out. */
    rangeKit(me, id) {
      const w = CS.WEAPONS[id], tube = CS.WEAPONS.rocket;
      me.guns[3] = { id: 'rocket', def: tube, mag: tube.mag, spare: Infinity };
      for (const k in me.bag) me.bag[k].spare = Infinity;
      if (w && w.slot !== 'utility') me.swap(id);
      this.tried = { list: [], id: '', last: 0 };
      this.hud.tip('Every gun is here. Nothing counts.', 3);
    },
    rangeStep() {
      const { me } = this, now = this.game.time, t = this.tried, gun = me.gun, w = gun.def, fact = [];
      me.kit.count = me.kit.def.max || me.kit.count;
      t.list = t.list.filter(([at]) => now - at < 3);
      const key = gun.id + this.set.coins, sum = t.list.reduce((s, q) => s + q[1], 0), first = t.list.length ? t.list[0][0] : now;
      if (t.id !== key) {
        t.id = key; t.last = 0;
        const save = this.progress(), mine = !CS.locked(gun.id) || CS.openGuns(save).includes(gun.id), good = CS.good(gun.id);
        $('triedname').textContent = w.name;
        const each = w.pellets ? `${w.pellets} \u00d7 ${Math.round(w.dmg)}` : Math.round(w.dmg), quick = w.rate ? Math.round((10 * (w.burst ? w.burst[0] || w.burst : 1)) / w.rate) / 10 : 0;
        if (w.comes) fact.push(['Damage', `${each} + ${each}`], ['Flies', w.comes + ' m']);
        else fact.push(['Damage', each], ...(w.reach ? [] : [['Bullets', w.mag || 1]]), [w.reach ? 'Swings a second' : 'Shots a second', quick]);
        $('triedfacts').replaceChildren(...fact.map(([k, v]) => make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: String(v) }))));
        $('triedget').textContent = gun.id === 'rocket' ? 'Found twice in every run of waves' : mine ? 'Yours' : good ? `${CS.offerOf(good).price.toLocaleString('en')} coins in the shop` : gun.id === 'arx' ? 'For 500,000 kills' : 'Unlocked with missions';
      }
      const text = sum ? `${Math.round(sum / Math.max(1, Math.min(3, now - first + 0.4)))} damage a second` : t.last ? `Last hit: ${Math.round(t.last)}` : 'Shoot a target';
      if (this.triedText !== text && (!sum || now > (this.triedAt || 0) || !this.triedText)) { this.triedText = text; this.triedAt = now + 0.25; $('triednow').textContent = text; }
    },
    on_hurt({ dmg, info }) { if (this.game.mode === 'range' && info.by === this.me.id) { this.tried.list.push([this.game.time, dmg]); this.tried.last = dmg; } },
  });
})();
