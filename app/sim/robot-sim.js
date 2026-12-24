// The mobile-robot simulator: a top-down 2D world with one or more
// differential-drive robots similar to the iRobot Create used in the
// original Robotics Primer Workbook.
//
// Student code (Python) is called 10 times per second:   def step(robot): ...
// Physics runs 50 times per second.

import { parseMap, isWall, cellOf, cellCenter, circleWallContact, rayWall, rayCircle, distToTape, knownGrid, isWallAt } from './world.js?v=0b9c3c0f';
import { makeRng, clamp, wrapAngle, wrapRad, DEG, RAD } from './util.js?v=0b9c3c0f';
import { compile, StudentError } from './python.js?v=0b9c3c0f';
import { num, list, parseGraph } from './format.js?v=0b9c3c0f';
import { makeChecks } from './checks.js?v=0b9c3c0f';

export const ROBOT_RADIUS = 0.17;
export const WHEEL_BASE = 0.26;
export const MAX_WHEEL = 0.5; // m/s
export const MAX_TURN = 180; // deg/s
const PHYS_DT = 0.02;
// Sensor values are sent to Python as lists, in this order.
const ROUND = ['front', 'frontLeft', 'frontRight', 'left', 'right', 'back'];
const PACK = {
  bumper: ['left', 'right'], ir: ROUND, irRaw: ROUND, sonar: ['front', 'left', 'right'], sonarRaw: ['front', 'left', 'right'],
  light: ['left', 'right'], floor: ['left', 'center', 'right'], odometry: ['x', 'y', 'heading'], position: ['x', 'y', 'heading'],
  goal: ['x', 'y', 'distance', 'bearing'], neighbors: [['id', 'team', 'distance', 'bearing', 'heading']],
  camera: (v) => v.blobs.map((b) => [b.color, b.x, b.size]),
  places: (v) => Object.fromEntries(Object.entries(v).map(([k, p]) => [k, [p.x, p.y]])),
  keys: (v) => ['up', 'down', 'left', 'right', 'space', 'w', 'a', 's', 'd'].map((k) => !!v[k]),
  cellOf: ['row', 'col'], cellCenter: ['x', 'y'],
};
function pack(v, how) {
  if (v === null || v === undefined) return null;
  if (typeof how === 'function') return how(v);
  return Array.isArray(how[0]) ? v.map((x) => how[0].map((k) => x[k])) : how.map((k) => v[k]);
}
const pyName = (name) => name.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const SENSOR_NAMES = { gps: 'position', irraw: 'ir_raw', sonarraw: 'sonar_raw' };
const CONTROL_EVERY = 5; // physics steps per control step -> 0.1 s

const ALL_SENSORS = ['bumper', 'ir', 'irraw', 'sonar', 'sonarraw', 'laser', 'camera', 'light', 'floor', 'odometry', 'gps', 'goal', 'neighbors', 'grid'];

const IR_DIRS = { front: 0, frontLeft: 45, frontRight: -45, left: 90, right: -90, back: 180 };
const SONAR_DIRS = { front: 0, left: 90, right: -90 };
// Sharp GP2D12 model from the original workbook calibration: R = m'/(V + b') - k
const IR_M = 7236.53, IR_B = 10.2077, IR_K = 4;
const SONAR_US_PER_M = 5800; // SRF05: 58 microseconds per cm

export class RobotSim {
  constructor(ex, code, opts = {}) {
    this.ex = ex;
    this.s = ex.settings;
    this.seed = opts.seed ?? Math.floor(Math.random() * 1e9);
    this.rng = makeRng(this.seed);
    this.sliders = opts.sliders || {};
    this.keys = opts.keys || {};
    this.onLog = opts.onLog || (() => {});
    this.onPlot = opts.onPlot || (() => {});
    this.world = parseMap(ex.map, num(this.s, 'cell', 0.5));
    this.timeLimit = num(this.s, 'time-limit', 60);
    this.time = 0;
    this.physSteps = 0;
    this.done = false;
    this.error = null;
    this.status = 'running';
    this.overlays = { paths: [], cells: [], dirty: true };
    this.sensorsAllowed = list(this.s, 'sensors');
    this.holonomic = (this.s.robot || '').toLowerCase() === 'holonomic';
    this.wheelBias = num(this.s, 'wheel-bias', 0);
    this.cmdDelay = num(this.s, 'command-delay', 0);
    this.noise = num(this.s, 'noise', 1);
    this.odomError = num(this.s, 'odometry-error', 0.03);
    this.neighborRange = num(this.s, 'neighbor-range', 3);
    this.graph = parseGraph(ex.graph);
    this.episodeType = (this.s['episode-type'] || '').toLowerCase() || null;
    this.episodeLength = num(this.s, 'episode-length', 30);
    this.episodes = [];
    this.coverage = null;
    this.occupancy = null;
    this.trueGrid = null;

    // ---- movers (a person or a leader robot that follow waypoints) ----
    const moverSpeed = num(this.s, 'mover-speed', 0.25);
    this.movers = this.world.movers.map((m, i) => ({
      ...m,
      id: i,
      h: 0,
      r: m.kind === 'person' ? 0.2 : ROBOT_RADIUS,
      color: m.kind === 'person' ? (this.s['person-color'] || 'green') : 'silver',
      speed: moverSpeed,
      wp: 0,
      keyboard: (this.s.mover || '').toLowerCase() === 'keyboard',
    }));

    // ---- robots ----
    let starts = this.world.starts;
    if (this.episodeType) starts = starts.slice(0, 1);
    this.robots = starts.map((st, i) => this.makeRobot(st, i));
    this.episodeStarts = this.world.starts.filter((s) => s.team === 'A');
    if (this.s.coverage !== undefined || ex.checks.some((c) => c.name === 'coverage')) this.initCoverage();

    // ---- compile one copy of the student program per robot ----
    for (const rb of this.robots) {
      rb.program = compile(code, 'robot', this.pythonHost(rb));
      if (!rb.program.step) throw new StudentError('Your code needs a function called step(robot).');
    }
    this.checks = makeChecks(ex.checks, this);
    for (const rb of this.robots) if (rb.program.setup) rb.program.setup();
  }

  // ------------------------------------------------------------ robots
  makeRobot(st, i) {
    const heading = st.heading ?? this.rng.range(-180, 180);
    const rb = {
      id: i,
      team: st.team,
      x: st.x, y: st.y, h: heading * RAD,
      start: { x: st.x, y: st.y, h: heading * RAD },
      vl: 0, vr: 0, vy: 0, // actual wheel speeds (and sideways speed if holonomic)
      cmd: { v: 0, w: 0, vy: 0 },
      cmdQueue: [],
      bumpL: false, bumpR: false, contact: false,
      collisions: 0,
      pathLen: 0,
      trail: [],
      odo: { x: 0, y: 0, h: 0 },
      odoScaleL: 1 + this.odomError * this.rng.gauss(),
      odoScaleR: 1 + this.odomError * this.rng.gauss(),
      requests: [],
      winner: null,
      stillTime: 0,
      episodeStart: 0,
      onLineTime: 0,
      episodeSteps: 0,
      sensorCache: {},
    };
    rb.api = this.makeApi(rb);
    return rb;
  }

  resetRobotPose(rb) {
    const choices = this.episodeStarts.length ? this.episodeStarts : [rb.start];
    const st = choices[Math.floor(this.rng() * choices.length)];
    const jitter = num(this.s, 'episode-jitter', 15);
    const h = (st.heading ?? this.rng.range(-180, 180)) + this.rng.range(-jitter, jitter);
    rb.x = st.x; rb.y = st.y; rb.h = h * RAD;
    rb.vl = rb.vr = rb.vy = 0;
    rb.cmd = { v: 0, w: 0, vy: 0 };
    rb.cmdQueue = [];
    rb.bumpL = rb.bumpR = rb.contact = false;
    rb.odo = { x: 0, y: 0, h: 0 };
    rb.stillTime = 0;
    rb.onLineTime = 0;
    rb.episodeSteps = 0;
    rb.trail.push(null); // break in trail
  }

  // What the Python program may use. Names here are the JavaScript ones; the
  // Python names (ir_raw, set_wheels...) are defined in python.js.
  pythonHost(rb) {
    const sim = this, api = rb.api;
    const prefix = this.robots.length > 1 || this.world.starts.length > 1 ? `[robot ${rb.id}] ` : '';
    const extra = {
      showPath: (pts, color) => sim.setOverlay('paths', rb.id, pts, color),
      highlightCells: (cells, color) => sim.setOverlay('cells', rb.id, cells, color),
      setFree: (x, y) => sim.getOccupancy().setFree(x, y),
      setOccupied: (x, y) => sim.getOccupancy().setOccupied(x, y),
      getCell: (x, y) => sim.getOccupancy().get(x, y),
    };
    return {
      get: (name) => (name === 'irSampleData' ? IR_SAMPLE_DATA : PACK[name] ? pack(api[name], PACK[name]) : api[name]),
      act: (name, args) => {
        const out = (extra[name] || api[name])(...args);
        return PACK[name] ? pack(out, PACK[name]) : out;
      },
      print: (text) => sim.onLog(prefix + text),
      plot: (name, value) => { if (rb.id === 0) sim.onPlot(name, value, sim.time); },
      sliders: this.sliders,
      rng: this.rng,
    };
  }

  getOccupancy() {
    if (!this.occupancy) this.occupancy = new OccupancyGrid(this.world, 0.1);
    return this.occupancy;
  }

  setOverlay(kind, id, items, color) {
    const arr = (items || []).map((p) => Array.isArray(p) ? { x: p[0], y: p[1], row: p[0], col: p[1] } : p);
    this.overlays[kind] = this.overlays[kind].filter((o) => o.id !== id);
    this.overlays[kind].push({ id, items: arr, color: color || null });
    this.overlays.dirty = true;
  }

  // The `robot` object handed to step(robot).
  makeApi(rb) {
    const sim = this;
    const allowed = (g) => !this.sensorsAllowed || this.sensorsAllowed.includes(g);
    const api = {};
    const sensor = (name, group, fn) => {
      Object.defineProperty(api, name, {
        enumerable: true,
        get() {
          if (!allowed(group)) {
            throw new Error(`This robot has no "${pyName(name)}" sensor in this exercise. Available: ${sim.sensorsAllowed.map((g) => SENSOR_NAMES[g] || g).join(', ')}`);
          }
          const c = rb.sensorCache;
          if (!(name in c)) c[name] = fn();
          return c[name];
        },
      });
    };

    // --- actions ---
    api.drive = (linear, angular = 0) => {
      linear = Number(linear) || 0; angular = Number(angular) || 0;
      sim.command(rb, { v: linear, w: angular * RAD, vy: 0 });
    };
    api.stop = () => sim.command(rb, { v: 0, w: 0, vy: 0 });
    api.setWheels = (left, right) => {
      left = clamp(Number(left) || 0, -MAX_WHEEL, MAX_WHEEL);
      right = clamp(Number(right) || 0, -MAX_WHEEL, MAX_WHEEL);
      sim.command(rb, { v: (left + right) / 2, w: (right - left) / WHEEL_BASE, vy: 0 });
    };
    api.driveHolonomic = (forward, sideways, angular = 0) => {
      if (!sim.holonomic) throw new Error('This robot has ordinary wheels, so it cannot drive sideways. (drive_holonomic only works on the holonomic robot.)');
      sim.command(rb, { v: Number(forward) || 0, vy: Number(sideways) || 0, w: (Number(angular) || 0) * RAD });
    };
    api.request = (linear, angular, priority = 0, label = '') => {
      rb.requests.push({ linear, angular, priority: Number(priority), label: String(label || '') });
    };
    api.endEpisode = (success = false) => { rb.endEpisodeRequest = { success: !!success, reason: 'your code ended it' }; };

    // --- identity & time ---
    Object.defineProperty(api, 'id', { get: () => rb.id, enumerable: true });
    Object.defineProperty(api, 'team', { get: () => rb.team, enumerable: true });
    Object.defineProperty(api, 'time', { get: () => round(sim.time, 3), enumerable: true });
    Object.defineProperty(api, 'dt', { get: () => PHYS_DT * CONTROL_EVERY, enumerable: true });
    Object.defineProperty(api, 'keys', { get: () => sim.keys, enumerable: true });
    Object.defineProperty(api, 'episode', { get: () => sim.episodes.length + 1, enumerable: true });
    Object.defineProperty(api, 'speed', { get: () => round((rb.vl + rb.vr) / 2, 3), enumerable: true });

    // --- sensors ---
    sensor('bumper', 'bumper', () => ({ left: rb.bumpL, right: rb.bumpR }));
    sensor('ir', 'ir', () => mapObj(IR_DIRS, (d) => sim.irRange(rb, d)));
    sensor('irRaw', 'irraw', () => mapObj(IR_DIRS, (d) => sim.irRaw(rb, d)));
    sensor('sonar', 'sonar', () => mapObj(SONAR_DIRS, (d) => sim.sonarRange(rb, d)));
    sensor('sonarRaw', 'sonarraw', () => mapObj(SONAR_DIRS, (d) => Math.round(sim.sonarRange(rb, d) * SONAR_US_PER_M)));
    sensor('laser', 'laser', () => sim.laser(rb).ranges);
    sensor('laserIntensity', 'laser', () => sim.laser(rb).intensity);
    sensor('camera', 'camera', () => ({ blobs: sim.cameraBlobs(rb) }));
    sensor('light', 'light', () => sim.lightSensors(rb));
    sensor('floor', 'floor', () => sim.floorSensors(rb));
    sensor('odometry', 'odometry', () => ({ x: round(rb.odo.x, 4), y: round(rb.odo.y, 4), heading: round(wrapAngle(rb.odo.h * DEG), 2) }));
    sensor('position', 'gps', () => ({ x: round(rb.x, 4), y: round(rb.y, 4), heading: round(wrapAngle(rb.h * DEG), 2) }));
    sensor('goal', 'goal', () => sim.goalInfo(rb));
    sensor('neighbors', 'neighbors', () => sim.neighbors(rb));
    sensor('grid', 'grid', () => knownGrid(sim.world));
    sensor('places', 'grid', () => ({ ...sim.world.places }));
    sensor('graph', 'grid', () => JSON.parse(JSON.stringify(sim.graph)));
    Object.defineProperty(api, 'cellSize', { get: () => sim.world.cell, enumerable: true });
    api.cellOf = (x, y) => { const p = typeof x === 'object' ? x : { x, y }; return cellOf(sim.world, p.x, p.y); };
    api.cellCenter = (row, col) => { const p = typeof row === 'object' ? row : { row, col }; return cellCenter(sim.world, p.row, p.col); };
    return api;
  }

  command(rb, cmd) {
    if (this.cmdDelay > 0) rb.cmdQueue.push({ t: this.time + this.cmdDelay, cmd });
    else rb.cmd = cmd;
    rb.explicitCmd = true;
  }

  // ------------------------------------------------------------ sensors
  /** Cast a ray from the robot; returns {d, hit} where hit describes the object. */
  cast(rb, angleDeg, maxRange, fromX, fromY, opts = {}) {
    const a = rb.h + angleDeg * RAD;
    const dx = Math.cos(a), dy = Math.sin(a);
    const x = fromX ?? rb.x + Math.cos(a) * ROBOT_RADIUS;
    const y = fromY ?? rb.y + Math.sin(a) * ROBOT_RADIUS;
    const wr = rayWall(this.world, x, y, dx, dy, maxRange);
    let best = wr.t, hit = wr.t < Infinity ? { kind: 'wall', nx: wr.nx, ny: wr.ny } : null;
    for (const o of this.world.circles) {
      const t = rayCircle(x, y, dx, dy, o.x, o.y, o.r);
      if (t < best) { best = t; hit = { kind: o.kind, obj: o }; }
    }
    for (const m of this.movers) {
      const t = rayCircle(x, y, dx, dy, m.x, m.y, m.r);
      if (t < best) { best = t; hit = { kind: m.kind, obj: m }; }
    }
    for (const o of this.robots) {
      if (o === rb && !opts.includeSelf) continue;
      const t = rayCircle(x, y, dx, dy, o.x, o.y, ROBOT_RADIUS);
      if (t < best) { best = t; hit = { kind: 'robot', obj: o }; }
    }
    return { d: best, hit, dx, dy, x, y };
  }

  irRange(rb, dir) {
    const r = this.cast(rb, dir, 0.8);
    let d = Math.min(r.d, 0.8) + 0.005 * this.noise * this.rng.gauss();
    this.rayLog(rb, r, Math.min(r.d, 0.8), 'ir');
    return round(clamp(d, 0.1, 0.8), 3);
  }

  irRaw(rb, dir) {
    const r = this.cast(rb, dir, 0.8);
    this.rayLog(rb, r, Math.min(r.d, 0.8), 'ir');
    const cm = clamp(r.d * 100, 10, 80);
    const v = IR_M / (cm + IR_K) - IR_B + 1.5 * this.noise * this.rng.gauss();
    return Math.round(v);
  }

  sonarRange(rb, dir) {
    // A sonar beam is a cone: take the nearest echo over a 20-degree spread.
    // Very slanted surfaces reflect sound away (specular reflection).
    let best = 4;
    let bestRay = null;
    for (const off of [-10, -5, 0, 5, 10]) {
      const r = this.cast(rb, dir + off, 4);
      if (r.d >= 4) continue;
      if (r.hit && r.hit.kind === 'wall') {
        const cosInc = Math.abs(r.dx * r.hit.nx + r.dy * r.hit.ny);
        if (cosInc < Math.cos(75 * RAD)) continue; // echo bounced away
      }
      if (r.d < best) { best = r.d; bestRay = r; }
    }
    if (bestRay) this.rayLog(rb, bestRay, best, 'sonar');
    else this.rayLog(rb, this.cast(rb, dir, 4), 4, 'sonar');
    const d = best + 0.01 * this.noise * this.rng.gauss();
    return round(clamp(d, 0.03, 4), 3);
  }

  laser(rb) {
    if (rb.sensorCache._laser) return rb.sensorCache._laser;
    const ranges = [], intensity = [];
    const lx = rb.x + Math.cos(rb.h) * 0.05, ly = rb.y + Math.sin(rb.h) * 0.05;
    for (let i = 0; i <= 180; i++) {
      const r = this.cast(rb, i - 90, 8, lx, ly);
      const d = Math.min(r.d, 8);
      ranges.push(round(clamp(d + 0.005 * this.noise * this.rng.gauss(), 0.02, 8), 3));
      intensity.push(r.hit && r.hit.kind === 'leader' ? 1 : 0);
      if (i % 6 === 0) this.rayLog(rb, r, d, 'laser');
    }
    return (rb.sensorCache._laser = { ranges, intensity });
  }

  /** Colored objects the camera can see. x: -1 (left edge) .. +1 (right edge). */
  cameraBlobs(rb) {
    const fov = 60;
    const out = [];
    const things = [];
    for (const o of this.world.circles) if (o.kind === 'post') things.push({ x: o.x, y: o.y, r: o.r, color: o.color, ref: o });
    for (const m of this.movers) if (m.kind === 'person') things.push({ x: m.x, y: m.y, r: 0.15, color: m.color, ref: m });
    for (const o of this.robots) if (o !== rb) things.push({ x: o.x, y: o.y, r: ROBOT_RADIUS, color: o.team === 'A' ? 'red' : 'blue', ref: o });
    for (const t of things) {
      const dx = t.x - rb.x, dy = t.y - rb.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6 || dist < 1e-6) continue;
      const bearing = wrapRad(Math.atan2(dy, dx) - rb.h) * DEG;
      if (Math.abs(bearing) > fov / 2) continue;
      // line of sight: nothing closer along the ray
      const r = this.cast(rb, bearing, dist + 0.5, rb.x, rb.y);
      if (r.hit && r.hit.obj !== t.ref && r.d < dist - t.r - 0.02) continue;
      const widthDeg = 2 * Math.atan2(t.r, dist) * DEG;
      out.push({ color: t.color, x: round(-bearing / (fov / 2), 3), size: round(widthDeg / fov, 3) });
    }
    out.sort((a, b) => b.size - a.size);
    return out;
  }

  lightSensors(rb) {
    const read = (dirDeg) => {
      let total = 0.5;
      const a = rb.h + dirDeg * RAD;
      for (const L of this.world.lights) {
        const dx = L.x - rb.x, dy = L.y - rb.y;
        const d = Math.hypot(dx, dy);
        const cos = (dx * Math.cos(a) + dy * Math.sin(a)) / (d || 1);
        if (cos <= 0) continue;
        const wr = rayWall(this.world, rb.x, rb.y, dx / d, dy / d, d);
        if (wr.t < d) continue;
        total += (100 * cos) / (1 + d * d);
      }
      return round(Math.max(0, total + 0.3 * this.noise * this.rng.gauss()), 2);
    };
    return { left: read(40), right: read(-40) };
  }

  floorSensors(rb) {
    const at = (fwd, side) => {
      const x = rb.x + Math.cos(rb.h) * fwd - Math.sin(rb.h) * side;
      const y = rb.y + Math.sin(rb.h) * fwd + Math.cos(rb.h) * side;
      return distToTape(this.world, x, y) < 0.03 ? 1 : 0;
    };
    return { left: at(0.13, 0.04), center: at(0.13, 0), right: at(0.13, -0.04) };
  }

  goalInfo(rb) {
    const g = this.world.goal;
    if (!g) return null;
    const dx = g.x - rb.x, dy = g.y - rb.y;
    return {
      x: round(g.x, 3), y: round(g.y, 3),
      distance: round(Math.hypot(dx, dy), 3),
      bearing: round(wrapRad(Math.atan2(dy, dx) - rb.h) * DEG, 2),
    };
  }

  neighbors(rb) {
    const out = [];
    for (const o of this.robots) {
      if (o === rb) continue;
      const dx = o.x - rb.x, dy = o.y - rb.y;
      const d = Math.hypot(dx, dy);
      if (d > this.neighborRange) continue;
      out.push({
        id: o.id,
        team: o.team,
        distance: round(d, 3),
        bearing: round(wrapRad(Math.atan2(dy, dx) - rb.h) * DEG, 2),
        heading: round(wrapRad(o.h - rb.h) * DEG, 2),
      });
    }
    for (const m of this.movers) {
      const dx = m.x - rb.x, dy = m.y - rb.y;
      const d = Math.hypot(dx, dy);
      if (d > this.neighborRange) continue;
      out.push({ id: 'leader', team: m.kind, distance: round(d, 3), bearing: round(wrapRad(Math.atan2(dy, dx) - rb.h) * DEG, 2), heading: round(wrapRad(m.h - rb.h) * DEG, 2) });
    }
    out.sort((a, b) => a.distance - b.distance);
    return out;
  }

  rayLog(rb, r, d, kind) {
    if (rb.id !== 0 && this.robots.length > 4) return;
    (rb.rays || (rb.rays = [])).push([r.x, r.y, r.x + r.dx * d, r.y + r.dy * d, kind]);
  }

  // ------------------------------------------------------------ simulation
  /** Advance by one control step (0.1 s). */
  controlStep() {
    if (this.done) return;
    for (const rb of this.robots) {
      rb.sensorCache = {};
      rb.rays = [];
      rb.requests = [];
      rb.explicitCmd = false;
      rb.program.step();
      if (rb.requests.length) this.arbitrate(rb);
      rb.episodeSteps++;
    }
    for (let i = 0; i < CONTROL_EVERY; i++) this.physicsStep();
    this.checks.update(this);
    if (this.episodeType) this.updateEpisodes();
    if (this.time >= this.timeLimit - 1e-9) this.finish('time');
    else if (this.checks.allAchieved()) this.finish('success');
  }

  arbitrate(rb) {
    let lin = null, ang = null;
    for (const r of rb.requests) {
      if (r.linear !== null && r.linear !== undefined && (!lin || r.priority < lin.priority)) lin = r;
      if (r.angular !== null && r.angular !== undefined && (!ang || r.priority < ang.priority)) ang = r;
    }
    rb.winner = { linear: lin ? lin.label || `priority ${lin.priority}` : '-', angular: ang ? ang.label || `priority ${ang.priority}` : '-' };
    this.command(rb, { v: lin ? Number(lin.linear) || 0 : 0, w: (ang ? Number(ang.angular) || 0 : 0) * RAD, vy: 0 });
  }

  physicsStep() {
    const dt = PHYS_DT;
    this.time += dt;
    this.physSteps++;
    for (const m of this.movers) this.moveMover(m, dt);
    for (const rb of this.robots) {
      while (rb.cmdQueue.length && rb.cmdQueue[0].t <= this.time + 1e-9) rb.cmd = rb.cmdQueue.shift().cmd;
      // Wheel speeds from the command, limited like real motors.
      let v = rb.cmd.v, w = rb.cmd.w;
      let tl = v - (w * WHEEL_BASE) / 2, tr = v + (w * WHEEL_BASE) / 2;
      const s = Math.max(1, Math.abs(tl) / MAX_WHEEL, Math.abs(tr) / MAX_WHEEL);
      tl /= s; tr /= s;
      tl *= 1 - this.wheelBias; tr *= 1 + this.wheelBias;
      const k = Math.min(1, dt / 0.08); // motors take a moment to speed up
      rb.vl += (tl - rb.vl) * k;
      rb.vr += (tr - rb.vr) * k;
      rb.vy += ((this.holonomic ? clamp(rb.cmd.vy, -MAX_WHEEL, MAX_WHEEL) : 0) - rb.vy) * k;
      const vf = (rb.vl + rb.vr) / 2, wf = (rb.vr - rb.vl) / WHEEL_BASE;
      const nh = rb.h + wf * dt;
      const mh = rb.h + wf * dt * 0.5;
      const dx = (vf * Math.cos(mh) - rb.vy * Math.sin(mh)) * dt;
      const dy = (vf * Math.sin(mh) + rb.vy * Math.cos(mh)) * dt;
      const ox = rb.x, oy = rb.y;
      this.moveRobot(rb, dx, dy, nh);
      const moved = Math.hypot(rb.x - ox, rb.y - oy);
      rb.pathLen += moved;
      rb.stillTime = Math.abs(vf) < 0.01 && Math.abs(wf) < 0.05 ? rb.stillTime + dt : 0;
      // Odometry: integrate wheel encoders, which are slightly wrong.
      const el = rb.vl * rb.odoScaleL * dt, er = rb.vr * rb.odoScaleR * dt;
      const blocked = moved < Math.hypot(dx, dy) * 0.5;
      const slip = blocked ? 0.3 : 1; // wheels spin when pushing against a wall
      const dc = ((el + er) / 2) * slip + 0.002 * this.noise * this.rng.gauss() * Math.abs(vf) * dt * 10;
      const dth = (er - el) / WHEEL_BASE;
      rb.odo.x += dc * Math.cos(rb.odo.h + dth / 2) - rb.vy * dt * Math.sin(rb.odo.h);
      rb.odo.y += dc * Math.sin(rb.odo.h + dth / 2) + rb.vy * dt * Math.cos(rb.odo.h);
      rb.odo.h += dth;
      if (this.physSteps % 5 === 0) {
        const last = rb.trail[rb.trail.length - 1];
        if (!last || Math.hypot(last[0] - rb.x, last[1] - rb.y) > 0.02) {
          const ox2 = rb.start.x + Math.cos(rb.start.h) * rb.odo.x - Math.sin(rb.start.h) * rb.odo.y;
          const oy2 = rb.start.y + Math.sin(rb.start.h) * rb.odo.x + Math.cos(rb.start.h) * rb.odo.y;
          rb.trail.push([round(rb.x, 3), round(rb.y, 3), round(ox2, 3), round(oy2, 3)]);
          if (rb.trail.length > 6000) rb.trail.splice(0, 1000);
        }
      }
      if (this.coverage) this.markCoverage(rb);
    }
  }

  collides(rb, x, y) {
    const wc = circleWallContact(this.world, x, y, ROBOT_RADIUS);
    if (wc) return { px: wc.px, py: wc.py };
    for (const o of this.world.circles) {
      const d = Math.hypot(x - o.x, y - o.y);
      if (d < ROBOT_RADIUS + o.r) return { px: o.x + ((x - o.x) * o.r) / d, py: o.y + ((y - o.y) * o.r) / d };
    }
    for (const m of this.movers) {
      const d = Math.hypot(x - m.x, y - m.y);
      if (d < ROBOT_RADIUS + m.r) return { px: m.x + ((x - m.x) * m.r) / d, py: m.y + ((y - m.y) * m.r) / d, robot: true };
    }
    for (const o of this.robots) {
      if (o === rb) continue;
      const d = Math.hypot(x - o.x, y - o.y);
      if (d < 2 * ROBOT_RADIUS) return { px: (x + o.x) / 2, py: (y + o.y) / 2, robot: true };
    }
    return null;
  }

  moveRobot(rb, dx, dy, nh) {
    // If the robot already overlaps something (it was placed there), let it move out.
    const cur = this.collides(rb, rb.x, rb.y);
    let hit = this.collides(rb, rb.x + dx, rb.y + dy);
    if (cur && hit) {
      const dOld = Math.hypot(rb.x - cur.px, rb.y - cur.py);
      const dNew = Math.hypot(rb.x + dx - hit.px, rb.y + dy - hit.py);
      if (dNew > dOld) hit = null;
    }
    if (!hit) {
      rb.x += dx; rb.y += dy; rb.h = nh;
      rb.bumpL = rb.bumpR = false;
      rb.contact = false;
      return;
    }
    // Contact! Work out which bumper is pressed.
    const ang = wrapRad(Math.atan2(hit.py - rb.y, hit.px - rb.x) - rb.h) * DEG;
    rb.bumpL = ang >= -12 && ang <= 100;
    rb.bumpR = ang <= 12 && ang >= -100;
    if (!rb.contact) {
      rb.collisions++;
      if (hit.robot) rb.robotCollisions = (rb.robotCollisions || 0) + 1;
      else rb.wallCollisions = (rb.wallCollisions || 0) + 1;
    }
    rb.contact = true;
    // Slide along the obstacle: keep only the motion tangent to it.
    const nx = rb.x - hit.px, ny = rb.y - hit.py;
    const nl = Math.hypot(nx, ny) || 1;
    const ux = nx / nl, uy = ny / nl;
    const into = dx * ux + dy * uy;
    if (into < 0) {
      const sx = dx - into * ux, sy = dy - into * uy;
      if (!this.collides(rb, rb.x + sx, rb.y + sy)) { rb.x += sx; rb.y += sy; }
    }
    if (!this.collides(rb, rb.x, rb.y) || this.holonomic) rb.h = nh;
    else rb.h = nh; // turning in place is always allowed for a round robot
  }

  moveMover(m, dt) {
    let vx = 0, vy = 0;
    if (m.keyboard) {
      const k = this.keys;
      const f = (k.w ? 1 : 0) - (k.s ? 1 : 0);
      const t = (k.a ? 1 : 0) - (k.d ? 1 : 0);
      m.h += t * 2.0 * dt;
      vx = Math.cos(m.h) * f * m.speed * 1.5;
      vy = Math.sin(m.h) * f * m.speed * 1.5;
    } else if (this.world.waypoints.length) {
      const wp = this.world.waypoints[m.wp % this.world.waypoints.length];
      const dx = wp.x - m.x, dy = wp.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.08) { m.wp++; return; }
      const want = Math.atan2(dy, dx);
      const diff = wrapRad(want - m.h);
      m.h += clamp(diff, -2.5 * dt, 2.5 * dt);
      const sp = Math.abs(diff) > 1.2 ? 0 : m.speed;
      vx = Math.cos(m.h) * sp; vy = Math.sin(m.h) * sp;
    }
    const nx = m.x + vx * dt, ny = m.y + vy * dt;
    if (circleWallContact(this.world, nx, ny, m.r)) return;
    for (const o of this.world.circles) {
      const dOld = Math.hypot(m.x - o.x, m.y - o.y), dNew = Math.hypot(nx - o.x, ny - o.y);
      if (dNew < m.r + o.r && dNew < dOld) return;
    }
    for (const rb of this.robots) if (Math.hypot(nx - rb.x, ny - rb.y) < m.r + ROBOT_RADIUS) return;
    m.x = nx; m.y = ny;
  }

  // ------------------------------------------------------------ coverage
  initCoverage() {
    const res = 0.1;
    const w = this.world;
    const nx = Math.ceil(w.width / res), ny = Math.ceil(w.height / res);
    const covered = new Uint8Array(nx * ny);
    const free = new Uint8Array(nx * ny);
    let freeCount = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * res, y = (j + 0.5) * res;
      // A spot counts if the robot's body could be over it.
      if (isWallAt(w, x, y)) continue;
      let inside = false;
      for (const o of w.circles) if (Math.hypot(x - o.x, y - o.y) < o.r) inside = true;
      if (inside) continue;
      free[j * nx + i] = 1; freeCount++;
    }
    this.coverage = { res, nx, ny, covered, free, freeCount, count: 0, dirty: true };
  }

  markCoverage(rb) {
    if (rb.team !== 'A') return;
    const c = this.coverage;
    const R = ROBOT_RADIUS;
    const i0 = Math.floor((rb.x - R) / c.res), i1 = Math.floor((rb.x + R) / c.res);
    const j0 = Math.floor((rb.y - R) / c.res), j1 = Math.floor((rb.y + R) / c.res);
    for (let j = Math.max(0, j0); j <= Math.min(c.ny - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(c.nx - 1, i1); i++) {
        const k = j * c.nx + i;
        if (!c.free[k] || c.covered[k]) continue;
        const x = (i + 0.5) * c.res, y = (j + 0.5) * c.res;
        if (Math.hypot(x - rb.x, y - rb.y) <= R) { c.covered[k] = 1; c.count++; c.dirty = true; }
      }
    }
  }

  coverageFraction() {
    // Spots too close to walls for any robot to reach still count against you,
    // so targets in exercises are set a little below 100%.
    return this.coverage ? this.coverage.count / Math.max(1, this.coverage.freeCount) : 0;
  }

  // ------------------------------------------------------------ learning episodes
  updateEpisodes() {
    const rb = this.robots[0];
    const t = this.time - rb.episodeStart;
    let end = rb.endEpisodeRequest || null;
    rb.endEpisodeRequest = null;
    const frontPt = { x: rb.x + Math.cos(rb.h) * 0.13, y: rb.y + Math.sin(rb.h) * 0.13 };
    if (this.episodeType === 'line') {
      const dl = distToTape(this.world, frontPt.x, frontPt.y);
      if (dl < 0.05) rb.onLineTime += PHYS_DT * CONTROL_EVERY;
      if (!end && dl > 0.25) end = { success: false, reason: 'lost the line' };
      if (!end && rb.contact) end = { success: false, reason: 'bumped into something' };
      const g = this.world.goal; // with a goal on the map, the robot has to get there in time
      if (!end && g && Math.hypot(g.x - rb.x, g.y - rb.y) < 0.2) end = { success: true, reason: 'reached the goal' };
      if (!end && t >= this.episodeLength) end = g ? { success: false, reason: 'ran out of time' } : { success: true, reason: 'followed the line for the whole episode' };
    } else if (this.episodeType === 'stop') {
      const front = this.cast(rb, 0, 8).d;
      if (!end && rb.contact) end = { success: false, reason: 'crashed into the wall' };
      if (!end && rb.stillTime >= 1 && rb.episodeSteps > 5) {
        end = front <= 0.7 ? { success: true, reason: `stopped ${front.toFixed(2)} m from the wall` } : { success: false, reason: `stopped too far away (${front.toFixed(2)} m)` };
      }
      if (!end && t >= this.episodeLength) end = { success: false, reason: 'ran out of time' };
    } else if (!end && t >= this.episodeLength) {
      end = { success: true, reason: 'time' };
    }
    if (!end) return;
    const info = {
      number: this.episodes.length + 1,
      success: end.success,
      reason: end.reason,
      duration: round(t, 2),
      onLineFraction: t > 0 ? round(rb.onLineTime / t, 3) : 0,
    };
    this.episodes.push(info);
    if (rb.program.on_episode_end) rb.program.on_episode_end({ result: [info.number, info.success, info.reason, info.duration, info.onLineFraction] });
    this.resetRobotPose(rb);
    rb.episodeStart = this.time;
  }

  finish(reason) {
    if (this.done) return;
    this.done = true;
    this.checks.finalize(this);
    this.status = this.checks.allPassed() ? 'success' : 'failed';
    this.endReason = reason;
  }

  // ------------------------------------------------------------ for the display
  staticInfo() {
    const w = this.world;
    return {
      type: 'robots',
      width: w.width, height: w.height, rows: w.rows, cols: w.cols, cell: w.cell,
      wall: Array.from(w.wall),
      tapeSegs: w.tapeSegs,
      goal: w.goal, places: w.places, lights: w.lights, circles: w.circles,
      waypoints: w.waypoints,
      graph: this.graph,
      robotRadius: ROBOT_RADIUS,
      showOdometry: !!(this.ex.settings['show-odometry'] && this.ex.settings['show-odometry'] !== 'false'),
    };
  }

  snapshot(full = false) {
    const r0 = this.robots[0];
    const snap = {
      time: this.time,
      robots: this.robots.map((rb) => ({
        id: rb.id, team: rb.team, x: rb.x, y: rb.y, h: rb.h,
        bumpL: rb.bumpL, bumpR: rb.bumpR,
        rays: rb.rays || [],
        trail: rb.trail.splice(0, rb.trail.length),
      })),
      movers: this.movers.map((m) => ({ kind: m.kind, x: m.x, y: m.y, h: m.h, r: m.r, color: m.color })),
      checks: this.checks.report(),
      status: this.status,
      done: this.done,
      metrics: this.metrics(),
      sensors: r0 ? this.sensorReadout(r0) : null,
    };
    if (this.overlays.dirty || full) {
      snap.overlays = { paths: this.overlays.paths, cells: this.overlays.cells };
      this.overlays.dirty = false;
    }
    if (this.coverage && (this.coverage.dirty || full)) {
      snap.coverage = { res: this.coverage.res, nx: this.coverage.nx, ny: this.coverage.ny, covered: Array.from(this.coverage.covered) };
      this.coverage.dirty = false;
    }
    if (this.occupancy && (this.occupancy.dirty || full) && this.occupancy.used) {
      snap.occupancy = { res: this.occupancy.res, nx: this.occupancy.nx, ny: this.occupancy.ny, cells: Array.from(this.occupancy.cells) };
      this.occupancy.dirty = false;
    }
    return snap;
  }

  metrics() {
    const r0 = this.robots[0];
    const m = { 'Time (s)': this.time.toFixed(1) };
    if (r0) {
      m['Distance driven (m)'] = r0.pathLen.toFixed(2);
      m['Collisions'] = this.robots.reduce((a, r) => a + r.collisions, 0);
    }
    if (this.coverage) m['Floor covered'] = (100 * this.coverageFraction()).toFixed(1) + '%';
    if (this.episodeType) {
      const n = this.episodes.length;
      m['Episodes finished'] = n;
      const last = this.episodes.slice(-10);
      if (last.length) m['Successes in last 10'] = last.filter((e) => e.success).length + ' / ' + last.length;
    }
    if (this.extraMetrics) Object.assign(m, this.extraMetrics);
    return m;
  }

  sensorReadout(rb) {
    const out = {};
    const allowed = (g) => !this.sensorsAllowed || this.sensorsAllowed.includes(g);
    const c = rb.sensorCache;
    // Only show what was computed this step (what the code looked at), plus basics.
    if (allowed('bumper')) out.bumper = { left: rb.bumpL, right: rb.bumpR };
    for (const k of ['ir', 'irRaw', 'sonar', 'sonarRaw', 'light', 'floor', 'odometry', 'position', 'goal']) if (c[k]) out[k] = c[k];
    if (c.camera) out.camera = c.camera.blobs.slice(0, 4);
    if (c.neighbors) out.neighbors = `${c.neighbors.length} robot(s) nearby`;
    if (c.laser) out.laser = `181 readings; straight ahead = ${c.laser[90]} m`;
    if (rb.winner) out['winning behavior'] = rb.winner;
    out.speed = { linear: round((rb.vl + rb.vr) / 2, 2), turning: round(((rb.vr - rb.vl) / WHEEL_BASE) * DEG, 1) };
    return out;
  }
}

// ------------------------------------------------------------ occupancy grid for mapping
export class OccupancyGrid {
  constructor(world, res) {
    this.res = res;
    this.width = world.width;
    this.height = world.height;
    this.nx = Math.ceil(world.width / res);
    this.ny = Math.ceil(world.height / res);
    this.cells = new Uint8Array(this.nx * this.ny); // 0 unknown, 1 free, 2 occupied
    this.dirty = false;
    this.used = false;
  }
  get cellSize() { return this.res; }
  index(x, y) {
    const i = Math.floor(x / this.res), j = Math.floor(y / this.res);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return -1;
    return j * this.nx + i;
  }
  setFree(x, y) { const k = this.index(x, y); if (k >= 0 && this.cells[k] !== 2) { this.cells[k] = 1; this.dirty = this.used = true; } }
  setOccupied(x, y) { const k = this.index(x, y); if (k >= 0) { this.cells[k] = 2; this.dirty = this.used = true; } }
  get(x, y) { const k = this.index(x, y); return k < 0 ? 'unknown' : ['unknown', 'free', 'occupied'][this.cells[k]]; }
}

// Sample data from the original workbook: [range in cm, raw sensor value]
export const IR_SAMPLE_DATA = [
  [10, 519.9], [12, 447.7], [14, 390.29], [16, 348.6], [18, 315.1], [20, 284.5], [22, 259.89], [24, 247.5],
  [26, 227.5], [28, 210], [30, 197], [32, 187.89], [34, 178.1], [36, 165.1], [38, 161.69], [40, 152.39],
  [42, 149.3], [44, 133.8], [46, 134.5], [48, 132.39], [50, 124], [52, 118.3], [54, 115.19], [56, 106.59],
  [58, 104.69], [60, 107.4], [62, 102.69], [64, 101.59], [66, 98.5], [68, 94.3], [70, 86.19], [72, 83.8],
  [74, 82.9], [76, 86.8], [78, 84.3], [80, 82.69],
];

function mapObj(dirs, fn) {
  const o = {};
  for (const k in dirs) o[k] = fn(dirs[k]);
  return o;
}

function round(v, d) {
  const p = 10 ** d;
  return Math.round(v * p) / p;
}

function fmt(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(round(v, 3));
  if (typeof v === 'string') return v;
  try {
    return JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isInteger(x) ? round(x, 3) : x));
  } catch {
    return String(v);
  }
}

export { fmt };
