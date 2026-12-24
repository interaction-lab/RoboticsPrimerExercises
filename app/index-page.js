// Builds the list of exercises from exercises/catalog.md.
import { parseCatalog, parseExercise } from './sim/format.js?v=0b9c3c0f';
import { renderMarkdown, inline } from './markdown.js?v=0b9c3c0f';
import { store } from './store.js?v=0b9c3c0f';

const box = document.getElementById('catalog');

async function main() {
  let text;
  try {
    const res = await fetch('exercises/catalog.md', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
    text = await res.text();
  } catch (e) {
    box.innerHTML = `<p class="error">Could not load the exercise list (${e.message}).
      If you opened this file directly from your computer, start a small web server instead — see the README.</p>`;
    return;
  }
  const cat = parseCatalog(text);
  if (cat.title) document.title = document.getElementById('title').textContent = cat.title;
  document.getElementById('sub').innerHTML = inline(cat.subtitle);
  document.getElementById('foot').innerHTML = renderMarkdown(cat.footer);
  // Each exercise file has its own title and description.
  const descriptions = {}, titles = {};
  const paths = [...new Set(cat.chapters.flatMap((ch) => ch.exercises.map((e) => e.path)))];
  // A few at a time, with retries: small web servers drop requests when all
  // the files are asked for at once.
  const loadSome = async () => {
    while (paths.length) {
      const p = paths.shift();
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          const res = await fetch('exercises/' + p, { cache: 'no-cache' });
          if (res.ok) {
            const { settings } = parseExercise(await res.text());
            descriptions[p] = settings.description;
            titles[p] = settings.title;
          }
          break;
        } catch (e) {
          console.warn(`${p}: attempt ${attempt} failed (${e.message})`);
          await new Promise((r) => setTimeout(r, 100 * attempt));
        }
      }
    }
  };
  await Promise.all([loadSome(), loadSome(), loadSome(), loadSome()]);
  const done = (p) => store.get('rp-done:' + p) === '1';
  let html = cat.intro ? `<div class="intro">${renderMarkdown(cat.intro)}</div>` : '';
  cat.chapters.forEach((ch) => {
    html += `<section class="chapter"><h2>${inline(ch.title)}</h2>`;
    if (ch.text.length) html += `<p class="chtext">${inline(ch.text.join(' '))}</p>`;
    html += '<ol class="cards">';
    for (const e of ch.exercises) {
      const note = e.note || descriptions[e.path];
      html += `<li><a class="card${done(e.path) ? ' done' : ''}" href="exercise.html?ex=${encodeURIComponent(e.path)}">
        <span class="t">${inline(titles[e.path] || e.title)}</span>${note ? `<span class="n">${inline(note)}</span>` : ''}</a></li>`;
    }
    html += '</ol></section>';
  });
  box.innerHTML = html;
}
main();
