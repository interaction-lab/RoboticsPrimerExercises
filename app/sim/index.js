// Entry point: pick the right simulator for an exercise.
import { RobotSim } from './robot-sim.js?v=0b9c3c0f';
import { PendulumSim } from './pendulum-sim.js?v=0b9c3c0f';
import { KMeansSim } from './kmeans-sim.js?v=0b9c3c0f';
import { resetPrograms } from './python.js?v=0b9c3c0f';

export { parseExercise, parseCatalog } from './format.js?v=0b9c3c0f';
export { StudentError, initPython, pythonNeedsReload } from './python.js?v=0b9c3c0f';

/** Start a run of the student's Python code. Await initPython() once before this. */
export function createSimulation(ex, code, opts) {
  resetPrograms();
  const kind = (ex.settings.world || 'map').toLowerCase();
  if (kind === 'pendulum') return new PendulumSim(ex, code, opts);
  if (kind === 'kmeans') return new KMeansSim(ex, code, opts);
  return new RobotSim(ex, code, opts);
}

/** Run a simulation as fast as possible until it finishes (used by tests). */
export function runToEnd(sim, maxSteps = 1e6) {
  let steps = 0;
  while (!sim.done && steps++ < maxSteps) sim.controlStep();
  return sim;
}
