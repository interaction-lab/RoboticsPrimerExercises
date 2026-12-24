// Autocomplete for the code editor: type "robot." to see what the robot can do.
//
// API below lists every command. tests/run-all.mjs compares it with the real
// simulator, so if you add a robot command there, the test reminds you to add
// it here (and to the cheat sheet).
//
// Each entry: name: [description, options]
//   args    the arguments, for commands you call
//   needs   only shown if the exercise's robot has this sensor
//   only    only shown for this kind of exercise ('holonomic' or 'episodes')
//   fields  what comes after another dot;  each  the same, for items of a list

const POSE = { x: ['meters'], y: ['meters'], heading: ['degrees'] };
const SIDES = { front: ['straight ahead'], left: ['90° to the left'], right: ['90° to the right'] };
const ALL_ROUND = { ...SIDES, front_left: ['45° to the left'], front_right: ['45° to the right'], back: ['behind the robot'] };

export const API = {
  robot: {
    drive: ['drive at a speed (m/s) while turning (degrees/s, positive = left)', { args: 'speed, turn' }],
    stop: ['stop', { args: '' }],
    set_wheels: ["set each wheel's speed in m/s", { args: 'left, right' }],
    drive_holonomic: ['drive in any direction; sideways positive = left', { args: 'forward, sideways, turn', only: 'holonomic' }],
    request: ['ask for a speed and turn; the lowest priority number wins', { args: 'speed, turn, priority, "name"' }],
    memory: ['your own values, remembered between steps'],
    bumper: ['True while a side of the bumper is pressed', { needs: 'bumper', fields: { left: ['True while pressed'], right: ['True while pressed'] } }],
    ir: ['infrared distances in meters, 0.1 to 0.8', { needs: 'ir', fields: ALL_ROUND }],
    ir_raw: ['raw, uncalibrated infrared readings', { needs: 'irraw', fields: ALL_ROUND }],
    sonar: ['sonar distances in meters, 0.03 to 4', { needs: 'sonar', fields: SIDES }],
    sonar_raw: ['raw sonar echo times in microseconds', { needs: 'sonarraw', fields: SIDES }],
    laser: ['181 distances in meters: [0] right, [90] ahead, [180] left', { needs: 'laser' }],
    laser_intensity: ['181 values, 1 where the beam hit a reflective marker', { needs: 'laser' }],
    camera: ['what the camera sees', { needs: 'camera', fields: {
      blobs: ['list of colored things in view, biggest first', { each: { color: ['color name, like "red"'], x: ['−1 left edge, 0 center, +1 right edge'], size: ['how much of the view it fills'] } }],
    } }],
    light: ['brightness from the two light sensors', { needs: 'light', fields: { left: ['sensor pointing 40° left'], right: ['sensor pointing 40° right'] } }],
    floor: ['1 over dark tape, 0 over the light floor', { needs: 'floor', fields: { left: ['1 over tape'], center: ['1 over tape'], right: ['1 over tape'] } }],
    odometry: ['where the wheels think the robot is (drifts!)', { needs: 'odometry', fields: POSE }],
    position: ["the robot's true position on the map", { needs: 'gps', fields: POSE }],
    goal: ['where the green goal is', { needs: 'goal', fields: { x: ['meters'], y: ['meters'], distance: ['meters from the robot'], bearing: ['degrees to turn to face it'] } }],
    neighbors: ['list of robots nearby, closest first', { needs: 'neighbors', each: { id: ['robot number'], team: ['"A" or "B"'], distance: ['meters'], bearing: ['degrees to turn to face it'], heading: ['its direction, relative to mine'] } }],
    grid: ["the map: grid[row][col] is '#' blocked or '.' open", { needs: 'grid' }],
    cell_of: ['the (row, col) grid cell at a map position', { args: 'x, y', needs: 'grid' }],
    cell_center: ['the (x, y) center of a grid cell', { args: 'row, col', needs: 'grid' }],
    cell_size: ['width of a grid cell in meters', { needs: 'grid' }],
    places: ['named places on the map', { needs: 'grid' }],
    graph: ['the roads between places', { needs: 'grid' }],
    keys: ['True while a keyboard key is held down', { fields: Object.fromEntries(['up', 'down', 'left', 'right', 'space', 'w', 'a', 's', 'd'].map((k) => [k, ['True while held down']])) }],
    speed: ['current speed in m/s'],
    time: ['seconds since the start'],
    dt: ['seconds per step (0.1)'],
    id: ['robot number, from 0'],
    team: ['"A" or "B"'],
    episode: ['number of the current learning episode', { only: 'episodes' }],
    end_episode: ['end this learning episode now', { args: 'success', only: 'episodes' }],
  },
  pendulum: {
    angle: ['degrees: 0 = hanging down, 180 = straight up'],
    velocity: ['how fast the angle changes, degrees/s'],
    memory: ['your own values, remembered between steps'],
    target: ['the angle you want'],
    set_torque: ['how hard the motor twists', { args: 'torque' }],
    max_torque: ['the strongest twist the motor can give'],
    time: ['seconds since the start'],
    dt: ['seconds per step (0.02)'],
  },
  // Only the useful parts of Python's math module.
  math: {
    pi: ['3.14159...'],
    sqrt: ['square root', { args: 'x' }],
    hypot: ['length of the arrow (x, y)', { args: 'x, y' }],
    sin: ['sine of an angle in radians', { args: 'radians' }],
    cos: ['cosine of an angle in radians', { args: 'radians' }],
    atan2: ['direction of the arrow (x, y), in radians', { args: 'y, x' }],
    degrees: ['radians to degrees', { args: 'radians' }],
    radians: ['degrees to radians', { args: 'degrees' }],
    floor: ['round down', { args: 'x' }],
    ceil: ['round up', { args: 'x' }],
    exp: ['e to the power x', { args: 'x' }],
    inf: ['infinity'],
  },
  random: {
    random: ['a number from 0 to 1', { args: '' }],
    uniform: ['a number between a and b', { args: 'a, b' }],
    randint: ['a whole number from a to b (including b)', { args: 'a, b' }],
    choice: ['one item from a list', { args: 'list' }],
    sample: ['k different items from a list', { args: 'list, k' }],
    shuffle: ['put a list in a random order', { args: 'list' }],
    gauss: ['a bell-curve random number', { args: 'mean, spread' }],
  },
};

const NAME = '[A-Za-z_]\\w*';
const PATH = `${NAME}(?:\\[[^\\[\\]]*\\])?(?:\\.${NAME}(?:\\[[^\\[\\]]*\\])?)*`;

/** Is the end of this text inside a comment or a quoted string? */
function inCommentOrString(text) {
  let quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote === '#') { if (c === '\n') quote = ''; }
    else if (quote) {
      if (c === '\\') i++;
      else if (text.startsWith(quote, i)) { i += quote.length - 1; quote = ''; }
      else if (c === '\n' && quote.length === 1) quote = '';
    } else if (c === '#') quote = c;
    else if (c === '"' || c === "'") { quote = text.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += quote.length - 1; }
  }
  return quote !== '';
}

function findFields(path, before, settings, sliders, depth = 0) {
  const [root, ...rest] = path.replace(/\[[^\]]*\]/g, '.[]').split('.');
  const world = (settings.world || 'map').toLowerCase();
  let fields;
  if (root === 'robot' && world === 'map') fields = API.robot;
  else if (root === 'pendulum' && world === 'pendulum') fields = API.pendulum;
  else if (root === 'math' || root === 'random') fields = API[root];
  else if (root === 'sliders') fields = Object.fromEntries(sliders.map((s) => [s.name, [`slider, ${s.min} to ${s.max}`]]));
  else {
    // A shortcut such as "ir = robot.ir", or a loop such as "for n in robot.neighbors".
    if (depth > 3) return null;
    const re = new RegExp(`(?:^[ \\t]*${root}[ \\t]*=|\\bfor[ \\t]+${root}[ \\t]+(in))[ \\t]*(${PATH})[ \\t]*(?=$|\\n|:|#|\\]|\\)|if\\b)`, 'gm');
    const found = [...before.matchAll(re)].pop();
    if (!found) return null;
    const source = found[2] + (found[1] ? '[0]' : '');
    if (source.split(/[.[]/)[0] === root) return null;
    return findFields([source, ...rest].join('.').replace(/\.\[\]/g, '[]'), before, settings, sliders, depth + 1);
  }
  // robot.memory. suggests the names that the code above has stored there
  if (rest.length === 1 && rest[0] === 'memory' && (root === 'robot' || root === 'pendulum')) {
    return Object.fromEntries([...before.matchAll(/\bmemory\.(\w+)[ \t]*=(?!=)/g)].map((m) => [m[1], ['your value']]));
  }
  let each = null;
  for (const part of rest) {
    if (part === '[]') { fields = each; each = null; }
    else {
      const o = fields && Object.hasOwn(fields, part) ? fields[part][1] || {} : {};
      fields = o.fields || null; each = o.each || null;
    }
  }
  return fields;
}

/**
 * What could come next? Returns { word, items: [{name, args, text}] } or null.
 * `before` is the code up to the cursor.
 */
export function suggest(before, settings = {}, sliders = []) {
  const m = new RegExp(`(?:^|[^\\w.\\])])(${PATH})\\.(\\w*)$`).exec(before);
  if (!m || inCommentOrString(before)) return null;
  const fields = findFields(m[1], before, settings, sliders);
  if (!fields) return null;
  const has = settings.sensors ? settings.sensors.toLowerCase().split(',').map((s) => s.trim()) : null;
  const kinds = { holonomic: (settings.robot || '').toLowerCase() === 'holonomic', episodes: !!settings['episode-type'] };
  const word = m[2], w = word.toLowerCase();
  const items = Object.entries(fields)
    .filter(([, [, o = {}]]) => (!o.needs || !has || has.includes(o.needs)) && (!o.only || kinds[o.only]))
    .map(([name, [text, o = {}]]) => ({ name, text, args: o.args }))
    .filter((it) => it.name.toLowerCase().includes(w));
  const starts = (it) => (it.name.toLowerCase().startsWith(w) ? 0 : 1);
  items.sort((a, b) => starts(a) - starts(b)); // keeps the order above otherwise
  if (!items.length || (items.length === 1 && items[0].name === word && items[0].args === undefined)) return null;
  return { word, items };
}

/** The pop-up list. Call before adding other key handlers to the text area. */
export class Autocomplete {
  constructor(area, getExercise, insertText) {
    this.area = area;
    this.getExercise = getExercise;
    this.insertText = insertText;
    this.found = null;
    this.box = document.createElement('ul');
    this.box.className = 'complete';
    this.box.id = 'complete';
    this.box.setAttribute('role', 'listbox');
    this.box.setAttribute('aria-label', 'Suggestions');
    this.box.hidden = true;
    document.body.appendChild(this.box);
    area.setAttribute('aria-autocomplete', 'list');
    area.setAttribute('aria-controls', 'complete');

    area.addEventListener('input', (e) => (e.inputType && !e.isComposing ? this.update() : this.close()));
    area.addEventListener('keydown', (e) => this.onKey(e));
    for (const ev of ['blur', 'scroll', 'mousedown']) area.addEventListener(ev, () => this.close());
    window.addEventListener('resize', () => this.close());
    window.addEventListener('scroll', () => this.close());
    // mousedown (not click) so that the editor keeps the keyboard
    this.box.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const li = e.target.closest('li');
      if (li) this.accept(Number(li.dataset.i));
    });
  }

  update() {
    const a = this.area, ex = this.getExercise();
    this.found = ex && a.selectionStart === a.selectionEnd ? suggest(a.value.slice(0, a.selectionStart), ex.settings, ex.sliders) : null;
    if (!this.found) { this.close(); return; }
    this.box.textContent = '';
    this.found.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.id = 'complete-' + i;
      li.dataset.i = i;
      li.setAttribute('role', 'option');
      const c = document.createElement('code'), d = document.createElement('span');
      c.textContent = it.name + (it.args === undefined ? '' : `(${it.args})`);
      d.textContent = it.text;
      li.append(c, d);
      this.box.appendChild(li);
    });
    this.box.hidden = false;
    this.place();
    this.select(0);
  }

  // Put the list under the word being typed (above it if there is no room).
  place() {
    const a = this.area, css = getComputedStyle(a), r = a.getBoundingClientRect();
    const lines = a.value.slice(0, a.selectionStart - this.found.word.length).split('\n');
    const ctx = (this.measure = this.measure || document.createElement('canvas').getContext('2d'));
    ctx.font = `${css.fontSize} ${css.fontFamily}`;
    const lineH = parseFloat(css.lineHeight);
    const x = r.left + parseFloat(css.paddingLeft) + ctx.measureText(lines[lines.length - 1].replace(/\t/g, '    ')).width - a.scrollLeft;
    const y = r.top + parseFloat(css.paddingTop) + (lines.length - 1) * lineH - a.scrollTop;
    const w = this.box.offsetWidth, h = this.box.offsetHeight;
    const below = y + lineH + 2;
    this.box.style.left = Math.max(4, Math.min(x, document.documentElement.clientWidth - w - 4)) + 'px';
    this.box.style.top = (below + h > window.innerHeight && y - h - 2 > 0 ? y - h - 2 : below) + 'px';
  }

  select(i) {
    const n = this.found.items.length;
    this.index = (i + n) % n;
    [...this.box.children].forEach((li, k) => li.setAttribute('aria-selected', k === this.index));
    this.box.children[this.index].scrollIntoView({ block: 'nearest' });
    this.area.setAttribute('aria-activedescendant', 'complete-' + this.index);
  }

  close() {
    this.found = null;
    this.box.hidden = true;
    this.area.removeAttribute('aria-activedescendant');
  }

  accept(i) {
    const it = this.found.items[i], a = this.area, end = a.selectionStart;
    a.setSelectionRange(end - this.found.word.length, end);
    const call = it.args !== undefined && a.value[end] !== '(';
    this.insertText(it.name + (call ? '()' : ''));
    if (call && it.args) a.setSelectionRange(a.selectionStart - 1, a.selectionStart - 1);
    this.close();
  }

  onKey(e) {
    if (e.isComposing) return;
    if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); this.update(); return; }
    if (!this.found) return;
    if (e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'Enter') this.close(); return; }
    const sel = this.found.items[this.index];
    if (e.key === 'ArrowDown') this.select(this.index + 1);
    else if (e.key === 'ArrowUp') this.select(this.index - 1);
    else if (e.key === 'Escape') this.close();
    else if (e.key === 'Enter' && sel.name === this.found.word && sel.args === undefined) { this.close(); return; } // already typed in full: new line
    else if (e.key === 'Tab' && e.shiftKey) { this.close(); return; }
    else if (e.key === 'Enter' || e.key === 'Tab') this.accept(this.index);
    else { if (/^(Arrow|Home|End|Page)/.test(e.key)) this.close(); return; }
    e.preventDefault();
    e.stopImmediatePropagation(); // the editor and page should not also react
  }
}
