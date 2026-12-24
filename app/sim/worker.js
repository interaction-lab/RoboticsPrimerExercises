// Runs the simulation in a background thread so that a mistake in student
// code (like an endless loop) cannot freeze the page.
import { createSimulation, StudentError, initPython, pythonNeedsReload } from './index.js?v=0b9c3c0f';

let sim = null;
let ex = null;
let code = '';
let running = false;
let speed = 1;
let keys = {};
let sliders = {};
let logs = [];
let plots = [];
let timer = null;
let lastReal = 0;
let lastAlive = 0;
let budget = 0; // simulated seconds we still owe
let lastFrame = 0;
let unsent = false;

let loadId = 0; // which 'load' our messages belong to, so the page can ignore old ones

function post(msg) { self.postMessage({ ...msg, loadId }); }

function build(seed) {
  logs = []; plots = [];
  try {
    sim = createSimulation(ex, code, {
      seed,
      sliders,
      keys,
      onLog: (line) => { if (logs.length < 400) logs.push(line); },
      onPlot: (name, value, t) => plots.push([name, value, t]),
    });
    post({ type: 'static', info: sim.staticInfo(), seed: sim.seed });
    sendFrame(true);
    return true;
  } catch (e) {
    sim = null;
    reportError(e);
    return false;
  }
}

function reportError(e) {
  running = false;
  if (e instanceof StudentError) post({ type: 'error', message: e.message, line: e.line, kind: e.kind });
  else post({ type: 'error', message: (e && e.message) || String(e), line: null, kind: 'internal', stack: e && e.stack });
}

function sendFrame(full) {
  if (!sim) return;
  const snap = sim.snapshot(full);
  snap.logs = logs; snap.plots = plots;
  logs = []; plots = [];
  lastFrame = performance.now();
  post({ type: 'frame', snap, running, speed });
}

function tick() {
  const now = performance.now();
  if (now - lastAlive > 200) { lastAlive = now; post({ type: 'alive' }); }
  if (!sim || !running) return;
  const realDt = Math.min(0.1, (now - lastReal) / 1000);
  lastReal = now;
  const before = sim.time;
  try {
    budget += realDt * speed;
    const until = performance.now() + 40;
    // A step is 0.1 s for robots but 0.02 s for the pendulum, so ask the sim.
    while (budget > 0 && !sim.done && performance.now() < until) {
      const t = sim.time;
      sim.controlStep();
      budget -= sim.time - t;
    }
    // A slow computer that can't keep up runs slower, without a growing backlog.
    budget = Math.min(budget, 0.1 * speed);
  } catch (e) {
    sendFrame(false);
    reportError(e);
    return;
  }
  if (sim.done) running = false;
  if (sim.time !== before) unsent = true;
  // Only send something new, and no faster than a screen can show it.
  if (sim.done || (unsent && performance.now() - lastFrame >= 15)) { unsent = false; sendFrame(false); }
}

// Messages are handled in order, once Python has loaded.
let queue = Promise.resolve();
self.onmessage = (ev) => {
  queue = queue.then(async () => {
    if (pythonNeedsReload()) await initPython();
    handle(ev.data);
  }).catch((e) => post({ type: 'error', message: 'Python could not be loaded: ' + e.message + '. Check your internet connection and reload the page.', line: null }));
};

function handle(m) {
  switch (m.type) {
    case 'load':
      ex = m.exercise; code = m.code; sliders = m.sliders || {};
      loadId = m.loadId;
      running = !!m.autostart;
      lastReal = performance.now(); budget = 0;
      if (!build(m.seed)) running = false;
      break;
    case 'run':
      if (!sim) return;
      running = true; lastReal = performance.now(); budget = 0;
      break;
    case 'pause': running = false; sendFrame(false); break;
    case 'step':
      if (!sim || sim.done) return;
      try { sim.controlStep(); } catch (e) { reportError(e); }
      sendFrame(false);
      break;
    case 'speed': speed = m.speed; break;
    case 'keys': for (const k in keys) delete keys[k]; Object.assign(keys, m.keys); break;
    case 'sliders': Object.assign(sliders, m.values); break;
    case 'poke': if (sim && sim.poke) sim.poke(); break;
  }
}

timer = setInterval(tick, 8);
