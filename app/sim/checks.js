// Goals ("checks") that decide whether an exercise is complete.
//
// In an exercise file each goal is one line, for example:
//   check: reach-goal 0.4
//   check: no-collisions
//   check: wall-band right 0.2 0.6 0.7
//
// Kinds of goals:
//   achieve  - becomes a pass the moment it happens (e.g. reach the goal)
//   maintain - must stay true for the whole run (e.g. never collide)
//   final    - measured over the whole run, decided when time runs out
//
// The run stops early once every "achieve" goal has passed, unless the
// exercise has a "final" goal (then it runs until the time limit).

import { DEG, wrapRad, wrapAngle } from './util.js?v=0b9c3c0f';
import { isWallAt } from './world.js?v=0b9c3c0f';

const n = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));
const teamA = (sim) => sim.robots.filter((r) => r.team === 'A');
const teamB = (sim) => sim.robots.filter((r) => r.team === 'B');

function centroid(rs) {
  const c = { x: 0, y: 0 };
  for (const r of rs) { c.x += r.x; c.y += r.y; }
  c.x /= rs.length || 1; c.y /= rs.length || 1;
  return c;
}
function spread(rs) {
  const c = centroid(rs);
  return rs.reduce((a, r) => a + Math.hypot(r.x - c.x, r.y - c.y), 0) / (rs.length || 1);
}
function sideDistance(sim, rb, side) {
  const dirs = side === 'left' ? [90] : side === 'right' ? [-90] : [90, -90];
  return Math.min(...dirs.map((d) => Math.min(sim.cast(rb, d, 3).d, 3)));
}

/** A goal that must hold continuously for `hold` seconds. */
function holdTracker(hold) {
  let since = null;
  return (ok, t) => {
    if (!ok) { since = null; return false; }
    if (since === null) since = t;
    return t - since >= hold - 1e-9;
  };
}

const CHECKS = {
  'reach-goal': (a) => {
    const R = n(a[0], 0.35);
    return {
      kind: 'achieve',
      label: 'Reach the goal (the green target)',
      update(sim) {
        const g = sim.world.goal;
        const d = Math.min(...teamA(sim).map((r) => Math.hypot(r.x - g.x, r.y - g.y)));
        this.detail = `${d.toFixed(2)} m away`;
        if (d <= R) this.pass();
      },
    };
  },

  'stop-at-goal': (a) => {
    const R = n(a[0], 0.35);
    return {
      kind: 'achieve',
      label: 'Stop on the goal',
      update(sim) {
        const g = sim.world.goal, r = sim.robots[0];
        const d = Math.hypot(r.x - g.x, r.y - g.y);
        this.detail = `${d.toFixed(2)} m away`;
        if (d <= R && r.stillTime >= 0.5) this.pass();
      },
    };
  },

  'no-collisions': (a) => {
    const what = a[0] || 'all';
    return {
      kind: 'maintain',
      label: what === 'walls' ? 'Never bump into walls or obstacles' : 'Never bump into anything',
      update(sim) {
        const c = sim.robots.reduce((s, r) => s + (what === 'walls' ? r.wallCollisions || 0 : r.collisions), 0);
        this.detail = c ? `${c} collision(s)` : 'no collisions so far';
        if (c > 0) this.fail();
      },
    };
  },

  'max-collisions': (a) => {
    const max = n(a[0], 3);
    return {
      kind: 'maintain',
      label: `Bump into things at most ${max} time(s)`,
      update(sim) {
        const c = sim.robots.reduce((s, r) => s + r.collisions, 0);
        this.detail = `${c} so far`;
        if (c > max) this.fail();
      },
    };
  },

  travel: (a) => {
    const d = n(a[0], 5);
    return {
      kind: 'achieve',
      label: `Drive at least ${d} m`,
      update(sim) {
        const p = sim.robots[0].pathLen;
        this.detail = `${p.toFixed(1)} m`;
        if (p >= d) this.pass();
      },
    };
  },

  survive: (a) => {
    const t = n(a[0], 60);
    return {
      kind: 'achieve',
      label: `Keep running for ${t} seconds`,
      update(sim) {
        this.detail = `${Math.min(sim.time, t).toFixed(0)} / ${t} s`;
        if (sim.time >= t - 1e-9) this.pass();
      },
    };
  },

  'stop-at-distance': (a) => {
    const target = n(a[0], 0.5), tol = n(a[1], 0.05);
    return {
      kind: 'achieve',
      label: `Stop ${target} m (± ${tol}) in front of the obstacle`,
      update(sim) {
        const r = sim.robots[0];
        const d = Math.min(sim.cast(r, 0, 8).d, 8);
        this.detail = `front distance ${d.toFixed(2)} m`;
        if (Math.abs(d - target) <= tol && r.stillTime >= 1) this.pass();
      },
    };
  },

  'wall-band': (a) => {
    const side = (a[0] || 'right').toLowerCase();
    const lo = n(a[1], 0.2), hi = n(a[2], 0.6), frac = n(a[3], 0.7), after = n(a[4], 5);
    let good = 0, total = 0;
    return {
      kind: 'final',
      label: `Stay ${lo}–${hi} m from the wall on the ${side === 'either' ? 'side' : side} for ${Math.round(frac * 100)}% of the time`,
      update(sim) {
        const r = sim.robots[0];
        if (sim.time < after || Math.abs((r.vl + r.vr) / 2) < 0.03) return;
        const d = sideDistance(sim, r, side);
        total++;
        if (d >= lo && d <= hi) good++;
        this.detail = `${Math.round((100 * good) / total)}% so far (now ${d.toFixed(2)} m)`;
      },
      finalize() {
        if (total < 50) { this.detail = 'the robot hardly moved'; return this.fail(); }
        return good / total >= frac ? this.pass() : this.fail();
      },
    };
  },

  'face-target': (a) => {
    const maxAng = n(a[0], 15), frac = n(a[1], 0.7), after = n(a[2], 3);
    let good = 0, total = 0;
    return {
      kind: 'final',
      label: `Keep the target within ${maxAng}° of straight ahead ${Math.round(frac * 100)}% of the time`,
      update(sim) {
        if (sim.time < after) return;
        const r = sim.robots[0], m = sim.movers[0];
        const ang = Math.abs(wrapRad(Math.atan2(m.y - r.y, m.x - r.x) - r.h) * DEG);
        total++;
        if (ang <= maxAng) good++;
        this.detail = `${Math.round((100 * good) / total)}% so far`;
      },
      finalize() { return total && good / total >= frac ? this.pass() : this.fail(); },
    };
  },

  'follow-target': (a) => {
    const lo = n(a[0], 0.5), hi = n(a[1], 1.5), frac = n(a[2], 0.7), after = n(a[3], 5);
    let good = 0, total = 0;
    return {
      kind: 'final',
      label: `Stay ${lo}–${hi} m behind the target ${Math.round(frac * 100)}% of the time`,
      update(sim) {
        if (sim.time < after) return;
        const r = sim.robots[0], m = sim.movers[0];
        const d = Math.hypot(m.x - r.x, m.y - r.y);
        total++;
        if (d >= lo && d <= hi) good++;
        this.detail = `${Math.round((100 * good) / total)}% so far (now ${d.toFixed(2)} m)`;
      },
      finalize() { return total && good / total >= frac ? this.pass() : this.fail(); },
    };
  },

  'return-home': (a) => {
    const R = n(a[0], 0.5), minTravel = n(a[1], 4);
    return {
      kind: 'achieve',
      label: `Drive at least ${minTravel} m and stop back where you started`,
      update(sim) {
        const r = sim.robots[0];
        const d = Math.hypot(r.x - r.start.x, r.y - r.start.y);
        const odoErr = Math.hypot(r.odo.x, r.odo.y); // where odometry *thinks* it is vs start
        this.detail = `${r.pathLen.toFixed(1)} m driven, ${d.toFixed(2)} m from start (odometry thinks ${odoErr.toFixed(2)} m)`;
        if (r.pathLen >= minTravel && d <= R && r.stillTime >= 0.5) this.pass();
      },
    };
  },

  coverage: (a) => {
    const f = n(a[0], 0.6);
    return {
      kind: 'achieve',
      label: `Clean ${Math.round(f * 100)}% of the floor`,
      update(sim) {
        const c = sim.coverageFraction();
        this.detail = `${(100 * c).toFixed(1)}%`;
        if (c >= f) this.pass();
      },
    };
  },

  'map-quality': (a) => {
    const explored = n(a[0], 0.6), accuracy = n(a[1], 0.9);
    let last = -10;
    return {
      kind: 'achieve',
      label: `Map at least ${Math.round(explored * 100)}% of the open floor, ${Math.round(accuracy * 100)}% correctly`,
      update(sim) {
        if (sim.time - last < 1) return;
        last = sim.time;
        const g = sim.occupancy;
        if (!g || !g.used) { this.detail = 'nothing mapped yet'; return; }
        const w = sim.world;
        let freeTotal = 0, freeMarked = 0, marked = 0, correct = 0;
        const truthWall = (i, j) => isWallAt(w, (i + 0.5) * g.res, (j + 0.5) * g.res) || w.circles.some((o) => Math.hypot((i + 0.5) * g.res - o.x, (j + 0.5) * g.res - o.y) < o.r + 0.05);
        const nearWall = (i, j) => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (truthWall(i + di, j + dj)) return true; return false; };
        const nearFree = (i, j) => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (!truthWall(i + di, j + dj)) return true; return false; };
        for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
          const v = g.cells[j * g.nx + i];
          const wall = truthWall(i, j);
          if (!wall) { freeTotal++; if (v === 1) freeMarked++; }
          if (v === 0) continue;
          marked++;
          if ((v === 2 && nearWall(i, j)) || (v === 1 && (!wall || nearFree(i, j)))) correct++;
        }
        const ex = freeMarked / Math.max(1, freeTotal), acc = correct / Math.max(1, marked);
        this.detail = `${Math.round(100 * ex)}% explored, ${Math.round(100 * acc)}% correct`;
        if (ex >= explored && acc >= accuracy) this.pass();
      },
    };
  },

  aggregate: (a) => {
    const S = n(a[0], 0.8), hold = n(a[1], 3);
    const h = holdTracker(hold);
    return {
      kind: 'achieve',
      label: `Gather together (average distance to the group's center under ${S} m for ${hold} s)`,
      update(sim) {
        const s = spread(teamA(sim));
        this.detail = `average distance ${s.toFixed(2)} m`;
        if (h(s < S, sim.time)) this.pass();
      },
    };
  },

  disperse: (a) => {
    const D = n(a[0], 1.5), hold = n(a[1], 3);
    const h = holdTracker(hold);
    return {
      kind: 'achieve',
      label: `Spread out (every robot more than ${D} m from all others for ${hold} s)`,
      update(sim) {
        const rs = teamA(sim);
        let m = Infinity;
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) m = Math.min(m, Math.hypot(rs[i].x - rs[j].x, rs[i].y - rs[j].y));
        this.detail = `closest pair ${m.toFixed(2)} m apart`;
        if (h(m > D, sim.time)) this.pass();
      },
    };
  },

  flock: (a) => {
    const align = n(a[0], 0.8), S = n(a[1], 2), hold = n(a[2], 5);
    const h = holdTracker(hold);
    return {
      kind: 'achieve',
      label: `Flock: stay together (within ${S} m of the center) and head the same way for ${hold} s`,
      update(sim) {
        const rs = teamA(sim);
        let cx = 0, cy = 0;
        for (const r of rs) { cx += Math.cos(r.h); cy += Math.sin(r.h); }
        const pol = Math.hypot(cx, cy) / rs.length;
        const s = spread(rs);
        const moving = rs.every((r) => (r.vl + r.vr) / 2 > 0.05);
        this.detail = `alignment ${(pol * 100).toFixed(0)}%, average distance ${s.toFixed(2)} m`;
        if (h(pol >= align && s <= S && moving, sim.time)) this.pass();
      },
    };
  },

  catch: (a) => {
    const R = n(a[0], 0.45);
    return {
      kind: 'achieve',
      label: 'A predator (red) catches a prey robot (blue)',
      update(sim) {
        let m = Infinity;
        for (const p of teamA(sim)) for (const q of teamB(sim)) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y));
        this.detail = `closest ${m.toFixed(2)} m`;
        if (m <= R) this.pass();
      },
    };
  },

  herd: (a) => {
    const R = n(a[0], 1.5), hold = n(a[1], 2);
    const h = holdTracker(hold);
    return {
      kind: 'achieve',
      label: `Herd every blue robot to within ${R} m of the goal`,
      update(sim) {
        const g = sim.world.goal;
        const sheep = teamB(sim);
        const inside = sheep.filter((r) => Math.hypot(r.x - g.x, r.y - g.y) <= R).length;
        this.detail = `${inside} of ${sheep.length} at the goal`;
        if (h(inside === sheep.length, sim.time)) this.pass();
      },
    };
  },

  'group-travel': (a) => {
    const D = n(a[0], 4);
    let c0 = null;
    return {
      kind: 'achieve',
      label: `Move the whole group at least ${D} m`,
      update(sim) {
        const c = centroid(teamA(sim));
        if (!c0) c0 = c;
        const d = Math.hypot(c.x - c0.x, c.y - c0.y);
        this.detail = `${d.toFixed(1)} m`;
        if (d >= D) this.pass();
      },
    };
  },

  'reach-light': (a) => {
    const R = n(a[0], 0.6);
    return {
      kind: 'achieve',
      label: 'Reach the light',
      update(sim) {
        const r = sim.robots[0];
        const d = Math.min(...sim.world.lights.map((L) => Math.hypot(L.x - r.x, L.y - r.y)));
        this.detail = `${d.toFixed(2)} m away`;
        if (d <= R) this.pass();
      },
    };
  },

  park: (a) => {
    const R = n(a[0], 0.15), tol = n(a[1], 10);
    return {
      kind: 'achieve',
      label: `Park on the goal (within ${R} m) facing the same way you started (± ${tol}°)`,
      update(sim) {
        const r = sim.robots[0], g = sim.world.goal;
        const d = Math.hypot(r.x - g.x, r.y - g.y);
        const dh = Math.abs(wrapRad(r.h - r.start.h) * DEG);
        this.detail = `${d.toFixed(2)} m away, heading off by ${dh.toFixed(0)}°`;
        if (d <= R && dh <= tol && r.stillTime >= 0.5) this.pass();
      },
    };
  },

  'ir-calibration': (a) => {
    const maxCm = n(a[0], 3);
    return {
      kind: 'achieve',
      label: `Your ir_to_meters() is accurate to within ${maxCm} cm`,
      update(sim) {
        if (this.status !== 'pending') return;
        const fn = sim.robots[0].program.ir_to_meters;
        if (!fn) { this.detail = 'write a function called ir_to_meters(raw)'; return this.fail(); }
        let worst = 0;
        for (let cm = 12; cm <= 75; cm += 3) {
          const raw = Math.round(7236.53 / (cm + 4) - 10.2077);
          const got = Number(fn(raw)) * 100;
          if (!Number.isFinite(got)) { worst = Infinity; break; }
          worst = Math.max(worst, Math.abs(got - cm));
        }
        this.detail = `largest error ${worst === Infinity ? 'not a number' : worst.toFixed(1) + ' cm'}`;
        return worst <= maxCm ? this.pass() : this.fail();
      },
    };
  },

  'sonar-calibration': (a) => {
    const maxCm = n(a[0], 2);
    return {
      kind: 'final',
      label: `Your sonar_to_meters() is accurate to within ${maxCm} cm`,
      update() {},
      finalize(sim) {
        const fn = sim.robots[0].program.sonar_to_meters;
        if (!fn) { this.detail = 'write a function called sonar_to_meters(robot, raw)'; return this.fail(); }
        let worst = 0;
        for (let m = 0.1; m <= 3; m += 0.1) {
          const got = Number(fn(Math.round(m * 5800)));
          worst = Math.max(worst, Number.isFinite(got) ? Math.abs(got - m) * 100 : Infinity);
        }
        this.detail = `largest error ${worst.toFixed(1)} cm`;
        return worst <= maxCm ? this.pass() : this.fail();
      },
    };
  },

  'learned-episodes': (a) => {
    const k = n(a[0], 5);
    return {
      kind: 'achieve',
      label: `Succeed in ${k} learning episodes in a row`,
      update(sim) {
        const e = sim.episodes;
        let streak = 0;
        for (let i = e.length - 1; i >= 0 && e[i].success; i--) streak++;
        this.detail = `${e.length} episodes, current streak ${streak}`;
        if (streak >= k) this.pass();
      },
    };
  },

  'pendulum-upright': (a) => {
    const tol = n(a[0], 3), hold = n(a[1], 3);
    const h = holdTracker(hold);
    return {
      kind: 'achieve',
      label: `Hold the pendulum within ${tol}° of the target for ${hold} s`,
      update(sim) {
        const err = Math.abs(wrapAngle(sim.pend.angle - sim.pend.target));
        this.detail = `error ${err.toFixed(1)}°`;
        if (h(err <= tol, sim.time)) this.pass();
      },
    };
  },

  'kmeans-converged': () => ({
    kind: 'achieve',
    label: 'k-means finishes with every point in its nearest cluster and every mean at its cluster center',
    update(sim) {
      this.detail = sim.km.message || '';
      if (sim.km.valid) this.pass();
    },
  }),

  'kmeans-init-from-points': () => ({
    kind: 'achieve',
    label: 'init_means() starts each mean on a randomly chosen data point',
    update(sim) {
      if (sim.km.initFromPoints === undefined) return;
      if (sim.km.initFromPoints) this.pass();
      else { this.detail = 'the starting means are not data points'; this.fail(); }
    },
  }),
};

export const CHECK_NAMES = Object.keys(CHECKS);

export function makeChecks(specs, sim) {
  const list = [];
  for (const spec of specs) {
    const make = CHECKS[spec.name];
    if (!make) throw new Error(`Unknown check "${spec.name}" in the exercise file. Known checks: ${CHECK_NAMES.join(', ')}`);
    const c = make(spec.args, sim);
    c.status = c.kind === 'maintain' ? 'ok' : 'pending';
    c.detail = c.detail || '';
    c.pass = function () { if (this.status !== 'fail') this.status = 'pass'; };
    c.fail = function () { this.status = 'fail'; };
    list.push(c);
  }
  return {
    list,
    update(sim) {
      for (const c of list) if (c.status === 'pending' || c.status === 'ok') c.update(sim);
    },
    finalize(sim) {
      for (const c of list) {
        if (c.kind === 'final' && c.status === 'pending') c.finalize(sim);
        else if (c.kind === 'maintain' && c.status === 'ok') c.status = 'pass';
        else if (c.status === 'pending') c.status = 'fail';
      }
    },
    allAchieved() {
      const achieve = list.filter((c) => c.kind === 'achieve');
      if (!achieve.length || list.some((c) => c.kind === 'final')) return false;
      return achieve.every((c) => c.status === 'pass') && !list.some((c) => c.status === 'fail');
    },
    allPassed() { return list.length > 0 && list.every((c) => c.status === 'pass'); },
    report() { return list.map((c) => ({ label: c.label, status: c.status, detail: c.detail, kind: c.kind })); },
  };
}
