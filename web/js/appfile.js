/* Camera Shooter - a newer app file for Android. The game renews itself (update.js), but the app around it only changes
   when Android installs a newer file. The owner puts that file online, into the Firebase database, in the super admin bar.
   Then everybody has a button in Settings. The app fetches the file, looks whether it is the right one (AppFile.java), and
   Android asks. Older app files cannot do that: there the button opens the website, which downloads it. It adds to
   device.js, main.js, menu.js and staff.js.                                                                          */
(function () {
  const CS = window.CS, AN = window.CSAndroid, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const PIECE = 196608, MOST = 60, LONG = 90000, VERSION = /^\d{1,3}(\.\d{1,3}){1,3}$/, TYPE = 'application/vnd.android.package-archive';
  const PROBLEM = 'That did not work. Check your internet and try again.', refused = (e) => CS.refused(e);
  const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const words = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const sum = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const joined = (list) => { const all = new Uint8Array(list.reduce((s, u) => s + u.length, 0)); let at = 0; for (const u of list) { all.set(u, at); at += u.length; } return all; };
  const size = (n) => (n / 1048576).toFixed(1) + ' MB';

  /* 3.10 is newer than 3.9.3. */
  CS.newerThan = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  /* What the database says is online. Anything odd counts as nothing. */
  CS.readAppNow = (q) => (q && typeof q === 'object' && VERSION.test(q.v) && Number.isInteger(q.c) && q.c > 0 && Number.isInteger(q.n) && q.n > 0 && q.n <= MOST && Number.isInteger(q.s) && q.s > 0 && Math.ceil(q.s / PIECE) === q.n && /^[0-9a-f]{64}$/.test(q.h) ? { v: q.v, c: q.c, n: q.n, s: q.s, h: q.h, t: +q.t || 0 } : null);
  /* An app file is a zip. One little file in it, not packed, says which version it is. null: this is not one of ours. */
  CS.readAppFile = (u) => {
    try {
      const d = new DataView(u.buffer, u.byteOffset, u.byteLength), text = new TextDecoder();
      let end = u.length - 22;
      while (end >= 0 && end > u.length - 65557 && d.getUint32(end, true) !== 0x06054b50) end--;
      if (end < 0 || d.getUint32(end, true) !== 0x06054b50) return null;
      for (let i = d.getUint16(end + 10, true), at = d.getUint32(end + 16, true); i > 0; i--) {
        if (d.getUint32(at, true) !== 0x02014b50) return null;
        const name = d.getUint16(at + 28, true), more = d.getUint16(at + 30, true) + d.getUint16(at + 32, true), long = d.getUint32(at + 24, true), from = d.getUint32(at + 42, true);
        if (text.decode(u.subarray(at + 46, at + 46 + name)) === 'assets/version.appfile' && d.getUint16(at + 10, true) === 0 && long < 300) {
          const start = from + 30 + d.getUint16(from + 26, true) + d.getUint16(from + 28, true), q = JSON.parse(text.decode(u.subarray(start, start + long)));
          return q.app === 'app.camerashooter' && VERSION.test(q.v) && Number.isInteger(q.c) && q.c > 0 ? { v: q.v, c: q.c } : null;
        }
        at += 46 + name + more;
      }
    } catch (e) { /* not a zip */ }
    return null;
  };

  const device = CS.device;
  Object.defineProperties(device, Object.getOwnPropertyDescriptors({
    /* Can this app fetch and check a newer file by itself? */
    get renewsFile() { return Boolean(AN && AN.appInstall && AN.appStart && AN.appPart); },
    /* The installed file, for the owner. */
    get fileHere() { try { const q = AN && AN.appMine && JSON.parse(AN.appMine() || 'null'); return q && VERSION.test(q.v) ? q : null; } catch (e) { return null; } },
    get onAndroid() { return /android/i.test(navigator.userAgent); },
  }));

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Is there one online? Databases with older rules say no. */
    async lookAppFile() {
      if (!this.account.on || device.kind === 'claude') return null;
      try { this.appNow = CS.readAppNow(await this.account.ask('appfile/now', { open: true })); } catch (e) { if (refused(e)) this.appNow = null; else throw e; }
      this.menu.fileRow();
      return this.appNow;
    },
    /* A newer one than what is around the game. */
    get newerFile() { const { appNow } = this; return appNow && device.appFile && CS.newerThan(appNow.v, device.appFile) ? appNow : null; },
    /* Once at the start, and only once for every version, a line at the top. */
    async tellAppFile() {
      if (!device.appFile) return;
      try { await this.lookAppFile(); } catch (e) { return; }
      const q = this.newerFile;
      if (!q || CS.store.get('cs2af') === q.v || !this.idle) return;
      CS.store.set('cs2af', q.v);
      this.menu.toast(`A new app file is here: ${q.v}. The button is in Settings, at the bottom.`, 6000);
    },
    /* All the pieces, one after another. A piece that gets lost on the way is asked for again. */
    async appPieces(q, take, step) {
      for (let i = 0; i < q.n; i++) {
        let s = null;
        for (let go = 0; s === null; go++) {
          try { s = await this.account.ask(`appfile/parts/${q.c}/${i}`, { open: true, time: LONG }); if (typeof s !== 'string') throw Object.assign(new Error('A piece is missing'), { gone: true }); } catch (e) { s = null; if (go >= 2 || e.gone || refused(e)) throw e; await new Promise((r) => setTimeout(r, 1200)); }
        }
        await take(s);
        step((i + 1) / q.n);
      }
    },
    /* Into the app. Gives back what to say, and whether Android is asking now. */
    async fetchAppFile(step) {
      const q = this.newerFile;
      if (!q) return { ok: false, text: 'You have the newest app file.' };
      const ask = { ok: true, text: 'Android asks you now: tap Update. If it wants you to allow this app to install apps first, switch that on, come back, and press the button again.' };
      const say = (why) => ({ ok: false, text: { old: 'This phone already has this one.', other: 'That file is not from Camera Shooter, so it was thrown away. Tell the owner.', no: 'This phone does not let apps install anything. Get the file on the website instead.' }[why] || 'The file did not arrive in one piece. Try it again.' });
      /* It may be here from the last time. */
      let why = AN.appInstall(q.h);
      if (why === '') return ask;
      if (why !== 'none' && why !== 'broken') return say(why);
      if (!AN.appStart()) return { ok: false, text: 'There is no room left on this phone.' };
      await this.appPieces(q, (s) => { if (!AN.appPart(s)) throw Object.assign(new Error('full'), { full: true }); }, step);
      why = AN.appInstall(q.h);
      return why === '' ? ask : say(why);
    },
    /* As a download, on the website. */
    async saveAppFile(step) {
      const q = this.appNow, got = [];
      await this.appPieces(q, (s) => { got.push(bytes(s)); }, step);
      const all = joined(got);
      if (all.length !== q.s || (await sum(all)) !== q.h) throw new Error('The file is not whole');
      const url = URL.createObjectURL(new Blob([all], { type: TYPE })), a = Object.assign(document.createElement('a'), { href: url, download: `camera-shooter-${q.v}.apk` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 600000);
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    fileStart() {
      const { app } = this, busy = (b, fn) => b.addEventListener('click', async () => { if (b.disabled) return; app.sound.wake(); this.tap(); b.disabled = true; try { await fn(); } finally { b.disabled = false; } });
      const bad = (e) => (console.warn(e), e.full ? 'There is no room left on this phone.' : e.gone || refused(e) ? 'A newer one is just being put online. Try again in a few minutes.' : PROBLEM);
      busy($('filego'), async () => {
        const b = $('filego'), note = $('filenote');
        if (!app.newerFile || !device.renewsFile) { this.toFilePage(); return; }
        this.getting = true; b.textContent = 'One moment'; note.textContent = '';
        try { note.textContent = (await app.fetchAppFile((p) => { b.textContent = `Getting it: ${Math.round(p * 100)}%`; })).text; } catch (e) { note.textContent = bad(e); }
        this.getting = false;
        this.fileRow();
      });
      busy($('getgo'), async () => {
        const b = $('getgo'), note = $('getnote');
        note.textContent = '';
        try { await app.saveAppFile((p) => { b.textContent = `Getting it: ${Math.round(p * 100)}%`; }); note.textContent = device.onAndroid ? 'It is in your downloads. Tap it, then tap Update or Install. Do not delete the old app, then your progress stays.' : 'It is in your downloads. Send it to your Android phone and tap it there.'; } catch (e) { note.textContent = bad(e); }
        b.textContent = 'Download the app file';
      });
    },
    /* When the game is up. Friends without the app can start at the website with #app behind it. */
    fileDoor() {
      const { app } = this, here = () => { if (location.hash === '#app' && app.idle) this.filePage(); };
      if (device.kind === 'web') { addEventListener('hashchange', here); here(); }
      app.tellAppFile();
    },
    /* From an app file that cannot do it by itself, or in a browser. */
    toFilePage() { if (AN) location.href = CS.CONFIG.site + '#app'; else this.filePage(); },
    /* The line in Settings. */
    fileRow() {
      const { app } = this, { appFile, appFileOld } = device, q = app.newerFile, web = device.kind === 'web' && device.onAndroid && app.appNow;
      $('filebox').hidden = !(appFile || web);
      $('appfile').textContent = web ? 'This game is also an Android app.' : q ? `A newer app file is here: ${q.v}. This phone has ${appFile}.` : `Android app file: ${appFile}. ${appFileOld ? `This file is old and cannot save ${CS.newerThan('3.6', appFile) ? 'videos or photos' : 'photos'}. Install the newest one over it once. Your progress stays.` : 'It can save videos and photos.'}`;
      if (!this.getting) $('filego').textContent = web ? 'Get the Android app' : 'Update the app file';
      $('filego').hidden = !(q || web);
      if (q) this.versionAgain();
    },
    async filePage() {
      const { app } = this, line = $('getline'), b = $('getgo');
      line.textContent = 'Looking\u2026'; b.hidden = true; $('getnote').textContent = '';
      if (this.at !== 'getapp') this.open('getapp');
      let q = null;
      try { q = await app.lookAppFile(); } catch (e) { line.textContent = 'No internet right now.'; return; }
      line.textContent = q ? `Camera Shooter ${q.v} for Android phones and tablets, ${size(q.s)}.${device.onAndroid ? '' : ' An iPhone or a computer cannot open it: there you play right here.'}` : 'The app file is not online yet. Ask the person who sent you here.';
      b.hidden = !q;
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    /* Only the owner puts an app file online, because everybody installs it. */
    async fileBox() {
      const box = $('fileonline'), note = $('fileputnote'), { app } = this;
      box.hidden = this.added;
      if (this.added) return;
      if (!this.fileReady) {
        this.fileReady = true;
        const go = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); app.menu.tap(); fn(); });
        go('fileput', () => { if (device.fileHere) this.filePut(async (step) => this.fileFromHere(step)); else $('filepick').click(); });
        go('filedown', () => this.fileDown());
        $('filepick').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) this.filePut(async () => new Uint8Array(await f.arrayBuffer())); });
      }
      note.textContent = '';
      try { await app.lookAppFile(); } catch (e) { note.textContent = PROBLEM; }
      let rules = true;
      try { await this.account.ask('appfile/now', { open: true }); } catch (e) { rules = !refused(e); }
      this.fileLine(rules);
    },
    fileLine(rules = true) {
      const { appNow } = this.app, here = device.fileHere, put = $('fileput'), newer = here && (!appNow || CS.newerThan(here.v, appNow.v));
      $('filenow').textContent = !rules ? 'This part needs the newest rules in Firebase first.' : appNow ? `Online for everybody: ${appNow.v}, since ${new Date(appNow.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.` : 'Nothing is online yet.';
      put.hidden = !rules || (AN && !newer);
      put.textContent = here ? `Put this phone's app file online (${here.v})` : 'Choose the app file';
      if (rules && AN && !here) $('filenow').textContent += ' To put one online, install the newest app file on this phone first.';
      $('filedown').hidden = !rules || !appNow;
    },
    async fileFromHere(step) {
      const { n, s } = device.fileHere, list = [];
      for (let i = 0; i < n; i++) { const u = bytes(AN.appPiece(i)); if (!u.length) throw new Error('This phone does not give its app file away'); list.push(u); step(0); await new Promise((r) => setTimeout(r)); }
      const all = joined(list);
      if (all.length !== s) throw new Error('This phone gave only a part of its app file');
      return all;
    },
    async filePut(read) {
      const put = $('fileput'), note = $('fileputnote'), { app, account: a } = this;
      if (put.disabled) return;
      put.disabled = true; $('filedown').disabled = true; note.textContent = '';
      const step = (p) => { put.textContent = `Putting it online: ${Math.round(p * 100)}%`; };
      step(0);
      try {
        const all = await read(step), is = CS.readAppFile(all), n = Math.ceil(all.length / PIECE), { appNow } = app;
        if (!is || n > MOST) { note.textContent = 'That is not an app file of Camera Shooter from version 3.9.3 or newer.'; return; }
        if (appNow && is.c < appNow.c) { note.textContent = `Version ${appNow.v} is online already, and that is newer than ${is.v}.`; return; }
        /* First the pieces, then the line that says they are there, so nobody gets half of it. */
        for (let i = 0; i < n; i++) {
          const body = words(all.subarray(i * PIECE, (i + 1) * PIECE));
          for (let go = 0; ; go++) try { await a.ask(`appfile/parts/${is.c}/${i}`, { method: 'PUT', body, time: LONG }); break; } catch (e) { if (go >= 2 || refused(e)) throw e; await new Promise((r) => setTimeout(r, 1200)); }
          step((i + 1) / n);
        }
        await a.ask('appfile/now', { method: 'PUT', body: { v: is.v, c: is.c, n, s: all.length, h: await sum(all), t: NOW } });
        /* The ones before are not needed any more. */
        const had = await a.ask('appfile/parts', { open: true, shallow: true }).catch(() => null);
        for (const k of Object.keys(had || {})) if (+k !== is.c) await a.ask('appfile/parts/' + k, { method: 'DELETE' }).catch(() => {});
        await app.lookAppFile();
        note.textContent = `Done. Everybody can get ${is.v} now: Settings, at the bottom. The link for new friends: ${CS.CONFIG.site}#app`;
      } catch (e) { if (refused(e)) this.fail(e, note); else { console.warn(e); note.textContent = PROBLEM; } } finally { put.disabled = $('filedown').disabled = false; this.fileLine(); }
    },
    async fileDown() {
      const b = $('filedown'), note = $('fileputnote');
      if (!this.fileSure) { this.fileSure = true; b.textContent = 'Tap again to take it offline'; setTimeout(() => { this.fileSure = false; b.textContent = 'Take it offline'; }, 4000); return; }
      this.fileSure = false; b.disabled = true;
      try { await this.account.ask('appfile', { method: 'DELETE' }); this.app.appNow = null; note.textContent = 'It is offline. Nobody can get it any more.'; this.app.menu.fileRow(); } catch (e) { this.fail(e, note); }
      b.disabled = false; b.textContent = 'Take it offline';
      this.fileLine();
    },
  });
  Object.assign(CS, { appWords: words, appBytes: bytes, APP_PIECE: PIECE });
})();
