// A simple live line chart for values sent with plot(name, value).

const COLORS = ['#1c7ed6', '#e8590c', '#2f9e44', '#9c36b5', '#c2255c', '#0c8599'];

export class Plot {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clear();
  }

  clear() {
    this.series = new Map();
    this.dirty = true;
  }

  add(points) {
    for (const [name, v, t] of points) {
      if (!Number.isFinite(v)) continue;
      if (!this.series.has(name)) {
        if (this.series.size >= COLORS.length) continue;
        this.series.set(name, []);
      }
      const s = this.series.get(name);
      s.push([t, v]);
      if (s.length > 20000) s.splice(0, 5000);
    }
    if (points.length) this.dirty = true;
  }

  get empty() { return this.series.size === 0; }

  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    const c = this.canvas, ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const rect = c.getBoundingClientRect();
    c.width = Math.max(100, Math.round(rect.width * dpr));
    c.height = Math.max(60, Math.round(rect.height * dpr));
    ctx.clearRect(0, 0, c.width, c.height);
    if (!this.series.size) return;
    let t0 = Infinity, t1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const s of this.series.values()) for (const [t, v] of s) {
      if (t < t0) t0 = t; if (t > t1) t1 = t; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    if (v0 === v1) { v0 -= 1; v1 += 1; }
    if (t0 === t1) t1 = t0 + 1;
    const padV = (v1 - v0) * 0.08; v0 -= padV; v1 += padV;
    const L = 44 * dpr, R = 8 * dpr, T = 18 * dpr, B = 18 * dpr;
    const X = (t) => L + ((t - t0) / (t1 - t0)) * (c.width - L - R);
    const Y = (v) => T + (1 - (v - v0) / (v1 - v0)) * (c.height - T - B);
    ctx.font = `${11 * dpr}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    ctx.fillStyle = '#868e96';
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const v = v0 + ((v1 - v0) * k) / 4;
      ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(c.width - R, Y(v)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(fmt(v), L - 4 * dpr, Y(v));
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(fmt(t0), L, c.height - 4 * dpr);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(t1), c.width - R, c.height - 4 * dpr);
    let k = 0, lx = L;
    for (const [name, s] of this.series) {
      const col = COLORS[k++ % COLORS.length];
      ctx.strokeStyle = col; ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(s.length / 2000));
      for (let i = 0; i < s.length; i += step) (i ? ctx.lineTo(X(s[i][0]), Y(s[i][1])) : ctx.moveTo(X(s[i][0]), Y(s[i][1])));
      ctx.stroke();
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('■ ' + name, lx, 2 * dpr);
      lx += ctx.measureText('■ ' + name).width + 12 * dpr;
    }
  }
}

function fmt(v) {
  const a = Math.abs(v);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  return v.toFixed(2);
}
