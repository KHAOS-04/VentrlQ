/** Set when the API identifies itself as the development mock (health or predict response). */
let mock = false;
const listeners = new Set<() => void>();

export const devMockState = {
  get: () => mock,
  set(v: boolean) {
    if (v === mock) return;
    mock = v;
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
