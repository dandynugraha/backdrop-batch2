/* Display (index.html): tampil fullscreen di videotron, ikut state dari control. */
(function () {
  const { R } = BDSync;
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), slidesEl = $('#slides'), shakeEl = $('#shake');
  const blackoutEl = $('#blackout'), grainEl = $('#grain'), canvas = $('#particles'), spot = $('#spot');
  const M = window.BD_MANIFEST;

  let rev = 0, state = null;
  let shown = null;          // slide object yang tampil
  let busy = false, queued = false;
  let lastPing = 0;
  let fxMode = null;

  // ---------- layout ----------
  function layout() {
    const s = BDStage.fit(stage);
    const r = stage.getBoundingClientRect();
    Object.assign(canvas.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    BDParticles.resize();
    return s;
  }
  window.addEventListener('resize', layout);

  // ---------- state ----------
  function boot() {
    const saved = BDSync.load();
    if (saved) { rev = saved.rev || 0; state = saved.state; }
    else { state = BDSync.defaultState(); rev = 0; }
  }

  function commitLocal(next) {
    if (next === state) return;
    rev = Math.max(rev, (BDSync.load() || {}).rev || 0) + 1;
    BDSync.save(rev, next);
    BDSync.send({ type: 'state', rev, state: next, from: 'display' });
    apply(next);
  }

  BDSync.on(msg => {
    if (!msg || !msg.type) return;
    if (msg.type === 'state') {
      if (msg.from === 'display' && !msg.fromStorage) return;
      if ((msg.rev || 0) <= rev && !msg.force) return;
      rev = msg.rev; apply(msg.state);
    } else if (msg.type === 'ping') {
      lastPing = Date.now();
      BDSync.send({ type: 'pong', t: msg.t, rev, currentId: state && state.currentId, fs: !!document.fullscreenElement, activated: activated });
    } else if (msg.type === 'vcmd') {
      videoCmd(msg.cmd, msg.val);
    }
  });

  const controlAlive = () => Date.now() - lastPing < 5000;

  // ---------- render ----------
  const sig = (item, mode) => item ? JSON.stringify([item.slide, item.video || '', item.cert || '', !!item.full, item.custom || null, mode === 'flat']) : '';
  const SESSION = new Set(['VT06>VT07', 'VT07>VT08']);

  function apply(next) {
    const prev = state;
    state = next;
    setBlackout(!!next.blackout);
    setFreeze(!!next.freeze);
    setMode(next.mode || 'full');
    if (busy) { queued = true; return; }
    render(prev);
  }

  async function render(prevState) {
    const item = R.current(state);
    if (!item) return;
    const want = sig(item, state.mode);
    if (shown && shown.sig === want) {
      shown.item = item;
      if (shown.slideId === 'VT15' && state.winnerRevealed && !shown.revealed) BDEnter.revealWinner(shown, spot);
      return;
    }
    busy = true;
    try {
      const old = shown;
      const s = BDStage.build(item, { mode: state.mode });
      s.sig = want;
      s.revealed = s.slideId === 'VT15' && !!state.winnerRevealed;
      slidesEl.appendChild(s.el);
      // pastikan gambar slide baru sudah ter-decode sebelum animasi
      await Promise.all([...s.el.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : 0));
      const enter = BDEnter.build(s);
      // slide lama dibekukan (ambient-nya tidak perlu jalan saat sedang disobek/ditutup)
      if (old) { old.tweens.forEach(t => { try { t.pause(); } catch (e) {} }); }
      // beri browser beberapa frame untuk me-raster slide baru (di bawah slide lama) sebelum animasi mulai
      for (let k = 0; k < 4; k++) await new Promise(r => requestAnimationFrame(r));
      try { BDAmbient.start(s, { mode: state.mode }); } catch (e) { console.warn(e); }
      shown = s;

      const items = state.items;
      const oi = old ? items.findIndex(i => i.id === old.item.id) : -1;
      const ni = items.findIndex(i => i.id === item.id);
      const backwards = old && oi > -1 && ni < oi;
      const pair = old ? `${old.slideId}>${s.slideId}` : '';
      const quick = state.mode !== 'full';

      if (!old) await BDTrans.crossfade(null, s.el, { progress() {}, play() {} }, 0.01).then(() => enter.play(0));
      else if (quick || backwards) await BDTrans.crossfade(old.el, s.el, enter, quick ? 0.6 : 0.4);
      else if (SESSION.has(pair) || (s.slideId === 'VT17' && old.slideId !== 'VT17')) await BDTrans.amplop(old.el, s.el, enter);
      else await BDTrans.capPos(old.el, s.el, enter);

      if (old) destroy(old);
      calm = !!s.video; applyFx();
      if (s.video) startVideo(s, enter);
    } catch (e) {
      console.error('render error', e);
    } finally {
      busy = false;
      if (queued) { queued = false; render(); }
    }
  }

  function destroy(s) {
    s.tweens.forEach(t => { try { t.kill(); } catch (e) {} });
    s.tweens.length = 0;
    if (s.video) { try { s.video.pause(); s.video.removeAttribute('src'); s.video.load(); } catch (e) {} }
    gsap.killTweensOf(s.el.querySelectorAll('*'));
    s.el.remove();
  }

  // ---------- mode / overlay ----------
  function setBlackout(on) {
    if (blackoutEl._on === on) return;
    blackoutEl._on = on;
    gsap.to(blackoutEl, { opacity: on ? 1 : 0, duration: 0.6, ease: 'power1.inOut' });
  }
  function setFreeze(on) {
    if (setFreeze._on === on) return;
    setFreeze._on = on;
    if (on) { gsap.globalTimeline.pause(); BDParticles.stop(false); BDAmbient.stopGrain(); }
    else { gsap.globalTimeline.resume(); applyFx(); }
  }
  let calm = false; // true saat slide video tayang
  function setMode(m) {
    if (fxMode === m) return;
    fxMode = m;
    document.body.dataset.mode = m;
    applyFx();
  }
  function applyFx() {
    if (fxMode === 'full' && !setFreeze._on && !calm) { BDParticles.start(); }
    else { BDParticles.stop(true); BDAmbient.stopGrain(grainEl); }
  }

  // ---------- video ----------
  const blobURL = {};
  async function preloadVideos() {
    for (const [k, v] of Object.entries(M.videos || {})) {
      try {
        let r = null;
        const key = new URL(v.src, location.href).pathname;
        // simpan ke Cache Storage (dipakai juga oleh service worker) supaya video tetap ada saat offline
        if ('caches' in window) {
          try {
            const c = await caches.open('bdb2-media-v1');
            r = await c.match(key);
            if (!r) { const net = await fetch(v.src); if (!net.ok) throw new Error(net.status); await c.put(key, net.clone()); r = net; }
          } catch (e) { r = null; }
        }
        if (!r) { r = await fetch(v.src); if (!r.ok) throw new Error(r.status); }
        blobURL[k] = URL.createObjectURL(await r.blob());
      } catch (e) { console.warn('video preload gagal', k, e); }
    }
  }

  let vTimer = 0;
  function startVideo(s, enter) {
    const v = s.video, key = v.dataset.key;
    const src = blobURL[key] || (M.videos[key] || {}).src;
    if (!src) return;
    v.src = src;
    v.volume = typeof state.volume === 'number' ? state.volume : 1;
    v.addEventListener('ended', () => {
      sendVStat();
      if (shown !== s) return;
      if (s.item.autoNext) { if (controlAlive()) BDSync.send({ type: 'cmd', cmd: 'next', reason: 'video-ended', id: s.item.id }); else commitLocal(R.next(state)); }
    });
    const delay = Math.max(0.3, Math.min(1.2, enter.duration() - enter.time()));
    setTimeout(() => { if (shown === s && !state.freeze) tryPlay(v); }, delay * 1000);
    clearInterval(vTimer);
    vTimer = setInterval(sendVStat, 500);
  }
  let blocked = false;
  function tryPlay(v) {
    const p = v.play();
    if (p && p.catch) p.then(() => { blocked = false; sendVStat(); }).catch(err => { blocked = err && err.name === 'NotAllowedError'; sendVStat(); });
  }
  function sendVStat() {
    const v = shown && shown.video;
    if (!v) { BDSync.send({ type: 'vstat', id: null }); clearInterval(vTimer); return; }
    BDSync.send({ type: 'vstat', id: shown.item.id, t: v.currentTime, d: v.duration || 0, paused: v.paused, ended: v.ended, blocked, vol: v.volume, muted: v.muted });
  }
  function videoCmd(cmd, val) {
    const v = shown && shown.video;
    if (!v) return;
    if (cmd === 'play') tryPlay(v);
    else if (cmd === 'pause') v.pause();
    else if (cmd === 'toggle') v.paused ? tryPlay(v) : v.pause();
    else if (cmd === 'restart') { v.currentTime = 0; tryPlay(v); }
    else if (cmd === 'seek') v.currentTime = Math.max(0, Math.min(v.duration || 0, +val || 0));
    else if (cmd === 'volume') { v.volume = Math.max(0, Math.min(1, +val)); }
    else if (cmd === 'mute') v.muted = !v.muted;
    sendVStat();
  }

  // ---------- interaksi (fullscreen, keyboard fallback) ----------
  let activated = false;
  async function activate() {
    activated = true;
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
    try { if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(['Escape']); } catch (e) {}
    wake();
    if (blocked && shown && shown.video) tryPlay(shown.video);
  }
  window.addEventListener('pointerdown', () => activate(), true);

  let wakeLock = null;
  async function wake() {
    try { if ('wakeLock' in navigator && (!wakeLock || wakeLock.released)) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

  function act(cmd, arg) {
    if (controlAlive()) { BDSync.send({ type: 'cmd', cmd, arg }); return; }
    let n = state;
    if (cmd === 'next') n = R.next(state);
    else if (cmd === 'prev') n = R.prev(state);
    else if (cmd === 'blackout') n = { ...state, blackout: !state.blackout };
    else if (cmd === 'standby') n = R.standby(state);
    else if (cmd === 'jump') n = R.jumpNumber(state, arg);
    commitLocal(n);
  }

  let digits = '', digitTimer = 0;
  window.addEventListener('keydown', e => {
    const k = e.key;
    if (!activated && k !== 'Shift' && k !== 'Control' && k !== 'Alt') activate();
    if (/^[0-9]$/.test(k)) { digits += k; clearTimeout(digitTimer); digitTimer = setTimeout(() => digits = '', 3000); e.preventDefault(); return; }
    if (k === 'Enter' && digits) { act('jump', parseInt(digits, 10)); digits = ''; e.preventDefault(); return; }
    switch (k) {
      case 'ArrowRight': case ' ': case 'Enter': case 'PageDown': act('next'); break;
      case 'ArrowLeft': case 'PageUp': act('prev'); break;
      case 'b': case 'B': case '.': act('blackout'); break;
      case 's': case 'S': act('standby'); break;
      case 'f': case 'F':
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else activate();
        break;
      case 'Escape': break; // jangan keluar
      default: return;
    }
    e.preventDefault();
  });

  // kursor auto-hide
  let curTimer = 0;
  window.addEventListener('mousemove', () => {
    document.body.classList.remove('nocursor');
    clearTimeout(curTimer); curTimer = setTimeout(() => document.body.classList.add('nocursor'), 1500);
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('selectstart', e => e.preventDefault());

  // elemen yang pernah dianimasikan tetap di layer GPU (tidak di-raster ulang setiap akhir tween)
  gsap.config({ force3D: true });

  // ---------- start ----------
  async function start() {
    layout();
    BDEnter.setShakeEl(shakeEl);
    BDTrans.init($('#fx'));
    BDParticles.init(canvas);
    layout();
    boot();
    const bar = $('#loading .bar i');
    await BDStage.preload(p => { if (bar) bar.style.width = (p * 100).toFixed(0) + '%'; });
    try { await document.fonts.load('60px "Fredoka One"'); } catch (e) {}
    gsap.to('#loading', { autoAlpha: 0, duration: 0.5, delay: 0.1 });
    apply(state);
    BDSync.send({ type: 'hello' });
    wake();
    preloadVideos();
    setTimeout(() => document.body.classList.add('nocursor'), 1500);
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  start();
})();
