/* Camera Shooter - the present of the day, new in version 3.8. It waits on the first screen once a day, and every one is better than the
   one before. Whoever misses a day loses nothing: the next present is still the next one. What is inside is in progress.js.           */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id);
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const BOX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18v4H3zM4.500 13h6.750v8H4.500zM12.750 13h6.750v8h-6.750z"/><path d="M12 8C8 8 5.500 6.500 6.500 4.300 7.500 2.300 11 3 12 7c1-4 4.500-4.700 5.500-2.700C18.500 6.500 16 8 12 8z" fill="none" stroke="currentColor" stroke-width="1.800"/></svg>';
  CS.giftWords = (q) => `${q.coins.toLocaleString('en')} coins${q.id ? ` and ${CS.giftName(q.id)}` : ''}`;

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    dailyStart() {
      const { app } = this;
      $('dailyopen').addEventListener('click', () => { app.sound.wake(); this.tap(); if (this.gotDaily) this.dailyOff(); else this.dailyTake(); });
      $('dailylater').addEventListener('click', () => { app.sound.wake(); this.tap(); this.dailyOff(); });
    },
    /* On the first screen, once a day, when nothing else is going on. */
    dailyAsk() {
      const { app } = this;
      if (this.at !== 'home' || !app.idle) { $('daily').hidden = true; return; }
      if (this.dailySeen === CS.today() || !app.pics || app.set.total.games < 1 || !CS.giftNow(app.set.gift).ready) return;
      if (['present', 'asked', 'call', 'card'].some((id) => !$(id).hidden) || app.seeking || (app.net.link && app.net.link.code)) return;
      this.dailyShow();
    },
    dailyShow() {
      const { app } = this, q = CS.giftNow(app.set.gift);
      this.dailySeen = CS.today(); this.gotDaily = null;
      if (!q.ready) return;
      $('dailyname').textContent = 'Your present of the day';
      $('dailyline').textContent = `This is present ${q.n}. Every one is better than the one before, and if you miss a day you lose nothing.`;
      this.dailyWeek(q.n, false);
      $('dailyopen').textContent = 'Open it'; $('dailylater').hidden = false;
      $('daily').hidden = false;
      $('dailyopen').focus({ preventScroll: true });
    },
    /* The seven presents of this week. now: the one of today. */
    dailyWeek(now, open) {
      $('dailyweek').replaceChildren(...CS.giftWeek(now).map((q) => {
        const had = q.n < now, on = q.n === now, art = make('i', { className: 'art' });
        if (q.id && (on ? open : true)) art.append(make('img', { src: this.picture(CS.good(q.id)), alt: '' })); else if (on && !open) art.innerHTML = BOX; else art.append(CS.coinIcon());
        const li = make('li', { className: `${had ? 'had' : on ? 'on' : ''}${q.id ? ' big' : ''}` }, make('small', { textContent: on ? 'Today' : q.n === now + 1 ? 'Next' : `Day ${q.n}` }), art, make('b', { textContent: on && !open ? '?' : q.coins.toLocaleString('en') }));
        li.setAttribute('aria-label', had ? `Present ${q.n}, opened` : on && !open ? 'The present of today' : `Present ${q.n}: ${CS.giftWords(q)}`);
        return li;
      }));
    },
    dailyTake() {
      const { app } = this, q = app.takeGift();
      if (!q) { this.dailyOff(); return; }
      this.gotDaily = q;
      this.dailyWeek(q.n, true);
      $('dailyname').textContent = q.id ? CS.good(q.id).name + ' for you!' : `${q.coins.toLocaleString('en')} coins for you`;
      const next = CS.giftOf(q.n + 1), prize = CS.GOODS.find((g) => g.days > q.n), at = prize && prize.days - q.n;
      $('dailyline').textContent = `${q.id ? `And ${q.coins} coins. It is yours, put it on in ${CS.good(q.id).kind === 'paint' ? 'Weapons' : 'My look'}. ` : ''}Tomorrow you get ${CS.giftWords(next)}.${prize && at > 1 ? ` ${at} more presents until: ${CS.giftName(prize.id)}.` : ''}`;
      $('dailyopen').textContent = 'Thank you!'; $('dailylater').hidden = true;
      if (q.id) app.sound.play('award', { vol: 1 });
      this.home();
      $('dailyopen').focus({ preventScroll: true });
    },
    /* A match begins, because a friend called for example: it asks again later. */
    dailyAway() { if ($('daily').hidden) return; $('daily').hidden = true; if (!this.gotDaily) this.dailySeen = 0; this.gotDaily = null; },
    dailyOff() { $('daily').hidden = true; if (this.gotDaily && this.at === 'shop') this.shop(); this.gotDaily = null; },
  });
})();
