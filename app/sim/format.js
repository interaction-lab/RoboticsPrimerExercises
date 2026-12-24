// Reads an exercise Markdown file.
//
// An exercise file looks like this:
//
//   ---
//   title: Drive a Square
//   time-limit: 60
//   check: return-home 0.5 4
//   slider: speed 0 0.5 0.2
//   ---
//   # Instructions in normal Markdown ...
//
//   ```map
//   ##########
//   #>       #
//   ##########
//   ```
//
//   ```python starter
//   def step(robot):
//       ...
//   ```
//
// Settings are simple "key: value" lines. Keys that may appear more than once
// (check, slider) are collected into lists.

const REPEATABLE = new Set(['check', 'slider']);

export function parseExercise(text) {
  text = text.replace(/\r\n?/g, '\n');
  const settings = { check: [], slider: [] };
  let body = text;
  const fm = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (fm) {
    body = text.slice(fm[0].length);
    for (const raw of fm[1].split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const i = line.indexOf(':');
      if (i < 0) continue;
      const key = line.slice(0, i).trim().toLowerCase();
      const value = line.slice(i + 1).trim();
      if (REPEATABLE.has(key)) settings[key].push(value);
      else settings[key] = value;
    }
  }

  // Pull out the special fenced blocks: map, starter code, graph.
  let map = null, starter = null, graph = null;
  const instructions = body.replace(/^```([^\n]*)\n([\s\S]*?)\n```[ \t]*$/gm, (whole, info, content) => {
    const tag = info.trim().toLowerCase();
    if (tag === 'map') { map = content; return ''; }
    if (tag === 'graph') { graph = content; return ''; }
    if (/^(py|python)\s+starter$/.test(tag)) { starter = content; return ''; }
    return whole;
  });

  return {
    settings,
    title: settings.title || (/^#\s+(.+)$/m.exec(body) || [])[1] || 'Exercise',
    instructions: instructions.replace(/\n{3,}/g, '\n\n').trim(),
    map,
    graph,
    starter: starter ?? 'def step(robot):\n    pass  # your code here\n',
    hasStarter: starter !== null,
    hasMap: map !== null,
    checks: settings.check.map(parseCheck),
    sliders: settings.slider.map(parseSlider),
  };
}

export function parseCheck(line) {
  const parts = line.split(/\s+/).filter(Boolean);
  return { name: parts[0], args: parts.slice(1) };
}

export function parseSlider(line) {
  // slider: name min max default [step]
  const [name, min, max, value, step] = line.split(/\s+/);
  const lo = Number(min ?? 0), hi = Number(max ?? 1);
  return {
    name,
    min: lo,
    max: hi,
    value: Number(value ?? lo),
    step: step !== undefined ? Number(step) : (hi - lo) / 100,
  };
}

/** Helpers to read typed settings with defaults. */
export function num(settings, key, dflt) {
  const v = settings[key];
  if (v === undefined || v === '') return dflt;
  const n = Number(v);
  return Number.isFinite(n) ? n : dflt;
}

export function list(settings, key) {
  const v = settings[key];
  if (!v) return null;
  return v.split(/[\s,]+/).filter(Boolean).map((s) => s.toLowerCase());
}

/** Parse a topological graph block: lines like "A - B" or "A - B - C". */
export function parseGraph(text) {
  const g = {};
  if (!text) return g;
  for (const raw of text.split('\n')) {
    const names = raw.split('-').map((s) => s.trim()).filter(Boolean);
    for (const n of names) g[n] = g[n] || [];
    for (let i = 0; i + 1 < names.length; i++) {
      const a = names[i], b = names[i + 1];
      if (!g[a].includes(b)) g[a].push(b);
      if (!g[b].includes(a)) g[b].push(a);
    }
  }
  return g;
}

/** Parse the catalog (exercises/catalog.md) into chapters with exercise links. */
export function parseCatalog(text) {
  const chapters = [];
  let intro = [];
  let title = '', subtitle = [], footer = null; // the top and bottom of the home page
  let cur = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (footer) footer.push(line);
    else if (cur && /^---+$/.test(line)) footer = []; // everything after a --- line
    else if ((m = /^##\s+(.+)$/.exec(line))) {
      cur = { title: m[1].trim(), text: [], exercises: [] };
      chapters.push(cur);
    } else if ((m = /^\s*[-*]\s+\[([^\]]+)\]\(([^)]+)\)\s*(.*)$/.exec(line)) && cur) {
      cur.exercises.push({ title: m[1], path: m[2], note: m[3].replace(/^[—–-]\s*/, '') });
    } else if (cur) {
      if (line.trim()) cur.text.push(line.trim());
    } else if ((m = /^#\s+(.+)$/.exec(line))) title = m[1].trim();
    else if ((m = /^>\s?(.*)$/.exec(line))) subtitle.push(m[1]);
    else intro.push(line);
  }
  return { title, subtitle: subtitle.join(' ').trim(), footer: (footer || []).join('\n').trim(), intro: intro.join('\n').trim(), chapters };
}
