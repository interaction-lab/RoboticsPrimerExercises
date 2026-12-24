// Remembers code and progress in this browser (local storage, not cookies).
// If the browser blocks that, everything still works but is forgotten when
// the page closes.

const memory = {};
export let canSave = true;
try {
  localStorage.setItem('rp-test', '1');
  localStorage.removeItem('rp-test');
} catch { canSave = false; }

export const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return memory[key] ?? null; }
  },
  /** Returns false if it could not be saved. */
  set(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { memory[key] = String(value); return false; }
  },
  remove(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch { /* nothing was saved */ }
  },
};
