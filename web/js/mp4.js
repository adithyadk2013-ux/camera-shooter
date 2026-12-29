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
  if (typeof module !== 'undefined') module.exports = CS;
})(typeof window !== 'undefined' ? window : globalThis);
