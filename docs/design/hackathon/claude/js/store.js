/* A tiny immutable store: every update produces a new state object. */
(function (NS) {
  'use strict';

  /**
   * @template S
   * @param {S} initial
   * @returns {{ get: () => S, set: (patch: Partial<S> | ((s: S) => Partial<S>)) => void, subscribe: (fn: (s: S, prev: S) => void) => () => void }}
   */
  function createStore(initial) {
    let state = Object.freeze({ ...initial });
    const listeners = new Set();
    return {
      get: () => state,
      set(patch) {
        const next = typeof patch === 'function' ? patch(state) : patch;
        if (!next) return;
        const changed = Object.keys(next).some((k) => next[k] !== state[k]);
        if (!changed) return;
        const prev = state;
        state = Object.freeze({ ...state, ...next });
        listeners.forEach((fn) => fn(state, prev));
      },
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    };
  }

  NS.createStore = createStore;
})(window.HYS = window.HYS || {});
