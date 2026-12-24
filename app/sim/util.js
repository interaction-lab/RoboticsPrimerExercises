// Small math helpers shared by the simulator, the checks, and student code.
// Angles visible to students are in DEGREES; positive angles turn LEFT
// (counter-clockwise). Internally the simulator uses radians.

export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;

/** Seeded random number generator (mulberry32) so runs can be repeated. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const rng = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.gauss = () => {
    let u = 0;
    while (u === 0) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  };
  rng.range = (lo, hi) => lo + (hi - lo) * rng();
  return rng;
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Wrap an angle in degrees to the range (-180, 180]. */
export function wrapAngle(deg) {
  let a = ((((deg + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
}

/** Wrap an angle in radians to (-PI, PI]. */
export function wrapRad(r) {
  let a = r % (2 * Math.PI);
  if (a <= -Math.PI) a += 2 * Math.PI;
  if (a > Math.PI) a -= 2 * Math.PI;
  return a;
}

export const hypot = Math.hypot;

/** Distance from point (px,py) to segment (ax,ay)-(bx,by). */
export function pointSegDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy;
  let t = L2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
