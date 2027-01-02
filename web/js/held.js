/* Camera Shooter - what people hold in their hands. You see the weapon somebody really uses: a bat, a light blade, a rocket launcher.
   The models are the ones from guns.js and arsenal.js without the gloves, each made into a single piece the first time somebody shows up with it. */
(function () {
  const CS = window.CS, T = window.THREE, made = new Map(), queue = [];
  let busy = false;
  /* One surface for each level of mastery, see mark.js. */
  const stuffs = [], stuffOf = (n) => stuffs[n] || (stuffs[n] = (() => { const m = CS.surface({ scale: 5.5, bump: 0.3, rim: '#2a2c2c', ground: CS.MARKED }); m.userData.own.uMark.value = n; return m; })());

  /* Several pieces into one, so a weapon is a single draw. */
  function weld(list) {
    const out = new T.BufferGeometry(), first = list[0][0];
    for (const name of Object.keys(first.attributes)) {
      const a = first.attributes[name], all = new a.array.constructor(list.reduce((n, [g]) => n + g.attributes[name].array.length, 0));
      let at = 0;
      for (const [g, move] of list) { const from = g.attributes[name]; all.set(from.array, at); if (name === 'position' && move) for (let i = 0; i < from.count; i++) for (let k = 0; k < 3; k++) all[at + i * 3 + k] += move[k]; at += from.array.length; }
      out.setAttribute(name, new T.BufferAttribute(all, a.itemSize, a.normalized));
    }
    const index = []; let base = 0;
    for (const [g] of list) { if (g.index) for (const i of g.index.array) index.push(i + base); else for (let i = 0; i < g.attributes.position.count; i++) index.push(i + base); base += g.attributes.position.count; }
    out.setIndex(index);
    return out;
  }
  function build(id) {
    const { BUILD, plain } = CS.forge, b = plain(() => BUILD[id]()), list = [];
    for (const part of ['body', 'mag', 'slide']) if (b[part] && b[part].geometry) list.push([b[part].geometry(), part === 'slide' ? b.drum : null]);
    const geo = weld(list);
    for (const [g] of list) g.dispose();
    return { geo, melee: Boolean(b.melee), pair: Boolean(b.pair) };
  }
  /* One at a time and between two pictures, so nothing stutters when somebody picks up something new. */
  function next() {
    if (busy || !queue.length) return;
    busy = true;
    setTimeout(() => { const id = queue.shift(); try { if (!made.get(id)) made.set(id, build(id)); } catch (e) { made.set(id, { geo: null }); } busy = false; next(); }, 30);
  }
  CS.heldModel = (id, now) => {
    if (!CS.WEAPONS[id] || !CS.forge.BUILD[id]) return null;
    if (now && !made.get(id)) made.set(id, build(id));
    if (!made.has(id)) { made.set(id, null); queue.push(id); next(); }
    return made.get(id);
  };

  /* Puts a weapon into the right hand, or takes it away: id is empty. */
  CS.Body.prototype.hold = function (id, now, mark = 0) {
    if (this.kind !== 'human' || (this.has === id && this.hasMark === mark)) return;
    const m = id ? CS.heldModel(id, now) : null;
    if (id && !m) return;
    this.has = id; this.hasMark = mark;
    for (const g of this.held || []) g.parent.remove(g);
    this.held = [];
    if (!m || !m.geo) return;
    for (const bone of m.pair ? ['foreR', 'foreL'] : ['foreR']) {
      const mount = new T.Group(), mesh = new T.Mesh(m.geo, stuffOf(mark));
      /* The forearm points where they look. A barrel lies along it, a blade stands up from the fist. */
      mount.position.set(bone === 'foreR' ? 0.02 : -0.02, -0.285, 0.015);
      mount.rotation.x = Math.PI / 2;
      if (m.melee) mesh.rotation.set(0.62, 0, bone === 'foreR' ? 0.12 : -0.12); else { mesh.rotation.y = Math.PI; mesh.position.y = 0.02; }
      mesh.castShadow = true; mesh.receiveShadow = true;
      mount.add(mesh); this.bones[bone].add(mount); this.held.push(mount);
    }
  };

  const V = CS.View.prototype, { stageThings, borrow } = V;
  Object.assign(V, {
    /* Hands are empty while somebody dances, and once they are a zombie. */
    /* still: for a photo everything has to be there at once. */
    arm(b, o, act) { const g = this.game, jacket = (o.look || 0) % CS.BARE; b.hold(act || g.calm || jacket === CS.TEAM.zed || o.thing !== undefined ? '' : ((g.party && g.kind !== 'last') || g.kind === 'snow' || g.kind === 'paint' || (g.kings && o.gun === 'sceptre') ? o.gun || o.holds : o.holds || o.gun) || 'rifle', Boolean(this.still), o.mark || 0); },
    borrow(kind, look) { const b = borrow.call(this, kind, look); if (kind === 'human') { b.big = b.skull = undefined; b.bones.head.scale.setScalar(1); for (const q of b.held || []) q.visible = true; } return b; },
    /* Whoever goes up in ashes takes it along. */
    stageThings(dt) { stageThings.call(this, dt); for (const d of this.dead) for (const q of d.body.held || []) q.visible = d.body.own.uGone.value < 0.2; },
  });
})();
