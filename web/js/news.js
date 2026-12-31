/* Camera Shooter - the news board. A super admin writes a message, and everybody sees it on the first screen.
   A tournament that is on is news as well. It adds to main.js, menu.js and staff.js.                        */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const tidy = (s) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 240);
  const FOR = [['1 day', 864e5], ['1 week', 6048e5], ['1 month', 2592e6]];
  CS.readNews = (all, now = Date.now()) => Object.entries(all && typeof all === 'object' ? all : {}).filter(([id, q]) => /^[a-z0-9]{6,12}$/.test(id) && q && tidy(q.m) && q.u > now).map(([id, q]) => ({ id, text: tidy(q.m), u: +q.u, t: +q.t || 0 })).sort((a, b) => b.t - a.t).slice(0, 20);

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Together with the events, every five minutes. Databases with older rules have none of it. */
    async lookNews() {
      if (!this.account.on) return;
      const get = (at) => this.account.ask(at, { open: true }).catch((e) => { if (e.status) return null; throw e; });
      try { const [news, cups, asks] = await Promise.all([get('news'), get('cups'), get('asks')]); this.news = CS.readNews(news); this.cupsHeard(cups); this.asksHeard(asks); } catch (e) { /* offline: the old ones stay */ }
      this.menu.newsBar();
      this.lookWar();
      this.sendCounts();
    },
  });
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    newsBar() {
      const { app } = this, bar = $('newsbar'), list = app.news || [], cup = app.cupsOn[0], read = CS.store.json('cs2read', []), fresh = list.find((q) => !read.includes(q.id)), ask = fresh ? null : this.openAsk(), war = fresh || ask ? '' : this.warLine(), show = fresh || (cup || war || ask ? null : list[0]), said = show || cup || war || ask ? null : (app.asks || [])[0];
      bar.hidden = !(show || cup || war || ask || said);
      if (bar.hidden) return;
      bar.classList.toggle('fresh', Boolean(fresh || (ask && !read.includes(ask.id))));
      bar.lastElementChild.textContent = show ? show.text : ask ? `Vote: ${ask.text}` : said ? said.text : war || `Tournament: ${cup.name}. ${CS.leftOf(cup.u)} left`;
      if (this.at === 'news') this.newsBoard();
    },
    newsBoard() {
      const { app } = this, list = app.news || [];
      const war = this.warLine(), look = make('button', { type: 'button', textContent: 'Look', className: 'main' });
      look.addEventListener('click', () => { app.sound.wake(); this.tap(); this.clanOpen(app.account.war.clan.id); });
      $('newslist').replaceChildren(...this.askRows(), ...(war ? [make('li', {}, make('p', {}, make('b', { textContent: war })), look)] : []), ...app.cupsOn.map((q) => {
        const b = make('button', { type: 'button', textContent: 'Look', className: 'main' });
        b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.goBoard('cups'); });
        return make('li', {}, make('p', {}, make('b', { textContent: `Tournament: ${q.name}` })), make('span', { textContent: `On ${CS.MAPS[q.map].name}, ${CS.leftOf(q.u)} left. The winner gets ${CS.giftLine(q.prize)}.` }), b);
      }), ...list.map((q) => make('li', {}, make('p', { textContent: q.text }), make('span', { textContent: new Date(q.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) }))));
      $('newsempty').hidden = Boolean(list.length || app.cupsOn.length || war || (app.asks || []).length);
      CS.store.set('cs2read', JSON.stringify([...list, ...(app.asks || [])].map((q) => q.id)));
      $('newsbar').classList.remove('fresh');
    },
  });
  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    newsBox() {
      const box = $('newsfor'), { app } = this;
      if (!box.children.length) {
        this.newsTime = 1;
        FOR.forEach(([name], i) => { const b = make('button', { type: 'button', textContent: name }); b.dataset.v = String(i); b.setAttribute('role', 'radio'); box.append(b); });
        app.menu.choice(box, () => String(this.newsTime), (v) => { this.newsTime = +v; });
        $('newsform').addEventListener('submit', (e) => { e.preventDefault(); app.sound.wake(); app.menu.tap(); this.newsSend(); });
      }
      this.newsRows();
    },
    async newsRows() {
      const { app } = this, note = $('newsnote');
      let all;
      try { all = await this.account.ask('news', { open: true }); } catch (e) { note.textContent = CS.refused(e) ? 'This part needs the newest rules in Firebase first.' : 'Could not load the news.'; $('newsgo').disabled = CS.refused(e); return; }
      $('newsgo').disabled = false;
      app.news = CS.readNews(all); app.menu.newsBar();
      $('newsrows').replaceChildren(...app.news.map((q) => {
        const b = make('button', { type: 'button', textContent: 'Delete' });
        b.setAttribute('aria-label', 'Delete this message');
        b.addEventListener('click', async () => { app.menu.tap(); b.disabled = true; try { await this.account.ask('news/' + q.id, { method: 'DELETE' }); this.newsRows(); } catch (e) { b.disabled = false; this.fail(e, note); } });
        return make('li', {}, make('b', { textContent: q.text }), make('span', { textContent: `Until ${new Date(q.u).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` }), b);
      }));
    },
    async newsSend() {
      const text = tidy($('newstext').value), note = $('newsnote'), go = $('newsgo');
      if (!text) { note.textContent = 'Write something first.'; return; }
      go.disabled = true;
      try { await this.account.ask('news/' + CS.newId(8), { method: 'PUT', body: { m: text, u: Date.now() + FOR[this.newsTime][1], t: NOW } }); $('newstext').value = ''; note.textContent = 'Everybody sees it within five minutes.'; this.newsRows(); } catch (e) { go.disabled = false; this.fail(e, note); }
    },
  });
})();
