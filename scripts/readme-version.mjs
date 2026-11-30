// Puts the version from package.json in the README, where "Updating" names the tag to bump to.
// Usage: node scripts/readme-version.mjs
//
// `npm run version-packages` runs it right after `changeset version` has set the next version,
// so the "Version Packages" pull request carries the README with it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const file = join(root, 'README.md');
const readme = readFileSync(file, 'utf8');
// only this sentence: the install example higher up names v1.2.0 on purpose
const sentence = /(Bump the tag in the project's `package\.json` \(`github:artvandervennet\/gesso#v)\d+\.\d+\.\d+/;
if (!sentence.test(readme)) throw new Error('README.md no longer has the sentence under "Updating" that names the tag.');
writeFileSync(file, readme.replace(sentence, `$1${version}`));
console.log(`README.md names v${version}`);
