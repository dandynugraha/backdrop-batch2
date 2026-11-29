/* Sinkronisasi antar-window: BroadcastChannel + localStorage (fallback storage event).
   Juga berisi logika rundown bersama (next/prev/go) yang dipakai control & display. */
(function () {
  const KEY = 'bdb2:state';
  const CH = 'backdrop-batch2';
  const listeners = new Set();
  let bc = null;
  try { bc = new BroadcastChannel(CH); bc.onmessage = e => emit(e.data); } catch (e) { bc = null; }

  function emit(msg) { listeners.forEach(fn => { try { fn(msg); } catch (e) { console.error(e); } }); }

  // fallback: pesan lewat localStorage (kalau BroadcastChannel tidak ada)
  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) {
      try { emit({ type: 'state', fromStorage: true, ...JSON.parse(e.newValue) }); } catch (err) {}
    } else if (e.key === 'bdb2:msg' && e.newValue && !bc) {
      try { emit(JSON.parse(e.newValue)); } catch (err) {}
    }
  });

  function send(msg) {
    if (bc) bc.postMessage(msg);
    else { try { localStorage.setItem('bdb2:msg', JSON.stringify({ ...msg, _n: Math.random() })); } catch (e) {} }
  }

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.state && Array.isArray(s.state.items)) return s; } catch (e) {}
    return null;
  }
  function save(rev, state) {
    try { localStorage.setItem(KEY, JSON.stringify({ rev, state })); } catch (e) {}
  }

  function defaultState() {
    const items = JSON.parse(JSON.stringify((window.BD_RUNDOWN_DEFAULT || { items: [] }).items));
    const first = items.find(i => !i.hidden) || items[0];
    return { items, currentId: first ? first.id : null, mode: 'full', blackout: false, freeze: false, winnerRevealed: false, segStart: Date.now() };
  }

  // ---- logika rundown (murni) ----
  const R = {
    visible(state) { return state.items.filter(i => !i.hidden); },
    idx(state, id = state.currentId) { return state.items.findIndex(i => i.id === id); },
    current(state) { return state.items.find(i => i.id === state.currentId) || null; },
    nextItem(state) {
      const i = R.idx(state);
      for (let k = i + 1; k < state.items.length; k++) if (!state.items[k].hidden) return state.items[k];
      return null;
    },
    prevItem(state) {
      const i = R.idx(state);
      for (let k = i - 1; k >= 0; k--) if (!state.items[k].hidden) return state.items[k];
      return null;
    },
    go(state, id) {
      if (!state.items.some(i => i.id === id)) return state;
      if (id === state.currentId) return state;
      return { ...state, currentId: id, winnerRevealed: false, segStart: Date.now() };
    },
    next(state) {
      const cur = R.current(state);
      if (cur && cur.slide === 'VT15' && !state.winnerRevealed) return { ...state, winnerRevealed: true };
      const n = R.nextItem(state);
      return n ? R.go(state, n.id) : state;
    },
    prev(state) {
      const p = R.prevItem(state);
      return p ? R.go(state, p.id) : state;
    },
    jumpNumber(state, n) {
      const it = state.items[n - 1];
      return it ? R.go(state, it.id) : state;
    },
    standby(state) {
      const it = state.items.find(i => i.slide === 'VT01' && !i.hidden) || state.items.find(i => i.slide === 'VT01');
      return it ? R.go(state, it.id) : state;
    },
  };

  window.BDSync = {
    KEY, send, load, save, defaultState, R,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    uid() { return 'u' + Math.random().toString(36).slice(2, 8); },
  };
})();
