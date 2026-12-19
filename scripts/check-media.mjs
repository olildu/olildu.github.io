// Fails the build if any page references a file under public/media that doesn't exist.
import { readFileSync, existsSync, statSync } from 'node:fs';

const cases = readFileSync('src/data/cases.js', 'utf8');
const site = readFileSync('src/data/site.js', 'utf8');

const wanted = new Set();
for (const [, folder, file] of cases.matchAll(/m\('([^']+)',\s*'([^']+)'\)/g)) wanted.add(`${folder}/${file}`);
for (const [, folder] of site.matchAll(/media:\s*'([^']+)'/g)) {
  wanted.add(`${folder}/loop.mp4`);
  wanted.add(`${folder}/poster.jpg`);
}

const missing = [...wanted].filter((p) => !existsSync(`public/media/${p}`));
const MAX_MB = 12;
const tooBig = [...wanted].filter((p) => existsSync(`public/media/${p}`) && statSync(`public/media/${p}`).size > MAX_MB * 1024 * 1024);

if (missing.length || tooBig.length) {
  if (missing.length) console.error('Missing media:\n  ' + missing.join('\n  '));
  if (tooBig.length) console.error(`Media over ${MAX_MB} MB:\n  ` + tooBig.join('\n  '));
  process.exit(1);
}
console.log(`media ok: ${wanted.size} files`);
