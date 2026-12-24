// Loading files: the exercises, and everything an exercise page needs, which is
// fetched in the background ahead of time so that exercises open at once.

// On your own computer always look for a newer file, so that edits show up.
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const reloaded = performance.getEntriesByType('navigation')[0]?.type === 'reload';

// Small web servers drop requests when many files are asked for at once.
export const AT_ONCE = LOCAL ? 4 : 20;

/**
 * Text of a file in exercises/. Uses the copy that was loaded ahead of time (at
 * most 10 minutes old on GitHub Pages), unless the page is reloaded or `check` is set.
 */
export async function exerciseFile(path, check = false) {
  const res = await fetch('exercises/' + path, { cache: check || LOCAL || reloaded ? 'no-cache' : 'default' });
  if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
  return res.text();
}

export const exercisePage = (path) => 'exercise.html?ex=' + encodeURIComponent(path);

/** Do something for every item, a few at a time. */
export async function eachOf(items, fn) {
  const rest = [...items];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (rest.length) await fn(rest.shift()); }));
}

// Every file an exercise page uses. (tests/run-all.mjs reports it if one is missing.)
export const APP_FILES = [
  './exercise-page.js?v=79d76439', './files.js?v=79d76439', './markdown.js?v=79d76439', './render.js?v=79d76439', './plot.js?v=79d76439', './complete.js?v=79d76439', './store.js?v=79d76439',
  './sim/worker.js?v=79d76439', './sim/index.js?v=79d76439', './sim/python.js?v=79d76439', './python/micropython.mjs?v=79d76439', './python/micropython.wasm?v=79d76439',
  './sim/robot-sim.js?v=79d76439', './sim/world.js?v=79d76439', './sim/checks.js?v=79d76439', './sim/format.js?v=79d76439', './sim/util.js?v=79d76439',
  './sim/pendulum-sim.js?v=79d76439', './sim/kmeans-sim.js?v=79d76439', './style.css?v=79d76439',
  './fonts/RobotoMono.ttf', './fonts/AtkinsonHyperlegible-Regular.ttf', './fonts/AtkinsonHyperlegible-Bold.ttf',
  './fonts/AtkinsonHyperlegible-Italic.ttf', './fonts/AtkinsonHyperlegible-BoldItalic.ttf',
];

/**
 * Quietly load the app and the given exercises into the browser's cache. The
 * first exercise (on the home page: Hello, Robot!) and the simulator come first.
 */
export async function preload(paths) {
  if (navigator.connection?.saveData) return; // the reader asked to save data
  const get = async (url) => { try { await (await fetch(url, { priority: 'low' })).arrayBuffer(); } catch { /* it will load when needed */ } };
  const files = (p) => [exercisePage(p), 'exercises/' + p];
  await eachOf([...files(paths[0]), ...APP_FILES.map((f) => new URL(f, import.meta.url).href)], get);
  await eachOf(paths.slice(1).flatMap(files), get);
}

/** The same, and again every 10 minutes, because browsers then check for newer files. */
export function keepLoaded(paths) {
  preload(paths);
  setInterval(() => { if (!document.hidden) preload(paths); }, 10 * 60 * 1000 + 5000);
}
