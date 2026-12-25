/* The shared version of Reservation-Voucher-System-Offline.html: the same screens, kept in Firebase instead of one browser.
   What each person may do is enforced by database.rules.json; the checks in here only decide which buttons to show. */
(function () {
  const $ = (i) => document.getElementById(i), { esc, fd, today, vno } = V, F = window.FB, cfg = window.SETUP.firebase;
  $('vs').textContent = V.css;
  if (!cfg) { $('aw').textContent = 'This app is not connected to its database yet. The steps are in README.md.'; return; }
  const fb = F.initializeApp(cfg), auth = F.getAuth(fb), db = F.getDatabase(fb);
  if (cfg.test) { F.connectAuthEmulator(auth, cfg.test.auth, { disableWarnings: true }); F.connectDatabaseEmulator(db, cfg.test.host, cfg.test.port); }
  const at = (p) => F.ref(db, 'reservations/' + p);

  const ROLES = { owner: 'Owner', host: 'Host', editor: 'Editor', viewer: 'Viewer' };
  const FM = { type: 'f_type', hotel: 'f_hotel', tourNo: 'f_tno', voucherNo: 'f_vno', guest: 'f_guest', nationality: 'f_nat', date: 'f_date', checkin: 'f_cin', nights: 'f_nn', adults: 'f_ad', children: 'f_ch', infants: 'f_inf', category: 'f_cat', remarks: 'f_rem', avbBy: 'f_avb', rateBy: 'f_rate', fileHandler: 'f_fh', reservation: 'f_rs', amend: 'f_am', payTerms: 'f_pt', otherInstr: 'f_oi' };
  const SM = { name: 's_name', addr: 's_addr', tel: 's_tel', logo: 's_logo', email: 's_email', web: 's_web', avb: 's_avb', rate: 's_rate', fh: 's_fh', res: 's_res', pay: 's_pay', dpay: 's_dpay', dinstr: 's_dinstr', foot: 's_foot' };
  const NUM = { nights: 1, adults: 1, children: 1, infants: 1 }, ROOM = ['type', 'n', 'basis', 'cur', 'rate'];
  Object.values(FM).forEach((i) => { if ($(i).tagName !== 'SELECT') $(i).maxLength = i === 'f_guest' ? 200 : 4000; });
  Object.values(SM).forEach((i) => { $(i).maxLength = 3000; });

  let me = '', role = null, bookings = null, settings = {}, people = {}, cur = null, editing = null, view = 'aw';
  let dirty = false, saving = false, online = true, invite = '', stops = [], stopMe = null;

  const keyOf = (mail) => mail.trim().toLowerCase().replaceAll('.', ','), mailOf = (key) => String(key || '').replaceAll(',', '.');
  const nameOf = (key) => (people[key] && people[key].name) || mailOf(key) || 'someone';
  const canEdit = () => ['owner', 'host', 'editor'].includes(role), canRun = () => ['owner', 'host'].includes(role);
  const say = (id, t, bad) => { $(id).textContent = t; $(id).classList.toggle('err', !!bad); };
  const when = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString([], { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const denied = (e) => /permission/i.test((e && e.code) + ' ' + (e && e.message));
  const why = (e) => (denied(e) ? 'You are not allowed to do that. Your role may have changed.' : (e && e.message) || 'Something went wrong. Try again.');
  /* Firebase waits for ever without a connection, so say so instead of hanging. */
  async function send(work) {
    if (!online) throw new Error('No internet connection. Nothing was saved.');
    let t;
    try { return await Promise.race([work(), new Promise((_, no) => { t = setTimeout(() => no(new Error('The connection is very slow. Check the list before trying again: it may still be saved.')), 20000); })]); } finally { clearTimeout(t); }
  }
  const leaveForm = () => { if (dirty && !confirm('Leave without saving your changes?')) return false; dirty = false; return true; };
  function show(w) { view = w; ['aw', 'pw', 'sw', 'fw', 'vw', 'lw'].forEach((k) => $(k).classList.toggle('hide', k !== w)); bar(); }
  function bar() {
    $('co').textContent = (role && settings.name) || 'Reservations';
    document.title = view === 'vw' && cur ? 'Voucher ' + vno(cur) : $('co').textContent;
    $('bppl').classList.toggle('hide', !role); $('bset').classList.toggle('hide', !canRun()); $('bnew').classList.toggle('hide', !canEdit());
    $('who').classList.toggle('hide', !role);
    if (role) { $('who').innerHTML = `<span>${esc(nameOf(me))} · ${ROLES[role]}</span><button class="lk" id="so">Sign out</button>`; $('so').onclick = () => { if (leaveForm()) leave(); }; }
  }

  /* ---------- signing in ---------- */
  const AUTH = {
    'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'Wrong email or password.',
    'auth/email-already-in-use': 'This email already has an account. Sign in instead.', 'auth/weak-password': 'Use a password with at least 8 characters.', 'auth/password-does-not-meet-requirements': 'Choose a stronger password.',
    'auth/invalid-email': 'That email address does not look right.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/network-request-failed': 'No internet connection.',
    'auth/operation-not-allowed': 'Email sign-in is not switched on yet. In Firebase, open Authentication > Sign-in method and enable Email/Password.',
  };
  const authWhy = (e) => AUTH[e.code] || 'Could not do that (' + (e.code || e.message) + ').';
  const gate = (html) => { $('aw').innerHTML = html; show('aw'); };

  function signIn(mode = 'in', mail = '') {
    const [title, press] = { in: ['Sign in', 'Sign in'], up: ['Create your account', 'Create account'], reset: ['Reset your password', 'Send reset email'] }[mode];
    gate(`<h2>${title}</h2>${mode === 'up' ? '<small style="color:var(--mu)">Use the email address your host added.</small>' : ''}<form id="af">
${mode === 'up' ? '<label for="a_nm">Your name</label><input id="a_nm" autocomplete="name" maxlength="80" required>' : ''}
<label for="a_em">Email</label><input id="a_em" type="email" autocomplete="username" required value="${esc(mail)}">
${mode === 'reset' ? '' : `<label for="a_pw">Password</label><input id="a_pw" type="password" autocomplete="${mode === 'up' ? 'new' : 'current'}-password" minlength="${mode === 'up' ? 8 : 1}" required>`}
<div class="row"><button class="p" id="a_go">${press}</button>${mode === 'in' ? '<button type="button" class="lk" data-m="up">Create an account</button><button type="button" class="lk" data-m="reset">Forgot password</button>' : '<button type="button" class="lk" data-m="in">Back to sign in</button>'}</div></form><div class="m" id="amsg" role="alert"></div>`);
    $('aw').querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => signIn(b.dataset.m, $('a_em').value); });
    $('af').onsubmit = async (e) => {
      e.preventDefault();
      const mail = $('a_em').value.trim(), go = $('a_go'), name = mode === 'up' ? $('a_nm').value.trim() : '';
      go.disabled = true; say('amsg', '');
      try {
        if (mode === 'reset') { await F.sendPasswordResetEmail(auth, mail); say('amsg', 'If that email has an account, a reset link is on its way. Check spam too.'); } else if (mode === 'in') await F.signInWithEmailAndPassword(auth, mail, $('a_pw').value);
        else {
          const { user } = await F.createUserWithEmailAndPassword(auth, mail, $('a_pw').value);
          await F.updateProfile(user, { displayName: name }).catch(() => {});
          await F.sendEmailVerification(user).catch(() => { if ($('amsg')) say('amsg', 'The email could not be sent. Press Send again.', true); });
        }
      } catch (x) { if ($('amsg')) say('amsg', authWhy(x), true); }
      go.disabled = false;
    };
  }
  function verify(user) {
    gate(`<h2>Confirm your email</h2>We sent a link to <b>${esc(user.email)}</b>. Open it, then come back here. If you can't see it, look in spam.
<div class="row"><button class="p" id="a_ok">I've confirmed it</button><button class="lk" id="a_again">Send again</button><button class="lk" id="a_out">Use another email</button></div><div class="m" id="amsg" role="alert"></div>`);
    $('a_ok').onclick = async () => {
      try { await F.reload(user); if (!user.emailVerified) { say('amsg', 'Not confirmed yet. Open the link in the email first.', true); return; } await user.getIdToken(true); } catch (x) { say('amsg', authWhy(x), true); return; }
      enter(user);
    };
    $('a_again').onclick = () => F.sendEmailVerification(user).then(() => say('amsg', 'Sent.'), (x) => say('amsg', authWhy(x), true));
    $('a_out').onclick = leave;
  }
  function waiting() {
    gate(`<h2>You're not on the list yet</h2>Ask your host to add <b>${esc(auth.currentUser.email)}</b> under People. This page opens by itself once they do.<div class="row"><button class="lk" id="a_out">Sign out</button></div>`);
    $('a_out').onclick = leave;
  }
  /* Also clears everything on screen, so nothing is left behind on a shared computer. */
  function clear() {
    stops.forEach((f) => f()); stops = []; bookings = null; settings = {}; people = {}; cur = editing = role = null; dirty = false; invite = '';
    $('vbox').textContent = $('list').textContent = $('pw').textContent = $('q').value = '';
    Object.values(FM).forEach((i) => { if ($(i).tagName !== 'SELECT') $(i).value = ''; }); Object.values(SM).forEach((i) => { $(i).value = ''; });
  }
  function leave() { if (stopMe) stopMe(); stopMe = null; clear(); return F.signOut(auth); }

  function enter(user, tries = 0) {
    if (stopMe) stopMe();
    me = keyOf(user.email);
    let asked = false;
    stopMe = F.onValue(at('members/' + me), async (s) => {
      const r = s.val();
      if (r) {
        role = r.role;
        if (!stops.length) { gate('<small style="color:var(--mu)">Loading...</small>'); start(); return; }
        if (!canRun() && view === 'sw') { dirty = false; show('lw'); } else if (view === 'vw') openV(cur); else { if (view === 'pw') drawPeople(); bar(); }
        return;
      }
      clear();
      if (!asked) {
        asked = true;
        /* Only the owner named in the database rules can do this; for everyone else it is refused. */
        const ok = await F.runTransaction(at('members/' + me), () => ({ role: 'owner', name: (user.displayName || 'Owner').slice(0, 80) }), { applyLocally: false }).then(() => true, () => false);
        if (ok || role) return;
      }
      if (auth.currentUser) waiting();
    }, () => {
      /* Just after confirming the email the database can still hold the old sign-in for a moment. */
      if (auth.currentUser !== user) return;
      if (tries < 4) { setTimeout(() => { if (auth.currentUser === user) enter(user, tries + 1); }, 1200); return; }
      gate('<h2>Could not open the bookings</h2>The database refused. If you are setting this up, check that the database rules are published.<div class="row"><button class="p" id="a_re">Try again</button><button class="lk" id="a_out">Sign out</button></div>');
      $('a_re').onclick = () => location.reload(); $('a_out').onclick = leave;
    });
  }
  function start() {
    const on = (path, use) => stops.push(F.onValue(at(path), (s) => { use(s.val() || {}); fresh(); }, () => {}));
    on('settings', (v) => { settings = v; });
    on('members', (v) => { people = v; });
    on('bookings', (v) => { bookings = Object.entries(v).map(([id, b]) => ({ ...b, id, rooms: Object.values(b.rooms || {}).filter(Boolean) })); });
  }
  /* Something changed for everyone: bring this screen up to date, but never touch a form that is being filled in. */
  function fresh() {
    if (!bookings) return;
    render(); bar();
    if (view === 'aw') show('lw');
    else if (view === 'pw') drawPeople();
    else if (view === 'fw') clash();
    else if (view === 'vw') { const b = bookings.find((x) => x.id === cur.id); if (b) openV(b); else { cur = null; $('vbox').textContent = ''; show('lw'); } }
  }
  let netT;
  F.onValue(F.ref(db, '.info/connected'), (s) => { clearTimeout(netT); if (s.val()) { online = true; $('net').classList.add('hide'); } else netT = setTimeout(() => { online = false; $('net').classList.toggle('hide', !role); }, 2500); });
  F.onAuthStateChanged(auth, (u) => { if (!u || !u.email) { if (stopMe) stopMe(); stopMe = null; clear(); signIn(); } else if (!u.emailVerified) verify(u); else enter(u); });
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

  /* ---------- list and voucher ---------- */
  function render() {
    if (!bookings) return;
    const q = $('q').value.toLowerCase().trim();
    const rows = bookings.filter((b) => !q || [b.guest, b.hotel, b.tourNo, b.voucherNo].join(' ').toLowerCase().includes(q)).sort((a, b) => (b.created || 0) - (a.created || 0));
    $('list').innerHTML = rows.length ? rows.map((b) => `<div class="b" role="button" tabindex="0" data-id="${esc(b.id)}"><strong>${esc(b.guest || '(no name)')}${b.hotel ? ' · ' + esc(b.hotel) : ''}</strong><div><small>${[vno(b), b.type, b.checkin ? 'Check-in ' + fd(b.checkin) : ''].filter(Boolean).map(esc).join(' · ')}</small></div></div>`).join('')
      : `<small style="color:var(--mu)">${bookings.length ? 'No matches.' : 'No bookings yet.' + (canEdit() ? ' Tap + New.' : '')}</small>`;
  }
  const openRow = (e) => { const r = e.target.closest('.b'); if (r) { openV(bookings.find((b) => b.id === r.dataset.id)); scrollTo(0, 0); } };
  $('list').onclick = openRow;
  $('list').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRow(e); } };
  $('q').oninput = render;

  let armed = '', armT;
  const disarm = () => { armed = ''; clearTimeout(armT); $('vdel').textContent = 'Delete'; };
  function openV(b) {
    if (!cur || cur.id !== b.id) { disarm(); say('vby', ''); }
    cur = b; $('vbox').innerHTML = V.html(b, settings);
    $('vedit').classList.toggle('hide', !canEdit()); $('vdel').classList.toggle('hide', !canRun());
    say('vby', `Added by ${nameOf(b.createdBy)}, ${when(b.created)}. Last changed by ${nameOf(b.updatedBy)}, ${when(b.updated)}.`);
    show('vw');
  }
  $('vback').onclick = () => show('lw');
  $('vprint').onclick = () => print();
  $('vedit').onclick = () => openForm(cur);
  $('vdel').onclick = () => {
    const id = cur.id;
    if (armed !== id) { armed = id; $('vdel').textContent = 'Tap again to confirm delete'; armT = setTimeout(disarm, 4000); return; }
    disarm(); send(() => F.remove(at('bookings/' + id))).catch((e) => say('vby', why(e), true));
  };
  function dl(name, data, type) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  $('vdl').onclick = () => dl('voucher-' + vno(cur).replace(/[^\w.-]+/g, '-') + '.html', `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Voucher ${esc(vno(cur))}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;background:#fff}.wrap{max-width:794px;margin:0 auto}${V.css}.bar{text-align:center;margin-bottom:12px}@page{size:A4;margin:12mm}@media print{.bar{display:none}body{padding:0}.v{border:0}}</style></head><body><div class="wrap"><div class="bar"><button onclick="window.print()" style="padding:10px 18px;font-size:16px">Print voucher</button></div>${V.html(cur, settings)}</div></body></html>`, 'text/html');

  /* ---------- form ---------- */
  function addRoom(r) {
    const d = document.createElement('div'); d.className = 'rr';
    d.innerHTML = [['type', 'DBL', 'Room type'], ['n', 'No', 'No. of rooms'], ['basis', 'HB', 'Basis'], ['cur', 'USD', 'Currency'], ['rate', 'Rate', 'Rate']].map(([k, p, l]) => `<input data-k="${k}" placeholder="${p}" aria-label="${l}" maxlength="100" value="${esc(r[k])}">`).join('') + '<button type="button" aria-label="Remove room">✕</button>';
    d.lastChild.onclick = () => { d.remove(); dirty = true; };
    $('rooms').append(d);
  }
  function openForm(b) {
    const s = settings, d = b || { type: 'New Booking', date: today(), adults: 2, children: 0, infants: 0, payTerms: s.dpay, otherInstr: s.dinstr, avbBy: s.avb, rateBy: s.rate, fileHandler: s.fh, reservation: s.res };
    editing = b; $('ft').textContent = b ? 'Edit booking ' + vno(b) : 'RESERVATION VOUCHER - New Booking';
    Object.keys(FM).forEach((k) => { $(FM[k]).value = d[k] ?? ''; });
    $('rooms').textContent = ''; (b && b.rooms.length ? b.rooms : [{ n: 1, cur: 'USD' }]).forEach(addRoom);
    $('clash').textContent = ''; say('msg', ''); dirty = false; show('fw'); scrollTo(0, 0);
  }
  $('fw').oninput = () => { dirty = true; };
  $('bnew').onclick = () => { if (leaveForm()) openForm(null); };
  $('addroom').onclick = () => { addRoom({ n: 1, cur: 'USD' }); dirty = true; };
  $('fcancel').onclick = () => { if (leaveForm()) show('lw'); };
  /* One shared counter, so two people saving at once never get the same number. */
  async function nextV(tno) {
    let top = 1000;
    bookings.forEach((b) => { const m = /(\d+)\s*$/.exec(b.voucherNo || ''); if (m && m[1].length < 10) top = Math.max(top, +m[1]); });
    const r = await F.runTransaction(at('counter'), (n) => Math.max(n || 0, top) + 1, { applyLocally: false });
    return (tno ? tno + ' - ' : '') + r.snapshot.val();
  }
  async function save() {
    if (saving || clash()) return;
    const o = {}, was = editing;
    Object.keys(FM).forEach((k) => { const v = $(FM[k]).value.trim(); o[k] = NUM[k] && v !== '' ? Number(v) : v; });
    if (!o.guest || !o.hotel || !o.checkin) { say('msg', 'Guest name, hotel and check-in date are required.', true); return; }
    o.rooms = [...$('rooms').children].map((d) => Object.fromEntries([...d.querySelectorAll('input')].map((i) => [i.dataset.k, i.value.trim()]))).filter((r) => r.type || r.rate || r.basis);
    const id = was ? was.id : F.push(at('bookings')).key;
    saving = true; $('fsave').disabled = true; say('msg', 'Saving...');
    let bad = null;
    try {
      await send(async () => {
        if (!o.voucherNo) $('f_vno').value = o.voucherNo = await nextV(o.tourNo);
        await F.set(at('bookings/' + id), { ...o, rev: was ? was.rev + 1 : 1, created: was ? was.created : F.serverTimestamp(), createdBy: was ? was.createdBy : me, updated: F.serverTimestamp(), updatedBy: me });
      });
    } catch (e) { bad = e; }
    saving = false; $('fsave').disabled = false;
    if (view !== 'fw' || editing !== was) return;
    if (bad) { say('msg', ''); if (!clash()) say('msg', why(bad), true); return; }
    dirty = false; editing = null; openV(bookings.find((b) => b.id === id)); scrollTo(0, 0);
  }
  $('fsave').onclick = save;
  /* True if someone else changed or deleted the booking that is open in the form. */
  function clash() {
    if (!editing || saving) return false;
    const live = bookings.find((b) => b.id === editing.id), box = $('clash');
    if (live && live.rev === editing.rev) { box.textContent = ''; return false; }
    box.innerHTML = `<div class="note"><b>${live ? esc(nameOf(live.updatedBy)) + ' changed this booking while you were editing.' : 'This booking was deleted while you were editing.'}</b><div class="row">${live ? '<button type="button" id="ctheirs">Load their version</button>' : ''}<button type="button" id="cmine">${live ? 'Keep mine and replace theirs' : 'Keep mine as a new booking'}</button></div></div>`;
    if (live) $('ctheirs').onclick = () => openForm(live);
    $('cmine').onclick = () => { editing = live || null; box.textContent = ''; save(); };
    return true;
  }

  /* ---------- people ---------- */
  const opts = (now) => (role === 'owner' ? ['host', 'editor', 'viewer'] : ['editor', 'viewer']).map((r) => `<option value="${r}"${r === now ? ' selected' : ''}>${ROLES[r]}</option>`).join('');
  const mayChange = (k) => k !== me && people[k].role !== 'owner' && (role === 'owner' || (role === 'host' && people[k].role !== 'host'));
  $('bppl').onclick = () => { if (leaveForm()) { show('pw'); drawPeople(); } };
  function drawPeople() {
    const keep = $('p_mail') ? ['p_name', 'p_mail', 'p_role'].map((i) => [i, $(i).value]) : [], focus = document.activeElement && document.activeElement.id;
    const order = Object.keys(ROLES), keys = Object.keys(people).sort((a, b) => order.indexOf(people[a].role) - order.indexOf(people[b].role) || nameOf(a).localeCompare(nameOf(b)));
    $('pw').innerHTML = `<h2>People</h2>${canRun() ? `<form id="pf"><div class="g3"><div><label for="p_name">Name</label><input id="p_name" maxlength="80" required></div><div><label for="p_mail">Email</label><input id="p_mail" type="email" required></div><div><label for="p_role">Role</label><select id="p_role">${opts('editor')}</select></div></div><div class="row"><button class="p">Add person</button></div></form>` : ''}<div class="m" id="pmsg" role="alert"></div>
${invite ? `<div class="note"><b>Now send them this message:</b><br>${esc(invite)}<div class="row"><button id="i_cp">Copy message</button><button id="i_wa">Send on WhatsApp</button><button class="lk" id="i_ok">Done</button></div></div>` : ''}
<div style="margin-top:14px">${keys.map((k) => `<div class="pr"><div><strong>${esc(nameOf(k))}</strong>${k === me ? ' (you)' : ''}<br><small>${esc(mailOf(k))}</small></div>${mayChange(k) ? `<select data-r="${esc(k)}" aria-label="Role for ${esc(nameOf(k))}">${opts(people[k].role)}</select><button class="d" data-x="${esc(k)}">Remove</button>` : `<span>${ROLES[people[k].role] || ''}</span>`}</div>`).join('')}</div>
<p class="roles"><b>Host</b>: everything, including adding people, settings and deleting. Only the owner appoints hosts.<br><b>Editor</b>: adds and changes bookings.<br><b>Viewer</b>: sees and prints every booking.</p><button id="pclose">Back</button>`;
    keep.forEach(([i, v]) => { if ($(i)) $(i).value = v; });
    if (focus && $(focus)) $(focus).focus();
    $('pclose').onclick = () => show('lw');
    const tell = (t, bad) => { if ($('pmsg')) say('pmsg', t, bad); };
    if ($('pf')) $('pf').onsubmit = async (e) => {
      e.preventDefault();
      const mail = $('p_mail').value.trim().toLowerCase(), name = $('p_name').value.trim(), r = $('p_role').value, k = keyOf(mail);
      if (!name || !/^[^@\s,#$[\]/]+@[^@\s,#$[\]/]+\.[^@\s,#$[\]/]+$/.test(mail)) { tell('Enter a name and a full email address.', true); return; }
      if (people[k]) { tell(nameOf(k) + ' is already on the list.', true); return; }
      $('p_name').value = $('p_mail').value = ''; $('p_role').value = 'editor'; tell('');
      try {
        await send(() => F.set(at('members/' + k), { role: r, name }));
        invite = `You can now ${r === 'viewer' ? 'see' : 'manage'} the ${settings.name ? settings.name + ' ' : ''}reservations. Open ${location.origin + location.pathname} , press "Create an account" and use this email: ${mail}`;
        if (view === 'pw') drawPeople();
      } catch (x) { if ($('p_mail') && !$('p_mail').value) { $('p_name').value = name; $('p_mail').value = mail; $('p_role').value = r; } tell(why(x), true); }
    };
    if (invite) {
      $('i_cp').onclick = () => navigator.clipboard.writeText(invite).then(() => { $('i_cp').textContent = 'Copied'; }, () => { $('i_cp').textContent = 'Select the text to copy it'; });
      $('i_wa').onclick = () => open('https://wa.me/?text=' + encodeURIComponent(invite), '_blank', 'noopener');
      $('i_ok').onclick = () => { invite = ''; drawPeople(); };
    }
    $('pw').querySelectorAll('[data-r]').forEach((s) => { s.onchange = () => send(() => F.update(at('members/' + s.dataset.r), { role: s.value })).catch((x) => { drawPeople(); tell(why(x), true); }); });
    $('pw').querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { if (b.textContent === 'Remove') { b.textContent = 'Sure?'; setTimeout(() => { b.textContent = 'Remove'; }, 4000); return; } send(() => F.remove(at('members/' + b.dataset.x))).catch((x) => tell(why(x), true)); }; });
  }

  /* ---------- settings and backup ---------- */
  const fillS = () => Object.keys(SM).forEach((k) => { $(SM[k]).value = settings[k] || ''; });
  $('bset').onclick = () => { if (leaveForm()) { fillS(); say('smsg', ''); show('sw'); } };
  $('sw').oninput = (e) => { if (e.target.id !== 'impf') dirty = true; };
  $('sclose').onclick = () => { if (leaveForm()) show('lw'); };
  $('ssave').onclick = async () => {
    const s = {}; Object.keys(SM).forEach((k) => { s[k] = $(SM[k]).value; });
    try { await send(() => F.set(at('settings'), s)); dirty = false; if (view === 'sw') show('lw'); } catch (e) { say('smsg', why(e), true); }
  };
  $('bexp').onclick = () => { dl('reservation-backup-' + today() + '.json', JSON.stringify({ bookings, settings }), 'application/json'); say('bmsg', 'Backup file downloaded.'); };
  $('bimp').onclick = () => $('impf').click();
  $('impf').onchange = async function () {
    const f = this.files[0]; if (!f) return;
    let o; try { o = JSON.parse(await f.text()); if (!o || typeof o !== 'object') throw 0; } catch (e) { say('bmsg', 'That file could not be read.', true); return; } finally { this.value = ''; }
    if (!leaveForm()) return;
    try { say('bmsg', await bringIn(o)); } catch (e) { say('bmsg', 'Stopped part-way: ' + why(e) + ' You can import the same file again; nothing is added twice.', true); }
    if (view === 'sw') fillS();
  };
  async function bringIn(o) {
    const list = Array.isArray(o.bookings) ? o.bookings : []; let add = 0;
    for (const b of list) {
      if (!b || typeof b !== 'object') continue;
      const id = /^[\w-]{4,60}$/.test(b.id || '') ? b.id : F.push(at('bookings')).key, n = {};
      if (bookings.some((x) => x.id === id)) continue;
      Object.keys(FM).forEach((k) => { const v = b[k]; if (v == null || v === '') return; if (!NUM[k]) n[k] = String(v).slice(0, 4000); else if (isFinite(v)) n[k] = Number(v); });
      n.guest = (n.guest || '(no name)').slice(0, 200); if (!n.voucherNo && b.ref) n.voucherNo = String(b.ref).slice(0, 4000);
      n.rooms = Object.values(b.rooms || {}).filter(Boolean).slice(0, 99).map((r) => Object.fromEntries(ROOM.map((k) => [k, String(r[k] ?? '').slice(0, 100)])));
      const made = Number(b.created) > 0 && b.created < Date.now() - 6e4 ? Number(b.created) : F.serverTimestamp();
      await send(() => F.set(at('bookings/' + id), { ...n, rev: 1, created: made, createdBy: me, updated: F.serverTimestamp(), updatedBy: me }));
      add++; say('bmsg', `Importing ${add} of ${list.length}...`);
    }
    const s = {}; Object.keys(SM).forEach((k) => { if (o.settings && o.settings[k]) s[k] = String(o.settings[k]).slice(0, 3000); });
    if (Object.keys(s).length) await send(() => F.update(at('settings'), s));
    return `Imported ${add} new booking(s)${Object.keys(s).length ? ' and the company settings' : ''}.`;
  }
})();
