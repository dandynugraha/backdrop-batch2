/* Transisi antar-slide: "Cap Pos" (postmark + sobekan perforasi), "Amplop" (pergantian sesi),
   crossfade (prev/jump mundur, mode lite/flat). Juga generator SVG efek (BDFx). */
(function () {
  const SW = 3840, SH = 2160;
  const PURPLE = '#2A1240';

  const BDFx = {
    postmarkSVG() {
      const txt = 'POS KOMPRES · 29 NOV 2026 · BATCH 02 · ';
      return `<svg viewBox="0 0 1400 900" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.55" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/>
    </filter>
    <path id="arc" d="M 450 450 m -265 0 a 265 265 0 1 1 530 0 a 265 265 0 1 1 -530 0"/>
  </defs>
  <g filter="url(#ink)" fill="none" stroke="${PURPLE}">
    <circle cx="450" cy="450" r="330" stroke-width="22"/>
    <circle cx="450" cy="450" r="205" stroke-width="12"/>
    <text font-family="Fredoka One, Raleway, sans-serif" font-size="60" fill="${PURPLE}" stroke="none">
      <textPath href="#arc" startOffset="0" textLength="1640" lengthAdjust="spacing">${txt}</textPath>
    </text>
    <text x="450" y="430" text-anchor="middle" font-family="Fredoka One, sans-serif" font-size="120" fill="${PURPLE}" stroke="none">K</text>
    <text x="450" y="520" text-anchor="middle" font-family="Fredoka One, sans-serif" font-size="58" fill="${PURPLE}" stroke="none">GRADUATION</text>
    ${[0, 1, 2, 3, 4].map(i => `<path d="M 760 ${300 + i * 75} q 80 -40 160 0 t 160 0 t 160 0 t 160 0" stroke-width="20" stroke-linecap="round"/>`).join('')}
  </g>
</svg>`;
    },
    // Mask sobekan perforasi: kiri opaque, tepi miring bergerigi setengah lingkaran, kanan transparan.
    perforationMaskURL() {
      const W = 9000, H = SH, edgeX = 4320, slant = 360, r = 34, step = 96;
      const x0 = edgeX + slant, x1 = edgeX - slant; // atas → bawah
      const len = Math.hypot(x1 - x0, H), n = Math.ceil(len / step);
      const ux = (x1 - x0) / len, uy = H / len; // arah sepanjang tepi
      let d = `M0 0 L${x0} 0 `;
      for (let i = 0; i < n; i++) {
        const t0 = i * step, tm = t0 + step / 2 - r, tm2 = t0 + step / 2 + r, t1 = Math.min(len, (i + 1) * step);
        const p = t => `${(x0 + ux * t).toFixed(1)} ${(uy * t).toFixed(1)}`;
        d += `L${p(Math.min(tm, len))} `;
        if (tm2 <= len) d += `A${r} ${r} 0 0 0 ${p(tm2)} `; // gigitan ke dalam (sisi opaque)
        d += `L${p(t1)} `;
      }
      d += `L0 ${H} Z`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d}" fill="#000"/></svg>`;
      return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
    },
    winnerBackSVG() {
      return `<svg viewBox="0 0 1812 1532" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.07  0 0 0 0 0.25  0 0 0 0.08 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <radialGradient id="pm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5B2A86" stop-opacity=".0"/></radialGradient>
  </defs>
  <rect x="40" y="40" width="1732" height="1452" rx="30" fill="#FFFBEA"/>
  <rect x="40" y="40" width="1732" height="1452" rx="30" filter="url(#paper)"/>
  <rect x="90" y="90" width="1632" height="1352" rx="18" fill="none" stroke="#5B2A86" stroke-width="6" stroke-dasharray="26 18" opacity=".55"/>
  <g transform="translate(906 766) rotate(-14)" fill="none" stroke="#2A1240" opacity=".8">
    <circle r="300" stroke-width="18"/><circle r="200" stroke-width="10"/>
    <text text-anchor="middle" y="-20" font-family="Fredoka One, sans-serif" font-size="110" fill="#2A1240" stroke="none">PEMENANG</text>
    <text text-anchor="middle" y="90" font-family="Fredoka One, sans-serif" font-size="64" fill="#2A1240" stroke="none">BATCH 02 · 2026</text>
  </g>
  <text x="906" y="1380" text-anchor="middle" font-family="Fredoka One, sans-serif" font-size="58" fill="#5B2A86" opacity=".7">dan pemenangnya adalah…</text>
</svg>`;
    },
  };

  let fx = null; // { postmark, envelope, flash }
  function init(fxRoot) {
    fx = {};
    fx.postmark = document.createElement('div');
    fx.postmark.className = 'fx-postmark';
    fx.postmark.innerHTML = '<img src="assets/fx/postmark.webp" alt="" style="width:100%;height:100%;display:block">';
    fxRoot.appendChild(fx.postmark);

    fx.envelope = document.createElement('div');
    fx.envelope.className = 'fx-envelope';
    fx.envelope.innerHTML = `<div class="env-body"><div class="env-stripes"></div><div class="env-addr"><span>KEPADA YTH.</span><b>Komprestasi Batch 02</b><i>Audit Satari · IPB</i></div></div>
      <div class="env-flap"></div><div class="env-seal"><img src="assets/layers/zos8jq.webp" alt=""></div>`;
    fxRoot.appendChild(fx.envelope);
    gsap.set([fx.postmark, fx.envelope], { autoAlpha: 0 });
    // hangatkan raster postmark & amplop sekali saat load supaya pemakaian pertama tidak tersendat
    gsap.set([fx.postmark, fx.envelope], { autoAlpha: 0.001 });
    requestAnimationFrame(() => requestAnimationFrame(() => gsap.set([fx.postmark, fx.envelope], { autoAlpha: 0 })));
  }

  function setMask(el, url) {
    el.style.webkitMaskImage = url; el.style.maskImage = url;
    el.style.webkitMaskSize = `9000px ${SH}px`; el.style.maskSize = `9000px ${SH}px`;
    el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat';
  }
  function clearMask(el) {
    ['webkitMaskImage', 'maskImage', 'webkitMaskSize', 'maskSize', 'webkitMaskRepeat', 'maskRepeat', 'webkitMaskPosition', 'maskPosition'].forEach(p => el.style[p] = '');
  }

  // Semua fungsi: (oldEl|null, newEl, enterTl) → Promise selesai
  function capPos(oldEl, newEl, enterTl) {
    return new Promise(resolve => {
      if (!oldEl) { enterTl.play(0); gsap.fromTo(newEl, { opacity: 0 }, { opacity: 1, duration: 0.4, onComplete: resolve }); return; }
      const pm = fx.postmark;
      // wadah (W, clip persegi) berisi slide lama (I, kontra-geser) -> tepi kanan W = garis sobekan perforasi.
      // Clip sejajar sumbu = murah di GPU (clip miring memaksa mask layer per frame).
      const EDGE = SW + 90;
      const W = document.createElement('div'), I = document.createElement('div'), edge = document.createElement('div');
      W.className = 'tear'; I.className = 'tear-in'; edge.className = 'tear-edge';
      Object.assign(W.style, { left: '0px', top: '0px', width: EDGE + 'px', height: SH + 'px' });
      Object.assign(I.style, { left: '0px', top: '0px', width: SW + 'px', height: SH + 'px' });
      oldEl.parentNode.appendChild(W);          // di atas slide baru
      I.appendChild(oldEl); W.append(I, edge);
      const d = { v: 0 };
      const apply = () => { W.style.transform = `translate3d(${d.v}px,0,0)`; I.style.transform = `translate3d(${-d.v}px,0,0)`; };
      apply();
      const rot = -14 + Math.random() * 18;
      const tl = gsap.timeline({ onComplete: () => { W.remove(); resolve(); } });
      tl.set(pm, { autoAlpha: 1, scale: 1.4, rotation: rot, opacity: 0 })
        .to(pm, { scale: 1, opacity: 0.85, duration: 0.12, ease: 'power4.in' })
        .call(() => BDEnter.shake(7, 0.13))
        .to(d, { v: -(EDGE + 20), duration: 0.9, ease: 'power2.inOut', onUpdate: apply }, 0.2)
        .to(pm, { opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.62)
        .call(() => enterTl.play(0), null, 0.2 + 0.9 * 0.6);
    });
  }

  function amplop(oldEl, newEl, enterTl, swap) {
    return new Promise(resolve => {
      const env = fx.envelope;
      const flap = env.querySelector('.env-flap'), seal = env.querySelector('.env-seal');
      gsap.set(newEl, { opacity: 0 });
      const tl = gsap.timeline({ onComplete: resolve });
      tl.set(env, { autoAlpha: 1, y: SH * 1.05, rotation: 2 })
        .set(flap, { rotationX: 180 })
        .set(seal, { scale: 0, opacity: 0 })
        .to(env, { y: 0, rotation: 0, duration: 0.5, ease: 'power3.out' })
        .to(flap, { rotationX: 0, duration: 0.3, ease: 'power2.in' }, 0.45)
        .to(seal, { scale: 1, opacity: 1, duration: 0.22, ease: 'back.out(3)' }, 0.72)
        .call(() => { BDEnter.shake(5, 0.12); if (oldEl) oldEl.style.opacity = 0; gsap.set(newEl, { opacity: 1 }); swap && swap(); }, null, 0.8)
        .to(env, { y: -SH * 1.1, rotation: -3, duration: 0.6, ease: 'power3.in' }, 1.05)
        .call(() => enterTl.play(0), null, 1.25)
        .set(env, { autoAlpha: 0 });
    });
  }

  function crossfade(oldEl, newEl, enterTl, d = 0.4) {
    return new Promise(resolve => {
      enterTl.progress(1);
      gsap.fromTo(newEl, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: d, ease: 'power2.out', onComplete: resolve });
      if (oldEl) gsap.to(oldEl, { opacity: 0, duration: d, ease: 'power1.out' });
    });
  }

  window.BDFx = BDFx;
  window.BDTrans = { init, capPos, amplop, crossfade };
})();
