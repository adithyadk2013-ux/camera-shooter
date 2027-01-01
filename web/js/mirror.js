/* Camera Shooter - "My look", new in version 3.5: you stand on a small stage, you turn yourself round with a finger or the mouse, and
   you try on every outfit, jacket, hat and backpack before you buy it. The pictures on the buttons are taken on the same stage.   */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const coins = (n) => CS.cash(n);
  const TABS = [['suit', 'Outfits'], ['jacket', 'Jackets'], ['hat', 'Hats'], ['pack', 'Backpacks']], DOLL = { kind: 'human', look: 0, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0 };
  const FRONT = 0.42, BACK = Math.PI - 0.6, tall = (look) => { const s = CS.SUITS[look % CS.BARE]; return (s && s.tall) || 1.88; };

  /* Where the camera has to be for a picture of an outfit, a jacket, a hat or a backpack. wide: how much wider than high. */
  function frame(cam, b, part, look, hat, wide) {
    const top = part === 'hat' ? (b.hat ? new T.Box3().setFromObject(b.hat.root).max.y + 0.03 : tall(look) + 0.03) : Math.max(tall(look), hat ? 1.98 : 0) + 0.04, head = b.bones.head.getWorldPosition(new T.Vector3());
    const low = part === 'hat' ? Math.min(head.y - 0.04, top - 0.42) : part === 'suit' && wide < 1 ? -0.04 : part === 'pack' ? 0.86 : 1.02, mid = (top + low) / 2, high = Math.max(top - low, part === 'pack' ? 1.35 / wide : part === 'suit' && wide < 1 ? 1 / wide : 0.72 / wide), far = high / 2 / Math.tan((cam.fov * Math.PI) / 360);
    cam.aspect = wide; cam.clearViewOffset(); cam.updateProjectionMatrix();
    cam.position.set(part === 'hat' ? head.x : 0, mid + far * 0.1, far + 0.12); cam.lookAt(part === 'hat' ? head.x : 0, mid, 0);
  }
  const lights = (scene) => { const key = new T.DirectionalLight('#fff4e2', 3.2), back = new T.DirectionalLight('#cfe2ea', 1.6); key.position.set(-2, 3, 3); back.position.set(2.5, 2, -3); scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8)); };

  /* Pictures for the shop: list is [{ id, part, look, hat, pack }]. */
  CS.takeDress = function (renderer, list, W = 520, H = 230) {
    const out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.1, 40), paper = make('canvas', { width: W, height: H }), g = paper.getContext('2d');
    lights(scene);
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    for (const q of list) {
      const b = new CS.Body('human', (q.look % CS.BARE) + CS.BARE);
      pose(b, 0.6); b.wear(q.hat || '', q.look, q.pack || ''); b.root.rotation.y = q.part === 'pack' ? BACK : FRONT;
      scene.add(b.root); b.root.updateMatrixWorld(true);
      frame(cam, b, q.part, q.look, q.hat, W / H);
      renderer.clear(); renderer.render(scene, cam);
      g.clearRect(0, 0, W, H); g.drawImage(renderer.domElement, 0, 0);
      out[q.id] = paper.toDataURL('image/png');
      scene.remove(b.root); b.dispose();
    }
    return out;
  };
  const pose = (b, t, act = { id: 'stand', t: t + 1 }) => CS.pose(b, { ...DOLL, act }, t);

  /* ================= the stage ================= */
  CS.Mirror = class {
    constructor(app) {
      Object.assign(this, { app, yaw: FRONT, aim: null, speed: 0, idle: 0, t: 0, on: {}, act: null, queue: [], pics: {}, ring: new T.Color('#cf2a1c') });
      const { scene } = Object.assign(this, { scene: new T.Scene(), cam: new T.PerspectiveCamera(24, 1, 0.1, 60), small: new T.Scene(), eye: new T.PerspectiveCamera(20, 1, 0.1, 40) }), sharp = app.level !== 'low';
      lights(this.small);
      /* A warm wall behind you, light in the middle. */
      const wall = CS.drawTexture(256, 256, (g) => { const q = g.createRadialGradient(128, 122, 8, 128, 128, 182); q.addColorStop(0, '#a9b8b8'); q.addColorStop(0.35, '#6d7f82'); q.addColorStop(0.75, '#36444a'); q.addColorStop(1, '#1f292e'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
      const back = new T.Mesh(new T.PlaneGeometry(26, 17), new T.MeshBasicMaterial({ map: wall, toneMapped: false, depthWrite: false })); back.position.set(0, 1.3, -6); scene.add(back);
      const key = (this.key = new T.DirectionalLight('#fff1dc', 3.3)), rim = new T.DirectionalLight('#9fd4ff', 2.6), warm = new T.DirectionalLight('#ffb27a', 1.5);
      key.position.set(-2.2, 3.6, 3.2); key.target.position.set(0, 0.9, 0); rim.position.set(2.8, 2.6, -2.6); warm.position.set(-3, 1.6, -2.4);
      if (sharp) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.7, bottom: -1.6, near: 0.5, far: 9 }); key.shadow.bias = -0.0015; key.shadow.normalBias = 0.02; }
      scene.add(key, key.target, rim, warm, new T.HemisphereLight('#e6eef0', '#5a605c', 1.25));
      const k = new CS.Sculpt();
      k.loft([[-0.2, 0.86, 0.86], [-0.17, 0.88, 0.88], [-0.075, 0.88, 0.88], [-0.06, 0.86, 0.86]], { seg: 56, color: '#262d31', rough: 0.5, metal: 0.3 }); k.loft([[-0.06, 0.78, 0.78], [-0.012, 0.78, 0.78], [0, 0.765, 0.765]], { seg: 56, color: '#59656a', rough: 0.55, metal: 0.2 });
      const foot = (this.foot = new T.Mesh(k.geometry(), CS.surface({ scale: 2, bump: 0.25 }))); foot.receiveShadow = true; scene.add(foot);
      this.glow = new T.Mesh(new T.TorusGeometry(0.822, 0.014, 8, 64), new T.MeshBasicMaterial({ color: this.ring })); this.glow.rotation.x = Math.PI / 2; this.glow.position.y = -0.05; scene.add(this.glow);
      const dark = CS.drawTexture(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
      const spot = new T.Mesh(new T.PlaneGeometry(1.1, 0.9), new T.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false })); spot.rotation.x = -Math.PI / 2; spot.position.y = 0.004; scene.add(spot);
      this.trash = [wall, dark, back.geometry, back.material, foot.geometry, foot.material, this.glow.geometry, this.glow.material, spot.geometry, spot.material];
    }
    /* What the doll has on: { look, hat, pack }, and the gun in its hands if it is not your own: { gun, mark }. */
    dress(on, tier) {
      const was = this.on;
      if (tier) this.ring.set(tier);
      if (this.body && was.look !== on.look) { this.scene.remove(this.body.root); this.body.dispose(); this.body = null; }
      this.on = { ...on };
      if (!this.body) { this.body = new CS.Body('human', (on.look % CS.BARE) + CS.BARE); this.body.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.scene.add(this.body.root); pose(this.body, this.t); }
      this.body.wear(on.hat, on.look, on.pack);
    }
    /* Which side you see. */
    face(back) { this.aim = back ? BACK : FRONT; this.idle = 0; }
    turn(d) { this.aim = null; this.yaw += d; this.speed = d * 40; this.idle = 0; }
    /* One of your emotes. */
    show(id) { this.act = { id, t: 0 }; this.aim = FRONT; }
    /* rect: the free part of the screen, where you stand. */
    step(dt, rect) {
      const { app, body: b, cam } = this, r = app.renderer, w = innerWidth, h = innerHeight;
      this.t += dt; this.idle += dt;
      if (this.queue.length) this.shoot();
      if (!rect.width || !rect.height) return;
      if (this.held) this.speed = 0;
      else if (this.aim !== null) { let d = (this.aim - this.yaw) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.yaw += d * (1 - Math.exp(-dt * 7)); if (Math.abs(d) < 0.01) this.aim = null; }
      else { this.yaw += this.speed * dt; this.speed *= Math.exp(-dt * 3); if (this.idle > 5 && !app.calm) this.yaw += dt * 0.35 * Math.min(1, this.idle - 5); }
      if (this.act && (this.act.t += dt) > CS.actTime(this.act.id)) this.act = null;
      if (b) {
        const { gun, mark } = this.on, id = gun || app.set.loadout.primary;
        pose(b, this.t, this.act || undefined);
        b.hold(this.act ? '' : id, true, gun ? mark : (app.marks || {})[id] || 0); CS.hangOn(b, app.set.charm);
        b.root.rotation.y = this.yaw;
      }
      this.glow.material.color.lerp(this.ring, 1 - Math.exp(-dt * 6));
      /* As close as it goes, with wings and all, in the middle of the free part. */
      const top = Math.max(tall(this.on.look), this.on.hat ? 2.02 : 0, 1.9) + 0.12, low = -0.3, wide = this.on.pack === 'k-wings' || this.on.pack === 'k-drake' ? 1.75 : 1.55, room = (this.room = (this.room || 1) + ((this.act ? 1.16 : 1) - (this.room || 1)) * (1 - Math.exp(-dt * 5))), half = Math.tan((cam.fov * Math.PI) / 360), far = Math.max((top - low) * h / rect.height, wide * h / rect.width) / 2 / half * room;
      cam.aspect = w / h; cam.position.set(0, (top + low) / 2 + far * 0.1, far); cam.lookAt(0, (top + low) / 2, 0);
      cam.setViewOffset(w, h, w / 2 - (rect.left + rect.width / 2), h / 2 - (rect.top + rect.height / 2), w, h);
      r.clear(); r.render(this.scene, cam);
    }
    /* ---------- the pictures on the buttons, one per frame ---------- */
    want(key, q, img) { if (this.pics[key]) { img.src = this.pics[key]; return; } this.queue.push({ key, q, img }); }
    shoot() {
      let next;
      while ((next = this.queue.shift()) && !next.img.isConnected);
      if (!next) return;
      const { app } = this, r = app.renderer, W = 116, H = 132, k = r.getPixelRatio(), paper = this.paper || (this.paper = make('canvas')), { q } = next;
      const b = this.model && this.model.own1 === q.look ? this.model : (this.model && (this.small.remove(this.model.root), this.model.dispose()), (this.model = new CS.Body('human', (q.look % CS.BARE) + CS.BARE)));
      b.own1 = q.look;
      pose(b, 0.6); b.wear(q.hat, q.look, q.pack); b.root.rotation.y = q.part === 'pack' ? BACK : FRONT;
      this.small.add(b.root); b.root.updateMatrixWorld(true);
      frame(this.eye, b, q.part, q.look, q.hat, W / H);
      r.setScissorTest(true); r.setScissor(0, 0, W, H); r.setViewport(0, 0, W, H);
      r.clear(); r.render(this.small, this.eye);
      const src = r.domElement, pw = Math.round(W * k), ph = Math.round(H * k);
      if (paper.width !== pw) { paper.width = pw; paper.height = ph; }
      const g = paper.getContext('2d'); g.clearRect(0, 0, pw, ph); g.drawImage(src, 0, src.height - ph, pw, ph, 0, 0, pw, ph);
      r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
      this.pics[next.key] = next.img.src = paper.toDataURL('image/png');
    }
    dispose() { for (const b of [this.body, this.model]) if (b) b.dispose(); for (const q of this.trash) q.dispose(); this.queue = []; if (this.key.shadow.map) this.key.shadow.map.dispose(); }
  };

  /* ================= the page ================= */
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* g: something from the shop to try on straight away. */
    toLook(g) { this.wish = g || null; if (g) this.part = g.kind; this.open('look'); },
    lookPage() {
      const { app } = this, { set } = app, m = (app.mirror = app.mirror || new CS.Mirror(app)), stage = $('lookstage');
      if (!stage.ready) { stage.ready = true; this.lookHands(stage, () => this.lookMove()); this.tabs($('looktabs'), TABS, () => this.part, (v) => { this.part = v; this.wish = null; this.lookPage(); }); }
      if (!this.part) this.part = 'suit';
      document.body.classList.add('mirror');
      app.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('looktabs').redraw();
      $('lookcoins').replaceChildren(coins(app.coins));
      this.tryOn(this.wish);
      m.face(this.part === 'pack');
      m.queue.length = 0;
      /* The buttons: what you can wear first, then what there is to get. */
      const box = $('lookgrid'), own = CS.owned(set), looks = CS.looksOf(own), list = [], kind = this.part, slot = kind === 'hat' || kind === 'pack';
      box.textContent = '';
      if (slot) list.push({ id: '', name: kind === 'hat' ? 'No hat' : CS.SUITS[set.look] ? 'No backpack' : 'Plain bag', mine: true });
      if (kind === 'jacket') for (let i = 0; i < 8; i++) list.push({ id: 'free' + i, look: i, name: 'Colour ' + (i + 1), mine: true });
      const goods = CS.GOODS.filter((g) => g.kind === kind).map((g) => ({ ...g, g, mine: own.includes(g.id) }));
      list.push(...goods.filter((q) => q.mine), ...goods.filter((q) => !q.mine && (CS.offerOf(q.g).open || q.road !== undefined || CS.wonOnly(q))));
      for (const q of list) {
        const img = make('img', { alt: '', decoding: 'async' }), b = make('button', { type: 'button', className: q.mine ? '' : 'not' }, img, make('b', { textContent: q.name }));
        b.setAttribute('role', 'radio');
        if (!q.mine) b.append(q.road !== undefined ? make('span', { textContent: 'Reward road' }) : CS.wonOnly(q) ? make('span', { textContent: q.wars ? 'Clan battles' : q.pages ? 'Monster book' : q.days ? `Present ${q.days}` : 'Secret prize' }) : coins(CS.offerOf(q.g).price));
        const tier = q.tier && CS.TIERS[q.tier]; if (tier) b.style.setProperty('--tier', tier.color);
        b.worn = () => { const on = m.on; return q.look !== undefined ? on.look === q.look : on[kind] === q.id; };
        b.addEventListener('click', () => {
          app.sound.wake(); this.tap();
          if (q.mine) { this.wish = null; if (q.look !== undefined) set.look = q.look; else set[kind] = q.id; app.save(); app.dress(); this.tryOn(null, tier && tier.color); } else { this.wish = q.g; this.tryOn(q.g); }
          m.face(kind === 'pack');
          this.lookMarks();
        });
        box.append(b);
        const look = q.look !== undefined ? q.look : set.look;
        m.want(`${kind}:${q.id}:${slot ? look : ''}`, { part: kind, look, hat: kind === 'hat' ? q.id : '', pack: kind === 'pack' ? q.id : '' }, img);
      }
      this.lookMarks();
      const now = box.querySelector('[aria-checked=true]'); if (now) now.scrollIntoView({ block: 'nearest' });
    },
    lookMarks() { for (const b of $('lookgrid').children) b.setAttribute('aria-checked', b.worn()); },
    /* Put it on for a look. Nothing is bought and nothing is saved. */
    tryOn(g, colour) {
      const { app } = this, { set } = app, m = app.mirror, bar = $('lookbar'), tier = g && CS.TIERS[g.tier];
      m.dress({ look: g && g.look !== undefined ? g.look : set.look, hat: g && g.kind === 'hat' ? g.id : set.hat, pack: g && g.kind === 'pack' ? g.id : set.pack }, (tier && tier.color) || colour);
      bar.textContent = '';
      $('lookhint').hidden = Boolean(g);
      if (!g) return;
      const { open, price } = CS.offerOf(g), short = price - app.coins, info = make('p', {}, make('b', { textContent: CS.goodName(g) }), make('span', { textContent: tier ? tier.name : 'You are trying it on' }));
      if (tier) info.style.setProperty('--tier', tier.color);
      bar.append(info);
      if (!open) { bar.append(make('span', { className: 'note', textContent: g.pages ? `Open ${g.pages === CS.PAGES.length ? 'all ' : ''}${g.pages} pages of the monster book` : g.days ? `It is in present of the day number ${g.days}` : g.wars ? `Your clan has to win ${g.wars === 1 ? 'a clan battle' : g.wars + ' clan battles'} with you` : g.secret ? `Hidden in ${g.secret} secret rooms` : g.road !== undefined ? 'You get it on the reward road' : 'Not in the shop today' })); return; }
      const sure = this.asking === g.id, go = make('button', { className: short > 0 ? 'short' : 'main' });
      if (short > 0 && sure) go.append(`You need ${short.toLocaleString('en')} more`); else if (sure) go.append('Tap again to buy'); else go.append('Buy', coins(price));
      go.setAttribute('aria-label', `Buy ${CS.goodName(g)} for ${price} coins`);
      go.addEventListener('click', () => {
        app.sound.wake(); this.tap();
        if (this.asking !== g.id) { this.asking = g.id; clearTimeout(this.askT); this.askT = setTimeout(() => { this.asking = null; if (this.at === 'look' && this.wish === g) this.tryOn(g); }, 4000); this.tryOn(g); $('lookbar').lastChild.focus({ preventScroll: true }); return; }
        if (!app.buy(g.id, price)) return;
        this.asking = this.wish = null; this.toast(`${CS.goodName(g)} is yours`); this.lookPage(); app.mirror.show('cheer');
      });
      bar.append(go);
    },
    /* Turning with a finger, a mouse, a touchpad or the arrow keys. A tap shows one of your emotes. */
    lookHands(stage, move) {
      let id = null, x = 0, far = 0;
      const m = () => this.app.mirror;
      stage.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x = e.clientX; far = 0; m().held = true; try { stage.setPointerCapture(id); } catch (q) { /* it left already */ } });
      stage.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const d = e.clientX - x; x = e.clientX; far += Math.abs(d); if (d) m().turn(d * 0.0105); });
      const up = (e) => { if (e.pointerId !== id) return; id = null; m().held = false; if (e.type === 'pointerup' && far < 7) move(); };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; m().turn(clamp(d, -60, 60) * 0.004); e.preventDefault(); }, { passive: false });
      stage.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (d) { m().turn(d); e.preventDefault(); } else if (e.key === 'Enter' || e.key === ' ') { move(); e.preventDefault(); } });
    },
    lookMove() {
      const { app } = this, own = CS.owned(app.set), all = CS.EMOTES.filter((e) => !e.duo && !e.half && (!CS.GOODS.some((g) => g.emote === e.id) || CS.GOODS.some((g) => g.emote === e.id && own.includes(g.id)))), e = all[(this.moveN = (this.moveN || 0) + 1) % all.length];
      if (app.mirror.act) return;
      app.sound.wake(); app.mirror.show(e.id);
      const s = CS.EMOTE_SOUND[e.id]; if (s) app.sound.play(s[0], { vol: 0.5, vary: 0 });
    },
    lookAway() { document.body.classList.remove('mirror'); this.wish = null; const { app } = this; if (app.mirror) { app.mirror.dispose(); app.mirror = null; } },
  });

  (CS.ADDONS = CS.ADDONS || []).push({
    mirrorStep(dt) { this.mirror.step(Math.min(dt, 0.05), $(this.mirror.place || ($('card').hidden ? 'lookstage' : 'cardstage')).getBoundingClientRect()); },
  });
})();
