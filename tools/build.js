/* Run after changing the game:  node tools/build.js
   1. writes the offline file list and version into web/sw.js
   2. makes dist/claude, if there is a claude/config.js (the copy for the Claude page)
   The Android app copies web/ by itself when it is built. */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const root = path.join(__dirname, '..'), web = path.join(root, 'web'), dist = path.join(root, 'dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(web, path.join(d, e.name)).split(path.sep).join('/')]));
const all = walk(web).filter((f) => !f.split('/').some((s) => s.startsWith('.'))).sort();
const files = all.filter((f) => f !== 'sw.js' && !/\.txt$/.test(f));

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(web, f)));
let sw = fs.readFileSync(path.join(web, 'sw.js'), 'utf8');
sw = sw.replace(/^const VERSION = .*$/m, `const VERSION = '${hash.digest('hex').slice(0, 10)}';`).replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(files)};`);
fs.writeFileSync(path.join(web, 'sw.js'), sw);

const pack = (name, skip, config) => {
  const to = path.join(dist, name);
  fs.rmSync(to, { recursive: true, force: true });
  for (const f of all.filter((q) => !skip.test(q))) {
    fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true });
    fs.copyFileSync(path.join(web, f), path.join(to, f));
  }
  const page = path.join(to, 'index.html');
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(/<!-- web only -->[\s\S]*?<!-- \/web only -->\n/, ''));
  if (config) fs.copyFileSync(path.join(root, config), path.join(to, 'js/config.js'));
};
if (fs.existsSync(path.join(root, 'claude/config.js'))) pack('claude', /^(sw\.js|manifest\.webmanifest|icons\/|vendor\/firebase)/, 'claude/config.js');
console.log(files.length + ' files,', sw.match(/VERSION = '(\w+)'/)[1]);
