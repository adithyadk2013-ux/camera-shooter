/* Things that the browser of an iPhone cannot read. Every other test runs in another engine, so nothing else would notice. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../web/js'), files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);

/* Its newest browser stops with "undefined is not a function" when [a, b, c, d] is read from a list that is two or more short.
   Two spare values say that the list can be that short. { 0: a, 1: b, 2: c = 0, 3: d = 0 } does the same and always works. */
const SPARE = /[([,]?\[(?=[^[\]]*[\w$]+ = [^[\],]+,(?:[^[\]]*,)? *[\w$]+ = )[^[\]]*\](?= (?:of|=) |\) =>|, )/g;
test('lists with spare values are read in the way that an iPhone can do', () => {
  assert.equal('for (const [y, rx, rz, x = 0, z = 0] of rings)'.match(SPARE).length, 1);
  assert.equal('const [y, , , x = 0, z = 0] = rings[end]'.match(SPARE).length, 1);
  for (const [f, text] of files) assert.deepEqual(text.match(SPARE) || [], [], `${f}: write { 0: a, 1: b = 0 } here`);
});

test('nothing in the game keeps an iPhone from before iOS 16.4 from reading a file', () => {
  for (const [f, text] of files) assert.ok(!/\(\?<[=!]/.test(text), `${f} looks behind in a pattern`);
});
