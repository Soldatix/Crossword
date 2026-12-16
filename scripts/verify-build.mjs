import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const requiredFiles = [
  'index.html',
  'manifest.webmanifest',
  'privacy-choice.js',
  'privacy-choice.css',
  'version-registry.mjs',
  'version-info.mjs',
  'third-party-notices.txt',
  'puzzles/fr/library.json',
  'fonts/inter.css',
  'fonts/InterVariable.woff2',
  'fonts/OFL-Inter.txt',
  'sw.js',
  'runtime-v1.1.0-r1/app-core.js',
  'runtime-v1.1.0-r1/library.js',
  'runtime-v1.1.0-r1/replay.js',
  'runtime-v1.1.0-r1/flags.js',
  'icons/crossword-180.png',
  'icons/crossword-192.png',
  'icons/crossword-512.png',
  'puzzles/manifest.json',
  'puzzles/en/library.json',
  'puzzles/hr/library.json',
  'puzzles/de/library.json',
  'puzzles/it/library.json',
  'puzzles/es/library.json'
];

for (const rel of requiredFiles) {
  await access(path.join(dist, rel));
}

const manifest = JSON.parse(await readFile(path.join(dist, 'manifest.webmanifest'), 'utf8'));
const sizes = new Set((manifest.icons || []).map((icon) => icon.sizes));
if (!sizes.has('192x192') || !sizes.has('512x512')) {
  throw new Error('Manifest is missing required 192x192 or 512x512 icons.');
}

const index = await readFile(path.join(dist, 'index.html'), 'utf8');
if (!index.includes('manifest.webmanifest')) throw new Error('Built index is missing manifest link.');
if (!index.includes('installPanel')) throw new Error('Built index is missing install panel.');

const sw = await readFile(path.join(dist, 'sw.js'), 'utf8');
if (!sw.includes("CACHE_PREFIX = 'crossword-'")) throw new Error('Generated service worker cache prefix is missing.');
if (!sw.includes("url.pathname.startsWith('/puzzles/')")) throw new Error('Generated service worker puzzle caching is missing.');

const list = JSON.parse(sw.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/)[1]);
for (const lang of ['en','hr','de','it','es','fr']) {
  const entries = await readdir(path.join(dist,'puzzles',lang));
  for (const name of entries.filter(name => name.endsWith('.json'))) {
    if (!list.includes('/puzzles/'+lang+'/'+name)) throw new Error('Missing offline puzzle resource: '+lang+'/'+name);
  }
}
if (/\bsrc\s*=\s*["']\/?crossword-adsterra-loader\.js/i.test(index)) throw new Error('Paused ad loader referenced by HTML');
for (const name of ['app-core.js','library.js','replay.js','flags.js']) {
  if (!list.includes('/runtime-v1.1.0-r1/'+name)) throw new Error('Missing revisioned runtime '+name);
  if (list.includes('/'+name)) throw new Error('Unrevisioned runtime '+name);
}
if (!index.includes('id="libraryLoadMessage"')) throw new Error('Missing visible library load error status.');
console.log('Crossword production build verification passed.');
