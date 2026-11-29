/* Stage 3840x2160 yang di-scale ke viewport + perakit slide dari manifest layer. */
(function () {
  const M = window.BD_MANIFEST;
  const SW = 3840, SH = 2160;
  const layerURL = key => `assets/layers/${key}.webp`;
  const flatURL = id => `assets/flat/${id}.webp`;

  // Kotak video (ruang 3840): di antara logo atas & footer
  const VBOX = { x: 661, y: 330, w: 2518, h: 1460, pad: 50 };

  function fit(stage) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / SW, vh / SH);
    const ox = (vw - SW * s) / 2, oy = (vh - SH * s) / 2;
    stage.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
    return s;
  }

  function allAssetURLs() {
    const set = new Set();
    for (const s of Object.values(M.slides)) for (const l of s.layers) if (l.key) set.add(layerURL(l.key));
    // gambar flat (1920x1080 per slide) tidak di-preload: hanya dipakai di mode Flat dan akan menggusur cache dekode layer
    set.add("assets/fx/card-shadow.webp"); set.add("assets/fx/postmark.webp");
    return [...set];
  }

  const decoded = new Map();
  async function preload(onProgress) {
    const urls = allAssetURLs();
    let done = 0;
    await Promise.all(urls.map(async u => {
      const img = new Image();
      img.decoding = 'async';
      img.src = u;
      try { await img.decode(); decoded.set(u, img); } catch (e) { console.warn('gagal decode', u); }
      done++; onProgress && onProgress(done / urls.length);
    }));
  }

  function el(tag, cls, style) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (style) Object.assign(e.style, style);
    return e;
  }
  function box(l, ox = 0, oy = 0) {
    return { left: (l.x - ox) + 'px', top: (l.y - oy) + 'px', width: l.w + 'px', height: l.h + 'px' };
  }
  function imgEl(key) {
    const i = el('img');
    i.src = layerURL(key); i.alt = ''; i.draggable = false; i.decoding = 'sync';
    return i;
  }

  function layerNode(l, ox, oy) {
    const L = el('div', 'L k-' + l.kind, box(l, ox, oy));
    L.dataset.kind = l.kind;
    const A = el('div', 'A');
    L.appendChild(A);
    if (l.kind === 'shell') {
      const sh = el('img', 'fx-shadow'); sh.src = 'assets/fx/card-shadow.webp'; sh.alt = '';
      A.appendChild(sh);
      A.appendChild(el('div', 'shell-bg'));
      return L;
    }
    if (l.kind === 'winner') {
      const flip = el('div', 'flip');
      const front = el('div', 'face front'); front.appendChild(imgEl(l.key));
      const back = el('div', 'face back'); back.innerHTML = window.BDFx.winnerBackSVG();
      flip.append(front, back);
      A.appendChild(flip);
      return L;
    }
    A.appendChild(imgEl(l.key));
    if (l.text) { const t = el('div', 'ltext ' + (l.text.cls || '')); t.innerHTML = l.text.html; A.appendChild(t); }
    if (l.kind === 'frame' || l.kind === 'border') {
      const sh = el('div', 'shine');
      const m = `url(${layerURL(l.key)})`;
      sh.style.webkitMaskImage = m; sh.style.maskImage = m;
      sh.appendChild(el('i'));
      A.appendChild(sh);
    }
    if (l.kind === 'seal') L.insertBefore(el('div', 'glow'), A);
    return L;
  }

  // Build slide DOM untuk satu item rundown
  function build(item, opts = {}) {
    const slideId = item.slide;
    const root = el('div', 'slide');
    const out = { el: root, item, slideId, layers: [], template: 'card', tweens: [] };

    if (slideId === 'VIDEO') return buildVideo(item, out);
    if (slideId === 'CUSTOM') return buildCustom(item, out);
    if (slideId === 'CERT') return buildCert(item, out);

    const def = M.slides[slideId];
    if (!def) { root.appendChild(el('div', 'missing')); return out; }
    out.template = def.template;
    const flat = opts.mode === 'flat' || def.mode === 'flat';
    if (flat) {
      out.template = 'flat';
      const L = el('div', 'L k-bg', { left: 0, top: 0, width: SW + 'px', height: SH + 'px' });
      const A = el('div', 'A'); const i = el('img'); i.src = flatURL(slideId); i.alt = '';
      A.appendChild(i); L.appendChild(A); root.appendChild(L);
      out.layers.push({ kind: 'bg', el: L, inner: A });
      return out;
    }
    appendLayers(def.layers, out);
    return out;
  }

  function appendLayers(layers, out, filter) {
    const root = out.el;
    let group = null;
    for (const l of layers) {
      if (filter && !filter(l)) continue;
      if (l.kind === 'shell' || l.kind === 'border' || l.kind === 'fill') {
        if (!group) {
          const s = layers.find(x => x.kind === 'shell') || l;
          group = el('div', 'L k-cardgroup', box(s));
          group.appendChild(el('div', 'A'));
          root.appendChild(group);
          out.layers.push({ kind: 'cardgroup', el: group, inner: group.firstChild, def: s });
          out.cardOrigin = s;
        }
        const n = layerNode(l, out.cardOrigin.x, out.cardOrigin.y);
        group.firstChild.appendChild(n);
        out.layers.push({ kind: l.kind, el: n, inner: n.querySelector('.A'), def: l, inGroup: true });
        continue;
      }
      const n = layerNode(l);
      root.appendChild(n);
      out.layers.push({ kind: l.kind, el: n, inner: n.querySelector('.A'), def: l });
    }
  }

  function buildVideo(item, out) {
    out.template = 'video';
    const base = M.slides.VT09.layers;
    const full = !!item.full;
    appendLayers(base, out, l => l.kind === 'bg' || l.kind === 'frame');
    const v = M.videos[item.video] || {};
    const fr = el('div', 'L k-vframe' + (full ? ' is-full' : ''), full
      ? { left: 0, top: 0, width: SW + 'px', height: SH + 'px' }
      : { left: VBOX.x + 'px', top: VBOX.y + 'px', width: VBOX.w + 'px', height: VBOX.h + 'px' });
    const A = el('div', 'A');
    if (!full) { const sh = el('img', 'fx-shadow'); sh.src = 'assets/fx/card-shadow.webp'; sh.alt = ''; A.appendChild(sh); }
    A.appendChild(el('div', 'vmat'));
    const vw = el('div', 'vwrap');
    const video = el('video', 'vid');
    video.playsInline = true; video.preload = 'auto'; video.controls = false;
    video.setAttribute('disablepictureinpicture', '');
    video.dataset.key = item.video;
    vw.appendChild(video);
    A.appendChild(vw);
    const lab = el('div', 'vlabel'); lab.textContent = v.title || '';
    if (!full) A.appendChild(lab);
    fr.appendChild(A);
    out.el.appendChild(fr);
    out.layers.push({ kind: 'vframe', el: fr, inner: A });
    out.video = video;
    if (!full) {
      appendLayers([
        { kind: 'stamp', key: '15x9bcr', x: VBOX.x + VBOX.w - 300, y: VBOX.y - 150, w: 428, h: 470 },
        { kind: 'seal', key: 'zos8jq', x: VBOX.x + VBOX.w - 230, y: VBOX.y + VBOX.h - 250, w: 342, h: 336 },
      ], out);
      appendLayers(base, out, l => l.kind === 'top');
    }
    return out;
  }

  function buildCustom(item, out) {
    out.template = 'card';
    const c = item.custom || {};
    const base = (M.slides[c.base] || M.slides.VT02).layers;
    const pre = base.filter(l => !['eyebrow', 'title', 'sub'].includes(l.kind));
    const iStamp = pre.findIndex(l => l.kind === 'stamp');
    appendLayers(pre.slice(0, iStamp), out);
    // teks kustom (DOM) disisipkan sebelum stamp agar z-order sama dengan desain
    const t = el('div', 'k-customtext' + (c.base === 'VT13' ? ' aw' : ''), { position: 'absolute', left: '620px', top: '520px', width: '2600px', height: '1150px' });
    const mk = (cls, txt) => { const L = el('div', 'L ' + cls); const A = el('div', 'A'); A.textContent = txt; L.appendChild(A); return L; };
    const eb = mk('k-eyebrow c-eyebrow', c.eyebrow || '');
    const ti = mk('k-title c-title', c.title || item.label || '');
    const su = mk('k-sub c-sub', c.sub || '');
    if (!c.eyebrow) eb.style.display = 'none';
    if (!c.sub) su.style.display = 'none';
    t.append(eb, ti, su);
    out.el.appendChild(t);
    out.layers.push({ kind: 'eyebrow', el: eb, inner: eb.firstChild }, { kind: 'title', el: ti, inner: ti.firstChild }, { kind: 'sub', el: su, inner: su.firstChild });
    appendLayers(pre.slice(iStamp), out);
    return out;
  }

  // Slide sertifikat awarding: latar Awarding (VT13) + sertifikat PNG di bingkai airmail
  const CBOX = { x: 904, y: 330, w: 2032, h: 1460 };
  function buildCert(item, out) {
    out.template = 'cert';
    const base = M.slides.VT13.layers;
    const c = (M.certs || {})[item.cert] || {};
    appendLayers(base, out, l => l.kind === 'bg' || l.kind === 'frame');
    const fr = el('div', 'L k-vframe k-cert', { left: CBOX.x + 'px', top: CBOX.y + 'px', width: CBOX.w + 'px', height: CBOX.h + 'px' });
    const A = el('div', 'A');
    const sh = el('img', 'fx-shadow'); sh.src = 'assets/fx/card-shadow.webp'; sh.alt = ''; A.appendChild(sh);
    A.appendChild(el('div', 'vmat'));
    const w = el('div', 'vwrap cwrap');
    const img = el('img', 'cimg'); img.src = c.src || ''; img.alt = c.title || '';
    w.appendChild(img); A.appendChild(w);
    fr.appendChild(A);
    out.el.appendChild(fr);
    out.layers.push({ kind: 'vframe', el: fr, inner: A });
    appendLayers([
      { kind: 'stamp', key: '15x9bcr', x: CBOX.x + CBOX.w - 300, y: CBOX.y - 150, w: 428, h: 470 },
      { kind: 'seal', key: 'zos8jq', x: CBOX.x - 150, y: CBOX.y + CBOX.h - 250, w: 342, h: 336 },
    ], out);
    appendLayers(base, out, l => l.kind === 'toga' || l.kind === 'medal' || l.kind === 'top');
    return out;
  }

  window.BDStage = { SW, SH, fit, preload, build, layerURL, flatURL, VBOX };
})();
