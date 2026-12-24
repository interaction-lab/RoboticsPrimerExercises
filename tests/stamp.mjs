#!/usr/bin/env node
// Run this after changing any file in app/:   node tests/stamp.mjs
//
// Browsers keep copies of scripts, and after an update could mix old and new
// ones, which breaks the simulator. So every script address ends in a version,
// such as "./world.js?v=1a2b3c4d", calculated from the contents of app/.
// This puts the current version everywhere. (Exercises don't need it.)

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['app', 'app/sim', 'app/python'].flatMap((d) => readdirSync(join(root, d)).sort().map((f) => `${d}/${f}`)).filter((f) => /\.(js|mjs|wasm|css)$/.test(f));
const OURS = (f) => f.endsWith('.js'); // not the MicroPython files
const pages = ['index.html', 'exercise.html'];
// './x.js' and "app/x.css", with or without a version
const LINK = /(['"])((?:\.{1,2}\/|app\/)[\w./-]+\.(?:js|mjs|wasm|css))(?:\?v=\w*)?\1/g;
const setVersion = (text, v) => text.replace(LINK, (_, q, path) => `${q}${path}${v ? '?v=' + v : ''}${q}`);

/** Returns the files whose version is out of date; with write, corrects them. */
export function stamp(write) {
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(OURS(f) ? setVersion(readFileSync(join(root, f), 'utf8'), '') : readFileSync(join(root, f)));
  const version = hash.digest('hex').slice(0, 8);
  const changed = [];
  for (const f of [...files.filter(OURS), ...pages]) {
    const old = readFileSync(join(root, f), 'utf8'), now = setVersion(old, version);
    if (old === now) continue;
    changed.push(f);
    if (write) writeFileSync(join(root, f), now);
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changed = stamp(true);
  console.log(changed.length ? `Updated the version in ${changed.length} files.` : 'The version is already up to date.');
}
