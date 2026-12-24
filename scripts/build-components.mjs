// Builds components/ from src/.
// Usage: node scripts/build-components.mjs           write components/
//        node scripts/build-components.mjs --check   write nothing; fail when components/ is out of date
//
// A script that carries a stylesheet is written as two files in src/: the script and the
// stylesheet. The script asks for the stylesheet as text:
//
//   import styles from './vcard-paint.css' with { type: 'text' };
//
// A browser can't be counted on to do that, and a project that installs Gesso has no build
// step for it. So this script puts the stylesheet's text where the import was, as a constant
// of the same name, and writes the result to components/, which is what a project loads.
// Nothing else in a script is changed, and a script without a stylesheet is copied as it is.
//
// components/ is in the repository, because Gesso is installed straight from git. Never edit
// a file in it: change src/ and run this.
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'src'), to = join(root, 'components');
const check = process.argv.includes('--check');

// the one way a script asks for a stylesheet: a line of its own, the file beside it
const STYLES = /^import (\w+) from '\.\/([\w-]+\.css)' with \{ type: 'text' \};$/gm;
// the text goes into a template literal, where these three would mean something else
const literal = (text) => text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

const problems = [];
const sheets = readdirSync(from).filter((f) => f.endsWith('.css'));
const used = new Set();
const built = new Map();

for (const file of readdirSync(from).filter((f) => f.endsWith('.js')).sort()) {
  const mine = [];
  const script = readFileSync(join(from, file), 'utf8').replace(STYLES, (line, name, sheet) => {
    if (!sheets.includes(sheet)) { problems.push(`src/${file} asks for ${sheet}, which is not in src/`); return line; }
    used.add(sheet); mine.push(sheet);
    return `const ${name} = \`${literal(readFileSync(join(from, sheet), 'utf8'))}\`;`;
  });
  // a stylesheet asked for in any other way would reach the browser as an import it can't do
  if (/^\s*import\b[^;]*\.css['"]/m.test(script)) problems.push(`src/${file} imports a stylesheet in a way this build doesn't know. Write: import styles from './name.css' with { type: 'text' };`);
  const sources = [file, ...mine].map((f) => `src/${f}`);
  built.set(file, `// Generated from ${sources.join(sources.length > 2 ? ', ' : ' and ')} by scripts/build-components.mjs. Do not edit: change the source and run "npm run components".\n${script}`);
}
for (const sheet of sheets) if (!used.has(sheet)) problems.push(`src/${sheet} is used by no script`);

if (problems.length) {
  console.error(`components: not built.\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}

// what components/ has now that is not what it should have
const stale = [];
for (const [file, text] of built) {
  const path = join(to, file);
  if (!existsSync(path) || readFileSync(path, 'utf8') !== text) stale.push(file);
}
const gone = readdirSync(to).filter((f) => f.endsWith('.js') && !built.has(f));

if (check) {
  if (stale.length || gone.length) {
    console.error('components/ is not what src/ builds. Run "npm run components" and commit the result.');
    for (const file of stale) console.error(`  out of date: components/${file}`);
    for (const file of gone) console.error(`  has no source: components/${file}`);
    process.exit(1);
  }
  console.log(`components: ${built.size} scripts, all up to date`);
} else {
  for (const file of stale) writeFileSync(join(to, file), built.get(file));
  for (const file of gone) rmSync(join(to, file));
  console.log(`components: ${built.size} scripts with ${used.size} stylesheets, ${stale.length} written${gone.length ? `, ${gone.length} removed` : ''}`);
}
