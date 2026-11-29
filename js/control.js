/* Control panel operator — source of truth state rundown. */
(function () {
  const { R } = BDSync;
  const M = window.BD_MANIFEST;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let rev = 0, state;
  const undo = [];
  let lastPong = 0, dispInfo = {};

  // ---------- state ----------
  const saved = BDSync.load();
  if (saved) { rev = saved.rev || 0; state = saved.state; }
  else { state = BDSync.defaultState(); rev = 1; BDSync.save(rev, state); }
  // rundown lama (tersimpan sebelum slide awarding ditambahkan): sisipkan item awarding default sekali
  (function migrateAwarding() {
    const def = ((window.BD_RUNDOWN_DEFAULT || {}).items || []).filter(i => /^aw\d/.test(i.id));
    if (!def.length || state.items.some(i => /^aw\d/.test(i.id))) return;
    const list = state.items.slice();
    let at = list.findIndex(i => i.slide === 'VT16');
    if (at < 0) { const a = list.map(i => i.slide).lastIndexOf('VT13'); at = a < 0 ? list.length : a + 1; }
    list.splice(at, 0, ...JSON.parse(JSON.stringify(def)));
    state = { ...state, items: list }; rev += 1; BDSync.save(rev, state);
  })();

  function commit(next, { undoable = true } = {}) {
    if (!next || next === state) return;
    if (undoable) { undo.push(state); if (undo.length > 20) undo.shift(); }
    state = next;
    rev = Math.max(rev, (BDSync.load() || {}).rev || 0) + 1;
    BDSync.save(rev, state);
    BDSync.send({ type: 'state', rev, state, from: 'control' });
    render();
  }
  function broadcast(force) { BDSync.send({ type: 'state', rev, state, from: 'control', force }); }

  const items = () => state.items;
  const updItems = (fn) => commit({ ...state, items: fn(state.items.map(i => ({ ...i }))) });
  const setItem = (id, patch) => updItems(list => list.map(i => i.id === id ? { ...i, ...patch } : i));

  // ---------- aksi ----------
  const A = {
    next() { commit(R.next(state)); },
    prev() { commit(R.prev(state)); },
    go(id) { commit(R.go(state, id)); },
    standby() { commit(R.standby(state)); },
    blackout() { commit({ ...state, blackout: !state.blackout }); },
    freeze() { commit({ ...state, freeze: !state.freeze }); },
    jump(n) { commit(R.jumpNumber(state, n)); },
    mode(m) { commit({ ...state, mode: m }); },
  };

  BDSync.on(msg => {
    if (!msg || !msg.type) return;
    if (msg.type === 'hello') broadcast(true);
    else if (msg.type === 'pong') { lastPong = Date.now(); dispInfo = msg; renderConn(); }
    else if (msg.type === 'cmd') {
      if (msg.cmd === 'next' && msg.reason === 'video-ended' && msg.id !== state.currentId) return;
      if (A[msg.cmd]) A[msg.cmd](msg.arg);
    } else if (msg.type === 'state' && msg.from === 'display') {
      if ((msg.rev || 0) > rev) { rev = msg.rev; state = msg.state; render(); }
    } else if (msg.type === 'state' && msg.fromStorage) {
      if ((msg.rev || 0) > rev) { rev = msg.rev; state = msg.state; render(); }
    } else if (msg.type === 'vstat') renderVideo(msg);
  });

  setInterval(() => BDSync.send({ type: 'ping', t: Date.now() }), 2000);
  BDSync.send({ type: 'ping', t: Date.now() });
  broadcast(true);

  // ---------- thumbnails ----------
  const posters = {};
  function videoPoster(key) {
    if (posters[key] !== undefined) return posters[key];
    posters[key] = null;
    const v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.src = (M.videos[key] || {}).src;
    v.addEventListener('loadeddata', () => { v.currentTime = Math.min(8, (v.duration || 10) / 4); }, { once: true });
    v.addEventListener('seeked', () => {
      try {
        const c = document.createElement('canvas'); c.width = 320; c.height = 180;
        c.getContext('2d').drawImage(v, 0, 0, 320, 180);
        posters[key] = c.toDataURL('image/jpeg', 0.7);
        render();
      } catch (e) {}
      v.removeAttribute('src'); v.load();
    }, { once: true });
    return null;
  }
  function thumbHTML(it, big) {
    if (!it) return '<div class="th empty">—</div>';
    if (it.slide === 'VIDEO') {
      const p = videoPoster(it.video);
      return `<div class="th vid" style="background-image:url(${p || 'assets/thumb/VT09.webp'})"><span class="badge">▶ ${esc((M.videos[it.video] || {}).title || 'Video')}</span></div>`;
    }
    if (it.slide === 'CERT') {
      const c = (M.certs || {})[it.cert] || {};
      return `<div class="th cert" style="background-image:url(${esc(c.thumb || '')})"></div>`;
    }
    if (it.slide === 'CUSTOM') {
      const c = it.custom || {};
      return `<div class="th custom" style="background-image:url(assets/thumb/VT02.webp)"><div class="ccard">${c.eyebrow ? `<i>${esc(c.eyebrow)}</i>` : ''}<b>${esc(c.title || it.label)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</div></div>`;
    }
    return `<div class="th" style="background-image:url(assets/thumb/${esc(it.slide)}.webp)">${big ? '' : ''}</div>`;
  }
  const slideName = it => it.slide === 'VIDEO' ? 'VIDEO' : it.slide;

  // ---------- render ----------
  const listEl = $('#list');
  function render() {
    const cur = R.current(state), nxt = R.nextItem(state);
    listEl.innerHTML = items().map((it, i) => {
      const cls = ['it', it.hidden ? 'hidden' : '', cur && it.id === cur.id ? 'cur' : '', nxt && it.id === nxt.id ? 'nxt' : ''].join(' ');
      return `<li class="${cls}" data-id="${esc(it.id)}">
        <span class="h" title="drag">⋮⋮</span>
        <span class="no">${i + 1}</span>
        ${thumbHTML(it)}
        <span class="lbl"><b>${esc(it.label)}</b><small>${esc(it.section || '')}${it.est ? ' · ' + esc(it.est) : ''}${it.dur ? ' · ' + it.dur + "'" : ''} · ${esc(slideName(it))}${it.note ? ' · ' + esc(it.note) : ''}</small></span>
        <span class="acts">
          <button data-a="hide" title="${it.hidden ? 'Tampilkan' : 'Sembunyikan / skip'}">${it.hidden ? '🚫' : '👁'}</button>
          <button data-a="edit" title="Edit">✎</button>
          <button data-a="dup" title="Duplikat">⧉</button>
          <button data-a="del" title="Hapus">🗑</button>
        </span>
      </li>`;
    }).join('');
    const ci = cur ? items().indexOf(cur) : -1, ni = nxt ? items().indexOf(nxt) : -1;
    $('#nowThumb').innerHTML = thumbHTML(cur, true);
    $('#nowNo').textContent = cur ? '#' + (ci + 1) : '';
    $('#nowLabel').textContent = cur ? cur.label : '';
    $('#nowNote').textContent = cur && cur.note ? cur.note : '';
    $('#nextThumb').innerHTML = thumbHTML(nxt, true);
    $('#nextNo').textContent = nxt ? '#' + (ni + 1) : '';
    $('#nextLabel').textContent = nxt ? nxt.label : (cur && cur.slide === 'VT15' && !state.winnerRevealed ? '' : '— akhir rundown —');
    if (cur && cur.slide === 'VT15' && !state.winnerRevealed) { $('#nextLabel').textContent = '★ Flip reveal pemenang'; $('#nextNo').textContent = ''; }
    $('#btnBlack').classList.toggle('on', !!state.blackout);
    $('#btnFreeze').classList.toggle('on', !!state.freeze);
    $('#mode').value = state.mode || 'full';
    $('#btnUndo').disabled = !undo.length;
    $('#vpanel').hidden = !(cur && cur.slide === 'VIDEO');
    tick();
    const c = listEl.querySelector('.cur');
    if (c && !render._scrolled) { c.scrollIntoView({ block: 'center' }); render._scrolled = true; }
    else if (c) { const r = c.getBoundingClientRect(), lr = listEl.getBoundingClientRect(); if (r.top < lr.top || r.bottom > lr.bottom) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  function renderConn() {
    const on = Date.now() - lastPong < 5000;
    const el = $('#conn');
    el.className = 'conn ' + (on ? 'on' : 'off');
    el.querySelector('span').textContent = on ? 'Display terhubung' : 'Display terputus';
    $('#dispflags').innerHTML = on
      ? `<span class="${dispInfo.fs ? 'ok' : 'bad'}">${dispInfo.fs ? '✓ fullscreen' : '✗ belum fullscreen'}</span><span class="${dispInfo.activated ? 'ok' : 'bad'}">${dispInfo.activated ? '✓ suara aktif' : '✗ klik layar display sekali'}</span>`
      : '';
  }
  setInterval(renderConn, 1000);

  const fmt = s => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
  const fmt2 = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s % 60).padStart(2, '0'); };
  function tick() {
    const d = new Date();
    $('#clock').textContent = d.toLocaleTimeString('id-ID', { hour12: false });
    const cur = R.current(state);
    const el = (Date.now() - (state.segStart || Date.now())) / 1000;
    $('#segtime').textContent = fmt2(el);
    const dur = cur && cur.dur ? cur.dur * 60 : 0;
    $('#segdur').textContent = dur ? '/ ' + fmt2(dur) : '';
    const seg = $('.seg');
    seg.classList.toggle('warn', !!dur && el >= dur * 0.8 && el < dur);
    seg.classList.toggle('over', !!dur && el >= dur);
  }
  setInterval(tick, 500);

  // ---------- video panel ----------
  let vstat = {}, seeking = false;
  function renderVideo(s) {
    vstat = s;
    if (!s.id) return;
    $('#vToggle').textContent = s.paused ? '▶ Play' : '❚❚ Pause';
    $('#vToggle').classList.toggle('playing', !s.paused);
    $('#vTime').textContent = `${fmt(s.t)} / ${fmt(s.d)}`;
    $('#vMute').textContent = s.muted ? '🔇 Unmute' : '🔈 Mute';
    if (!seeking && s.d) { $('#vSeek').max = s.d; $('#vSeek').value = s.t; }
    if (document.activeElement !== $('#vVol')) $('#vVol').value = s.vol;
    $('#vWarn').hidden = !s.blocked;
  }
  const vcmd = (cmd, val) => BDSync.send({ type: 'vcmd', cmd, val });
  $('#vToggle').onclick = () => vcmd('toggle');
  $('#vRestart').onclick = () => vcmd('restart');
  $('#vMute').onclick = () => vcmd('mute');
  $('#vVol').oninput = e => vcmd('volume', e.target.value);
  $('#vSeek').addEventListener('pointerdown', () => seeking = true);
  $('#vSeek').addEventListener('change', e => { vcmd('seek', e.target.value); seeking = false; });

  // ---------- list events ----------
  listEl.addEventListener('click', e => {
    const li = e.target.closest('li.it'); if (!li) return;
    const id = li.dataset.id;
    const btn = e.target.closest('button[data-a]');
    if (!btn) { if (!e.target.closest('.h')) A.go(id); return; }
    const a = btn.dataset.a;
    const it = items().find(i => i.id === id);
    if (a === 'hide') setItem(id, { hidden: !it.hidden });
    else if (a === 'edit') openEdit(id);
    else if (a === 'dup') updItems(list => { const i = list.findIndex(x => x.id === id); list.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(it)), id: BDSync.uid(), label: it.label + ' (copy)' }); return list; });
    else if (a === 'del') {
      if (id === state.currentId) { toast('Item yang sedang tayang tidak bisa dihapus — pindah dulu.'); return; }
      if (confirm(`Hapus "${it.label}" dari rundown?`)) updItems(list => list.filter(x => x.id !== id));
    }
  });

  Sortable.create(listEl, {
    handle: '.h', animation: 150, group: { name: 'rd', pull: false, put: true },
    onEnd(ev) {
      if (ev.oldIndex === ev.newIndex) return;
      updItems(list => { const [m] = list.splice(ev.oldIndex, 1); list.splice(ev.newIndex, 0, m); return list; });
    },
    onAdd(ev) {
      const key = ev.item.dataset.lib; ev.item.remove();
      insertLib(key, ev.newIndex);
    },
  });

  // ---------- library ----------
  function libItems() {
    const out = Object.entries(M.slides).map(([id, s]) => ({ key: id, label: s.title, slide: id }));
    for (const [k, v] of Object.entries(M.videos || {})) out.push({ key: 'VIDEO:' + k, label: '▶ Video ' + v.title, slide: 'VIDEO', video: k });
    for (const [k, c] of Object.entries(M.certs || {})) out.push({ key: 'CERT:' + k, label: '🏆 Sertifikat ' + c.title, slide: 'CERT', cert: k });
    out.push({ key: 'CUSTOM', label: 'Kartu kustom', slide: 'CUSTOM' });
    return out;
  }
  function renderLib() {
    $('#libGrid').innerHTML = libItems().map(l => `<div class="lib" data-lib="${esc(l.key)}">${thumbHTML({ slide: l.slide, video: l.video, cert: l.cert, label: l.label, custom: l.slide === 'CUSTOM' ? { title: 'Teks bebas' } : null })}<span>${esc(l.slide === 'VIDEO' || l.slide === 'CERT' ? '' : l.key)} ${esc(l.label)}</span></div>`).join('');
  }
  function insertLib(key, at) {
    const l = libItems().find(x => x.key === key); if (!l) return;
    const it = { id: BDSync.uid(), label: l.label, slide: l.slide, section: (R.current(state) || {}).section || '', est: '', dur: 5, hidden: false, note: 'disisipkan' };
    if (l.video) { it.video = l.video; it.autoNext = false; }
    if (l.cert) it.cert = l.cert;
    if (l.slide === 'CUSTOM') it.custom = { eyebrow: '', title: 'Judul kartu', sub: '' };
    if (at == null) at = R.idx(state) + 1;
    updItems(list => { list.splice(at, 0, it); return list; });
    toast(`Disisipkan: ${l.label} (#${at + 1})`);
    if (l.slide === 'CUSTOM') openEdit(it.id);
  }
  $('#libGrid').addEventListener('click', e => { const d = e.target.closest('.lib'); if (d) insertLib(d.dataset.lib); });
  Sortable.create($('#libGrid'), { group: { name: 'rd', pull: 'clone', put: false }, sort: false, animation: 150 });
  $('#btnLib').onclick = () => { renderLib(); $('#lib').hidden = !$('#lib').hidden; };
  $('#libClose').onclick = () => $('#lib').hidden = true;

  // ---------- edit dialog ----------
  const dlg = $('#edit'), form = $('#editForm');
  let editId = null;
  function openEdit(id) {
    const it = items().find(i => i.id === id); if (!it) return;
    editId = id;
    form.label.value = it.label || ''; form.section.value = it.section || ''; form.est.value = it.est || '';
    form.dur.value = it.dur || 0; form.note.value = it.note || '';
    const c = it.custom || {};
    form.c_eyebrow.value = c.eyebrow || ''; form.c_title.value = c.title || ''; form.c_sub.value = c.sub || '';
    form.autoNext.checked = !!it.autoNext; form.full.checked = !!it.full;
    form.querySelector('.f-custom').hidden = it.slide !== 'CUSTOM';
    form.querySelector('.f-video').hidden = it.slide !== 'VIDEO';
    dlg.showModal();
  }
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'ok' || !editId) return;
    const it = items().find(i => i.id === editId); if (!it) return;
    const patch = { label: form.label.value.trim() || it.label, section: form.section.value, est: form.est.value, dur: +form.dur.value || 0, note: form.note.value };
    if (it.slide === 'CUSTOM') { patch.custom = { ...(it.custom || {}), eyebrow: form.c_eyebrow.value, title: form.c_title.value, sub: form.c_sub.value }; if ((patch.label === 'Kartu kustom' || !patch.label) && form.c_title.value) patch.label = form.c_title.value; }
    if (it.slide === 'VIDEO') { patch.autoNext = form.autoNext.checked; patch.full = form.full.checked; }
    setItem(editId, patch);
    editId = null;
  });

  // ---------- tombol ----------
  $('#btnNext').onclick = A.next;
  $('#btnPrev').onclick = A.prev;
  $('#btnBlack').onclick = A.blackout;
  $('#btnFreeze').onclick = A.freeze;
  $('#btnStandby').onclick = A.standby;
  $('#mode').onchange = e => A.mode(e.target.value);
  $('#btnUndo').onclick = doUndo;
  function doUndo() { const p = undo.pop(); if (p) { commit({ ...p, segStart: p.currentId === state.currentId ? state.segStart : Date.now() }, { undoable: false }); toast('Undo'); } }

  $('#btnReset').onclick = () => {
    if (!confirm('Reset rundown ke default? Semua perubahan urutan/hide/sisipan akan hilang (bisa di-undo).')) return;
    const d = BDSync.defaultState();
    commit({ ...d, mode: state.mode });
  };
  $('#btnExport').onclick = () => {
    const blob = new Blob([JSON.stringify({ version: 2, items: state.items }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `rundown-batch2-${new Date().toTimeString().slice(0, 5).replace(':', '')}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#btnImport').onclick = () => $('#fileImport').click();
  $('#fileImport').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!Array.isArray(j.items)) throw new Error('format salah');
      if (!confirm(`Import ${j.items.length} item? Rundown sekarang akan diganti.`)) return;
      const cur = j.items.find(i => i.id === state.currentId) ? state.currentId : (j.items.find(i => !i.hidden) || j.items[0]).id;
      commit({ ...state, items: j.items, currentId: cur });
    } catch (err) { alert('Gagal import: ' + err.message); }
    e.target.value = '';
  };

  const displayURL = () => new URL('index.html', location.href).href;
  $('#btnOpen').onclick = () => window.open(displayURL(), 'bdb2-display', 'popup,width=1280,height=720');
  $('#btnProject').onclick = async () => {
    if ('getScreenDetails' in window) {
      try {
        const sd = await window.getScreenDetails();
        const other = sd.screens.find(s => s !== sd.currentScreen) || null;
        if (other) {
          const f = `left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`;
          const w = window.open(displayURL(), 'bdb2-display', 'popup,fullscreen,' + f);
          if (w) { try { w.moveTo(other.availLeft, other.availTop); w.resizeTo(other.availWidth, other.availHeight); } catch (e) {} }
          toast('Display dibuka di layar videotron. Klik sekali di layar videotron (atau tekan F di sana) → fullscreen + suara aktif.', 7000);
          return;
        }
        toast('Layar kedua tidak terdeteksi. Pastikan Win+P → Extend, lalu coba lagi.', 6000);
        return;
      } catch (e) { toast('Izin "Window management" ditolak — membuka window biasa. Seret ke videotron lalu tekan F.', 6000); }
    } else toast('Browser tidak mendukung Window Management API — seret window ke videotron lalu tekan F.', 6000);
    window.open(displayURL(), 'bdb2-display', 'popup,width=1280,height=720');
  };

  // ---------- keyboard ----------
  let digits = '', dT = 0;
  window.addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea, dialog')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { doUndo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) { digits += k; $('#jumpbuf').textContent = 'Lompat ke #' + digits + ' (Enter)'; clearTimeout(dT); dT = setTimeout(() => { digits = ''; $('#jumpbuf').textContent = ''; }, 3000); return; }
    if (k === 'Enter' && digits) { A.jump(parseInt(digits, 10)); digits = ''; $('#jumpbuf').textContent = ''; e.preventDefault(); return; }
    switch (k) {
      case 'ArrowRight': case ' ': case 'Enter': case 'PageDown': A.next(); break;
      case 'ArrowLeft': case 'PageUp': A.prev(); break;
      case 'b': case 'B': case '.': A.blackout(); break;
      case 's': case 'S': A.standby(); break;
      default: return;
    }
    e.preventDefault();
  });

  // tombol tidak menyimpan fokus → Space/Enter tidak memicu klik ganda
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('dialog')) b.blur(); });

  let tT = 0;
  function toast(msg, ms = 3000) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), ms); }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
  renderConn();
})();
