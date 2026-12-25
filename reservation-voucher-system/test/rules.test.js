/* Checks who may read and change what in the reservations app.
   Run with:  npx firebase-tools emulators:exec --only database --project demo-res "node --test test/rules.test.js"
   (Needs Java. Without the emulator these checks are skipped.) */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
const DB = 'rules-' + process.pid, OWNER = 'boss@example.com', NOW = { '.sv': 'timestamp' };
const key = (mail) => mail.replaceAll('.', ',');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (email, ok = true) => b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: email || 'anon', user_id: email || 'anon', aud: 'demo-res', iss: 'https://securetoken.google.com/demo-res', iat: 1, exp: 9999999999, ...(email ? { email, email_verified: ok } : {}), firebase: { sign_in_provider: 'x', identities: {} } }) + '.';
const call = async (as, method, at, body) => {
  const r = await fetch(`http://${HOST}/${at}.json?ns=${DB}${as && as !== 'owner' ? '&auth=' + as : ''}`, { method, headers: as === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
  return r.status;
};
const yes = async (...a) => assert.equal(await call(...a), 200, a.slice(1, 3).join(' '));
const no = async (...a) => assert.ok([400, 401, 403].includes(await call(...a)), 'should be refused: ' + a.slice(1, 3).join(' '));
const R = 'reservations/', M = R + 'members/';
const who = { owner: token(OWNER), host: token('host@x.com'), editor: token('ed.it@x.com'), viewer: token('view@x.com'), stranger: token('nobody@x.com'), guest: token('') };
const booking = (mail, more) => ({ guest: 'Ann', rev: 1, created: NOW, createdBy: key(mail), updated: NOW, updatedBy: key(mail), ...more });

test('reservations access', { skip: !HOST && 'no emulator' }, async (t) => {
  const rules = fs.readFileSync(path.join(__dirname, '../database.rules.json'), 'utf8').replaceAll('put-your-email-here', OWNER);
  assert.equal(await call('owner', 'PUT', '.settings/rules', JSON.parse(rules)), 200);

  await t.test('only the owner can start it', async () => {
    await no(who.stranger, 'PUT', M + key('nobody@x.com'), { role: 'owner', name: 'N' });
    await no(token(OWNER, false), 'PUT', M + key(OWNER), { role: 'owner', name: 'N' });
    await yes(who.owner, 'PUT', M + key(OWNER), { role: 'owner', name: 'Boss' });
    await yes(who.owner, 'PUT', M + key('host@x.com'), { role: 'host', name: 'H' });
  });
  await t.test('hosts add editors and viewers, not hosts', async () => {
    await yes(who.host, 'PUT', M + key('ed.it@x.com'), { role: 'editor', name: 'E' });
    await yes(who.host, 'PUT', M + key('view@x.com'), { role: 'viewer', name: 'V' });
    await no(who.host, 'PUT', M + key('new@x.com'), { role: 'host', name: 'X' });
    await no(who.host, 'PUT', M + key('host@x.com'), { role: 'owner', name: 'H' });
    await no(who.host, 'DELETE', M + key(OWNER));
    await no(who.owner, 'DELETE', M + key(OWNER));
    await no(who.owner, 'PUT', M + key('ed.it@x.com'), { role: 'owner', name: 'E' });
    await no(who.editor, 'PUT', M + key('ed.it@x.com'), { role: 'host', name: 'E' });
    await no(who.viewer, 'PUT', M + key('view@x.com'), { role: 'editor', name: 'V' });
  });
  await t.test('members see everything, others nothing', async () => {
    for (const at of ['bookings', 'settings', 'members', 'counter']) {
      for (const w of ['owner', 'host', 'editor', 'viewer']) await yes(who[w], 'GET', R + at);
      for (const w of ['stranger', 'guest']) await no(who[w], 'GET', R + at);
      await no(token('view@x.com', false), 'GET', R + at);
      await no(null, 'GET', R + at);
    }
    await no(who.owner, 'GET', 'reservations');
    await yes(who.stranger, 'GET', M + key('nobody@x.com'));
    await no(who.stranger, 'GET', M + key('view@x.com'));
  });
  await t.test('editors write bookings, viewers do not', async () => {
    const B = R + 'bookings/b1';
    await no(who.viewer, 'PUT', B, booking('view@x.com'));
    await no(who.stranger, 'PUT', B, booking('nobody@x.com'));
    await no(who.guest, 'PUT', B, booking('x'));
    await no(who.editor, 'PUT', B, booking('host@x.com'));
    await yes(who.editor, 'PUT', B, booking('ed.it@x.com', { created: 5, rooms: [{ type: 'DBL', n: '1' }], nights: 2, showPay: true }));
    const next = (o) => booking('host@x.com', { created: 5, createdBy: key('ed.it@x.com'), ...o });
    await no(who.host, 'PUT', B, next({ rev: 1 }));
    await no(who.host, 'PUT', B, next({ rev: 3 }));
    await no(who.host, 'PUT', B, next({ rev: 2, created: 6 }));
    await yes(who.host, 'PUT', B, next({ rev: 2 }));
    await no(who.viewer, 'DELETE', B);
    await no(who.editor, 'DELETE', B);
    await yes(who.host, 'DELETE', B);
  });
  await t.test('settings and voucher numbers', async () => {
    await no(who.editor, 'PUT', R + 'settings', { name: 'Co' });
    await yes(who.host, 'PUT', R + 'settings', { name: 'Co' });
    await no(who.viewer, 'PUT', R + 'counter', 1001);
    await yes(who.editor, 'PUT', R + 'counter', 1001);
    await no(who.editor, 'PUT', R + 'counter', 1000);
  });
  await t.test('a removed person loses access', async () => {
    await yes(who.host, 'DELETE', M + key('ed.it@x.com'));
    await no(who.editor, 'GET', R + 'bookings');
  });
});
