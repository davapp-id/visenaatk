/* =====================================================================
   pages.js — Login, Kasir, Pembayaran, Sukses/Struk, Riwayat, Lainnya
   ===================================================================== */
'use strict';

/** Header navy 56px (dipakai di hampir semua halaman). */
function hdr(title, { back = '', right = '', desk = true } = {}) {
  const left = back
    ? `<a href="${back}" class="w-9 h-9 -ml-1 rounded-md inline-flex items-center justify-center hover:bg-white/10" aria-label="Kembali">${ic('arrow-left', 'w-5 h-5')}</a>`
    : `<span class="lg:hidden w-6 h-6 inline-flex shrink-0" data-logo="light"></span>`;
  return `<header class="sticky top-0 z-20 h-14 w-full bg-primary text-on-primary px-gutter-md lg:px-gutter-lg flex items-center gap-gutter-sm ${desk ? '' : 'lg:hidden'}">
    ${left}<h1 class="font-headline text-headline-md truncate flex-1">${esc(title)}</h1>${right}</header>`;
}
const onlinePill = () => `<span data-online></span>`;
const syncPill = () => `<button type="button" data-action="sync" data-sync-count class="inline-flex items-center px-2.5 py-1 rounded-full bg-surface text-primary font-label text-label-sm tabular-nums">0 antre sinkron</button>`;
const emptyState = (icon, text, btn = '') => `<div class="card p-gutter-lg flex flex-col items-center text-center gap-gutter-sm"><div class="w-14 h-14 rounded-lg bg-background border border-outline flex items-center justify-center text-on-surface-variant">${ic(icon, 'w-7 h-7')}</div><p class="text-body-md text-primary">${esc(text)}</p>${btn}</div>`;
const statusBadge = (st, pending) => pending
  ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-on-accent font-label text-label-sm">Menunggu sinkron</span>'
  : st === 'Batal'
    ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-status-cancel-bg text-status-cancel-text font-label text-label-sm">Batal</span>'
    : '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-status-done-bg text-status-done-text font-label text-label-sm">Selesai</span>';

/* =====================================================================
   LOGIN PIN
   ===================================================================== */
registerPage('login', {
  auth: 'guest', title: 'Masuk',
  template: () => `
  <div class="relative min-h-screen w-full max-w-[420px] mx-auto overflow-hidden flex flex-col justify-between px-gutter-lg py-gutter-lg">
    <svg class="absolute -top-4 -right-4 w-44 h-44 text-peach pointer-events-none" viewBox="0 0 180 180" fill="none" aria-hidden="true"><path d="M172 18C145 16 128 36 134 58C139 76 160 74 158 56C156 41 134 42 120 62C102 88 124 122 96 142C72 159 42 142 48 118" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M164 88C148 92 140 108 148 122" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
    <svg class="absolute -bottom-4 -left-4 w-44 h-44 text-leaf-green pointer-events-none opacity-80" viewBox="0 0 180 180" fill="none" aria-hidden="true"><path d="M10 160C38 162 56 142 50 120C45 102 24 104 26 122C28 137 50 136 64 116C82 90 60 56 88 36C112 19 140 36 134 60" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 90C34 86 42 70 34 56" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
    <header class="relative z-10 flex flex-col items-center text-center gap-gutter-sm pt-gutter-sm">
      <div class="flex items-center gap-gutter-sm"><span class="w-9 h-9 inline-flex" data-logo="dark"></span>
        <span data-l-name class="font-display text-display-lg-mobile text-primary tracking-tight">VISENA</span></div>
      <span class="inline-flex items-center px-gutter-md py-1.5 rounded-full bg-accent text-on-accent font-label text-label-md">ATK · Fotocopy · Perlengkapan Sekolah</span>
      <p class="font-headline italic font-semibold text-body-md text-success">Kreativitas Dimulai dari Alat yang Tepat</p>
    </header>
    <main class="relative z-10 my-gutter-md">
      <article class="card p-gutter-lg flex flex-col gap-gutter-md">
        <header class="flex flex-col items-center text-center gap-gutter-xs">
          <h2 class="font-headline text-headline-md text-primary">Masukkan PIN</h2>
          <p class="text-body-md text-on-surface-variant">PIN 6 digit pemilik toko</p>
        </header>
        <div class="flex flex-col items-center gap-gutter-sm py-gutter-xs">
          <div data-dots class="flex items-center justify-center gap-gutter-md" role="status" aria-label="0 dari 6 digit PIN terisi">
            ${'<span class="pin-dot w-3.5 h-3.5 rounded-full bg-surface border-2 border-outline transition-colors"></span>'.repeat(6)}
          </div>
          <div data-err class="flex items-center justify-center gap-1.5 text-error min-h-[20px]" role="alert"></div>
        </div>
        <div class="grid grid-cols-3 gap-gutter-sm" role="group" aria-label="Keypad angka PIN">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}" class="pin-key press h-16 w-full rounded-md bg-surface text-primary border border-outline font-keypad text-keypad-num tabular-nums hover:bg-background">${n}</button>`).join('')}
          <button type="button" data-back class="press h-16 w-full rounded-md bg-surface text-primary border border-outline inline-flex flex-col items-center justify-center gap-0.5 hover:bg-background" aria-label="Hapus digit PIN">${ic('delete', 'w-5 h-5')}<span class="font-label text-label-sm text-on-surface-variant">Hapus</span></button>
          <button type="button" data-key="0" class="pin-key press h-16 w-full rounded-md bg-surface text-primary border border-outline font-keypad text-keypad-num hover:bg-background">0</button>
          <button type="button" data-submit class="press h-16 w-full rounded-md bg-accent text-on-accent font-label text-label-lg shadow-sm hover:brightness-95">Masuk</button>
        </div>
      </article>
    </main>
    <footer class="relative z-10 flex flex-col items-center gap-gutter-sm pb-gutter-xs">
      <button type="button" data-pwa-install hidden class="h-9 px-4 rounded-full border border-primary text-primary font-label text-label-sm inline-flex items-center gap-1.5">${ic('download', 'w-3.5 h-3.5')}Instal aplikasi</button>
      <div class="flex items-center gap-gutter-sm"><span data-l-dot class="inline-block w-2 h-2 rounded-full bg-leaf-green"></span>
      <span data-l-status class="text-body-sm text-on-surface-variant">Versi ${APP_VER} · Status: Online</span></div>
    </footer>
  </div>`,
  init(el) {
    let pin = '';
    const dots = $$('.pin-dot', el), err = $('[data-err]', el), submitBtn = $('[data-submit]', el);
    const paint = () => {
      dots.forEach((d, i) => { d.className = 'pin-dot w-3.5 h-3.5 rounded-full border-2 transition-colors ' + (i < pin.length ? 'bg-primary border-primary' : 'bg-surface border-outline'); });
      $('[data-dots]', el).setAttribute('aria-label', pin.length + ' dari 6 digit PIN terisi');
    };
    const showErr = (m) => { err.innerHTML = m ? ic('alert-circle', 'w-4 h-4 shrink-0') + `<p class="text-body-md font-medium">${esc(m)}</p>` : ''; icons(err); };
    const submit = () => busy(submitBtn, async () => {
      if (pin.length < 6) { showErr('Masukkan 6 digit PIN lengkap'); return; }
      $$('button', el).forEach((b) => { if (b !== submitBtn) b.disabled = true; });
      try {
        const res = await api('login', { pin });
        if (!res.success) { showErr(res.message); pin = ''; paint(); el.querySelector('[data-dots]').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 }); return; }
        const d = res.data;
        saveSession(d);
        setMaster(d.boot);
        if (d.dash) Store.set(userKey('dash'), { t: Date.now(), h: hashStr(JSON.stringify(d.dash)), data: d.dash });
        pin = ''; paint(); showErr('');
        applyRoleUI();
        toast('Selamat datang, ' + d.user.nama, 'success');
        go(defaultPage());
        Sync.flush();
      } finally { $$('button', el).forEach((b) => { if (b !== submitBtn) b.disabled = false; }); }
    }, 'Masuk...');
    el.addEventListener('click', (e) => {
      const k = e.target.closest('[data-key]');
      if (k && pin.length < 6) { pin += k.dataset.key; showErr(''); paint(); if (pin.length === 6) submit(); return; }
      if (e.target.closest('[data-back]')) { pin = pin.slice(0, -1); paint(); return; }
      if (e.target.closest('[data-submit]')) submit();
    });
    document.addEventListener('keydown', (e) => {
      if (el.hidden || Layer.stack.length || submitBtn.dataset.busy === '1') return;
      if (/^\d$/.test(e.key) && pin.length < 6) { pin += e.key; showErr(''); paint(); if (pin.length === 6) submit(); }
      else if (e.key === 'Backspace') { pin = pin.slice(0, -1); paint(); }
      else if (e.key === 'Enter') submit();
    });
    this._paint = paint;
  },
  show(el) {
    const s = AppState.settings || {};
    $('[data-l-name]', el).textContent = s.nama_toko || 'VISENA';
    fillLogos(el);
    const on = navigator.onLine !== false;
    $('[data-l-status]', el).textContent = `Versi ${APP_VER} · Status: ${on ? 'Online' : 'Offline'}`;
    $('[data-l-dot]', el).className = 'inline-block w-2 h-2 rounded-full ' + (on ? 'bg-leaf-green' : 'bg-warning');
    if (window.PWA) window.dispatchEvent(new Event('pwa:repaint'));
    warmUp();
  }
});

/* =====================================================================
   KASIR (POS)
   ===================================================================== */
const Cart = {
  load() { AppState.cart = Store.get('cart', []); AppState.diskon = Store.get('cart_disc', 0); },
  save() { Store.set('cart', AppState.cart); Store.set('cart_disc', AppState.diskon || 0); this.paint(); },
  count() { return AppState.cart.reduce((a, b) => a + (b.jenis === 'FC' ? 1 : b.qty), 0); },
  subtotal() { return AppState.cart.reduce((a, b) => a + b.qty * b.harga, 0); },
  add(item) {
    const key = item.jenis + ':' + item.id + ':' + item.harga;
    const ex = AppState.cart.find((x) => x.key === key);
    if (ex) ex.qty += item.qty; else AppState.cart.push(Object.assign({ key }, item));
    this.save();
  },
  setQty(key, q) { const it = AppState.cart.find((x) => x.key === key); if (!it) return; if (q <= 0) AppState.cart = AppState.cart.filter((x) => x.key !== key); else it.qty = q; this.save(); },
  clear() { AppState.cart = []; AppState.diskon = 0; this.save(); },
  /** Daftar item (dipakai panel desktop & lembar HP). */
  listHtml() {
    if (!AppState.cart.length) return `<div class="py-gutter-lg text-center text-body-md text-on-surface-variant">Keranjang masih kosong.<br>Pilih layanan fotocopy atau barang.</div>`;
    return `<ul class="flex flex-col divide-y divide-outline">${AppState.cart.map((it) => `
      <li class="py-2.5 flex items-center gap-gutter-sm">
        <div class="flex-1 min-w-0"><p class="font-label text-label-md text-primary truncate">${esc(it.nama)}</p>
          <p class="text-body-sm text-on-surface-variant tabular-nums">${fmtN(it.qty)}${it.jenis === 'FC' && /lembar/i.test(it.satuan) ? ' lbr' : ''} × ${rp(it.harga)} = <b class="text-primary">${rp(it.qty * it.harga)}</b></p></div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-cq="-1" data-k="${esc(it.key)}" class="w-8 h-8 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Kurangi">${ic('minus', 'w-3.5 h-3.5')}</button>
          <input data-cqin data-k="${esc(it.key)}" value="${it.qty}" inputmode="numeric" class="w-12 h-8 rounded-md border border-outline text-center font-keypad text-label-md text-primary tabular-nums p-0" aria-label="Jumlah">
          <button type="button" data-cq="1" data-k="${esc(it.key)}" class="w-8 h-8 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Tambah">${ic('plus', 'w-3.5 h-3.5')}</button>
          <button type="button" data-cdel data-k="${esc(it.key)}" class="w-8 h-8 rounded-md text-error inline-flex items-center justify-center hover:bg-error-soft" aria-label="Hapus">${ic('trash-2', 'w-4 h-4')}</button>
        </div></li>`).join('')}</ul>`;
  },
  paint() {
    const n = AppState.cart.length, total = this.subtotal();
    $$('[data-cart-sum]').forEach((el) => { el.textContent = `${n} item · ${rp(total)}`; });
    $$('[data-cart-list]').forEach((el) => { el.innerHTML = this.listHtml(); icons(el); });
    $$('[data-cart-total]').forEach((el) => { el.textContent = rp(total); });
    $$('[data-pay]').forEach((b) => { b.disabled = n === 0; });
  },
  /** Kejadian klik/ketik di daftar keranjang (didelegasikan dari root). */
  handle(e) {
    const b = e.target.closest('[data-cq]');
    if (b) { const it = AppState.cart.find((x) => x.key === b.dataset.k); if (it) this.setQty(it.key, it.qty + Number(b.dataset.cq)); return true; }
    const d = e.target.closest('[data-cdel]');
    if (d) { this.setQty(d.dataset.k, 0); return true; }
    return false;
  }
};
document.addEventListener('change', (e) => { const i = e.target.closest('[data-cqin]'); if (i) Cart.setQty(i.dataset.k, Math.max(0, Math.round(num(i.value)))); });

function cartSheet() {
  const s = Layer.open(`${sheetHead('Keranjang')}<div data-cart-list></div>
    <div class="border-t border-outline mt-gutter-sm pt-gutter-md flex items-center justify-between"><span class="font-title text-title-md text-on-surface-variant">Subtotal</span><span data-cart-total class="font-keypad text-headline-md text-primary tabular-nums"></span></div>
    <div class="grid grid-cols-[auto_1fr] gap-gutter-sm mt-gutter-md">
      <button type="button" data-clear class="h-12 px-4 rounded-md border border-outline text-error font-label text-label-md">Kosongkan</button>
      <button type="button" data-pay class="h-12 rounded-md bg-accent text-on-accent font-label text-label-lg">BAYAR</button></div>`);
  Cart.paint();
  s.el.addEventListener('click', async (e) => {
    if (Cart.handle(e)) return;
    if (e.target.closest('[data-clear]')) { if (await confirmDlg({ title: 'Kosongkan keranjang?', ok: 'Kosongkan', danger: true })) { Cart.clear(); s.close(); } }
    if (e.target.closest('[data-pay]')) { s.close(); go('bayar'); }
  });
}

registerPage('kasir', {
  title: 'Kasir', cls: 'has-cartbar',
  template: () => `
  ${hdr('Kasir', { right: `<div class="flex items-center gap-gutter-xs">${onlinePill()}${syncPill()}</div>` })}
  <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-gutter-lg lg:p-gutter-lg">
    <div class="px-gutter-md py-gutter-md lg:p-0 flex flex-col gap-gutter-md min-w-0">
      <div role="tablist" class="grid grid-cols-2 gap-gutter-xs p-1 rounded-md bg-surface border border-outline shadow-[0_2px_8px_rgba(33,56,74,0.08)] max-w-xl">
        <button type="button" role="tab" data-tab="fc" class="h-10 rounded-sm font-label text-label-md">Fotocopy</button>
        <button type="button" role="tab" data-tab="atk" class="h-10 rounded-sm font-label text-label-md">ATK &amp; Sekolah</button>
      </div>
      <div data-pane="fc" class="flex flex-col gap-gutter-md">
        <section data-svc-grid class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-gutter-sm" aria-label="Layanan fotocopy"></section>
        <section class="card p-gutter-md flex flex-col gap-gutter-sm max-w-xl" aria-label="Input jumlah">
          <div class="flex items-center justify-between gap-gutter-sm">
            <div class="flex flex-col min-w-0"><h2 data-q-title class="font-title text-title-md text-primary">Jumlah Lembar</h2>
              <p data-q-label class="text-body-sm text-on-surface-variant truncate">Pilih layanan di atas</p></div>
            <div class="flex items-center gap-1">
              <button type="button" data-q-step="-1" class="w-9 h-9 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Kurangi">${ic('minus')}</button>
              <input data-q-in inputmode="numeric" value="1" class="w-24 h-12 rounded border border-outline bg-background text-center font-keypad text-display-lg-mobile text-primary tabular-nums p-0" aria-label="Jumlah">
              <button type="button" data-q-step="1" class="w-9 h-9 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Tambah">${ic('plus')}</button>
            </div>
          </div>
          <div class="grid grid-cols-5 gap-gutter-xs" role="group" aria-label="Pilih cepat jumlah">
            ${[1, 5, 10, 50, 100].map((n) => `<button type="button" data-qty="${n}" class="qty-chip h-10 rounded-md border font-keypad text-body-md tabular-nums">${n}</button>`).join('')}
          </div>
          <button type="button" data-add-fc class="press w-full h-12 rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm">${ic('plus')}<span>Tambah ke Keranjang</span></button>
        </section>
      </div>
      <div data-pane="atk" class="flex flex-col gap-gutter-sm" hidden>
        <div class="flex items-center gap-gutter-sm h-11 px-3 rounded bg-surface border border-outline max-w-xl">
          ${ic('search', 'w-4 h-4 text-on-surface-variant shrink-0')}
          <input data-search type="search" placeholder="Cari barang atau scan barcode" class="flex-1 min-w-0 bg-transparent border-0 p-0 text-body-md focus:ring-0" autocomplete="off">
          <button type="button" data-scan class="w-8 h-8 -mr-1 rounded-md inline-flex items-center justify-center text-primary hover:bg-background" aria-label="Scan barcode">${ic('scan-barcode', 'w-5 h-5')}</button>
        </div>
        <div data-cats class="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-1"></div>
        <div data-prod-grid class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-gutter-sm"></div>
      </div>
    </div>
    <aside class="hidden lg:block">
      <div class="card p-gutter-md sticky top-[72px] flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between"><h2 class="font-title text-title-md text-primary">Keranjang</h2>
          <button type="button" data-clear-cart class="text-label-sm font-label text-error">Kosongkan</button></div>
        <div data-cart-list class="max-h-[50vh] overflow-y-auto"></div>
        <div class="border-t border-outline pt-gutter-sm flex items-center justify-between"><span class="font-title text-title-md text-on-surface-variant">Subtotal</span><span data-cart-total class="font-keypad text-headline-md text-primary tabular-nums">Rp 0</span></div>
        <button type="button" data-pay class="press h-12 rounded-md bg-accent text-on-accent font-label text-label-lg">BAYAR</button>
      </div>
    </aside>
  </div>
  <div class="lg:hidden fixed inset-x-0 z-20 bg-primary text-on-primary px-gutter-md py-2.5 flex items-center justify-between gap-gutter-md" style="bottom:calc(var(--nav-h) + env(safe-area-inset-bottom))">
    <button type="button" data-open-cart class="flex items-center gap-gutter-sm text-left min-w-0">
      <span class="w-9 h-9 rounded-md bg-white/15 flex items-center justify-center shrink-0">${ic('shopping-bag', 'w-5 h-5 text-accent')}</span>
      <span class="flex flex-col min-w-0"><span class="font-label text-label-sm opacity-80">Keranjang · ketuk untuk lihat</span>
      <span data-cart-sum class="font-title text-title-md tabular-nums truncate">0 item · Rp 0</span></span>
    </button>
    <button type="button" data-pay class="press px-gutter-lg h-11 rounded-md bg-accent text-on-accent font-label text-label-lg shadow-sm">BAYAR</button>
  </div>`,
  init(el) {
    const st = this.st = { tab: Store.get('kasir_tab', 'fc'), svc: null, cat: 'Semua', q: '' };
    const qIn = $('[data-q-in]', el);
    const setQty = (n) => { qIn.value = Math.max(1, Math.round(n || 1)); $$('.qty-chip', el).forEach((c) => { const on = Number(c.dataset.qty) === Number(qIn.value); c.className = 'qty-chip h-10 rounded-md border font-keypad text-body-md tabular-nums ' + (on ? 'bg-accent text-on-accent border-accent font-semibold' : 'bg-background text-primary border-outline'); }); };
    this.setQty = setQty;
    const addFc = () => {
      const s = AppState.services.find((x) => x.id === st.svc);
      if (!s) { toast('Pilih layanan fotocopy dulu.', 'warning'); return; }
      const q = Math.round(num(qIn.value));
      if (q <= 0) { toast('Jumlah harus lebih dari 0.', 'warning'); return; }
      Cart.add({ jenis: 'FC', id: s.id, nama: s.nama, satuan: s.satuan, harga: s.harga, qty: q });
      setQty(1);
      $$('[data-cart-sum]', el).forEach((x) => x.parentElement.parentElement.classList.add('flash'));
      setTimeout(() => $$('.flash', el).forEach((x) => x.classList.remove('flash')), 500);
      toast(`${s.nama} × ${q} masuk keranjang`, 'success', 1400);
    };
    const addProd = (p) => {
      if (!p) return;
      const inCart = AppState.cart.filter((x) => x.jenis === 'ATK' && x.id === p.id).reduce((a, b) => a + b.qty, 0);
      Cart.add({ jenis: 'ATK', id: p.id, nama: p.nama, satuan: p.satuan, harga: p.harga_jual, qty: 1 });
      if (inCart + 1 > p.stok) toast(`Stok ${p.nama} tinggal ${fmtN(p.stok)} — tetap ditambahkan.`, 'warning', 2200);
      const card = el.querySelector(`[data-prod="${CSS.escape(p.id)}"]`); if (card) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
    };
    el.addEventListener('click', (e) => {
      if (Cart.handle(e)) return;
      const t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; Store.set('kasir_tab', st.tab); this.paintTabs(el); return; }
      const sv = e.target.closest('[data-svc]'); if (sv) { st.svc = sv.dataset.svc; this.renderSvc(el); setQty(1); qIn.focus({ preventScroll: true }); qIn.select(); return; }
      const qc = e.target.closest('[data-qty]'); if (qc) { setQty(Number(qc.dataset.qty)); return; }
      const qs = e.target.closest('[data-q-step]'); if (qs) { setQty(num(qIn.value) + Number(qs.dataset.qStep)); return; }
      if (e.target.closest('[data-add-fc]')) { addFc(); return; }
      const pc = e.target.closest('[data-prod]'); if (pc) { addProd(AppState.products.find((p) => p.id === pc.dataset.prod)); return; }
      const cc = e.target.closest('[data-cat]'); if (cc) { st.cat = cc.dataset.cat; this.renderProd(el); return; }
      if (e.target.closest('[data-scan]')) { scanBarcode((code) => { const p = AppState.products.find((x) => x.aktif && x.barcode && x.barcode === code); if (p) { addProd(p); toast(p.nama + ' masuk keranjang', 'success', 1400); } else toast('Barcode ' + code + ' belum terdaftar.', 'warning'); }); return; }
      if (e.target.closest('[data-open-cart]')) { cartSheet(); return; }
      if (e.target.closest('[data-pay]')) { if (AppState.cart.length) go('bayar'); return; }
      if (e.target.closest('[data-clear-cart]')) { confirmDlg({ title: 'Kosongkan keranjang?', ok: 'Kosongkan', danger: true }).then((y) => y && Cart.clear()); }
    });
    qIn.addEventListener('input', () => setQty(num(qIn.value) || 1));
    qIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') addFc(); });
    const search = $('[data-search]', el);
    search.addEventListener('input', debounce(() => { st.q = search.value.trim().toLowerCase(); this.renderProd(el); }, 200));
    search.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const code = search.value.trim(); if (!code) return;
      const p = AppState.products.find((x) => x.aktif && x.barcode && x.barcode === code)
        || (() => { const r = this.filtered(); return r.length === 1 ? r[0] : null; })();
      if (p) { addProd(p); search.value = ''; st.q = ''; this.renderProd(el); }
    });
    setQty(1);
  },
  filtered() {
    const st = this.st;
    return AppState.products.filter((p) => p.aktif && (st.cat === 'Semua' || p.kategori === st.cat)
      && (!st.q || p.nama.toLowerCase().includes(st.q) || (p.barcode || '').includes(st.q) || p.kategori.toLowerCase().includes(st.q)));
  },
  paintTabs(el) {
    $$('[data-tab]', el).forEach((b) => { const on = b.dataset.tab === this.st.tab; b.setAttribute('aria-selected', on); b.className = 'h-10 rounded-sm font-label text-label-md ' + (on ? 'bg-accent text-on-accent' : 'bg-surface text-on-surface-variant hover:text-primary'); });
    $$('[data-pane]', el).forEach((p) => { p.hidden = p.dataset.pane !== this.st.tab; });
  },
  renderSvc(el) {
    const list = AppState.services.filter((s) => s.aktif);
    if (!this.st.svc || !list.find((s) => s.id === this.st.svc)) this.st.svc = list[0] ? list[0].id : null;
    const g = $('[data-svc-grid]', el);
    g.innerHTML = list.length ? list.map((s) => {
      const sel = s.id === this.st.svc, per = /lembar/i.test(s.satuan) ? '/lbr' : '';
      return `<button type="button" data-svc="${esc(s.id)}" class="press min-h-[84px] rounded-lg bg-surface text-on-surface p-3 shadow-[0_2px_8px_rgba(33,56,74,0.08)] flex flex-col items-start justify-between gap-gutter-xs text-left ${sel ? 'border-2 border-primary' : 'border border-outline hover:border-primary'}">
        <span class="inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-sm ${sel ? 'bg-primary text-on-primary' : s.warna === 'Warna' ? 'bg-accent-soft text-on-accent' : 'bg-primary-soft text-primary'}">${sel ? 'Terpilih' : esc(s.label || s.satuan)}</span>
        <span class="font-title text-title-md text-primary">${esc(s.nama)}</span>
        <span class="text-body-sm text-on-surface-variant tabular-nums">${rp(s.harga)}${per}</span></button>`;
    }).join('') : `<div class="col-span-full">${emptyState('printer', 'Belum ada layanan fotocopy aktif.', isOwner() ? '<a href="#/layanan" class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center">Atur Layanan</a>' : '')}</div>`;
    const s = list.find((x) => x.id === this.st.svc);
    $('[data-q-title]', el).textContent = s && !/lembar/i.test(s.satuan) ? 'Jumlah' : 'Jumlah Lembar';
    $('[data-q-label]', el).textContent = s ? `${s.nama} · ${rp(s.harga)}${/lembar/i.test(s.satuan) ? '/lbr' : ''}` : 'Pilih layanan di atas';
    icons(g);
  },
  renderProd(el) {
    const cats = ['Semua'].concat([...new Set(AppState.products.filter((p) => p.aktif).map((p) => p.kategori))].sort());
    if (!cats.includes(this.st.cat)) this.st.cat = 'Semua';
    $('[data-cats]', el).innerHTML = cats.map((c) => `<button type="button" data-cat="${esc(c)}" class="chip ${c === this.st.cat ? 'on' : ''}">${esc(c)}</button>`).join('');
    const list = this.filtered(), shown = list.slice(0, 80);
    const g = $('[data-prod-grid]', el);
    g.innerHTML = shown.length ? shown.map((p) => {
      const low = p.stok <= p.stok_min;
      const badge = p.stok <= 0 ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-status-cancel-bg text-status-cancel-text font-label text-label-sm">Habis</span>'
        : low ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">Stok menipis</span>'
          : `<span class="font-label text-label-sm text-on-surface-variant tabular-nums">Stok ${fmtN(p.stok)}</span>`;
      return `<button type="button" data-prod="${esc(p.id)}" class="press rounded-md bg-surface border border-outline p-2.5 flex flex-col justify-between gap-1.5 text-left min-h-[84px] hover:border-primary">
        <span class="font-label text-label-lg text-primary line-clamp-2">${esc(p.nama)}</span>
        <span class="flex items-center justify-between gap-1 flex-wrap"><span class="text-body-sm text-on-surface tabular-nums">${rp(p.harga_jual)}</span>${badge}</span></button>`;
    }).join('') + (list.length > shown.length ? `<p class="col-span-full text-center text-body-sm text-on-surface-variant">${list.length - shown.length} barang lain — persempit pencarian.</p>` : '')
      : `<div class="col-span-full">${emptyState('package', this.st.q ? 'Barang tidak ditemukan.' : 'Belum ada barang.', isOwner() ? '<a href="#/produk" class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center">Tambah Barang</a>' : '')}</div>`;
    icons(g);
  },
  show(el) {
    this.paintTabs(el); this.renderSvc(el); this.renderProd(el); Cart.paint();
  }
});

/** Scan barcode dengan kamera (BarcodeDetector — Chrome Android). */
async function scanBarcode(onCode) {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { toast('Scan kamera belum didukung di browser ini. Ketik barcode atau pakai scanner USB.', 'warning', 4000); return; }
  let stream, stop = false;
  const s = Layer.open(`${sheetHead('Scan Barcode', 'Arahkan kamera ke barcode barang')}<video data-v class="w-full rounded-md bg-black aspect-[4/3] object-cover" playsinline muted></video>`, { onClose: () => { stop = true; if (stream) stream.getTracks().forEach((t) => t.stop()); } });
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = s.el.querySelector('[data-v]'); v.srcObject = stream; await v.play();
    const det = new BarcodeDetector();
    const tick = async () => {
      if (stop) return;
      try { const r = await det.detect(v); if (r.length) { const code = r[0].rawValue; s.close(); if (navigator.vibrate) navigator.vibrate(60); onCode(code); return; } } catch (e) {}
      setTimeout(tick, 250);
    };
    tick();
  } catch (e) { s.close(); toast('Kamera tidak bisa dibuka: ' + e.message, 'error'); }
}

/* =====================================================================
   PEMBAYARAN
   ===================================================================== */
registerPage('bayar', {
  title: 'Pembayaran', nav: 'kasir', cls: 'has-actionbar',
  template: () => `
  ${hdr('Pembayaran', { back: '#/kasir' })}
  <div class="w-full max-w-xl mx-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-md">
    <article class="card p-gutter-md flex flex-col gap-gutter-sm">
      <div data-items class="flex flex-col gap-gutter-xs"></div>
      <div class="border-t border-outline pt-gutter-sm flex items-center justify-between">
        <span class="text-body-md text-on-surface-variant">Diskon</span>
        <button type="button" data-disc class="font-label text-label-md text-primary underline underline-offset-2"></button>
      </div>
      <div class="border-t border-outline pt-gutter-sm flex items-baseline justify-between gap-gutter-sm">
        <span class="font-title text-title-md text-on-surface-variant">Total</span>
        <span data-total class="font-keypad text-display-lg text-primary tabular-nums">Rp 0</span>
      </div>
      <div class="border-t border-outline pt-gutter-sm flex items-center gap-gutter-sm">
        ${ic('calendar-clock', 'w-4 h-4 text-on-surface-variant shrink-0')}
        <span data-time class="font-label text-label-md text-primary tabular-nums flex-1 min-w-0"></span>
        <span data-time-chip class="inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-sm"></span>
        <button type="button" data-time-edit class="w-8 h-8 rounded-md inline-flex items-center justify-center text-primary hover:bg-background" aria-label="Ubah tanggal & waktu">${ic('pencil')}</button>
      </div>
    </article>
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-md text-primary">Metode Pembayaran</span>
      <div class="grid grid-cols-3 gap-gutter-sm" role="group" aria-label="Metode pembayaran">
        <button type="button" data-method="Tunai" class="method h-11 rounded-md font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('banknote')}<span>Tunai</span></button>
        <button type="button" data-method="QRIS" class="method h-11 rounded-md font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('qr-code')}<span>QRIS</span></button>
        <button type="button" data-method="Transfer" class="method h-11 rounded-md font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('landmark')}<span>Transfer</span></button>
      </div>
    </div>
    <div data-cash-box class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-md text-primary">Uang Diterima</span>
      <div data-cash class="grid grid-cols-2 gap-gutter-sm"></div>
      <input data-cash-in class="inp h-12 font-keypad text-label-lg" placeholder="Nominal lain (ketik)" aria-label="Nominal uang diterima">
    </div>
    <p data-noncash class="text-body-sm text-on-surface-variant bg-surface border border-outline rounded-md p-3" hidden>Pastikan dana sudah masuk sebelum menyelesaikan transaksi.</p>
    <div data-change-row class="rounded-md bg-surface border border-outline px-gutter-md py-3 flex items-center justify-between">
      <span data-change-lbl class="font-title text-title-md text-success">Kembalian:</span>
      <span data-change class="font-keypad text-headline-md text-success tabular-nums">Rp 0</span>
    </div>
    <button type="button" data-finish class="press w-full h-14 rounded-md bg-accent text-on-accent font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm">${ic('check-circle-2', 'w-5 h-5')}<span>Selesaikan Pembayaran</span></button>
  </div>`,
  init(el) {
    const st = this.st = { metode: 'Tunai', bayar: 0, mode: 'Otomatis', waktu: null };
    el.addEventListener('click', (e) => {
      const m = e.target.closest('[data-method]'); if (m) { st.metode = m.dataset.method; this.paint(el); return; }
      const c = e.target.closest('[data-cash-v]'); if (c) { st.bayar = Number(c.dataset.cashV); $('[data-cash-in]', el).value = ''; this.paint(el); return; }
      if (e.target.closest('[data-disc]')) { this.discSheet(el); return; }
      if (e.target.closest('[data-time-edit]')) { this.timeSheet(el); return; }
      const f = e.target.closest('[data-finish]'); if (f) this.finish(el, f);
    });
    const ci = $('[data-cash-in]', el); moneyInput(ci);
    ci.addEventListener('input', () => { st.bayar = num(ci.value); this.paint(el, true); });
    this._tick = setInterval(() => { if (!el.hidden && this.st.mode === 'Otomatis') $('[data-time]', el).textContent = fmtDT(nowMs()); }, 15000);
  },
  total() { const sub = Cart.subtotal(); return Math.max(0, sub - Math.min(sub, AppState.diskon || 0)); },
  paint(el, keepInput) {
    const st = this.st, sub = Cart.subtotal(), disc = Math.min(sub, AppState.diskon || 0), total = sub - disc, s = AppState.settings;
    $('[data-items]', el).innerHTML = AppState.cart.map((it) => `<div class="flex items-start justify-between gap-gutter-sm">
      <div class="flex flex-col min-w-0"><span class="font-label text-label-md text-primary">${esc(it.jenis === 'FC' ? 'Fotocopy ' + it.nama : it.nama)}</span>
      <span class="text-body-sm text-on-surface-variant tabular-nums">${fmtN(it.qty)}${it.jenis === 'FC' && /lembar/i.test(it.satuan) ? ' lbr' : ''} × ${rp(it.harga)}</span></div>
      <span class="font-keypad text-label-lg text-primary tabular-nums shrink-0">${rp(it.qty * it.harga)}</span></div>`).join('');
    $('[data-disc]', el).textContent = disc ? '− ' + rp(disc) + ' (ubah)' : '+ Tambah diskon';
    $('[data-total]', el).textContent = rp(total);
    // waktu
    const canManual = isOwner() && s.mode_waktu_struk === 'Manual';
    if (!canManual && st.mode === 'Manual') { st.mode = 'Otomatis'; st.waktu = null; }
    $('[data-time]', el).textContent = fmtDT(st.mode === 'Manual' ? st.waktu : nowMs());
    const chip = $('[data-time-chip]', el);
    chip.textContent = st.mode; chip.className = 'inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-sm ' + (st.mode === 'Manual' ? 'bg-accent text-on-accent' : 'bg-background text-on-surface-variant border border-outline');
    $('[data-time-edit]', el).hidden = !canManual;
    // metode
    $$('[data-method]', el).forEach((b) => { const on = b.dataset.method === st.metode; b.className = 'method h-11 rounded-md font-label text-label-md inline-flex items-center justify-center gap-1.5 ' + (on ? 'bg-primary text-on-primary' : 'bg-surface text-primary border border-outline hover:border-primary'); });
    const tunai = st.metode === 'Tunai';
    $('[data-cash-box]', el).hidden = !tunai; $('[data-noncash]', el).hidden = tunai;
    if (tunai) {
      const opts = [total];
      [2000, 5000, 10000, 20000, 50000, 100000].forEach((n) => { const v = Math.ceil(total / n) * n; if (v > total && !opts.includes(v)) opts.push(v); });
      const list = opts.sort((a, b) => a - b).slice(0, 4);
      if (!keepInput && st.bayar < total && !$('[data-cash-in]', el).value) st.bayar = 0;
      $('[data-cash]', el).innerHTML = list.map((v, i) => `<button type="button" data-cash-v="${v}" class="press h-12 rounded-md font-keypad text-label-lg tabular-nums ${st.bayar === v ? 'bg-accent text-on-accent border border-accent' : 'bg-surface text-primary border border-outline hover:border-primary'}">${i === 0 ? 'Uang Pas' : rp(v)}</button>`).join('');
    }
    const paid = tunai ? st.bayar : total, diff = paid - total;
    const ok = AppState.cart.length > 0 && (!tunai || (st.bayar > 0 && diff >= 0));
    $('[data-change-lbl]', el).textContent = tunai && st.bayar > 0 && diff < 0 ? 'Kurang:' : 'Kembalian:';
    $('[data-change-lbl]', el).className = 'font-title text-title-md ' + (diff < 0 && tunai && st.bayar > 0 ? 'text-error' : 'text-success');
    const ch = $('[data-change]', el);
    ch.textContent = rp(tunai ? Math.abs(st.bayar ? diff : 0) : 0);
    ch.className = 'font-keypad text-headline-md tabular-nums ' + (diff < 0 && tunai && st.bayar > 0 ? 'text-error' : 'text-success');
    const fin = $('[data-finish]', el); if (fin.dataset.busy !== '1') fin.disabled = !ok;
  },
  discSheet(el) {
    const sub = Cart.subtotal();
    let mode = 'rp';
    const s = Layer.open(`${sheetHead('Diskon', 'Subtotal ' + rp(sub))}
      <div class="seg grid-cols-2 mb-gutter-md"><button type="button" data-m="rp" class="on">Nominal (Rp)</button><button type="button" data-m="pct">Persen (%)</button></div>
      <input data-v class="inp h-12 font-keypad text-label-lg mb-1" inputmode="numeric" value="${AppState.diskon ? fmtN(AppState.diskon) : ''}" placeholder="0" autofocus>
      <p data-hint class="text-body-sm text-on-surface-variant mb-gutter-md"></p>
      <div class="grid grid-cols-2 gap-gutter-sm"><button type="button" data-del class="h-12 rounded-md border border-outline text-error font-label text-label-lg">Hapus Diskon</button>
      <button type="button" data-ok class="h-12 rounded-md bg-primary text-on-primary font-label text-label-lg">Terapkan</button></div>`);
    const v = s.el.querySelector('[data-v]'), hint = s.el.querySelector('[data-hint]');
    const val = () => { const n = num(v.value); return Math.min(sub, Math.round(mode === 'pct' ? sub * Math.min(100, n) / 100 : n)); };
    const upd = () => { hint.textContent = 'Potongan: ' + rp(val()) + ' → Total ' + rp(sub - val()); };
    v.addEventListener('input', () => { if (mode === 'rp') { const n = num(v.value); v.value = n ? fmtN(n) : ''; } upd(); });
    s.el.addEventListener('click', (e) => {
      const m = e.target.closest('[data-m]');
      if (m) { mode = m.dataset.m; $$('[data-m]', s.el).forEach((b) => b.classList.toggle('on', b === m)); v.value = ''; upd(); v.focus(); }
      if (e.target.closest('[data-del]')) { AppState.diskon = 0; Cart.save(); s.close(); this.st.bayar = 0; this.paint(el); }
      if (e.target.closest('[data-ok]')) { AppState.diskon = val(); Cart.save(); s.close(); this.st.bayar = 0; this.paint(el); }
    });
    upd();
  },
  timeSheet(el) {
    const st = this.st;
    const s = Layer.open(`${sheetHead('Tanggal & Waktu Transaksi', 'Dipakai di struk & laporan. Tidak boleh di masa depan.')}
      <label class="lbl">Tanggal & jam (WITA)</label>
      <input data-dt type="datetime-local" class="inp mb-1" max="${toLocalInput(nowMs())}" value="${toLocalInput(st.mode === 'Manual' ? st.waktu : nowMs())}">
      <p data-err class="text-body-sm text-error mb-1" hidden></p>
      <div class="grid grid-cols-2 gap-gutter-sm mt-gutter-md"><button type="button" data-auto class="h-12 rounded-md border border-outline text-primary font-label text-label-md">Kembali ke Otomatis</button>
      <button type="button" data-ok class="h-12 rounded-md bg-primary text-on-primary font-label text-label-lg">Terapkan</button></div>`);
    s.el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-auto]')) { st.mode = 'Otomatis'; st.waktu = null; s.close(); this.paint(el); }
      if (e.target.closest('[data-ok]')) {
        const ms = fromLocalInput(s.el.querySelector('[data-dt]').value), err = s.el.querySelector('[data-err]');
        if (!ms) { err.textContent = 'Pilih tanggal & jam.'; err.hidden = false; return; }
        if (ms > nowMs() + 60000) { err.textContent = 'Tanggal & waktu tidak boleh di masa depan.'; err.hidden = false; return; }
        if (nowMs() - ms > 7 * 864e5 && !(await confirmDlg({ title: 'Mundur lebih dari 7 hari', msg: 'Transaksi akan tercatat pada ' + fmtDT(ms) + '. Lanjutkan?', ok: 'Ya, pakai tanggal ini' }))) return;
        st.mode = 'Manual'; st.waktu = ms; s.close(); this.paint(el);
      }
    });
  },
  async finish(el, btn) {
    const st = this.st;
    // stok kurang → konfirmasi
    const short = AppState.cart.filter((it) => it.jenis === 'ATK').map((it) => {
      const p = AppState.products.find((x) => x.id === it.id);
      const need = AppState.cart.filter((x) => x.jenis === 'ATK' && x.id === it.id).reduce((a, b) => a + b.qty, 0);
      return p && need > p.stok ? p.nama + ' (sisa ' + fmtN(p.stok) + ')' : null;
    }).filter(Boolean);
    if (short.length && !(await confirmDlg({ title: 'Stok tidak cukup', msg: 'Stok tercatat kurang untuk: ' + [...new Set(short)].join(', ') + '. Tetap lanjutkan transaksi?', ok: 'Tetap lanjut' }))) return;

    await busy(btn, async () => {
      const total = this.total(), cu = uuid();
      const payload = {
        client_uuid: cu, diskon: Math.min(Cart.subtotal(), AppState.diskon || 0), metode: st.metode,
        bayar: st.metode === 'Tunai' ? st.bayar : total, mode_waktu: st.mode, waktu: st.mode === 'Manual' ? st.waktu : nowMs(),
        items: AppState.cart.map((it) => ({ jenis: it.jenis, id: it.id, nama: it.nama, satuan: it.satuan, harga: it.harga, qty: it.qty }))
      };
      let res = { success: false, network: true, message: 'Offline' };
      if (navigator.onLine !== false) res = await api('checkout', payload, { reqId: 'co-' + cu, tries: 1, timeout: 20000 });
      if (res.success) {
        applyStok(res.data.stok);
        Recent.add(res.data.trx);
        AppState.lastTrx = { trx: res.data.trx, pending: false };
        dropDataCache();
      } else if (res.network) {
        // simpan di perangkat → dikirim otomatis saat online (server menolak duplikat berkat client_uuid)
        const s = AppState.settings, w = wita(payload.waktu), n = Sync.list().length + 1;
        const trx = { no_struk: `${(s.prefix_struk || 'VSN')}-${w.y}${p2(w.m)}${p2(w.d)}-OFF${n}`, waktu: payload.waktu, mode_waktu: st.mode,
          subtotal: Cart.subtotal(), diskon: payload.diskon, total, bayar: payload.bayar, kembali: payload.bayar - total, metode: st.metode,
          status: 'Selesai', pengguna: AppState.user.nama, items: payload.items.map((x) => Object.assign({ subtotal: x.qty * x.harga }, x)) };
        payload.offline = true;
        Sync.add({ client_uuid: cu, payload, trx, created: Date.now() });
        const map = {}; payload.items.filter((x) => x.jenis === 'ATK').forEach((x) => { const p = AppState.products.find((q) => q.id === x.id); if (p) map[p.id] = (map[p.id] ?? p.stok) - x.qty; });
        applyStok(map);
        Recent.add(trx);
        AppState.lastTrx = { trx, pending: true };
        toast('Sedang offline — transaksi disimpan di perangkat dan dikirim otomatis saat online.', 'warning', 4500);
      } else { toast(res.message || 'Gagal menyimpan transaksi.', 'error', 4000); return; }
      Cart.clear();
      this.st = Object.assign(this.st, { metode: 'Tunai', bayar: 0, mode: 'Otomatis', waktu: null });
      $('[data-cash-in]', el).value = '';
      go('sukses');
    }, 'Menyimpan...');
  },
  show(el) {
    if (!AppState.cart.length) { go('kasir'); return; }
    this.paint(el); icons(el);
  }
});

/* =====================================================================
   SUKSES + STRUK
   ===================================================================== */
registerPage('sukses', {
  title: 'Struk', nav: 'kasir',
  template: () => `
  ${hdr('Struk', { back: '#/kasir' })}
  <div class="w-full max-w-xl mx-auto px-gutter-md py-gutter-md flex flex-col items-center gap-gutter-md">
    <div class="flex flex-col items-center text-center gap-gutter-xs">
      <div data-ok-ic class="w-12 h-12 rounded-full bg-success text-on-success inline-flex items-center justify-center shadow-sm">${ic('check', 'w-6 h-6')}</div>
      <h2 class="font-headline text-headline-md text-primary">Transaksi Berhasil</h2>
      <p data-no class="text-body-md text-on-surface-variant tabular-nums"></p>
      <span data-st></span>
    </div>
    <div data-rcpt class="w-full"></div>
    <div class="w-full flex flex-col gap-gutter-sm">
      <div class="grid grid-cols-2 gap-gutter-sm">
        <button type="button" data-print class="press h-12 rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs">${ic('printer')}<span>Cetak Struk</span></button>
        <button type="button" data-wa class="press h-12 rounded-md bg-success text-on-success font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs">${ic('message-circle')}<span>Kirim WA</span></button>
      </div>
      <button type="button" data-new class="press w-full h-12 rounded-md bg-surface text-primary border border-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs">${ic('plus-circle')}<span>Transaksi Baru</span></button>
    </div>
  </div>`,
  init(el) {
    el.addEventListener('click', (e) => {
      const lt = AppState.lastTrx; if (!lt) return;
      const pb = e.target.closest('[data-print]'); if (pb) busy(pb, () => Printer.print(lt.trx, { pending: lt.pending }), 'Mencetak...');
      if (e.target.closest('[data-wa]')) waSheet(lt.trx);
      if (e.target.closest('[data-new]')) go('kasir');
    });
    window.addEventListener('sync:done', () => { if (!el.hidden) this.show(el); });
  },
  show(el) {
    const lt = AppState.lastTrx;
    if (!lt) { go('kasir'); return; }
    $('[data-no]', el).textContent = 'No. ' + lt.trx.no_struk;
    $('[data-st]', el).innerHTML = lt.pending ? statusBadge('', true) : '';
    $('[data-ok-ic]', el).className = 'w-12 h-12 rounded-full inline-flex items-center justify-center shadow-sm ' + (lt.pending ? 'bg-warning text-on-warning' : 'bg-success text-on-success');
    $('[data-rcpt]', el).innerHTML = Printer.html(lt.trx, AppState.settings, { pending: lt.pending });
  }
});

/* =====================================================================
   RIWAYAT TRANSAKSI
   ===================================================================== */
registerPage('riwayat', {
  title: 'Riwayat',
  template: () => `
  ${hdr('Riwayat Transaksi', { right: `<button type="button" data-refresh class="w-9 h-9 rounded-md inline-flex items-center justify-center hover:bg-white/10" aria-label="Muat ulang">${ic('refresh-cw', 'w-5 h-5')}</button>` })}
  <div class="w-full max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
    <div class="flex flex-wrap items-center gap-gutter-sm">
      <input data-date type="date" class="inp w-auto h-10" aria-label="Tanggal" data-owner>
      <span data-kasir-today class="chip on" hidden>Hari ini</span>
      <div class="flex items-center gap-gutter-xs h-10 px-3 rounded bg-surface border border-outline flex-1 min-w-[180px]">${ic('search', 'w-4 h-4 text-on-surface-variant shrink-0')}
        <input data-q type="search" placeholder="Cari no. struk atau nama barang" class="w-full bg-transparent border-0 p-0 text-body-md focus:ring-0"></div>
      <select data-metode class="inp w-auto h-10 font-label text-label-md text-primary"><option value="">Metode: Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select>
    </div>
    <p data-sum class="text-body-sm text-on-surface-variant"></p>
    <div data-list class="flex flex-col gap-gutter-sm"></div>
  </div>`,
  init(el) {
    const d = $('[data-date]', el); d.value = todayKey(); d.max = todayKey();
    d.addEventListener('change', () => this.load(el));
    $('[data-q]', el).addEventListener('input', debounce(() => this.render(el), 200));
    $('[data-metode]', el).addEventListener('change', () => this.render(el));
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-refresh]')) { this.load(el, true); return; }
      const r = e.target.closest('[data-tx]'); if (r) this.detail(el, r.dataset.tx);
    });
    window.addEventListener('sync:done', () => { if (!el.hidden) this.load(el, true); });
  },
  date(el) { return isOwner() ? ($('[data-date]', el).value || todayKey()) : todayKey(); },
  load(el, force) {
    const date = this.date(el);
    this.data = null; this.render(el);
    return swr('tx:' + date, 'txList', { from: date, to: date }, (d) => { this.data = d.tx; this.render(el); },
      { fresh: 30000, force, onError: (r) => { this.data = []; this.err = r.message; this.render(el); } });
  },
  rows(el) {
    const date = this.date(el);
    const q = $('[data-q]', el).value.trim().toLowerCase(), m = $('[data-metode]', el).value;
    const pending = Sync.list().map((x) => Object.assign({ _pending: true }, x.trx)).filter((t) => dayKey(t.waktu) === date);
    const server = this.data || [];
    const known = new Set(server.map((t) => t.no_struk));
    const local = Recent.list().filter((t) => dayKey(t.waktu) === date && !known.has(t.no_struk) && !/-OFF\d+$/.test(t.no_struk));
    return pending.concat(local, server).filter((t) => (!m || t.metode === m) && (!q || t.no_struk.toLowerCase().includes(q) || (t.items || []).some((i) => i.nama.toLowerCase().includes(q))));
  },
  render(el) {
    const list = $('[data-list]', el);
    $('[data-kasir-today]', el).hidden = isOwner();
    if (this.data === null && !Sync.list().length) {
      list.innerHTML = '<div class="card p-gutter-md flex flex-col gap-gutter-sm">' + '<div class="sk h-5 w-2/3"></div><div class="sk h-4 w-1/3"></div>'.repeat(3) + '</div>';
      $('[data-sum]', el).textContent = 'Memuat...'; return;
    }
    const rows = this.rows(el); this._rows = rows;
    const done = rows.filter((t) => t.status !== 'Batal');
    $('[data-sum]', el).textContent = `${rows.length} transaksi · ${rp(done.reduce((a, b) => a + b.total, 0))} (tanpa yang batal)` + (this.err && !this.data?.length ? ' · ' + this.err : '');
    list.innerHTML = rows.length ? rows.map((t) => `
      <button type="button" data-tx="${esc(t.no_struk)}" class="card p-gutter-md flex items-center justify-between gap-gutter-sm text-left hover:bg-table-hover">
        <div class="flex flex-col gap-0.5 min-w-0">
          <span class="font-keypad font-semibold text-label-md text-primary tabular-nums truncate">${esc(t.no_struk)}</span>
          <span class="text-body-sm text-on-surface-variant tabular-nums">${fmtTime(t.waktu)} · ${fmtN(t.jml_item || (t.items || []).length)} item · ${esc(t.metode)}${t.mode_waktu === 'Manual' ? ' · <span class="text-warning font-semibold">Waktu diubah</span>' : ''}</span>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0"><span class="font-keypad font-semibold text-label-lg text-primary tabular-nums">${rp(t.total)}</span>${statusBadge(t.status, t._pending)}</div>
      </button>`).join('') : emptyState('receipt', 'Belum ada transaksi di tanggal ini.', '<a href="#/kasir" class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center">Buka Kasir</a>');
    icons(list);
  },
  detail(el, no) {
    const t = (this._rows || []).find((x) => x.no_struk === no); if (!t) return;
    const canCancel = isOwner() && !t._pending && t.status === 'Selesai' && !/-OFF\d+$/.test(t.no_struk);
    const s = Layer.open(`${sheetHead(t.no_struk, fmtLongDate(t.waktu) + ' · ' + fmtTime(t.waktu))}
      ${t.status === 'Batal' ? `<p class="mb-gutter-sm text-body-sm text-status-cancel-text bg-status-cancel-bg rounded-md p-2.5">Dibatalkan: ${esc(t.alasan_batal || '-')}</p>` : ''}
      ${t.mode_waktu === 'Manual' ? `<p class="mb-gutter-sm text-body-sm text-on-accent bg-accent-soft rounded-md p-2.5">Waktu diubah manual${t.waktu_input ? ' · dicatat ' + fmtDT(t.waktu_input) : ''}</p>` : ''}
      <div class="mb-gutter-md">${Printer.html(t, AppState.settings, { copy: false, pending: t._pending })}</div>
      <div class="grid grid-cols-2 gap-gutter-sm">
        <button type="button" data-print class="h-12 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('printer')}<span>Cetak Ulang</span></button>
        <button type="button" data-wa class="h-12 rounded-md bg-success text-on-success font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('message-circle')}<span>Kirim WA</span></button>
      </div>
      ${canCancel ? `<button type="button" data-cancel class="mt-gutter-sm w-full h-12 rounded-md border border-error text-error font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('x-circle')}<span>Batalkan Transaksi</span></button>` : ''}`);
    s.el.addEventListener('click', async (e) => {
      const pb = e.target.closest('[data-print]'); if (pb) busy(pb, () => Printer.print(t, { copy: true, pending: t._pending }), 'Mencetak...');
      if (e.target.closest('[data-wa]')) waSheet(t);
      const c = e.target.closest('[data-cancel]');
      if (c) {
        const alasan = await promptDlg({ title: 'Batalkan ' + t.no_struk + '?', label: 'Alasan pembatalan', placeholder: 'mis. salah input jumlah', ok: 'Batalkan', danger: true });
        if (!alasan) return;
        await busy(c, async () => {
          const res = await api('txCancel', { no_struk: t.no_struk, alasan });
          if (!res.success) { toast(res.message, 'error'); return; }
          applyStok(res.data.stok); dropDataCache();
          toast(res.message || 'Transaksi dibatalkan.', 'success');
          s.close(); this.load(el, true);
        }, 'Membatalkan...');
      }
    });
  },
  show(el) { this.load(el); }
});

/* =====================================================================
   LAINNYA (menu HP)
   ===================================================================== */
registerPage('lainnya', {
  title: 'Lainnya',
  template: () => `
  ${hdr('Lainnya')}
  <div class="w-full max-w-xl mx-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-md">
    <div class="card p-gutter-md flex items-center gap-gutter-md">
      <span class="w-12 h-12 rounded-lg bg-background border border-outline p-2 inline-flex" data-logo="dark"></span>
      <div class="min-w-0"><p data-who class="font-title text-title-md text-primary truncate"></p><p data-role class="text-body-sm text-on-surface-variant"></p></div>
    </div>
    <nav class="card divide-y divide-outline overflow-hidden" data-menu></nav>
    <p class="text-center text-body-sm text-on-surface-variant">Kasir Visena · Versi ${APP_VER}</p>
  </div>`,
  init(el) {
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'pin') pinSheet();
      if (a.dataset.act === 'sync') Sync.flush(true);
    });
  },
  show(el) {
    const u = AppState.user || {};
    $('[data-who]', el).textContent = u.nama || '';
    $('[data-role]', el).textContent = (isOwner() ? 'Pemilik' : 'Kasir') + ' · ' + (AppState.settings.nama_toko || 'VISENA');
    const item = (href, icon, label, extra = '') => `<a ${href} class="flex items-center gap-gutter-md px-gutter-md py-3.5 hover:bg-table-hover">${ic(icon, 'w-5 h-5 text-primary')}<span class="flex-1 font-label text-label-lg text-primary">${label}</span>${extra}${ic('chevron-right', 'w-4 h-4 text-on-surface-variant')}</a>`;
    const own = isOwner();
    $('[data-menu]', el).innerHTML = [
      own ? item('href="#/pengeluaran"', 'wallet', 'Pengeluaran') : '',
      own ? item('href="#/produk"', 'package', 'Produk &amp; Stok') : '',
      own ? item('href="#/layanan"', 'printer', 'Layanan Fotocopy') : '',
      own ? item('href="#/pengaturan"', 'settings', 'Profil Toko &amp; Struk') : '',
      item('href="#" data-act="pin" role="button"', 'key-round', 'Ganti PIN'),
      item('href="#" data-act="sync" role="button"', 'refresh-cw', 'Kirim transaksi offline', '<span data-sync-n class="px-2 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm" hidden>0</span>'),
      `<a href="#" data-pwa-install hidden class="flex items-center gap-gutter-md px-gutter-md py-3.5 hover:bg-table-hover">${ic('download', 'w-5 h-5 text-primary')}<span class="flex-1 font-label text-label-lg text-primary">Instal aplikasi di perangkat ini</span></a>`,
      `<button type="button" data-action="logout" class="w-full flex items-center gap-gutter-md px-gutter-md py-3.5 hover:bg-error-soft text-left">${ic('log-out', 'w-5 h-5 text-error')}<span class="flex-1 font-label text-label-lg text-error">Keluar</span></button>`
    ].join('');
    $$('[data-act]', el).forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
    icons(el); fillLogos(el); Sync.badge();
    window.dispatchEvent(new Event('pwa:repaint'));
  }
});

/* ---------------- Ganti PIN (semua pengguna) ---------------- */
function pinSheet() {
  const f = (k, l) => `<label class="lbl">${l}</label><input data-${k} type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="inp mb-gutter-sm font-keypad tracking-[0.4em]" placeholder="••••••">`;
  const s = Layer.open(`${sheetHead('Ganti PIN', 'PIN 6 digit angka untuk masuk aplikasi')}
    ${f('old', 'PIN lama')}${f('new', 'PIN baru')}${f('rep', 'Ulangi PIN baru')}
    <p data-err class="text-body-sm text-error mb-gutter-sm" hidden></p>
    <button type="button" data-save class="w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('save')}<span>Simpan PIN</span></button>`);
  const g = (k) => s.el.querySelector(`[data-${k}]`).value.trim();
  const err = (m) => { const e = s.el.querySelector('[data-err]'); e.textContent = m; e.hidden = !m; };
  s.el.querySelector('[data-save]').onclick = (e) => busy(e.currentTarget, async () => {
    if (!/^\d{6}$/.test(g('new'))) return err('PIN baru harus 6 digit angka.');
    if (g('new') !== g('rep')) return err('Ulangan PIN baru tidak sama.');
    const res = await api('pinChange', { old: g('old'), pin: g('new') });
    if (!res.success) return err(res.message);
    if (isOwner()) { AppState.pinDefault = false; saveMaster(); }
    s.close(); toast(res.message || 'PIN berhasil diganti.', 'success');
    if (AppState._page === 'dashboard') route();
  });
}
