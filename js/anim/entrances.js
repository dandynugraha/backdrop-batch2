/* Entrance choreography per template. build() langsung men-set state awal (from-tween immediateRender)
   dan mengembalikan timeline paused; transisi memanggil .play() saat wipe ±60%. */
(function () {
  let shakeEl = null;
  function shake(amp = 6, dur = 0.12) {
    if (!shakeEl) return;
    gsap.fromTo(shakeEl, { x: 0, y: 0 }, {
      keyframes: [{ x: -amp, y: amp * 0.5, duration: dur / 4 }, { x: amp, y: -amp * 0.4, duration: dur / 4 }, { x: -amp * 0.5, y: amp * 0.3, duration: dur / 4 }, { x: 0, y: 0, duration: dur / 4 }],
      ease: 'none', overwrite: true,
    });
  }

  const get = (s, k) => s.layers.filter(l => l.kind === k && !l.inGroup);

  function stampSlap(tl, L, at) {
    tl.fromTo(L, { scale: 1.6, rotation: 25, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.32, ease: 'back.out(2.6)', immediateRender: true }, at)
      .call(() => shake(5, 0.12), null, at + 0.16);
  }
  function sealDrop(tl, L, at) {
    tl.fromTo(L, { y: -520, opacity: 0, scaleX: 1, scaleY: 1 }, { y: 0, opacity: 1, duration: 0.34, ease: 'power2.in', immediateRender: true }, at)
      .to(L, { scaleY: 0.82, scaleX: 1.12, duration: 0.08, transformOrigin: '50% 100%', ease: 'power1.out' }, at + 0.34)
      .to(L, { scaleY: 1, scaleX: 1, duration: 0.55, ease: 'elastic.out(1,0.4)' }, at + 0.42);
  }
  function togaThrow(tl, L, at, fromRight) {
    const dx = fromRight ? 900 : -900;
    tl.fromTo(L, { x: dx, y: 320, rotation: fromRight ? 360 : -360, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.85, ease: 'power1.out', immediateRender: true }, at)
      .to(L, { keyframes: [{ y: -180, duration: 0.45, ease: 'power2.out' }, { y: 0, duration: 0.4, ease: 'power2.in' }] }, at)
      .to(L, { scaleY: 0.85, scaleX: 1.1, duration: 0.07, transformOrigin: '50% 100%' }, at + 0.85)
      .to(L, { scaleY: 1, scaleX: 1, duration: 0.45, ease: 'elastic.out(1,0.45)' }, at + 0.92);
  }
  function pop(tl, L, at) {
    tl.fromTo(L, { scale: 0, opacity: 0 }, { keyframes: [{ scale: 1.08, opacity: 1, duration: 0.3, ease: 'power2.out' }, { scale: 1, duration: 0.15, ease: 'power1.inOut' }], immediateRender: true }, at);
  }
  function titleWipe(tl, L, at) {
    tl.fromTo(L, { clipPath: 'inset(100% -5% -5% -5%)', y: 40, skewY: 4 }, { clipPath: 'inset(-20% -5% -20% -5%)', y: 0, skewY: 0, duration: 0.7, ease: 'power3.out', immediateRender: true }, at);
  }
  function fadeUp(tl, L, at, dy = 20, d = 0.5) {
    tl.fromTo(L, { opacity: 0, y: dy }, { opacity: 1, y: 0, duration: d, ease: 'power2.out', immediateRender: true }, at);
  }

  const T = {
    card(s, tl) {
      const g = get(s, 'cardgroup')[0];
      if (g) tl.fromTo(g.el, { y: 260, rotationX: 35, scale: 0.92, opacity: 0, transformPerspective: 2000, transformOrigin: '50% 100%' },
        { y: 0, rotationX: 0, scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(1.2)', immediateRender: true }, 0);
      get(s, 'eyebrow').forEach(l => pop(tl, l.el, 0.5));
      get(s, 'title').forEach(l => titleWipe(tl, l.el, 0.62));
      get(s, 'sub').forEach(l => fadeUp(tl, l.el, 0.95));
      get(s, 'stamp').forEach((l, i) => stampSlap(tl, l.el, 1.1 + i * 0.12));
      get(s, 'seal').forEach(l => sealDrop(tl, l.el, 1.3));
      get(s, 'toga').forEach(l => togaThrow(tl, l.el, 1.15, false));
      get(s, 'medal').forEach(l => tl.fromTo(l.el, { rotation: -50, y: -300, opacity: 0, transformOrigin: '50% 0%' }, { rotation: 0, y: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1,0.45)', immediateRender: true }, 1.4));
    },
    speaker(s, tl) {
      get(s, 'sbd').forEach((l, i) => tl.fromTo(l.el, { x: -500, rotation: -12, scale: 0.85, opacity: 0 },
        { x: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'power3.out', immediateRender: true }, i * 0.1));
      get(s, 'photo').forEach((l, i) => tl.fromTo(l.el, { y: 400, opacity: 0 }, { y: 0, opacity: 1, duration: 1.0, ease: 'expo.out', immediateRender: true }, 0.25 + i * 0.1));
      get(s, 'scard').forEach((l, i) => tl.fromTo(l.el, { x: 500, rotation: 4, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.3)', immediateRender: true }, 0.5 + i * 0.1));
      get(s, 'tape').forEach(l => tl.fromTo(l.el, { scaleX: 0, rotation: -6, transformOrigin: '0% 50%' }, { scaleX: 1, rotation: 0, duration: 0.3, ease: 'power2.out', immediateRender: true }, 1.15));
    },
    standby(s, tl) {
      const byX = a => a.slice().sort((p, q) => p.def.x - q.def.x);
      const sbd = byX(get(s, 'sbd')), ph = byX(get(s, 'photo')), sc = byX(get(s, 'scard'));
      sbd.forEach((l, i) => tl.fromTo(l.el, { x: -500, rotation: -12, scale: 0.85, opacity: 0 }, { x: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.8, ease: 'power3.out', immediateRender: true }, i * 0.18));
      ph.forEach((l, i) => tl.fromTo(l.el, { y: 400, opacity: 0 }, { y: 0, opacity: 1, duration: 1.0, ease: 'expo.out', immediateRender: true }, 0.35 + i * 0.18));
      sc.forEach((l, i) => tl.fromTo(l.el, { x: 400, rotation: 5, opacity: 0, scale: 1.1 }, { x: 0, rotation: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.6)', immediateRender: true }, 0.8 + i * 0.15));
      get(s, 'lockup').forEach(l => tl.fromTo(l.el, { x: 1100, opacity: 0 }, { x: 0, opacity: 1, duration: 1.0, ease: 'bounce.out', immediateRender: true }, 0.9));
      get(s, 'info').forEach(l => { tl.fromTo(l.el, { scale: 1.5, opacity: 0, rotation: -3 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.22, ease: 'power4.in', immediateRender: true }, 1.55); tl.call(() => shake(5, 0.12), null, 1.77); });
      get(s, 'stamp').forEach((l, i) => stampSlap(tl, l.el, 1.8 + i * 0.15));
      get(s, 'toga').forEach(l => togaThrow(tl, l.el, 1.9, true));
      get(s, 'medal').forEach(l => tl.fromTo(l.el, { rotation: -50, y: -200, opacity: 0, transformOrigin: '50% 0%' }, { rotation: 0, y: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1,0.45)', immediateRender: true }, 2.0));
    },
    nominee(s, tl) {
      get(s, 'eyebrow').forEach(l => pop(tl, l.el, 0));
      get(s, 'cat').forEach(l => titleWipe(tl, l.el, 0.15));
      get(s, 'nominee').forEach((l, i) => {
        const cx = 1920 - (l.def.x + l.def.w / 2);
        const rot = [-14, 0, 14][i] || 0;
        tl.fromTo(l.el, { x: cx, y: 1300, rotation: rot * -1, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.1)', immediateRender: true }, 0.35 + i * 0.15);
      });
    },
    winner(s, tl) {
      const w = get(s, 'winner')[0];
      if (w) {
        const flip = w.inner.querySelector('.flip');
        gsap.set(flip, { rotationY: s.revealed ? 0 : 180 });
        tl.fromTo(w.el, { y: -260, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.3)', immediateRender: true }, 0);
      }
      get(s, 'toga').forEach(l => togaThrow(tl, l.el, 0.5, false));
      get(s, 'stamp').forEach(l => stampSlap(tl, l.el, 0.7));
      get(s, 'medal').forEach(l => {
        if (s.revealed) tl.fromTo(l.el, { opacity: 0 }, { opacity: 1, duration: 0.4, immediateRender: true }, 0.4);
        else gsap.set(l.el, { opacity: 0 });
      });
    },
    video(s, tl) {
      get(s, 'vframe').forEach(l => tl.fromTo(l.el, { y: 220, scale: 0.92, rotationX: 20, opacity: 0, transformPerspective: 2400 }, { y: 0, scale: 1, rotationX: 0, opacity: 1, duration: 0.85, ease: 'back.out(1.2)', immediateRender: true }, 0));
      get(s, 'stamp').forEach(l => stampSlap(tl, l.el, 0.75));
      get(s, 'seal').forEach(l => sealDrop(tl, l.el, 0.9));
    },
    cert(s, tl) {
      get(s, 'vframe').forEach(l => {
        tl.fromTo(l.el, { y: 260, scale: 0.7, rotation: -5, opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.4)', immediateRender: true }, 0)
          .call(() => shake(6, 0.14), null, 0.55);
      });
      get(s, 'stamp').forEach(l => stampSlap(tl, l.el, 0.8));
      get(s, 'seal').forEach(l => sealDrop(tl, l.el, 0.95));
      get(s, 'toga').forEach(l => togaThrow(tl, l.el, 0.7, false));
      get(s, 'medal').forEach(l => tl.fromTo(l.el, { rotation: -50, y: -300, opacity: 0, transformOrigin: '50% 0%' }, { rotation: 0, y: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1,0.45)', immediateRender: true }, 1.0));
    },
    flat(s, tl) { /* tanpa entrance; transisi crossfade */ },
  };

  function build(s) {
    const tl = gsap.timeline({ paused: true });
    try { (T[s.template] || T.card)(s, tl); }
    catch (e) { console.warn('entrance error', e); tl.clear(); s.layers.forEach(l => gsap.set(l.el, { clearProps: 'all' })); }
    s.tweens.push(tl);
    return tl;
  }

  function revealWinner(s, spotlight) {
    const w = get(s, 'winner')[0];
    if (!w || s.revealed) return;
    s.revealed = true;
    const flip = w.inner.querySelector('.flip');
    const tl = gsap.timeline();
    tl.to(w.el, { scale: 1.06, duration: 0.25, ease: 'power2.out' })
      .to(flip, { rotationY: 0, duration: 1.0, ease: 'power3.inOut' }, 0.1)
      .to(w.el, { scale: 1, duration: 0.6, ease: 'back.out(2)' }, 0.9)
      .call(() => shake(6, 0.14), null, 1.0);
    if (spotlight) tl.fromTo(spotlight, { opacity: 0, '--spx': '-20%' }, { keyframes: [{ opacity: 1, duration: 0.2 }, { '--spx': '120%', duration: 1.4, ease: 'power2.inOut' }, { opacity: 0, duration: 0.3 }] }, 0.6);
    get(s, 'medal').forEach(l => tl.fromTo(l.el, { opacity: 0, rotation: -70, y: -400, transformOrigin: '50% 0%' }, { opacity: 1, rotation: 0, y: 0, duration: 1.4, ease: 'elastic.out(1,0.35)' }, 1.0));
    s.tweens.push(tl);
  }

  window.BDEnter = { build, revealWinner, shake, setShakeEl(e) { shakeEl = e; } };
})();
