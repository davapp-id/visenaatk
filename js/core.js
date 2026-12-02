/* =====================================================================
   core.js — fondasi aplikasi: state, penyimpanan lokal, API (fetch),
   router SPA, waktu WITA, toast, tombol sibuk, lembar bawah, antrean offline
   ===================================================================== */
'use strict';

const CFG = window.APP_CONFIG || {};
const GAS_URL = CFG.GAS_URL || '';
const APP_VER = CFG.VERSION || '1.0.0';
const TZ_OFFSET_MIN = 480;                       // WITA (Asia/Makassar) = UTC+8, tanpa DST

const AppState = {
  token: '', exp: 0, user: null,
  settings: {}, products: [], services: [], kategori: [], users: [], pinDefault: false,
  dash: null, cart: [], clockOffset: 0, lastTrx: null, tables: {}
};

/* ---------------- Penyimpanan lokal ---------------- */
const LS = 'kv:v1:';
const Store = {
  get(k, d) { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) {
    const s = JSON.stringify(v);
    try { localStorage.setItem(LS + k, s); }
    catch (e) {                                   // penuh → buang cache data (bukan sesi/antrean), coba lagi
      Object.keys(localStorage).filter((x) => x.indexOf(LS + 'c:') === 0).forEach((x) => localStorage.removeItem(x));
      try { localStorage.setItem(LS + k, s); } catch (e2) { /* jalan tanpa cache */ }
    }
  },
  del(k) { try { localStorage.removeItem(LS + k); } catch (e) {} },
  dropPrefix(p) { try { Object.keys(localStorage).filter((x) => x.indexOf(LS + p) === 0).forEach((x) => localStorage.removeItem(x)); } catch (e) {} }
};

/* ---------------- Pengukur kecepatan (ketik Perf.table() di console) ---------------- */
const Perf = {
  rows: [],
  add(action, total, server) { this.rows.push({ action, total, server: server ?? null, net: server != null ? total - server : null, at: new Date().toLocaleTimeString() }); if (this.rows.length > 200) this.rows.shift(); },
  table() { console.table(this.rows.slice(-30)); }
};
window.Perf = Perf;

/* ---------------- Utilitas ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtN = (n) => Math.round(Number(n) || 0).toLocaleString('id-ID');
const rp = (n) => 'Rp ' + fmtN(n);
const num = (v) => { const n = Number(String(v ?? '').replace(/[^\d,-]/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
const ic = (name, cls = 'w-4 h-4') => `<i data-lucide="${name}" class="${cls}" aria-hidden="true"></i>`;
const isOwner = () => AppState.user && AppState.user.role === 'owner';
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; }
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function icons(root) { if (window.refreshIcons) window.refreshIcons(root || document); }

/* ---------------- Waktu WITA ---------------- */
const nowMs = () => Date.now() + AppState.clockOffset;
const p2 = (n) => String(n).padStart(2, '0');
function wita(ms) { const d = new Date(ms + TZ_OFFSET_MIN * 60000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), dow: d.getUTCDay() }; }
function dayKey(ms) { const w = wita(ms); return `${w.y}-${p2(w.m)}-${p2(w.d)}`; }
const todayKey = () => dayKey(nowMs());
const keyToMs = (key) => Date.parse(key + 'T00:00:00+08:00');
const addDays = (key, n) => dayKey(keyToMs(key) + n * 864e5 + 3600e3);
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_S = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
function fmtKey(key, long) { const [y, m, d] = key.split('-').map(Number); return `${d} ${long ? BULAN_P[m - 1] : BULAN[m - 1]} ${y}`; }
function fmtLongDate(ms) { const w = wita(ms); return `${HARI[w.dow]}, ${w.d} ${BULAN_P[w.m - 1]} ${w.y}`; }
function fmtTime(ms) { const w = wita(ms); return `${p2(w.h)}:${p2(w.mi)}`; }
/** Format tanggal-jam struk sesuai Pengaturan. */
function fmtDT(ms, s, zone = true) {
  s = s || AppState.settings || {};
  const w = wita(ms);
  let d;
  if (s.format_tanggal === 'd MMM yyyy') d = `${w.d} ${BULAN[w.m - 1]} ${w.y}`;
  else if (s.format_tanggal === 'yyyy-MM-dd') d = `${w.y}-${p2(w.m)}-${p2(w.d)}`;
  else d = `${p2(w.d)}/${p2(w.m)}/${w.y}`;
  const sec = s.tampil_detik === 'Ya' ? ':' + p2(w.s) : '';
  let t;
  if (s.format_jam === '12') { const h = w.h % 12 || 12; t = `${h}:${p2(w.mi)}${sec} ${w.h < 12 ? 'AM' : 'PM'}`; }
  else t = `${p2(w.h)}:${p2(w.mi)}${sec}`;
  return d + ' ' + t + (zone ? ' WITA' : '');
}
const toLocalInput = (ms) => { const w = wita(ms); return `${w.y}-${p2(w.m)}-${p2(w.d)}T${p2(w.h)}:${p2(w.mi)}`; };
const fromLocalInput = (v) => Date.parse(v + ':00+08:00');
function greet() { const h = wita(nowMs()).h; return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }

/* ---------------- Toast ---------------- */
function toast(msg, type = 'success', ms = 2600) {
  const map = { success: 'check-circle-2', error: 'alert-circle', info: 'info', warning: 'alert-triangle' };
  const el = document.createElement('div');
  el.className = 'toast toast-' + type; el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = ic(map[type] || 'info') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el); icons(el);
  setTimeout(() => { el.style.transition = 'opacity .2s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, ms);
}

/* ---------------- Tombol sibuk: tidak bisa diklik lagi sampai proses selesai ---------------- */
async function busy(btn, fn, label = 'Menyimpan...') {
  if (!btn) return fn();
  if (btn.dataset.busy === '1') return;           // klik ganda diabaikan
  btn.dataset.busy = '1';
  const html = btn.innerHTML, w = btn.offsetWidth;
  btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  if (w) btn.style.minWidth = w + 'px';
  btn.innerHTML = `<span class="spinner"></span><span>${esc(label)}</span>`;
  btn.classList.add('inline-flex', 'items-center', 'justify-center', 'gap-2');
  try { return await fn(); }
  finally {
    btn.dataset.busy = ''; btn.disabled = false; btn.removeAttribute('aria-busy'); btn.style.minWidth = '';
    if (btn.isConnected) { btn.innerHTML = html; icons(btn); }
  }
}

/* ---------------- Lembar bawah / dialog ---------------- */
const Layer = {
  stack: [],
  open(html, opt = {}) {
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.innerHTML = `<div class="sheet ${opt.cls || ''}" role="dialog" aria-modal="true"><div class="sheet-grip"></div>${html}</div>`;
    $('#layer').appendChild(ov);
    const api = {
      el: ov.querySelector('.sheet'),
      close: (v) => { if (!ov.isConnected) return; ov.remove(); Layer.stack = Layer.stack.filter((x) => x !== api); opt.onClose && opt.onClose(v); }
    };
    ov.addEventListener('click', (e) => {
      if (e.target === ov && !opt.locked) api.close();
      const c = e.target.closest('[data-close]'); if (c && ov.contains(c)) api.close();
    });
    Layer.stack.push(api);
    icons(ov);
    const f = ov.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
    return api;
  },
  closeTop() { const t = Layer.stack[Layer.stack.length - 1]; if (t) { t.close(); return true; } return false; }
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') Layer.closeTop(); });

function sheetHead(title, sub) {
  return `<div class="flex items-start justify-between gap-gutter-sm mb-gutter-md"><div><h2 class="font-headline text-headline-md text-primary">${esc(title)}</h2>${sub ? `<p class="text-body-sm text-on-surface-variant mt-0.5">${esc(sub)}</p>` : ''}</div><button type="button" data-close class="w-9 h-9 -mr-1 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-background" aria-label="Tutup">${ic('x', 'w-5 h-5')}</button></div>`;
}
function confirmDlg({ title = 'Yakin?', msg = '', ok = 'Ya, lanjutkan', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const s = Layer.open(`${sheetHead(title)}<p class="text-body-md text-on-surface-variant mb-gutter-lg">${esc(msg)}</p>
      <div class="grid grid-cols-2 gap-gutter-sm"><button type="button" data-close class="h-12 rounded-md border border-outline text-primary font-label text-label-lg">Batal</button>
      <button type="button" data-ok class="h-12 rounded-md ${danger ? 'bg-error text-on-error' : 'bg-primary text-on-primary'} font-label text-label-lg">${esc(ok)}</button></div>`,
    { onClose: () => { if (!done) resolve(false); } });
    s.el.querySelector('[data-ok]').onclick = () => { done = true; s.close(); resolve(true); };
  });
}
function promptDlg({ title, label, value = '', placeholder = '', ok = 'Simpan', type = 'text', inputmode = '', danger = false, required = true } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const s = Layer.open(`${sheetHead(title)}<label class="lbl">${esc(label)}</label>
      <input data-in class="inp mb-1" type="${type}" ${inputmode ? `inputmode="${inputmode}"` : ''} value="${esc(value)}" placeholder="${esc(placeholder)}" autofocus>
      <p data-err class="text-body-sm text-error mb-2" hidden></p>
      <div class="grid grid-cols-2 gap-gutter-sm mt-gutter-md"><button type="button" data-close class="h-12 rounded-md border border-outline text-primary font-label text-label-lg">Batal</button>
      <button type="button" data-ok class="h-12 rounded-md ${danger ? 'bg-error text-on-error' : 'bg-primary text-on-primary'} font-label text-label-lg">${esc(ok)}</button></div>`,
    { onClose: () => { if (!done) resolve(null); } });
    const inp = s.el.querySelector('[data-in]');
    const submit = () => {
      const v = inp.value.trim();
      if (required && !v) { const e = s.el.querySelector('[data-err]'); e.textContent = 'Wajib diisi.'; e.hidden = false; inp.classList.add('err'); return; }
      done = true; s.close(); resolve(v);
    };
    s.el.querySelector('[data-ok]').onclick = submit;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  });
}

/* ---------------- Input rupiah (format ribuan saat mengetik) ---------------- */
function moneyInput(el) {
  if (!el || el._money) return; el._money = true;
  el.setAttribute('inputmode', 'numeric');
  const f = () => { const n = num(el.value); el.value = n ? fmtN(n) : ''; };
  el.addEventListener('input', () => { const pos = el.value.length - el.selectionStart; f(); try { el.setSelectionRange(el.value.length - pos, el.value.length - pos); } catch (e) {} });
  f();
}

/* =====================================================================
   API — fetch ke GAS (timeout, retry baca, reqId idempoten untuk tulis)
   ===================================================================== */
const READ_ACTIONS = /^(ping|login|boot|batch|report|txList|expList|stokHistory)$/;
async function apiOnce(action, data, timeout, reqId) {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), timeout), t0 = performance.now();
  try {
    const res = await fetch(GAS_URL, {
      method: 'POST', redirect: 'follow', cache: 'no-store', signal: ctrl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },        // hindari CORS preflight
      body: JSON.stringify({ action, token: AppState.token || '', reqId, data: data || {} })
    });
    const text = await res.text();
    try {
      const j = JSON.parse(text);
      const total = Math.round(performance.now() - t0);
      Perf.add(action, total, j.ms);
      if (j.now) AppState.clockOffset = j.now + Math.round((total - (j.ms || 0)) / 2) - Date.now();
      return j;
    } catch (e) { return { success: false, network: true, retryable: res.status >= 500 || res.status === 429 || res.status === 200, message: 'Server membalas HTTP ' + res.status + ' (bukan JSON). Periksa URL di js/config.js.' }; }
  } catch (err) {
    return { success: false, network: true, retryable: true, message: err.name === 'AbortError' ? 'Server terlalu lama merespons.' : 'Koneksi terputus.' };
  } finally { clearTimeout(timer); }
}
async function api(action, data, opt = {}) {
  if (!GAS_URL || /GANTI_DENGAN/.test(GAS_URL)) return { success: false, message: 'URL server belum diisi di js/config.js.' };
  const isRead = READ_ACTIONS.test(action);
  const reqId = isRead ? '' : (opt.reqId || uuid());
  const tries = opt.tries || (isRead ? 3 : 2);
  let res;
  for (let i = 0; i < tries; i++) {
    if (i) { await new Promise((r) => setTimeout(r, 1200 * i)); if (navigator.onLine === false) await waitOnline(15000); }
    res = await apiOnce(action, data, opt.timeout || (isRead ? (i ? 40000 : 25000) : 60000), reqId);
    if (res.success || !res.retryable) break;
  }
  if (!res.success && res.data && res.data.code === 'AUTH') onSessionExpired();
  return res;
}
function waitOnline(ms) {
  return new Promise((r) => { if (navigator.onLine !== false) return r(); const t = setTimeout(done, ms); function done() { clearTimeout(t); removeEventListener('online', done); r(); } addEventListener('online', done); });
}
function warmUp() { if (GAS_URL && !/GANTI_DENGAN/.test(GAS_URL)) fetch(GAS_URL + '?ping=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).catch(() => {}); }

/* ---------------- SWR: tampilkan cache seketika, segarkan di latar ---------------- */
const userKey = (k) => 'c:' + ((AppState.user && AppState.user.id) || 'anon') + ':' + k;
async function swr(key, action, payload, render, opt = {}) {
  const fresh = opt.fresh ?? 60000;
  const c = Store.get(userKey(key), null);
  if (c) render(c.data, true);
  if (c && !opt.force && Date.now() - c.t < fresh) return { success: true, data: c.data, cached: true };
  const res = await api(action, payload);
  if (res.success) {
    const h = hashStr(JSON.stringify(res.data));
    Store.set(userKey(key), { t: Date.now(), h, data: res.data });
    if (!c || c.h !== h) render(res.data, false);
  } else if (!c && opt.onError) opt.onError(res);
  return res;
}
/** Setelah menyimpan data: buang cache baca terkait agar layar berikutnya mengambil data baru. */
function dropDataCache() { Store.dropPrefix(userKey('tx:')); Store.dropPrefix(userKey('rep:')); Store.dropPrefix(userKey('exp:')); Store.dropPrefix(userKey('dash')); }

/* =====================================================================
   SESI & DATA MASTER
   ===================================================================== */
function saveSession(d) {
  AppState.token = d.token; AppState.exp = d.exp; AppState.user = d.user;
  Store.set('sess', { token: d.token, exp: d.exp, user: d.user });
}
function setMaster(b) {
  if (!b) return;
  AppState.settings = b.settings || AppState.settings;
  AppState.products = b.products || AppState.products;
  AppState.services = b.services || AppState.services;
  AppState.kategori = b.kategori || AppState.kategori;
  AppState.users = b.users || AppState.users;
  AppState.pinDefault = !!b.pinDefault;
  Store.set('master:' + (AppState.user ? AppState.user.id : ''), {
    settings: AppState.settings, products: AppState.products, services: AppState.services,
    kategori: AppState.kategori, users: AppState.users, pinDefault: AppState.pinDefault
  });
  applyBrand();
}
function saveMaster() { setMaster({ settings: AppState.settings, products: AppState.products, services: AppState.services, kategori: AppState.kategori, users: AppState.users, pinDefault: AppState.pinDefault }); }
function applyStok(map) {
  if (!map) return;
  let ch = false;
  AppState.products.forEach((p) => { if (map[p.id] !== undefined) { p.stok = map[p.id]; ch = true; } });
  if (ch) saveMaster();
}
function logout(msg) {
  AppState.token = ''; AppState.user = null; AppState.exp = 0;
  Store.del('sess');
  if (msg) toast(msg, 'info');
  go('login');
}
function onSessionExpired() { if (AppState.token) logout('Sesi berakhir. Silakan masuk lagi.'); }

/** Logo di sidebar/header: gambar dari Pengaturan atau huruf V bawaan. */
function logoMarkup(kind) {
  const b64 = AppState.settings && AppState.settings.logo_b64;
  if (b64) return `<img src="${b64}" alt="" class="w-full h-full object-contain ${kind === 'light' ? 'bg-white rounded-md p-0.5' : ''}">`;
  return `<svg class="w-full h-full ${kind === 'light' ? 'text-on-primary' : 'text-primary'}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M7 9L19.5 32L33 9" stroke="currentColor" stroke-width="6" stroke-linecap="square"/></svg>`;
}
function fillLogos(root = document) { $$('[data-logo]', root).forEach((el) => { el.innerHTML = logoMarkup(el.dataset.logo); }); }
function applyBrand() {
  const s = AppState.settings || {};
  const b = $('#side-brand'); if (b) b.textContent = s.nama_toko || 'VISENA';
  const u = $('#side-user'); if (u && AppState.user) u.textContent = AppState.user.nama + ' · ' + (isOwner() ? 'Pemilik' : 'Kasir');
  fillLogos();
}

/* =====================================================================
   ANTREAN OFFLINE — transaksi yang belum terkirim
   ===================================================================== */
const Sync = {
  running: false,
  list() { return Store.get('queue', []); },
  save(q) { Store.set('queue', q); this.badge(); },
  add(entry) { const q = this.list(); q.push(entry); this.save(q); },
  badge() {
    const n = this.list().length;
    $$('[data-sync-count]').forEach((el) => { el.textContent = n + ' antre sinkron'; el.classList.toggle('bg-warning', n > 0); el.classList.toggle('text-on-warning', n > 0); });
    $$('[data-sync-n]').forEach((el) => { el.textContent = n; el.hidden = n === 0; });
  },
  async flush(manual) {
    if (this.running || !AppState.token) return;
    let q = this.list();
    if (!q.length) { if (manual) toast('Tidak ada transaksi yang menunggu.', 'info'); return; }
    if (navigator.onLine === false) { if (manual) toast('Masih offline. Akan dikirim otomatis saat online.', 'warning'); return; }
    this.running = true;
    let okN = 0;
    try {
      while (q.length) {
        const it = q[0];
        const res = await api('checkout', it.payload, { reqId: 'co-' + it.client_uuid, tries: 1, timeout: 30000 });
        if (res.success) {
          okN++;
          applyStok(res.data.stok);
          Recent.replace(it.trx.no_struk, res.data.trx);
          if (AppState.lastTrx && AppState.lastTrx.trx.no_struk === it.trx.no_struk) AppState.lastTrx = { trx: res.data.trx, pending: false };
        } else if (res.network) break;
        else { Store.set('queue_failed', Store.get('queue_failed', []).concat([Object.assign({ error: res.message }, it)])); toast('Transaksi offline ditolak server: ' + res.message, 'error', 5000); }
        q = this.list().filter((x) => x.client_uuid !== it.client_uuid);
        this.save(q);
      }
    } finally { this.running = false; }
    if (okN) { dropDataCache(); toast(okN + ' transaksi offline berhasil dikirim.', 'success'); window.dispatchEvent(new Event('sync:done')); }
  }
};

/** Transaksi terakhir di perangkat ini (untuk Riwayat saat offline). */
const Recent = {
  list() { return Store.get('recent', []); },
  add(trx) { const l = this.list().filter((t) => t.no_struk !== trx.no_struk); l.unshift(trx); Store.set('recent', l.slice(0, 60)); },
  replace(oldNo, trx) { const l = this.list().map((t) => (t.no_struk === oldNo ? trx : t)); Store.set('recent', l); }
};

/* =====================================================================
   ROUTER SPA (hash) — halaman dibuat sekali, lalu hanya ditampilkan/disembunyikan
   ===================================================================== */
const Pages = {};
function registerPage(name, def) { Pages[name] = Object.assign({ auth: 'any' }, def); }
function go(name, param) {
  const h = '#/' + name + (param ? '/' + encodeURIComponent(param) : '');
  if (location.hash === h) route(); else location.hash = h;
}
const defaultPage = () => 'kasir';
function route() {
  let [name, param] = location.hash.replace(/^#\/?/, '').split('/');
  if (!Pages[name]) name = AppState.token ? defaultPage() : 'login';
  let def = Pages[name];
  if (def.auth !== 'guest' && !AppState.token) { name = 'login'; def = Pages.login; }
  else if (def.auth === 'guest' && AppState.token) { name = defaultPage(); def = Pages[name]; }
  else if (def.auth === 'owner' && !isOwner()) { name = 'kasir'; def = Pages.kasir; }
  if (location.hash.replace(/^#\/?/, '').split('/')[0] !== name) { history.replaceState(null, '', '#/' + name); }

  document.body.classList.toggle('guest', def.auth === 'guest');
  const app = $('#app');
  let el = $(`.page[data-page="${name}"]`, app);
  if (!el) {
    el = document.createElement('section');
    el.className = 'page ' + (def.cls || '');
    el.dataset.page = name;
    el.innerHTML = def.template();
    app.appendChild(el);
    fillLogos(el); icons(el);
    def.init && def.init(el);
    applyRoleUI();
  }
  $$('.page', app).forEach((p) => { p.hidden = p !== el; });
  const nav = def.nav || name;
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
  document.title = (def.title ? def.title + ' — ' : '') + 'Kasir Visena';
  if (AppState._page !== name) window.scrollTo(0, 0);
  AppState._page = name;
  try { def.show && def.show(el, param ? decodeURIComponent(param) : ''); } catch (e) { console.error(e); toast('Terjadi kesalahan tampilan: ' + e.message, 'error'); }
  updateOnlineUI(); Sync.badge();
}
function applyRoleUI() {
  const own = isOwner();
  $$('[data-owner]').forEach((el) => { el.hidden = !own; });
  $$('[data-kasir-only]').forEach((el) => { el.hidden = own; });
  const bn = $('#bottomnav'); if (bn) { bn.classList.toggle('grid-cols-5', own); bn.classList.toggle('grid-cols-3', !own); }
}

/* ---------------- Status online ---------------- */
function updateOnlineUI() {
  const on = navigator.onLine !== false;
  $$('[data-online]').forEach((el) => {
    el.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm ' + (on ? 'bg-success text-on-success' : 'bg-warning text-on-warning');
    el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${on ? 'bg-on-success' : 'bg-on-warning'}"></span><span>${on ? 'Online' : 'Offline'}</span>`;
  });
}

/* ---------------- Pemuat pustaka (hanya saat dibutuhkan) ---------------- */
const _scripts = {};
function loadScript(src) {
  return _scripts[src] || (_scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = res; s.onerror = () => { delete _scripts[src]; rej(new Error('Gagal memuat pustaka. Periksa internet.')); };
    document.head.appendChild(s);
  }));
}
const LIB = {
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  autotable: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'
};

/* ---------------- Gambar: perkecil di perangkat sebelum dikirim ---------------- */
function readImage(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('Berkas bukan gambar yang valid.')); img.src = fr.result; };
    fr.onerror = () => rej(new Error('Gagal membaca berkas.'));
    fr.readAsDataURL(file);
  });
}
function resizeImage(img, max, type = 'image/jpeg', q = 0.8, bg) {
  const r = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(type, q);
}
/** Logo hitam-putih untuk printer thermal (lebar kelipatan 8). */
function monoLogo(img, width = 192) {
  const r = width / img.width, h = Math.max(8, Math.round(img.height * r));
  const c = document.createElement('canvas'); c.width = width; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, width, h); x.drawImage(img, 0, 0, width, h);
  const d = x.getImageData(0, 0, width, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i + 3] / 255, l = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) * a + 255 * (1 - a);
    const v = l < 160 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}
