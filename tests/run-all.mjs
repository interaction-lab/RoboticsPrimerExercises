#!/usr/bin/env node
// Checks every exercise listed in exercises/catalog.md:
//   1. the exercise file can be read and its map / goals are valid,
//   2. the starter code runs without crashing,
//   3. the reference solution in solutions/ passes every goal (on several random seeds).
//
// Usage:   node tests/run-all.mjs            (all exercises)
//          node tests/run-all.mjs wall       (only exercises whose path contains "wall")

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseExercise, parseCatalog, createSimulation, runToEnd, initPython } from '../app/sim/index.js';
import { API } from '../app/complete.js';
import { stamp } from './stamp.mjs';

if (Number(process.versions.node.split('.')[0]) < 20) {
  console.error(`This check needs Node.js 20 or newer (you have ${process.versions.node}). Get it from https://nodejs.org, or run "nvm use 20".`);
  process.exit(1);
}
await initPython();

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const filter = process.argv[2] || '';
const SEEDS = [1, 2, 3];

const catalog = parseCatalog(readFileSync(join(root, 'exercises/catalog.md'), 'utf8'));
const paths = [...new Set(catalog.chapters.flatMap((c) => c.exercises.map((e) => e.path)))].filter((p) => p.includes(filter));

// A solution can say which slider values it needs: "# Set the sliders to: kp=0.6 kd=0.08"
const solutionSliders = (code) => Object.fromEntries([...(code.match(/^# Set the sliders to:(.*)$/m)?.[1] ?? '').matchAll(/(\w+)=(-?[\d.]+)/g)].map((m) => [m[1], Number(m[2])]));

let failures = 0;
const listedPaths = catalog.chapters.flatMap((c) => c.exercises.map((e) => e.path));
for (const p of new Set(listedPaths.filter((x, i) => listedPaths.indexOf(x) !== i))) { console.log(`✗ ${p} is listed more than once in exercises/catalog.md`); failures++; }
const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);

for (const p of paths) {
  const file = join(root, 'exercises', p);
  const label = pad(p, 52);
  if (!existsSync(file)) { console.log(`✗ ${label} file not found`); failures++; continue; }
  const ex = parseExercise(readFileSync(file, 'utf8'));
  const sliders = Object.fromEntries(ex.sliders.map((s) => [s.name, s.value]));
  const problems = [];
  if (!ex.settings.title) problems.push('no title: line at the top of the file');
  for (const [, other] of ex.instructions.matchAll(/\[\[([^\]\s]+)\]\]/g)) if (!existsSync(join(root, 'exercises', other))) problems.push(`mentions [[${other}]], but there is no such exercise file`);

  if (!ex.hasStarter) problems.push('no ```python starter block found (is a closing ``` missing?)');
  const wk = (ex.settings.world || 'map').toLowerCase();
  if (wk === 'map' && !ex.hasMap) problems.push('no ```map block found (is a closing ``` missing?)');

  // 1 + 2: starter code
  try {
    const sim = createSimulation(ex, ex.starter, { seed: 1, sliders: { ...sliders } });
    for (let i = 0; i < 50 && !sim.done; i++) sim.controlStep();
  } catch (e) {
    problems.push(`starter code crashed: ${e.message}${e.line ? ' (line ' + e.line + ')' : ''}`);
  }

  // 3: reference solution
  const solFile = join(root, 'solutions', p.replace(/\.md$/, '.py'));
  let solNote = 'no solution file';
  if (existsSync(solFile)) {
    const code = readFileSync(solFile, 'utf8');
    const results = [];
    for (const seed of SEEDS) {
      try {
        const sim = runToEnd(createSimulation(ex, code, { seed, sliders: { ...sliders, ...solutionSliders(code) } }));
        const failed = sim.checks.report().filter((c) => c.status !== 'pass');
        results.push(failed.length ? `seed ${seed}: ` + failed.map((c) => `${c.label} [${c.detail}]`).join('; ') : null);
        if (!failed.length) solNote = `solution passes (${sim.time.toFixed(0)} s simulated)`;
      } catch (e) {
        results.push(`seed ${seed}: crashed: ${e.message}${e.line ? ' (line ' + e.line + ')' : ''}`);
      }
    }
    for (const r of results) if (r) problems.push('solution failed — ' + r);
  } else if (ex.checks.length) {
    problems.push(`has goals but no reference solution at solutions/${p.replace(/\.md$/, '.py')}`);
  } else {
    solNote = 'no goals (open-ended exercise)';
  }

  if (problems.length) {
    failures++;
    console.log(`✗ ${label}`);
    for (const pr of problems) console.log(`      ${pr}`);
  } else {
    console.log(`✓ ${label} ${solNote}`);
  }
}

// The editor's suggestions (app/complete.js) must match what Python really offers.
const mismatches = [];
if (!filter) {
  // This program prints one line per object: its path, then everything it has.
  const show = `
def show(path, thing):
    print(path, *[n for n in dir(thing) if n[0] != "_" and n not in ("count", "index")])
`;
  const world = '```map\n########\n#> > r G#\n########\n```\n';
  const real = {};
  const look = (settings, program) => {
    const ex = parseExercise(`---\ntitle: t\n${settings}\n---\n` + world);
    createSimulation(ex, show + program, { seed: 1, onLog: (l) => { const [path, ...names] = l.replace(/^\[robot \d+\] /, '').split(' '); real[path] = real[path] || names; } }).controlStep();
  };
  const listed = {};
  const collect = (path, fields) => {
    listed[path] = Object.keys(fields);
    for (const [k, [, o = {}]] of Object.entries(fields)) {
      if (o.fields) collect(`${path}.${k}`, o.fields);
      if (o.each) collect(`${path}.${k}[0]`, o.each);
    }
  };
  for (const root of ['robot', 'pendulum', 'math', 'random']) collect(root, API[root]);
  const paths = (root) => Object.keys(listed).filter((p) => p.split('.')[0] === root).map((p) => `    show("${p}", ${p})\n`).join('');
  look('', 'def step(robot):\n' + paths('robot') + paths('math') + paths('random'));
  look('world: pendulum', 'def step(pendulum):\n' + paths('pendulum'));
  for (const path in listed) {
    for (const n of listed[path]) if (!real[path].includes(n)) mismatches.push(`${path}.${n} is in app/complete.js but does not exist`);
    // math has many more functions than the short list we suggest
    if (path !== 'math') for (const n of real[path]) if (!listed[path].includes(n)) mismatches.push(`${path}.${n} is missing from app/complete.js`);
  }
  console.log(mismatches.length ? '✗ editor suggestions' : '✓ editor suggestions match the robot');
  for (const x of mismatches) console.log('      ' + x);

  // Files that are loaded ahead of time (see app/files.js).
  const list = readFileSync(join(root, 'app/files.js'), 'utf8');
  for (const d of ['', 'sim/', 'python/', 'fonts/']) for (const f of readdirSync(join(root, 'app', d))) {
    if (/\.(js|mjs|wasm|css|ttf)$/.test(f) && f !== 'index-page.js' && !list.includes(`'./${d}${f}`)) { mismatches.push(f); console.log(`✗ add './${d}${f}' to APP_FILES in app/files.js, so that it is loaded ahead of time`); }
  }

  // Script addresses carry a version so that browsers never mix old and new files.
  const stale = stamp(false);
  if (stale.length) { mismatches.push(...stale); console.log('✗ app/ has changed: run "node tests/stamp.mjs" so that browsers load the new version'); }
}

console.log(`\n${paths.length - failures} of ${paths.length} exercises OK`);
process.exit(failures || mismatches.length ? 1 : 0);
