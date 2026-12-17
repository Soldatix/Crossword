import { copyFile, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

await mkdir(dist, { recursive: true });

const runtime = path.join(dist, 'runtime-v1.1.1-r1');
await mkdir(runtime, { recursive: true });
for (const file of ['app-core.js', 'library.js', 'replay.js', 'flags.js']) {
  await copyFile(path.join(root, file), path.join(runtime, file));
}

await cp(path.join(root, 'puzzles'), path.join(dist, 'puzzles'), {
  recursive: true,
  force: true
});

console.log('Copied Crossword runtime scripts and puzzle library into dist/.');
