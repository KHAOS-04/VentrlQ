/** Whether the 3D stage should sit above page content (used only by the processing overlay). */
let elevated = false;
const listeners = new Set<() => void>();

export const stageLayer = {
  get: () => elevated,
  set(v: boolean) {
    if (v === elevated) return;
    elevated = v;
    listeners.forEach((l) => l());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
