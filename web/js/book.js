/* Camera Shooter - the monster book, new in version 3.8: a page for every enemy and every boss. A page opens when you beat the first one,
   and it gets more stars the more of them you beat. What you beat before there was a book counts too. The numbers are in progress.js. */
(function () {
  const CS = window.CS, T = window.THREE, $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  /* When they first come in the waves, and what helps. The test looks whether the waves are still right. */
  const ABOUT = {
    zombie: [1, 'Slow, but never alone. A shot in the head counts double.'],
    runner: [3, 'Runs at you, low and fast. Walk backwards and shoot.'],
    drone: [1, 'Flies and shoots. Its red eye lights up just before, so step aside.'],
    brute: [3, 'Big and strong. Stay away from its fists and throw something at it.'],
    spitter: [4, 'Spits green goo from far away. When its belly glows, move.'],
    riot: [7, 'Its shield stops bullets from the front. Go round it, throw something, or use a blade.'],
    leaper: [6, 'It ducks, and then it jumps at you. Step aside when it goes down.'],
    exploder: [4, 'It lights up and explodes. Shoot it while it stands between the others.'],
    ghost: [6, 'You can hardly see it, and walls do not stop it. Listen for it.'],
    medic: [8, 'Hides behind the others and makes them healthy again. Beat it first.'],
    splitter: [2, 'When it goes down, two little ones come out. Do not stand too close.'],
  };
  const TIPS = {
    arena: 'It throws rocks. Hit the glowing core in its chest.', station: 'Its snowballs make you slow. Keep moving, and keep something between you.', desert: 'His orbs come slowly. Slip between them.',
    neon: 'When its eye lights up, a laser comes. Get behind something.', moon: 'It jumps high and lands hard. Run when it leaves the ground.', jungle: 'It hits the ground and a ring runs out. Jump over it.',
    ship: 'He throws bombs. Run from the smoke.', park: 'The pies fly low and fast. Slide under them.', volcano: 'Red rings show where the fire comes down. Get out of them.', castle: 'He scrapes his foot, then he charges. Step aside.',
    candy: 'Its gumballs roll along the ground. Jump over them.', deep: 'The water turns and pulls you in. Run outwards.', mall: 'Turn round before his lamp flashes, or you see nothing.', school: 'His books fly after you. Dodge late, or hide behind a wall.', orbit: 'Two beams go round him. Jump over them.',
    bedroom: 'His yo-yo rolls out and comes back. Jump over it twice.', train: 'Steam comes out of the lines on the floor. Stand between them, then change places.', hospital: 'His bottles leave puddles. Do not stand still, and do not step in them.', stadium: 'His ball comes back from every wall. Jump, or get behind something.', islands: 'When it lifts its wings, get behind something, or the storm blows you away.',
    house: 'He serves five plates at once. Slip through the gaps, or fall onto the ceiling.', times: 'He puts a clock where you stand, and it goes off. Keep moving, and never go back.',
    museum: 'He stamps, and three rows of bones shoot up. Stand between two rows.', mine: 'He digs himself in, and nothing can hit him. Run until he jumps out.', pixel: 'The snake only turns corners. Run, or jump over it.',
  };
  CS.pageAbout = (p) => (p.kind === 'boss' ? { name: CS.BOSSES[p.at].name, tip: TIPS[p.at], at: p.at } : { name: CS.ENEMIES[p.kind].name, tip: ABOUT[p.kind][1], wave: ABOUT[p.kind][0] });
  const MOVE = { drone: ['charge', 0.75], spitter: ['charge', 0.7], medic: ['charge', 0.9], exploder: ['charge', 0.85] }, VOICE = { drone: 'charge', brute: 'grunt', runner: 'shriek', leaper: 'shriek', ghost: 'ghostly', splitter: 'squelch', exploder: 'gurgle', boss: 'roar', spitter: 'gurgle' };
  const DARK = new T.MeshBasicMaterial({ color: '#0c1215', toneMapped: false }), SIDE = 0.5;

  /* What it looks like at one moment. act: { is: its state, t, takes, trick } */
  const beast = (p, t, act) => ({ kind: p.kind, look: p.look, base: p.at, pace: 0, speed: 0, yaw: 0, vx: 0, vy: 0, vz: 0, n: 0, next: 0, flash: 0, state: act ? act.is : 'move', t: act ? act.t : t, trick: act && act.trick, done: false, up: 0 });
  /* Everybody fits on the same stage: the tall ones shrink, the little ones stay little. */
  const fit = (b, p) => {
    b.root.scale.setScalar(1); b.root.position.set(0, 0, 0); b.root.rotation.y = 0; b.root.updateMatrixWorld(true); b.mesh.computeBoundingBox();
    const box = b.mesh.boundingBox.clone().applyMatrix4(b.mesh.matrixWorld), high = box.max.y - box.min.y, wide = 2 * Math.max(-box.min.x, box.max.x, (box.max.z - box.min.z) / 2);
    return { size: Math.min(1.98 / high, 1.95 / wide, p.kind === 'drone' ? 1.5 : 1.12), low: box.min.y, high };
  };

  class Stage extends CS.Mirror {
    constructor(app) { super(app); this.place = 'bookstage'; this.ring.set('#cf2a1c'); this.pics = app.beastPics || (app.beastPics = {}); this.yaw = SIDE; }
    /* Which one stands here, and whether you know it already. */
    set(p, known) {
      if (this.body) { this.scene.remove(this.body.root); this.body.dispose(); }
      this.p = p; this.act = null; this.known = known;
      const b = (this.body = new CS.Body(p.kind, p.look)); b.mesh.castShadow = b.mesh.receiveShadow = known && p.kind !== 'ghost';
      if (!known) { b.own1 = b.mesh.material; b.mesh.material = DARK; }
      CS.pose(b, beast(p, this.t), this.t); this.lie = fit(b, p);
      this.scene.add(b.root); this.yaw = SIDE - 1.4; this.aim = SIDE; this.idle = 0; this.ring.set(known ? (p.kind === 'boss' ? '#ffb52e' : '#cf2a1c') : '#5b676b');
    }
    move() {
      const { p } = this; if (this.act || !p) return false;
      const def = CS.ENEMIES[p.kind], [is, takes] = MOVE[p.kind] || ['attack', def.swing];
      this.act = { is, t: 0, takes };
      if (p.kind === 'boss') { this.turnN = (this.turnN || 0) + 1; const trick = CS.BOSSES[p.at].trick, q = CS.TRICKS[trick]; this.act = [{ is: 'throw', t: 0, takes: q ? q.takes : 1.7, trick }, { is: 'roar', t: 0, takes: 1.6 }, { is: 'attack', t: 0, takes: def.swing }][(this.turnN - 1) % 3]; }
      this.aim = SIDE; return true;
    }
    step(dt, rect) {
      const { app, body: b, cam, p } = this, r = app.renderer, w = innerWidth, h = innerHeight;
      this.t += dt; this.idle += dt;
      if (this.queue.length) this.shoot();
      if (!rect.width || !rect.height || !b) return;
      if (this.held) this.speed = 0;
      else if (this.aim !== null) { let d = (this.aim - this.yaw) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.yaw += d * (1 - Math.exp(-dt * 6)); if (Math.abs(d) < 0.01) this.aim = null; } else { this.yaw += this.speed * dt; this.speed *= Math.exp(-dt * 3); if (this.idle > 5 && !app.calm) this.yaw += dt * 0.35 * Math.min(1, this.idle - 5); }
      if (this.act && (this.act.t += dt) > this.act.takes) this.act = null;
      CS.pose(b, beast(p, this.t, this.act), this.t);
      const { size, low } = this.lie, fly = p.kind === 'drone' ? 0.92 + Math.sin(this.t * 1.7) * 0.05 : 0;
      b.root.scale.setScalar(size); b.root.position.y = fly - low * size; b.root.rotation.y = this.yaw;
      this.glow.material.color.lerp(this.ring, 1 - Math.exp(-dt * 6));
      const top = 2.16, floor = -0.3, wide = 2.1, half = Math.tan((cam.fov * Math.PI) / 360), far = Math.max(((top - floor) * h) / rect.height, (wide * h) / rect.width) / 2 / half;
      cam.aspect = w / h; cam.position.set(0, (top + floor) / 2 + far * 0.1, far); cam.lookAt(0, (top + floor) / 2, 0);
      cam.setViewOffset(w, h, w / 2 - (rect.left + rect.width / 2), h / 2 - (rect.top + rect.height / 2), w, h);
      r.clear(); r.render(this.scene, cam);
    }
    /* The small pictures, one at a time. */
    shoot() {
      if ((this.beat = (this.beat || 0) + 1) % 2) return;
      let next; while ((next = this.queue.shift()) && !next.img.isConnected);
      if (!next) return;
      const { p, known } = next.q, r = this.app.renderer, W = 104, H = 104, k = r.getPixelRatio(), paper = this.paper || (this.paper = make('canvas')), b = new CS.Body(p.kind, p.look), eye = this.eye;
      if (!known) { b.own1 = b.mesh.material; b.mesh.material = DARK; }
      CS.pose(b, beast(p, 1.3), 1.3);
      const { size, low, high } = fit(b, p), tall = high * size;
      b.root.scale.setScalar(size); b.root.position.y = -low * size; b.root.rotation.y = SIDE - 0.08;
      this.small.add(b.root); b.root.updateMatrixWorld(true);
      eye.aspect = W / H; const far = Math.max(tall, 1.2) * 1.12 / 2 / Math.tan((eye.fov * Math.PI) / 360); eye.position.set(0, tall / 2 + far * 0.08, far + 0.3); eye.lookAt(0, tall / 2, 0); eye.updateProjectionMatrix();
      r.setScissorTest(true); r.setScissor(0, 0, W, H); r.setViewport(0, 0, W, H);
      r.clear(); r.render(this.small, eye);
      const src = r.domElement, pw = Math.round(W * k), ph = Math.round(H * k);
      if (paper.width !== pw) { paper.width = pw; paper.height = ph; }
      const g = paper.getContext('2d'); g.clearRect(0, 0, pw, ph); g.drawImage(src, 0, src.height - ph, pw, ph, 0, 0, pw, ph);
      r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
      this.pics[next.key] = next.img.src = paper.toDataURL('image/png');
      this.small.remove(b.root); if (b.own1) b.own1.dispose(); if (known) b.dispose(); else b.mesh.skeleton.dispose();
    }
    dispose() { const { body: b } = this; if (b && b.own1) { b.mesh.material = b.own1; } super.dispose(); }
  }
  CS.BeastStage = Stage;

  const starsOf = (n, of = 3) => { const s = make('em', { className: 'stars' }); for (let i = 0; i < of; i++) s.append(make('i', { className: i < n ? 'on' : '' })); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${n} of ${of} stars`); return s; };
  const speedOf = (p) => { const v = p.kind === 'boss' ? CS.ENEMIES.boss.speed * (CS.BOSSES[p.at].speed || 1) : CS.ENEMIES[p.kind].speed; return v < 0.9 ? 'Slow' : v < 1.5 ? 'Normal' : v < 2.3 ? 'Fast' : 'Very fast'; };

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    bookStart() {
      $('tobook').addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.open('book'); });
      this.lookHands($('bookstage'), () => this.bookMove());
    },
    bookPage() {
      const { app } = this, save = app.set, m = (app.mirror = app.mirror || new Stage(app)), list = $('booklist'), n = CS.pagesIn(save);
      document.body.classList.add('mirror');
      app.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('bookcount').textContent = `${n} of ${CS.PAGES.length}`;
      list.textContent = '';
      list.append(make('div', { className: 'prizes' }, ...CS.GOODS.filter((g) => g.pages).map((g) => {
        const got = n >= g.pages, row = make('div', { className: got ? 'got' : '' }, make('img', { src: this.picture(g), alt: '' }), make('p', {}, make('b', { textContent: CS.goodName(g) }), make('span', { textContent: got ? 'Yours. Put it on in My look.' : `Your prize for ${g.pages === CS.PAGES.length ? 'all ' : ''}${g.pages} pages` })));
        const bar = make('i'); bar.style.transform = `scaleX(${Math.min(1, n / g.pages)})`; if (!got) row.append(make('div', { className: 'bar' }, bar));
        return row;
      })));
      for (const [title, want] of [['Enemies', (p) => p.kind !== 'boss'], ['Bosses', (p) => p.kind === 'boss']]) {
        const box = make('div', { className: 'beasts' }); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', title);
        for (const p of CS.PAGES.filter(want)) {
          const { stars } = CS.pageOf(save, p), known = stars > 0, { name } = CS.pageAbout(p), img = make('img', { alt: '', decoding: 'async' }), b = make('button', { type: 'button', className: known ? '' : 'dark' }, img, make('b', { textContent: known ? name : '?' }), starsOf(stars, p.stars.length));
          b.setAttribute('role', 'radio'); if (!known) b.setAttribute('aria-label', 'A page you have not opened yet');
          b.page = p;
          b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.bookOpen(p); });
          box.append(b);
          m.want(`${p.id}:${known}`, { p, known }, img);
        }
        list.append(make('h3', { textContent: title }), box);
      }
      /* The page you had open, or the newest thing you know. */
      this.bookOpen(this.beast || CS.PAGES.find((p) => CS.pageOf(save, p).stars) || CS.PAGES[0], true);
    },
    bookOpen(p, quiet) {
      const { app } = this, m = app.mirror, { n, stars } = CS.pageOf(app.set, p), known = stars > 0, { name, tip, wave, at } = CS.pageAbout(p), def = CS.ENEMIES[p.kind], box = $('bookpage'), where = at ? CS.MAPS[at].name : `Wave ${wave}`;
      this.beast = p; m.set(p, known);
      for (const b of $('booklist').querySelectorAll('.beasts button')) { b.setAttribute('aria-checked', b.page === p); if (b.page === p && quiet) b.scrollIntoView({ block: 'nearest' }); }
      if (quiet) $('booklist').scrollTop = 0;
      const next = p.stars[stars], left = next - n, fact = (k, v) => make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: v }));
      box.replaceChildren(make('h3', {}, known ? name : 'Not in your book yet', starsOf(stars, p.stars.length)), make('p', { textContent: known ? tip : at ? `Beat the boss of this map, and the page opens: ${CS.MAPS[at].name}.` : `Beat one, and the page opens. They come from wave ${wave} on.` }));
      if (known) box.append(make('dl', {}, fact('You beat', n.toLocaleString('en')), fact('Health', def.hp.toLocaleString('en')), fact('Hits for', def.dmg), fact('Speed', speedOf(p)), fact(at ? 'Lives in' : 'First comes', where)));
      box.append(make('small', { textContent: next ? (known ? `${left.toLocaleString('en')} more for the next star.` : '') : 'All three stars. You know everything about it.' }));
      $('bookhint').hidden = !known;
      $('bookstage').setAttribute('aria-label', known ? `${name}. Drag to turn, tap to see a move.` : 'A dark shape');
      if (!quiet && known) this.beastCry(p, 0.5);
    },
    beastCry(p, vol) { this.app.sound.play(VOICE[p.kind] || 'moan1', { vol, vary: 0.04 }); },
    bookMove() { const { app } = this, m = app.mirror; if (!m || !m.known || !m.move()) return; app.sound.wake(); this.beastCry(m.p, 0.7); },
  });

  (CS.ADDONS = CS.ADDONS || []).push({
    /* A new page or a new star, said while you play. */
    pageNews(id) {
      const p = CS.PAGES.find((q) => q.id === id); if (!p || this.training) return;
      const { n, stars } = CS.pageOf(this.set, p); if (!p.stars.includes(n)) return;
      const { name } = CS.pageAbout(p), prize = stars === 1 && CS.GOODS.find((g) => g.pages === CS.pagesIn(this.set));
      if (prize) { this.hud.banner(CS.goodName(prize), `Your prize for ${prize.pages} pages in the monster book`, 4.5); this.sound.play('award', { vol: 1 }); } else this.hud.tip(stars === 1 ? `New in the monster book: ${name}` : `Monster book: ${stars === p.stars.length ? 'the last' : 'another'} star for ${name}`, 3.2);
    },
  });
})();
