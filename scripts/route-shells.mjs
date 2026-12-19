// GitHub Pages only serves real files, so deep links like /work/linkup would come back
// as 404 (rendered by the 404.html fallback). Write an index.html for every route,
// each with its own title and description, so they return 200 and preview properly.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const html = readFileSync('dist/index.html', 'utf8');
const site = readFileSync('src/data/site.js', 'utf8');
const ORIGIN = 'https://olildu.github.io';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page({ path, title, description }) {
  const url = `${ORIGIN}${path}`;
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`);
  for (const key of ['description', 'og:description', 'twitter:description']) {
    out = out.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), `$1${esc(description)}`);
  }
  for (const key of ['og:title', 'twitter:title']) {
    out = out.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), `$1${esc(title)}`);
  }
  for (const key of ['og:url', 'twitter:url']) {
    out = out.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), `$1${url}`);
  }
  mkdirSync(`dist${path}`, { recursive: true });
  writeFileSync(`dist${path}/index.html`, out);
}

// Each project: slug, name and desc, read from the PROJECTS entries in site.js.
const projects = [...site.matchAll(/slug: '([^']+)',\s*name: '([^']+)'[\s\S]*?desc: '((?:[^'\\]|\\.)*)'/g)];
for (const [, slug, name, desc] of projects) {
  page({ path: `/work/${slug}`, title: `${name} · Ebin Santhosh`, description: desc.replace(/\\'/g, "'") });
}
page({ path: '/archive', title: 'Archive · Ebin Santhosh', description: 'Smaller and older projects by Ebin Santhosh.' });
copyFileSync('dist/index.html', 'dist/404.html');
console.log(`route shells: ${projects.length} projects + archive`);
