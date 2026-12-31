/* Camera Shooter - draws the menus, buttons and numbers into a video, new in version 4.2.1. A browser can film the 3D picture,
   but not what lies on top of it, unless it asks you every time which window it may look at. So this looks at every part
   of the page the way the browser does (where it is, its colours, its words) and draws it once more. It only knows the
   kinds of drawing this game uses. Used by record.js.                                                                    */
(function () {
  const CS = window.CS, num = (s) => parseFloat(s) || 0, near = (a, b) => Math.abs(a - b) < 0.001;
  const CLEAR = /^(transparent|rgba\(\d+, \d+, \d+, 0\))$/;
  /* Splits at commas, but not at those inside brackets. */
  const parts = (s) => { const out = []; let deep = 0, from = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') deep++; else if (c === ')') deep--; else if (c === ',' && !deep) { out.push(s.slice(from, i).trim()); from = i + 1; } } out.push(s.slice(from).trim()); return out; };
  /* "rgb(1, 2, 3) 0px 2px 4px 1px inset" as numbers. */
  const kept = new Map(), once = (kind, s, make) => { const k = kind + s; let v = kept.get(k); if (v === undefined) { if (kept.size > 900) kept.clear(); v = make(s); kept.set(k, v); } return v; };
  const shades = (s) => (s === 'none' || !s ? [] : once('s', s, () => parts(s).map((q) => { const color = (q.match(/^(rgba?|color|hsla?)\([^)]*\)|^#\w+|^[a-z]+(?= )/) || ['#000'])[0], n = q.replace(color, '').match(/-?[\d.]+px/g) || []; return { color, x: num(n[0]), y: num(n[1]), blur: num(n[2]), wide: num(n[3]), inset: /inset/.test(q) }; }).reverse()));
  const WIDTHS = [[118, 'expanded'], [106, 'semi-expanded'], [94, 'normal'], [81, 'semi-condensed'], [0, 'condensed']];
  const font = (cs) => `${cs.fontStyle === 'italic' ? 'italic ' : ''}${cs.fontWeight} ${WIDTHS.find(([n]) => num(cs.fontStretch || '100%') >= n)[1]} ${cs.fontSize} ${cs.fontFamily}`;
  const cased = (s, how) => (how === 'uppercase' ? s.toUpperCase() : how === 'lowercase' ? s.toLowerCase() : how === 'capitalize' ? s.replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : s);

  /* A box with round corners. r: four of them, or 0. */
  const shape = (g, x, y, w, h, r) => {
    if (!r) { g.rect(x, y, w, h); return; }
    const k = Math.min(1, w / Math.max(r[0] + r[1], r[2] + r[3], 0.001), h / Math.max(r[0] + r[3], r[1] + r[2], 0.001)), [a, b, c, d] = r.map((q) => Math.max(0, q * k));
    g.moveTo(x + a, y); g.lineTo(x + w - b, y); g.arcTo(x + w, y, x + w, y + b, b); g.lineTo(x + w, y + h - c); g.arcTo(x + w, y + h, x + w - c, y + h, c);
    g.lineTo(x + d, y + h); g.arcTo(x, y + h, x, y + h - d, d); g.lineTo(x, y + a); g.arcTo(x, y, x + a, y, a); g.closePath();
  };
  const corners = (cs, w, h) => {
    const s = cs.borderRadius;
    if (!s || s === '0px') return 0;
    const n = s.split('/')[0].trim().split(/\s+/).map((q) => (q.endsWith('%') ? (Math.min(w, h) * num(q)) / 100 : num(q)));
    return [n[0], n[1] ?? n[0], n[2] ?? n[0], n[3] ?? n[1] ?? n[0]];
  };
  const wider = (r, by) => (r ? r.map((q) => (q ? Math.max(0, q + by) : 0)) : 0);

  /* What the style sheet puts before and after things. The page does not say where those are, so they are looked up. */
  let extras = null;
  const lookUp = () => {
    const found = { before: [], after: [] };
    const walk = (rules) => { for (const r of rules) { if (r.selectorText) for (const s of parts(r.selectorText)) { const m = s.match(/^(.*?)::?(before|after)$/); if (m) found[m[2]].push(m[1] || '*'); } else if (r.cssRules) walk(r.cssRules); } };
    for (const s of document.styleSheets) try { walk(s.cssRules); } catch (e) { /* a sheet from somewhere else */ }
    extras = { before: found.before.join(',') || ':not(*)', after: found.after.join(',') || ':not(*)' };
  };

  CS.Painter = class Painter {
    constructor() { this.lines = new WeakMap(); this.dyed = new WeakMap(); this.paths = new Map(); this.loose = new Map(); this.range = document.createRange(); this.gauge = document.createElement('canvas').getContext('2d'); if (!extras) lookUp(); }

    /* Draws these parts of the page. g already has the right size: one step in it is one step on the page. k: how big a step is. */
    draw(g, list, k = 1) {
      this.g = g; this.k = k; this.box = { l: 0, t: 0, r: innerWidth, b: innerHeight }; this.count = 0;
      this.row(list, null, 1);
    }

    /* Brothers and sisters, in the order in which they cover each other. */
    row(nodes, m, alpha, inside) {
      const list = [];
      let last = -9, mixed = false;
      for (const n of nodes) {
        if (n.nodeType === 3) { if (inside && /\S/.test(n.data)) { list.push([0, n]); if (last > 0) mixed = true; last = 0; } continue; }
        if (n.nodeType !== 1 || n.localName === 'script' || n.localName === 'style' || (this.skip && this.skip.has(n))) continue;
        const r = n.getBoundingClientRect(), { box } = this, far = n.firstElementChild ? 160 : 0;
        /* Outside of what can be seen: most of a long list. Something in it may still stick out, so only when it is well away. */
        if (r.width && r.height && (r.right < box.l - far || r.left > box.r + far || r.bottom < box.t - far || r.top > box.b + far)) continue;
        const cs = getComputedStyle(n);
        if (cs.display === 'none') continue;
        const z = parseInt(cs.zIndex, 10), at = cs.position !== 'static' ? z || 0.5 : z || (cs.opacity !== '1' || cs.transform !== 'none' ? 0.5 : 0);
        if (at < last) mixed = true;
        last = at;
        list.push([at, n, cs, r]);
      }
      if (mixed) list.sort((a, b) => a[0] - b[0]);
      for (const [, n, cs, r] of list) if (cs) this.one(n, cs, r, m, alpha); else this.words(n, inside, m, alpha);
    }

    /* One part of the page, and everything in it. m: how what it is in was turned or made bigger. */
    one(el, cs, r, m, over) {
      const { g } = this, alpha = over * +cs.opacity;
      if (alpha < 0.01) return;
      const seen = cs.visibility === 'visible', svg = el.localName === 'svg';
      let b = r, turned = false;
      if (m) b = this.flat(r, m, svg ? num(cs.width) : el.offsetWidth, svg ? num(cs.height) : el.offsetHeight);
      if (cs.transform !== 'none') {
        const l = new DOMMatrix(cs.transform);
        /* Moved only: then the place the browser tells is right already. */
        if (!near(l.a, 1) || !near(l.d, 1) || !near(l.b, 0) || !near(l.c, 0)) {
          if (Math.abs(l.a * l.d - l.b * l.c) < 1e-5) return;
          const w = svg ? num(cs.width) : el.offsetWidth, h = svg ? num(cs.height) : el.offsetHeight, c = m ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : { x: r.x + r.width / 2, y: r.y + r.height / 2 };
          const o = cs.transformOrigin.split(' ').map(num), dx = o[0] - w / 2, dy = o[1] - h / 2, x = c.x - dx + l.a * dx + l.c * dy - l.e, y = c.y - dy + l.b * dx + l.d * dy - l.f;
          const own = new DOMMatrix().translate(x + dx + l.e, y + dy + l.f).multiply(new DOMMatrix([l.a, l.b, l.c, l.d, 0, 0])).translate(-x - dx, -y - dy);
          g.save(); g.transform(own.a, own.b, own.c, own.d, own.e, own.f);
          m = m ? m.multiply(own) : own; turned = true;
          b = { x: x - w / 2, y: y - h / 2, width: w, height: h };
        }
      }
      const { x, y, width: w, height: h } = b, cut = cs.clipPath !== 'none' && w && h;
      if (cut) { g.save(); this.cutOut(cs.clipPath, x, y, w, h); }
      g.globalAlpha = alpha;
      const round = w && h ? corners(cs, w, h) : 0;
      /* A slider says it has a white wall behind it, but does not show one. */
      if (seen && w && h && el.type !== 'range') { this.count++; if (cs.maskImage && cs.maskImage !== 'none') this.stencil(cs, x, y, w, h); else this.panel(cs, x, y, w, h, round); }
      const kind = el.localName;
      if (svg) { if (seen && w) this.icon(el, cs, x, y, w, h, alpha); }
      else if (kind === 'img' || kind === 'canvas' || kind === 'video') { if (seen && w) this.picture(el, cs, x, y, w, h, round); }
      else if (kind === 'input' || kind === 'textarea' || kind === 'select') { if (seen && w) this.field(el, cs, x, y, w, h, m, alpha); }
      else {
        const hides = cs.overflowX !== 'visible' || cs.overflowY !== 'visible', was = this.box;
        if (hides && w && h) {
          g.save(); g.beginPath();
          const [bl, bt, br, bb] = [num(cs.borderLeftWidth), num(cs.borderTopWidth), num(cs.borderRightWidth), num(cs.borderBottomWidth)];
          shape(g, x + bl, y + bt, w - bl - br, h - bt - bb, wider(round, -bl)); g.clip();
          this.box = { l: Math.max(was.l, r.left), t: Math.max(was.t, r.top), r: Math.min(was.r, r.right), b: Math.min(was.b, r.bottom) };
        }
        if (seen && el.matches(extras.before)) this.extra(el, cs, '::before', b, m, alpha);
        this.row(el.childNodes, m, alpha, el);
        if (seen && el.matches(extras.after)) this.extra(el, cs, '::after', b, m, alpha);
        if (hides && w && h) { g.restore(); this.box = was; }
      }
      if (seen && w && cs.outlineStyle !== 'none' && num(cs.outlineWidth)) {
        const o = num(cs.outlineOffset), t = num(cs.outlineWidth);
        g.globalAlpha = alpha; g.fillStyle = cs.outlineColor; g.beginPath();
        shape(g, x - o - t, y - o - t, w + 2 * (o + t), h + 2 * (o + t), wider(round, o + t)); shape(g, x - o, y - o, w + 2 * o, h + 2 * o, wider(round, o)); g.fill('evenodd');
      }
      if (cut) g.restore();
      if (turned) g.restore();
    }

    /* Where something would be if nothing around it had been turned. */
    flat(r, m, w, h) { const p = m.inverse().transformPoint({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); return { x: p.x - w / 2, y: p.y - h / 2, width: w, height: h }; }

    cutOut(s, x, y, w, h) {
      const { g } = this, of = (q, all) => (q.endsWith('%') ? (num(q) * all) / 100 : num(q));
      g.beginPath();
      if (s.startsWith('polygon')) parts(s.slice(8, -1)).forEach((q, i) => { const [a, b] = q.split(/\s+/); g[i ? 'lineTo' : 'moveTo'](x + of(a, w), y + of(b, h)); });
      else if (s.startsWith('inset')) { const n = s.slice(6, -1).split(/\s+/), t = of(n[0], h), r = of(n[1] ?? n[0], w), b = of(n[2] ?? n[0], h), l = of(n[3] ?? n[1] ?? n[0], w); g.rect(x + l, y + t, w - l - r, h - t - b); } else g.rect(x, y, w, h);
      g.clip();
    }

    /* Shadow, colour, shading and border of a box. */
    panel(cs, x, y, w, h, r) {
      const { g, k } = this, all = shades(cs.boxShadow), solid = !CLEAR.test(cs.backgroundColor);
      for (const s of all) if (!s.inset && !CLEAR.test(s.color)) {
        /* Only next to the box, never through it. */
        const far = s.blur * 2 + s.wide + Math.abs(s.x) + Math.abs(s.y) + 4, X = x + s.x - s.wide, Y = y + s.y - s.wide, W = w + 2 * s.wide, H = h + 2 * s.wide;
        g.save(); g.beginPath(); g.rect(x - far, y - far, w + 2 * far, h + 2 * far); shape(g, x, y, w, h, r); g.clip('evenodd'); g.beginPath();
        if (s.blur) { const away = 4000; g.shadowColor = s.color; g.shadowBlur = s.blur * k; g.shadowOffsetX = away * k; g.fillStyle = '#000'; shape(g, X - away, Y, W, H, wider(r, s.wide)); } else { g.fillStyle = s.color; shape(g, X, Y, W, H, wider(r, s.wide)); }
        g.fill(); g.restore();
      }
      if (solid) { g.fillStyle = cs.backgroundColor; g.beginPath(); shape(g, x, y, w, h, r); g.fill(); }
      if (cs.backgroundImage !== 'none') this.shading(cs, x, y, w, h, r);
      for (const s of all) if (s.inset) { g.fillStyle = s.color; g.beginPath(); shape(g, x, y, w, h, r); shape(g, x + s.wide + s.x, y + s.wide + s.y, w - 2 * s.wide, h - 2 * s.wide, wider(r, -s.wide)); g.save(); g.clip('evenodd'); g.beginPath(); shape(g, x, y, w, h, r); g.fill(); g.restore(); }
      const t = num(cs.borderTopWidth), R = num(cs.borderRightWidth), b = num(cs.borderBottomWidth), l = num(cs.borderLeftWidth);
      if (!t && !R && !b && !l) return;
      const [ct, cr, cb, cl] = [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor], ring = () => { g.beginPath(); shape(g, x, y, w, h, r); shape(g, x + l, y + t, w - l - R, h - t - b, wider(r, -Math.max(t, l))); };
      if (ct === cr && ct === cb && ct === cl) { if (!CLEAR.test(ct)) { ring(); g.fillStyle = ct; g.fill('evenodd'); } return; }
      const cx = x + w / 2, cy = y + h / 2;
      for (const [wide, color, a] of [[t, ct, [x, y, x + w, y]], [R, cr, [x + w, y, x + w, y + h]], [b, cb, [x + w, y + h, x, y + h]], [l, cl, [x, y + h, x, y]]]) if (wide && !CLEAR.test(color)) {
        g.save();
        /* All sides there, in other colours: each one takes its quarter. */
        if (t && R && b && l) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.clip(); }
        ring(); g.fillStyle = color; g.fill('evenodd'); g.restore();
      }
    }

    /* Colours that run into each other, or a picture on a wall. */
    shading(cs, x, y, w, h, r) {
      const { g } = this;
      for (const s of parts(cs.backgroundImage).reverse()) {
        const url = s.match(/^url\("?(.*?)"?\)$/);
        if (url) {
          const img = this.load(url[1]);
          if (!img) continue;
          g.save(); g.beginPath(); shape(g, x, y, w, h, r); g.clip();
          if (cs.backgroundRepeat === 'no-repeat') { const k = /cover/.test(cs.backgroundSize) ? Math.max(w / img.width, h / img.height) : Math.min(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); } else for (let at = x; at < x + w; at += img.width) g.drawImage(img, at, y);
          g.restore(); continue;
        }
        const m = s.match(/^(linear|radial)-gradient\((.*)\)$/);
        if (!m) continue;
        const list = parts(m[2]), head = /^(to |[-\d.]+(deg|turn|rad)|circle|ellipse|closest|farthest|at )/.test(list[0]) ? list.shift() : '';
        let paint, long, sx = 1, sy = 1;
        if (m[1] === 'linear') {
          const side = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[head], a = ((side ?? (head ? num(head) : 180)) * Math.PI) / 180, ux = Math.sin(a), uy = -Math.cos(a);
          long = Math.abs(w * ux) + Math.abs(h * uy);
          const cx = x + w / 2, cy = y + h / 2; paint = g.createLinearGradient(cx - (ux * long) / 2, cy - (uy * long) / 2, cx + (ux * long) / 2, cy + (uy * long) / 2);
        } else {
          const close = /closest-side/.test(head), rx = (w / 2) * (close ? 1 : Math.SQRT2), ry = (h / 2) * (close ? 1 : Math.SQRT2);
          long = rx; sy = ry / rx; paint = 0;
          if (/circle/.test(head)) { long = close ? Math.min(w, h) / 2 : Math.hypot(w, h) / 2; sy = 1; }
        }
        const stops = list.map((q) => { const p = q.match(/\s(-?[\d.]+)(%|px)$/); return [p ? q.slice(0, p.index) : q, p ? (p[2] === '%' ? num(p[1]) / 100 : num(p[1]) / long) : null]; });
        if (stops[0][1] === null) stops[0][1] = 0;
        if (stops[stops.length - 1][1] === null) stops[stops.length - 1][1] = 1;
        for (let i = 1; i < stops.length; i++) if (stops[i][1] === null) { let j = i; while (stops[j][1] === null) j++; stops[i][1] = stops[i - 1][1] + (stops[j][1] - stops[i - 1][1]) / (j - i + 1); }
        /* See-through means: the same colour, but nothing of it. */
        stops.forEach((q, i) => { if (CLEAR.test(q[0])) { const n = (stops[i + 1] || stops[i - 1] || q)[0].match(/^rgba?\((\d+), (\d+), (\d+)/); if (n) q[0] = `rgba(${n[1]}, ${n[2]}, ${n[3]}, 0)`; } });
        const end = Math.max(1, ...stops.map((q) => q[1]));
        if (m[1] === 'radial') paint = g.createRadialGradient(0, 0, 0, 0, 0, long * end);
        else if (end > 1) stops.forEach((q) => { q[1] = Math.min(1, q[1]); });
        for (const [color, at] of stops) paint.addColorStop(Math.max(0, m[1] === 'radial' ? at / end : at), color);
        g.save(); g.beginPath(); shape(g, x, y, w, h, r); g.fillStyle = paint;
        if (m[1] === 'radial') { g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(sx, sy); g.fillRect(-w, -h / sy, w * 2, (h * 2) / sy); } else g.fill();
        g.restore();
      }
    }

    /* A picture that the style sheet names. It is there a moment later. */
    load(url) {
      let q = this.loose.get(url);
      if (!q) { q = { img: new Image() }; q.img.onload = () => { q.ok = true; if (this.onready) this.onready(); }; q.img.src = url; this.loose.set(url, q); }
      return q.ok ? q.img : null;
    }
    /* A colour through a stencil. */
    stencil(cs, x, y, w, h) {
      const url = cs.maskImage.match(/^url\("?(.*?)"?\)$/), img = url && this.load(url[1].replace(/\\(.)/g, '$1'));
      if (img) { const k = Math.min(w / img.width, h / img.height); this.g.drawImage(this.dye(img, cs.backgroundColor), x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); }
    }
    /* The same picture in one colour. */
    dye(img, color) {
      let q = this.dyed.get(img);
      if (!q) this.dyed.set(img, (q = {}));
      if (q.src !== img.src) { q.src = img.src; q.at = {}; }
      if (!q.at[color]) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = c.getContext('2d'); t.drawImage(img, 0, 0, w, h); t.globalCompositeOperation = 'source-in'; t.fillStyle = color; t.fillRect(0, 0, w, h); q.at[color] = c; }
      return q.at[color];
    }
    /* Filters: all black, all white, and a shadow in the shape of the picture. */
    filtered(cs, fn) {
      const { g, k } = this, f = cs.filter;
      if (!f || f === 'none') { fn(''); return; }
      const drop = f.match(/drop-shadow\((.*?\)|\w+) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px\)/), flat = /brightness\(0\)/.test(f) ? (/invert\(1\)/.test(f) ? '#fff' : '#000') : '';
      g.save();
      if (drop) { g.shadowColor = drop[1]; g.shadowOffsetX = +drop[2] * k; g.shadowOffsetY = +drop[3] * k; g.shadowBlur = +drop[4] * 2 * k; }
      fn(flat); g.restore();
    }
    picture(el, cs, x, y, w, h, r) {
      const { g } = this, film = el.localName === 'video', iw = film ? el.videoWidth : el.naturalWidth || el.width, ih = film ? el.videoHeight : el.naturalHeight || el.height;
      if (!iw || !ih || (film && el.readyState < 2) || (el.localName === 'img' && !el.complete)) return;
      const pl = num(cs.paddingLeft) + num(cs.borderLeftWidth), pt = num(cs.paddingTop) + num(cs.borderTopWidth), W = w - pl - num(cs.paddingRight) - num(cs.borderRightWidth), H = h - pt - num(cs.paddingBottom) - num(cs.borderBottomWidth);
      let sx = W / iw, sy = H / ih;
      if (cs.objectFit === 'contain') sx = sy = Math.min(sx, sy); else if (cs.objectFit === 'cover') sx = sy = Math.max(sx, sy); else if (cs.objectFit === 'none') sx = sy = 1; else if (cs.objectFit === 'scale-down') sx = sy = Math.min(1, sx, sy);
      const at = (cs.objectPosition || '50% 50%').split(' ').map((q, i) => (q.endsWith('%') ? (num(q) / 100) * (i ? H - ih * sy : W - iw * sx) : num(q))), cut = r || cs.objectFit === 'cover' || cs.objectFit === 'none';
      if (cut) { g.save(); g.beginPath(); shape(g, x, y, w, h, r); g.clip(); }
      try { this.filtered(cs, (flat) => g.drawImage(flat && !film ? this.dye(el, flat) : el, x + pl + at[0], y + pt + (at[1] || 0), iw * sx, ih * sy)); } catch (e) { /* not there yet, or broken */ }
      if (cut) g.restore();
    }

    /* The little signs on the buttons. */
    icon(svg, cs, x, y, w, h, alpha) {
      const v = (svg.getAttribute('viewBox') || `0 0 ${w} ${h}`).split(/[\s,]+/).map(Number), pl = num(cs.paddingLeft), pt = num(cs.paddingTop), W = w - pl - num(cs.paddingRight), H = h - pt - num(cs.paddingBottom), k = Math.min(W / v[2], H / v[3]), { g } = this;
      g.save();
      if (cs.overflowX !== 'visible') { g.beginPath(); g.rect(x, y, w, h); g.clip(); }
      g.translate(x + pl + (W - v[2] * k) / 2 - v[0] * k, y + pt + (H - v[3] * k) / 2 - v[1] * k); g.scale(k, k);
      this.filtered(cs, () => { for (const c of svg.children) this.stroke(c, alpha); });
      g.restore();
    }
    stroke(el, over) {
      const { g } = this, cs = getComputedStyle(el), a = (n) => +el.getAttribute(n) || 0, tag = el.localName;
      if (cs.display === 'none' || cs.visibility !== 'visible') return;
      const alpha = over * +cs.opacity, turn = el.transform && el.transform.baseVal.numberOfItems ? el.transform.baseVal.consolidate().matrix : null;
      if (turn) { g.save(); g.transform(turn.a, turn.b, turn.c, turn.d, turn.e, turn.f); }
      if (tag === 'g') for (const c of el.children) this.stroke(c, alpha);
      else {
        const key = tag === 'path' ? el.getAttribute('d') : tag + [...el.attributes].map((q) => (/^(c?[xy]|r[xy]?|[xy][12]|width|height|points)$/.test(q.name) ? q.name + q.value : '')).join();
        let p = this.paths.get(key);
        if (!p) {
          p = tag === 'path' ? new Path2D(key || '') : new Path2D();
          if (tag === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7);
          else if (tag === 'ellipse') p.ellipse(a('cx'), a('cy'), a('rx'), a('ry'), 0, 0, 7);
          else if (tag === 'rect') { const r = a('rx') || a('ry'); shape(p, a('x'), a('y'), a('width'), a('height'), r ? [r, r, r, r] : 0); }
          else if (tag === 'line') { p.moveTo(a('x1'), a('y1')); p.lineTo(a('x2'), a('y2')); }
          else if (tag === 'polygon' || tag === 'polyline') { const n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number); for (let i = 0; i + 1 < n.length; i += 2) p[i ? 'lineTo' : 'moveTo'](n[i], n[i + 1]); if (tag === 'polygon') p.closePath(); }
          this.paths.set(key, p);
        }
        g.globalAlpha = alpha * (cs.fillOpacity ? +cs.fillOpacity : 1);
        if (cs.fill !== 'none' && !CLEAR.test(cs.fill)) { g.fillStyle = cs.fill; g.fill(p, cs.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'); }
        if (cs.stroke !== 'none' && num(cs.strokeWidth)) { g.globalAlpha = alpha; g.strokeStyle = cs.stroke; g.lineWidth = num(cs.strokeWidth); g.lineCap = cs.strokeLinecap || 'butt'; g.lineJoin = cs.strokeLinejoin || 'miter'; const dash = cs.strokeDasharray && cs.strokeDasharray !== 'none' ? cs.strokeDasharray.split(/[\s,]+/).map(num) : []; if (dash.length) { g.setLineDash(dash); g.lineDashOffset = num(cs.strokeDashoffset); } g.stroke(p); if (dash.length) g.setLineDash([]); }
      }
      if (turn) g.restore();
    }

    /* A dot or a word before or after something. */
    extra(el, cs, which, b, m, alpha) {
      const ps = getComputedStyle(el, which), { g } = this;
      if (ps.display === 'none' || !ps.content || ps.content === 'none' || ps.content === 'normal' || +ps.opacity * alpha < 0.01) return;
      const w = num(ps.width) + (ps.boxSizing === 'border-box' ? 0 : num(ps.paddingLeft) + num(ps.paddingRight) + num(ps.borderLeftWidth) * 2), h = num(ps.height) + (ps.boxSizing === 'border-box' ? 0 : num(ps.paddingTop) + num(ps.paddingBottom) + num(ps.borderTopWidth) * 2);
      const text = (ps.content.match(/^["'](.*)["']$/) || ['', ''])[1];
      let x, y;
      if (ps.position === 'absolute' || ps.position === 'fixed') {
        let q = b, qs = cs, on = el;
        if (ps.position === 'fixed') { q = { x: 0, y: 0 }; qs = null; } else while (qs.position === 'static' && qs.transform === 'none' && on.parentElement) { on = on.parentElement; qs = getComputedStyle(on); q = on.getBoundingClientRect(); }
        x = q.x + (qs ? num(qs.borderLeftWidth) : 0) + num(ps.left); y = q.y + (qs ? num(qs.borderTopWidth) : 0) + num(ps.top);
      } else {
        /* In the row of words: next to the first or the last one. */
        this.range.selectNodeContents(el);
        const all = [...this.range.getClientRects()].filter((q) => q.width), first = all[0], end = all[all.length - 1], grid = /flex|grid/.test(cs.display) && !all.length;
        if (grid) { x = b.x + (b.width - w) / 2; y = b.y + (b.height - h) / 2; }
        else if (which === '::before') { x = b.x + num(cs.paddingLeft) + num(cs.borderLeftWidth); const mid = first ? first.y + first.height / 2 : b.y + b.height / 2; y = mid - h / 2; if (first && first.x - x < w - 1) x = first.x - w - num(ps.marginRight); }
        else { x = (end ? end.right : b.x) + num(ps.marginLeft); y = end ? end.y : b.y; if (text) { g.globalAlpha = alpha * +ps.opacity; this.say(text, ps, x, y, 0, end ? end.height : b.height, alpha * +ps.opacity); return; } }
      }
      const l = ps.transform !== 'none' ? new DOMMatrix(ps.transform) : null;
      g.save(); g.globalAlpha = alpha * +ps.opacity;
      if (l) { const o = ps.transformOrigin.split(' ').map(num); g.translate(x + o[0], y + o[1]); g.transform(l.a, l.b, l.c, l.d, l.e, l.f); g.translate(-x - o[0], -y - o[1]); }
      if (ps.maskImage && ps.maskImage !== 'none') this.stencil(ps, x, y, w, h);
      else this.filtered(ps, () => this.panel(ps, x, y, w, h, corners(ps, w, h)));
      if (text) this.say(text, ps, x, y, 0, h || num(ps.lineHeight), alpha * +ps.opacity);
      g.restore();
    }

    /* A piece of text on the page: which words are in which line, and where. */
    words(node, el, m, alpha) {
      const cs = getComputedStyle(el), { range } = this;
      if (cs.visibility !== 'visible' || cs.fontSize === '0px') return;
      range.selectNodeContents(node);
      let all = [...range.getClientRects()].filter((q) => q.width > 0.4);
      const s = node.data;
      if (!all.length) return;
      /* One line: only where the letters are, without the spaces around them. */
      if (all.length === 1 && /^\s|\s$/.test(s)) { range.setStart(node, s.search(/\S/)); range.setEnd(node, s.trimEnd().length); all = [range.getBoundingClientRect()]; }
      const pre = /^pre/.test(cs.whiteSpace), tidy = (q, end) => (pre ? q.replace(/\n/g, '') : q.replace(/\s+/g, ' ')).replace(/\u00ad$/, end ? '-' : '').replace(/\u00ad/g, '');
      let text;
      if (all.length === 1) text = [tidy(s.trim())];
      else {
        const key = s + '|' + cs.fontSize + '|' + all.map((q) => Math.round(q.width)).join(), was = this.lines.get(node);
        if (was && was.key === key) text = was.text;
        else {
          /* Several lines: ask for every word where it is. */
          text = all.map(() => '');
          const re = /\s*[^\s\u00ad]+\u00ad?/g; let q, at = 0;
          while ((q = re.exec(s))) {
            const from = q.index + q[0].search(/\S/); range.setStart(node, from); range.setEnd(node, q.index + q[0].length);
            const r = range.getBoundingClientRect(), mid = r.y + r.height / 2;
            while (at < all.length - 1 && (mid > all[at].bottom || r.x < all[at].x - 2 || r.x > all[at].right + 1)) at++;
            text[at] += q[0];
          }
          text = text.map((t, i) => tidy(i ? t.trimStart() : t, i < text.length - 1));
          this.lines.set(node, { key, text });
        }
      }
      const line = this.deco(el, cs), cut = cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1;
      all.forEach((r, i) => {
        if (!text[i] || r.bottom < this.box.t || r.top > this.box.b) return;
        let q = r;
        if (m) { const k = Math.hypot(m.a, m.b) || 1, turned = Math.abs(m.b) > 0.01; q = this.flat(r, m, turned ? 0 : r.width / k, turned ? 0 : r.height / (Math.hypot(m.c, m.d) || 1)); if (turned) { q.mid = true; q.height = 0; } }
        this.say(cased(text[i], cs.textTransform), cs, q.x, q.y, q.width, q.height, alpha, { line, room: cut ? el.getBoundingClientRect().right - r.x - num(cs.paddingRight) : 0, mid: q.mid });
      });
    }
    /* A line under or through the words, also when it was asked for further out. */
    deco(el, cs) { for (let q = el, c = cs, i = 0; q && i < 3; q = q.parentElement, c = q && getComputedStyle(q), i++) { const d = c.textDecorationLine; if (d && d !== 'none') return d; if (/flex|grid|block/.test(c.display) && i) break; } return ''; }
    size(text, f, gap) { return once('m', f + gap + '|' + text, () => { const c = this.gauge; c.font = f; if ('letterSpacing' in c) c.letterSpacing = gap; const q = c.measureText(text); return { w: q.width, up: q.fontBoundingBoxAscent || q.actualBoundingBoxAscent, down: q.fontBoundingBoxDescent || q.actualBoundingBoxDescent }; }); }

    /* One line of words. w: how wide it is on the page, h: how high. */
    say(text, cs, x, y, w, h, alpha, { line = '', room = 0, mid = false, color } = {}) {
      const { g, k } = this, f = font(cs), gap = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      let t = text, q = this.size(t, f, gap);
      /* A space at either end counts only where the page shows it. */
      if (w && /^ | $/.test(text)) for (const o of [text.trim(), text.trimStart(), text.trimEnd()]) { const s = this.size(o, f, gap); if (Math.abs(s.w - w) < Math.abs(q.w - w) - 0.5) { t = o; q = s; } }
      if (!t.trim()) return;
      let fit = w && q.w ? w / q.w : 1;
      if (fit < 0.6 || fit > 1.6) fit = 1;
      if (room > 0 && q.w * fit > room) { let n = t.length; while (n > 1 && this.size(t.slice(0, n) + '\u2026', f, gap).w * fit > room) n--; t = t.slice(0, n).trimEnd() + '\u2026'; }
      const base = y + h / 2 + (q.up - q.down) / 2, left = mid ? x - q.w / 2 : x;
      g.save(); g.globalAlpha = alpha; g.font = f; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = gap;
      if (Math.abs(fit - 1) > 0.003) { g.translate(left, 0); g.scale(fit, 1); g.translate(-left, 0); }
      g.fillStyle = color || cs.color;
      for (const s of shades(cs.textShadow)) { g.shadowColor = s.color; g.shadowBlur = s.blur * k; g.shadowOffsetX = s.x * k; g.shadowOffsetY = s.y * k; g.fillText(t, left, base); }
      if (cs.textShadow !== 'none') g.shadowColor = 'transparent';
      g.fillText(t, left, base);
      if (line) { const px = num(cs.fontSize), thick = Math.max(1, px / 14), low = /underline/.test(line) ? base + Math.max(2, num(cs.textUnderlineOffset)) : base - px * 0.3; g.fillRect(left, low, q.w, thick); }
      g.restore();
    }

    /* Something you type into, slide or choose from. */
    field(el, cs, x, y, w, h, m, alpha) {
      const { g } = this, kind = el.type;
      if (kind === 'range') {
        const share = (el.value - el.min) / (el.max - el.min || 1), color = cs.accentColor === 'auto' ? '#0075ff' : cs.accentColor, r = 8, mid = y + h / 2, at = x + r + (w - 2 * r) * share, all = CSS.supports('accent-color', 'red');
        g.globalAlpha = alpha; g.fillStyle = '#efefef'; g.beginPath(); shape(g, x, mid - 4, w, 8, [4, 4, 4, 4]); g.fill(); g.strokeStyle = '#b2b2b2'; g.lineWidth = 1; g.stroke();
        g.fillStyle = all ? color : '#0075ff'; g.beginPath(); shape(g, x, mid - 4, at - x, 8, [4, 4, 4, 4]); g.fill(); g.beginPath(); g.arc(at, mid, r, 0, 7); g.fill();
        return;
      }
      if (kind === 'checkbox') { if (el.matches(extras.after)) this.extra(el, cs, '::after', { x, y, width: w, height: h }, m, alpha); return; }
      const secret = kind === 'password', value = el.localName === 'select' ? (el.selectedOptions[0] || { textContent: '' }).textContent : secret ? '\u2022'.repeat(el.value.length) : cased(el.value, cs.textTransform), hint = !value && el.placeholder, soft = hint ? getComputedStyle(el, '::placeholder') : cs, text = value || (hint && cased(hint, soft.textTransform)) || '';
      const left = x + num(cs.paddingLeft) + num(cs.borderLeftWidth), wide = w - num(cs.paddingLeft) - num(cs.paddingRight) - num(cs.borderLeftWidth) - num(cs.borderRightWidth), many = el.localName === 'textarea', high = many ? num(cs.lineHeight) || num(cs.fontSize) * 1.3 : h, on = document.activeElement === el, f = font(cs), gap = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      g.save(); g.beginPath(); g.rect(left - 1, y, wide + 2, h); g.clip();
      const rows = [''];
      if (many) for (const q of text.match(/\S*\s|\S+$/g) || []) { if (this.size(rows[rows.length - 1] + q, f, gap).w > wide && rows[rows.length - 1]) rows.push(''); rows[rows.length - 1] += q; } else rows[0] = text;
      const long = this.size(rows[0], f, gap).w, from = !many && on && value && long > wide ? left + wide - long : cs.textAlign === 'center' ? left + (wide - long) / 2 : left, { color } = soft;
      rows.forEach((q, i) => this.say(q, cs, from, y + (many ? num(cs.paddingTop) + num(cs.borderTopWidth) + i * high : 0), 0, high, alpha, { color }));
      if (on && !many && performance.now() % 1060 < 530) { g.globalAlpha = alpha; g.fillStyle = cs.caretColor === 'auto' ? cs.color : cs.caretColor; g.fillRect(from + (value ? long : 0), y + h / 2 - num(cs.fontSize) * 0.6, 1.5, num(cs.fontSize) * 1.2); }
      g.restore();
      if (el.localName === 'select') { const c = x + w - 12, q = y + h / 2; g.globalAlpha = alpha; g.strokeStyle = cs.color; g.lineWidth = 2; g.beginPath(); g.moveTo(c - 5, q - 2.5); g.lineTo(c, q + 2.5); g.lineTo(c + 5, q - 2.5); g.stroke(); }
    }
  };
})();
