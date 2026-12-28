/* Camera Shooter - the reward road: a page with a road on it, and a prize at every stop. Stars from playing take you along.
   What the prizes are, and how it is saved, is in progress.js. A new road begins every month.                               */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), SVG = 'http://www.w3.org/2000/svg';
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const draw = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const STAR = 'M12 2.200l3 6.300 6.900.900-5 4.800 1.200 6.900L12 17.800l-6.100 3.300 1.200-6.900-5-4.800 6.900-.900z', TICK = 'M5 12.500l4.500 4.500L19 7.500';
  CS.starIcon = () => { const s = draw('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'star' }); s.append(draw('path', { d: STAR })); return s; };
  const nameOf = (p) => (p.id ? CS.good(p.id).name : `${p.coins} coins`);
  const KIND = { paint: 'Gun paint', emote: 'Emote', win: 'Win effect', edge: 'Blade paint', hat: 'Hat', jacket: 'Jacket' };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Every month has a road of its own. What you reached on the old one and did not take yet comes along. */
    newRoad() {
      const { set } = this, m = CS.roadMonth();
      if (set.road.m >= m) return;
      if (set.road.m) for (const i of CS.roadWaits(this.progress(), set.road)) Object.assign(set, CS.takeStop(this.progress(), i, set.road).change);
      set.road = CS.roadFor(this.progress(), m);
      this.save();
    },
    get roadPrizes() { return CS.roadWaits(this.progress()); },
    /* While you play: say it when there is something to get. */
    roadTip() {
      this.newRoad();
      const { road } = this.set, n = CS.ROAD.filter((s) => CS.roadStars(this.set, road) >= s).length, was = this.milestone;
      this.milestone = n;
      if (this.idle || was === undefined || n <= was || road.m !== this.milestoneOf) { this.milestoneOf = road.m; return; }
      const p = CS.roadPrizes(road.m)[n - 1];
      this.hud.tip(`A prize waits on the reward road: ${nameOf(p)}`, 4.2);
      this.sound.play('award', { vol: 0.6 });
    },
    takePrize(i) {
      const got = CS.takeStop(this.progress(), i, this.set.road), { set } = this;
      if (!got) return null;
      Object.assign(set, got.change);
      set.more.stops = (set.more.stops || 0) + 1;
      this.sound.play('award', { vol: 0.9 });
      if (got.coins) this.sound.play('coin', { vol: 0.9 });
      if (i === CS.ROAD.length - 1) this.award('End of the Road');
      if (CS.GOODS.filter((q) => q.kind === 'emote' && set.own.includes(q.id)).length >= 5) this.award('Party Animal');
      this.missions(); this.save();
      return got;
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The button on the first screen: how far it is to the next prize. */
    roadDot() {
      const { app } = this; app.newRoad();
      const { road } = app.set, save = app.progress(), n = CS.roadWaits(save, road).length, stars = CS.roadStars(save, road), i = CS.ROAD.findIndex((s) => s > stars), from = i > 0 ? CS.ROAD[i - 1] : 0, bar = make('u'), go = $('toroad');
      bar.style.transform = `scaleX(${n || i < 0 ? 1 : (stars - from) / (CS.ROAD[i] - from)})`;
      go.classList.toggle('ready', n > 0);
      go.replaceChildren(CS.starIcon(), make('b', { textContent: 'Rewards' }), make('span', { textContent: n > 1 ? `${n} prizes for you` : n ? 'A prize for you' : i < 0 ? 'You got them all' : `${stars.toLocaleString('en')} of ${CS.ROAD[i].toLocaleString('en')} stars` }), make('em', {}, bar));
    },
    roadPage() {
      const { app } = this, { set } = app, list = $('roadlist');
      app.newRoad();
      const { road } = set, save = app.progress(), stars = CS.roadStars(save, road), waits = CS.roadWaits(save, road), days = Math.max(1, Math.ceil((CS.roadEnds(road.m) - Date.now()) / 864e5));
      $('roadstars').replaceChildren(CS.starIcon(), stars.toLocaleString('en'));
      $('roadstars').setAttribute('aria-label', `${stars} stars`);
      $('roadnote').textContent = `Play to get stars, and take a prize at every stop. This is the road of ${CS.roadName(road.m)}. The next one has other prizes and begins in ${days} ${days === 1 ? 'day' : 'days'}.`;
      const line = draw('svg', { class: 'way', 'aria-hidden': 'true' });
      list.replaceChildren(line, ...CS.roadPrizes(road.m).map((p, i) => {
        const bit = 1 << i, taken = Boolean(road.t & bit), ready = waits.includes(i), g = p.id && CS.good(p.id), coins = !g || (taken && road.x & bit), worn = taken && g && !coins && ['paint', 'edge', 'hat', 'win', 'jacket'].includes(g.kind);
        const on = worn && (g.kind === 'jacket' ? set.look === g.look : set[g.kind] === g.id), last = i === CS.ROAD.length - 1;
        const art = coins ? make('i', {}, CS.coinIcon()) : this.giftArt({ id: p.id });
        const b = make('button', { type: 'button', disabled: !ready && !worn }, art, make('b', { textContent: coins ? `${p.coins} coins` : g.name }), make('span', { textContent: ready ? 'Take it' : taken ? (worn ? (on ? 'Wearing it' : 'Put it on') : coins ? 'Got it' : 'Yours') : last ? `Only in ${CS.roadName(road.m)}` : coins ? '' : KIND[g.kind] }));
        b.setAttribute('aria-label', `Stop ${i + 1}, ${p.stars} stars: ${b.children[1].textContent}. ${ready ? 'Take it' : taken ? b.lastChild.textContent : 'Not there yet'}`);
        b.addEventListener('click', () => {
          app.sound.wake();
          if (worn) { this.tap(); app.wear(g.id); this.roadPage(); return; }
          const got = app.takePrize(i);
          if (!got) return;
          this.toast(got.id ? `${CS.giftName(got.id)} is yours` : got.had ? `You have the ${CS.good(got.had).name} already, so here are ${got.coins} coins` : `${got.coins} coins for you`);
          this.roadPage();
          const next = list.querySelector('.ready button') || list.children[i + 1].firstChild; next.focus({ preventScroll: true });
        });
        const sign = make('em', {}, CS.starIcon(), p.stars.toLocaleString('en'));
        const li = make('li', { className: [ready && 'ready', taken && 'taken', stars >= p.stars && 'past', last && 'last'].filter(Boolean).join(' ') }, b, sign);
        if (taken) { const t = draw('svg', { viewBox: '0 0 24 24', class: 'tick', 'aria-hidden': 'true' }); t.append(draw('path', { d: TICK })); li.append(t); }
        return li;
      }));
      $('roadhow').replaceChildren(...CS.STARS.map((q) => make('li', {}, make('b', {}, CS.starIcon(), String(q.n)), make('span', { textContent: q.text }))));
      if (!this.roadWatch) { this.roadWatch = new ResizeObserver(() => { if (this.at === 'road') this.pave(); }); this.roadWatch.observe(list); }
      this.pave();
    },
    /* Lay the road: past every stop, to the side, down, and back again. */
    pave() {
      const { set } = this.app, list = $('roadlist'), line = list.firstElementChild, all = [...list.querySelectorAll('li')], wide = list.clientWidth;
      if (!all.length || !wide) return;
      const cols = wide >= 600 ? 5 : 3, stars = CS.roadStars(this.app.progress(), set.road);
      list.style.setProperty('--cols', cols);
      all.forEach((li, i) => { const row = Math.floor(i / cols), at = i % cols; li.style.gridRow = row + 1; li.style.gridColumn = (row % 2 ? cols - 1 - at : at) + 1; });
      /* Where the signs are, and how far along the road each of them is. */
      const spot = all.map((li) => { const e = li.querySelector('em'); return { x: li.offsetLeft + e.offsetLeft + e.offsetWidth / 2, y: li.offsetTop + e.offsetTop + e.offsetHeight / 2 }; });
      const pad = parseFloat(getComputedStyle(list).paddingLeft), edge = pad / 2, R = Math.min(20, pad * 0.75), bend = (Math.PI * R) / 2, marks = [];
      let d = `M0 ${spot[0].y}`, far = 0, x = 0;
      spot.forEach((p, i) => {
        if (i && p.y !== spot[i - 1].y) {
          const right = Math.floor(i / cols) % 2 === 1, side = right ? wide - edge : edge, way = right ? 1 : -1, y = spot[i - 1].y;
          d += ` H${side - way * R} Q${side} ${y} ${side} ${y + R} V${p.y - R} Q${side} ${p.y} ${side - way * R} ${p.y}`;
          far += Math.abs(side - way * R - x) + p.y - y - 2 * R + bend * 1.033 * 2; x = side - way * R;
        }
        d += ` H${p.x}`; far += Math.abs(p.x - x); x = p.x; marks.push(far);
      });
      const n = CS.ROAD.findIndex((s) => s > stars), from = n > 0 ? CS.ROAD[n - 1] : 0, back = n > 0 ? marks[n - 1] : 0, done = n < 0 ? marks[marks.length - 1] : back + ((stars - from) / (CS.ROAD[n] - from)) * (marks[n] - back);
      const tall = list.clientHeight, path = (kind, more = {}) => draw('path', { class: kind, d, ...more });
      line.setAttribute('viewBox', `0 0 ${wide} ${tall}`); line.setAttribute('width', wide); line.setAttribute('height', tall);
      const gold = path('gold'), end = path('gold');
      line.replaceChildren(path('side'), path('tar'), gold, path('dash'));
      /* The real length can be a little different from what was worked out for the bends. */
      const whole = gold.getTotalLength(), k = whole / marks[marks.length - 1];
      gold.setAttribute('stroke-dasharray', `${done * k} ${whole * 2}`);
      if (done > 0 && n >= 0) { const at = end.getPointAtLength ? gold.getPointAtLength(done * k) : null; if (at) { const g = draw('g', { class: 'here', transform: `translate(${at.x} ${at.y})` }); g.append(draw('circle', { r: 11 }), draw('path', { d: 'M0 -5.500l1.700 3.500 3.800.500-2.800 2.700.700 3.800L0 3.200l-3.400 1.800.700-3.800-2.800-2.700 3.800-.500z' })); line.append(g); } }
    },
    /* Under the score: a prize that waits for you goes before the next gun. */
    roadNext(b) {
      const { app } = this, i = app.roadPrizes[0];
      if (i === undefined) return false;
      const p = CS.roadPrizes(app.set.road.m)[i], n = app.roadPrizes.length;
      b.replaceChildren(p.id ? this.giftArt({ id: p.id }) : make('i', {}, CS.coinIcon()), make('b', { textContent: n > 1 ? `${n} prizes wait for you` : `A prize waits for you: ${nameOf(p)}` }), make('span', { textContent: 'Take it on the reward road.'.replace('it', n > 1 ? 'them' : 'it') }));
      b.dataset.go = 'road';
      return true;
    },
  });
})();
