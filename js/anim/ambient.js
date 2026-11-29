/* Ambient loop per slide (selalu jalan). Semua tween disimpan di s.tweens agar di-kill saat slide keluar.
   Satuan px = ruang stage 3840. */
(function () {
  const R = (a, b) => a + Math.random() * (b - a);

  function track(s, t) { s.tweens.push(t); return t; }
  function later(s, sec, fn) { const c = gsap.delayedCall(sec, fn); s.tweens.push(c); return c; }

  function start(s, opts = {}) {
    const lite = opts.mode === 'lite';
    const byKind = k => s.layers.filter(l => l.kind === k);
    let stampI = 0;

    // slide video: video jadi fokus → tanpa efek latar yang berat (decoder video dapat jatah GPU/CPU)
    const calm = s.template === 'video';
    for (const l of s.layers) {
      const A = l.inner;
      if (calm && (l.kind === 'bg' || l.kind === 'frame')) continue;
      try {
        switch (l.kind) {
          case 'bg': {
            track(s, gsap.fromTo(A, { scale: 1, x: 0, y: 0 }, { scale: 1.06, x: -36, y: -14, duration: 40, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            const leak = l.el.querySelector('.leak');
            if (leak && !lite) {
              const [l1, l2] = leak.children;
              track(s, gsap.fromTo(l1, { x: 0, y: 0, opacity: 0.55 }, { x: 1300, y: 300, opacity: 0.9, duration: 17, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
              track(s, gsap.fromTo(l2, { x: 0, y: 0, opacity: 0.8 }, { x: -1500, y: 250, opacity: 0.5, duration: 23, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            }
            break;
          }
          case 'frame': case 'border': {
            const sh = A.querySelector('.shine');
            if (!sh || lite) break;
            const every = l.kind === 'frame' ? 12 : 8;
            const band = sh.firstChild;
            const tl = gsap.timeline({ repeat: -1, repeatDelay: every - 1.6, delay: R(1, 4) });
            tl.set(sh, { visibility: 'visible' })
              .fromTo(band, { xPercent: -120 }, { xPercent: 480, duration: 1.6, ease: 'power2.inOut' })
              .set(sh, { visibility: 'hidden' });
            track(s, tl);
            break;
          }
          case 'cardgroup': {
            const sh2 = A.querySelector('.shell-sh2');
            if (sh2) track(s, gsap.fromTo(sh2, { opacity: 0 }, { opacity: 1, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'stamp': {
            const d = R(4, 6);
            gsap.set(A, { y: -8, rotation: -1.5 });
            track(s, gsap.to(A, { y: 8, duration: d, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: stampI * 0.7 }));
            track(s, gsap.to(A, { rotation: 1.5, duration: d * 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: stampI * 0.4 }));
            stampI++;
            break;
          }
          case 'toga': {
            gsap.set(A, { transformOrigin: '50% 50%', rotation: -3 });
            track(s, gsap.to(A, { rotation: 3, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            const toss = () => {
              const tl = gsap.timeline();
              tl.to(A, { y: -60, duration: 0.42, ease: 'power2.out' })
                .to(A, { rotation: '+=360', duration: 0.84, ease: 'power1.inOut' }, 0)
                .to(A, { y: 0, duration: 0.42, ease: 'power2.in' }, 0.42)
                .to(A, { scaleY: 0.8, scaleX: 1.15, duration: 0.08, transformOrigin: '50% 100%' })
                .to(A, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
              track(s, tl);
              later(s, R(17, 23), toss);
            };
            later(s, R(8, 20), toss);
            break;
          }
          case 'medal': {
            gsap.set(A, { transformOrigin: '50% 0%', rotation: -4 });
            track(s, gsap.to(A, { rotation: 4, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'seal': {
            const g = l.el.querySelector('.glow');
            if (g) track(s, gsap.fromTo(g, { opacity: 0.25, scale: 0.92 }, { opacity: 0.75, scale: 1.12, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'photo': {
            track(s, gsap.fromTo(A, { x: -7, y: 0 }, { x: 7, y: -6, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'sbd': {
            track(s, gsap.fromTo(A, { x: 7, y: 0 }, { x: -7, y: 5, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'scard': case 'nominee': {
            track(s, gsap.fromTo(A, { y: -5 }, { y: 5, duration: R(5, 7), ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'lockup': {
            gsap.set(A, { transformOrigin: '60% 90%' });
            track(s, gsap.fromTo(A, { y: -6, rotation: -0.6 }, { y: 6, rotation: 0.6, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
          case 'winner': {
            track(s, gsap.fromTo(A, { y: -6 }, { y: 6, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
            break;
          }
        }
      } catch (e) { console.warn('ambient error', l.kind, e); }
    }

    // VT01 tayang paling lama → aksen periodik supaya tetap hidup
    if (s.template === 'standby') {
      const accents = [
        () => { const st = byKind('stamp'); const t = st[(Math.random() * st.length) | 0]; if (t) track(s, gsap.fromTo(t.el, { scale: 1 }, { keyframes: [{ scale: 1.12, rotation: 6, duration: 0.18, ease: 'power2.out' }, { scale: 1, rotation: 0, duration: 0.6, ease: 'elastic.out(1,0.45)' }] })); },
        () => { const c = byKind('scard'); c.forEach((x, i) => track(s, gsap.fromTo(x.el, { rotation: 0 }, { keyframes: [{ rotation: i ? -2 : 2, duration: 0.25 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1,0.4)' }], delay: i * 0.15 }))); },
        () => { const lk = byKind('lockup')[0]; if (lk) track(s, gsap.fromTo(lk.el, { x: 0 }, { keyframes: [{ x: -14, duration: 0.12 }, { x: 10, duration: 0.12 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }] })); },
        () => { const ph = byKind('photo'); ph.forEach((x, i) => track(s, gsap.fromTo(x.el, { y: 0 }, { keyframes: [{ y: -24, duration: 0.35, ease: 'power2.out' }, { y: 0, duration: 0.7, ease: 'bounce.out' }], delay: i * 0.25 }))); },
      ];
      let k = 0;
      const tick = () => { try { accents[k++ % accents.length](); } catch (e) {} later(s, R(9, 14), tick); };
      later(s, 10, tick);
    }
  }

  // Film grain global: tile noise SVG digeser tiap 80ms
  let grainTimer = 0;
  function startGrain(el) {
    stopGrain();
    el.style.display = '';
    grainTimer = setInterval(() => {
      el.style.transform = `translate3d(${(Math.random() * 600) | 0}px, ${(Math.random() * 600) | 0}px, 0)`;
    }, 80);
  }
  function stopGrain(el) { clearInterval(grainTimer); if (el) el.style.display = 'none'; }

  window.BDAmbient = { start, startGrain, stopGrain };
})();
