/* Camera Shooter - a page for any player you tap in a list: they stand there in what they wear, with the gun they like best, and you
   see their score, their clan and how good they are with it. You can ask to be friends there, and report them.
   Everybody's own phone tells the others what to show: cards/<name> in the database. Without it you still see the score and the clan.
   Reports have fixed reasons, so nobody can write to anybody, and only super admins see them in their bar.
   Super admins can take a false score off the leaderboard. How the database keeps out scores that cannot be
   is in online/database.rules.json; account.js tells it when a run begins. It adds to menu.js and staff.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, NAME = /^[a-z0-9_]{3,12}$/;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`;
  const HATTED = /^h-[a-z]{2,14}$/, PACKED = /^k-[a-z]{2,14}$/, whole = (v, most) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);

  /* The weapon that somebody beat the most enemies with: { id, at, level, name }. Without any it is the gun in their hands. */
  CS.favourite = (save) => {
    let best = null;
    for (const id of CS.WEAPON_IDS) { const m = CS.masterOf(save, id); if (m && m.at > (best ? best.at : 0)) best = m; }
    return best || CS.masterOf(save, save.loadout.primary);
  };
  /* What others see of you. In the database it has short names: n name, l jacket, h hat, p backpack, g gun, m how well you know it,
     k enemies beaten with it, q with everything, j missions done. The database takes the
     rarest things only from somebody who really has them.                                                                     */
  CS.cardOf = (save, name) => {
    const f = CS.favourite(save);
    return { n: name, l: save.look, ...(save.hat ? { h: save.hat } : {}), ...(save.pack ? { p: save.pack } : {}), g: f.id, m: f.level, k: f.at, q: save.total.kills, j: CS.missionsDone(save) };
  };
  /* Whatever comes from the internet: only things that exist here. */
  CS.readCard = (q) => {
    if (!q || typeof q !== 'object') return null;
    const w = CS.WEAPONS[q.g], known = Boolean(w) && w.slot !== 'utility' && !w.hidden, has = (id, like) => (like.test(id) && CS.good(id) ? id : '');
    return { look: whole(q.l, 999) < CS.JACKETS.length && whole(q.l, 999) !== CS.TEAM.troll ? whole(q.l, 999) : 0, hat: has(q.h, HATTED), pack: has(q.p, PACKED), gun: known ? q.g : 'rifle', mark: known ? whole(q.m, CS.MASTERY.length - 1) : 0, with: known ? whole(q.k, 1e9) : 0, kills: whole(q.q, 1e9), jobs: whole(q.j, 9999) };
  };

  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* After a match or a visit to the shop, not while you play. */
    async showCard() {
      const { app, uid, key, name } = this;
      if (!uid || this.banned || !(app.idle || app.ended)) return;
      const card = CS.cardOf(app.progress(), name), text = key + JSON.stringify(card);
      if (text === this.cardSent || text === this.noCard) return;
      try { await this.ask('cards/' + key, { method: 'PUT', body: { ...card, t: NOW } }); this.cardSent = text; } catch (e) { if (CS.refused(e)) this.noCard = text; else throw e; }
    },
  });

  /* Their place in this list is what is saved, so only ever add at the end. */
  CS.REASONS = ['Cheats', 'Has a rude name', 'Ruins the game on purpose', 'Something else'];

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    cardStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn($(id)); });
      tap('cardclose', () => this.cardOff());
      $('card').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.cardOff(); } });
      this.lookHands($('cardstage'), () => this.cardMove());
      tap('cardfriend', async (b) => { b.disabled = true; await app.pals.add(this.who.name); $('cardnote').textContent = $('palnote').textContent; app.pals.note(''); });
      tap('cardrun', (b) => this.sureOf(b, 'Tap again to take it out', () => this.cupOut()));
      tap('cardreport', () => { $('cardwhy').hidden = false; $('cardgo').hidden = true; $('cardnote').textContent = 'What is wrong? Only super admins see it.'; });
      tap('cardzero', (b) => this.sureOf(b, 'Tap again to take it off', () => this.zero(this.who.key, this.who.name).then((ok) => { $('cardnote').textContent = ok ? 'The score is off the leaderboard.' : 'That did not work.'; b.hidden = ok; })));
      $('cardwhy').append(...CS.REASONS.map((text, i) => { const b = make('button', { type: 'button', textContent: text }); b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.report(i); }); return b; }));
    },
    /* A name in a list that you can tap, if there is an account behind it. */
    nameTag(q) {
      const { account: a, net } = this.app, key = q.me ? a.key : String(q.name).toLowerCase(), text = q.me ? q.name + ' (you)' : q.name;
      if (!key || !(q.me || net.met.has(key))) return make('span', { textContent: text });
      const b = make('button', { type: 'button', className: 'who', textContent: text });
      b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.playerCard(key, q.name); });
      return b;
    },
    async playerCard(key, name) {
      const { app } = this, { account: a, pals } = app, me = a.key === key, boss = Boolean(this.staff.rank.kind) && this.staff.rank.key === a.key, facts = $('cardfacts');
      if (!NAME.test(key)) return;
      this.who = { key, name };
      $('cardname').textContent = name;
      facts.textContent = $('cardnote').textContent = '';
      this.stageFor(key, me);
      $('cardwhy').hidden = true; $('cardgo').hidden = false;
      $('cardfriend').hidden = me || !a.key || Boolean(pals.list && pals.list[key]) || pals.off; $('cardfriend').disabled = false;
      $('cardreport').hidden = me || !a.key;
      $('cardzero').hidden = !boss; $('cardrun').hidden = true;
      $('cardclose').focus({ preventScroll: true });
      const open = { open: true }, [row, id, far] = await Promise.all([a.ask('board/' + key, open).catch(() => null), a.uid ? a.ask('clanof/' + key).catch(() => '') : '', me ? null : a.ask('cards/' + key, open).catch(() => null)]);
      const clan = id && CS.readClan(id, await a.ask('clans/' + id, open).catch(() => null)), q = CS.readCard(me ? CS.cardOf(app.progress(), name) : far);
      if (this.who.key !== key || $('card').hidden) return;
      this.cardOn(q);
      const list = [['Best score', row ? num(row.s) : 'None yet'], ...(row ? [['Best wave', row.w]] : []), ...(q ? [['Enemies beaten', num(q.kills)], ['Missions done', num(q.jobs)]] : [])].map(([k, v]) => this.fact(k, v));
      if (clan) { const f = this.fact('Clan', ''); f.lastChild.append(this.flagOf(clan), clan.name); f.className = 'wide'; list.push(f); }
      const rare = q ? [CS.GOODS.find((g) => g.look === q.look), CS.good(q.hat), CS.good(q.pack)].filter((g) => g && g.tier === 'owner') : [];
      if (rare.length) { const f = this.fact('Wears the rarest things in the game', rare.map((g) => g.name).join(', ')); f.className = 'wide rarest'; list.push(f); }
      if (q && q.with) {
        const w = CS.WEAPONS[q.gun], f = this.fact(w.slot === 'melee' ? 'Favourite weapon' : 'Favourite gun', w.name), how = make('p', { className: 'mark' }, ...[1, 2, 3, 4, 5].map((n) => make('i', { className: n <= q.mark ? 'on' : '' })), `${q.mark ? CS.MASTERY[q.mark] + ', ' : ''}${many(q.with, 'enemy', 'enemies')} beaten with it`);
        how.style.setProperty('--mark', CS.markColour(q.mark) || 'currentColor'); f.prepend(how); f.className = 'wide'; list.push(f);
      }
      facts.replaceChildren(...list);
      if (key === CS.OWNER.toLowerCase()) $('cardname').append(make('small', { textContent: 'Owner of the game' }));
      /* Nobody told us what they wear: then say so, instead of showing just anything. */
      if (!q && !me) $('cardnote').textContent = this.guess ? '' : `You will see what ${name} wears as soon as they play the newest version.`;
      if (!row) $('cardzero').hidden = true;
    },
    /* ---------- the stage: the page behind it goes away for as long as you look ---------- */
    stageFor(key, me) {
      const { app } = this, near = [...app.net.people.values()].find((p) => p.signed && p.name.toLowerCase() === key), mine = !near && me && app.set;
      app.mirror = app.mirror || new CS.Mirror(app);
      app.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.guess = near ? { look: near.look, hat: near.hat, pack: near.pack, gun: near.weapon || 'rifle', mark: near.mark || 0 } : mine ? { look: mine.look, hat: mine.hat, pack: mine.pack, gun: mine.loadout.primary, mark: 0 } : null;
      if (this.guess) app.mirror.dress(this.guess);
      document.body.classList.add('mirror', 'peek');
      $('card').hidden = false;
      $('cardside').scrollTop = 0;
    },
    /* What they wear now, or if nobody knows it a plain jacket that goes with their name. */
    cardOn(q) {
      const { app, who } = this, m = app.mirror, plain = [...who.key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 8, on = q || this.guess || { look: plain, hat: '', pack: '', gun: 'rifle', mark: 0 }, best = [on.hat, on.pack].concat(CS.GOODS.filter((g) => g.look === on.look).map((g) => g.id)).map((id) => CS.good(id)).filter((g) => g && g.tier).sort((a, b) => b.price - a.price)[0];
      if (!m) return;
      m.dress(on, best ? CS.TIERS[best.tier].color : '#e9efe9');
      m.show('wave');
    },
    cardMove() { const m = this.app.mirror, all = ['wave', 'clap', 'thumbs', 'salute', 'strong', 'bow', 'cheer']; if (m.act) return; m.show(all[(this.moveN = (this.moveN || 0) + 1) % all.length]); },
    cardOff() {
      if ($('card').hidden) return;
      const { app } = this;
      $('card').hidden = true;
      document.body.classList.remove('peek');
      if (this.at !== 'look' && this.at !== 'book') this.lookAway();
      app.dirty = true;
    },
    async report(r) {
      const { account: a } = this.app, { key, name } = this.who, note = $('cardnote');
      $('cardwhy').hidden = true; $('cardgo').hidden = false;
      note.textContent = 'Sending';
      try { await a.ask(`reports/${key}/${a.key}`, { method: 'PUT', body: { r, n: a.name, t: NOW } }); note.textContent = `Thank you. The super admins will look at ${name}.`; $('cardreport').hidden = true; } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? 'You reported them today already.' : 'That did not work. Check your internet and try again.'; }
    },
    /* The same score cannot come back by itself. */
    async zero(key, name) {
      const { account: a } = this.app;
      try {
        const row = await a.ask('board/' + key, { open: true });
        if (row) await a.ask('', { method: 'PATCH', body: { ['board/' + key]: null, ['voided/' + key]: row.s } }).catch((e) => { if (!CS.refused(e)) throw e; return a.ask('board/' + key, { method: 'DELETE' }); });
        this.toast(`The score of ${name} is off the leaderboard`);
        if (this.at === 'leaders') this.boards();
        return true;
      } catch (e) { console.warn(e); return false; }
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    async reportBox() {
      const box = $('reportlist'), note = $('reportnote'), { account: a, app } = this;
      let all;
      try { all = (await a.ask('reports')) || {}; } catch (e) { box.textContent = ''; note.textContent = CS.refused(e) ? 'This part needs the newest rules in Firebase first.' : 'Could not load the reports.'; return; }
      const list = Object.entries(all).map(([key, by]) => ({ key, by: Object.values(by || {}) })).sort((x, y) => y.by.length - x.by.length);
      note.textContent = list.length ? '' : 'Nobody has reported anybody.';
      box.replaceChildren(...list.map(({ key, by }) => {
        const why = CS.REASONS.map((text, i) => [text, by.filter((q) => q.r === i).length]).filter(([, n]) => n).map(([text, n]) => (n > 1 ? `${text} (${n})` : text)).join(', ');
        const look = make('button', { type: 'button', textContent: 'Look' }), done = make('button', { type: 'button', textContent: 'Done', className: 'small' });
        look.addEventListener('click', () => { app.sound.wake(); app.menu.tap(); app.menu.playerCard(key, this.nameOf(key)); });
        done.addEventListener('click', async () => { app.menu.tap(); done.disabled = true; try { await a.ask('reports/' + key, { method: 'DELETE' }); this.reportBox(); } catch (e) { done.disabled = false; this.fail(e, note); } });
        look.setAttribute('aria-label', `Look at ${key}`); done.setAttribute('aria-label', `Done with ${key}`);
        return make('li', { className: 'pal' }, make('b', { textContent: this.nameOf(key) }), make('span', { textContent: `${why}. From ${by.slice(0, 3).map((q) => String(q.n)).join(', ')}${by.length > 3 ? ` and ${by.length - 3} more` : ''}.` }), make('em', {}, look, done));
      }));
    },
  });
})();
