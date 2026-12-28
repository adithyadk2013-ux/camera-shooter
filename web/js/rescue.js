/* Camera Shooter - the rescue code: 16 letters and numbers that let you back in when you forget your password.
   The database keeps your password locked with that code, and the code itself is kept nowhere: not here, not there.
   Whoever has the code can get in, so it is only ever shown to you. Works with account.js.                         */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), AT = CS.NAMES_AT, NOW = { '.sv': 'timestamp' };
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', bytes = (s) => new TextEncoder().encode(s);
  const b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  CS.rescueCode = () => { let s = ''; while (s.length < 16) { const [v] = crypto.getRandomValues(new Uint8Array(1)); if (v < 248) s += LETTERS[v % 31]; } return s; };
  CS.showCode = (s) => s.match(/.{4}/g).join('-');
  CS.readRescue = (text) => { const s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 16 && [...s].every((c) => LETTERS.includes(c)) ? s : ''; };
  /* From the name and the code: where the locked password is, and the key to it. */
  CS.rescueKeys = async (name, code) => {
    const raw = await crypto.subtle.importKey('raw', bytes(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('camera-shooter-rescue:' + name.toLowerCase()), iterations: 120000 }, raw, 512));
    return { id: [...bits.slice(0, 32)].map((b) => b.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  };
  /* The same length for every password, so the box tells nothing about it. */
  CS.lockUp = async (key, pass) => { const iv = crypto.getRandomValues(new Uint8Array(12)), text = bytes(JSON.stringify(pass).padEnd(220)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, text)); };
  CS.unlock = async (key, box) => { const [iv, text] = String(box).split('.').map(un64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, text)).trim()); };

  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* Makes a new code for whoever is logged in. The one from before stops working. */
    async makeRescue(pass, code = CS.rescueCode()) {
      const { key: name } = this, { id, key } = await CS.rescueKeys(name, code);
      await this.ask('rescue/' + name, { method: 'PUT', body: { [id]: { c: await CS.lockUp(key, pass), t: NOW } } });
      return code;
    },
    /* true, false, or null when the database does not know about rescue codes yet. */
    async hasRescue() { try { return Boolean(await this.ask('rescue/' + this.key)); } catch (e) { return null; } },
    /* Is this the password of whoever is logged in? */
    async isPass(pass) { const { F, auth } = await CS.firebase(); try { await F.signInWithEmailAndPassword(auth, this.key + AT, pass); return ''; } catch (e) { return /network/.test(e.code) ? 'No internet connection. Try again when you are online.' : /too-many/.test(e.code) ? 'Too many tries. Wait a few minutes.' : 'That is not your password.'; } },
    /* Back in with the code, and a new password. Resolves to '' or to what went wrong. */
    async comeBack(name, text, fresh) {
      const code = CS.readRescue(text);
      if (!name || CS.nameFault(name)) return 'Type your username.';
      if (!code) return 'A rescue code has 16 letters and numbers. Look at it again.';
      if (!fresh || fresh.length < 6) return 'Choose a new password with at least 6 characters.';
      let box, keys;
      try { keys = await CS.rescueKeys(name, code); box = await this.ask(`rescue/${name.toLowerCase()}/${keys.id}`, { open: true }); } catch (e) { console.warn(e); return e.status ? 'Rescue codes are not switched on yet.' : 'No internet connection. Try again when you are online.'; }
      if (!box) return 'That code and that username do not belong together.';
      let old; try { old = await CS.unlock(keys.key, box.c); } catch (e) { return 'That code does not work any more.'; }
      const bad = await this.enter(false, name, old);
      if (bad) return /password/.test(bad) ? 'That code is too old. The password was changed since.' : bad;
      try {
        const { F, auth } = await CS.firebase();
        /* First the box, so the code still fits whatever happens in between. */
        await F.updatePassword(auth.currentUser, fresh);
        await this.makeRescue(fresh, code);
      } catch (e) { console.warn(e); return 'You are in, but the new password could not be saved. Try again in a moment.'; }
      return '';
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    rescueStart() {
      const { app } = this, acc = app.account, click = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn(); });
      const form = (id, go, note, fn) => $(id).addEventListener('submit', async (e) => { e.preventDefault(); app.sound.wake(); this.tap(); const b = $(go); if (b.disabled) return; b.disabled = true; $(note).textContent = ''; const bad = await fn(); b.disabled = false; $(note).textContent = bad || ''; });
      click('forgot', () => { $('lostuser').value = $('user').value.trim(); this.open('lost'); });
      click('torescue', () => this.open('rescue'));
      click('codecopy', async () => { try { await navigator.clipboard.writeText(`Camera Shooter rescue code for ${acc.name}: ${CS.showCode(this.newCode)}`); this.toast('Copied. Keep it somewhere safe.'); } catch (e) { this.toast('Copying does not work here. Write it down.'); } });
      click('codedone', () => { this.newCode = ''; this.back(); });
      form('rescueform', 'rescuego', 'rescuenote', async () => {
        const pass = $('rescuepass').value;
        if (!pass) return 'Type your password.';
        const bad = await acc.isPass(pass);
        if (bad) return bad;
        try { this.newCode = await acc.makeRescue(pass); } catch (e) { console.warn(e); return e.status ? 'Rescue codes are not switched on yet.' : 'That did not work. Check your internet and try again.'; }
        this.rescue();
        return '';
      });
      form('lostform', 'lostgo', 'lostnote', async () => {
        const bad = await acc.comeBack($('lostuser').value.trim(), $('lostcode').value, $('lostpass').value);
        if (bad) return bad;
        $('lostcode').value = $('lostpass').value = '';
        this.trail = [];
        this.show('home');
        this.toast(`Welcome back, ${acc.name}. Your new password works now.`);
        return '';
      });
    },
    /* The code on the screen, or the way to a new one. */
    rescue() {
      const { newCode } = this;
      $('rescuecode').hidden = !newCode; $('rescueform').hidden = Boolean(newCode);
      $('thecode').textContent = newCode ? CS.showCode(newCode) : '';
      $('rescuepass').value = $('rescuenote').textContent = '';
    },
    /* After signing up or logging in: anybody without a code gets one, because now the password is known. */
    async offerRescue(pass) {
      const { account: acc } = this.app, { key } = acc;
      try {
        if ((await acc.hasRescue()) !== false || acc.key !== key) return;
        const code = await acc.makeRescue(pass);
        if (acc.key !== key || !this.app.idle || !['home', 'account'].includes(this.at)) return;
        this.newCode = code;
        this.open('rescue');
      } catch (e) { console.warn(e); }
    },
  });
})();
