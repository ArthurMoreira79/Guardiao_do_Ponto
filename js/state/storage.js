(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});
  var STORAGE_KEY = "guardiao_do_ponto_state_v1";
  var listeners = [];
  var currentState = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1) {
          return parsed;
        }
      }
    } catch (err) {
      // Fall back to fresh seed state when storage is unavailable or corrupted
    }
    var seeded = Guardiao.seed.buildSeedState();
    saveState(seeded);
    return seeded;
  }

  function saveState(nextState) {
    currentState = nextState;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (err) {
      // Ignore quota errors in restricted browsing modes
    }
  }

  function getState() {
    if (!currentState) {
      currentState = loadState();
    }
    return currentState;
  }

  function updateState(mutator) {
    var draft = clone(getState());
    var result = mutator(draft);
    var next = result !== undefined ? result : draft;
    saveState(next);
    notify();
    return next;
  }

  function resetState() {
    var seeded = Guardiao.seed.buildSeedState();
    saveState(seeded);
    notify();
    return seeded;
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function (fn) {
        return fn !== listener;
      });
    };
  }

  function notify() {
    var snapshot = getState();
    listeners.forEach(function (fn) {
      fn(snapshot);
    });
  }

  Guardiao.store = {
    getState: getState,
    updateState: updateState,
    resetState: resetState,
    subscribe: subscribe
  };
})(window);
