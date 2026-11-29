/* Debu cahaya / bokeh: 40 partikel hangat, sangat lambat naik, blur. Bukan confetti. */
(function () {
  let cvs, ctx, parts = [], raf = 0, running = false, last = 0, W = 0, H = 0, dpr = 1;
  const N = 32;
  const COLORS = ['255,244,200', '255,226,180', '255,255,240', '255,210,230'];

  function sprite(color) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(0.35, `rgba(${color},0.55)`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return c;
  }
  const sprites = COLORS.map(sprite);
  // light leak hangat (pengganti 2 layer gradien besar): sprite kecil di-scale besar di canvas
  const leakSprites = ['255,226,120', '255,190,160'].map(c => {
    const k = document.createElement('canvas'); k.width = k.height = 128;
    const g = k.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return k;
  });
  let T = 0;

  function spawn(p, initial) {
    p.x = Math.random() * W;
    p.y = initial ? Math.random() * H : H + 20;
    p.r = (2 + Math.random() * 8) * (W / 1920) * 1.6;
    p.vy = (6 + Math.random() * 14) * (H / 1080);   // px/detik
    p.vx = (Math.random() - 0.5) * 6;
    p.a = 0.12 + Math.random() * 0.3;
    p.ph = Math.random() * Math.PI * 2;
    p.s = sprites[(Math.random() * sprites.length) | 0];
    return p;
  }

  function resize() {
    dpr = 1;
    W = cvs.clientWidth; H = cvs.clientHeight;
    cvs.width = W * dpr; cvs.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    T += dt;
    ctx.globalCompositeOperation = 'source-over';
    const s1 = 0.5 - 0.5 * Math.cos(T / 17 * Math.PI), s2 = 0.5 - 0.5 * Math.cos(T / 23 * Math.PI);
    ctx.globalAlpha = 0.16 + 0.08 * s1;
    ctx.drawImage(leakSprites[0], W * (-0.12 + 0.34 * s1), H * (-0.3 + 0.14 * s1), W * 0.8, H * 0.95);
    ctx.globalAlpha = 0.2 - 0.07 * s2;
    ctx.drawImage(leakSprites[1], W * (0.45 - 0.38 * s2), H * (0.35 + 0.12 * s2), W * 0.7, H * 0.85);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.y -= p.vy * dt;
      p.ph += dt * 0.6;
      p.x += (p.vx + Math.sin(p.ph) * 8) * dt;
      if (p.y < -30) spawn(p, false);
      const tw = 0.75 + 0.25 * Math.sin(p.ph * 1.7);
      ctx.globalAlpha = p.a * tw;
      const d = p.r * 2.6;
      ctx.drawImage(p.s, p.x - d / 2, p.y - d / 2, d, d);
    }
    raf = requestAnimationFrame(frame);
  }

  window.BDParticles = {
    init(canvas) {
      cvs = canvas; ctx = cvs.getContext('2d');
      resize(); window.addEventListener('resize', resize);
      parts = Array.from({ length: N }, () => spawn({}, true));
    },
    start() { if (running || !cvs) return; running = true; last = 0; cvs.style.display = ''; raf = requestAnimationFrame(frame); },
    resize() { if (cvs) resize(); },
    stop(hide) { running = false; cancelAnimationFrame(raf); if (hide && cvs) { cvs.style.display = 'none'; } },
  };
})();
