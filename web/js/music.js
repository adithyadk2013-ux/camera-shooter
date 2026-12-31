/* Camera Shooter - the music: a calm tune in the menu, and a fast one while a boss is alive. Holidays have their own: see tunes.js.
   Nothing is downloaded. Both are written down here as notes, and the phone turns them into sound by itself,
   in the background, when they are first needed. After that they go round and round.                        */
(function () {
  const CS = window.CS, { clamp } = CS;

  /* ---------- the band: every player puts one note into c at time t ---------- */
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const curve = (p, t, list) => { p.setValueAtTime(list[0], t); for (let i = 1; i < list.length; i += 2) p.exponentialRampToValueAtTime(Math.max(1e-4, list[i]), t + list[i + 1]); };
  function band(c, out, room, noise) {
    const node = (kind, set = {}, ...to) => { const n = c[kind](); for (const k in set) if (n[k] && n[k].setValueAtTime) n[k].value = set[k]; else n[k] = set[k]; let last = n; for (const q of to) { last.connect(q); last = q; } return n; };
    const amp = (pan = 0, wet = 0) => { const g = c.createGain(); g.gain.value = 0; let end = g; if (pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; g.connect(end); } end.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; end.connect(w).connect(room); } return g; };
    const osc = (type, f, t, len, to, cents = 0) => { const o = node('createOscillator', { type }); o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(to); o.start(t); o.stop(t + len); return o; };
    const dust = (t, len, to, rate = 1) => { const s = c.createBufferSource(); s.buffer = noise; s.playbackRate.value = rate; s.connect(to); s.start(t, (t * 0.37) % 0.9, len); };
    return {
      kick(t, v = 1, deep = 46) { const g = amp(); curve(g.gain, t, [v, v * 0.6, 0.08, 1e-4, 0.36]); const o = osc('sine', 150, t, 0.4, g); curve(o.frequency, t, [165, deep, 0.09]); },
      snare(t, v = 1) { const g = amp(0, 0.35), f = node('createBiquadFilter', { type: 'bandpass', frequency: 1900, Q: 0.6 }, g); curve(g.gain, t, [v * 0.9, v * 0.25, 0.07, 1e-4, 0.24]); dust(t, 0.26, f); const h = amp(); curve(h.gain, t, [v * 0.55, 1e-4, 0.13]); const o = osc('triangle', 210, t, 0.15, h); curve(o.frequency, t, [260, 150, 0.1]); },
      rim(t, v = 1) { const g = amp(0.15, 0.6), f = node('createBiquadFilter', { type: 'bandpass', frequency: 1500, Q: 3 }, g); curve(g.gain, t, [v, 1e-4, 0.07]); dust(t, 0.1, f); },
      hat(t, v = 1, open = false, pan = -0.2) { const g = amp(pan), f = node('createBiquadFilter', { type: 'highpass', frequency: 7600 }, g); curve(g.gain, t, [v, 1e-4, open ? 0.2 : 0.045]); dust(t, open ? 0.22 : 0.06, f, 1.4); },
      tom(t, n, v = 1, pan = 0) { const g = amp(pan, 0.3); curve(g.gain, t, [v, 1e-4, 0.32]); const o = osc('sine', hz(n), t, 0.34, g); curve(o.frequency, t, [hz(n) * 1.7, hz(n), 0.08]); },
      crash(t, v = 1) { const g = amp(0.25, 0.4), f = node('createBiquadFilter', { type: 'highpass', frequency: 4200 }, g); curve(g.gain, t, [v, v * 0.3, 0.35, 1e-4, 1.7]); dust(t, 0.9, f, 0.9); const h = amp(-0.25, 0.4), k = node('createBiquadFilter', { type: 'highpass', frequency: 5600 }, h); curve(h.gain, t + 0.02, [v * 0.7, 1e-4, 1.2]); dust(t + 0.02, 0.8, k, 1.2); },
      /* A round, deep bass, or with bite a growling one. */
      bass(t, n, len, v = 1, bite = 0) {
        const g = amp(), f = node('createBiquadFilter', { type: 'lowpass', Q: bite ? 5 : 1 }, g);
        curve(f.frequency, t, bite ? [240 + bite * 1500, 260, Math.min(len, 0.16)] : [520, 220, 0.3]);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.setValueAtTime(v, t + Math.max(0.01, len - 0.03)); g.gain.linearRampToValueAtTime(0, t + len);
        osc(bite ? 'sawtooth' : 'triangle', hz(n), t, len + 0.02, f); if (bite) osc('square', hz(n), t, len + 0.02, f, 9); const s = c.createGain(); s.gain.value = 0.7; s.connect(g); osc('sine', hz(n - (n > 40 ? 12 : 0)), t, len + 0.02, s);
      },
      /* Many voices at once that come and go slowly. */
      pad(t, notes, len, v = 1, bright = 900) {
        const g = amp(0, 0.5), f = node('createBiquadFilter', { type: 'lowpass', Q: 0.7 }, g);
        f.frequency.setValueAtTime(bright * 0.55, t); f.frequency.linearRampToValueAtTime(bright, t + len * 0.5); f.frequency.linearRampToValueAtTime(bright * 0.6, t + len);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.9, len * 0.35)); g.gain.setValueAtTime(v, t + len - 0.1); g.gain.linearRampToValueAtTime(0, t + len + 0.7);
        for (const n of notes) for (const d of [-8, 7]) osc('sawtooth', hz(n), t, len + 0.75, f, d);
      },
      /* A plucked string. */
      pluck(t, n, v = 1, pan = 0, long = 0.42) { const g = amp(pan, 0.55), f = node('createBiquadFilter', { type: 'lowpass', Q: 2 }, g); curve(f.frequency, t, [3400, 500, long * 0.7]); curve(g.gain, t, [v, v * 0.35, long * 0.35, 1e-4, long]); osc('triangle', hz(n), t, long + 0.02, f); osc('square', hz(n), t, long + 0.02, (() => { const q = c.createGain(); q.gain.value = 0.16; q.connect(f); return q; })(), 5); },
      /* Something that sings the melody. */
      sing(t, n, len, v = 1) { const g = amp(0.08, 0.7), f = node('createBiquadFilter', { type: 'lowpass', frequency: 1700, Q: 0.8 }, g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.07); g.gain.setTargetAtTime(v * 0.6, t + 0.1, 0.3); g.gain.setTargetAtTime(0, t + len - 0.05, 0.09); const a = osc('triangle', hz(n), t, len + 0.5, f), b = osc('sawtooth', hz(n), t, len + 0.5, (() => { const q = c.createGain(); q.gain.value = 0.22; q.connect(f); return q; })(), 6), w = node('createOscillator', { frequency: 5.2 }), d = c.createGain(); d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(9, t + 0.35); w.connect(d); d.connect(a.detune); d.connect(b.detune); w.start(t); w.stop(t + len + 0.5); },
      /* Trumpets and trombones, all together. */
      brass(t, notes, len, v = 1) { const g = amp(0, 0.45), f = node('createBiquadFilter', { type: 'lowpass', Q: 1.4 }, g); f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2600, t + 0.05); f.frequency.setTargetAtTime(1100, t + 0.06, 0.14); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.025); g.gain.setTargetAtTime(v * 0.55, t + 0.05, 0.12); g.gain.setTargetAtTime(0, t + len, 0.05); for (const n of notes) { osc('sawtooth', hz(n), t, len + 0.35, f, -6); osc('sawtooth', hz(n), t, len + 0.35, f, 6); } },
      /* A short, sharp stroke of the strings. */
      string(t, n, v = 1, pan = 0) { const g = amp(pan, 0.4), f = node('createBiquadFilter', { type: 'lowpass', frequency: 3000, Q: 0.7 }, g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setTargetAtTime(0, t + 0.05, 0.045); for (const d of [-9, 0, 8]) osc('sawtooth', hz(n), t, 0.3, f, d); },
    };
  }

  /* ---------- the notes. at(bar, beat) says when, beats start at 0 ---------- */
  const SONGS = {
    /* A slow walk through an empty land. A minor. */
    menu: { bpm: 86, bars: 16, vol: 0.55, write(b, at, beat) {
      const A = [57, 60, 64, 67], F = [53, 57, 60, 64], C = [55, 60, 64, 67], G = [55, 59, 62, 67], Em = [55, 59, 64, 67], Dm = [53, 57, 62, 65], E4 = [57, 59, 64, 69], E = [56, 59, 64, 68];
      const way = [[A, 45], [A, 45], [F, 41], [F, 41], [C, 48], [C, 48], [G, 43], [Em, 40], [A, 45], [A, 45], [F, 41], [F, 41], [Dm, 38], [Dm, 38], [E4, 40], [E, 40]];
      way.forEach(([notes, root], n) => {
        const same = way[n + 1] && way[n + 1][0] === notes, second = n && way[n - 1][0] === notes;
        if (!second) b.pad(at(n, 0), notes, beat * (same ? 8 : 4), 0.085, 700 + (n > 7 ? 500 : 0));
        b.bass(at(n, 0), root - (root > 44 ? 12 : 0), beat * 1.4, 0.24); b.bass(at(n, 1.5), root - (root > 44 ? 12 : 0), beat * 0.45, 0.16); b.bass(at(n, 2.5), root + (root > 44 ? 0 : 7), beat * 1.2, 0.17);
        [0, 2, 1, 3, 2, 1, 3, 2].forEach((k, i) => { if (n > 1 || i % 2 === 0) b.pluck(at(n, i * 0.5), notes[k] + 12, (i % 4 ? 0.15 : 0.21) * (n < 2 ? 0.7 : 1), i % 2 ? 0.35 : -0.35, 0.55); });
        if (n >= 4) {
          b.kick(at(n, 0), 0.42); b.kick(at(n, 2.5), 0.3); b.rim(at(n, 1), 0.5); b.rim(at(n, 3), 0.6);
          for (let i = 0; i < 8; i++) b.hat(at(n, i * 0.5 + (i % 2 ? 0.04 : 0)), i % 2 ? 0.11 : 0.055);
        }
      });
      /* bar, beat, note, how long */
      for (const [n, k, note, len] of [[6, 2, 74, 1], [6, 3, 71, 1], [7, 0, 67, 2.6], [8, 0, 76, 2], [8, 2, 72, 1], [8, 3, 74, 1], [9, 0, 69, 3], [10, 0, 72, 1.5], [10, 1.5, 71, 0.5], [10, 2, 69, 1], [10, 3, 67, 1], [11, 0, 65, 1], [11, 1, 69, 2.6], [12, 0, 74, 2], [12, 2, 77, 1], [12, 3, 76, 1], [13, 0, 74, 1.5], [13, 1.5, 72, 1.5], [13, 3, 69, 1], [14, 0, 71, 3], [14, 3, 69, 1], [15, 0, 68, 3.2]]) b.sing(at(n, k), note, len * beat, 0.23);
    } },
    /* Something very big is coming. D minor, and every map has a key of its own. */
    boss: { bpm: 148, bars: 16, vol: 0.9, write(b, at, beat, up) {
      const D = [50, 57, 62, 65], Bb = [46, 58, 62, 65], Gm = [43, 58, 62, 67], A = [45, 57, 61, 64], Eb = [51, 58, 63, 67];
      const way = [[D, 38], [D, 38], [Bb, 34], [A, 33], [D, 38], [D, 38], [Gm, 43], [A, 45], [D, 38], [Eb, 39], [D, 38], [Eb, 39], [Bb, 34], [Gm, 43], [A, 45], [A, 33]], quick = beat / 4;
      way.forEach(([notes, root], n) => {
        const low = root + up > 42 ? root - 12 : root;
        /* The bass gallops. */
        for (let i = 0; i < 16; i++) if (i % 4 !== 1) { const jump = i === 7 ? 12 : i === 14 ? 1 : 0; b.bass(at(n, i / 4), low + jump + up, quick * (i % 4 ? 0.85 : 1.5), i % 4 ? 0.16 : 0.22, i % 8 ? 0.7 : 1.2); }
        for (let i = 0; i < 4; i++) { b.kick(at(n, i), 0.62, 50); if (i % 2) b.snare(at(n, i), 0.6); b.hat(at(n, i + 0.5), 0.2, true, 0.25); }
        b.kick(at(n, 2.75), 0.42, 50);
        for (let i = 0; i < 16; i++) b.hat(at(n, i / 4), i % 2 ? 0.06 : 0.11);
        /* The strings run up and down. */
        if (n >= 4) [0, 2, 1, 2, 3, 2, 1, 2].forEach((k, i) => b.string(at(n, i * 0.5), notes[k || 1] + 12 + (k ? 0 : 12) + up, (n >= 12 ? 0.19 : 0.15) * (i % 4 ? 0.8 : 1), i % 2 ? 0.4 : -0.4));
        if (n >= 8 && n < 12) for (const k of [0, 0.75, 1.5]) b.brass(at(n, k), notes.slice(1).map((q) => q + up), quick * 1.6, 0.19);
        else if (n >= 12) b.brass(at(n, 0), notes.map((q) => q + up), beat * 3.4, 0.15);
        else if (n < 4) b.pad(at(n, 0), notes.map((q) => q + 12 + up), beat * 4, 0.09, 1700);
      });
      for (const n of [0, 8, 12]) b.crash(at(n, 0), 0.4);
      for (const [n, list] of [[7, [50, 50, 47, 47, 43, 43, 38, 38]], [15, [53, 53, 50, 50, 46, 46, 41, 38]]]) list.forEach((q, i) => b.tom(at(n, 2 + i / 4), q, 0.5, 0.5 - i * 0.14));
      for (const [n, k, note, len] of [[4, 0, 74, 3], [4, 3, 77, 1], [5, 0, 76, 1.5], [5, 1.5, 74, 1.5], [5, 3, 73, 1], [6, 0, 74, 2], [6, 2, 70, 2], [7, 0, 69, 2], [12, 0, 77, 2], [12, 2, 74, 2], [13, 0, 79, 2], [13, 2, 77, 2], [14, 0, 76, 3], [14, 3, 79, 1], [15, 0, 81, 2]]) b.sing(at(n, k), note + up, len * beat, 0.25);
    } },
  };
  /* How much higher or lower the tune of the boss is on every map. */
  const keyOf = (place) => { const n = CS.PLACES.indexOf(place); return n < 0 ? 0 : [0, 2, -2, 3, 1, -1, 4, -3][n % 8]; };

  /* Turns the notes into sound, two bars at a time: that is much less work than everything at once.
     What rings on after the last bar is mixed into the first one, so you hear no gap. */
  async function record(id, up, rate) {
    const song = SONGS[id], beat = 60 / song.bpm, part = 8 * beat, tail = 2.8, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, rand = CS.random(7);
    const studio = () => { try { return new OAC(2, Math.ceil((part + tail) * 32000), 32000); } catch (e) { return new OAC(2, Math.ceil((part + tail) * rate), rate); } };
    let noise, hall, mix, n;
    for (let from = 0; from < song.bars; from += 2) {
      const c = studio(), r = c.sampleRate;
      if (!noise) {
        n = Math.round(song.bars * 4 * beat * r); mix = [new Float32Array(n), new Float32Array(n)];
        noise = c.createBuffer(1, r * 2, r); hall = c.createBuffer(2, Math.floor(r * 2), r);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
        for (let k = 0; k < 2; k++) { const h = hall.getChannelData(k); let y = 0; for (let i = 0; i < h.length; i++) { const t = i / r; y += (rand() * 2 - 1 - y) * (0.12 + 0.5 * Math.exp(-t * 5)); h[i] = y * Math.exp(-t * 3.2) * Math.min(1, t / 0.02); } }
      }
      const out = c.createGain(), room = c.createGain(), wet = c.createConvolver(), low = c.createBiquadFilter(), high = c.createBiquadFilter(), start = from * 4 * beat;
      wet.buffer = hall; room.gain.value = 0.8;
      /* A phone has a tiny speaker: less rumble, more of what it can play. */
      low.type = 'lowshelf'; low.frequency.value = 150; low.gain.value = -5; high.type = 'peaking'; high.frequency.value = 2400; high.Q.value = 0.6; high.gain.value = 4;
      room.connect(wet).connect(out); out.connect(low).connect(high).connect(c.destination);
      const all = band(c, out, room, noise), now = {};
      for (const k in all) now[k] = (t, ...more) => { if (t > start - 1e-6 && t < start + part - 1e-6) all[k](t - start, ...more); };
      song.write(now, (bar, k) => (bar * 4 + k) * beat, beat, up);
      const got = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); });
      const at = Math.round(start * r);
      mix.forEach((q, k) => { const d = got.getChannelData(k); for (let i = 0; i < d.length; i++) q[(at + i) % n] += d[i]; });
    }
    let top = 1e-6; for (const q of mix) for (let i = 0; i < n; i++) { const v = Math.abs(q[i]); if (v > top) top = v; }
    const b = studio().createBuffer(2, n, noise.sampleRate);
    mix.forEach((q, i) => { for (let j = 0; j < n; j++) q[j] *= 0.92 / top; b.copyToChannel(q, i); });
    return b;
  }

  CS.Music = class Music {
    constructor(sound) { this.sound = sound; this.volume = 0.6; this.tapes = new Map(); this.now = null; this.key = ''; this.turn = 0; }
    /* id: menu, boss or nothing. up: how many notes higher. */
    want(id, up = 0) {
      const { sound } = this, key = id && this.volume > 0 ? id + (id === 'boss' ? up : '') : '';
      if (key === this.key || !sound.ac || sound.ac.state !== 'running') return;
      this.key = key;
      this.turn++;
      this.hush(id === 'boss' ? 0.25 : 0.9);
      if (key) this.start(id, up);
    }
    /* Makes a tune before it is needed, so that it is there the moment the boss is. */
    ready(id, up = 0) {
      const key = id + (id === 'boss' ? up : ''), { ac } = this.sound;
      if (this.tapes.has(key) || !ac || this.volume <= 0) return this.tapes.get(key);
      /* Only one tune for bosses and one for the menu are kept: they are big. */
      for (const k of this.tapes.keys()) if (k.startsWith('boss') === (id === 'boss')) this.tapes.delete(k);
      const tape = record(id, up, ac.sampleRate);
      tape.catch((e) => { this.tapes.delete(key); this.failed = String(e); });
      this.tapes.set(key, tape);
      return tape;
    }
    async start(id, up) {
      /* You may have come and gone while it was being made: only the last wish counts, or it would play twice. */
      const { turn } = this;
      try {
        const buffer = await this.ready(id, up), { ac, limit } = this.sound;
        if (this.turn !== turn || !buffer) return;
        const src = ac.createBufferSource(), g = ac.createGain();
        src.buffer = buffer; src.loop = true; g.gain.value = 0;
        src.connect(g).connect(limit);
        src.start();
        this.now = { src, g, vol: SONGS[id].vol, id };
        this.level(id === 'boss' ? 0.15 : 0.8);
      } catch (e) { this.failed = String(e); }
    }
    /* Fades out what plays now. */
    hush(time) { const { now } = this; if (!now) return; this.now = null; const t = this.sound.ac.currentTime; now.g.gain.setTargetAtTime(0, t, time / 2); now.src.stop(t + time * 4); }
    level(time = 0.2) { if (this.now) { const t = this.sound.ac.currentTime; this.now.g.gain.setTargetAtTime(this.sound.on ? this.now.vol * this.volume * (this.quiet ? 0.35 : 1) : 0, t, time); } }
    /* Quiet while you pause, and a little faster when the boss is nearly beaten. */
    soft(on) { if (Boolean(on) !== Boolean(this.quiet)) { this.quiet = on; this.level(0.25); } }
    rush(k) { if (this.now && this.now.fast !== k) { this.now.fast = k; this.now.src.playbackRate.setTargetAtTime(k, this.sound.ac.currentTime, 0.4); } }
  };
  CS.Music.record = record;
  CS.Music.songs = SONGS;
  CS.Music.keyOf = keyOf;

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Which tune fits this moment. A look twice a second is enough. */
    tuneStep(dt) {
      if ((this.tuneIn = (this.tuneIn || 0) - dt) > 0) return;
      this.tuneIn = 0.4;
      const m = this.music || (this.music = new CS.Music(this.sound)), game = this.gaze ? this.gaze.game : this.game, busy = this.gaze || (!this.idle && this.overlay !== 'over' && game);
      m.volume = clamp(Number(this.set.music), 0, 1) || 0;
      if (!busy) { m.want(SONGS[CS.season] ? CS.season : 'menu'); m.soft(false); return; }
      if (game.calm) { m.want('den'); m.soft(this.overlay); return; }
      const boss = this.reel || game.phase === 'over' ? null : game.foes.find((f) => f.kind === 'boss' && !f.dead);
      const up = keyOf(game.world);
      if (!boss && !this.reel && game.mode === 'survival' && (game.play === 'rush' || (game.quest ? game.quest.id !== 'tower' || game.wave % 10 === 9 : game.wave % 5 === 4))) m.ready('boss', up);
      m.want(boss ? 'boss' : '', up);
      m.soft(this.overlay && this.overlay !== 'perks');
      if (boss) m.rush(boss.hp < boss.max * 0.3 ? 1.06 : 1);
    },
  });
})();
