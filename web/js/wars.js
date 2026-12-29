/* Camera Shooter - clan battles. The leader of a clan challenges another clan, or the robots, and the other leader says
   yes. Then it goes on for two days: every game in waves counts by itself, for each player the best one, and the five
   best of each clan are added up. The database takes a score only from somebody in one of the two clans, and only if
   its own clock says that it can be (wars and hits in online/database.rules.json). Everybody who played gets coins.
   Every phone works the points out for itself. Works with clans.js, news.js, main.js and menu.js.                  */
(function () {
  const CS = globalThis.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, DAY = 864e5, NOBODY = '-';
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), whole = (v, most) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
  const ID = /^[a-z0-9_]{3,16}$/, PROBLEM = 'That did not work. Check your internet and try again.';

  /* time: how long a battle is. late: games that began in time may still end. ask: how long a challenge waits.
     best: how many of a clan count. won, drew, played: coins for everybody with a score in it.                  */
  const WAR = CS.WAR = { time: 2 * DAY, late: 6e5, ask: 3 * DAY, best: 5, won: 500, drew: 250, played: 100,
    /* What each robot will have in the end. They come along if there is no other clan, and there are as many as you. */
    robots: [{ name: 'Slow robots', each: 2500, won: 200 }, { name: 'Robots', each: 6000, won: 350 }, { name: 'Fast robots', each: 15000, won: 500 }] };

  /* ---------- working it out ---------- */
  /* a challenged b. g: when the other leader said yes. For the robots l is which ones and r what they will have. */
  CS.readWar = (id, q) => {
    if (!/^[a-z0-9]{11}$/.test(id) || !q || typeof q !== 'object' || !ID.test(q.a) || !(ID.test(q.b) || q.b === NOBODY) || q.a === q.b) return null;
    const robots = q.b === NOBODY, kind = whole(q.l, WAR.robots.length - 1), name = (s, k) => (CS.clanFault && CS.clanFault(s) ? k : String(s || k).slice(0, 16));
    return { id, a: q.a, b: q.b, robots, kind, goal: robots ? whole(q.r, 1e7) : 0, names: { a: name(q.n, q.a), b: robots ? WAR.robots[kind].name : name(q.m, q.b) }, colours: { a: whole(q.c, 11), b: robots ? 10 : whole(q.e, 11) }, asked: +q.t || 0, began: +q.g || 0 };
  };
  /* asked, on, last (the last games may still come in), over, or gone: nobody ever said yes. */
  CS.warState = (w, now) => (!w.began ? (now < w.asked + WAR.ask ? 'asked' : 'gone') : now < w.began + WAR.time ? 'on' : now < w.began + WAR.time + WAR.late ? 'last' : 'over');
  /* What it looks like: { a, b: { sum, list }, lead: 'a', 'b' or '' }. The best five of a list have top. */
  CS.warTable = (w, hits, now) => {
    const all = Object.entries(hits && typeof hits === 'object' ? hits : {}).filter(([k, h]) => /^[a-z0-9_]{3,12}$/.test(k) && h && whole(h.s, 1e7) > 0);
    const side = (id) => {
      const list = all.filter(([, h]) => h.c === id).map(([key, h]) => ({ key, name: String(h.n || key).slice(0, 12), score: whole(h.s, 1e7), wave: whole(h.w, 1000), had: h.d === true })).sort((x, y) => y.score - x.score || x.key.localeCompare(y.key));
      list.forEach((p, i) => { p.top = i < WAR.best; });
      return { list, sum: list.reduce((s, p) => s + (p.top ? p.score : 0), 0) };
    };
    const a = side(w.a), b = w.robots ? { list: [], sum: 0 } : side(w.b);
    /* The robots play all the time, a little every quarter of an hour. */
    if (w.robots) { const part = Math.min(1, Math.max(0, (now - w.began) / WAR.time)); b.sum = part >= 1 ? w.goal : Math.floor((w.goal * Math.floor(part * 192)) / 192 / 10) * 10; }
    return { a, b, lead: a.sum > b.sum ? 'a' : b.sum > a.sum ? 'b' : '' };
  };
  /* What somebody with this name takes home: { is: 'won', 'drew' or 'lost', coins }, or null for whoever did not play. */
  CS.warPrize = (w, hits, key, now) => {
    if (CS.warState(w, now) !== 'over') return null;
    const t = CS.warTable(w, hits, now), side = ['a', 'b'].find((k) => t[k].list.some((p) => p.key === key));
    if (!side) return null;
    const is = !t.lead ? 'drew' : t.lead === side ? 'won' : 'lost';
    return { is, side, coins: is === 'won' ? (w.robots ? WAR.robots[w.kind].won : WAR.won) : is === 'drew' ? WAR.drew : WAR.played };
  };
  /* The battle to show, and the challenges that wait, out of everything this clan has. */
  CS.warPick = (list, id, now) => {
    const is = (...k) => list.filter((w) => k.includes(CS.warState(w, now))).sort((x, y) => (y.began || y.asked) - (x.began || x.asked)), on = is('on', 'last')[0] || null;
    return { on, over: is('over').filter((w) => now < w.began + WAR.time + 4 * DAY)[0] || null, sent: is('asked').filter((w) => w.a === id), got: is('asked').filter((w) => w.b === id).slice(0, 3) };
  };

  /* ---------- the database ---------- */
  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* Everything about the battles of your clan. war: { clan, lead, on, over, sent, got, hits }, null without a clan,
       undefined while nobody knows and while the database has no battles. */
    async warLook() {
      const { key, app } = this, now = app.pals.now;
      if (!this.uid || !key) { this.war = null; return null; }
      if (this.noWars > performance.now()) return this.war;
      const id = await this.myClan();
      if (!id) { this.war = null; return null; }
      try {
        const of = (side) => this.ask('wars', { orderBy: JSON.stringify(side), equalTo: JSON.stringify(id), limitToLast: 5 }), [x, y, clan] = await Promise.all([of('a'), of('b'), this.ask('clans/' + id, { open: true })]);
        const all = Object.entries({ ...x, ...y }).map(([k, q]) => CS.readWar(k, q)).filter(Boolean), pick = CS.warPick(all, id, now), show = pick.on || pick.over, hits = {};
        await Promise.all([...new Set([show, pick.over])].filter(Boolean).map(async (w) => { hits[w.id] = (await this.ask('hits/' + w.id, { orderBy: '"s"', limitToLast: 100 })) || {}; }));
        if (this.key !== key) return null;
        this.war = { clan: CS.readClan(id, clan), lead: Boolean(clan) && clan.o === key, ...pick, hits };
        if (pick.over) await this.warPay(pick.over, hits[pick.over.id]);
      } catch (e) { if (!CS.refused(e)) throw e; this.war = undefined; this.noWars = performance.now() + 6e5; }
      return this.war;
    },
    /* It is over: everybody who played takes the coins home, once. The database remembers who had theirs. */
    async warPay(w, hits) {
      const { key, app } = this, row = hits[key], prize = CS.warPrize(w, hits, key, app.pals.now - 5000);
      if (!prize || row.d || this.paid === w.id + key) return;
      this.paid = w.id + key;
      try { await this.ask(`hits/${w.id}/${key}`, { method: 'PATCH', body: { d: true, t: NOW } }); } catch (e) { if (CS.refused(e)) return; this.paid = ''; throw e; }
      row.d = true;
      if (this.key !== key) return;
      const { more } = app.set, before = CS.owned(app.set);
      more.bonus = (more.bonus || 0) + prize.coins;
      if (prize.is === 'won') more.clanwins = (more.clanwins || 0) + 1;
      app.save();
      const found = CS.owned(app.set).filter((id) => !before.includes(id));
      app.bags = [...(app.bagsOf === key ? app.bags || [] : []), { who: '', by: key, name: prize.is === 'won' ? 'Your clan won the battle!' : prize.is === 'drew' ? 'The clan battle was a draw' : 'Your clan fought well', t: Date.now(), items: [...found.map((id) => ({ key: id, id, coins: 0 })), { key: 'c-battle', id: '', coins: prize.coins }] }];
      app.bagsOf = key;
      if (app.idle) { if (prize.is === 'won') app.sound.play('award', { vol: 1 }); if (app.menu.at === 'home') app.menu.home(); app.menu.unwrap(); }
    },
    /* One more game for the battle. Only a better one than before is sent. Gives back a sentence, or ''. */
    async warHit(score, wave, began) {
      const { key, uid, name, war } = this;
      if (!uid || !war || !war.on || !war.clan || this.banned || this.noClock) return '';
      const w = war.on, now = this.app.pals.now, state = CS.warState(w, now);
      if (began < w.began || (state !== 'on' && state !== 'last')) return '';
      const mine = (war.hits[w.id] || {})[key];
      if (mine && mine.s >= score) return `Clan battle: your best game is still the one with ${num(mine.s)} points.`;
      await this.ask(`hits/${w.id}/${key}`, { method: 'PATCH', body: { n: name, c: war.clan.id, s: score, w: Math.max(1, wave), t: NOW } });
      const hits = (war.hits[w.id] = (await this.ask('hits/' + w.id, { orderBy: '"s"', limitToLast: 100 })) || {}), t = CS.warTable(w, hits, now), me = w.a === war.clan.id ? 'a' : 'b', it = me === 'a' ? 'b' : 'a', row = t[me].list.find((p) => p.key === key);
      return `Clan battle: ${row && !row.top ? 'five others in your clan are still better. ' : `your ${num(score)} points count! `}${w.names[me]} ${num(t[me].sum)}, ${w.names[it]} ${num(t[it].sum)}.`;
    },
    warSend(row) { return this.ask('wars/' + Date.now().toString(36).padStart(8, '0').slice(-8) + CS.newId(3), { method: 'PUT', body: row }); },
  });

  /* ---------- the game ---------- */
  (CS.ADDONS = CS.ADDONS || []).push({
    /* Every five minutes, together with the news. */
    async lookWar() { if (!this.account.on) return; try { await this.account.warLook(); } catch (e) { /* offline: what was there stays */ } this.menu.newsBar(); if (this.menu.at === 'clan') this.menu.warDraw(); },
    /* The end of a game in waves, or you left it. The same games as on the leaderboard. */
    warDone() {
      const { opt, game, me, account: a } = this;
      $('warline').hidden = true;
      if (!opt || opt.mode !== 'survival' || opt.testing || !game || game.play || game.core || CS.MAPS[game.world].made || !me || !me.score || opt.fought || !a.uid || !a.war || !a.war.on) return;
      opt.fought = true;
      const say = (text) => { $('warline').textContent = text; $('warline').hidden = !text; }, s = Math.round(me.score), w = game.wave || 1, began = this.warFrom || 0;
      say('Clan battle: sending your score');
      a.next(() => a.warHit(s, w, began)).then(say, (e) => { console.warn(e); say(CS.refused(e) ? 'This game does not count for the clan battle.' : 'Your score for the clan battle could not be sent. Check your internet.'); });
    },
  });

  /* ---------- on the page of a clan ---------- */
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The two sides with their points, as a bar. */
    warBar(w, t, mine) {
      const it = mine === 'a' ? 'b' : 'a', all = t[mine].sum + t[it].sum, bar = make('div', { className: 'tug' }, make('i'), make('i')), c = (k) => (CS.CLAN_COLOURS[w.colours[k]] || CS.CLAN_COLOURS[10])[1];
      bar.style.setProperty('--at', (all ? (t[mine].sum / all) * 100 : 50).toFixed(1) + '%'); bar.style.setProperty('--us', c(mine)); bar.style.setProperty('--them', c(it));
      const side = (k) => make('div', {}, make('b', { textContent: w.names[k] }), make('strong', { textContent: num(t[k].sum) }));
      return make('div', { className: 'sides' }, side(mine), bar, side(it));
    },
    warDraw() {
      const { app } = this, { account: a } = app, box = $('clanwar'), { war } = a, clan = this.seen && this.seen.clan, now = app.pals.now, mine = Boolean(war && war.clan && clan && war.clan.id === clan.id);
      box.textContent = '';
      box.hidden = !war || !clan || !war.clan;
      if (box.hidden) return;
      const btn = (text, fn, kind = '') => { const b = make('button', { type: 'button', textContent: text, className: kind }); b.addEventListener('click', () => { app.sound.wake(); this.tap(); fn(b); }); return b; };
      const busy = war.on || war.sent.length;
      /* Somebody else's clan: ask them. */
      if (!mine) { box.hidden = !war.lead || Boolean(busy); if (!box.hidden) box.append(btn(`Challenge ${clan.name} to a clan battle`, () => this.warAsk(clan), 'main')); return; }
      box.append(make('h3', { textContent: 'Clan battle' }));
      const show = war.on || (war.sent.length || war.got.length ? null : war.over);
      for (const w of war.got) box.append(make('p', { textContent: `${w.names.a} want a battle against you.` }), war.lead ? make('div', { className: 'go' }, ...(war.on ? [] : [btn('Yes, let us fight', () => this.warDo(() => a.ask('wars/' + w.id, { method: 'PATCH', body: { g: NOW } }), 'The battle is on!'), 'main')]), btn('No', () => this.warDo(() => a.ask('wars/' + w.id, { method: 'DELETE' }), ''))) : make('p', { className: 'note', textContent: 'The leader of your clan can say yes.' }));
      if (show) {
        const side = show.a === clan.id ? 'a' : 'b', it = side === 'a' ? 'b' : 'a', t = CS.warTable(show, war.hits[show.id], now), state = CS.warState(show, now), over = state === 'over';
        box.append(this.warBar(show, t, side), make('p', { textContent: over ? (!t.lead ? 'It was a draw.' : t.lead === side ? 'Your clan won!' : `${show.names[it]} won this time.`) : state === 'last' ? 'The time is up. The last games are still coming in.' : `${CS.leftOf(show.began + WAR.time - now + Date.now())} left. ${show.robots ? `The robots will end with ${num(show.goal)}.` : ''}` }));
        const team = (k) => make('ol', {}, ...t[k].list.slice(0, 8).map((p) => make('li', { className: (p.top ? '' : 'rest ') + (p.key === a.key ? 'me' : '') }, make('b', { textContent: p.name }), make('span', { textContent: num(p.score) }))), ...(t[k].list.length ? [] : [make('li', { className: 'rest', textContent: 'Nobody has played yet' })]));
        box.append(make('div', { className: 'teams' }, team(side), ...(show.robots ? [] : [team(it)])));
        if (state === 'on') box.append(make('div', { className: 'go' }, btn('Play for your clan', () => app.play(), 'main')), make('p', { className: 'note', textContent: `Every game in waves counts, also with friends. Your best one goes in, and the ${WAR.best} best of each clan are added up. If you win, everybody who played gets ${show.robots ? WAR.robots[show.kind].won : WAR.won} coins.` }));
      }
      for (const w of war.sent) box.append(make('p', { textContent: `You challenged ${w.names.b}. Their leader has to say yes.` }), ...(war.lead ? [make('div', { className: 'go' }, btn('Take it back', () => this.warDo(() => a.ask('wars/' + w.id, { method: 'DELETE' }), '')))] : []));
      if (busy || war.got.length) return;
      if (!war.lead) { if (!show && !war.got.length) box.append(make('p', { className: 'note', textContent: 'There is no battle now. The leader of your clan can start one.' })); return; }
      const list = make('ul', { className: 'rows', hidden: true });
      box.append(make('div', { className: 'go' }, btn(show ? 'Start another battle' : 'Start a clan battle', (b) => { b.hidden = true; list.hidden = false; this.warList(list, clan); }, show ? '' : 'main')), list);
    },
    /* Against whom: the other clans, the ones with about as many points first, and the robots. */
    async warList(list, clan) {
      const { account: a, sound } = this.app, five = Math.min(WAR.best, Math.max(1, this.seen.list.length));
      const row = (parts, text, fn) => { const b = make('button', { type: 'button', textContent: 'Fight', className: 'main' }); b.setAttribute('aria-label', `A battle against ${text}`); b.addEventListener('click', () => { sound.wake(); this.tap(); fn(); }); return make('li', { className: 'pal' }, ...parts, make('em', {}, b)); };
      const robots = WAR.robots.map((q, l) => row([make('b', { textContent: q.name }), make('span', { textContent: `They get ${num(q.each * five)} points in two days. ${q.won} coins if you win.` })], q.name, () => this.warDo(() => a.warSend({ a: clan.id, b: NOBODY, n: clan.name, m: 'Robots', c: clan.colour, e: 10, l, r: q.each * five, t: NOW, g: NOW }), 'The battle is on!')));
      list.replaceChildren(...robots);
      try {
        const all = Object.entries((await a.ask('clans', { open: true, orderBy: '"s"', limitToLast: 50 })) || {}).map(([id, q]) => CS.readClan(id, q)).filter((q) => q && q.id !== clan.id).sort((x, y) => Math.abs(x.score - clan.score) - Math.abs(y.score - clan.score)).slice(0, 20);
        list.replaceChildren(...all.map((q) => row([make('b', {}, this.flagOf(q), q.name), make('span', { textContent: `${num(q.score)} points, ${q.count} ${q.count === 1 ? 'player' : 'players'}` })], q.name, () => this.warAsk(q))), ...robots);
      } catch (e) { console.warn(e); }
    },
    warAsk(q) { const { account: a } = this.app, { clan } = a.war; this.warDo(() => a.warSend({ a: clan.id, b: q.id, n: clan.name, m: q.name, c: clan.colour, e: q.colour, t: NOW }), `${q.name} got your challenge. Their leader has three days to say yes.`); },
    async warDo(work, done) {
      const note = $('clannote'), { account: a } = this.app;
      if (this.warBusy) return;
      this.warBusy = true; note.textContent = '';
      try { await work(); if (done) this.toast(done); } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? 'That was not allowed. Maybe you do not lead the clan any more.' : PROBLEM; }
      try { await a.warLook(); } catch (e) { /* offline */ } finally { this.warBusy = false; }
      if (this.at === 'clan') this.warDraw();
      this.newsBar();
    },
    /* One line for the first screen: a challenge, or how it stands. */
    warLine() {
      const { account: a, pals } = this.app, { war } = a;
      if (!war || !war.clan) return '';
      if (war.on) { const side = war.on.a === war.clan.id ? 'a' : 'b', it = side === 'a' ? 'b' : 'a', t = CS.warTable(war.on, war.hits[war.on.id], pals.now), left = war.on.began + WAR.time - pals.now; return `Clan battle: ${war.on.names[side]} ${num(t[side].sum)}, ${war.on.names[it]} ${num(t[it].sum)}. ${left > 0 ? CS.leftOf(left + Date.now()) + ' left' : 'The time is up'}`; }
      return war.got.length && war.lead ? `${war.got[0].names.a} want a clan battle against you` : '';
    },
  });
})();
