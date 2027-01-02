/* Two files must never give the same name to two different things: the later one would wipe out the earlier one without a word. Run with: node --test test/names.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), WEB = path.join(__dirname, '../web');
globalThis.window = globalThis;
/* What another file may fill in on purpose. */
const HOOKS = ['Game.worth', 'Game.paceOf', 'Game.bigOf', 'Game.fullOf'];

test('a file that replaces a rule of an earlier file still uses the old one', () => {
  const list = [...fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').matchAll(/<script[^>]*src="(js\/[^"]+)"/g)].map((m) => m[1]), rules = list.slice(list.indexOf('js/data.js'), list.indexOf('js/shapes.js')), bad = [];
  assert.ok(rules.length > 30); let wraps = 0;
  const all = () => { const out = new Map(); for (const [k, v] of Object.entries(globalThis.CS || {})) if (typeof v === 'function' && v.prototype) for (const n of Object.getOwnPropertyNames(v.prototype)) { const d = Object.getOwnPropertyDescriptor(v.prototype, n); if (n !== 'constructor') out.set(k + '.' + n, d.value || d.get); } return out; };
  for (const f of rules) {
    const before = all(), src = fs.readFileSync(path.join(WEB, f), 'utf8'); require(path.join(WEB, f));
    for (const [k, v] of all()) if (before.has(k) && before.get(k) !== v) { wraps++; const n = k.split('.')[1]; if (!HOOKS.includes(k) && !new RegExp(`\\b${n}\\.call\\(|old\\.${n}\\b|'${n}'.*\\bwas\\.call\\(`).test(src)) bad.push(`${f} wipes out ${k}`); }
  }
  assert.ok(wraps > 40, String(wraps)); assert.deepEqual(bad, []);
});
test('two parts of the program never listen with the same name, unless the later one passes it on', () => {
  const list = [...fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').matchAll(/<script[^>]*src="(js\/[^"]+)"/g)].map((m) => m[1]), bad = [];
  for (const [where, mark] of [['the picture', /View\.prototype/], ['the app', /\bCS\.ADDONS\b/]]) {
    const seen = new Map();
    for (const f of list) {
      const src = fs.readFileSync(path.join(WEB, f), 'utf8'), at = src.search(/\bCS\.ADDONS\b/), part = where === 'the app' ? (f === 'js/main.js' ? src : at < 0 ? '' : src.slice(at)) : f === 'js/view.js' ? src : mark.test(src) ? (at < 0 ? src : src.slice(0, at)) : '';
      for (const [, n] of part.matchAll(/^ {4}(on_\w+)\(.*\{/gm)) { if (seen.has(n) && !new RegExp(`\\b${n}\\.call\\(|old\\.${n}\\b|\\b${n}\\b[^(\\n]*\\} = `).test(src)) bad.push(`${where}: ${n} in ${seen.get(n)} and ${f}`); seen.set(n, f); }
    }
    assert.ok(seen.size > 30, where);
  }
  assert.deepEqual(bad, []);
});
