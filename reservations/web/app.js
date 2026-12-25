/* Reservations. What each person may do is enforced by database.rules.json;
   the checks in here only decide which buttons to show. */
(function () {
  const { esc, day, money, voucher, MONTHS } = window.V, F = window.FB, cfg = window.SETUP.firebase;
  const $ = (id) => document.getElementById(id), app = $('app');
  if (!cfg) { app.innerHTML = '<p class="empty">This app is not connected to its database yet. The steps are in README.md.</p>'; return; }
  const fb = F.initializeApp(cfg), auth = F.getAuth(fb), db = F.getDatabase(fb);
  if (cfg.test) { F.connectAuthEmulator(auth, cfg.test.auth, { disableWarnings: true }); F.connectDatabaseEmulator(db, cfg.test.host, cfg.test.port); }
  const at = (p) => F.ref(db, 'reservations/' + p);

  const ROLES = { owner: 'Owner', host: 'Host', editor: 'Editor', viewer: 'Viewer' };
  const NUMBERS = ['nights', 'adults', 'children', 'infants', 'total', 'paid'];
  const TEXTS = ['type', 'guest', 'contact', 'nationality', 'tourNo', 'voucherNo', 'date', 'hotel', 'checkin', 'category', 'tour', 'tourDate', 'time', 'currency', 'payment', 'remarks', 'amend', 'avbBy', 'rateBy', 'fileHandler', 'reservation', 'payTerms', 'otherInstr'];
  const SETTINGS = ['name', 'addr', 'tel', 'emergency', 'logo', 'email', 'web', 'avb', 'rate', 'fh', 'res', 'pay', 'dpay', 'dinstr', 'foot'];

  let me = null, role = null, stops = [], stopMe = null, online = true, dirty = false, here = '';
  let bookings = null, settings = {}, people = {};
  let search = '', when = 'next', invite = '';

  /* ---------- small helpers ---------- */
  const keyOf = (mail) => String(mail).trim().toLowerCase().replaceAll('.', ',');
  const mailOf = (key) => String(key).replaceAll(',', '.');
  const nameOf = (key) => (people[key] && people[key].name) || mailOf(key || 'someone');
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const plus = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
  const starts = (b) => [b.checkin, b.tourDate].filter(Boolean).sort()[0] || '';
  const ends = (b) => [b.checkin && plus(b.checkin, Number(b.nights) || 0), b.tourDate].filter(Boolean).sort().pop() || '';
  const canEdit = () => ['owner', 'host', 'editor'].includes(role), canRun = () => ['owner', 'host'].includes(role);
  const stamp = (t) => { const d = new Date(t); return isNaN(d) ? '' : day(iso(d)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  let toastTimer;
  const toast = (t) => { $('toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3500); };
  const say = (id, t, ok) => { const e = $(id); if (e) { e.textContent = t; e.classList.toggle('ok', !!ok); } };
  const go = (hash) => { if (location.hash === hash) draw(); else location.hash = hash; };
  const OFFLINE = 'No internet connection. Nothing was saved; try again when you are back online.';
  /* Firebase waits for ever without a connection, so say so instead of hanging. */
  const send = async (work) => {
    if (!online) throw new Error(OFFLINE);
    let t;
    try { return await Promise.race([work(), new Promise((_, no) => { t = setTimeout(() => no(new Error('The connection is very slow. Check the list before trying again: it may still be saved.')), 20000); })]); } finally { clearTimeout(t); }
  };
  const denied = (e) => /PERMISSION_DENIED|permission/i.test((e && (e.code || '')) + ' ' + (e && e.message));
  const why = (e) => (denied(e) ? 'You are not allowed to do that. Your role may have changed.' : (e && e.message) || 'Something went wrong. Try again.');
  /* Two taps instead of a pop-up. */
  const twice = (b, text, run) => { const was = b.textContent; let armed = false; b.onclick = () => { if (armed) { run(); return; } armed = true; b.textContent = text; setTimeout(() => { armed = false; b.textContent = was; }, 4000); }; };

  /* ---------- signing in ---------- */
  const ART = '<svg viewBox="0 0 320 260" aria-hidden="true"><circle cx="235" cy="70" r="42" fill="#f4b93a"/><path d="M0 170Q80 90 160 160T320 140V260H0Z" fill="#17705d"/><path d="M0 205Q90 150 180 200T320 190V260H0Z" fill="#0a3f34"/><g fill="#fff"><path d="M60 118h84v96H60z"/><path d="M52 112 102 80l50 32z"/></g><g fill="#0c4f41"><path d="M72 128h14v16H72zM95 128h14v16H95zM118 128h14v16h-14zM72 156h14v16H72zM118 156h14v16h-14zM93 176h18v38H93z"/></g><path d="M205 214c4-30 2-50-6-70" stroke="#5b3b1c" stroke-width="6" fill="none"/><path d="M199 144c-24-14-40-4-46 8 16-6 30-6 46-8Zm0 0c-14-24-32-22-40-14 16 0 26 4 40 14Zm0 0c6-26 24-28 34-20-14 2-24 8-34 20Zm0 0c26-8 38 4 42 18-12-10-26-14-42-18Z" fill="#7bd389"/></svg>';
  const gate = (body) => { $('bar').hidden = true; app.className = 'full'; app.innerHTML = `<section class="gate"><div class="pic">${ART}<h1>Reservations</h1></div><div class="box">${body}</div></section>`; };
  const AUTH_ERR = {
    'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'Wrong email or password.',
    'auth/email-already-in-use': 'This email already has an account. Sign in instead.', 'auth/weak-password': 'Use a password with at least 8 characters.', 'auth/password-does-not-meet-requirements': 'Choose a stronger password.',
    'auth/invalid-email': 'That email address does not look right.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/network-request-failed': 'No internet connection.',
    'auth/operation-not-allowed': 'Email sign-in is not switched on yet. In Firebase, open Authentication > Sign-in method and enable Email/Password.',
  };
  const authWhy = (e) => AUTH_ERR[e.code] || 'Could not do that (' + (e.code || e.message) + ').';

  function signIn(mode = 'in', mail = '') {
    here = '';
    const T = { in: ['Sign in', 'Sign in'], up: ['Create your account', 'Create account'], reset: ['Reset your password', 'Send reset email'] }[mode];
    gate(`<h2>${T[0]}</h2>${mode === 'up' ? '<p class="dim">Use the email address your host invited.</p>' : ''}
<form id="f" style="display:grid;gap:14px">
${mode === 'up' ? '<label><span>Your name</span><input id="nm" autocomplete="name" maxlength="80" required></label>' : ''}
<label><span>Email</span><input id="em" type="email" autocomplete="username" required value="${esc(mail)}"></label>
${mode !== 'reset' ? `<label><span>Password</span><input id="pw" type="password" autocomplete="${mode === 'up' ? 'new' : 'current'}-password" minlength="${mode === 'up' ? 8 : 1}" required></label>` : ''}
<button class="go">${T[1]}</button><p class="msg" id="msg" role="alert"></p></form>
<div class="row">${mode === 'in' ? '<button class="link" data-m="up">Create an account</button><button class="link" data-m="reset">Forgot password</button>' : '<button class="link" data-m="in">Back to sign in</button>'}</div>`);
    app.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => signIn(b.dataset.m, $('em').value); });
    $('f').onsubmit = async (e) => {
      e.preventDefault();
      const email = $('em').value.trim(), btn = e.submitter || $('f').querySelector('.go'), name = mode === 'up' ? $('nm').value.trim() : '';
      btn.disabled = true; say('msg', '');
      try {
        if (mode === 'reset') { await F.sendPasswordResetEmail(auth, email); say('msg', 'If that email has an account, a reset link is on its way. Check spam too.', true); }
        else if (mode === 'in') await F.signInWithEmailAndPassword(auth, email, $('pw').value);
        else {
          const { user } = await F.createUserWithEmailAndPassword(auth, email, $('pw').value);
          await F.updateProfile(user, { displayName: name }).catch(() => {});
          await F.sendEmailVerification(user).catch(() => toast('The email could not be sent. Press Send again.'));
        }
      } catch (x) { say('msg', authWhy(x)); }
      btn.disabled = false;
    };
  }

  function verify(user) {
    gate(`<h2>Confirm your email</h2><p>We sent a link to <b>${esc(user.email)}</b>. Open it, then come back here. If you can't see it, look in spam.</p>
<button class="go" id="ok">I've confirmed it</button><p class="msg" id="msg" role="alert"></p><div class="row"><button class="link" id="again">Send again</button><button class="link" id="out">Use another email</button></div>`);
    $('ok').onclick = async () => {
      try { await F.reload(user); } catch (x) { say('msg', authWhy(x)); return; }
      if (!user.emailVerified) { say('msg', 'Not confirmed yet. Open the link in the email first.'); return; }
      await user.getIdToken(true); enter(user);
    };
    $('again').onclick = () => F.sendEmailVerification(user).then(() => say('msg', 'Sent.', true), (x) => say('msg', authWhy(x)));
    $('out').onclick = leave;
  }

  function waiting() {
    here = '';
    gate(`<h2>You're not on the list yet</h2><p>Ask your host to add <b>${esc(auth.currentUser.email)}</b> under People. This page opens by itself once they do.</p><div class="row"><button class="link" id="out">Sign out</button></div>`);
    $('out').onclick = leave;
  }

  const stopData = () => { stops.forEach((f) => f()); stops = []; bookings = null; settings = {}; people = {}; };
  const leave = () => { if (stopMe) stopMe(); stopMe = null; stopData(); dirty = false; role = null; $('menu').hidden = true; return F.signOut(auth); };

  async function enter(user, tries = 0) {
    if (stopMe) stopMe();
    me = keyOf(user.email);
    let asked = false;
    stopMe = F.onValue(at('members/' + me), async (s) => {
      const r = s.val();
      if (r) {
        role = r.role;
        if (!stops.length) { app.className = ''; app.innerHTML = '<p class="empty">Loading bookings…</p>'; startData(); } else { frame(); if (!editing()) draw(); }
        return;
      }
      stopData(); role = null;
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
      if (tries < 4) setTimeout(() => { if (auth.currentUser === user) enter(user, tries + 1); }, 1200);
      else { gate('<h2>Could not open the bookings</h2><p>The database refused. If you are setting this up, check that the new database rules are published.</p><div class="row"><button class="go" id="re">Try again</button><button class="link" id="out">Sign out</button></div>'); $('re').onclick = () => location.reload(); $('out').onclick = leave; }
    });
  }

  function startData() {
    const on = (path, use) => stops.push(F.onValue(at(path), (s) => { use(s.val()); frame(); refresh(path); }, () => {}));
    on('settings', (v) => { settings = v || {}; });
    on('members', (v) => { people = v || {}; });
    on('bookings', (v) => { bookings = new Map(Object.entries(v || {}).map(([id, b]) => [id, { ...b, id, rooms: Object.values(b.rooms || {}).filter(Boolean) }])); });
  }
  const editing = () => /^#(new|edit-|copy-|settings)/.test(here);
  /* Someone else's change must not wipe a form that is being filled in. */
  const refresh = (path) => { if (!bookings) return; if (!here) draw(); else if (here === '#people') drawPeople(); else if (!editing()) { if (here === '#bookings') drawList(); else draw(true); } else if (path === 'bookings') watchEdit(); };

  F.onValue(F.ref(db, '.info/connected'), (() => { let t; return (s) => { clearTimeout(t); if (s.val()) { online = true; $('net').hidden = true; } else t = setTimeout(() => { online = false; $('net').hidden = !role; }, 2500); }; })());
  F.onAuthStateChanged(auth, (user) => {
    if (!user || !user.email) { if (stopMe) stopMe(); stopMe = null; stopData(); role = null; signIn(); } else if (!user.emailVerified) verify(user); else enter(user);
  });

  /* ---------- frame and routes ---------- */
  function frame() {
    if (!role) return;
    $('bar').hidden = false;
    $('brand').textContent = settings.name || 'Reservations';
    const tabs = [['#bookings', 'Bookings'], ['#people', 'People'], ...(canRun() ? [['#settings', 'Settings']] : [])];
    const now = ['#people', '#settings'].includes(here) ? here : '#bookings';
    $('nav').innerHTML = tabs.map(([h, t]) => `<a href="${h}"${h === now ? ' aria-current="page"' : ''}>${t}</a>`).join('');
    $('me').textContent = ROLES[role];
    $('menu').innerHTML = `<p><b>${esc(nameOf(me))}</b><br><span class="dim">${esc(mailOf(me))}</span></p><button id="so">Sign out</button>`;
    $('so').onclick = () => { if (!dirty || confirm('Leave without saving your changes?')) leave(); };
  }
  $('me').onclick = () => { const m = $('menu'); m.hidden = !m.hidden; $('me').setAttribute('aria-expanded', String(!m.hidden)); };
  document.addEventListener('click', (e) => { if (!e.target.closest('#menu,#me')) { $('menu').hidden = true; $('me').setAttribute('aria-expanded', 'false'); } });
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  addEventListener('hashchange', () => {
    if (!role || !bookings) return;
    if (dirty && location.hash !== here) { if (!confirm('Leave without saving your changes?')) { history.replaceState(null, '', here); return; } }
    dirty = false; draw();
  });

  function draw(quiet) {
    if (!role || !bookings) return;
    const h = location.hash || '#bookings', m = /^#(b|edit|copy)-(.+)$/.exec(h);
    here = h; dirty = false; app.className = '';
    document.title = settings.name ? settings.name + ' reservations' : 'Reservations';
    if (m) {
      const b = bookings.get(m[2]);
      if (!b) app.innerHTML = '<p class="empty">This booking was deleted.</p><p class="row" style="justify-content:center"><a class="btn" href="#bookings">Back to bookings</a></p>';
      else if (m[1] === 'b' || !canEdit()) { here = '#b-' + m[2]; history.replaceState(null, '', here); drawBooking(b); } else drawForm(b, m[1] === 'copy');
    } else if (h === '#new' && canEdit()) drawForm(null);
    else if (h === '#people') { app.innerHTML = '<div id="pp"></div>'; drawPeople(); } else if (h === '#settings' && canRun()) drawSettings();
    else { here = '#bookings'; drawBookings(); }
    frame();
    if (!quiet) scrollTo(0, 0);
  }

  /* ---------- list ---------- */
  function drawBookings() {
    app.innerHTML = `<div class="head"><h1>Bookings</h1>${canEdit() ? '<a class="btn go" href="#new">New booking</a>' : ''}</div>
<div class="tools"><input id="q" type="search" aria-label="Search" placeholder="Search guest, hotel, tour or voucher no" value="${esc(search)}">
<div class="seg" role="group" aria-label="Show">${[['next', 'Upcoming'], ['past', 'Past'], ['all', 'All']].map(([k, t]) => `<button type="button" data-w="${k}">${t}</button>`).join('')}</div></div><div id="li"></div>`;
    $('q').oninput = (e) => { search = e.target.value; drawList(); };
    app.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { when = b.dataset.w; drawList(); }; });
    drawList();
  }
  function drawList() {
    const li = $('li'); if (!li) return;
    app.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === when)));
    const q = search.toLowerCase().trim(), now = today(), soon = plus(now, 3);
    const rows = [...bookings.values()].filter((b) => {
      if (q && ![b.guest, b.hotel, b.tour, b.tourNo, b.voucherNo, b.contact].join(' ').toLowerCase().includes(q)) return false;
      const e = ends(b); return when === 'all' || (when === 'next' ? !e || e >= now : e && e < now);
    }).sort((a, b) => (when === 'next' ? 1 : -1) * ((starts(a) || '9999') < (starts(b) || '9999') ? -1 : 1));
    if (!rows.length) { li.innerHTML = `<p class="empty">${q ? 'Nothing matches your search.' : !bookings.size ? 'No bookings yet.' : when === 'next' ? 'No upcoming bookings.' : 'No past bookings.'}</p>`; return; }
    li.innerHTML = '<ul class="list">' + rows.map((b) => {
      const s = starts(b), d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s), off = b.type === 'Cancellation';
      const total = Number(b.total) || 0, left = total - (Number(b.paid) || 0);
      return `<li><a href="#b-${esc(b.id)}"${off ? ' class="off-row"' : ''}><span class="day${!off && s >= now && s <= soon ? ' soon' : ''}">${d ? `<b>${d[3]}</b>${MONTHS[d[2] - 1]} ${d[1].slice(2)}` : '<b>–</b>no date'}</span>
<span><strong>${esc(b.guest)}</strong><small>${[b.hotel, b.tour, b.hotel && b.nights ? b.nights + (b.nights === 1 ? ' night' : ' nights') : ''].filter(Boolean).map(esc).join(' · ')}</small><small>${esc(b.voucherNo)}</small></span>
<span class="end">${b.type && b.type !== 'New Booking' ? `<span class="tag${off ? ' off' : ''}">${off ? 'Cancelled' : 'Amended'}</span> ` : ''}${total && !off ? (left > 0 ? `${esc(b.currency)} ${money(left)} due` : 'Paid') : ''}</span></a></li>`;
    }).join('') + '</ul>';
  }

  /* ---------- one booking ---------- */
  function drawBooking(b) {
    document.title = 'Voucher ' + (b.voucherNo || b.guest);
    app.innerHTML = `<div class="head noprint"><a class="btn" href="#bookings">Back</a><div class="row"><button class="go" id="pr">Print or save PDF</button>${canEdit() ? `<a class="btn" href="#edit-${esc(b.id)}">Edit</a><a class="btn" href="#copy-${esc(b.id)}">Duplicate</a>` : ''}${canRun() ? '<button class="del" id="rm">Delete</button>' : ''}</div></div>
<div class="paper">${voucher(b, settings)}</div>
<p class="dim small noprint">Added by ${esc(nameOf(b.createdBy))}, ${stamp(b.created)}. Last changed by ${esc(nameOf(b.updatedBy))}, ${stamp(b.updated)}.</p>
${Number(b.total) ? `<p class="small noprint">Total ${esc(b.currency)} ${money(b.total)}, paid ${money(b.paid)}, balance ${money(b.total - (b.paid || 0))}.${b.showPay ? '' : ' Not shown on the voucher.'}</p>` : ''}`;
    $('pr').onclick = () => print();
    if ($('rm')) twice($('rm'), 'Tap again to delete', () => send(() => F.remove(at('bookings/' + b.id))).then(() => { toast('Booking deleted'); go('#bookings'); }, (e) => toast(why(e))));
  }

  /* ---------- form ---------- */
  let base = null;
  const field = (k, label, v, o = {}) => `<label class="${o.c || ''}"><span>${label}</span>${o.rows ? `<textarea id="f-${k}" rows="${o.rows}" maxlength="${o.max || 4000}">${esc(v)}</textarea>` : `<input id="f-${k}" value="${esc(v)}" type="${o.type || 'text'}"${o.type === 'number' ? ` min="0" step="${o.step || 1}" inputmode="decimal"` : ` maxlength="${o.max || 300}"`}${o.req ? ' required' : ''}${o.ph ? ` placeholder="${o.ph}"` : ''}>`}</label>`;
  const pick = (k, label, v, opts, c = '') => `<label class="${c}"><span>${label}</span><select id="f-${k}">${opts.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`;
  function addRoom(r = {}) {
    const d = document.createElement('div'); d.className = 'room';
    d.innerHTML = [['type', 'Type', 'DBL'], ['n', 'Rooms', '1'], ['basis', 'Basis', 'HB'], ['cur', 'Currency', 'USD'], ['rate', 'Rate', '']].map(([k, l, p]) => `<input data-k="${k}" aria-label="${l}" placeholder="${p}" maxlength="100" value="${esc(r[k])}">`).join('') + '<button type="button" aria-label="Remove this room">✕</button>';
    d.querySelector('button').onclick = () => { d.remove(); dirty = true; };
    $('rooms').append(d);
  }
  function drawForm(b, copy) {
    base = b && !copy ? { id: b.id, rev: b.rev, created: b.created, createdBy: b.createdBy } : null;
    const s = settings, d = b ? { ...b } : { type: 'New Booking', date: today(), adults: 2, children: 0, infants: 0, currency: 'USD', payment: 'Unpaid', payTerms: s.dpay, otherInstr: s.dinstr, avbBy: s.avb, rateBy: s.rate, fileHandler: s.fh, reservation: s.res };
    if (copy) { d.voucherNo = ''; d.type = 'New Booking'; d.date = today(); d.amend = ''; d.paid = ''; d.payment = 'Unpaid'; }
    const n = { type: 'number' }, h = 'half';
    app.innerHTML = `<form id="f" novalidate><div class="head"><h1>${base ? 'Edit booking' : 'New booking'}</h1></div>
<fieldset><legend>Guest</legend>${field('guest', 'Guest name', d.guest, { req: 1, max: 200 })}${field('contact', 'Phone / email', d.contact)}${field('nationality', 'Nationality', d.nationality)}
<div class="row" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">${field('adults', 'Adults', d.adults, n)}${field('children', 'Children', d.children, n)}${field('infants', 'Infants', d.infants, n)}</div></fieldset>
<fieldset><legend>Voucher</legend>${pick('type', 'Voucher type', d.type, ['New Booking', 'Amendment', 'Cancellation'])}${field('date', 'Voucher date', d.date, { type: 'date' })}${field('tourNo', 'Tour no.', d.tourNo, { ph: '26/ATD/3117' })}${field('voucherNo', 'Voucher no.', d.voucherNo, { ph: 'Filled in when you save' })}${field('amend', 'Amendment remarks', d.amend, { rows: 2, c: 'w6' })}</fieldset>
<fieldset><legend>Hotel stay</legend>${field('hotel', 'Hotel name', d.hotel, { c: 'w6' })}${field('checkin', 'Check-in date', d.checkin, { type: 'date', c: h })}${field('nights', 'No. of nights', d.nights, { ...n, c: h })}${field('category', 'Room category', d.category, { ph: 'Superior', c: 'w6' })}
<div class="w6"><div class="room cap" aria-hidden="true"><span>Type</span><span>Rooms</span><span>Basis</span><span>Currency</span><span>Rate</span></div><div id="rooms"></div><button type="button" id="ar">Add room</button></div></fieldset>
<fieldset><legend>Tour or activity</legend>${field('tour', 'Tour / activity', d.tour, { c: 'w6' })}${field('tourDate', 'Date', d.tourDate, { type: 'date', c: h })}${field('time', 'Time', d.time, { type: 'time', c: h })}</fieldset>
<fieldset><legend>Payment</legend>${field('total', 'Total price', d.total, { ...n, step: 'any', c: h })}${field('currency', 'Currency', d.currency, { max: 10, c: h })}${field('paid', 'Amount paid', d.paid, { ...n, step: 'any', c: h })}${pick('payment', 'Payment', d.payment, ['Unpaid', 'Part paid', 'Paid'], h)}
<label class="tick w6"><input type="checkbox" id="f-showPay"${d.showPay ? ' checked' : ''}><span>Print the price and payment on the voucher</span></label></fieldset>
<fieldset><legend>Notes and contacts</legend>${field('remarks', 'Notes / special requests', d.remarks, { rows: 3, c: 'w6' })}${field('avbBy', 'Avb con by', d.avbBy)}${field('rateBy', 'Rate con by', d.rateBy)}${field('fileHandler', 'File handler', d.fileHandler)}${field('reservation', 'Reservation', d.reservation)}${field('payTerms', 'Payment terms', d.payTerms, { c: 'w6' })}${field('otherInstr', 'Terms and other instructions (one per line)', d.otherInstr, { rows: 4, c: 'w6' })}</fieldset>
<div class="foot"><div id="clash"></div><div class="row"><button class="go" id="sv">Save booking</button><a class="btn" href="${b ? '#b-' + esc(b.id) : '#bookings'}">Cancel</a></div><p class="msg" id="msg" role="alert"></p></div></form>`;
    (d.rooms && d.rooms.length ? d.rooms : [{ n: '1', cur: 'USD' }]).forEach(addRoom);
    $('ar').onclick = () => { addRoom({ n: '1', cur: 'USD' }); dirty = true; };
    $('f').oninput = () => { dirty = true; say('msg', ''); };
    $('f').onsubmit = (e) => { e.preventDefault(); save(); };
  }
  const readForm = () => {
    const o = {};
    for (const k of TEXTS) { const v = $('f-' + k).value.trim(); if (v) o[k] = v; }
    for (const k of NUMBERS) { const v = $('f-' + k).value; if (v !== '' && isFinite(v)) o[k] = Number(v); }
    o.showPay = $('f-showPay').checked;
    const rooms = [...$('rooms').children].map((d) => Object.fromEntries([...d.querySelectorAll('input')].map((i) => [i.dataset.k, i.value.trim()]))).filter((r) => r.type || r.basis || r.rate);
    if (rooms.length) o.rooms = rooms;
    return o;
  };
  const checkForm = (o) => {
    if (!o.guest) return ['guest', 'Enter the guest name.'];
    if (!o.hotel && !o.tour) return ['hotel', 'Enter a hotel or a tour.'];
    if (o.hotel && !o.checkin) return ['checkin', 'Enter the check-in date.'];
    if (o.tour && !o.tourDate) return ['tourDate', 'Enter the tour date.'];
    for (const k of NUMBERS) if (o[k] < 0 || !$('f-' + k).validity.valid) return [k, 'Check this number.'];
    return null;
  };
  async function nextNumber(tourNo) {
    let top = 1000;
    for (const b of bookings.values()) { const m = /(\d+)\s*$/.exec(b.voucherNo || ''); if (m && m[1].length < 10) top = Math.max(top, +m[1]); }
    const r = await F.runTransaction(at('counter'), (n) => Math.max(n || 0, top) + 1, { applyLocally: false });
    return (tourNo ? tourNo + ' - ' : '') + r.snapshot.val();
  }
  let saving = false;
  async function save() {
    if (saving) return;
    const o = readForm(), bad = checkForm(o);
    if (bad) { say('msg', bad[1]); $('f-' + bad[0]).focus(); return; }
    if (watchEdit()) return;
    const from = here, was = base, id = was ? was.id : F.push(at('bookings')).key;
    saving = true; $('sv').disabled = true; say('msg', 'Saving…', true);
    try {
      await send(async () => {
        if (!o.voucherNo) { o.voucherNo = await nextNumber(o.tourNo); if (here === from) $('f-voucherNo').value = o.voucherNo; }
        await F.set(at('bookings/' + id), { ...o, rev: was ? was.rev + 1 : 1, created: was ? was.created : F.serverTimestamp(), createdBy: was ? was.createdBy : me, updated: F.serverTimestamp(), updatedBy: me });
      });
      toast('Saved');
      if (here === from) { dirty = false; go('#b-' + id); }
    } catch (e) {
      if (here === from) { say('msg', ''); if (!(denied(e) && canEdit() && watchEdit())) say('msg', why(e)); }
    } finally { saving = false; if ($('sv')) $('sv').disabled = false; }
  }
  /* True if someone else changed or deleted the booking that is open in the form. */
  function watchEdit() {
    const box = $('clash'); if (!box || !base || (saving && !box.dataset.on && bookings.get(base.id)?.updatedBy === me)) return false;
    const live = bookings.get(base.id);
    if (live && live.rev === base.rev) { box.innerHTML = ''; return false; }
    box.innerHTML = `<div class="warn"><p><b>${live ? esc(nameOf(live.updatedBy)) + ' changed this booking while you were editing.' : 'This booking was deleted while you were editing.'}</b></p><div class="row">${live ? '<button type="button" id="theirs">Load their version</button><button type="button" id="mine">Keep mine and replace theirs</button>' : '<button type="button" id="mine">Keep mine as a new booking</button>'}</div></div>`;
    if (live) $('theirs').onclick = () => drawForm(live);
    if (live) $('theirs').addEventListener('click', () => { dirty = false; });
    $('mine').onclick = () => { base = live ? { ...base, rev: live.rev } : null; box.innerHTML = ''; save(); };
    return true;
  }

  /* ---------- people ---------- */
  const mayChange = (k) => k !== me && people[k].role !== 'owner' && (role === 'owner' || (role === 'host' && people[k].role !== 'host'));
  const roleList = () => (role === 'owner' ? ['host', 'editor', 'viewer'] : ['editor', 'viewer']);
  const opts = (now) => roleList().map((r) => `<option value="${r}"${r === now ? ' selected' : ''}>${ROLES[r]}</option>`).join('');
  function drawPeople() {
    const box = $('pp'); if (!box) return;
    const keep = $('p-mail') ? ['p-name', 'p-mail', 'p-role'].map((i) => [i, $(i).value]) : [], focus = document.activeElement && document.activeElement.id;
    const order = Object.keys(ROLES), keys = Object.keys(people).sort((a, b) => order.indexOf(people[a].role) - order.indexOf(people[b].role) || nameOf(a).localeCompare(nameOf(b)));
    box.innerHTML = `<div class="head"><h1>People</h1></div>
${canRun() ? `<form id="pf" class="add"><label><span>Name</span><input id="p-name" maxlength="80" required></label><label><span>Email</span><input id="p-mail" type="email" required></label><label><span>Role</span><select id="p-role">${opts('editor')}</select></label><button class="go">Add person</button></form><p class="msg" id="msg" role="alert"></p>
${invite ? `<div class="warn"><p><b>Now send them this message:</b></p><p id="inv">${esc(invite)}</p><div class="row"><button type="button" id="cp">Copy message</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(invite)}">Send on WhatsApp</a><button type="button" class="link" id="cl">Done</button></div></div>` : ''}` : ''}
<div style="margin-top:22px;border-top:1px solid var(--line)">${keys.map((k) => `<div class="person"><div><b>${esc(nameOf(k))}</b>${k === me ? ' (you)' : ''}<br><span class="dim small">${esc(mailOf(k))}</span></div>${mayChange(k) ? `<select aria-label="Role for ${esc(nameOf(k))}" data-r="${esc(k)}">${opts(people[k].role)}</select><button class="del" data-x="${esc(k)}">Remove</button>` : `<span>${ROLES[people[k].role] || ''}</span>`}</div>`).join('')}</div>
<dl class="roles"><div><dt>Host</dt><dd>Adds and removes people, changes company settings, deletes bookings. Only the owner appoints hosts.</dd></div><div><dt>Editor</dt><dd>Creates and changes bookings.</dd></div><div><dt>Viewer</dt><dd>Sees and prints every booking, but can't change anything.</dd></div></dl>`;
    keep.forEach(([i, v]) => { if ($(i)) $(i).value = v; });
    if (focus && $(focus)) $(focus).focus();
    if ($('pf')) $('pf').onsubmit = async (e) => {
      e.preventDefault();
      const mail = $('p-mail').value.trim().toLowerCase(), name = $('p-name').value.trim(), r = $('p-role').value, k = keyOf(mail);
      if (!name || !/^[^@\s,#$[\]/]+@[^@\s,#$[\]/]+\.[^@\s,#$[\]/]+$/.test(mail)) { say('msg', 'Enter a name and a full email address.'); return; }
      if (people[k]) { say('msg', nameOf(k) + ' is already on the list.'); return; }
      say('msg', ''); $('p-name').value = ''; $('p-mail').value = ''; $('p-role').value = 'editor';
      try {
        await send(() => F.set(at('members/' + k), { role: r, name }));
        invite = `You can now ${r === 'viewer' ? 'see' : 'manage'} ${settings.name ? 'the ' + settings.name : 'our'} reservations. Open ${location.origin + location.pathname} , press "Create an account" and use this email: ${mail}`;
        drawPeople(); toast(name + ' added');
      } catch (x) { if ($('p-mail') && !$('p-mail').value) { $('p-name').value = name; $('p-mail').value = mail; $('p-role').value = r; } say('msg', why(x)); }
    };
    if ($('cp')) { $('cp').onclick = () => navigator.clipboard.writeText(invite).then(() => toast('Copied'), () => toast('Select the text and copy it')); $('cl').onclick = () => { invite = ''; drawPeople(); }; }
    box.querySelectorAll('[data-r]').forEach((s) => { s.onchange = () => { const k = s.dataset.r; send(() => F.update(at('members/' + k), { role: s.value })).then(() => toast('Role changed'), (x) => { toast(why(x)); drawPeople(); }); }; });
    box.querySelectorAll('[data-x]').forEach((b) => twice(b, 'Sure?', () => { const n = nameOf(b.dataset.x); send(() => F.remove(at('members/' + b.dataset.x))).then(() => toast(n + ' removed'), (x) => toast(why(x))); }));
  }

  /* ---------- settings and backup ---------- */
  function drawSettings() {
    const s = settings, f = (k, l, o) => field(k, l, s[k], o);
    app.innerHTML = `<form id="f"><div class="head"><h1>Company settings</h1></div>
<fieldset><legend>Shown on every voucher</legend>${f('name', 'Company name')}${f('logo', 'Logo text (top right)')}${f('addr', 'Address', { c: 'w6' })}${f('tel', 'Phone')}${f('emergency', 'Emergency contact')}${f('email', 'Email')}${f('web', 'Website')}${f('pay', 'Payment inquiry contacts (one per line)', { rows: 3, c: 'w6', max: 3000 })}${f('foot', 'Footer line', { c: 'w6' })}</fieldset>
<fieldset><legend>Filled in on new bookings</legend>${f('avb', 'Avb con by')}${f('rate', 'Rate con by')}${f('fh', 'File handler')}${f('res', 'Reservation')}${f('dpay', 'Payment terms', { c: 'w6' })}${f('dinstr', 'Terms and other instructions (one per line)', { rows: 5, c: 'w6', max: 3000 })}</fieldset>
<div class="row"><button class="go">Save settings</button></div><p class="msg" id="msg" role="alert"></p></form>
<section style="margin-top:36px;border-top:1px solid var(--line);padding-top:16px"><h2>Backup</h2><p class="dim">Download every booking as a file, or bring in a backup, including one exported from the old RESERVATION page. Bookings already here are never replaced; settings in the file are.</p>
<div class="row"><button type="button" id="ex">Download backup</button><button type="button" id="im">Import backup</button><input type="file" id="fi" accept=".json,application/json" hidden></div><p class="msg" id="bm" role="status"></p></section>`;
    $('f').oninput = () => { dirty = true; };
    $('f').onsubmit = async (e) => {
      e.preventDefault();
      const o = Object.fromEntries(SETTINGS.map((k) => [k, $('f-' + k).value.trim()]));
      try { await send(() => F.set(at('settings'), o)); dirty = false; say('msg', ''); toast('Settings saved'); } catch (x) { say('msg', why(x)); }
    };
    $('ex').onclick = () => {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify({ bookings: [...bookings.values()], settings }, null, 1)], { type: 'application/json' }));
      a.href = url; a.download = 'reservation-backup-' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    $('im').onclick = () => $('fi').click();
    $('fi').onchange = async () => {
      const file = $('fi').files[0]; if (!file) return;
      if (dirty && !confirm('Your unsaved settings will be lost. Continue?')) { $('fi').value = ''; return; }
      let o; try { o = JSON.parse(await file.text()); if (!o || typeof o !== 'object') throw 0; } catch (x) { say('bm', 'That file could not be read.'); return; }
      try { const n = await bringIn(o); dirty = false; drawSettings(); say('bm', n, true); } catch (x) { say('bm', 'Stopped part-way: ' + why(x) + ' You can import the same file again; nothing is added twice.'); }
    };
  }
  async function bringIn(o) {
    let added = 0, skipped = 0;
    const list = Array.isArray(o.bookings) ? o.bookings : [];
    for (const b of list) {
      if (!b || typeof b !== 'object') { skipped++; continue; }
      const id = /^[\w-]{4,60}$/.test(b.id || '') ? b.id : F.push(at('bookings')).key;
      if (bookings.has(id)) { skipped++; continue; }
      const n = {};
      for (const k of TEXTS) if (b[k] != null && b[k] !== '') n[k] = String(b[k]).slice(0, 4000);
      for (const k of NUMBERS) if (b[k] !== '' && b[k] != null && isFinite(b[k])) n[k] = Number(b[k]);
      n.guest = (n.guest || '(no name)').slice(0, 200); n.showPay = b.showPay === true;
      if (!n.voucherNo && b.ref) n.voucherNo = String(b.ref).slice(0, 300);
      const rooms = Object.values(b.rooms || {}).filter(Boolean).slice(0, 99).map((r) => Object.fromEntries(['type', 'n', 'basis', 'cur', 'rate'].map((k) => [k, String(r[k] ?? '').slice(0, 100)])));
      if (rooms.length) n.rooms = rooms;
      const made = Number(b.created) > 0 && b.created < Date.now() - 6e4 ? Number(b.created) : F.serverTimestamp();
      await send(() => F.set(at('bookings/' + id), { ...n, rev: 1, created: made, createdBy: me, updated: F.serverTimestamp(), updatedBy: me }));
      added++; say('bm', `Importing ${added} of ${list.length}…`, true);
    }
    const s = Object.fromEntries(SETTINGS.filter((k) => o.settings && o.settings[k]).map((k) => [k, String(o.settings[k]).slice(0, 3000)]));
    if (Object.keys(s).length) await send(() => F.update(at('settings'), s));
    return `Imported ${added} booking${added === 1 ? '' : 's'}${skipped ? `, skipped ${skipped} already here` : ''}${Object.keys(s).length ? ', and the company settings' : ''}.`;
  }
})();
