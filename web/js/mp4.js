/* Camera Shooter - tidies up a video. A browser that records writes an mp4 in little pieces, with the length nowhere to be
   found, and some apps refuse to send that. This puts the same pictures and sounds into an ordinary mp4: one list up front that
   says what is where, and everything else behind it. Nothing is made smaller or worse. It needs no page, so it can be tested. */
(function (root) {
  const CS = (root.CS = root.CS || {}), INSIDE = ['moov', 'trak', 'mdia', 'minf', 'stbl', 'mvex', 'moof', 'traf', 'edts', 'dinf'];
  const word = (s) => [...s].map((c) => c.charCodeAt(0)), u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const join = (...parts) => { const all = parts.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p))), out = new Uint8Array(all.reduce((k, p) => k + p.length, 0)); let at = 0; for (const p of all) { out.set(p, at); at += p.length; } return out; };
  const box = (type, ...parts) => { const body = join(...parts); return join(u32(body.length + 8), word(type), body); };
  /* A list of numbers, four bytes each. */
  const ints = (list) => { const v = new DataView(new ArrayBuffer(list.length * 4)); list.forEach((n, i) => v.setInt32(i * 4, n | 0)); return new Uint8Array(v.buffer); };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);

  function read(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
    const walk = (from, to, list) => {
      for (let at = from; at + 8 <= to;) {
        let size = v.getUint32(at), head = 8;
        const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]);
        if (size === 1) { size = v.getUint32(at + 8) * 4294967296 + v.getUint32(at + 12); head = 16; }
        if (!size) size = to - at;
        if (size < head || at + size > to) throw new Error('cut off at ' + type);
        const q = { type, at, body: at + head, end: at + size, kids: [] };
        list.push(q);
        if (INSIDE.includes(type)) walk(q.body, q.end, q.kids);
        at += size;
      }
    };
    walk(0, b.length, out);
    return { v, list: out };
  }
  const kid = (q, ...path) => path.reduce((k, type) => k && k.kids.find((c) => c.type === type), q);

  /* Every picture and sound of every track, in the order they came. */
  function samples(b, v, list, tracks) {
    const runs = [];
    for (const moof of list.filter((q) => q.type === 'moof')) {
      let next = moof.at;
      for (const traf of moof.kids.filter((q) => q.type === 'traf')) {
        const h = kid(traf, 'tfhd'), flags = v.getUint32(h.body) & 0xffffff, t = tracks.get(v.getUint32(h.body + 4)), d = { ...(t || {}).std };
        let p = h.body + 8, base = next;
        if (flags & 0x1) { base = v.getUint32(p) * 4294967296 + v.getUint32(p + 4); p += 8; } else if (flags & 0x20000) base = moof.at;
        if (flags & 0x2) p += 4;
        if (flags & 0x8) { d.dur = v.getUint32(p); p += 4; }
        if (flags & 0x10) { d.size = v.getUint32(p); p += 4; }
        if (flags & 0x20) d.flags = v.getUint32(p);
        if (!t) continue;
        const when = kid(traf, 'tfdt');
        if (when) {
          const at = v.getUint8(when.body) ? v.getUint32(when.body + 4) * 4294967296 + v.getUint32(when.body + 8) : v.getUint32(when.body + 4), last = t.list[t.list.length - 1];
          /* The clock says when this piece begins, so that is how long the one before it lasted. */
          if (!last) t.start = t.clock = at; else if (at > last.at) { last.dur = at - last.at; t.clock = at; }
        }
        let pos = base;
        for (const run of traf.kids.filter((q) => q.type === 'trun')) {
          const f = v.getUint32(run.body), many = v.getUint32(run.body + 4), version = f >>> 24;
          let q = run.body + 8, first = null;
          if (f & 0x1) { pos = base + v.getInt32(q); q += 4; }
          if (f & 0x4) { first = v.getUint32(q); q += 4; }
          const chunk = { t, list: [] };
          for (let i = 0; i < many; i++) {
            const s = { at: t.clock, dur: d.dur || 0, size: d.size || 0, cts: 0, from: pos }; let kind = i === 0 && first !== null ? first : d.flags || 0;
            if (f & 0x100) { s.dur = v.getUint32(q); q += 4; }
            if (f & 0x200) { s.size = v.getUint32(q); q += 4; }
            if (f & 0x400) { kind = v.getUint32(q); q += 4; }
            if (f & 0x800) { s.cts = version ? v.getInt32(q) : v.getUint32(q); q += 4; }
            s.key = !(kind & 0x10000);
            if (s.from + s.size > b.length) throw new Error('a piece is missing');
            pos += s.size; t.clock += s.dur;
            t.list.push(s); chunk.list.push(s);
          }
          if (chunk.list.length) runs.push(chunk);
        }
        next = pos;
      }
    }
    return runs;
  }

  /* What has the same value several times in a row, as [how many, value]. */
  const rows = (list) => { const out = []; for (const x of list) { const l = out[out.length - 1]; if (l && l[1] === x) l[0]++; else out.push([1, x]); } return out; };

  CS.tidyFilm = function (data) {
    const b = data instanceof Uint8Array ? data : new Uint8Array(data), { v, list } = read(b), moov = list.find((q) => q.type === 'moov');
    if (!moov) throw new Error('not an mp4');
    /* It is an ordinary one already. */
    if (!list.some((q) => q.type === 'moof')) return b;
    const raw = (q) => b.subarray(q.at, q.end), tracks = new Map();
    for (const trak of moov.kids.filter((q) => q.type === 'trak')) {
      const h = kid(trak, 'tkhd'), m = kid(trak, 'mdia', 'mdhd'), id = v.getUint32(h.body + (v.getUint8(h.body) ? 20 : 12));
      tracks.set(id, { id, trak, h, m, scale: v.getUint32(m.body + (v.getUint8(m.body) ? 20 : 12)), std: {}, list: [], start: 0, clock: 0 });
    }
    for (const x of (kid(moov, 'mvex') || { kids: [] }).kids.filter((q) => q.type === 'trex')) { const t = tracks.get(v.getUint32(x.body + 4)); if (t) t.std = { dur: v.getUint32(x.body + 12), size: v.getUint32(x.body + 16), flags: v.getUint32(x.body + 20) }; }
    const runs = samples(b, v, list, tracks), all = [...tracks.values()].filter((t) => t.list.length);
    if (!all.length) throw new Error('nothing in it');
    /* The last one has no other behind it that says how long it lasts. */
    for (const t of all) { const n = t.list.length, l = t.list[n - 1]; if (!l.dur) l.dur = n > 1 ? t.list[n - 2].dur : Math.round(t.scale / 30); t.time = t.list.reduce((k, s) => k + s.dur, 0); }
    const SCALE = 1000, begin = Math.min(...all.map((t) => t.start / t.scale)), late = (t) => Math.round((t.start / t.scale - begin) * SCALE), long = (t) => Math.round((t.time / t.scale) * SCALE);
    const total = Math.max(...all.map((t) => late(t) + long(t)));

    /* The same head and body as before, with how long it is written in. */
    const lasting = (q, at0, at1, time) => { const c = raw(q).slice(), d = new DataView(c.buffer), one = c[q.body - q.at], at = q.body - q.at + (one ? at1 : at0); if (one) { d.setUint32(at, 0); d.setUint32(at + 4, time); } else d.setUint32(at, time); return c; };
    const table = (t, places) => {
      const parts = [raw(kid(t.trak, 'mdia', 'minf', 'stbl', 'stsd'))], put = (type, list) => parts.push(full(type, 0, u32(list.length), ints(list.flat())));
      put('stts', rows(t.list.map((s) => s.dur)));
      if (t.list.some((s) => s.cts)) parts.push(full('ctts', t.list.some((s) => s.cts < 0) ? 0x1000000 : 0, ...((r) => [u32(r.length), ints(r.flat())])(rows(t.list.map((s) => s.cts)))));
      if (t.list.some((s) => !s.key)) put('stss', t.list.flatMap((s, i) => (s.key ? [i + 1] : [])));
      const mine = runs.filter((r) => r.t === t), stsc = [];
      mine.forEach((r, i) => { if (!stsc.length || stsc[stsc.length - 1][1] !== r.list.length) stsc.push([i + 1, r.list.length, 1]); });
      put('stsc', stsc);
      parts.push(full('stsz', 0, u32(0), u32(t.list.length), ints(t.list.map((s) => s.size))));
      put('stco', mine.map((r) => places.get(r) || 0));
      return box('stbl', ...parts);
    };
    const head = lasting(kid(moov, 'mvhd'), 16, 24, total), skip = kid(moov, 'mvhd').body - kid(moov, 'mvhd').at;
    new DataView(head.buffer).setUint32(skip + (head[skip] ? 20 : 12), SCALE);
    const build = (places) => box('moov', head, ...all.map((t) => {
      const wait = late(t), edit = wait > 15 ? [box('edts', full('elst', 0, u32(2), ints([wait, -1]), [0, 1, 0, 0], ints([long(t), 0]), [0, 1, 0, 0]))] : [], mdia = kid(t.trak, 'mdia'), minf = kid(mdia, 'minf');
      const front = lasting(t.h, 20, 28, wait + long(t));
      /* On: it is part of the film. */
      front[t.h.body - t.h.at + 3] |= 3;
      return box('trak', front, ...edit, box('mdia', lasting(t.m, 16, 24, t.time), raw(kid(mdia, 'hdlr')), box('minf', ...minf.kids.filter((q) => q.type !== 'stbl').map(raw), table(t, places))));
    }));
    const top = box('ftyp', word('mp42'), u32(0), word('mp42isomavc1')), bytes = runs.map((r) => join(...r.list.map((s) => b.subarray(s.from, s.from + s.size))));
    /* The list has the same size whatever is in it, so: once to see how long it gets, and once more with the right places. */
    let at = top.length + build(new Map()).length + 8;
    const places = new Map();
    runs.forEach((r, i) => { places.set(r, at); at += bytes[i].length; });
    return join(top, build(places), box('mdat', ...bytes));
  };

  /* ---------- a long video ---------- */
  /* The same for a recording that goes on and on (record.js). It never has all of it at once: what the browser delivers goes in
     as it comes, what belongs into the file comes out, and the list of what is where is made at the end. That list can be asked
     for at any moment, and then the file is complete up to there. In the file: a word of greeting, picture and sound, the list. */
  const BIG = 4294967295;
  /* A list of numbers that gets longer without being copied each time. */
  class Row { constructor() { this.a = new Int32Array(1024); this.n = 0; } add(x) { if (this.n === this.a.length) { const b = new Int32Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = x; } }
  const packed = (n, at) => { const v = new DataView(new ArrayBuffer(n * 4)); for (let i = 0; i < n; i++) v.setInt32(i * 4, at(i)); return new Uint8Array(v.buffer); };

  CS.LongFilm = class LongFilm {
    /* head: how the tape before this one began, when a video goes on in a second file. */
    constructor(head) { this.rest = new Uint8Array(0); this.pair = null; this.size = 0; this.tracks = null; this.head = null; if (head) this.begin(head); }
    get top() { return box('ftyp', word('mp42'), u32(0), word('mp42isomavc1')); }
    /* The video goes on in another file. What has only half arrived goes along. */
    next() { const t = new LongFilm(this.head); t.rest = this.rest; t.pair = this.pair; return t; }
    /* How long it is, in seconds. */
    get time() { if (!this.tracks) return 0; const all = [...this.tracks.values()].filter((t) => t.sizes.n), from = Math.min(...all.map((t) => t.start / t.scale)); return all.length ? Math.max(...all.map((t) => t.clock / t.scale)) - from : 0; }

    /* Bytes from the browser, cut anywhere. Gives back whole pieces: { moof, data }, or { head } when a recording begins. */
    feed(bytes) {
      let b = this.rest.length ? join(this.rest, bytes) : bytes, at = 0;
      const out = [], v = new DataView(b.buffer, b.byteOffset, b.byteLength), look = (moof) => this.keyed(moof);
      while (at + 8 <= b.length) {
        let size = v.getUint32(at);
        const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]);
        if (size === 1) { if (at + 16 > b.length) break; size = v.getUint32(at + 8) * 4294967296 + v.getUint32(at + 12); }
        if (size < 8) throw new Error('not a video');
        /* Some browsers make one big piece with the list behind it. That is an ordinary video already. */
        if (type === 'mdat' && !this.pair) throw new Error('another sort');
        if (at + size > b.length) break;
        const q = b.slice(at, at + size);
        if (type === 'moov') out.push({ head: q }); else if (type === 'moof') this.pair = q; else if (type === 'mdat' && this.pair) { const moof = this.pair; out.push({ moof, data: q, get key() { return look(moof); } }); this.pair = null; }
        at += size;
      }
      this.rest = b.slice(at);
      return out;
    }

    /* A recording begins, or goes on after a break. false: it is of another kind, so it needs a tape of its own. */
    begin(head) {
      const { v, list } = read(head), moov = list[0], tracks = new Map();
      for (const trak of moov.kids.filter((q) => q.type === 'trak')) {
        const h = kid(trak, 'tkhd'), m = kid(trak, 'mdia', 'mdhd'), id = v.getUint32(h.body + (v.getUint8(h.body) ? 20 : 12)), stsd = kid(trak, 'mdia', 'minf', 'stbl', 'stsd');
        tracks.set(id, { id, trak, h, m, look: head.subarray(stsd.at, stsd.end).join(), film: Boolean(kid(trak, 'mdia', 'minf', 'vmhd')), scale: v.getUint32(m.body + (v.getUint8(m.body) ? 20 : 12)), std: {}, start: 0, clock: 0, shift: 0, last: -1, sizes: new Row(), durs: new Row(), cts: new Row(), keys: new Row(), places: [], many: new Row() });
      }
      for (const x of (kid(moov, 'mvex') || { kids: [] }).kids.filter((q) => q.type === 'trex')) { const t = tracks.get(v.getUint32(x.body + 4)); if (t) t.std = { dur: v.getUint32(x.body + 12), size: v.getUint32(x.body + 16), flags: v.getUint32(x.body + 20) }; }
      if (!this.tracks) { this.tracks = tracks; this.head = head; this.moov = moov; return true; }
      if (tracks.size !== this.tracks.size || [...tracks.values()].some((t) => { const was = this.tracks.get(t.id); return !was || was.look !== t.look || was.scale !== t.scale; })) return false;
      /* Its clock begins at nought again. Here it goes on where the last one ended. */
      const end = Math.max(...[...this.tracks.values()].map((t) => t.clock / t.scale));
      for (const t of this.tracks.values()) { t.shift = Math.ceil(end * t.scale); t.std = tracks.get(t.id).std; }
      return true;
    }
    /* Does this piece begin with a whole picture? Only there can a second file begin. */
    keyed(moof) {
      if (!this.tracks) return true;
      const { v, list } = read(moof);
      for (const traf of list[0].kids.filter((q) => q.type === 'traf')) {
        const h = kid(traf, 'tfhd'), t = this.tracks.get(v.getUint32(h.body + 4)), run = kid(traf, 'trun');
        if (!t || !t.film || !run) continue;
        const f = v.getUint32(run.body) & 0xffffff, hf = v.getUint32(h.body) & 0xffffff;
        let q = run.body + 8, kind = t.std.flags || 0;
        if (hf & 0x20) kind = v.getUint32(h.body + 8 + (hf & 1 ? 8 : 0) + (hf & 2 ? 4 : 0) + (hf & 8 ? 4 : 0) + (hf & 16 ? 4 : 0));
        if (f & 1) q += 4;
        if (f & 4) kind = v.getUint32(q); else if (f & 0x400) kind = v.getUint32(q + (f & 0x100 ? 4 : 0) + (f & 0x200 ? 4 : 0));
        return !(kind & 0x10000);
      }
      return true;
    }

    /* Writes down what is in a piece, which goes into the file as it is: { data } behind everything before it. many: how long it is. */
    take(moof, many) {
      const { v, list } = read(moof), at0 = this.size || this.top.length, from = at0 - moof.length;
      for (const traf of list[0].kids.filter((q) => q.type === 'traf')) {
        const h = kid(traf, 'tfhd'), flags = v.getUint32(h.body) & 0xffffff, t = this.tracks.get(v.getUint32(h.body + 4));
        if (!t) continue;
        let p = h.body + 8, { dur = 0, size = 0, flags: usual = 0 } = t.std;
        if (flags & 0x1) p += 8;
        if (flags & 0x2) p += 4;
        if (flags & 0x8) { dur = v.getUint32(p); p += 4; }
        if (flags & 0x10) { size = v.getUint32(p); p += 4; }
        if (flags & 0x20) usual = v.getUint32(p);
        const when = kid(traf, 'tfdt');
        if (when) {
          const at = t.shift + (v.getUint8(when.body) ? v.getUint32(when.body + 4) * 4294967296 + v.getUint32(when.body + 8) : v.getUint32(when.body + 4));
          if (!t.sizes.n) t.start = t.clock = at; else if (at > t.last) { t.durs.a[t.durs.n - 1] = at - t.last; t.clock = at; }
        }
        let pos = moof.length + 8;
        for (const run of traf.kids.filter((q) => q.type === 'trun')) {
          const f = v.getUint32(run.body), n = v.getUint32(run.body + 4), version = f >>> 24;
          let q = run.body + 8, first = null;
          if (f & 0x1) { pos = v.getInt32(q); q += 4; }
          if (f & 0x4) { first = v.getUint32(q); q += 4; }
          if (!n) continue;
          t.places.push(from + pos); t.many.add(n);
          for (let i = 0; i < n; i++) {
            let d = dur, s = size, c = 0, kind = i === 0 && first !== null ? first : usual;
            if (f & 0x100) { d = v.getUint32(q); q += 4; }
            if (f & 0x200) { s = v.getUint32(q); q += 4; }
            if (f & 0x400) { kind = v.getUint32(q); q += 4; }
            if (f & 0x800) { c = version ? v.getInt32(q) : v.getUint32(q); q += 4; }
            if (kind & 0x10000) t.rough = true; else t.keys.add(t.sizes.n + 1);
            if (c) { t.moved = true; if (c < 0) t.early = true; }
            t.sizes.add(s); t.durs.add(d); t.cts.add(c); t.last = t.clock; t.clock += d; pos += s;
          }
          if (pos - moof.length > many) throw new Error('a piece is missing');
        }
      }
      this.size = at0 + many;
    }

    /* The list. After it nothing else is needed. */
    tail() {
      const { head: b, moov } = this, raw = (q) => b.subarray(q.at, q.end), all = [...(this.tracks || new Map()).values()].filter((t) => t.sizes.n);
      if (!all.length) return null;
      const SCALE = 1000, begin = Math.min(...all.map((t) => t.start / t.scale)), late = (t) => Math.round((t.start / t.scale - begin) * SCALE);
      /* The last one has no other behind it that says how long it lasts. */
      const times = new Map(all.map((t) => { const n = t.durs.n; let end = 0; if (!t.durs.a[n - 1]) end = n > 1 ? t.durs.a[n - 2] : Math.round(t.scale / 30); return [t, { end, time: t.clock - t.start + end }]; })), long = (t) => Math.round((times.get(t).time / t.scale) * SCALE), total = Math.max(...all.map((t) => late(t) + long(t)));
      const lasting = (q, at0, at1, time) => { const c = raw(q).slice(), d = new DataView(c.buffer), one = c[q.body - q.at], at = q.body - q.at + (one ? at1 : at0); if (one) { d.setUint32(at, Math.floor(time / 4294967296)); d.setUint32(at + 4, time % 4294967296); } else d.setUint32(at, time); return c; };
      /* What has the same value several times in a row: [how many, value]. */
      const runs = (n, at) => { const out = []; for (let i = 0; i < n; i++) { const x = at(i), l = out.length; if (l && out[l - 1] === x) out[l - 2]++; else out.push(1, x); } return [u32(out.length / 2), packed(out.length, (i) => out[i])]; };
      const table = (t) => {
        const n = t.sizes.n, { end } = times.get(t), list = [raw(kid(t.trak, 'mdia', 'minf', 'stbl', 'stsd'))];
        list.push(full('stts', 0, ...runs(n, (i) => (end && i === n - 1 ? end : t.durs.a[i]))));
        if (t.moved) list.push(full('ctts', t.early ? 0x1000000 : 0, ...runs(n, (i) => t.cts.a[i])));
        if (t.rough) list.push(full('stss', 0, u32(t.keys.n), packed(t.keys.n, (i) => t.keys.a[i])));
        const c = []; for (let i = 0; i < t.many.n; i++) if (!i || c[c.length - 2] !== t.many.a[i]) c.push(i + 1, t.many.a[i], 1);
        list.push(full('stsc', 0, u32(c.length / 3), packed(c.length, (i) => c[i])), full('stsz', 0, u32(0), u32(n), packed(n, (i) => t.sizes.a[i])));
        const m = t.places, wide = m[m.length - 1] > BIG;
        list.push(wide ? full('co64', 0, u32(m.length), packed(m.length * 2, (i) => (i & 1 ? m[i >> 1] % 4294967296 : Math.floor(m[i >> 1] / 4294967296)))) : full('stco', 0, u32(m.length), packed(m.length, (i) => m[i])));
        return box('stbl', ...list);
      };
      const mvhd = kid(moov, 'mvhd'), front = lasting(mvhd, 16, 24, total), skip = mvhd.body - mvhd.at;
      new DataView(front.buffer).setUint32(skip + (front[skip] ? 20 : 12), SCALE);
      return box('moov', front, ...all.map((t) => {
        const wait = late(t), edit = wait > 15 ? [box('edts', full('elst', 0, u32(2), ints([wait, -1]), [0, 1, 0, 0], ints([long(t), 0]), [0, 1, 0, 0]))] : [], mdia = kid(t.trak, 'mdia'), minf = kid(mdia, 'minf'), h = lasting(t.h, 20, 28, wait + long(t));
        h[t.h.body - t.h.at + 3] |= 3;
        return box('trak', h, ...edit, box('mdia', lasting(t.m, 16, 24, times.get(t).time), raw(kid(mdia, 'hdlr')), box('minf', ...minf.kids.filter((q) => q.type !== 'stbl').map(raw), table(t))));
      }));
    }
  };
  if (typeof module !== 'undefined') module.exports = CS;
})(typeof window !== 'undefined' ? window : globalThis);
