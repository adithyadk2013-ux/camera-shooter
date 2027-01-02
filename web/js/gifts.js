/* Camera Shooter - gifts. A super admin can give players anything there is: guns, blades, gadgets, upgrades, emotes,
   jackets, paint, gear and coins, one by one or many at once in a bundle with a name. Other admins give guns only.
   The rarest things in the game (CS.CROWN) are for the owner alone to give, and only to players, never in a code.
   Firebase checks who may give what (online/database.rules.json). Works with staff.js, progress.js, main.js and menu.js. */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`, refused = (e) => e.status === 401 || e.status === 403;
  const tidy = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const isGun = (id) => Boolean(CS.WEAPONS[id]);
  const MOST = 1000000, DAY = 86400000;

  /* What there is to give, by kind. The ids are those of progress.js; u- is every upgrade for one gun. */
  const slot = (names) => CS.WEAPON_IDS.filter((id) => CS.locked(id) && !CS.WEAPONS[id].hidden && names.includes(CS.WEAPONS[id].slot));
  const goods = (kind) => CS.GOODS.filter((g) => g.kind === kind && !g.owner && !isGun(g.id)).map((g) => g.id);
  const KINDS = [
    ['bundle', 'Bundles', []], ['gun', 'Guns', slot(['primary', 'secondary'])], ['blade', 'Blades', slot(['melee'])], ['gadget', 'Gadgets', slot(['utility'])],
    ['part', 'Upgrades', CS.TUNED.map((id) => 'u-' + id)], ['emote', 'Emotes', goods('emote')], ['win', 'Win effects', goods('win')], ['jacket', 'Jackets', goods('jacket')], ['suit', 'Outfits', goods('suit')], ['hat', 'Hats', goods('hat')], ['pack', 'Backpacks', goods('pack')], ['charm', 'Charms', goods('charm')], ['step', 'Footprints', goods('step')], ['spray', 'Stickers', goods('spray')], ['owner', 'Rarest', []], ['paint', 'Paint', goods('paint')], ['edge', 'Blade paint', goods('edge')], ['gear', 'Gear', goods('gear')], ['coins', 'Coins', []],
  ];
  const GUNS = slot(['primary', 'secondary', 'melee', 'utility']), ALL = KINDS.flatMap((k) => k[2]), ANY = [...ALL, ...CS.CROWN], rarest = (id) => CS.CROWN.includes(id), called = (key) => (key === CS.OWNER.toLowerCase() ? CS.OWNER : key);
  KINDS.find(([k]) => k === 'owner')[2] = CS.CROWN;
  /* Ready to give. Choosing one puts all of it in the gift, and then you can still change it. */
  CS.BUNDLES = [
    { name: 'Starter pack', things: ['uzi', 'bat', 'vest', 'j-camo', 'e-cheer'], coins: 1000 },
    { name: 'Party pack', things: ['e-groove', 'e-robot', 'e-flip', 'e-cheer', 'j-neon'], coins: 0 },
    { name: 'Dance pack', things: ['e-rat', 'e-floss', 'e-kicks', 'e-groove', 'e-moonwalk'], coins: 0 },
    { name: 'Zombie hunter', things: ['minigun', 'axe', 'firebomb', 'belt', 'pouch'], coins: 0 },
    { name: 'Space pack', things: ['raygun', 'saber', 'j-space', 'p-galaxy', 'e-moonwalk'], coins: 0 },
    { name: 'Golden pack', things: ['gold', 'u-gold', 'p-gold', 'j-gold'], coins: 5000 },
    { name: 'Everything', things: ALL, coins: 0 },
  ];
  CS.giftName = (id) => (id.startsWith('u-') ? `${CS.WEAPONS[id.slice(2)].name} upgrades` : CS.good(id) && !isGun(id) ? CS.good(id).name + ({ paint: ' paint', emote: ' emote', win: ' win effect', edge: ' blade paint', suit: ' outfit', pack: ' backpack', charm: ' charm', step: ' footprints', spray: ' sticker' }[CS.good(id).kind] || '') : CS.WEAPONS[id].name);
  /* In the database gear has a g- before its name, so that nothing but a gun looks like one. Coins have a number of their own. */
  const keyOf = (id) => (CS.good(id) && CS.good(id).kind === 'gear' ? 'g-' + id : id);
  const idOf = (key) => { const id = key.startsWith('g-') ? key.slice(2) : key; return ANY.includes(id) && keyOf(id) === key ? id : ''; };
  const newCoins = () => 'c-' + CS.newId(6);
  CS.giftKey = keyOf; CS.giftId = idOf; CS.newCoins = newCoins;
  /* What a code or a tournament has in it: { key: true, or a number of coins }. */
  CS.readPrize = (all) => Object.entries(all && typeof all === 'object' ? all : {}).flatMap(([key, v]) => { const id = rarest(key) ? '' : idOf(key), coins = /^c-[a-z0-9]{6}$/.test(key) && Number.isInteger(v) && v > 0 ? Math.min(v, MOST) : 0; return id || coins ? [{ id, coins }] : []; }).sort((x, y) => (x.coins ? 1 : 0) - (y.coins ? 1 : 0));
  /* Everything somebody was given, as a list: { key, id or coins, by, name, t }. What an app does not know it leaves alone. */
  CS.readGifts = (all) => Object.entries(all && typeof all === 'object' ? all : {}).flatMap(([key, q]) => {
    if (!q || typeof q !== 'object') return [];
    const id = idOf(key), coins = /^c-[a-z0-9]{6}$/.test(key) && Number.isInteger(q.n) && q.n > 0 ? Math.min(q.n, MOST) : 0;
    /* Not from an admin: k is a gift code, f a friend, c a tournament. */
    const via = q.k ? `Gift code ${tidy(q.k)}` : q.f ? `From ${tidy(q.f)}` : q.c ? 'You won the tournament!' : '';
    return id || coins ? [{ key, id, coins, by: String(q.by || '').slice(0, 12), name: tidy(q.b) || via, via, t: +q.t || 0 }] : [];
  });
  /* What was given at the same moment belongs together. */
  CS.giftBags = (list) => {
    const bags = new Map();
    for (const q of list) { const k = [q.who || '', q.by, q.t, q.name].join('|'); if (!bags.has(k)) bags.set(k, { who: q.who, by: q.by, name: q.name, t: q.t, items: [] }); bags.get(k).items.push(q); }
    for (const b of bags.values()) b.items.sort((x, y) => (x.coins ? 1 : 0) - (y.coins ? 1 : 0) || ANY.indexOf(x.id) - ANY.indexOf(y.id));
    return [...bags.values()].sort((x, y) => y.t - x.t);
  };
  const nameOf = (q) => (q.coins ? `${q.coins.toLocaleString('en')} coins` : CS.giftName(q.id));
  const listOf = (items, most = 3) => { const n = items.map(nameOf); return n.length === 1 ? n[0] : n.length <= most + 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : `${n.slice(0, most).join(', ')} and ${n.length - most} more`; };
  CS.giftLine = listOf;

  /* ================= getting them ================= */

  (CS.ADDONS = CS.ADDONS || []).push({
    /* What the admins gave this account. Whatever is taken back is gone from the next game on. */
    gifts(all, owner = false) {
      const { set, me } = this, { key } = this.account, list = CS.readGifts(all), was = set.given || [], before = this.progress();
      const given = [...CS.GIFTS.filter((id) => list.some((q) => q.id === id)), ...CS.CROWN.filter((id) => owner || list.some((q) => q.id === id))], present = list.reduce((s, q) => s + q.coins, 0);
      /* New: since the last time this phone looked. On a new phone only what came in the last days. */
      const at = 'cs2seen:' + key, seen = +CS.store.get(at) || Date.now() - 3 * DAY, last = list.reduce((s, q) => Math.max(s, q.t), 0);
      if (last > seen) CS.store.set(at, String(last));
      if (given.length !== was.length || given.some((id) => !was.includes(id)) || present !== (set.present || 0)) { this.account.noCard = ''; this.wearing({ ...before, given, present }); this.save(); }
      const had = [...CS.openGuns(before), ...CS.owned(before)], news = list.filter((q) => q.t > seen && (q.coins || !had.includes(q.id)));
      if (owner && CS.CROWN.some((id) => !had.includes(id))) news.push(...CS.CROWN.map((id) => ({ key: id, id, coins: 0, by: key, name: 'Glow in the dark, only for you', via: '', t: 1 })));
      if (!news.length) return;
      this.bags = [...(this.bagsOf === key ? this.bags : []), ...CS.giftBags(news).reverse()]; this.bagsOf = key;
      if (this.idle || !me) { this.sound.play('award', { vol: 1 }); this.menu.unwrap(); return; }
      if (!this.ended) { news.filter((q) => isGun(q.id) && (this.opt.mode === 'survival' || CS.WEAPONS[q.id].slot !== 'utility')).forEach((q) => me.own(q.id)); this.hands(); }
      const bag = this.bags[this.bags.length - 1];
      this.hud.banner(bag.name || (bag.items.length > 1 ? 'A gift bundle' : nameOf(bag.items[0])), `${bag.by && bag.by !== key ? 'A gift from ' + called(bag.by) : 'A gift'}, yours to keep`, 4.5);
      this.sound.play('award', { vol: 1 });
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    presentStart() { $('presentok').addEventListener('click', () => { const { app } = this; app.sound.wake(); this.tap(); app.bags.shift(); $('present').hidden = true; this.unwrap(); }); },
    /* The next gift, when you are on the first screen and nothing else is going on. */
    unwrap() {
      const { app } = this, bag = app.bagsOf === app.account.key ? (app.bags || [])[0] : null, box = $('present');
      if (!bag || !app.idle || this.at !== 'home' || !app.pics) { box.hidden = true; return; }
      if (!box.hidden) return;
      const mine = !bag.by || bag.by === app.account.key, n = bag.items.length;
      $('presentname').textContent = bag.name || (n > 1 ? 'A gift bundle for you' : 'A gift for you');
      $('presentby').textContent = `${mine ? 'It is' : `From ${called(bag.by)}. ${n > 1 ? 'They are' : 'It is'}`} yours already.`.replace('It is yours', n > 1 && mine ? 'They are yours' : 'It is yours') + (!mine && bag.items.some((q) => rarest(q.id)) ? ` Nothing in the game is rarer. Only ${CS.OWNER} can give it.` : '');
      $('presentlist').replaceChildren(...bag.items.slice(0, 11).map((q) => this.giftTile(q)), ...(n > 11 ? [make('li', { className: 'rest' }, make('b', { textContent: `+${n - 11}` }), make('span', { textContent: 'more' }))] : []));
      $('presentlist').className = n > 2 ? 'three' : '';
      box.hidden = false;
      $('presentok').focus({ preventScroll: true });
    },
    giftTile(q) { return make('li', { className: rarest(q.id) ? 'rarest' : '' }, this.giftArt(q), make('span', { textContent: nameOf(q) })); },
    /* A picture of anything there is to give. */
    giftArt({ id, coins }) {
      const { app } = this, g = CS.good(id);
      if (coins) return make('i', {}, CS.coinIcon());
      if (g && g.kind === 'gear') return make('i', {}, CS.gearIcon(id));
      if (id.startsWith('u-')) { const gun = id.slice(2); if (!app.pics[id]) { app.pics[id] = CS.takePictures(app.renderer, [gun], '', { [gun]: CS.allParts(gun) })[gun]; app.fit(); } return make('img', { src: app.pics[id], alt: '' }); }
      return make('img', { src: isGun(id) ? app.pics[id] : this.picture(g), alt: '', className: !isGun(id) && g.kind !== 'paint' ? (g.emote === 'pushups' ? 'body low' : 'body') : '' });
    },
  });

  /* ================= giving them ================= */

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    /* Super admins give anything, the other admins guns. */
    get lavish() { return Boolean(this.rank.kind) && this.rank.key === this.account.key; },
    giftStart(menu) {
      const { app } = this;
      this.aimStart(menu);
      $('givekinds').append(...KINDS.map(([v, text]) => { const b = make('button', { type: 'button', textContent: text }); b.dataset.v = v; b.setAttribute('role', 'radio'); return b; }));
      menu.choice($('givekinds'), () => this.kind, (v) => { this.kind = v; this.armory(); });
      $('bundlename').addEventListener('input', () => { this.title = tidy($('bundlename').value); this.button(); });
      $('coinsum').addEventListener('input', () => { this.purse = Math.min(MOST, Math.max(0, Math.floor(+$('coinsum').value) || 0)); this.basket(); });
      $('coinpick').append(...[100, 500, 1000, 5000, 10000, 50000].map((n) => { const b = make('button', { type: 'button', textContent: n.toLocaleString('en') }); b.addEventListener('click', () => { app.sound.wake(); app.menu.tap(); this.purse = n; $('coinsum').value = n; this.basket(); }); return b; }));
    },
    /* The owner has one more shelf: the rarest things. They go to players only. */
    get crowned() { return this.lavish && this.account.crown === true && (this.aim || 'players') === 'players'; },
    /* Nothing chosen. */
    emptied() { this.guns = new Set(); this.purse = 0; this.title = ''; },
    armory() {
      const { app } = this, { menu } = app, rich = this.lavish, box = $('gunlist');
      if (!KINDS.some(([k]) => k === this.kind) || (this.kind === 'owner' && !this.crowned)) this.kind = 'bundle';
      if (!this.crowned) for (const id of CS.CROWN) this.guns.delete(id);
      [...$('givekinds').children].find((b) => b.dataset.v === 'owner').hidden = !this.crowned;
      const kind = rich ? this.kind : 'gun', list = rich ? KINDS.find(([k]) => k === kind)[2] : GUNS;
      $('givewhat').textContent = rich ? 'What is in the gift?' : 'Which guns?';
      $('givekinds').hidden = !rich; $('givekinds').redraw();
      $('coinbox').hidden = kind !== 'coins'; box.hidden = kind === 'coins';
      if ($('coinsum').value !== String(this.purse || '')) $('coinsum').value = this.purse || '';
      const tile = (art, name, on, tap, more = '') => { const b = make('button', { type: 'button' }, art, make('span', { textContent: name }), ...(more ? [make('small', { textContent: more })] : [])); if (on !== null) b.setAttribute('aria-pressed', on); b.addEventListener('click', () => { app.sound.wake(); menu.tap(); tap(b); }); return b; };
      box.classList.toggle('bundles', kind === 'bundle');
      if (kind === 'bundle') {
        box.replaceChildren(...CS.BUNDLES.map((q) => tile(make('em', {}, ...q.things.filter((id, i, a) => (a.length > 20 ? ['arx', 'saber', 'j-space', 'e-float'].includes(id) : i < 4)).map((id) => menu.giftArt({ id }))), q.name, null, () => { this.guns = new Set(q.things); this.purse = q.coins; this.title = q.name; this.basket(); $('basket').scrollIntoView({ block: 'nearest' }); }, many(q.things.length, 'thing') + (q.coins ? ` and ${q.coins.toLocaleString('en')} coins` : ''))));
      } else box.replaceChildren(...list.map((id) => tile(menu.giftArt({ id }), CS.giftName(id).replace(/ (emote|paint|upgrades|jacket|outfit|backpack|win effect)$/, ''), this.guns.has(id), (b) => { if (this.guns.has(id)) this.guns.delete(id); else this.guns.add(id); b.setAttribute('aria-pressed', this.guns.has(id)); this.basket(); })));
      this.basket();
    },
    /* What is in the gift so far. A tap takes something out again. */
    basket() {
      const n = this.guns.size + (this.purse ? 1 : 0); if (n && !this.busy) $('givenote').textContent = '';
      const out = (fn) => () => { this.app.menu.tap(); fn(); this.armory(); };
      $('basket').hidden = !this.lavish || !n;
      const chip = (text, fn) => { const b = make('button', { type: 'button', textContent: text }); b.setAttribute('aria-label', `Take ${text} out of the gift`); b.addEventListener('click', out(fn)); return b; };
      const ids = ANY.filter((id) => this.guns.has(id)), few = ids.slice(0, 14);
      $('basketlist').replaceChildren(...few.map((id) => chip(CS.giftName(id), () => this.guns.delete(id))), ...(ids.length > few.length ? [make('span', { textContent: `and ${ids.length - few.length} more` })] : []), ...(this.purse ? [chip(`${this.purse.toLocaleString('en')} coins`, () => { this.purse = 0; })] : []), ...(n > 1 ? [Object.assign(chip('Empty it', () => this.emptied()), { className: 'none' })] : []));
      if ($('bundlename').value !== this.title && document.activeElement !== $('bundlename')) $('bundlename').value = this.title;
      this.button();
    },
    button() {
      const p = this.picked.size, n = this.guns.size + (this.purse ? 1 : 0), go = $('give'), rich = this.lavish, one = [...this.guns][0];
      if (rich && this.aim !== 'players') { const q = this.aimLabel(n); go.disabled = !q.ready || Boolean(this.busy); go.textContent = q.text; return; }
      const what = rich && this.title && n > 1 ? this.title : n > 1 ? many(n, rich ? 'thing' : 'gun') : this.purse ? `${this.purse.toLocaleString('en')} coins` : one ? CS.giftName(one) : '';
      go.disabled = !p || !n || Boolean(this.busy);
      go.textContent = !p ? 'Choose a player' : !n ? (rich ? 'Choose a gift' : 'Choose a gun') : `Give ${rich && this.title && n > 1 ? `\u201c${what}\u201d` : what} to ${p === 1 ? this.nameOf([...this.picked][0]) : many(p, 'player')}`;
    },
    async give() {
      if (this.lavish && this.aim !== 'players') { await this.giveAim(); return; }
      const { account: a } = this, note = $('givenote'), all = {}, by = a.key, rich = this.lavish, things = [...this.guns].filter((id) => rich || isGun(id));
      const more = rich && this.title && things.length + (this.purse ? 1 : 0) > 1 ? { b: this.title } : {};
      for (const k of this.picked) {
        for (const id of things) if (!(this.gifts[k] || {})[keyOf(id)]) all[`${k}/${keyOf(id)}`] = { by, t: NOW, ...more };
        if (rich && this.purse) all[`${k}/${newCoins()}`] = { by, t: NOW, n: this.purse, ...more };
      }
      if (!Object.keys(all).length) { note.textContent = 'They have that already.'; return; }
      this.busy = true; this.button();
      try {
        await a.ask('gifts', { method: 'PATCH', body: all });
        const t = Date.now();
        for (const [at, q] of Object.entries(all)) { const [k, key] = at.split('/'); this.gifts[k] = { ...this.gifts[k], [key]: { ...q, t } }; }
        note.textContent = `Done. ${this.picked.size === 1 ? this.nameOf([...this.picked][0]) + ' gets it' : 'They get it'} within a minute, or the next time they open the game.`;
        this.picked.clear(); this.emptied(); $('bundlename').value = '';
        this.armory(); this.names(); this.given();
        if (Object.keys(all).some((at) => at.startsWith(by + '/'))) a.gifts();
      } catch (e) {
        /* Guns were there before the rest: rules from before 2.7.1 take nothing else. */
        const old = refused(e) && rich && Object.entries(all).some(([at, q]) => q.b || q.n || at.includes('-')) && await a.ask('gifts').then(() => true, () => false);
        if (old) note.textContent = 'Only guns work so far. For everything else Firebase needs the newest rules.'; else await this.fail(e, note);
      } finally { this.busy = false; this.button(); }
    },
    /* What was given so far, with a way back. A bundle goes back as a whole. */
    given() {
      const list = Object.entries(this.gifts).flatMap(([who, on]) => CS.readGifts(on).filter((q) => !q.via && (this.lavish || isGun(q.id)) && (!rarest(q.id) || this.account.crown)).map((q) => ({ ...q, who }))), bags = CS.giftBags(list);
      $('giftlist').replaceChildren(...bags.slice(0, 200).map(({ who, by, name, items }) => {
        const b = make('button', { type: 'button', textContent: 'Take back' }), what = listOf(items);
        b.setAttribute('aria-label', `Take ${name || what} back from ${this.nameOf(who)}`);
        b.addEventListener('click', async () => {
          this.app.menu.tap(); b.disabled = true;
          try {
            await this.account.ask('gifts', { method: 'PATCH', body: Object.fromEntries(items.map((q) => [`${who}/${q.key}`, null])) });
            for (const q of items) delete this.gifts[who][q.key];
            this.given(); if (who === this.account.key) this.account.gifts();
          } catch (e) { b.disabled = false; this.fail(e, $('givenote')); }
        });
        return make('li', {}, make('b', { textContent: this.nameOf(who) }), make('span', { textContent: `${name ? name + ': ' : ''}${what}, from ${this.nameOf(by)}` }), b);
      }));
      $('gifthead').hidden = !bags.length || (this.aim || 'players') !== 'players';
    },
  });
})();
