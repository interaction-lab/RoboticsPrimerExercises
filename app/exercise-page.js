// Wires up the exercise page: instructions, code editor, simulator, goals.

import { parseExercise, parseCatalog } from './sim/format.js?v=0b9c3c0f';
import { renderMarkdown } from './markdown.js?v=0b9c3c0f';
import { Renderer } from './render.js?v=0b9c3c0f';
import { Plot } from './plot.js?v=0b9c3c0f';
import { Autocomplete } from './complete.js?v=0b9c3c0f';
import { store, canSave } from './store.js?v=0b9c3c0f';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const exPath = params.get('ex') || '00-getting-started/hello-robot.md';
const storeKey = 'rp-py:' + exPath; // (the old JavaScript programs were under 'rp-code:')

let exercise = null;
let worker = null;
let lastAlive = 0;
let running = false;
let lastSnap = null;
let loadId = 0; // counts loads; messages from an earlier load are ignored
let readySeed; // seed of the world on screen, waiting at t = 0 for Run
let logLines = [];
const keys = {};
const sliderValues = {};

const renderer = new Renderer($('canvas'));
const plot = new Plot($('plot'));
const plotTab = document.querySelector('.tab[data-tab=plot]');

// ------------------------------------------------------------ loading
async function load() {
  let text;
  try {
    const res = await fetch('exercises/' + exPath, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
    text = await res.text();
  } catch (e) {
    $('instructions').innerHTML = `<h1>Could not load the exercise</h1><p>${String(e.message)}</p>
      <p>If you opened this file directly from your computer, start a small web server instead — see the README.</p>`;
    $('title').textContent = 'Not found';
    return;
  }
  exercise = parseExercise(text);
  document.title = `${exercise.title} · The Robotics Primer Workbook`;
  $('title').textContent = exercise.title;
  // The title: line is the heading (a # heading at the top of the text is not needed).
  $('instructions').innerHTML = renderMarkdown(await nameLinks('# ' + exercise.title + '\n\n' + exercise.instructions.replace(/^#\s.*\n*/, '')));
  if (exercise.settings.book) {
    const p = document.createElement('p');
    p.className = 'bookref';
    p.textContent = '📖 The Robotics Primer: ' + exercise.settings.book;
    $('instructions').prepend(p);
  }
  const saved = store.get(storeKey);
  setCode(saved ?? exercise.starter);
  if (!canSave) showNotSaved();
  buildSliders();
  // The Plot tab is only there if the exercise uses it, or once the code plots something.
  plotTab.hidden = !/\bplot\(|\*\*Plot\*\*|\bPlot tab/.test(exercise.starter + exercise.instructions);
  const world = (exercise.settings.world || 'map').toLowerCase();
  $('btn-poke').hidden = world !== 'pendulum';
  $('viewopts').hidden = world !== 'map';
  if (world === 'pendulum') $('complete-hint').innerHTML = 'Type <code>pendulum.</code> to see what you can use.';
  $('complete-hint').hidden = world === 'kmeans';
  $('keyhint').hidden = !/keys|keyboard/.test(exercise.starter + (exercise.settings.mover || ''));
  // Real time is slow to watch, so start at 2x, except where people react live.
  $('speed').value = world === 'pendulum' || !$('keyhint').hidden ? '1' : '2';
  setupLights();
  startWorker();
  sendLoad(params.get('autorun') === '1');
  loadNav();
}

// With "add-lights: true", clicking the map adds or removes a light.
function setupLights() {
  if (exercise.settings['add-lights'] !== 'true' || !exercise.map) return;
  const original = exercise.map;
  const canvas = $('canvas');
  const setMap = (map) => {
    exercise.map = map;
    $('btn-lights').hidden = map === original;
    codeChanged = false;
    sendLoad(false); // back to the start, with the new map
  };
  $('lighthint').hidden = false;
  $('btn-lights').onclick = () => setMap(original);
  canvas.classList.add('clickable');
  canvas.addEventListener('click', (e) => {
    if (!renderer.toWorld || !renderer.info || renderer.view !== 'map') return;
    const box = canvas.getBoundingClientRect();
    const k = canvas.width / box.width;
    const p = renderer.toWorld((e.clientX - box.left) * k, (e.clientY - box.top) * k);
    const rows = exercise.map.split('\n');
    const size = renderer.info.height / rows.length;
    const row = Math.floor((renderer.info.height - p.y) / size), col = Math.floor(p.x / size);
    const old = rows[row]?.[col];
    if (old !== ' ' && old !== 'L') return; // a wall or the robot
    if (old === 'L' && exercise.map.split('L').length === 2) return; // keep at least one light
    rows[row] = rows[row].slice(0, col) + (old === 'L' ? ' ' : 'L') + rows[row].slice(col + 1);
    setMap(rows.join('\n'));
  });
}

// [[folder/file.md]] becomes a link that shows the current title of that exercise.
async function nameLinks(text) {
  const names = {};
  await Promise.all([...new Set([...text.matchAll(/\[\[([^\]\s]+)\]\]/g)].map((m) => m[1]))].map(async (p) => {
    try {
      const res = await fetch('exercises/' + p, { cache: 'no-cache' });
      if (res.ok) names[p] = parseExercise(await res.text()).title;
    } catch { /* show the file name instead */ }
  }));
  return text.replace(/\[\[([^\]\s]+)\]\]/g, (_, p) => `[${names[p] || p}](exercise.html?ex=${encodeURIComponent(p)})`);
}

function showNotSaved() {
  $('save-hint').textContent = 'Your browser is not letting this page save your code, so it will be lost when you leave or reload. Use Download to keep a copy.';
  $('save-hint').classList.add('not-saved');
}

async function loadNav() {
  try {
    const cat = parseCatalog(await (await fetch('exercises/catalog.md', { cache: 'no-cache' })).text());
    const all = [];
    for (const ch of cat.chapters) for (const e of ch.exercises) if (!all.includes(e.path)) all.push(e.path);
    const i = all.indexOf(exPath);
    // The chapter name comes from the home page, without "(Chapters 5-6)".
    const chapter = cat.chapters.find((ch) => ch.exercises.some((e) => e.path === exPath));
    $('chapter').textContent = chapter ? chapter.title.replace(/\s*\(chap.*\)$/i, '') + ' ·' : '';
    const link = (el, p) => { if (p) el.href = 'exercise.html?ex=' + encodeURIComponent(p); else el.style.visibility = 'hidden'; };
    link($('prev'), i > 0 ? all[i - 1] : null);
    link($('next'), i >= 0 && i < all.length - 1 ? all[i + 1] : null);
  } catch {
    $('prev').style.visibility = $('next').style.visibility = 'hidden';
  }
}

// ------------------------------------------------------------ worker
function startWorker() {
  if (worker) worker.terminate();
  worker = new Worker(new URL('./sim/worker.js?v=0b9c3c0f', import.meta.url), { type: 'module' });
  lastAlive = performance.now();
  worker.onmessage = (ev) => onWorkerMessage(ev.data);
  worker.onerror = (ev) => showError({ message: 'The simulator failed to start: ' + (ev.message || 'unknown error') + '. Please use an up-to-date Chrome, Edge, Firefox or Safari.' });
  worker.postMessage({ type: 'speed', speed: speedValue() });
  worker.postMessage({ type: 'keys', keys });
}

function sendLoad(autostart) {
  clearError();
  logLines = [];
  $('console').textContent = '';
  $('log-count').textContent = '';
  plot.clear();
  plot.draw();
  hideEnd();
  const seed = params.has('seed') ? Number(params.get('seed')) : (autostart ? readySeed : undefined);
  readySeed = undefined;
  lastSnap = null;
  worker.postMessage({ type: 'load', loadId: ++loadId, exercise, code: getCode(), sliders: { ...sliderValues }, autostart, seed });
  setRunning(autostart);
}

function onWorkerMessage(m) {
  lastAlive = performance.now();
  if (m.loadId !== loadId && !(m.type === 'error' && m.loadId === 0)) return;
  switch (m.type) {
    case 'static':
      renderer.setStatic(m.info);
      if (!running) readySeed = m.seed; // Run then starts from exactly what is shown
      break;
    case 'frame':
      lastSnap = m.snap;
      renderer.update(m.snap, m.speed);
      if (m.snap.logs.length) appendLogs(m.snap.logs);
      if (m.snap.plots.length) { plot.add(m.snap.plots); plotTab.hidden = false; }
      updatePanels(m.snap);
      if (running && !m.running) setRunning(false);
      break;
    case 'error':
      showError(m);
      setRunning(false);
      break;
  }
}

// Detect code that never finishes (for example a while-loop that never ends).
setInterval(() => {
  if (running && performance.now() - lastAlive > 3000) {
    startWorker();
    showError({ message: 'Your code took too long and was stopped. Is there a loop that never ends? Remember: step() is called again and again, so it should finish quickly — use "if" instead of "while" to wait for something.' });
    setRunning(false);
  }
}, 500);

// ------------------------------------------------------------ drawing loop
function frame() {
  renderer.draw();
  if (!$('tab-plot').hidden) plot.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The message on top of the map when a run ends. Click it to hide it.
let endShown = false;
function hideEnd() { endShown = false; $('banner').hidden = true; }
function showEnd(s) {
  endShown = true;
  const b = $('banner'), won = s.checks.length > 0 && s.status === 'success';
  b.className = 'banner ' + (won ? 'good' : 'bad');
  b.innerHTML = won ? '<span class="party" aria-hidden="true">🎉</span><span class="party-text">You completed all the goals!</span>'
    : !s.checks.length ? 'The run has ended. Change something and press Run to try again.'
    : 'Almost! The run has ended, but not all the goals have been completed.<br>Update your code and try again!';
  b.hidden = false;
}
$('banner').onclick = () => { $('banner').hidden = true; };
$('banner').onanimationend = (e) => { if (e.animationName === 'party-over') $('banner').hidden = true; };

function updatePanels(s) {
  $('time').textContent = `t = ${s.time.toFixed(1)} s`;
  // goals
  const icons = { pending: '○', ok: '✓', pass: '✔', fail: '✘' };
  $('goals').innerHTML = s.checks.map((c) => `<li class="goal ${c.status}"><span class="icon">${icons[c.status]}</span><span><span class="label">${escapeHtml(c.label)}</span>${c.detail ? `<span class="detail">${escapeHtml(c.detail)}</span>` : ''}</span></li>`).join('') || '<li class="goal">This exercise has no automatic goals — experiment and answer the questions.</li>';
  // Completed (green on the home page): all goals met. Without goals: a finished
  // run, or one minute of it, because some of these runs last 15 minutes.
  const completed = s.checks.length ? s.done && s.status === 'success' : s.done || s.time >= 60;
  if (completed) store.set('rp-done:' + exPath, '1');
  if (!s.done) hideEnd();
  else if (!endShown) showEnd(s);
  if (!$('tab-sensors').hidden) $('sensors').textContent = s.sensors ? formatSensors(s.sensors) : '—';
  if (!$('tab-stats').hidden) $('stats').innerHTML = Object.entries(s.metrics || {}).map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(String(v))}</td></tr>`).join('');
}

function formatSensors(o) {
  const lines = [];
  // Show everything the way Python writes it.
  const py = (k) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
  const fmt = (v) => (v === true ? 'True' : v === false ? 'False' : v === null ? 'None' : typeof v === 'number' ? (Number.isInteger(v) ? v : +v.toFixed(3)) : v);
  for (const [name, v] of Object.entries(o)) {
    const k = py(name);
    if (Array.isArray(v)) {
      lines.push(`robot.${k}:`);
      if (!v.length) lines.push('   (nothing)');
      for (const it of v) lines.push('   ' + Object.entries(it).map(([a, b]) => `${a}: ${fmt(b)}`).join(', '));
    } else if (v && typeof v === 'object') {
      lines.push(`robot.${k}:`);
      for (const [a, b] of Object.entries(v)) lines.push(`   ${py(a).padEnd(11)} ${fmt(b)}`);
    } else lines.push(`robot.${k}: ${fmt(v)}`);
  }
  return lines.join('\n');
}

function appendLogs(lines) {
  logLines.push(...lines);
  if (logLines.length > 500) logLines = logLines.slice(-500);
  const el = $('console');
  el.textContent = logLines.join('\n');
  el.scrollTop = el.scrollHeight;
  $('log-count').textContent = `(${logLines.length})`;
}

// ------------------------------------------------------------ instructions / code tabs
const wide = window.matchMedia('(min-width: 1301px)'); // room for side by side
let view = store.get('rp-view') === 'split' ? 'split' : 'instructions';
let hasRun = false;

function applyView() {
  const v = view === 'split' && !wide.matches ? 'instructions' : view;
  $('work').dataset.view = v;
  for (const b of document.querySelectorAll('.viewtab')) {
    b.classList.toggle('active', b.dataset.view === v);
    b.setAttribute('aria-pressed', b.dataset.view === v);
  }
  $('gutter').scrollTop = $('code').scrollTop;
}
function setView(v) { view = v; applyView(); }
for (const b of document.querySelectorAll('.viewtab')) {
  b.onclick = () => { store.set('rp-view', b.dataset.view === 'split' ? 'split' : 'tabs'); setView(b.dataset.view); };
}
wide.addEventListener('change', applyView);
applyView();

// ------------------------------------------------------------ cheat sheet panel
const CHEAT = '00-getting-started/cheat-sheet.md';
let cheatLoaded = false;
$('btn-cheat').hidden = exPath === CHEAT; // that page already shows it

// Keep only the sections that apply to this kind of exercise.
function cheatText(text) {
  const world = ((exercise && exercise.settings.world) || 'map').toLowerCase();
  const [, ...sections] = parseExercise(text).instructions.split(/^(?=## )/m);
  const only = { pendulum: /^## Pendulum/, kmeans: /^## k-means/ };
  const special = (s) => Object.values(only).some((re) => re.test(s));
  const keep = sections.filter((s) => (only[world] ? only[world].test(s) : !special(s)));
  return (keep.length ? keep : sections).join('');
}

async function openCheat() {
  $('cheat').hidden = false;
  $('btn-cheat').setAttribute('aria-expanded', 'true');
  $('cheat-body').focus();
  if (cheatLoaded) return;
  try {
    const res = await fetch('exercises/' + CHEAT, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
    $('cheat-body').innerHTML = renderMarkdown(cheatText(await res.text()));
    cheatLoaded = true;
  } catch (e) {
    $('cheat-body').textContent = 'Could not load the cheat sheet: ' + e.message;
  }
}
function closeCheat() {
  $('cheat').hidden = true;
  $('btn-cheat').setAttribute('aria-expanded', 'false');
  $('btn-cheat').focus();
}
$('btn-cheat').onclick = () => ($('cheat').hidden ? openCheat() : closeCheat());
$('cheat-close').onclick = closeCheat;
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('cheat').hidden) closeCheat(); });

// ------------------------------------------------------------ controls
function setRunning(r) {
  running = r;
  $('btn-pause').disabled = !r;
  $('btn-run').textContent = r ? '⟲ Restart' : (lastSnap && !lastSnap.done && lastSnap.time > 0 ? '▶ Resume' : '▶ Run');
}

$('btn-run').onclick = () => {
  hasRun = true;
  if (running) { // Restart: back to the start, waiting for Run
    codeChanged = false;
    sendLoad(false);
    return;
  }
  if (!running && lastSnap && !lastSnap.done && lastSnap.time > 0 && $('btn-run').textContent.includes('Resume') && !codeChanged) {
    worker.postMessage({ type: 'run' });
    setRunning(true);
    $('canvas').focus();
    return;
  }
  runFromStart();
  $('canvas').focus();
};
function runFromStart() {
  hasRun = true;
  codeChanged = false;
  sendLoad(true);
}
$('btn-pause').onclick = () => { worker.postMessage({ type: 'pause' }); setRunning(false); };
$('btn-step').onclick = () => {
  hasRun = true;
  if (!lastSnap || lastSnap.done || codeChanged) { codeChanged = false; sendLoad(false); }
  readySeed = undefined;
  worker.postMessage({ type: 'step' });
};
$('btn-poke').onclick = () => worker.postMessage({ type: 'poke' });
$('speed').onchange = () => worker.postMessage({ type: 'speed', speed: speedValue() });
function speedValue() { return Number($('speed').value); }

$('opt-rays').onchange = (e) => (renderer.showRays = e.target.checked);
$('opt-trail').onchange = (e) => (renderer.showTrail = e.target.checked);
$('opt-eye').onchange = (e) => (renderer.view = e.target.checked ? 'robot' : 'map');

for (const t of document.querySelectorAll('.tab')) {
  t.onclick = () => {
    for (const o of document.querySelectorAll('.tab')) o.classList.toggle('active', o === t);
    for (const p of document.querySelectorAll('.tabpanel')) p.hidden = p.id !== 'tab-' + t.dataset.tab;
    if (t.dataset.tab === 'plot') { plot.dirty = true; $('plot-hint').hidden = !plot.empty; }
    if (lastSnap) updatePanels(lastSnap);
  };
}

function buildSliders() {
  const box = $('sliders');
  box.innerHTML = '';
  for (const s of exercise.sliders) {
    sliderValues[s.name] = s.value;
    const row = document.createElement('label');
    row.className = 'slider';
    row.innerHTML = `<code>sliders.${escapeHtml(s.name)}</code><input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}"><output>${s.value}</output>`;
    const input = row.querySelector('input'), out = row.querySelector('output');
    input.oninput = () => {
      sliderValues[s.name] = Number(input.value);
      out.textContent = input.value;
      worker.postMessage({ type: 'sliders', values: { [s.name]: Number(input.value) } });
    };
    box.appendChild(row);
  }
}

// ------------------------------------------------------------ keyboard driving
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'space', w: 'w', a: 'a', s: 's', d: 'd' };
function keyHandler(down) {
  return (e) => {
    const t = e.target;
    if (down && t && t.closest && t.closest('#cheat')) return; // arrow keys scroll the cheat sheet
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.tagName === 'SELECT')) return;
    const k = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase && e.key.toLowerCase()];
    if (!k) return;
    e.preventDefault();
    if (!!keys[k] === down) return;
    if (down) keys[k] = true; else delete keys[k];
    worker && worker.postMessage({ type: 'keys', keys });
  };
}
window.addEventListener('keydown', keyHandler(true));
window.addEventListener('keyup', keyHandler(false));
window.addEventListener('blur', () => { for (const k in keys) delete keys[k]; worker && worker.postMessage({ type: 'keys', keys }); });

// ------------------------------------------------------------ editor
const code = $('code');
let codeChanged = false;
function getCode() { return code.value; }
function setCode(v) { code.value = v; updateGutter(); }
function updateGutter(errLine) {
  const n = code.value.split('\n').length;
  let s = '';
  for (let i = 1; i <= n; i++) s += (i === errLine ? '▶' : '') + i + '\n';
  $('gutter').textContent = s;
  $('gutter').scrollTop = code.scrollTop;
}
code.addEventListener('input', () => {
  if (!store.set(storeKey, code.value)) showNotSaved();
  codeChanged = true;
  updateGutter();
});
new Autocomplete(code, () => exercise, insertText); // before the key handler below
code.addEventListener('scroll', () => ($('gutter').scrollTop = code.scrollTop));
code.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runFromStart();
    if (!$('keyhint').hidden) $('canvas').focus({ preventScroll: true }); // so the arrow keys drive the robot
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    const many = code.value.slice(code.selectionStart, code.selectionEnd).includes('\n');
    if (e.shiftKey || many) shiftLines(e.shiftKey ? -1 : 1);
    else insertText(' '.repeat(TAB - (column() % TAB)));
  } else if (e.key === 'Backspace' && code.selectionStart === code.selectionEnd && column() && !lineStart().trim() && !e.altKey && !e.metaKey && !e.ctrlKey) {
    // In the spaces at the start of a line, go back one whole level.
    e.preventDefault();
    const end = code.selectionStart;
    code.setSelectionRange(end - ((column() - 1) % TAB) - 1, end);
    insertText('');
  } else if (e.key === 'Enter') {
    // Keep the same indentation: one level more after a colon, one less after "return".
    const line = lineStart().replace(/#.*$/, '').trimEnd();
    let indent = /^[ \t]*/.exec(lineStart())[0].length;
    if (/[:{(\[]$/.test(line)) indent += TAB;
    else if (/^\s*(return|break|continue|pass)\b/.test(line)) indent = Math.max(0, indent - TAB);
    e.preventDefault();
    insertText('\n' + ' '.repeat(indent));
  }
});
const TAB = 4;
/** The text of the current line, up to the cursor. */
function lineStart() { return code.value.slice(0, code.selectionStart).split('\n').pop(); }
function column() { return lineStart().length; }
/** Move all selected lines one level right (1) or left (-1). */
function shiftLines(dir) {
  const a = code.value.lastIndexOf('\n', code.selectionStart - 1) + 1;
  const start = code.selectionStart, b = code.selectionEnd;
  if (start === b && dir < 0) { // one line: take spaces away, keep the cursor in place
    const n = /^ {0,4}/.exec(code.value.slice(a))[0].length;
    code.setRangeText('', a, a + n, 'preserve');
    code.dispatchEvent(new Event('input'));
    return;
  }
  const old = code.value.slice(a, b);
  const text = old.split('\n').map((l) => (dir > 0 ? (l ? ' '.repeat(TAB) + l : l) : l.replace(/^ {1,4}/, ''))).join('\n');
  code.setRangeText(text, a, b, 'select');
  code.dispatchEvent(new Event('input'));
}
function insertText(t) {
  const a = code.selectionStart, b = code.selectionEnd;
  code.setRangeText(t, a, b, 'end');
  code.dispatchEvent(new Event('input'));
}

let restoreArmed = false;
$('btn-restore').onclick = () => {
  if (!restoreArmed) {
    restoreArmed = true;
    $('btn-restore').textContent = 'Click again to confirm';
    setTimeout(() => { restoreArmed = false; $('btn-restore').textContent = 'Restore starter code'; }, 3000);
    return;
  }
  restoreArmed = false;
  $('btn-restore').textContent = 'Restore starter code';
  setCode(exercise.starter);
  store.remove(storeKey);
  codeChanged = true;
};
$('btn-download').onclick = () => {
  const blob = new Blob([getCode()], { type: 'text/x-python' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = exPath.split('/').pop().replace(/\.md$/, '') + '.py';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ------------------------------------------------------------ errors
function showError(m) {
  // Don't leave the message hidden behind the instructions.
  if (hasRun && $('work').dataset.view === 'instructions') setView('code');
  const el = $('error');
  el.hidden = false;
  el.textContent = (m.line ? `Line ${m.line}: ` : '') + m.message;
  updateGutter(m.line || undefined);
  if (m.stack) console.error(m.stack);
}
function clearError() { $('error').hidden = true; updateGutter(); }

function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

load();
