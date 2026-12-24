// The robot's world: built from an ASCII map, plus geometry helpers
// (ray casting and collision tests) used by sensors and physics.
//
// Map legend (one character = one square cell, default 0.5 m wide):
//   #        wall
//   space .  open floor
//   > < ^ v  robot start, facing right / left / up / down   (team A)
//   R        robot start, random heading                     (team A)
//   S        second-team robot, random heading               (team B)
//   G        goal
//   A-F      named places (for topological maps)
//   L        light beacon
//   o        pillar the robot knows about (appears on robot.grid)
//   x        pillar the robot does NOT know about
//   =        dark tape on the floor (for line following)
//   r g b y  small colored post (red, green, blue, yellow)
//   P        a person carrying a colored marker (moves along 1-9)
//   K        a leader robot with a reflective marker (moves along 1-9)
//   1-9      waypoints that P / K walk through, in order

import { clamp, pointSegDist } from './util.js?v=0b9c3c0f';

export const COLORS = { r: 'red', g: 'green', b: 'blue', y: 'yellow' };
const HEADINGS = { '>': 0, '^': 90, '<': 180, v: -90 };

export function parseMap(text, cell = 0.5) {
  let lines = (text || '').replace(/\r/g, '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (!lines.length) lines = ['#####', '#>  #', '#####'];
  const rows = lines.length;
  const cols = Math.max(...lines.map((l) => l.length));
  const grid = lines.map((l) => l.padEnd(cols, ' '));

  const w = {
    rows, cols, cell,
    width: cols * cell,
    height: rows * cell,
    grid,
    wall: new Uint8Array(rows * cols),
    tape: new Uint8Array(rows * cols),
    starts: [],
    goal: null,
    places: {},
    waypoints: [],
    lights: [],
    circles: [], // pillars and posts: {x, y, r, kind, known, color}
    movers: [], // person / leader: {kind, x, y}
    tapeSegs: [],
  };

  const center = (r, c) => ({ x: (c + 0.5) * cell, y: (rows - r - 0.5) * cell });
  const wps = {};
  const markers = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const p = center(r, c);
      const k = r * cols + c;
      if (ch === '#') w.wall[k] = 1;
      else if (ch === '=') w.tape[k] = 1;
      else if (ch in HEADINGS) { w.starts.push({ ...p, heading: HEADINGS[ch], team: 'A' }); markers.push([r, c]); }
      else if (ch === 'R') { w.starts.push({ ...p, heading: null, team: 'A' }); markers.push([r, c]); }
      else if (ch === 'S') { w.starts.push({ ...p, heading: null, team: 'B' }); markers.push([r, c]); }
      else if (ch === 'G') { w.goal = p; w.places.G = p; markers.push([r, c]); }
      else if (/[A-F]/.test(ch)) { w.places[ch] = p; markers.push([r, c]); }
      else if (ch === 'L') w.lights.push(p);
      else if (ch === 'o' || ch === 'x') w.circles.push({ ...p, r: Math.min(0.2, cell * 0.3), kind: 'pillar', known: ch === 'o' });
      else if (ch in COLORS) w.circles.push({ ...p, r: 0.08, kind: 'post', known: true, color: COLORS[ch] });
      else if (ch === 'P') { w.movers.push({ kind: 'person', ...p }); markers.push([r, c]); }
      else if (ch === 'K') { w.movers.push({ kind: 'leader', ...p }); markers.push([r, c]); }
      else if (/[1-9]/.test(ch)) { wps[ch] = p; markers.push([r, c]); }
    }
  }
  w.waypoints = Object.keys(wps).sort().map((k) => wps[k]);

  // A robot / marker drawn on top of a tape line still has tape under it.
  const isTape = (r, c) => r >= 0 && c >= 0 && r < rows && c < cols && w.tape[r * cols + c] === 1;
  for (const [r, c] of markers) {
    if ((isTape(r, c - 1) && isTape(r, c + 1)) || (isTape(r - 1, c) && isTape(r + 1, c))) w.tape[r * cols + c] = 2;
  }
  const tapeAt = (r, c) => r >= 0 && c >= 0 && r < rows && c < cols && w.tape[r * cols + c] > 0;
  // Tape center-line segments between neighboring tape cells.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!tapeAt(r, c)) continue;
      const a = center(r, c);
      let linked = false;
      const link = (r2, c2) => { const b = center(r2, c2); w.tapeSegs.push([a.x, a.y, b.x, b.y]); linked = true; };
      if (tapeAt(r, c + 1)) link(r, c + 1);
      if (tapeAt(r + 1, c)) link(r + 1, c);
      if (tapeAt(r + 1, c + 1) && !tapeAt(r, c + 1) && !tapeAt(r + 1, c)) link(r + 1, c + 1);
      if (tapeAt(r + 1, c - 1) && !tapeAt(r, c - 1) && !tapeAt(r + 1, c)) link(r + 1, c - 1);
      const hasAny = linked || tapeAt(r - 1, c) || tapeAt(r, c - 1) || tapeAt(r - 1, c - 1) || tapeAt(r - 1, c + 1);
      if (!hasAny) w.tapeSegs.push([a.x, a.y, a.x, a.y]);
    }
  }
  return w;
}

// ---------- geometry ----------

export function isWall(w, r, c) {
  if (r < 0 || c < 0 || r >= w.rows || c >= w.cols) return true;
  return w.wall[r * w.cols + c] === 1;
}

export function cellOf(w, x, y) {
  return { row: w.rows - 1 - Math.floor(y / w.cell), col: Math.floor(x / w.cell) };
}

export function cellCenter(w, row, col) {
  return { x: (col + 0.5) * w.cell, y: (w.rows - row - 0.5) * w.cell };
}

export function isWallAt(w, x, y) {
  const { row, col } = cellOf(w, x, y);
  return isWall(w, row, col);
}

/**
 * If a circle at (x,y) with radius rad touches a wall, returns the nearest
 * wall point {px, py, d}; otherwise null.
 */
export function circleWallContact(w, x, y, rad) {
  const cs = w.cell;
  const c0 = Math.floor((x - rad) / cs), c1 = Math.floor((x + rad) / cs);
  const yb0 = Math.floor((y - rad) / cs), yb1 = Math.floor((y + rad) / cs);
  let best = null;
  for (let yb = yb0; yb <= yb1; yb++) {
    const r = w.rows - 1 - yb;
    for (let c = c0; c <= c1; c++) {
      if (!isWall(w, r, c)) continue;
      const px = clamp(x, c * cs, (c + 1) * cs);
      const py = clamp(y, yb * cs, (yb + 1) * cs);
      const d = Math.hypot(x - px, y - py);
      if (d < rad && (!best || d < best.d)) best = { px, py, d };
    }
  }
  return best;
}

/** Distance along a ray to the first wall cell (grid DDA). */
export function rayWall(w, x, y, dx, dy, maxRange) {
  const cs = w.cell;
  let cx = Math.floor(x / cs), cy = Math.floor(y / cs);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(cs / dx) : Infinity;
  const tDeltaY = dy !== 0 ? Math.abs(cs / dy) : Infinity;
  let tMaxX = dx !== 0 ? ((dx > 0 ? (cx + 1) * cs : cx * cs) - x) / dx : Infinity;
  let tMaxY = dy !== 0 ? ((dy > 0 ? (cy + 1) * cs : cy * cs) - y) / dy : Infinity;
  let t = 0;
  let side = 0;
  if (isWall(w, w.rows - 1 - cy, cx)) return { t: 0, nx: 0, ny: 0 };
  while (t <= maxRange) {
    if (tMaxX < tMaxY) { cx += stepX; t = tMaxX; tMaxX += tDeltaX; side = 0; }
    else { cy += stepY; t = tMaxY; tMaxY += tDeltaY; side = 1; }
    if (t > maxRange) break;
    if (isWall(w, w.rows - 1 - cy, cx)) {
      return side === 0 ? { t, nx: -stepX, ny: 0 } : { t, nx: 0, ny: -stepY };
    }
  }
  return { t: Infinity, nx: 0, ny: 0 };
}

/** Distance along a ray (unit direction) to a circle, or Infinity. */
export function rayCircle(x, y, dx, dy, cx, cy, r) {
  const ox = x - cx, oy = y - cy;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - r * r;
  const disc = b * b - c;
  if (disc < 0) return Infinity;
  const s = Math.sqrt(disc);
  const t1 = -b - s;
  if (t1 >= 0) return t1;
  const t2 = -b + s;
  return t2 >= 0 && c > 0 ? t2 : Infinity;
}

export function distToTape(w, x, y) {
  let best = Infinity;
  for (const s of w.tapeSegs) {
    const d = pointSegDist(x, y, s[0], s[1], s[2], s[3]);
    if (d < best) best = d;
  }
  return best;
}

/** The map as the robot "knows" it: rows of '#' (blocked) and '.' (open). */
export function knownGrid(w) {
  const rows = [];
  for (let r = 0; r < w.rows; r++) {
    let s = '';
    for (let c = 0; c < w.cols; c++) s += w.wall[r * w.cols + c] ? '#' : '.';
    rows.push(s);
  }
  for (const o of w.circles) {
    if (o.kind !== 'pillar' || !o.known) continue;
    const { row, col } = cellOf(w, o.x, o.y);
    rows[row] = rows[row].slice(0, col) + '#' + rows[row].slice(col + 1);
  }
  return rows;
}
