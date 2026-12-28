/* Camera Shooter - tournaments. A super admin starts one: a map, an end and a prize. Everybody plays waves on that
   map alone, as often as they like, and the best score when the time is up wins. The database times every run, so a
   score that came too fast does not count (online/database.rules.json). It adds to main.js, menu.js and staff.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), LATE = 600000, OLD = 'This part needs the newest rules in Firebase first.';
  /* 2 days, 5 h, 12 min */
  CS.leftOf = (u) => { const m = Math.max(1, Math.round((u - Date.now()) / 60000)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h${m < 600 && m % 60 ? ` ${m % 60} min` : ''}` : `${Math.floor(m / 1440)} days`; };
  /* { id, name, map, u, prize: [{ id } or { coins }], top }. Whatever this app does not know is left out. */
  CS.readCups = (all) => Object.entries(all && typeof all === 'object' ? all : {}).flatMap(([id, q]) => {
    if (!/^[a-z0-9]{6}$/.test(id) || !q || !CS.PLACES.includes(q.w)) return [];
    const top = q.top && typeof q.top.k === 'string' ? { key: q.top.k, name: String(q.top.n).slice(0, 12), score: +q.top.s || 0 } : null;
    return [{ id, name: String(q.n).replace(/[<>\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').slice(0, 24), map: q.w, u: +q.u || 0, prize: CS.readPrize(q.g), keys: q.g || {}, top }];
  }).sort((a, b) => a.u - b.u);

  (CS.ADDONS = CS.ADDONS || []).push({
    get cupsOn() { return (this.cupList || []).filter((q) => q.u > Date.now()); },
    get cupsOver() { return (this.cupList || []).filter((q) => q.u <= Date.now()).reverse(); },
    cupsHeard(all) { this.cupList = CS.readCups(all); this.cupPrizes(); },
    /* You were at the top when the time was up: the prize is yours. A few minutes later, so that the last runs are in. */
    async cupPrizes() {
      const { account: a } = this, { key } = a, won = a.uid ? this.cupList.filter((q) => q.u + LATE < Date.now() - 5000 && q.top && q.top.key === key && !CS.store.get(`cs2cup:${key}:${q.id}`)) : [];
      for (const q of won) {
        try {
          const mine = (await a.ask('gifts/' + key)) || {}, body = {};
          for (const [k, v] of Object.entries(q.keys)) if (!mine[k]) body[k] = { by: key, c: q.id, t: NOW, ...(k.startsWith('c-') ? { n: v } : {}) };
          if (Object.keys(body).length) { await a.ask('gifts/' + key, { method: 'PATCH', body }); a.gifts(); }
          CS.store.set(`cs2cup:${key}:${q.id}`, '1');
        } catch (e) { console.warn(e); }
      }
    },
    /* A run in a tournament: the database looks at its clock when it begins. */
    async playCup(id) {
      const { account: a } = this, q = this.cupsOn.find((c) => c.id === id);
      if (!q || this.busy) { if (!q) this.menu.toast('That tournament is over.'); return; }
      if (!a.uid) { this.menu.toast('Log in first. Then your score counts.'); this.menu.open('account'); return; }
      this.busy = true;
      try {
        const ready = this.ready(false);
        try { await a.ask(`runs/${id}/${a.key}`, { method: 'PATCH', body: { n: a.name, a: NOW } }); } catch (e) { console.warn(e); this.menu.toast(CS.refused(e) ? 'That tournament is over.' : 'You need the internet for a tournament.'); return; }
        await ready;
        await this.start({ mode: 'survival', play: '', world: q.map, level: 1, cup: id });
        this.hud.banner(q.name, q.top ? `${num(q.top.score)} points to beat` : 'Nobody has played yet', 2.6);
      } finally { this.busy = false; }
    },
    /* The run is over, or you left it. */
    async cupDone() {
      const { account: a, opt, game, me } = this, id = opt && opt.cup;
      if (!id || !a.uid || !game || !me || !me.score || opt.told) return;
      opt.told = true;
      const { key, name } = a, s = me.score, w = Math.max(1, game.wave), at = `runs/${id}/${key}`;
      this.cupLine = { id, text: 'Sending your score' };
      try {
        const was = await a.ask(at, { open: true });
        if (!was || (was.s || 0) < s) {
          await a.ask(at, { method: 'PATCH', body: { s, w, t: NOW } });
          for (let i = 0; i < 4; i++) {
            const top = await a.ask(`cups/${id}/top`, { open: true });
            if (top && top.s >= s) break;
            try { await a.ask(`cups/${id}/top`, { method: 'PUT', body: { k: key, n: name, s } }); break; } catch (e) { if (!CS.refused(e)) throw e; await new Promise((r) => setTimeout(r, 300 + Math.random() * 700)); }
          }
        }
        const list = await a.cupBoard(id), i = list.findIndex((r) => r.me);
        this.cupLine = { id, text: i >= 0 ? `You are number ${i + 1} of ${list.length} in the tournament.${list[i].score > s ? ` Your best is ${num(list[i].score)}.` : ''}` : 'Your score is in.' };
      } catch (e) { console.warn(e); this.cupLine = { id, text: CS.refused(e) ? 'This run does not count.' : 'Your score could not be sent. Check your internet.' }; }
      if (this.menu.at === 'over') this.menu.rank();
      this.lookNews();
    },
  });

  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    async cupBoard(id) {
      const all = (await this.ask('runs/' + id, { open: true, orderBy: '"s"', limitToLast: 100 })) || {};
      return Object.entries(all).filter(([, r]) => r && r.s > 0).map(([key, r]) => ({ key, name: String(r.n), score: +r.s, wave: +r.w || 1, t: +r.t || 0, me: key === this.key })).sort((a, b) => b.score - a.score || a.t - b.t);
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    async cups() {
      const { app } = this, { account: a } = app, note = $('boardnote'), go = (this.asks = (this.asks || 0) + 1), box = $('cuplist');
      if (!box.children.length) note.textContent = 'Loading';
      try { app.cupsHeard(await a.ask('cups', { open: true })); } catch (e) { if (go === this.asks) { box.textContent = $('cupboard').textContent = ''; note.textContent = CS.refused(e) ? 'Tournaments are not switched on yet.' : 'Could not load the tournaments. Check your internet and try again.'; } return; }
      if (go !== this.asks) return;
      const all = [...app.cupsOn, ...app.cupsOver.slice(0, 5)];
      if (!all.some((q) => q.id === this.cupAt)) this.cupAt = all[0] ? all[0].id : '';
      box.replaceChildren(...all.map((q) => {
        const on = q.u > Date.now(), play = make('button', { type: 'button', className: 'main', textContent: 'Play' });
        play.addEventListener('click', (e) => { e.stopPropagation(); app.sound.wake(); this.tap(); app.playCup(q.id); });
        const li = this.rowOf([make('img', { src: `maps/${q.map}.jpg`, alt: '' }), make('b', { textContent: q.name }), make('span', { textContent: `${CS.MAPS[q.map].name}. ${on ? `${CS.leftOf(q.u)} left. ${q.top ? `${q.top.name} leads with ${num(q.top.score)}.` : 'Nobody has played yet.'}` : q.top ? `Won by ${q.top.name} with ${num(q.top.score)} points.` : 'It is over.'}` }), make('span', { textContent: `Prize: ${CS.giftLine(q.prize)}` }), ...(on ? [play] : [])], q.name, () => { this.cupAt = q.id; this.cups(); }, false);
        li.classList.toggle('on', q.id === this.cupAt);
        return li;
      }));
      note.textContent = all.length ? 'Play as often as you like, alone and on Normal. Your best score counts. The prize comes ten minutes after the end.' : 'There is no tournament right now. When a super admin starts one, you see it here and on the first screen.';
      if (!this.cupAt) { $('cupboard').textContent = ''; return; }
      try { const list = await a.cupBoard(this.cupAt); if (go === this.asks) $('cupboard').replaceChildren(...list.slice(0, 50).map((r, i) => this.rowOf([make('i', { textContent: i + 1 }), make('b', { textContent: r.name }), make('span', { textContent: 'Wave ' + r.wave }), make('strong', { textContent: num(r.score) })], r.name, () => this.cupCard(r), r.me))); } catch (e) { console.warn(e); }
    },
    /* A super admin can take a false score out: the next one is at the top then. */
    cupCard(r) { this.playerCard(r.key, r.name); this.who.run = this.cupAt; $('cardrun').hidden = !(this.staff.rank.kind && this.staff.rank.key === this.app.account.key); },
    async cupOut() {
      const { account: a } = this.app, { key, name, run } = this.who;
      try {
        const next = (await a.cupBoard(run)).filter((r) => r.key !== key)[0];
        await a.ask('', { method: 'PATCH', body: { [`runs/${run}/${key}`]: null, [`cups/${run}/top`]: next ? { k: next.key, n: next.name, s: next.score } : null } });
        $('card').hidden = true; this.toast(`${name} is out of the tournament`); this.cups();
      } catch (e) { console.warn(e); $('cardnote').textContent = 'That did not work.'; }
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    async cupBox() {
      const note = $('cupnote'), { app, account: a } = this;
      try { app.cupsHeard(await a.ask('cups', { open: true })); } catch (e) { $('cuprows').textContent = ''; $('newcup').disabled = CS.refused(e); note.textContent = CS.refused(e) ? OLD : 'Could not load the tournaments.'; return; }
      $('newcup').disabled = false; note.textContent = '';
      app.menu.newsBar();
      $('cuprows').replaceChildren(...[...app.cupsOn, ...app.cupsOver].map((q) => {
        const on = q.u > Date.now(), b = make('button', { type: 'button', textContent: on ? 'Stop' : 'Delete' });
        b.setAttribute('aria-label', `${b.textContent} ${q.name}`);
        b.addEventListener('click', () => { app.sound.wake(); app.menu.tap(); app.menu.sureOf(b, 'Sure?', async () => {
          b.disabled = true;
          /* Stopping ends it now, and whoever leads gets the prize. */
          try { await a.ask('', { method: 'PATCH', body: on ? { [`cups/${q.id}/u`]: Date.now(), [`cups/${q.id}/t`]: NOW } : { ['cups/' + q.id]: null, ['runs/' + q.id]: null } }); this.cupBox(); } catch (e) { b.disabled = false; this.fail(e, note); }
        }); });
        return make('li', { className: on ? 'on' : '' }, make('b', { textContent: q.name }), make('span', { textContent: `${CS.MAPS[q.map].name}. ${on ? CS.leftOf(q.u) + ' left' : 'Over'}. ${q.top ? `${q.top.name}: ${num(q.top.score)}` : 'No scores yet'}. Prize: ${CS.giftLine(q.prize)}` }), b);
      }));
    },
  });
})();
