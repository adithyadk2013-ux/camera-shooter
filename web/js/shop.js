/* Camera Shooter - the shop of the day, the free coins of the day, and emotes that move when you tap them.
   It adds to the menu in menu.js. What things cost, and what is on offer on which day, is in progress.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id);
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const LOOP = 'M8 5.500v13l10.500-6.500z';

  /* Somebody doing an emote, as a row of small pictures: times is a list of seconds. draw(canvas, i) gets each one. */
  CS.takeMoves = function (renderer, id, look, times, draw) {
    const T = window.THREE, W = 300, H = 230, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.1, 40), b = new CS.Body('human', look % CS.BARE + CS.BARE);
    const key = new T.DirectionalLight('#fff4e2', 3.2), back = new T.DirectionalLight('#cfe2ea', 1.6);
    key.position.set(-2, 3, 3); back.position.set(2.5, 2, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8), b.root);
    cam.position.set(0, 1.7, 8.1); cam.lookAt(0, 1.24, 0);
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    times.forEach((t, i) => {
      CS.pose(b, { kind: 'human', look: 0, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0, act: { id, t } }, t);
      b.root.rotation.y = 0.35;
      b.root.updateMatrixWorld(true);
      renderer.clear();
      renderer.render(scene, cam);
      draw(renderer.domElement, i, W, H);
    });
    scene.remove(b.root);
    b.dispose();
  };
  /* The moment that shows best what an emote is. */
  const BEST = { wave: 1, clap: 0.95, thumbs: 0.8, shrug: 0.9, bow: 1.1, cheer: 0.8, salute: 1, bounce: 0.6, strong: 0.6, chicken: 1, robot: 1.2, twirl: 1.2, flip: 0.78, moonwalk: 0.7, groove: 0.9, headspin: 1.6, sparks: 1.1, float: 2, point: 1, facepalm: 1.2, laugh: 1, dab: 0.5, guitar: 1.3, pushups: 1.2, floss: 0.72, kick: 0.78, cartwheel: 0.6, kicks: 0.6, rat: 1.2, hearts: 1.5, thunder: 0.9 };

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    emotePics(list) {
      const { app } = this, { pics } = app, paper = document.createElement('canvas'), g = paper.getContext('2d');
      for (const q of list) CS.takeMoves(app.renderer, q.emote, app.set.look, [BEST[q.emote] || 1], (from, i, w, h) => { paper.width = w; paper.height = h; g.drawImage(from, 0, 0); pics[q.id] = paper.toDataURL('image/png'); });
    },
    /* Tap the picture and it moves: worked out in one go, then shown like a film, twice. */
    moving(q, art) {
      const { app } = this, all = CS.actTime(q.emote), n = Math.min(44, Math.round(all * 11)), film = [], show = make('canvas', { width: 300, height: 230 }), g = show.getContext('2d');
      CS.takeMoves(app.renderer, q.emote, app.set.look, Array.from({ length: n }, (_, i) => (i / 11)), (from, i, w, h) => { const c = make('canvas', { width: w, height: h }); c.getContext('2d').drawImage(from, 0, 0); film.push(c); });
      app.fit();
      const img = art.querySelector('img');
      img.replaceWith(show);
      art.classList.add('on');
      const from = performance.now(), step = () => {
        const i = Math.floor(((performance.now() - from) / 1000) * 11);
        if (i >= n * 2 || !show.isConnected) { show.replaceWith(img); art.classList.remove('on'); return; }
        g.clearRect(0, 0, 300, 230); g.drawImage(film[i % n], 0, 0);
        requestAnimationFrame(step);
      };
      step();
      const s = CS.EMOTE_SOUND[q.emote]; if (s) app.sound.play(s[0], { vol: 0.5, vary: 0 });
    },
    /* The picture of an emote is a button of its own. */
    emoteArt(g) {
      const b = make('button', { className: 'film', type: 'button' }, make('img', { src: this.picture(g), alt: '' }));
      b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LOOP}"/></svg>`);
      b.setAttribute('aria-label', `Watch ${CS.goodName(g)}`);
      b.addEventListener('click', () => { if (b.classList.contains('on')) return; this.app.sound.wake(); this.moving(g, b); });
      return b;
    },
    /* Today: your free coins, then four things that cost less than usual. One of them is only there now and then. */
    today(box, cash) {
      const { app } = this, day = CS.today(), q = CS.giftNow(app.set.gift, day), next = CS.giftNow({ d: day, n: q.ready ? q.n : (app.set.gift || {}).n || 1 }, day + 1);
      const go = make('button', { className: q.ready ? 'main' : '', id: 'gift', disabled: !q.ready });
      if (q.ready) go.append('Take', cash(q.coins)); else go.append('Come back tomorrow');
      go.addEventListener('click', () => { app.sound.wake(); const got = app.takeGift(); if (got) this.toast(`${got} coins for you`); this.shop(); });
      const row = make('em');
      const days = q.ready ? q.n - 1 : (app.set.gift || {}).n || 1;
      for (let i = 0; i < 7; i++) row.append(make('i', { className: i < Math.min(7, days) ? 'on' : '' }));
      row.setAttribute('aria-label', `${days} ${days === 1 ? 'day' : 'days'} in a row`);
      box.append(make('li', { className: 'gift' }, make('b', { textContent: 'Free coins of the day' }, row), make('span', { textContent: q.ready ? 'You get more for every day in a row, up to 200.' : `Tomorrow you get ${next.coins}. Miss a day and it starts again at 50.` }), go));
      for (const s of CS.salesOf(day)) box.append(this.card(CS.good(s.id), day));
      const end = new Date(); end.setHours(24, 0, 0, 0);
      const left = Math.max(1, Math.round((end - Date.now()) / 60000)), h = Math.floor(left / 60), m = left % 60;
      return `New offers in ${h ? h + ' h ' : ''}${m} min.`;
    },
    /* Emotes in groups, from common to mythic. */
    emotes(box) {
      for (const [id, t] of Object.entries(CS.TIERS)) {
        const all = CS.GOODS.filter((g) => g.kind === 'emote' && g.tier === id);
        if (!all.length) continue;
        const head = make('li', { className: 'group' }, make('h3', { textContent: t.name }));
        head.style.setProperty('--tier', t.color);
        box.append(head, ...all.map((g) => this.card(g)));
      }
    },
  });

  (CS.ADDONS = CS.ADDONS || []).push({
    takeGift() {
      const { set } = this, q = CS.giftNow(set.gift);
      if (!q.ready) return 0;
      set.gift = { d: q.d, n: q.n };
      set.more.bonus = (set.more.bonus || 0) + q.coins;
      this.sound.play('coin', { vol: 1 });
      this.missions();
      this.save();
      return q.coins;
    },
  });
})();
