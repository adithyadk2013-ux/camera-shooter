/* Camera Shooter - two more ways to get a gift. Gift codes: a super admin makes one, and every account that types it
   gets what is in it once. Presents between friends: you pay with your own coins, and your friend unwraps it.
   The database only lets you take what is really there for you (online/database.rules.json).
   It works with gifts.js and adds to main.js, menu.js, account.js and staff.js.                                    */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, DAY = 864e5, MOST = 5;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const OLD = 'This part needs the newest rules in Firebase first.', PROBLEM = 'That did not work. Check your internet and try again.';
  CS.readGiftCode = (text) => { const s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length >= 4 && s.length <= 12 ? s : ''; };

  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* Resolves to '' when the gift is on its way, or to why not. */
    async takeCode(text) {
      const code = CS.readGiftCode(text), { key } = this;
      if (!key) return 'Log in first. A gift belongs to an account.';
      if (!code) return 'A gift code has 4 to 12 letters and numbers.';
      if (!this.uid) return PROBLEM;
      try {
        const [q, mine] = await Promise.all([this.ask('codes/' + code), this.ask('gifts/' + key)]);
        if (!q) return 'There is no code like that. Check the letters.';
        if (!(q.u > Date.now())) return 'That code is over.';
        const had = mine || {}, body = {};
        if (Object.values(had).some((g) => g && g.k === code)) return 'You used that code already.';
        for (const [k, v] of Object.entries(q.g || {})) if (!had[k]) body[k] = { by: key, k: code, t: NOW, ...(k.startsWith('c-') ? { n: v } : {}) };
        if (!Object.keys(body).length) return 'You have everything in that gift already.';
        await this.ask('gifts/' + key, { method: 'PATCH', body });
        await this.gifts();
        return '';
      } catch (e) { console.warn(e); return CS.refused(e) ? 'Gift codes are not switched on yet.' : PROBLEM; }
    },
    /* Presents from friends: open them all. What you have already turns into its price in coins. */
    async openParcels() {
      const { key, uid, app } = this;
      if (!uid || this.noParcels > performance.now()) return;
      let all;
      try { all = (await this.ask('parcels/' + key)) || {}; } catch (e) { if (e.status) this.noParcels = performance.now() + 600000; return; }
      let some = false;
      for (const [from, q] of Object.entries(all)) {
        const id = q && CS.giftId(String(q.g));
        /* From a newer app: it waits until this one is new as well. */
        if (!id || !CS.good(id) || this.key !== key) continue;
        const save = app.progress(), had = CS.owned(save).includes(id) || CS.openGuns(save).includes(id);
        try {
          if (had) {
            await this.ask(`parcels/${key}/${from}`, { method: 'DELETE' });
            app.set.more.bonus = (app.set.more.bonus || 0) + CS.good(id).price;
            app.save();
            app.menu.toast(`${q.n} gave you ${CS.giftName(id)}. You have it already, so you get ${CS.good(id).price.toLocaleString('en')} coins.`);
            if (app.menu.at === 'home') app.menu.home();
          } else { await this.ask('', { method: 'PATCH', body: { [`gifts/${key}/${q.g}`]: { by: key, f: from, t: NOW }, [`parcels/${key}/${from}`]: null } }); some = true; }
        } catch (e) { console.warn(e); }
      }
      if (some) await this.gifts(true);
    },
  });

  (CS.ADDONS = CS.ADDONS || []).push({
    get treatsLeft() { const q = CS.store.json('cs2treat:' + this.account.key, null); return q && q.d === CS.today() ? Math.max(0, MOST - q.n) : MOST; },
    /* The parcel first, and only when it is really there the coins go. */
    async treat(k, id) {
      const { account: a, set } = this, g = CS.good(id), { price, open } = CS.offerOf(g);
      if (!open) return 'That is not on sale today.';
      if (this.coins < price) return `You need ${(price - this.coins).toLocaleString('en')} more coins.`;
      if (!this.treatsLeft) return `You can give ${MOST} presents a day. Come back tomorrow.`;
      try {
        if (await a.ask(`parcels/${k}/${a.key}`)) return 'Your last present is still waiting for them. When they have opened it, you can give the next one.';
        await a.ask(`parcels/${k}/${a.key}`, { method: 'PUT', body: { n: a.name, g: CS.giftKey(id), t: NOW } });
      } catch (e) { console.warn(e); return CS.refused(e) ? (await a.ask('codes/NONE').then(() => 'You can only give presents to friends who said yes.', () => 'Presents are not switched on yet.')) : PROBLEM; }
      set.more.gave = (set.more.gave || 0) + price;
      set.more.treats = (set.more.treats || 0) + 1;
      CS.store.set('cs2treat:' + a.key, JSON.stringify({ d: CS.today(), n: MOST - this.treatsLeft + 1 }));
      this.save();
      this.sound.play('coin', { vol: 1 });
      return '';
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    codeStart() {
      const { app } = this;
      $('codeform').addEventListener('submit', async (e) => {
        e.preventDefault(); app.sound.wake(); this.tap();
        const go = $('codego'), note = $('codenote');
        go.disabled = true; note.textContent = '';
        const bad = await app.account.takeCode($('giftcode').value);
        go.disabled = false;
        note.textContent = bad || 'It is yours. Have a look on the first screen.';
        if (!bad) { $('giftcode').value = ''; this.toast('A gift for you'); if (this.at === 'shop') this.shop(); }
      });
      this.treatKind = 'emote';
      this.choice($('treatkinds'), () => this.treatKind, (v) => { this.treatKind = v; this.treats(); });
    },
    treatOpen(k, name) { this.treatTo = { k, name }; this.treatPick = ''; $('treatnote').textContent = ''; this.open('treat'); },
    treats() {
      const { app } = this, { k, name } = this.treatTo, box = $('treatlist');
      this.treatFor = name;
      const purse = make('span', { className: 'cash' }); purse.append(CS.coinIcon(), app.coins.toLocaleString('en')); $('treatcoins').replaceChildren(purse);
      const list = CS.GOODS.filter((g) => (CS.WEAPONS[g.id] ? 'gun' : g.kind) === this.treatKind && CS.offerOf(g).open);
      box.replaceChildren(...list.map((g) => {
        const { price } = CS.offerOf(g), short = price > app.coins, sure = this.treatPick === g.id, b = make('button', { type: 'button', className: sure ? 'main' : '', disabled: short }), cost = make('small', { className: 'cash' });
        cost.append(CS.coinIcon(), price.toLocaleString('en'));
        b.append(this.giftArt({ id: g.id }), make('span', { textContent: sure ? 'Tap again to give' : CS.goodName(g) }), cost);
        b.setAttribute('aria-label', `${sure ? 'Tap again to give ' : ''}${CS.goodName(g)}, ${price} coins`);
        b.addEventListener('click', async () => {
          app.sound.wake(); this.tap();
          if (!sure) { this.treatPick = g.id; this.treats(); return; }
          this.treatPick = '';
          if (this.treatBusy) return;
          this.treatBusy = true; $('treatnote').textContent = 'Sending';
          const bad = await app.treat(k, g.id);
          this.treatBusy = false;
          $('treatnote').textContent = bad || `Done. ${name} finds ${CS.giftName(g.id)} in the game within a minute.`;
          this.treats();
        });
        return b;
      }));
      $('treatleft').textContent = `For ${this.treatFor}. You pay with your coins. ${app.treatsLeft} of ${MOST} presents left today.`;
    },
  });

  /* ---------- making codes, and prizes: the same basket as gifts to players ---------- */
  const WHAT = [['players', 'Players'], ['code', 'A gift code'], ['cup', 'A tournament']];
  const SPANS = { code: [['1 day', DAY], ['1 week', 7 * DAY], ['1 month', 30 * DAY]], cup: [['1 hour', 36e5], ['3 hours', 108e5], ['1 day', DAY], ['3 days', 3 * DAY], ['1 week', 7 * DAY]] };
  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    aimStart(menu) {
      const { app } = this;
      this.aim = 'players'; this.span = { code: 1, cup: 2 }; this.cupMap = CS.PLACES[0];
      $('giveto').append(...WHAT.map(([v, text]) => { const b = make('button', { type: 'button', textContent: text }); b.dataset.v = v; b.setAttribute('role', 'radio'); return b; }));
      menu.choice($('giveto'), () => this.aim, (v) => { this.aim = v; this.armory(); this.aims(); });
      $('codeword').addEventListener('input', () => { const box = $('codeword'), s = box.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); if (box.value !== s) box.value = s; this.button(); });
      $('cupname').addEventListener('input', () => this.button());
      $('cupmap').append(...CS.PLACES.map((id) => make('option', { value: id, textContent: CS.MAPS[id].name })));
      $('cupmap').addEventListener('change', () => { this.cupMap = $('cupmap').value; });
      const go = (id, aim) => $(id).addEventListener('click', () => { app.sound.wake(); menu.tap(); this.aim = aim; menu.open('admin'); });
      go('newcode', 'code'); go('newcup', 'cup');
    },
    aims() {
      if (!this.lavish) this.aim = 'players';
      const { aim } = this, spans = SPANS[aim];
      $('giveto').hidden = !this.lavish; $('giveto').redraw();
      $('whobox').hidden = aim !== 'players'; $('codebox').hidden = aim !== 'code'; $('cupbox').hidden = aim !== 'cup'; $('spanbox').hidden = !spans;
      $('bundlename').hidden = aim !== 'players';
      if (spans) $('spanpick').replaceChildren(...spans.map(([text], i) => { const b = make('button', { type: 'button', textContent: text }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', this.span[aim] === i); b.addEventListener('click', () => { this.app.menu.tap(); this.span[aim] = i; this.aims(); }); return b; }));
      $('givenote').textContent = '';
      this.given(); this.button();
    },
    /* Everything in the basket, the way the database wants it. */
    prizeOf() { return { ...Object.fromEntries([...this.guns].map((id) => [CS.giftKey(id), true])), ...(this.purse ? { [CS.newCoins()]: this.purse } : {}) }; },
    aimLabel(n) {
      const code = $('codeword').value, cup = $('cupname').value.trim(), ready = this.aim === 'code' ? code.length >= 4 : cup.length > 0;
      return { ready: Boolean(n && ready), text: !n ? 'Choose what is in it' : this.aim === 'code' ? (ready ? `Make the code ${code}` : 'Type a code, 4 letters or more') : ready ? 'Start the tournament' : 'Type a name for it' };
    },
    async giveAim() {
      const { account: a, app, aim } = this, note = $('givenote'), g = this.prizeOf(), u = Date.now() + SPANS[aim][this.span[aim]][1], by = a.key;
      this.busy = true; this.button();
      try {
        if (aim === 'code') {
          const code = $('codeword').value;
          if (await a.ask('codes/' + code)) { note.textContent = 'There is a code like that already.'; return; }
          await a.ask('codes/' + code, { method: 'PUT', body: { g, u, by, t: NOW } });
          note.textContent = `Done. Whoever types ${code} in the shop gets it, once.`;
          $('codeword').value = '';
        } else {
          await a.ask('cups/' + CS.newId(6), { method: 'PUT', body: { n: $('cupname').value.trim().slice(0, 24), w: this.cupMap, a: NOW, u, g, t: NOW } });
          note.textContent = 'It is on. Everybody sees it on the first screen within five minutes.';
          $('cupname').value = '';
          app.lookNews();
        }
        this.emptied(); this.armory();
      } catch (e) { if (CS.refused(e) && await a.ask('gifts').then(() => true, () => false)) note.textContent = OLD; else await this.fail(e, note); } finally { this.busy = false; this.button(); }
    },
    async codeBox() {
      const note = $('codesnote'), { account: a, app } = this;
      let all;
      try { all = (await a.ask('codes')) || {}; } catch (e) { $('coderows').textContent = ''; $('newcode').disabled = CS.refused(e); note.textContent = CS.refused(e) ? OLD : 'Could not load the codes.'; return; }
      $('newcode').disabled = false; note.textContent = '';
      $('coderows').replaceChildren(...Object.entries(all).sort((x, y) => (y[1].t || 0) - (x[1].t || 0)).map(([code, q]) => {
        const on = q.u > Date.now(), b = make('button', { type: 'button', textContent: 'Delete' });
        b.setAttribute('aria-label', `Delete the code ${code}`);
        b.addEventListener('click', () => { app.sound.wake(); app.menu.tap(); app.menu.sureOf(b, 'Sure?', async () => { b.disabled = true; try { await a.ask('codes/' + code, { method: 'DELETE' }); this.codeBox(); } catch (e) { b.disabled = false; this.fail(e, note); } }); });
        return make('li', { className: on ? 'on' : 'out' }, make('b', { textContent: code }), make('span', { textContent: `${CS.giftLine(CS.readPrize(q.g))}. ${on ? CS.leftOf(q.u) + ' left' : 'Over'}` }), b);
      }));
    },
  });
})();
