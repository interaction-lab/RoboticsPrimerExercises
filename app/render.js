// Draws the simulation on a <canvas>.

const PALETTE = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4', '#f032e6', '#9a6324', '#469990', '#808000'];
const RAY_COLORS = { ir: 'rgba(255,60,60,0.55)', sonar: 'rgba(30,140,255,0.45)', laser: 'rgba(255,80,0,0.25)' };
const NAMED = { red: '#e03131', green: '#2f9e44', blue: '#1c7ed6', yellow: '#f6c90e', orange: '#f08c00', purple: '#9c36b5' };

// Lines on the floor are flat and black. Everything the robot can bump into is
// lighter and looks raised: a lit top, a darker side and a shadow.
const TAPE = '#1a1a1a';
const SOLID = { top: '#8fa3c4', side: '#566a8c', light: '#b9c7de' };
const BOX = { top: '#a98274', side: '#6d4c41', light: '#c9a99d' }; // obstacles that are not on the robot's map
const SHADOW = 'rgba(40,45,60,0.22)';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.info = null;
    this.reset();
    this.view = 'map';
    this.showRays = true;
    this.showTrail = true;
  }

  reset() {
    this.trails = {};
    this.snap = null;
    this.glide = null;
    this.overlays = { paths: [], cells: [] };
    this.coverage = null;
    this.occupancy = null;
  }

  setStatic(info) {
    this.info = info;
    this.reset();
    this.covCanvas = null;
    this.occCanvas = null;
  }

  // speed: how fast the simulation is playing (1 = real time)
  update(snap, speed = 1) {
    this.startGlide(snap, speed);
    this.snap = snap;
    if (snap.robots) {
      for (const r of snap.robots) {
        const t = (this.trails[r.id] = this.trails[r.id] || []);
        for (const p of r.trail) t.push(p);
        if (t.length > 8000) t.splice(0, t.length - 8000);
      }
    }
    if (snap.overlays) this.overlays = snap.overlays;
    if (snap.coverage) { this.coverage = snap.coverage; this.covCanvas = null; }
    if (snap.occupancy) { this.occupancy = snap.occupancy; this.occCanvas = null; }
  }

  // Robots think 10 times per second, but the screen redraws about 60 times.
  // Glide from what is on screen now to the new snapshot so motion looks smooth.
  startGlide(snap, speed) {
    const old = this.snap;
    if (!old || !old.robots || !snap.robots) { this.glide = null; return; }
    const simDt = snap.time - old.time;
    if (simDt === 0) return; // paused or finished: let the current glide end
    const ms = (simDt / speed) * 1000;
    // Too short to see, or a new run / big jump: just show the new positions.
    if (ms < 20 || simDt < 0) { this.glide = null; return; }
    const shown = this.shownSnap();
    this.glide = { robots: shown.robots, movers: shown.movers, t0: performance.now(), ms: Math.min(ms, 250) };
  }

  shownSnap() {
    const S = this.snap, g = this.glide;
    if (!S || !g) return S;
    const k = (performance.now() - g.t0) / g.ms;
    if (k >= 1) { this.glide = null; return S; }
    return { ...S, robots: S.robots.map((r, i) => between(g.robots[i], r, k)), movers: S.movers.map((m, i) => between(g.movers[i], m, k)) };
  }

  resize() {
    const c = this.canvas;
    const rect = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(100, Math.round(rect.width * dpr));
    let h;
    if (this.info && this.info.type === 'robots') h = Math.round(w * Math.min(1.1, this.info.height / this.info.width));
    else h = Math.round(w * 0.75);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.style.height = h / dpr + 'px';
  }

  draw() {
    if (!this.info) return;
    this.resize();
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.info.type === 'robots') this.drawRobots();
    else if (this.info.type === 'pendulum') this.drawPendulum();
    else if (this.info.type === 'kmeans') this.drawKMeans();
    ctx.restore();
  }

  // ------------------------------------------------------------ robots
  drawRobots() {
    const ctx = this.ctx, I = this.info, S = this.shownSnap();
    const W = this.canvas.width, H = this.canvas.height;
    const pad = 6;
    const s = Math.min((W - 2 * pad) / I.width, (H - 2 * pad) / I.height);
    const ox = (W - I.width * s) / 2, oy = (H - I.height * s) / 2;
    const X = (x) => ox + x * s, Y = (y) => oy + (I.height - y) * s;
    this.toWorld = (px, py) => ({ x: (px - ox) / s, y: I.height - (py - oy) / s });
    const eye = this.view === 'robot';

    // floor
    ctx.fillStyle = eye ? '#111' : '#f4f1ea';
    ctx.fillRect(X(0), Y(I.height), I.width * s, I.height * s);

    if (!eye) {
      // faint 1 m grid
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= I.width + 1e-9; x += 1) { ctx.beginPath(); ctx.moveTo(X(x), Y(0)); ctx.lineTo(X(x), Y(I.height)); ctx.stroke(); }
      for (let y = 0; y <= I.height + 1e-9; y += 1) { ctx.beginPath(); ctx.moveTo(X(0), Y(y)); ctx.lineTo(X(I.width), Y(y)); ctx.stroke(); }

      if (this.coverage) this.drawGridOverlay(this.coverage, 'covered', (v) => (v ? 'rgba(80,160,255,0.35)' : null), X, Y, s, 'covCanvas');

      // tape
      ctx.strokeStyle = TAPE;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, 0.06 * s);
      for (const [x1, y1, x2, y2] of I.tapeSegs) { ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2 + 1e-4), Y(y2)); ctx.stroke(); }

      // lights
      for (const L of I.lights) {
        const g = ctx.createRadialGradient(X(L.x), Y(L.y), 0, X(L.x), Y(L.y), 2.5 * s);
        g.addColorStop(0, 'rgba(255,220,60,0.75)');
        g.addColorStop(1, 'rgba(255,220,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(X(L.x), Y(L.y), 2.5 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#f5b700';
        ctx.beginPath(); ctx.arc(X(L.x), Y(L.y), 0.1 * s, 0, 7); ctx.fill();
      }

      // topological graph
      if (I.graph && Object.keys(I.graph).length) {
        ctx.strokeStyle = 'rgba(120,80,200,0.35)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        for (const a in I.graph) for (const b of I.graph[a]) {
          const pa = I.places[a], pb = I.places[b];
          if (pa && pb && a < b) { ctx.beginPath(); ctx.moveTo(X(pa.x), Y(pa.y)); ctx.lineTo(X(pb.x), Y(pb.y)); ctx.stroke(); }
        }
        ctx.setLineDash([]);
      }
      for (const name in I.places) {
        if (name === 'G') continue;
        const p = I.places[name];
        ctx.fillStyle = 'rgba(120,80,200,0.15)';
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 0.2 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#6a3fc0';
        ctx.font = `bold ${Math.max(10, 0.25 * s)}px "Atkinson Hyperlegible", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(name, X(p.x), Y(p.y));
      }

      // goal
      if (I.goal) {
        const g = I.goal;
        for (const [r, col] of [[0.3, '#2f9e44'], [0.2, '#fff'], [0.1, '#2f9e44']]) {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(g.x), Y(g.y), r * s, 0, 7); ctx.fill();
        }
      }
    }

    // walls (a robot's-eye view does not show them)
    if (!eye) {
      const isWall = (r, c) => r >= 0 && c >= 0 && r < I.rows && c < I.cols && I.wall[r * I.cols + c];
      const eachWall = (draw) => {
        for (let r = 0; r < I.rows; r++) for (let c = 0; c < I.cols; c++) {
          if (!isWall(r, c)) continue;
          const x = Math.round(X(c * I.cell)), y = Math.round(Y((I.rows - r) * I.cell));
          draw(x, y, Math.round(X((c + 1) * I.cell)) - x, Math.round(Y((I.rows - r - 1) * I.cell)) - y, r, c);
        }
      };
      const drop = Math.max(2, 0.07 * s), side = Math.max(3, 0.13 * s), edge = Math.max(1, 0.025 * s);
      ctx.save();
      ctx.beginPath(); ctx.rect(X(0), Y(I.height), I.width * s, I.height * s); ctx.clip();
      ctx.fillStyle = SHADOW;
      ctx.beginPath();
      eachWall((x, y, w, h) => ctx.rect(x + drop, y + drop, w, h));
      for (const o of I.circles) { ctx.moveTo(X(o.x) + drop + o.r * s, Y(o.y) + drop); ctx.arc(X(o.x) + drop, Y(o.y) + drop, o.r * s, 0, 7); }
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = SOLID.top;
      eachWall((x, y, w, h) => ctx.fillRect(x, y, w, h));
      // the side facing us, and a light edge at the back, both inside the outline
      eachWall((x, y, w, h, r, c) => {
        if (r + 1 < I.rows && !isWall(r + 1, c)) { ctx.fillStyle = SOLID.side; ctx.fillRect(x, y + h - side, w, side); }
        if (r > 0 && !isWall(r - 1, c)) { ctx.fillStyle = SOLID.light; ctx.fillRect(x, y, w, edge); }
      });
    }

    if (!eye) {
      if (this.occupancy) this.drawGridOverlay(this.occupancy, 'cells', (v) => (v === 1 ? 'rgba(60,200,120,0.35)' : v === 2 ? 'rgba(170,20,60,0.85)' : null), X, Y, s, 'occCanvas');

      // pillars and posts
      for (const o of I.circles) {
        ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), o.r * s, 0, 7);
        if (o.kind === 'post') { ctx.fillStyle = NAMED[o.color] || o.color; ctx.fill(); }
        else {
          const col = o.known ? SOLID : BOX;
          ctx.fillStyle = col.side;
          ctx.fill();
          // a smaller, higher top makes it look like a cylinder
          ctx.fillStyle = col.top;
          ctx.beginPath(); ctx.arc(X(o.x), Y(o.y) - o.r * s * 0.15, o.r * s * 0.83, 0, 7); ctx.fill();
          ctx.strokeStyle = col.light; ctx.lineWidth = Math.max(1, 0.02 * s); ctx.stroke();
          ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), o.r * s, 0, 7);
          if (!o.known) { ctx.strokeStyle = '#4e342e'; ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); }
        }
      }

      // student overlays
      for (const ov of this.overlays.cells || []) {
        ctx.fillStyle = ov.color || 'rgba(255,170,0,0.35)';
        for (const c of ov.items) {
          const row = c.row ?? c[0], col = c.col ?? c[1];
          ctx.fillRect(X(col * I.cell), Y((I.rows - row) * I.cell), I.cell * s, I.cell * s);
        }
      }
      for (const ov of this.overlays.paths || []) {
        if (!ov.items.length) continue;
        ctx.strokeStyle = ov.color || '#9c36b5';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ov.items.forEach((p, k) => (k ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ov.color || '#9c36b5';
        for (const p of ov.items) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3, 0, 7); ctx.fill(); }
      }

      // trails
      if (this.showTrail) {
        for (const id in this.trails) {
          const t = this.trails[id];
          ctx.lineWidth = 2;
          ctx.strokeStyle = id === '0' ? 'rgba(28,126,214,0.6)' : 'rgba(120,120,120,0.25)';
          strokeTrail(ctx, t, 0, X, Y);
          if (I.showOdometry && id === '0') {
            ctx.strokeStyle = 'rgba(240,140,0,0.9)';
            ctx.setLineDash([5, 4]);
            strokeTrail(ctx, t, 2, X, Y);
            ctx.setLineDash([]);
          }
        }
      }
    }

    if (!S) return;

    // sensor rays
    if (this.showRays || eye) {
      for (const r of S.robots) {
        for (const ray of r.rays) {
          ctx.strokeStyle = RAY_COLORS[ray[4]] || 'rgba(255,0,0,0.4)';
          ctx.lineWidth = ray[4] === 'laser' ? 1 : 2;
          ctx.beginPath(); ctx.moveTo(X(ray[0]), Y(ray[1])); ctx.lineTo(X(ray[2]), Y(ray[3])); ctx.stroke();
          if (eye) { ctx.fillStyle = '#ffeb3b'; ctx.fillRect(X(ray[2]) - 2, Y(ray[3]) - 2, 4, 4); }
        }
      }
    }

    // movers
    for (const m of S.movers) {
      if (eye) continue;
      if (m.kind === 'person') {
        ctx.fillStyle = '#c8a27a';
        ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), m.r * s, 0, 7); ctx.fill();
        ctx.fillStyle = NAMED[m.color] || m.color;
        ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 0.12 * s, 0, 7); ctx.fill();
      } else {
        drawRobot(ctx, X(m.x), Y(m.y), m.h, m.r * s, '#adb5bd', false, false);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, 0.04 * s);
        ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), m.r * s * 0.7, 0, 7); ctx.stroke();
      }
    }

    // robots
    const multiTeam = S.robots.some((r) => r.team === 'B') || S.robots.length > 1;
    for (const r of S.robots) {
      const col = multiTeam ? (r.team === 'A' ? '#e03131' : '#1c7ed6') : '#495057';
      drawRobot(ctx, X(r.x), Y(r.y), r.h, I.robotRadius * s, col, r.bumpL, r.bumpR);
      if (multiTeam && S.robots.length <= 12) {
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(9, I.robotRadius * s * 0.8)}px "Atkinson Hyperlegible", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(r.id), X(r.x) - Math.cos(r.h) * I.robotRadius * s * 0.3, Y(r.y) + Math.sin(r.h) * I.robotRadius * s * 0.3);
      }
    }
  }

  drawGridOverlay(g, key, colorOf, X, Y, s, cacheKey) {
    const ctx = this.ctx;
    if (!this[cacheKey]) {
      const off = document.createElement('canvas');
      off.width = g.nx; off.height = g.ny;
      const octx = off.getContext('2d');
      const img = octx.createImageData(g.nx, g.ny);
      const data = g[key];
      for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
        const c = colorOf(data[j * g.nx + i]);
        if (!c) continue;
        const m = /rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)/.exec(c.replace(/\s/g, ''));
        const k = ((g.ny - 1 - j) * g.nx + i) * 4;
        img.data[k] = +m[1]; img.data[k + 1] = +m[2]; img.data[k + 2] = +m[3]; img.data[k + 3] = Math.round(255 * (m[4] !== undefined ? +m[4] : 1));
      }
      octx.putImageData(img, 0, 0);
      this[cacheKey] = off;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this[cacheKey], X(0), Y(g.ny * g.res), g.nx * g.res * s, g.ny * g.res * s);
  }

  // ------------------------------------------------------------ pendulum
  drawPendulum() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height, S = this.snap;
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, W, H);
    if (!S) return;
    const p = S.pendulum;
    const cx = W / 2, cy = H / 2, L = Math.min(W, H) * 0.38;
    // angle 0 = down. Screen: down is +y.
    const pos = (deg, len) => ({ x: cx + Math.sin((deg * Math.PI) / 180) * len, y: cy + Math.cos((deg * Math.PI) / 180) * len });
    // target line
    const t = pos(p.target, L * 1.15);
    ctx.strokeStyle = '#2f9e44'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.setLineDash([]);
    // torque arc
    const tq = p.torque / (this.info.maxTorque || 20);
    if (Math.abs(tq) > 0.01) {
      ctx.strokeStyle = 'rgba(240,140,0,0.8)'; ctx.lineWidth = 8;
      ctx.beginPath();
      const a0 = Math.PI / 2 - (p.angle * Math.PI) / 180;
      ctx.arc(cx, cy, L * 0.25, Math.min(a0, a0 - tq * 2.5), Math.max(a0, a0 - tq * 2.5));
      ctx.stroke();
    }
    // rod & bob
    const b = pos(p.angle, L);
    ctx.strokeStyle = '#495057'; ctx.lineWidth = Math.max(4, L * 0.04);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#1c7ed6'; ctx.beginPath(); ctx.arc(b.x, b.y, L * 0.09, 0, 7); ctx.fill();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(cx, cy, L * 0.06, 0, 7); ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.font = `${Math.max(12, W * 0.025)}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`angle ${p.angle.toFixed(1)}°   target ${p.target}°`, 12, 24);
    if (p.wind) ctx.fillText(`wind pushing with ${p.wind} N·m`, 12, 48);
  }

  // ------------------------------------------------------------ k-means
  drawKMeans() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height, S = this.snap, I = this.info;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const pad = 30, s = Math.min((W - 2 * pad) / 10, (H - 2 * pad) / 10);
    const ox = (W - 10 * s) / 2, oy = (H - 10 * s) / 2;
    const X = (x) => ox + x * s, Y = (y) => oy + (10 - y) * s;
    ctx.strokeStyle = '#dee2e6'; ctx.lineWidth = 1;
    for (let k = 0; k <= 10; k++) {
      ctx.beginPath(); ctx.moveTo(X(k), Y(0)); ctx.lineTo(X(k), Y(10)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(0), Y(k)); ctx.lineTo(X(10), Y(k)); ctx.stroke();
    }
    const km = S && S.kmeans;
    I.points.forEach((p, i) => {
      const a = km && km.assignment ? km.assignment[i] : null;
      ctx.fillStyle = a === null || a === undefined ? '#adb5bd' : PALETTE[a % PALETTE.length];
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), Math.max(3, s * 0.07), 0, 7); ctx.fill();
    });
    if (km && km.means) {
      km.means.forEach((m, j) => {
        const x = X(m.x), y = Y(m.y), r = Math.max(7, s * 0.18);
        ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
        ctx.strokeStyle = PALETTE[j % PALETTE.length]; ctx.lineWidth = 3; ctx.stroke();
      });
    }
  }
}

// The pose a fraction k of the way from a to b (robots, people, sensor beams).
function between(a, b, k) {
  if (!a || Math.hypot(b.x - a.x, b.y - a.y) > 0.4) return b; // was moved to a new start
  const mix = (p, q) => p + (q - p) * k;
  const turn = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
  const out = { ...b, x: mix(a.x, b.x), y: mix(a.y, b.y), h: a.h + turn * k };
  if (b.rays) {
    const same = a.rays && a.rays.length === b.rays.length;
    out.rays = b.rays.map((q, i) => {
      const p = same && a.rays[i][4] === q[4] ? a.rays[i] : q;
      return [mix(p[0], q[0]), mix(p[1], q[1]), mix(p[2], q[2]), mix(p[3], q[3]), q[4]];
    });
  }
  return out;
}

function strokeTrail(ctx, t, off, X, Y) {
  ctx.beginPath();
  let pen = false;
  for (const p of t) {
    if (!p) { pen = false; continue; }
    if (!pen) { ctx.moveTo(X(p[off]), Y(p[off + 1])); pen = true; }
    else ctx.lineTo(X(p[off]), Y(p[off + 1]));
  }
  ctx.stroke();
}

function drawRobot(ctx, x, y, h, r, color, bumpL, bumpR) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-h);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  // bumpers (front half): left is +y in robot frame which is -y on screen
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.strokeStyle = bumpL ? '#ff922b' : 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, -Math.PI / 2, -0.05); ctx.stroke();
  ctx.strokeStyle = bumpR ? '#ff922b' : 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0.05, Math.PI / 2); ctx.stroke();
  // heading
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(r * 0.75, 0); ctx.lineTo(r * 0.25, -r * 0.3); ctx.lineTo(r * 0.25, r * 0.3); ctx.closePath(); ctx.fill();
  ctx.restore();
}
