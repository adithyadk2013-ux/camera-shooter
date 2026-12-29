/* Camera Shooter - the shop of the day, the free coins of the day, and emotes that move when you tap them.
   It adds to the menu in menu.js. What things cost, and what is on offer on which day, is in progress.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id);
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const LOOP = 'M8 5.500v13l10.500-6.500z';

  /* Somebody doing an emote, as a row of small pictures: times is a list of seconds. draw(canvas, i) gets each one. */
  CS.takeMoves = function (renderer, id, look, times, draw, hat = '') {
    const T = window.THREE, W = 300, H = 230, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.1, 40), b = new CS.Body('human', look % CS.BARE + CS.BARE);
    const key = new T.DirectionalLight('#fff4e2', 3.2), back = new T.DirectionalLight('#cfe2ea', 1.6);
    key.position.set(-2, 3, 3); back.position.set(2.5, 2, -3);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8), b.root);
    cam.position.set(0, 1.7, 8.1); cam.lookAt(0, 1.24, 0);
    b.wear(hat, look);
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
  const BEST = { wave: 1, clap: 0.95, thumbs: 0.8, shrug: 0.9, bow: 1.1, cheer: 0.8, salute: 1, bounce: 0.6, strong: 0.6, chicken: 1, robot: 1.2, twirl: 1.2, flip: 0.78, moonwalk: 0.7, groove: 0.9, headspin: 1.6, sparks: 1.1, float: 2, point: 1, facepalm: 1.2, laugh: 1, dab: 0.5, guitar: 1.3, pushups: 1.2, floss: 0.72, kick: 0.78, cartwheel: 0.6, kicks: 0.6, rat: 1.2, hearts: 1.5, thunder: 0.9, glow: 1.9, aura: 6.3 };

  /* A win effect in a small dark scene of its own, with a zombie that falls over: ids one after the other, each at the seconds in times. */
  CS.takeWins = function (renderer, ids, times, draw, W = 300, H = 230) {
    const T = window.THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(38, W / H, 0.1, 60), key = new T.DirectionalLight('#fff4e2', 2.6), STEP = 1 / 30;
    scene.fog = new T.FogExp2('#1a2230', 0);
    scene.background = new T.Color('#141b28');
    key.position.set(-2, 3, 3);
    const floor = new T.Mesh(new T.CircleGeometry(7, 40), new T.MeshLambertMaterial({ color: '#2a3140', fog: false }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(key, new T.HemisphereLight('#9fb4d8', '#2a2f3a', 1.5), floor);
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    ids.forEach((id, n) => {
      /* The small ones from close by, the ones that go up high from further back. */
      const near = ['confetti', 'snow', 'hearts', 'coins', 'powder', 'bats', 'gifts'].includes(id);
      cam.position.set(0, near ? 1.9 : 2.3, near ? 5.6 : 8.4); cam.lookAt(0, near ? 1.45 : 2.15, 0);
      const fx = new CS.Fx({ scene, quality: 'high' }), body = new CS.Body('zombie', 3), dead = { body, kind: 'zombie', t: 0, back: -1, spin: 1, y: 0, x: 0, z: 0 };
      fx.eye = cam.position; fx.eyeX = cam.position.x; fx.eyeZ = cam.position.z;
      scene.add(body.root);
      CS.pose(body, { kind: 'zombie', look: 3, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0 }, 0);
      fx.show.win(id, 0, 0, 0);
      let t = 0;
      times[n].forEach((at, i) => {
        while (t < at - 1e-4) { fx.update(STEP, cam.position); if (body.root.visible && !CS.poseDead(body, dead, STEP)) body.root.visible = false; t += STEP; }
        body.root.updateMatrixWorld(true);
        renderer.clear();
        renderer.render(scene, cam);
        draw(renderer.domElement, id, i, W, H);
      });
      scene.remove(body.root); body.dispose(); fx.dispose();
    });
    floor.geometry.dispose(); floor.material.dispose();
    /* The next picture starts with an empty page again, not with this dark one. */
    renderer.setClearColor(renderer.getClearColor(new T.Color()), renderer.getClearAlpha());
  };
  const PEAK = { confetti: 0.34, snow: 0.3, hearts: 0.7, coins: 0.36, stars: 1.1, bolt: 0.1, rocket: 0.86, rainbow: 0.5, hole: 0.8, year: 0.55, glow: 0.75, powder: 0.62, bats: 0.8, lamps: 1.1, gifts: 0.72 }, LASTS = 2.3;

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    winPics(list) {
      const { app } = this, paper = document.createElement('canvas'), g = paper.getContext('2d');
      CS.takeWins(app.renderer, list.map((q) => q.win), list.map((q) => [PEAK[q.win] || 0.5]), (from, id, i, w, h) => { paper.width = w; paper.height = h; g.drawImage(from, 0, 0); app.pics['w-' + id] = paper.toDataURL('image/jpeg', 0.9); });
    },
    emotePics(list) {
      const { app } = this, { pics } = app, paper = document.createElement('canvas'), g = paper.getContext('2d');
      for (const q of list) CS.takeMoves(app.renderer, q.emote, app.set.look, [BEST[q.emote] || 1], (from, i, w, h) => { paper.width = w; paper.height = h; g.drawImage(from, 0, 0); pics[q.id] = paper.toDataURL('image/png'); }, app.set.hat);
    },
    /* Tap the picture and it moves: worked out in one go, then shown like a film, twice. */
    moving(q, art) {
      const { app } = this, all = q.win ? LASTS : CS.actTime(q.emote), rate = q.win ? 15 : 11, n = Math.min(44, Math.round(all * rate)), film = [], show = make('canvas', { width: 300, height: 230 }), g = show.getContext('2d'), times = Array.from({ length: n }, (_, i) => i / rate);
      const keep = (from, w, h) => { const c = make('canvas', { width: w, height: h }); c.getContext('2d').drawImage(from, 0, 0); film.push(c); };
      if (q.win) CS.takeWins(app.renderer, [q.win], [times], (from, id, i, w, h) => keep(from, w, h));
      else CS.takeMoves(app.renderer, q.emote, app.set.look, times, (from, i, w, h) => keep(from, w, h), app.set.hat);
      app.fit();
      const img = art.querySelector('img');
      img.replaceWith(show);
      art.classList.add('on');
      const from = performance.now(), step = () => {
        const i = Math.floor(((performance.now() - from) / 1000) * rate);
        if (i >= n * 2 || !show.isConnected) { show.replaceWith(img); art.classList.remove('on'); return; }
        g.clearRect(0, 0, 300, 230); g.drawImage(film[i % n], 0, 0);
        requestAnimationFrame(step);
      };
      step();
      const s = q.win ? [{ confetti: 'popper', snow: 'freeze', coins: 'coin', bolt: 'zap', rocket: 'whistle', hole: 'charge', year: 'popper', glow: 'splash', powder: 'poof', bats: 'whirl', lamps: 'whistle', gifts: 'popper' }[q.win] || 'twinkle'] : CS.EMOTE_SOUND[q.emote]; if (s) app.sound.play(s[0], { vol: 0.5, vary: 0 });
    },
    /* The picture of an emote is a button of its own. */
    emoteArt(g) {
      const b = make('button', { className: 'film', type: 'button' }, make('img', { src: this.picture(g), alt: '' }));
      b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LOOP}"/></svg>`);
      b.setAttribute('aria-label', `Watch ${CS.goodName(g)}`);
      b.addEventListener('click', () => { if (b.classList.contains('on')) return; this.app.sound.wake(); this.moving(g, b); });
      return b;
    },
    /* Today: your present, then four things that cost less than usual. One of them is only there now and then. */
    today(box, cash) {
      const { app } = this, day = CS.today(), q = CS.giftNow(app.set.gift, day), prize = CS.GOODS.find((g) => g.days >= q.n), wait = prize && prize.days - q.n + (q.ready ? 0 : 1);
      const go = make('button', { className: q.ready ? 'main' : '', id: 'gift', disabled: !q.ready, textContent: q.ready ? 'Open it' : 'Come back tomorrow' });
      go.addEventListener('click', () => { app.sound.wake(); this.tap(); this.dailyShow(); });
      const row = make('em'), had = (q.n - 1) % CS.WEEK;
      for (let i = 0; i < CS.WEEK; i++) row.append(make('i', { className: i < had ? 'on' : '' }));
      row.setAttribute('role', 'img'); row.setAttribute('aria-label', `${had} of ${CS.WEEK} presents of this week`);
      const later = prize && wait > 0 ? ` ${CS.giftName(prize.id)} is in present ${prize.days}.` : '';
      box.append(make('li', { className: 'gift' }, make('b', { textContent: 'Your present of the day' }, row), make('span', { textContent: q.ready ? `Present ${q.n} is waiting for you.${later}` : `Tomorrow you get ${CS.giftWords(q)}.${later}` }), go));
      this.season(box);
      for (const s of CS.salesOf(day)) box.append(this.card(CS.good(s.id), day));
      const end = new Date(); end.setHours(24, 0, 0, 0);
      const left = Math.max(1, Math.round((end - Date.now()) / 60000)), h = Math.floor(left / 60), m = left % 60;
      return `New offers in ${h ? h + ' h ' : ''}${m} min.`;
    },
    /* Emotes in groups, from common to mythic. */
    emotes(box) {
      for (const [id, t] of Object.entries(CS.TIERS)) {
        const all = CS.GOODS.filter((g) => g.kind === 'emote' && g.tier === id && (!g.owner || CS.owned(this.app.set).includes(g.id)));
        if (!all.length) continue;
        const head = make('li', { className: 'group' }, make('h3', { textContent: t.name }));
        head.style.setProperty('--tier', t.color);
        box.append(head, ...all.map((g) => this.card(g)));
      }
    },
  });

  (CS.ADDONS = CS.ADDONS || []).push({
    /* What was in it, or nothing if you had it already. */
    takeGift() {
      const { set } = this, q = CS.giftNow(set.gift);
      if (!q.ready) return null;
      set.gift = { d: q.d, n: q.n };
      set.more.gifts = Math.max(set.more.gifts || 0, q.n);
      set.more.bonus = (set.more.bonus || 0) + q.coins;
      this.sound.play('coin', { vol: 1 });
      this.missions();
      this.save();
      return q;
    },
  });
})();
