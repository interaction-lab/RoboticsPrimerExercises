// k-means clustering playground (ported from Tom Groechel's Unity exercise).
//
// The student writes three functions:
//   initMeans(points, k)            -> array of k {x, y}
//   assignPoints(points, means)     -> array: the cluster number of each point
//   updateMeans(points, assignment, k) -> array of k {x, y}
// The playground runs one round of k-means every half second.

import { makeRng, clamp } from './util.js?v=0b9c3c0f';
import { compile, StudentError } from './python.js?v=0b9c3c0f';
import { num } from './format.js?v=0b9c3c0f';
import { makeChecks } from './checks.js?v=0b9c3c0f';
import { fmt } from './robot-sim.js?v=0b9c3c0f';

const toPython = (points) => ({ points: points.map((p) => [p.x, p.y]) });

export class KMeansSim {
  constructor(ex, code, opts = {}) {
    this.ex = ex;
    const s = ex.settings;
    this.seed = opts.seed ?? Math.floor(Math.random() * 1e9);
    this.rng = makeRng(this.seed);
    this.sliders = opts.sliders || {};
    this.keys = opts.keys || {};
    this.onLog = opts.onLog || (() => {});
    this.onPlot = opts.onPlot || (() => {});
    this.timeLimit = num(s, 'time-limit', 30);
    this.roundTime = num(s, 'round-time', 0.5);
    this.time = 0;
    this.done = false;
    this.status = 'running';

    // Make clustered data: a few blobs of points in a 10 x 10 square.
    const nClusters = num(s, 'true-clusters', 4);
    const perCluster = num(s, 'points-per-cluster', 30);
    this.points = [];
    for (let c = 0; c < nClusters; c++) {
      const cx = this.rng.range(1.5, 8.5), cy = this.rng.range(1.5, 8.5);
      const sd = this.rng.range(0.4, 0.9);
      for (let i = 0; i < perCluster; i++) {
        this.points.push({ x: clamp(cx + sd * this.rng.gauss(), 0, 10), y: clamp(cy + sd * this.rng.gauss(), 0, 10) });
      }
    }
    const sim = this;
    this.program = compile(code, 'kmeans', {
      get: () => null,
      act: () => null,
      print: (text) => sim.onLog(text),
      plot: (name, value) => sim.onPlot(name, value, sim.time),
      sliders: this.sliders,
      rng: this.rng,
    });
    for (const f of ['init_means', 'assign_points', 'update_means']) {
      if (!this.program[f]) throw new StudentError(`Your code needs a function called ${f}.`);
    }
    this.k = Math.max(1, Math.round(this.sliders.k ?? num(s, 'k', 3)));
    this.km = { round: 0, valid: false, message: '' };
    this.checks = makeChecks(ex.checks, this);
    this.start();
  }

  start() {
    const means = this.program.init_means(toPython(this.points), this.k);
    this.means = this.cleanMeans(means, 'init_means');
    this.km.initFromPoints = this.means.every((m) => this.points.some((p) => Math.abs(p.x - m.x) < 1e-9 && Math.abs(p.y - m.y) < 1e-9));
    this.assignment = null;
    this.nextRound = this.roundTime;
  }

  cleanMeans(means, fn) {
    if (!Array.isArray(means) || means.length !== this.k) throw new StudentError(`${fn}() must return a list of ${this.k} means, like [(1, 2), ...]. It returned ${means ? fmt(means) : 'None'}`);
    return means.map((m, i) => {
      const [mx, my] = Array.isArray(m) ? m : m && typeof m === 'object' ? [m.x, m.y] : [];
      const x = Number(mx), y = Number(my);
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new StudentError(`${fn}(): mean number ${i} is not a valid (x, y) point (got ${fmt(m)})`);
      return { x, y };
    });
  }

  error(assign, means) {
    let e = 0;
    this.points.forEach((p, i) => { const m = means[assign[i]]; if (m) e += (p.x - m.x) ** 2 + (p.y - m.y) ** 2; });
    return e;
  }

  controlStep() {
    if (this.done) return;
    this.time += 0.1;
    if (this.time + 1e-9 < this.nextRound) return;
    this.nextRound += this.roundTime;
    // One round of k-means: assign, then update.
    const a = this.program.assign_points(toPython(this.points), toPython(this.means));
    if (!Array.isArray(a) || a.length !== this.points.length) throw new StudentError(`assign_points() must return a list with one cluster number per point (${this.points.length} numbers).`);
    const assign = a.map((v) => Number(v));
    if (assign.some((v) => !Number.isInteger(v) || v < 0 || v >= this.k)) throw new StudentError(`assign_points() must give each point a cluster number from 0 to ${this.k - 1}.`);
    const changed = !this.assignment || assign.some((v, i) => v !== this.assignment[i]);
    this.assignment = assign;
    const newMeans = this.cleanMeans(this.program.update_means(toPython(this.points), assign, this.k), 'update_means');
    const moved = newMeans.some((m, i) => Math.hypot(m.x - this.means[i].x, m.y - this.means[i].y) > 1e-9);
    this.means = newMeans;
    this.km.round++;
    const err = this.error(assign, this.means);
    this.km.errorValue = err;
    this.onPlot('total error', err, this.km.round);
    if (!changed && !moved) {
      this.km.converged = true;
      this.validate();
      this.finishSoon = true;
    }
    if (this.finishSoon || this.time >= this.timeLimit) {
      this.checks.update(this);
      this.finish(this.finishSoon ? 'converged' : 'time');
      return;
    }
    this.checks.update(this);
  }

  validate() {
    // Check the student's answer against the definition of a k-means solution.
    const pts = this.points;
    let bad = 0;
    pts.forEach((p, i) => {
      let best = 0, bd = Infinity;
      this.means.forEach((m, j) => { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd - 1e-9) { bd = d; best = j; } });
      const mine = this.means[this.assignment[i]];
      if (Math.hypot(p.x - mine.x, p.y - mine.y) > bd + 1e-6) bad++;
    });
    let badMeans = 0;
    for (let j = 0; j < this.k; j++) {
      const members = pts.filter((_, i) => this.assignment[i] === j);
      if (!members.length) continue;
      const cx = members.reduce((s, p) => s + p.x, 0) / members.length;
      const cy = members.reduce((s, p) => s + p.y, 0) / members.length;
      if (Math.hypot(cx - this.means[j].x, cy - this.means[j].y) > 1e-6) badMeans++;
    }
    this.km.valid = bad === 0 && badMeans === 0;
    this.km.message = this.km.valid
      ? `converged after ${this.km.round} rounds`
      : `${bad} point(s) are not in their nearest cluster, ${badMeans} mean(s) are not at their cluster's center`;
  }

  finish(reason) {
    if (this.done) return;
    this.done = true;
    if (!this.km.converged) this.km.message = 'did not settle down before time ran out';
    this.checks.finalize(this);
    this.status = this.checks.allPassed() ? 'success' : 'failed';
    this.endReason = reason;
  }

  staticInfo() { return { type: 'kmeans', points: this.points }; }

  snapshot() {
    return {
      time: this.time,
      kmeans: { means: this.means, assignment: this.assignment, k: this.k },
      checks: this.checks.report(),
      status: this.status,
      done: this.done,
      metrics: {
        k: this.k,
        Round: this.km.round,
        'Total error': this.km.errorValue !== undefined ? this.km.errorValue.toFixed(2) : '-',
      },
      sensors: null,
    };
  }
}
