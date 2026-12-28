/* Camera Shooter - Floor is lava and Surprise mode on the screen: the lava itself, the towers, people of all sizes,
   the fog, what the top of the screen says, and how it ended.
   It adds to the app in main.js, to the view in view.js and to the screen in hud.js. The rules are in lava.js and mix.js. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp } = CS, { MAKE } = CS.yard, shared = CS.shared;

  /* ================= a tower ================= */

  const COATS = ['#b5532c', '#2f7f86', '#c08a1e', '#7a4a9a', '#3f7a3c', '#a83a4b', '#3a62a8'];
  Object.assign(MAKE, {
    tower(k, o, r) {
      const coat = COATS[(o.look || 0) % COATS.length], steel = { color: '#6f7678', rough: 0.45, metal: 0.8, wear: 0.4 };
      CS.STEPS.forEach(([x, z, h], n) => k.place({ at: [x, 0, z] }, () => {
        /* Crates of steel on top of each other, with a floor on them. */
        const floors = n + 1, tall = (h - 0.1) / floors;
        for (let i = 0; i < floors; i++) k.place({ at: [0, tall * i, 0] }, () => {
          const paint = { color: (i + n) % 2 ? coat : '#59605f', rough: 0.7, metal: 0.25, wear: 0.55, dim: 0.86 + r() * 0.2 };
          k.box(1.3, tall - 0.02, 1.3, { at: [0, tall / 2, 0], bevel: 0.03, ...paint });
          for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(0.1, tall, 0.1, { at: [a * 0.64, tall / 2, b * 0.64], bevel: 0.015, ...steel });
          for (const s of [1, -1]) { k.box(1.24, 0.07, 0.05, { at: [0, tall * 0.5, s * 0.655], rot: [0, 0, s * (i % 2 ? 0.45 : -0.45)], bevel: 0.01, ...steel, dim: 0.8 }); k.box(0.05, 0.07, 1.24, { at: [s * 0.655, tall * 0.5, 0], rot: [s * (i % 2 ? -0.45 : 0.45), 0, 0], bevel: 0.01, ...steel, dim: 0.8 }); }
        });
        k.box(1.4, 0.1, 1.4, { at: [0, h - 0.05, 0], bevel: 0.015, color: '#4b5152', rough: 0.85, metal: 0.4, wear: 0.3 });
        /* Yellow and black all around the edge. */
        for (let i = 0; i < 6; i++) for (const s of [1, -1]) {
          const at = -0.583 + i * 0.2333, c = { color: (i + n) % 2 ? '#e8b21a' : '#17191a', rough: 0.6, bevel: 0.002 };
          k.box(0.232, 0.085, 0.012, { at: [at, h - 0.05, s * 0.703], ...c }); k.box(0.012, 0.085, 0.232, { at: [s * 0.703, h - 0.05, at], ...c });
        }
        /* An arrow of light on the floor: this way up. */
        const next = CS.STEPS[n + 1];
        if (next) k.place({ at: [0, h + 0.004, 0], rot: [0, Math.atan2(next[0] - x, next[1] - z), 0] }, () => { for (const s of [1, -1]) k.box(0.3, 0.012, 0.07, { at: [s * 0.1, 0, 0.12], rot: [0, s * 0.8, 0], color: '#5dff8e', glow: 1.7, bevel: 0.002 }); k.box(0.07, 0.012, 0.36, { at: [0, 0, 0], color: '#5dff8e', glow: 1.7, bevel: 0.002 }); });
      }));
      /* A light on a pole that you see from far away. */
      k.place({ at: [-1.27, 3.2, -1.27] }, () => { k.can(0.03, 0.03, 1.5, { at: [0, 0.75, 0], seg: 8, ...steel }); k.can(0.09, 0.11, 0.06, { at: [0, 1.5, 0], seg: 12, ...steel }); k.ball(0.11, { at: [0, 1.6, 0], color: '#5dff8e', glow: 2.6, seg: 12, rows: 8 }); });
    },
  });

  /* ================= the lava ================= */

  function lavaSea(half) {
    const mat = new T.MeshBasicMaterial({ color: '#ffffff' });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLava;').replace('#include <project_vertex>', '#include <project_vertex>\nvLava = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#define HAS_DETAIL\n#include <common>\nvarying vec2 vLava;\nuniform sampler2D uDetail;\nuniform float uTime;').replace('#include <map_fragment>', `
        {
          /* A dark crust that drifts and tears open, and what glows below it. */
          vec2 w = vLava, bend = vec2(texture2D(uDetail, w * 0.05 + uTime * 0.007).g, texture2D(uDetail, w * 0.05 + 0.37 - uTime * 0.006).g) - 0.5, go = w * 0.16 + bend * 0.5 + uTime * vec2(0.010, 0.006);
          float big = texture2D(uDetail, go).g, small = texture2D(uDetail, go * 2.7 - uTime * 0.012).g, fine = texture2D(uDetail, w * 0.9 + uTime * 0.02).r;
          float skin = big * 0.62 + small * 0.38, beat = 0.82 + 0.18 * sin(uTime * 1.4 + big * 25.0);
          float crack = smoothstep(0.075, 0.0, abs(skin - 0.5) + (fine - 0.5) * 0.03), pool = smoothstep(0.47, 0.34, skin);
          vec3 c = vec3(0.10, 0.012, 0.004) * (0.6 + 0.9 * fine);
          c = mix(c, vec3(0.72, 0.085, 0.006), smoothstep(0.2, 0.0, abs(skin - 0.5)) * 0.8);
          c = mix(c, vec3(1.25, 0.27, 0.016), pool * (0.75 + 0.4 * fine));
          c = mix(c, vec3(2.1, 0.72, 0.09), crack * 0.9);
          diffuseColor.rgb = c * beat;
        }`);
    };
    mat.customProgramCacheKey = () => 'lavasea';
    const size = half * 2 + 60, mesh = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), mat);
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = -1;
    return mesh;
  }

  const V = CS.View.prototype, { stageThings, clearThings } = V;
  Object.assign(V, {
    stageThings(dt) {
      stageThings.call(this, dt);
      if (this.game.towers) this.stageLava(dt);
      /* The thick fog of Surprise mode comes and goes slowly. */
      const { mixed } = this.game, thick = mixed && mixed.id === 'fog' && !this.world.real ? 1 : 0;
      if (!mixed && !this.murk) return;
      this.murk = damp(this.murk || 0, thick, 1.6, dt);
      if (this.murk < 0.004) this.murk = 0;
      if (this.murk && this.world.fog) this.world.fog.density += 0.17 * this.murk;
    },
    clearThings() { clearThings.call(this); if (this.sea) { this.scene.remove(this.sea); this.sea.geometry.dispose(); this.sea.material.dispose(); this.sea = null; } this.murk = 0; this.sound.lava(0); },
    stageLava(dt) {
      const { game, fx } = this, now = game.lavaNow(), sea = this.sea || (this.sea = lavaSea(game.half)), y = game.phase === 'over' ? this.seaAt || 0 : now.y;
      if (!sea.parent) this.scene.add(sea);
      this.seaAt = y;
      sea.visible = y > 0.02;
      sea.position.y = y + (y > 0.1 ? Math.sin(this.t * 1.1) * 0.025 : 0);
      this.sound.lava(clamp(y * 2, 0, 1));
      /* A light on every tower that is easy to find. */
      const on = now.is !== 'calm';
      for (const t of game.towers) { const p = CS.turnBy({ x: t.x, z: t.z, rot: t.rot }, -1.27, -1.27); fx.glow(p.x, 4.8, p.z, on ? 2.2 + Math.sin(this.t * 6) * 0.7 : 1.3, [0.3, 1.5, 0.6], on ? 0.8 : 0.4); }
      if (!sea.visible) return;
      /* It lights everything from below. */
      if (!this.world.real) { this.world.hemi.groundColor.lerp(FIRE, 0.75 * clamp(y * 2, 0, 1)); this.world.hemi.intensity += 1.1 * clamp(y * 2, 0, 1); }
      if (!dt) return;
      for (let i = 0; i < 2; i++) if (Math.random() < 0.5) { const a = Math.random() * 6.28, r = 2 + Math.random() * 12, x = this.eye.x + Math.sin(a) * r, z = this.eye.z + Math.cos(a) * r; fx.spark(x, y + 0.05, z, [0, 1, 0], 2, [3, 0.9, 0.15], 2.4); if (Math.random() < 0.25) fx.puff(x, y + 0.15, z, [0, 0.7, 0], 1, [0.22, 0.12, 0.09], 0.35, 0.3); }
    },
    /* People of all sizes, and heads like balloons. */
    sizeUp(b) {
      const { grown = 1, mixed } = this.game, head = (mixed && mixed.head) || 1;
      if (b.big !== grown) { b.big = grown; b.mesh.scale.setScalar(grown); }
      if (b.skull !== head) { b.skull = head; b.bones.head.scale.setScalar(head); }
    },
    on_sizzle({ x, y, z }) { this.fx.puff(x, y + 0.1, z, [0, 0.9, 0], 3, [0.3, 0.26, 0.24], 0.4, 0.5); this.fx.spark(x, y + 0.1, z, [0, 1, 0], 6, [3, 0.9, 0.15], 3); this.sound.play('fizz', { x, z, vol: 0.7, rate: 0.7, gap: 0.12 }); },
    on_burnt({ lava }) { if (lava) { this.sound.play('fizz', { vol: 1, rate: 0.6, gap: 0.2 }); this.fx.shake = Math.max(this.fx.shake, 0.3); } },
    on_knocked({ who, mine }) { this.sound.play('whack', mine ? { vol: 0.9 } : { x: who.x, z: who.z, vol: 0.9 }); if (mine) this.fx.shake = Math.max(this.fx.shake, 0.5); },
  });
  const FIRE = new T.Color(1, 0.26, 0.04);

  /* ================= what the screen says ================= */

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The line at the top left. */
    wildLine() {
      const { game } = this;
      if (game.mixed) { const now = game.mixNow(); return `Round ${now.n + 1} of ${CS.MIX.rounds}: ${game.mixed.name}`; }
      const now = game.lavaNow(), left = Math.ceil(now.left);
      return now.is === 'calm' || now.is === 'warn' ? `Lava in ${left}` : now.is === 'stay' ? `Lava for ${left} more` : now.is === 'fall' ? 'The lava goes down' : now.is === 'last' ? 'It does not stop any more' : 'The lava rises';
    },
    on_lava({ is, n, last }) {
      if (is === 'warn') { this.sound.play('siren', { vol: 0.6, vary: 0 }); this.buzz([60, 60, 60]); this.hud.banner(last ? 'The last flood' : 'Lava is coming!', last ? 'This time it does not stop. Go to the very top' : n ? 'Higher than before. Climb!' : 'Run to a tower and climb', 2.6); }
      if (is === 'rise' || is === 'last') this.sound.play('boom', { vol: 0.8, rate: 0.45, echo: true });
      if (is === 'calm' && n) this.hud.tip('The ground is safe for a moment', 2.4);
    },
    on_knocked({ mine }) { if (mine) this.buzz(50); },
    on_mixed({ rule, n, of }) {
      this.hands();
      this.sound.play('level', { vol: 0.9 }); this.buzz([30, 40, 30]);
      this.hud.banner(rule.name, rule.line, 3);
      this.hud.tip(n === of - 1 ? 'The last round' : `Round ${n + 1} of ${of}`, 2.6);
    },
    on_lucky({ weapon }) { this.hands(); this.sound.play('coin', { vol: 0.5, rate: 1.3 }); this.hud.tip(CS.WEAPONS[weapon].name, 1.6); },
    mixOver(r, aim, coins) {
      const { game, me, run, menu } = this, mine = game.mySeat, list = game.seats.map((q) => ({ name: q.name, kills: q.kills, me: q === mine })).sort((a, b) => b.kills - a.kills), won = r.winner && r.winner.name;
      menu.result({ head: r.won ? 'You win' : r.draw ? 'A draw' : won ? `${won} wins` : 'A draw', line: `Surprise mode: ${game.rules.map((q) => q.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, facts: [['Takedowns', me.kills], ['Went down', run.downs || (mine ? mine.downs : 0)], ['Aim', aim], coins], lists: [{ name: 'Everybody, and their takedowns', kind: 'all', list }] });
    },
  });

  Object.assign(CS.Hud.prototype, {
    wild(s, cx, cy, u, y) {
      const { me, game, view, dt } = s, g = this.g, clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
      if (game.mixed) {
        const now = game.mixNow(), left = Math.ceil(now.left), mine = game.mySeat || { kills: 0 }, best = game.seats.filter((q) => q !== mine).reduce((a, q) => (q.kills > a.kills ? q : a));
        this.twoBoxes(y, ['#2467c4', mine.kills, 'You'], ['#c4331f', best.kills, best.name], clock(left), left <= 5);
      } else {
        const now = game.lavaNow(), n = game.inGame().length, hot = now.is !== 'calm', dry = game.drySteps(now.top), high = CS.STEPS[dry][2];
        this.twoBoxes(y, ['#2467c4', n, 'Left'], ['#c4331f', game.mySeat ? game.mySeat.kills : 0, 'Beaten'], now.is === 'last' ? 'Climb!' : clock(Math.ceil(now.left)), hot);
        if (me.alive && hot && now.is !== 'fall' && game.phase === 'fight' && me.y < Math.min(high, 3.2) - 0.35) { const t = game.nearTower(me); if (t && Math.hypot(t.x - me.x, t.z - me.z) > 2.2) this.treasure(s, t, cx, cy, u, 'Climb here', '#39d06a', '#d6ffe0'); else if (t) this.write('Climb higher', cx, cy + 74 * u, 17 * u, 700, '#d6ffe0'); }
        /* Eyes under it. */
        this.out = clamp((this.out || 0) + (now.y > 0.05 && (me.alive ? me.y + 0.12 < now.y : view.eye.y < now.y) ? dt * 5 : -dt * 4), 0, 1);
        if (this.out > 0) { const q = g.createRadialGradient(cx, cy, Math.min(cx, cy) * (view.eye.y < now.y ? 0 : 0.5), cx, cy, Math.hypot(cx, cy)); q.addColorStop(0, `rgba(255,90,10,${view.eye.y < now.y ? 0.55 * this.out : 0})`); q.addColorStop(1, `rgba(255,60,0,${0.7 * this.out})`); g.fillStyle = q; g.fillRect(0, 0, this.w, this.h); }
      }
      this.news(dt, y + 12 * u, u);
    },
  });
})();
