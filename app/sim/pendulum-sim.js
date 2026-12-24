// An inverted pendulum on a motor (ported from Tom Groechel's Unity exercise).
// Angle 0 = hanging straight down, 180 = balanced straight up.
//
// Student code:  def step(pendulum): pendulum.set_torque(...)

import { makeRng, clamp, wrapAngle, DEG, RAD } from './util.js?v=79d76439';
import { compile, StudentError } from './python.js?v=79d76439';
import { num } from './format.js?v=79d76439';
import { makeChecks } from './checks.js?v=79d76439';

const DT = 0.002; // physics step
const CONTROL_DT = 0.02; // student code runs 50 times per second

export class PendulumSim {
  constructor(ex, code, opts = {}) {
    this.ex = ex;
    const s = ex.settings;
    this.seed = opts.seed ?? Math.floor(Math.random() * 1e9);
    this.rng = makeRng(this.seed);
    this.sliders = opts.sliders || {};
    this.keys = opts.keys || {};
    this.onLog = opts.onLog || (() => {});
    this.onPlot = opts.onPlot || (() => {});
    this.timeLimit = num(s, 'time-limit', 20);
    this.time = 0;
    this.done = false;
    this.status = 'running';
    this.maxTorque = num(s, 'max-torque', 20);
    this.wind = num(s, 'wind', 0); // constant disturbing torque
    this.g = 9.81; this.len = 1; this.mass = 1; this.damping = 0.05;
    this.pend = {
      angle: num(s, 'start-angle', 0),
      velocity: 0,
      target: num(s, 'target-angle', 180),
      torque: 0,
    };
    const sim = this;
    const p = this.pend;
    this.api = {
      get angle() { return Math.round(p.angle * 1000) / 1000; },
      get velocity() { return Math.round(p.velocity * 1000) / 1000; },
      get target() { return p.target; },
      get time() { return Math.round(sim.time * 1000) / 1000; },
      get dt() { return CONTROL_DT; },
      get maxTorque() { return sim.maxTorque; },
      setTorque(t) { p.torque = clamp(Number(t) || 0, -sim.maxTorque, sim.maxTorque); },
    };
    this.program = compile(code, 'pendulum', {
      get: (name) => sim.api[name],
      act: (name, args) => sim.api[name](...args),
      print: (text) => sim.onLog(text),
      plot: (name, value) => sim.onPlot(name, value, sim.time),
      sliders: this.sliders,
      rng: this.rng,
    });
    if (!this.program.step) throw new StudentError('Your code needs a function called step(pendulum).');
    this.checks = makeChecks(ex.checks, this);
    if (this.program.setup) this.program.setup();
  }

  poke() { this.pend.velocity += (this.rng() < 0.5 ? -1 : 1) * 60; }

  controlStep() {
    if (this.done) return;
    this.program.step();
    const p = this.pend;
    const n = Math.round(CONTROL_DT / DT);
    for (let i = 0; i < n; i++) {
      // angular acceleration = (motor torque + wind - gravity - friction) / inertia
      const th = p.angle * RAD;
      const inertia = this.mass * this.len * this.len;
      const acc = (p.torque + this.wind - this.mass * this.g * this.len * Math.sin(th) - this.damping * p.velocity * RAD) / inertia;
      p.velocity += acc * DEG * DT;
      p.angle += p.velocity * DT;
      this.time += DT;
    }
    p.angle = ((p.angle % 360) + 360) % 360;
    this.onPlot('angle', p.angle, this.time);
    this.onPlot('target', p.target, this.time);
    this.checks.update(this);
    if (this.time >= this.timeLimit - 1e-9) this.finish('time');
    else if (this.checks.allAchieved()) this.finish('success');
  }

  finish(reason) {
    if (this.done) return;
    this.done = true;
    this.checks.finalize(this);
    this.status = this.checks.allPassed() ? 'success' : 'failed';
    this.endReason = reason;
  }

  staticInfo() { return { type: 'pendulum', maxTorque: this.maxTorque }; }

  snapshot() {
    const p = this.pend;
    return {
      time: this.time,
      pendulum: { angle: p.angle, target: p.target, torque: p.torque, wind: this.wind },
      checks: this.checks.report(),
      status: this.status,
      done: this.done,
      metrics: {
        'Time (s)': this.time.toFixed(1),
        'Angle (°)': p.angle.toFixed(1),
        'Error (°)': wrapAngle(p.target - p.angle).toFixed(1),
        'Motor torque': p.torque.toFixed(2),
      },
      sensors: { angle: +p.angle.toFixed(2), velocity: +p.velocity.toFixed(2), target: p.target },
    };
  }
}
