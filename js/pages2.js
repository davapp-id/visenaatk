/* =====================================================================
   pages2.js — Dashboard, Laporan, Pengeluaran, Produk & Stok,
   Layanan Fotocopy, Pengaturan (khusus Pemilik)
   ===================================================================== */
'use strict';

/* ---------------- Agregasi rekap harian ---------------- */
function aggRekap(rows, from, to) {
  const a = { pendapatan: 0, modal: 0, op: 0, stok: 0, trx: 0, lembar: 0, diskon: 0, fc: {}, item: {} };
  (rows || []).forEach((r) => {
    if (r.tanggal < from || r.tanggal > to) return;
    ['pendapatan', 'modal', 'op', 'stok', 'trx', 'lembar', 'diskon'].forEach((k) => { a[k] += Number(r[k]) || 0; });
    Object.entries(r.fc || {}).forEach(([k, v]) => { a.fc[k] = (a.fc[k] || 0) + v; });
    Object.entries(r.item || {}).forEach(([k, v]) => { a.item[k] = (a.item[k] || 0) + v; });
  });
  a.pengeluaran = a.op + a.stok;
  a.laba = a.pendapatan - a.modal - a.op;
  a.kas = a.pendapatan - a.pengeluaran;
  return a;
}
const svcUnit = (n) => ((AppState.services.find((s) => s.nama === n) || {}).satuan === 'Pcs' ? 'pcs' : 'lbr');
const topN = (map, n = 5) => Object.entries(map || {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, n);
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
function trendTxt(a, b) { const p = pct(a, b); if (p === null) return { t: 'Belum ada data kemarin', c: 'text-on-surface-variant' }; return { t: (p >= 0 ? '↑ ' : '↓ ') + Math.abs(p) + '% vs kemarin', c: p >= 0 ? 'text-success' : 'text-warning' }; }

/** Grafik batang ganda (pendapatan hijau vs pengeluaran oranye). groups: [{label, a, b, hl, tip}] */
function barsChart(groups, h = 'h-36') {
  const max = Math.max(1, ...groups.map((g) => Math.max(g.a, g.b)));
  const many = groups.length > 12;
  return `<div class="${many ? 'overflow-x-auto no-scrollbar' : ''}"><div class="relative ${h} border-b border-outline flex items-end ${many ? 'gap-1' : 'justify-between gap-2'} px-1" style="${many ? `min-width:${groups.length * 30}px` : ''}">
    <div class="absolute inset-x-0 top-0 border-t border-dashed border-outline pointer-events-none"></div>
    <div class="absolute inset-x-0 top-1/3 border-t border-dashed border-outline pointer-events-none"></div>
    <div class="absolute inset-x-0 top-2/3 border-t border-dashed border-outline pointer-events-none"></div>
    ${groups.map((g, i) => `<button type="button" data-bar="${i}" title="${esc(g.tip || '')}" class="relative z-10 flex-1 flex items-end justify-center gap-1 h-full rounded-t ${g.hl ? 'bg-accent-soft/60' : ''}" style="${many ? 'min-width:26px' : ''}">
      <span class="w-3 rounded-t-sm bg-success" style="height:${Math.max(g.a ? 2 : 0, (g.a / max) * 100)}%"></span>
      <span class="w-3 rounded-t-sm bg-warning" style="height:${Math.max(g.b ? 2 : 0, (g.b / max) * 100)}%"></span></button>`).join('')}
  </div>
  <div class="flex ${many ? 'gap-1' : 'justify-between gap-2'} px-1 pt-1.5" style="${many ? `min-width:${groups.length * 30}px` : ''}">${groups.map((g) => `<span class="flex-1 text-center font-body text-label-sm tabular-nums ${g.hl ? 'text-primary font-semibold' : 'text-on-surface-variant'}" style="${many ? 'min-width:26px;font-size:10px' : ''}">${esc(g.label)}</span>`).join('')}</div></div>
  <p data-bar-info class="text-body-sm text-primary min-h-[16px] tabular-nums"></p>`;
}
function bindBars(root, groups) {
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-bar]'); if (!b) return; const g = groups[Number(b.dataset.bar)]; const p = $('[data-bar-info]', root); if (p && g) p.textContent = g.tip; });
}
/** Batang horizontal. items: [[label, value]] */
function hBars(items, unit, hlTop) {
  if (!items.length) return '<p class="text-body-sm text-on-surface-variant py-2">Belum ada data di periode ini.</p>';
  const max = Math.max(...items.map((x) => x[1]));
  return items.map(([l, v], i) => `<div class="flex flex-col gap-1"><div class="flex items-center justify-between gap-2">
    <span class="text-body-md ${hlTop && i === 0 ? 'font-semibold text-primary' : 'text-on-surface'} truncate">${esc(l)}</span>
    <span class="font-keypad text-label-md text-primary tabular-nums shrink-0">${fmtN(v)} ${typeof unit === 'function' ? unit(l) : unit}</span></div>
    <div class="w-full h-2.5 rounded-full bg-background overflow-hidden"><div class="h-full rounded-full ${hlTop && i === 0 ? 'bg-accent' : 'bg-primary'}" style="width:${Math.max(3, (v / max) * 100)}%"></div></div></div>`).join('');
}
function kpi(icon, iconCls, label, value, valCls, sub, subCls = 'text-on-surface-variant') {
  return `<article class="h-full card p-3 flex flex-col justify-between gap-gutter-xs">
    <div class="flex items-center gap-gutter-xs"><span class="w-8 h-8 rounded-full ${iconCls} inline-flex items-center justify-center shrink-0">${ic(icon)}</span>
    <span class="font-label text-label-sm text-on-surface-variant">${label}</span></div>
    <span class="font-keypad text-title-md lg:text-headline-lg ${valCls} tabular-nums break-all">${value}</span>
    <span class="text-body-sm ${subCls} tabular-nums">${sub}</span></article>`;
}
function rangeSheet(title, from, to, onOk) {
  const s = Layer.open(`${sheetHead(title)}
    <div class="grid grid-cols-2 gap-gutter-sm mb-1"><div><label class="lbl">Dari</label><input data-f type="date" class="inp" value="${from}" max="${todayKey()}"></div>
    <div><label class="lbl">Sampai</label><input data-t type="date" class="inp" value="${to}" max="${todayKey()}"></div></div>
    <p data-err class="text-body-sm text-error" hidden></p>
    <button type="button" data-ok class="mt-gutter-md w-full h-12 rounded-md bg-primary text-on-primary font-label text-label-lg">Terapkan</button>`);
  s.el.querySelector('[data-ok]').onclick = () => {
    const f = s.el.querySelector('[data-f]').value, t = s.el.querySelector('[data-t]').value, e = s.el.querySelector('[data-err]');
    if (!f || !t || f > t) { e.textContent = 'Rentang tanggal tidak valid.'; e.hidden = false; return; }
    s.close(); onOk(f, t);
  };
}
function dashRange() { const t = todayKey(), d7 = addDays(t, -6), m1 = t.slice(0, 8) + '01'; return { from: d7 < m1 ? d7 : m1, to: t }; }
function weekStart(key) { const dow = wita(keyToMs(key) + 3600e3).dow; return addDays(key, -((dow + 6) % 7)); }

/* =====================================================================
   DASHBOARD
   ===================================================================== */
registerPage('dashboard', {
  auth: 'owner', title: 'Dashboard',
  template: () => `
  <header class="w-full max-w-5xl mx-auto px-gutter-md lg:px-gutter-lg pt-gutter-md pb-gutter-xs flex items-center justify-between gap-gutter-sm">
    <div class="flex flex-col min-w-0"><h1 data-greet class="font-headline text-headline-md text-primary truncate"></h1>
      <p data-date class="text-body-sm text-on-surface-variant"></p></div>
    <div class="flex items-center gap-gutter-sm">${onlinePill()}<span class="w-10 h-10 rounded-md bg-surface border border-outline shadow-[0_2px_8px_rgba(33,56,74,0.08)] p-1.5 inline-flex shrink-0" data-logo="dark"></span></div>
  </header>
  <div class="w-full max-w-5xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-sm flex flex-col gap-gutter-md">
    <div data-pinwarn hidden></div>
    <div class="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Filter periode">
      <button type="button" data-p="today" class="chip">Hari Ini</button><button type="button" data-p="week" class="chip">Minggu Ini</button>
      <button type="button" data-p="month" class="chip">Bulan Ini</button><button type="button" data-p="custom" class="chip text-primary">${ic('calendar', 'w-3.5 h-3.5')}<span data-custom-lbl>Pilih Tanggal</span></button>
    </div>
    <section data-kpi class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm items-stretch"></section>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
      <section data-chart class="card p-gutter-md flex flex-col gap-gutter-sm"></section>
      <section class="card p-gutter-md flex flex-col gap-gutter-sm"><h2 class="font-title text-title-md text-primary">Fotocopy Terlaris</h2><div data-fc class="flex flex-col gap-gutter-sm"></div></section>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
      <section class="card p-gutter-md flex flex-col gap-gutter-sm"><h2 class="font-title text-title-md text-primary">Barang Terlaris</h2><ol data-items class="flex flex-col divide-y divide-outline"></ol></section>
      <div data-stock></div>
    </div>
  </div>`,
  init(el) {
    this.period = 'today';
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-p]');
      if (p) {
        if (p.dataset.p === 'custom') { const c = this.custom || { from: todayKey(), to: todayKey() }; rangeSheet('Pilih Tanggal', c.from, c.to, (f, t) => this.loadCustom(el, f, t)); return; }
        this.period = p.dataset.p; this.render(el); return;
      }
      if (e.target.closest('[data-goto-pin]')) pinSheet();
    });
  },
  async loadCustom(el, from, to) {
    this.period = 'custom'; this.custom = { from, to, rekap: null }; this.render(el);
    const res = await swr('rep:' + from + ':' + to, 'report', { from, to }, (d) => { this.custom = { from, to, rekap: d.rekap }; this.render(el); }, { fresh: 60000 });
    if (!res.success) toast(res.message, 'error');
  },
  render(el) {
    const today = todayKey();
    $('[data-greet]', el).textContent = greet() + ', ' + ((AppState.user || {}).nama || '');
    $('[data-date]', el).textContent = fmtLongDate(nowMs());
    $$('[data-p]', el).forEach((b) => b.classList.toggle('on', b.dataset.p === this.period));
    $('[data-custom-lbl]', el).textContent = this.period === 'custom' && this.custom ? (this.custom.from === this.custom.to ? fmtKey(this.custom.from) : fmtKey(this.custom.from) + ' – ' + fmtKey(this.custom.to)) : 'Pilih Tanggal';
    const pw = $('[data-pinwarn]', el);
    pw.hidden = !AppState.pinDefault;
    pw.innerHTML = AppState.pinDefault ? `<div class="card border-l-4 border-l-error p-gutter-md flex items-start gap-gutter-sm"><span class="w-8 h-8 rounded-full bg-error-soft text-error inline-flex items-center justify-center shrink-0">${ic('shield-alert')}</span>
      <div class="flex-1"><p class="text-body-md text-on-surface">PIN masih bawaan (123456). Ganti sekarang agar toko aman.</p><button type="button" data-goto-pin class="mt-1 font-label text-label-md text-primary underline underline-offset-2">Ganti PIN</button></div></div>` : '';

    const d = this.data;
    if (!d && this.period !== 'custom') {
      $('[data-kpi]', el).innerHTML = '<div class="card p-3 h-28 sk"></div>'.repeat(4);
      $('[data-chart]', el).innerHTML = '<div class="sk h-5 w-2/3"></div><div class="sk h-36"></div>';
      return;
    }
    let from = today, to = today, rows = d ? d.rekap : [];
    if (this.period === 'week') from = weekStart(today);
    if (this.period === 'month') from = today.slice(0, 8) + '01';
    if (this.period === 'custom') { from = this.custom.from; to = this.custom.to; rows = this.custom.rekap; if (!rows) { $('[data-kpi]', el).innerHTML = '<div class="card p-3 h-28 sk"></div>'.repeat(4); return; } }
    const a = aggRekap(rows, from, to);
    let t1 = { t: fmtN(a.trx) + ' transaksi', c: 'text-on-surface-variant' }, t4 = { t: 'Periode terpilih', c: 'text-on-surface-variant' };
    if (this.period === 'today' && d) { const y = aggRekap(d.rekap, addDays(today, -1), addDays(today, -1)); t1 = trendTxt(a.pendapatan, y.pendapatan); t4 = trendTxt(a.lembar, y.lembar); }
    $('[data-kpi]', el).innerHTML =
      kpi('trending-up', 'bg-success/15 text-success', 'Pendapatan', rp(a.pendapatan), 'text-success', t1.t, t1.c) +
      kpi('wallet', 'bg-warning/20 text-on-warning', 'Pengeluaran', rp(a.pengeluaran), 'text-primary', 'Operasional ' + rp(a.op)) +
      kpi('coins', 'bg-primary-soft text-primary', 'Laba', rp(a.laba), a.laba < 0 ? 'text-error' : 'text-primary', a.pendapatan ? 'Margin ' + (Math.round((a.laba / a.pendapatan) * 1000) / 10).toLocaleString('id-ID') + '% · Kas ' + rp(a.kas) : 'Arus kas ' + rp(a.kas)) +
      kpi('files', 'bg-accent text-on-accent', 'Lembar Fotocopy', fmtN(a.lembar) + ' lbr', 'text-primary', t4.t, t4.c);
    // grafik 7 hari
    const groups = []; const src = d ? d.rekap : [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(today, -i), r = aggRekap(src, k, k), dow = wita(keyToMs(k) + 3600e3).dow;
      groups.push({ label: i === 0 ? 'Hari ini' : HARI_S[dow], a: r.pendapatan, b: r.pengeluaran, hl: i === 0, tip: `${fmtKey(k)}: Pendapatan ${rp(r.pendapatan)} · Pengeluaran ${rp(r.pengeluaran)}` });
    }
    const ch = $('[data-chart]', el);
    ch.innerHTML = `<h2 class="font-title text-title-md text-primary">Pendapatan vs Pengeluaran — 7 hari</h2>
      <div class="flex items-center gap-gutter-md"><span class="flex items-center gap-1.5 text-body-sm text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-sm bg-success"></span>Pendapatan</span>
      <span class="flex items-center gap-1.5 text-body-sm text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-sm bg-warning"></span>Pengeluaran</span></div>${barsChart(groups)}`;
    if (!ch._b) { ch._b = 1; ch.addEventListener('click', (e) => { const b = e.target.closest('[data-bar]'); if (b && this._groups) $('[data-bar-info]', ch).textContent = this._groups[b.dataset.bar].tip; }); }
    this._groups = groups;
    $('[data-fc]', el).innerHTML = hBars(topN(a.fc, 5), svcUnit, false);
    const unit = (n) => { const p = AppState.products.find((x) => x.nama === n); return p ? p.satuan : 'pcs'; };
    const it = topN(a.item, 5);
    $('[data-items]', el).innerHTML = it.length ? it.map(([n, q], i) => `<li class="py-2 flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm min-w-0"><span class="w-6 h-6 rounded-full ${i === 0 ? 'bg-accent text-on-accent' : 'bg-background text-primary border border-outline'} font-keypad text-label-sm inline-flex items-center justify-center shrink-0 tabular-nums">${i + 1}</span>
      <span class="text-body-md text-on-surface truncate">${esc(n)}</span></div><span class="font-keypad text-label-md text-primary tabular-nums shrink-0">${fmtN(q)} ${esc(unit(n))}</span></li>`).join('')
      : '<li class="py-2 text-body-sm text-on-surface-variant">Belum ada penjualan barang di periode ini.</li>';
    const low = AppState.products.filter((p) => p.aktif && p.stok <= p.stok_min).sort((x, y) => x.stok - y.stok);
    $('[data-stock]', el).innerHTML = low.length ? `<section role="alert" class="card border-l-4 border-l-warning p-gutter-md flex items-start gap-gutter-sm">
      <span class="w-8 h-8 rounded-full bg-warning/20 text-on-warning inline-flex items-center justify-center shrink-0 mt-0.5">${ic('alert-triangle')}</span>
      <div class="flex flex-col gap-1 min-w-0"><p class="text-body-md text-on-surface">Stok menipis: ${low.slice(0, 6).map((p) => `${esc(p.nama)} (sisa ${fmtN(p.stok)})`).join(', ')}${low.length > 6 ? ', +' + (low.length - 6) + ' lainnya' : ''}</p>
      <a href="#/produk/menipis" class="font-label text-label-md text-primary underline underline-offset-2">Kulakan sekarang</a></div></section>`
      : `<section class="card p-gutter-md flex items-center gap-gutter-sm"><span class="w-8 h-8 rounded-full bg-success/15 text-success inline-flex items-center justify-center">${ic('check')}</span><p class="text-body-md text-on-surface">Semua stok barang aman.</p></section>`;
    icons(el);
  },
  show(el) {
    fillLogos(el);
    this.render(el);
    const r = dashRange();
    swr('dash', 'report', r, (d) => { this.data = d; this.render(el); }, { fresh: 60000, onError: (x) => toast(x.message, 'error') });
  }
});

/* =====================================================================
   LAPORAN
   ===================================================================== */
registerPage('laporan', {
  auth: 'owner', title: 'Laporan',
  template: () => `
  ${hdr('Laporan', { desk: false })}
  <div class="w-full max-w-6xl mx-auto p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg">
    <header class="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
      <div class="flex flex-wrap items-center gap-gutter-md">
        <h1 class="hidden lg:block font-headline text-display-lg-mobile text-primary">Laporan</h1>
        <button type="button" data-range class="h-10 px-3 rounded-md bg-surface text-primary border border-outline shadow-[0_2px_8px_rgba(33,56,74,0.08)] inline-flex items-center gap-gutter-sm hover:border-primary">
          ${ic('calendar', 'w-4 h-4 text-on-surface-variant')}<span data-range-lbl class="text-body-md tabular-nums"></span>${ic('chevron-down', 'w-4 h-4 text-on-surface-variant')}</button>
      </div>
      <div class="flex items-center gap-gutter-sm">
        <button type="button" data-xls class="h-10 px-gutter-md rounded-md bg-success text-on-success font-label text-label-md inline-flex items-center gap-gutter-xs shadow-sm">${ic('file-spreadsheet')}<span>Unduh Excel</span></button>
        <button type="button" data-pdf class="h-10 px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-gutter-xs shadow-sm">${ic('file-text')}<span>Unduh PDF</span></button>
      </div>
    </header>
    <div class="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar -mt-gutter-sm">
      ${[['today', 'Hari Ini'], ['7d', '7 Hari'], ['month', 'Bulan Ini'], ['lmonth', 'Bulan Lalu'], ['year', 'Tahun Ini']].map(([k, l]) => `<button type="button" data-pre="${k}" class="chip">${l}</button>`).join('')}
    </div>
    <section data-sum class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"></section>
    <p data-sum2 class="text-body-sm text-on-surface-variant -mt-gutter-sm"></p>
    <section class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch">
      <article data-c1 class="card p-gutter-lg flex flex-col gap-gutter-md"></article>
      <article class="card p-gutter-lg flex flex-col gap-gutter-md">
        <div class="flex items-center justify-between gap-gutter-sm"><h2 class="font-title text-title-md text-primary">Lembar Fotocopy per Jenis Layanan</h2><span data-top class="hidden"></span></div>
        <div data-c2 class="flex flex-col gap-gutter-sm"></div></article>
    </section>
    <section class="card overflow-hidden flex flex-col">
      <div class="p-gutter-md border-b border-outline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
        <h2 class="font-title text-title-md text-primary">Rekap Transaksi</h2>
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <div class="flex items-center gap-gutter-xs h-10 px-3 rounded bg-background border border-outline min-w-[220px]">${ic('search', 'w-4 h-4 text-on-surface-variant shrink-0')}
            <input data-q type="search" placeholder="Cari no. struk" class="w-full bg-transparent border-0 p-0 text-body-md focus:ring-0"></div>
          <select data-m class="h-10 pl-3 pr-8 rounded bg-background border border-outline font-label text-label-md text-primary"><option value="">Metode Bayar: Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select>
        </div>
      </div>
      <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
        <thead class="bg-table-header border-b border-outline"><tr>
          ${['No. Struk', 'Tanggal', 'Jumlah Item', 'Total', 'Metode', 'Status'].map((h) => `<th class="px-gutter-md py-3 font-label text-label-sm uppercase tracking-wider text-on-surface-variant whitespace-nowrap">${h}</th>`).join('')}
        </tr></thead><tbody data-tb class="divide-y divide-outline text-body-md text-on-surface"></tbody></table></div>
      <div class="px-gutter-md py-3 border-t border-outline flex flex-wrap items-center justify-between gap-gutter-sm">
        <span data-pinfo class="text-body-sm text-on-surface-variant tabular-nums"></span><div data-pager class="flex items-center gap-1"></div></div>
    </section>
  </div>`,
  init(el) {
    this.mode = 'harian'; this.page = 1; this.setPreset('month');
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-pre]'); if (p) { this.setPreset(p.dataset.pre); this.load(el); return; }
      if (e.target.closest('[data-range]')) { rangeSheet('Rentang Laporan', this.from, this.to, (f, t) => { this.from = f; this.to = t; this.pre = ''; this.load(el); }); return; }
      const m = e.target.closest('[data-mode]'); if (m) { this.mode = m.dataset.mode; this.renderC1(el); return; }
      const pg = e.target.closest('[data-pg]'); if (pg) { this.page = Number(pg.dataset.pg); this.renderTable(el); return; }
      const x = e.target.closest('[data-xls]'); if (x) { busy(x, () => this.exportXls(), 'Menyiapkan...'); return; }
      const pd = e.target.closest('[data-pdf]'); if (pd) { busy(pd, () => this.exportPdf(), 'Menyiapkan...'); return; }
      const b = e.target.closest('[data-bar]'); if (b && this._groups) $('[data-bar-info]', el).textContent = this._groups[b.dataset.bar].tip;
    });
    $('[data-q]', el).addEventListener('input', debounce(() => { this.page = 1; this.renderTable(el); }, 200));
    $('[data-m]', el).addEventListener('change', () => { this.page = 1; this.renderTable(el); });
  },
  setPreset(k) {
    const t = todayKey(); this.pre = k;
    if (k === 'today') { this.from = t; this.to = t; }
    if (k === '7d') { this.from = addDays(t, -6); this.to = t; }
    if (k === 'month') { this.from = t.slice(0, 8) + '01'; this.to = t; }
    if (k === 'lmonth') { const f = addDays(t.slice(0, 8) + '01', -1); this.from = f.slice(0, 8) + '01'; this.to = f; }
    if (k === 'year') { this.from = t.slice(0, 4) + '-01-01'; this.to = t; }
    this.mode = (k === 'year') ? 'bulanan' : 'harian';
  },
  load(el) {
    this.d = null; this.page = 1; this.render(el);
    const f = this.from, t = this.to;
    return swr('rep:' + f + ':' + t + ':t', 'report', { from: f, to: t, withTx: true }, (d) => { if (f === this.from && t === this.to) { this.d = d; this.render(el); } },
      { fresh: 60000, onError: (r) => { toast(r.message, 'error'); } });
  },
  render(el) {
    $$('[data-pre]', el).forEach((b) => b.classList.toggle('on', b.dataset.pre === this.pre));
    $('[data-range-lbl]', el).textContent = this.from === this.to ? fmtKey(this.from) : fmtKey(this.from) + ' – ' + fmtKey(this.to);
    if (!this.d) {
      $('[data-sum]', el).innerHTML = '<div class="card h-24 sk"></div>'.repeat(4); $('[data-sum2]', el).textContent = '';
      $('[data-c1]', el).innerHTML = '<div class="sk h-5 w-1/2"></div><div class="sk h-44"></div>'; $('[data-c2]', el).innerHTML = '<div class="sk h-4"></div>'.repeat(4);
      $('[data-tb]', el).innerHTML = `<tr><td colspan="6" class="p-gutter-md"><div class="sk h-4 mb-2"></div><div class="sk h-4 w-2/3"></div></td></tr>`;
      return;
    }
    const a = this.a = aggRekap(this.d.rekap, this.from, this.to);
    const card = (l, v, c, s, sc = 'text-on-surface-variant') => `<article class="h-full card p-gutter-md flex flex-col justify-between gap-1"><span class="font-label text-label-sm text-on-surface-variant">${l}</span><span class="font-keypad text-title-md lg:text-headline-lg ${c} tabular-nums break-all">${v}</span><span class="text-body-sm ${sc} tabular-nums">${s}</span></article>`;
    $('[data-sum]', el).innerHTML = card('Pendapatan', rp(a.pendapatan), 'text-success', fmtN(a.trx) + ' transaksi') + card('Pengeluaran', rp(a.pengeluaran), 'text-primary', 'Operasional & kulakan')
      + card('Laba', rp(a.laba), a.laba < 0 ? 'text-error' : 'text-primary', a.pendapatan ? 'Margin bersih ' + (Math.round((a.laba / a.pendapatan) * 1000) / 10).toLocaleString('id-ID') + '%' : '—')
      + card('Total Lembar Fotocopy', fmtN(a.lembar) + ' lbr', 'text-primary', Object.keys(a.fc).length + ' jenis layanan');
    $('[data-sum2]', el).textContent = `Arus kas (uang masuk − semua uang keluar): ${rp(a.kas)} · Modal barang/layanan terjual: ${rp(a.modal)} · Biaya operasional: ${rp(a.op)} · Belanja stok: ${rp(a.stok)} · Diskon: ${rp(a.diskon)}`;
    this.renderC1(el);
    const top = topN(a.fc, 20);
    $('[data-top]', el).className = top.length ? 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm' : 'hidden';
    $('[data-top]', el).textContent = top.length ? 'Terlaris: ' + top[0][0] : '';
    $('[data-c2]', el).innerHTML = hBars(top, svcUnit, true);
    this.renderTable(el); icons(el);
  },
  renderC1(el) {
    const days = []; let k = this.from;
    while (k <= this.to && days.length < 400) { days.push(k); k = addDays(k, 1); }
    let groups;
    if (this.mode === 'bulanan') {
      const months = [...new Set(days.map((x) => x.slice(0, 7)))];
      groups = months.map((m) => { const r = aggRekap(this.d.rekap, m + '-01', m + '-31'); const [y, mm] = m.split('-').map(Number); return { label: BULAN[mm - 1], a: r.pendapatan, b: r.pengeluaran, tip: `${BULAN_P[mm - 1]} ${y}: Pendapatan ${rp(r.pendapatan)} · Pengeluaran ${rp(r.pengeluaran)}` }; });
    } else {
      groups = days.map((x) => { const r = aggRekap(this.d.rekap, x, x); return { label: Number(x.slice(8)) + (days.length <= 7 ? ' ' + BULAN[Number(x.slice(5, 7)) - 1] : ''), a: r.pendapatan, b: r.pengeluaran, hl: x === todayKey(), tip: `${fmtKey(x)}: Pendapatan ${rp(r.pendapatan)} · Pengeluaran ${rp(r.pengeluaran)}` }; });
    }
    this._groups = groups;
    $('[data-c1]', el).innerHTML = `<div class="flex items-center justify-between gap-gutter-sm flex-wrap"><h2 class="font-title text-title-md text-primary">Pendapatan vs Pengeluaran</h2>
      <div class="inline-flex p-0.5 rounded-md bg-background border border-outline" role="group"><button type="button" data-mode="harian" class="px-3 py-1 rounded-sm font-label text-label-sm ${this.mode === 'harian' ? 'bg-accent text-on-accent' : 'text-on-surface-variant'}">Harian</button>
      <button type="button" data-mode="bulanan" class="px-3 py-1 rounded-sm font-label text-label-sm ${this.mode === 'bulanan' ? 'bg-accent text-on-accent' : 'text-on-surface-variant'}">Bulanan</button></div></div>
      <div class="flex items-center gap-gutter-md"><span class="flex items-center gap-1.5 text-body-sm text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-sm bg-success"></span>Pendapatan</span><span class="flex items-center gap-1.5 text-body-sm text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-sm bg-warning"></span>Pengeluaran</span></div>
      ${barsChart(groups, 'h-44')}`;
  },
  rows(el) {
    const q = $('[data-q]', el).value.trim().toLowerCase(), m = $('[data-m]', el).value;
    return ((this.d && this.d.tx) || []).filter((t) => (!m || t.metode === m) && (!q || t.no_struk.toLowerCase().includes(q)));
  },
  renderTable(el) {
    const rows = this.rows(el), per = 10, pages = Math.max(1, Math.ceil(rows.length / per));
    this.page = Math.min(this.page, pages);
    const slice = rows.slice((this.page - 1) * per, this.page * per);
    $('[data-tb]', el).innerHTML = slice.length ? slice.map((t) => `<tr class="hover:bg-table-hover">
      <td class="px-gutter-md py-3 font-keypad font-medium text-primary tabular-nums whitespace-nowrap">${esc(t.no_struk)}</td>
      <td class="px-gutter-md py-3 text-on-surface-variant tabular-nums whitespace-nowrap">${fmtKey(dayKey(t.waktu))}, ${fmtTime(t.waktu)}${t.mode_waktu === 'Manual' ? ' ✎' : ''}</td>
      <td class="px-gutter-md py-3 tabular-nums whitespace-nowrap">${fmtN(t.jml_item)} item</td>
      <td class="px-gutter-md py-3 font-keypad font-semibold text-primary tabular-nums whitespace-nowrap">${rp(t.total)}</td>
      <td class="px-gutter-md py-3">${esc(t.metode)}</td><td class="px-gutter-md py-3">${statusBadge(t.status)}</td></tr>`).join('')
      : `<tr><td colspan="6" class="p-gutter-lg"><div class="flex items-center gap-gutter-md"><div class="w-14 h-14 rounded-lg bg-background border border-outline flex items-center justify-center text-on-surface-variant shrink-0">${ic('receipt', 'w-7 h-7')}</div>
        <div class="flex flex-col items-start gap-1"><p class="text-body-md text-primary">Belum ada transaksi di periode ini</p><button type="button" data-range class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center gap-1.5">${ic('calendar', 'w-3.5 h-3.5')}Ubah Tanggal</button></div></div></td></tr>`;
    $('[data-pinfo]', el).textContent = rows.length ? `Menampilkan ${(this.page - 1) * per + 1}–${(this.page - 1) * per + slice.length} dari ${fmtN(rows.length)} transaksi` : '';
    const btn = (p, l, on, dis) => `<button type="button" ${dis ? 'disabled' : `data-pg="${p}"`} class="w-8 h-8 rounded-full ${on ? 'bg-primary text-on-primary' : 'bg-background border border-outline text-primary'} font-keypad text-label-sm inline-flex items-center justify-center tabular-nums">${l}</button>`;
    let pg = '';
    if (pages > 1) {
      pg += btn(this.page - 1, ic('chevron-left'), false, this.page === 1);
      const set = [...new Set([1, this.page - 1, this.page, this.page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((x, y) => x - y);
      set.forEach((p, i) => { if (i && p - set[i - 1] > 1) pg += '<span class="px-1 text-on-surface-variant">…</span>'; pg += btn(p, p, p === this.page); });
      pg += btn(this.page + 1, ic('chevron-right'), false, this.page === pages);
    }
    $('[data-pager]', el).innerHTML = pg; icons($('[data-pager]', el)); icons($('[data-tb]', el));
  },
  async fetchAll() {
    const res = await api('batch', { calls: [{ action: 'txList', key: 'tx', data: { from: this.from, to: this.to } }, { action: 'expList', key: 'exp', data: { from: this.from, to: this.to } }] });
    if (!res.success) throw new Error(res.message);
    if (!res.data.tx.success) throw new Error(res.data.tx.message);
    return { tx: res.data.tx.data.tx, exp: res.data.exp.success ? res.data.exp.data : [] };
  },
  async exportXls() {
    if (!this.d) return toast('Data laporan belum termuat.', 'warning');
    try {
      const [, all] = await Promise.all([loadScript(LIB.xlsx), this.fetchAll()]);
      const a = this.a, s = AppState.settings, wb = XLSX.utils.book_new();
      const add = (name, aoa, widths) => { const ws = XLSX.utils.aoa_to_sheet(aoa); if (widths) ws['!cols'] = widths.map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, name); };
      add('Ringkasan', [[s.nama_toko + ' — Laporan Penjualan'], [s.alamat], ['Periode', fmtKey(this.from, true) + ' s.d. ' + fmtKey(this.to, true)], [],
        ['Pendapatan', a.pendapatan], ['Modal terjual', a.modal], ['Biaya operasional', a.op], ['Belanja stok', a.stok], ['Total pengeluaran', a.pengeluaran],
        ['Laba (pendapatan − modal − operasional)', a.laba], ['Arus kas (pendapatan − semua pengeluaran)', a.kas], ['Diskon diberikan', a.diskon], ['Jumlah transaksi', a.trx], ['Total lembar fotocopy', a.lembar]], [42, 22]);
      const days = []; let k = this.from; while (k <= this.to) { days.push(k); k = addDays(k, 1); }
      add('Harian', [['Tanggal', 'Pendapatan', 'Modal', 'Operasional', 'Belanja Stok', 'Laba', 'Transaksi', 'Lembar FC']].concat(days.map((x) => { const r = aggRekap(this.d.rekap, x, x); return [x, r.pendapatan, r.modal, r.op, r.stok, r.laba, r.trx, r.lembar]; })), [12, 14, 12, 12, 12, 12, 10, 10]);
      add('Transaksi', [['No. Struk', 'Waktu (WITA)', 'Mode Waktu', 'Subtotal', 'Diskon', 'Total', 'Bayar', 'Kembali', 'Metode', 'Status', 'Alasan Batal', 'Kasir']].concat(all.tx.slice().reverse().map((t) => [t.no_struk, fmtDT(t.waktu, { format_tanggal: 'yyyy-MM-dd' }, false), t.mode_waktu, t.subtotal, t.diskon, t.total, t.bayar, t.kembali, t.metode, t.status, t.alasan_batal, t.pengguna])), [20, 18, 10, 10, 8, 10, 10, 10, 9, 8, 20, 12]);
      const det = []; all.tx.slice().reverse().forEach((t) => (t.items || []).forEach((i) => det.push([t.no_struk, fmtDT(t.waktu, { format_tanggal: 'yyyy-MM-dd' }, false), i.jenis === 'FC' ? 'Fotocopy' : 'ATK', i.nama, i.qty, i.satuan, i.harga, i.subtotal, t.status])));
      add('Detail', [['No. Struk', 'Waktu', 'Jenis', 'Item', 'Qty', 'Satuan', 'Harga', 'Subtotal', 'Status']].concat(det), [20, 18, 9, 28, 6, 8, 10, 10, 8]);
      add('Pengeluaran', [['Tanggal', 'Kategori', 'Jenis Biaya', 'Keterangan', 'Nominal', 'Sumber']].concat(all.exp.slice().reverse().map((e) => [dayKey(e.tanggal), e.kategori, e.jenis, e.keterangan, e.nominal, e.sumber])), [12, 16, 14, 34, 12, 10]);
      add('Fotocopy', [['Layanan', 'Jumlah']].concat(topN(a.fc, 100)), [26, 10]);
      XLSX.writeFile(wb, `Laporan-${(s.nama_toko || 'Visena').replace(/\s+/g, '-')}_${this.from}_${this.to}.xlsx`);
      toast('Laporan Excel diunduh.', 'success');
    } catch (e) { toast(e.message, 'error'); }
  },
  async exportPdf() {
    if (!this.d) return toast('Data laporan belum termuat.', 'warning');
    try {
      await loadScript(LIB.jspdf); await loadScript(LIB.autotable);
      const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), s = AppState.settings, a = this.a;
      let y = 14;
      if (s.logo_b64) { try { doc.addImage(s.logo_b64, 'PNG', 14, 10, 16, 16); } catch (e) {} }
      const x0 = s.logo_b64 ? 34 : 14;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(33, 56, 74); doc.text(s.nama_toko || 'VISENA', x0, y + 1);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(91, 107, 120);
      doc.text(doc.splitTextToSize((s.alamat || '') + '  ·  HP/WA: ' + (s.no_hp || ''), 160), x0, y + 6);
      y = 30; doc.setDrawColor(246, 196, 48); doc.setLineWidth(0.8); doc.line(14, y, 196, y);
      y += 8; doc.setTextColor(33, 56, 74); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      doc.text('Laporan Penjualan  ·  ' + fmtKey(this.from, true) + ' s.d. ' + fmtKey(this.to, true), 14, y);
      const head = { fillColor: [33, 56, 74], textColor: 255, fontStyle: 'bold' }, opt = { styles: { fontSize: 9 }, headStyles: head, alternateRowStyles: { fillColor: [251, 246, 236] }, margin: { left: 14, right: 14 } };
      doc.autoTable(Object.assign({ startY: y + 4, head: [['Ringkasan', 'Nilai']], body: [['Pendapatan', rp(a.pendapatan)], ['Modal terjual', rp(a.modal)], ['Biaya operasional', rp(a.op)], ['Belanja stok', rp(a.stok)], ['Laba', rp(a.laba)], ['Arus kas', rp(a.kas)], ['Diskon', rp(a.diskon)], ['Jumlah transaksi', fmtN(a.trx)], ['Lembar fotocopy', fmtN(a.lembar) + ' lbr']], columnStyles: { 1: { halign: 'right' } } }, opt));
      const days = []; let k = this.from; while (k <= this.to) { const r = aggRekap(this.d.rekap, k, k); if (r.trx || r.pengeluaran) days.push([fmtKey(k), rp(r.pendapatan), rp(r.pengeluaran), rp(r.laba), fmtN(r.trx), fmtN(r.lembar)]); k = addDays(k, 1); }
      doc.autoTable(Object.assign({ startY: doc.lastAutoTable.finalY + 6, head: [['Tanggal', 'Pendapatan', 'Pengeluaran', 'Laba', 'Trx', 'Lembar']], body: days.length ? days : [['—', '', '', '', '', '']], columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } } }, opt));
      doc.autoTable(Object.assign({ startY: doc.lastAutoTable.finalY + 6, head: [['Layanan Fotocopy', 'Jumlah']], body: topN(a.fc, 50).map(([n, q]) => [n, fmtN(q)]), columnStyles: { 1: { halign: 'right' } } }, opt));
      doc.autoTable(Object.assign({ startY: doc.lastAutoTable.finalY + 6, head: [['Barang Terlaris', 'Terjual']], body: topN(a.item, 15).map(([n, q]) => [n, fmtN(q)]), columnStyles: { 1: { halign: 'right' } } }, opt));
      doc.autoTable(Object.assign({ startY: doc.lastAutoTable.finalY + 6, head: [['No. Struk', 'Waktu', 'Item', 'Total', 'Metode', 'Status']], body: (this.d.tx || []).slice().reverse().map((t) => [t.no_struk, fmtKey(dayKey(t.waktu)) + ' ' + fmtTime(t.waktu), fmtN(t.jml_item), rp(t.total), t.metode, t.status]), columnStyles: { 3: { halign: 'right' } } }, opt));
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(150); doc.text(`Dicetak ${fmtDT(nowMs())} · Halaman ${i}/${n}`, 14, 290); }
      doc.save(`Laporan-${(s.nama_toko || 'Visena').replace(/\s+/g, '-')}_${this.from}_${this.to}.pdf`);
      toast('Laporan PDF diunduh.', 'success');
    } catch (e) { toast(e.message, 'error'); }
  },
  show(el) { this.load(el); }
});

/* =====================================================================
   PENGELUARAN
   ===================================================================== */
registerPage('pengeluaran', {
  auth: 'owner', title: 'Pengeluaran',
  template: () => `
  ${hdr('Pengeluaran', { right: `<button type="button" data-kat class="h-9 px-3 rounded-md hover:bg-white/10 inline-flex items-center gap-1.5 font-label text-label-sm">${ic('tags')}<span class="hidden sm:inline">Kategori</span></button>` })}
  <div class="w-full max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
    <div class="flex items-center gap-gutter-sm flex-wrap">
      <input data-month type="month" class="inp w-auto h-10" aria-label="Bulan">
      <button type="button" data-add class="ml-auto h-10 px-4 rounded-md bg-accent text-on-accent font-label text-label-md inline-flex items-center gap-1.5 shadow-sm">${ic('plus')}<span>Catat Pengeluaran</span></button>
    </div>
    <section data-sum class="grid grid-cols-3 gap-gutter-sm"></section>
    <div data-list class="flex flex-col gap-gutter-sm"></div>
  </div>`,
  init(el) {
    const m = $('[data-month]', el); m.value = todayKey().slice(0, 7); m.max = todayKey().slice(0, 7);
    m.addEventListener('change', () => this.load(el));
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-add]')) { this.form(el); return; }
      if (e.target.closest('[data-kat]')) { katSheet(); return; }
      const r = e.target.closest('[data-exp]'); if (r && !e.target.closest('a')) this.form(el, (this.data || []).find((x) => x.id === r.dataset.exp));
    });
  },
  range(el) { const m = $('[data-month]', el).value || todayKey().slice(0, 7); const [y, mm] = m.split('-').map(Number); const last = new Date(Date.UTC(y, mm, 0)).getUTCDate(); return { from: m + '-01', to: m + '-' + p2(last) }; },
  load(el, force) {
    const r = this.range(el); this.data = null; this.render(el);
    return swr('exp:' + r.from + ':' + r.to, 'expList', r, (d) => { this.data = d; this.render(el); }, { fresh: 60000, force, onError: (x) => { this.data = []; this.render(el); toast(x.message, 'error'); } });
  },
  render(el) {
    const list = $('[data-list]', el);
    if (!this.data) { $('[data-sum]', el).innerHTML = '<div class="card h-20 sk"></div>'.repeat(3); list.innerHTML = '<div class="card h-16 sk"></div>'.repeat(3); return; }
    const op = this.data.filter((e) => e.jenis !== 'Belanja Stok').reduce((a, b) => a + b.nominal, 0), stk = this.data.filter((e) => e.jenis === 'Belanja Stok').reduce((a, b) => a + b.nominal, 0);
    const c = (l, v, cls) => `<article class="card p-3 flex flex-col gap-1"><span class="font-label text-label-sm text-on-surface-variant">${l}</span><span class="font-keypad text-label-lg ${cls} tabular-nums break-all">${rp(v)}</span></article>`;
    $('[data-sum]', el).innerHTML = c('Operasional', op, 'text-warning') + c('Belanja Stok', stk, 'text-primary') + c('Total', op + stk, 'text-primary');
    const groups = {}; this.data.forEach((e) => { (groups[dayKey(e.tanggal)] = groups[dayKey(e.tanggal)] || []).push(e); });
    const keys = Object.keys(groups).sort().reverse();
    list.innerHTML = keys.length ? keys.map((k) => `<div class="flex flex-col gap-gutter-xs"><p class="font-label text-label-sm text-on-surface-variant mt-1">${fmtKey(k, true)}</p>
      ${groups[k].map((e) => `<div data-exp="${esc(e.id)}" role="button" tabindex="0" class="card p-gutter-md flex items-center justify-between gap-gutter-sm cursor-pointer hover:bg-table-hover">
        <div class="flex flex-col gap-0.5 min-w-0"><div class="flex items-center gap-1.5 flex-wrap"><span class="font-label text-label-md text-primary">${esc(e.kategori)}</span>
        <span class="px-2 py-0.5 rounded-full font-label text-label-sm ${e.jenis === 'Belanja Stok' ? 'bg-primary-soft text-primary' : 'bg-accent-soft text-on-accent'}">${esc(e.jenis)}</span></div>
        <span class="text-body-sm text-on-surface-variant truncate">${esc(e.keterangan || '-')}</span></div>
        <div class="flex items-center gap-gutter-sm shrink-0">${e.nota ? `<a href="https://drive.google.com/file/d/${esc(e.nota)}/view" target="_blank" rel="noopener" class="w-8 h-8 rounded-md inline-flex items-center justify-center text-primary hover:bg-background" aria-label="Lihat nota">${ic('image')}</a>` : ''}
        <span class="font-keypad font-semibold text-label-lg text-primary tabular-nums">${rp(e.nominal)}</span></div></div>`).join('')}</div>`).join('')
      : emptyState('wallet', 'Belum ada pengeluaran di bulan ini.', '<button type="button" data-add class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center">Catat Pengeluaran</button>');
    icons(list);
  },
  form(el, e) {
    const edit = !!e;
    const kats = AppState.kategori.length ? AppState.kategori : [{ nama: 'Lain-lain', jenis: 'Operasional' }];
    const s = Layer.open(`${sheetHead(edit ? 'Ubah Pengeluaran' : 'Catat Pengeluaran')}
      <div class="grid grid-cols-2 gap-gutter-sm"><div><label class="lbl">Tanggal<span class="req">*</span></label><input data-tgl type="date" class="inp" max="${todayKey()}" value="${edit ? dayKey(e.tanggal) : todayKey()}"></div>
      <div><label class="lbl">Nominal<span class="req">*</span></label><input data-nom class="inp font-keypad" placeholder="0" value="${edit ? fmtN(e.nominal) : ''}"></div></div>
      <label class="lbl mt-gutter-sm">Kategori</label>
      <select data-kat class="inp">${kats.map((k) => `<option value="${esc(k.nama)}" ${edit && e.kategori === k.nama ? 'selected' : ''}>${esc(k.nama)} — ${esc(k.jenis)}</option>`).join('')}</select>
      <label class="lbl mt-gutter-sm">Keterangan</label><input data-ket class="inp" placeholder="mis. Kertas F4 5 rim" value="${edit ? esc(e.keterangan) : ''}">
      <label class="lbl mt-gutter-sm">Foto nota (opsional)</label>
      <label class="flex items-center gap-gutter-sm rounded-md border-2 border-dashed border-outline bg-table-hover p-3 cursor-pointer">
        <span data-prev class="w-14 h-14 rounded bg-surface border border-outline flex items-center justify-center overflow-hidden text-on-surface-variant">${ic('camera', 'w-6 h-6')}</span>
        <span class="text-body-sm text-on-surface-variant">${edit && e.nota ? 'Nota sudah ada — pilih foto untuk mengganti' : 'Ambil foto / pilih dari galeri'}</span>
        <input data-file type="file" accept="image/*" capture="environment" class="hidden"></label>
      <p data-err class="text-body-sm text-error mt-gutter-sm" hidden></p>
      <div class="grid ${edit ? 'grid-cols-[auto_1fr]' : 'grid-cols-1'} gap-gutter-sm mt-gutter-md">
        ${edit ? `<button type="button" data-del class="h-12 px-4 rounded-md border border-error text-error font-label text-label-md inline-flex items-center gap-1.5">${ic('trash-2')}Hapus</button>` : ''}
        <button type="button" data-save class="h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('save')}<span>Simpan</span></button></div>`);
    const q = (k) => s.el.querySelector(`[data-${k}]`); moneyInput(q('nom'));
    let nota = '';
    q('file').addEventListener('change', async () => {
      const f = q('file').files[0]; if (!f) return;
      try { const img = await readImage(f); nota = resizeImage(img, 1280, 'image/jpeg', 0.75); q('prev').innerHTML = `<img src="${nota}" class="w-full h-full object-cover" alt="">`; }
      catch (x) { toast(x.message, 'error'); }
    });
    const err = (m) => { q('err').textContent = m; q('err').hidden = !m; };
    q('save').onclick = (ev) => busy(ev.currentTarget, async () => {
      const nominal = num(q('nom').value);
      if (nominal <= 0) { q('nom').classList.add('err'); return err('Nominal wajib diisi.'); }
      const res = await api('expSave', { id: edit ? e.id : '', tanggal: keyToMs(q('tgl').value) + (wita(nowMs()).h * 3600e3 + wita(nowMs()).mi * 60e3), kategori: q('kat').value, keterangan: q('ket').value.trim(), nominal, nota_b64: nota, nota: edit ? e.nota : '' });
      if (!res.success) return err(res.message);
      dropDataCache(); s.close(); toast(res.message || 'Tersimpan.', 'success'); this.load(el, true);
    });
    if (edit) q('del').onclick = async (ev) => {
      const b = ev.currentTarget;
      if (!(await confirmDlg({ title: 'Hapus pengeluaran?', msg: `${e.kategori} ${rp(e.nominal)} akan dihapus dari catatan & laporan.`, ok: 'Hapus', danger: true }))) return;
      busy(b, async () => { const res = await api('expDelete', { id: e.id }); if (!res.success) return err(res.message); dropDataCache(); s.close(); toast(res.message, 'success'); this.load(el, true); }, 'Menghapus...');
    };
  },
  show(el) { this.load(el); }
});

function katSheet() {
  let list = AppState.kategori.map((k) => Object.assign({}, k));
  const s = Layer.open(`${sheetHead('Kategori Pengeluaran', '"Belanja Stok" = kulakan/kertas/toner (tidak mengurangi laba). "Operasional" = listrik, sewa, servis.')}
    <div data-rows class="flex flex-col gap-gutter-sm"></div>
    <button type="button" data-addrow class="mt-gutter-sm h-10 px-3 rounded-md border border-outline text-primary font-label text-label-md inline-flex items-center gap-1.5">${ic('plus')}Tambah kategori</button>
    <p data-err class="text-body-sm text-error mt-gutter-sm" hidden></p>
    <button type="button" data-save class="mt-gutter-md w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('save')}<span>Simpan Kategori</span></button>`);
  const paint = () => {
    s.el.querySelector('[data-rows]').innerHTML = list.map((k, i) => `<div class="grid grid-cols-[1fr_140px_auto] gap-gutter-xs items-center">
      <input data-n="${i}" class="inp h-10" value="${esc(k.nama)}" placeholder="Nama kategori">
      <select data-j="${i}" class="inp h-10 text-body-sm"><option ${k.jenis === 'Operasional' ? 'selected' : ''}>Operasional</option><option ${k.jenis === 'Belanja Stok' ? 'selected' : ''}>Belanja Stok</option></select>
      <button type="button" data-rm="${i}" class="w-10 h-10 rounded-md text-error inline-flex items-center justify-center hover:bg-error-soft" aria-label="Hapus">${ic('trash-2')}</button></div>`).join('');
    icons(s.el);
  };
  s.el.addEventListener('input', (e) => { const n = e.target.dataset.n, j = e.target.dataset.j; if (n !== undefined) list[n].nama = e.target.value; if (j !== undefined) list[j].jenis = e.target.value; });
  s.el.addEventListener('change', (e) => { const j = e.target.dataset.j; if (j !== undefined) list[j].jenis = e.target.value; });
  s.el.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]'); if (rm) { list.splice(Number(rm.dataset.rm), 1); paint(); }
    if (e.target.closest('[data-addrow]')) { list.push({ nama: '', jenis: 'Operasional' }); paint(); }
  });
  s.el.querySelector('[data-save]').onclick = (ev) => busy(ev.currentTarget, async () => {
    const clean = list.filter((k) => k.nama.trim());
    const res = await api('katSave', { kategori: clean });
    if (!res.success) { const er = s.el.querySelector('[data-err]'); er.textContent = res.message; er.hidden = false; return; }
    AppState.kategori = res.data.kategori; saveMaster(); s.close(); toast(res.message, 'success');
  });
  paint();
}

/* =====================================================================
   PRODUK & STOK
   ===================================================================== */
registerPage('produk', {
  auth: 'owner', title: 'Produk & Stok',
  template: () => `
  ${hdr('Produk & Stok', { right: `<button type="button" data-import class="h-9 px-3 rounded-md hover:bg-white/10 inline-flex items-center gap-1.5 font-label text-label-sm">${ic('file-up')}<span class="hidden sm:inline">Impor Excel</span></button>` })}
  <div class="w-full max-w-4xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
    <div class="flex items-center gap-gutter-sm flex-wrap">
      <div class="flex items-center gap-gutter-xs h-10 px-3 rounded bg-surface border border-outline flex-1 min-w-[200px]">${ic('search', 'w-4 h-4 text-on-surface-variant shrink-0')}
        <input data-q type="search" placeholder="Cari nama, kategori, barcode" class="w-full bg-transparent border-0 p-0 text-body-md focus:ring-0"></div>
      <button type="button" data-add class="h-10 px-4 rounded-md bg-accent text-on-accent font-label text-label-md inline-flex items-center gap-1.5 shadow-sm">${ic('plus')}<span>Barang</span></button>
    </div>
    <div class="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar">
      ${[['all', 'Semua'], ['menipis', 'Stok menipis'], ['nonaktif', 'Nonaktif']].map(([k, l]) => `<button type="button" data-f="${k}" class="chip">${l}</button>`).join('')}
    </div>
    <p data-info class="text-body-sm text-on-surface-variant"></p>
    <div data-list class="flex flex-col gap-gutter-sm"></div>
  </div>`,
  init(el) {
    this.f = 'all';
    $('[data-q]', el).addEventListener('input', debounce(() => this.render(el), 150));
    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]'); if (f) { this.f = f.dataset.f; this.render(el); return; }
      if (e.target.closest('[data-add]')) { prodForm(null, () => this.render(el)); return; }
      if (e.target.closest('[data-import]')) { importSheet(() => this.render(el)); return; }
      const a = e.target.closest('[data-pa]'); if (!a) return;
      const p = AppState.products.find((x) => x.id === a.dataset.id); if (!p) return;
      if (a.dataset.pa === 'edit') prodForm(p, () => this.render(el));
      if (a.dataset.pa === 'in') stokInSheet(p, () => this.render(el));
      if (a.dataset.pa === 'op') opnameSheet(p, () => this.render(el));
    });
  },
  render(el) {
    const q = $('[data-q]', el).value.trim().toLowerCase();
    $$('[data-f]', el).forEach((b) => b.classList.toggle('on', b.dataset.f === this.f));
    let list = AppState.products.slice();
    if (this.f === 'menipis') list = list.filter((p) => p.aktif && p.stok <= p.stok_min);
    else if (this.f === 'nonaktif') list = list.filter((p) => !p.aktif); else list = list.filter((p) => p.aktif);
    if (q) list = list.filter((p) => p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q) || (p.barcode || '').includes(q));
    list.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    const nilai = AppState.products.filter((p) => p.aktif).reduce((a, p) => a + Math.max(0, p.stok) * p.harga_beli, 0);
    $('[data-info]', el).textContent = `${list.length} barang · Nilai stok (harga beli): ${rp(nilai)}`;
    const shown = list.slice(0, 200);
    $('[data-list]', el).innerHTML = shown.length ? shown.map((p) => {
      const low = p.stok <= p.stok_min;
      return `<div class="card p-gutter-md flex flex-col sm:flex-row sm:items-center gap-gutter-sm">
        <div class="flex-1 min-w-0"><p class="font-label text-label-lg text-primary">${esc(p.nama)}${p.aktif ? '' : ' <span class="text-body-sm text-on-surface-variant">(nonaktif)</span>'}</p>
          <p class="text-body-sm text-on-surface-variant">${esc(p.kategori)} · ${esc(p.satuan)} · beli ${rp(p.harga_beli)} · <b class="text-primary">jual ${rp(p.harga_jual)}</b>${p.barcode ? ' · ' + esc(p.barcode) : ''}</p></div>
        <div class="flex items-center gap-gutter-xs shrink-0">
          <span class="px-2.5 py-1 rounded-full font-label text-label-sm tabular-nums ${p.stok <= 0 ? 'bg-status-cancel-bg text-status-cancel-text' : low ? 'bg-warning text-on-warning' : 'bg-status-done-bg text-status-done-text'}">Stok ${fmtN(p.stok)}</span>
          <button type="button" data-pa="in" data-id="${esc(p.id)}" class="h-9 px-2.5 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center gap-1">${ic('package-plus', 'w-3.5 h-3.5')}Kulakan</button>
          <button type="button" data-pa="op" data-id="${esc(p.id)}" class="w-9 h-9 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Stok opname">${ic('clipboard-check')}</button>
          <button type="button" data-pa="edit" data-id="${esc(p.id)}" class="w-9 h-9 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Ubah">${ic('pencil')}</button>
        </div></div>`;
    }).join('') : emptyState('package', 'Tidak ada barang di daftar ini.', '<button type="button" data-add class="h-9 px-3 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center">Tambah Barang</button>');
    icons($('[data-list]', el));
  },
  show(el, param) { if (param === 'menipis') this.f = 'menipis'; this.render(el); }
});

function upsertProduct(p) { const i = AppState.products.findIndex((x) => x.id === p.id); if (i > -1) AppState.products[i] = p; else AppState.products.push(p); saveMaster(); }

function prodForm(p, done) {
  const edit = !!p; p = p || { nama: '', kategori: '', satuan: 'pcs', harga_beli: 0, harga_jual: 0, stok: 0, stok_min: 5, barcode: '', aktif: true };
  const cats = [...new Set(AppState.products.map((x) => x.kategori))].sort();
  const s = Layer.open(`${sheetHead(edit ? 'Ubah Barang' : 'Tambah Barang')}
    <label class="lbl">Nama barang<span class="req">*</span></label><input data-nama class="inp mb-gutter-sm" value="${esc(p.nama)}" autofocus>
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Kategori</label><input data-kat class="inp" list="dl-kat" value="${esc(p.kategori)}" placeholder="Alat Tulis"></div>
      <div><label class="lbl">Satuan</label><input data-sat class="inp" list="dl-sat" value="${esc(p.satuan)}"></div></div>
    <datalist id="dl-kat">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
    <datalist id="dl-sat">${['pcs', 'buah', 'lembar', 'rim', 'pak', 'lusin', 'box', 'set', 'botol'].map((c) => `<option value="${c}">`).join('')}</datalist>
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Harga beli</label><input data-beli class="inp font-keypad" value="${p.harga_beli ? fmtN(p.harga_beli) : ''}" placeholder="0"></div>
      <div><label class="lbl">Harga jual<span class="req">*</span></label><input data-jual class="inp font-keypad" value="${p.harga_jual ? fmtN(p.harga_jual) : ''}" placeholder="0"></div></div>
    <p data-margin class="text-body-sm text-on-surface-variant -mt-1 mb-gutter-sm"></p>
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm">
      ${edit ? `<div><label class="lbl">Stok sekarang</label><input class="inp bg-background" value="${fmtN(p.stok)}" readonly title="Ubah lewat Kulakan / Opname"></div>` : `<div><label class="lbl">Stok awal</label><input data-stok class="inp font-keypad" inputmode="numeric" value="0"></div>`}
      <div><label class="lbl">Stok minimum</label><input data-min class="inp font-keypad" inputmode="numeric" value="${p.stok_min}"></div></div>
    <label class="lbl">Barcode (opsional)</label>
    <div class="flex gap-gutter-xs mb-gutter-sm"><input data-bc class="inp" value="${esc(p.barcode)}" placeholder="Scan / ketik"><button type="button" data-scanbc class="w-11 h-11 shrink-0 rounded-md border border-outline text-primary inline-flex items-center justify-center" aria-label="Scan">${ic('scan-barcode', 'w-5 h-5')}</button></div>
    <div class="flex items-center justify-between py-1 mb-gutter-sm"><span class="text-body-md text-primary">Aktif (tampil di kasir)</span><button type="button" data-aktif role="switch" aria-checked="${p.aktif}" class="switch" aria-label="Aktif"></button></div>
    <p data-err class="text-body-sm text-error mb-gutter-sm" hidden></p>
    <button type="button" data-save class="w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('save')}<span>Simpan Barang</span></button>
    ${edit ? `<button type="button" data-hist class="mt-gutter-sm w-full h-10 rounded-md text-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('history')}Riwayat stok</button><div data-histbox></div>` : ''}`);
  const q = (k) => s.el.querySelector(`[data-${k}]`);
  ['beli', 'jual'].forEach((k) => moneyInput(q(k)));
  const marg = () => { const b = num(q('beli').value), j = num(q('jual').value); q('margin').textContent = j ? `Untung per ${q('sat').value || 'pcs'}: ${rp(j - b)}${b ? ' (' + Math.round(((j - b) / b) * 100) + '%)' : ''}` : ''; };
  s.el.addEventListener('input', marg); marg();
  q('aktif').onclick = () => q('aktif').setAttribute('aria-checked', q('aktif').getAttribute('aria-checked') !== 'true');
  q('scanbc').onclick = () => scanBarcode((c) => { q('bc').value = c; });
  q('save').onclick = (ev) => busy(ev.currentTarget, async () => {
    const er = (m) => { q('err').textContent = m; q('err').hidden = !m; };
    if (!q('nama').value.trim()) return er('Nama barang wajib diisi.');
    if (num(q('jual').value) <= 0) return er('Harga jual wajib diisi.');
    const res = await api('prodSave', { id: edit ? p.id : '', nama: q('nama').value.trim(), kategori: q('kat').value.trim(), satuan: q('sat').value.trim(),
      harga_beli: num(q('beli').value), harga_jual: num(q('jual').value), stok: edit ? undefined : num(q('stok').value), stok_min: num(q('min').value), barcode: q('bc').value.trim(),
      aktif: q('aktif').getAttribute('aria-checked') === 'true' });
    if (!res.success) return er(res.message);
    upsertProduct(res.data); s.close(); toast(res.message, 'success'); done && done();
  });
  if (edit) q('hist').onclick = (ev) => busy(ev.currentTarget, async () => {
    const res = await api('stokHistory', { id_produk: p.id });
    q('histbox').innerHTML = res.success ? (res.data.length ? `<ul class="mt-gutter-sm divide-y divide-outline text-body-sm">${res.data.map((h) => `<li class="py-2 flex justify-between gap-2"><span>${fmtKey(dayKey(h.tanggal))} · ${esc(h.jenis)}${h.pemasok ? ' · ' + esc(h.pemasok) : ''}${h.ket ? ' · ' + esc(h.ket) : ''}</span><b class="tabular-nums ${h.qty < 0 ? 'text-error' : 'text-success'}">${h.qty > 0 ? '+' : ''}${fmtN(h.qty)}</b></li>`).join('')}</ul>` : '<p class="mt-gutter-sm text-body-sm text-on-surface-variant">Belum ada riwayat kulakan/opname.</p>') : `<p class="text-error text-body-sm">${esc(res.message)}</p>`;
  }, 'Memuat...');
}

function stokInSheet(p, done) {
  const s = Layer.open(`${sheetHead('Kulakan / Stok Masuk', p.nama + ' · stok sekarang ' + fmtN(p.stok) + ' ' + p.satuan)}
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Jumlah masuk<span class="req">*</span></label><input data-qty class="inp font-keypad" inputmode="numeric" placeholder="0" autofocus></div>
      <div><label class="lbl">Harga beli / ${esc(p.satuan)}</label><input data-hb class="inp font-keypad" value="${p.harga_beli ? fmtN(p.harga_beli) : ''}"></div></div>
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Pemasok</label><input data-sup class="inp" placeholder="opsional"></div>
      <div><label class="lbl">Tanggal</label><input data-tgl type="date" class="inp" value="${todayKey()}" max="${todayKey()}"></div></div>
    <div class="flex items-center justify-between gap-gutter-sm py-1"><span class="text-body-md text-primary">Catat sebagai pengeluaran (Belanja Stok)</span><button type="button" data-exp role="switch" aria-checked="true" class="switch"></button></div>
    <p data-tot class="text-body-md text-primary font-semibold my-gutter-sm tabular-nums"></p>
    <p data-err class="text-body-sm text-error mb-gutter-sm" hidden></p>
    <button type="button" data-save class="w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('package-plus')}<span>Simpan Stok Masuk</span></button>`);
  const q = (k) => s.el.querySelector(`[data-${k}]`); moneyInput(q('hb'));
  const tot = () => { q('tot').textContent = 'Total belanja: ' + rp(num(q('qty').value) * num(q('hb').value)) + ' → stok jadi ' + fmtN(p.stok + num(q('qty').value)); };
  s.el.addEventListener('input', tot); tot();
  q('exp').onclick = () => q('exp').setAttribute('aria-checked', q('exp').getAttribute('aria-checked') !== 'true');
  q('save').onclick = (ev) => busy(ev.currentTarget, async () => {
    const er = (m) => { q('err').textContent = m; q('err').hidden = !m; };
    if (num(q('qty').value) <= 0) return er('Jumlah masuk harus lebih dari 0.');
    const res = await api('stokMasuk', { id_produk: p.id, qty: num(q('qty').value), harga_beli: num(q('hb').value), pemasok: q('sup').value.trim(), tanggal: keyToMs(q('tgl').value) + 12 * 3600e3, catat_pengeluaran: q('exp').getAttribute('aria-checked') === 'true' });
    if (!res.success) return er(res.message);
    upsertProduct(res.data); dropDataCache(); s.close(); toast(res.message, 'success'); done && done();
  });
}

function opnameSheet(p, done) {
  const s = Layer.open(`${sheetHead('Stok Opname', p.nama + ' · stok di sistem ' + fmtN(p.stok) + ' ' + p.satuan)}
    <label class="lbl">Stok fisik sebenarnya<span class="req">*</span></label><input data-n class="inp font-keypad mb-1" inputmode="numeric" value="${p.stok}" autofocus>
    <p data-sel class="text-body-sm text-on-surface-variant mb-gutter-sm"></p>
    <label class="lbl">Alasan<span class="req">*</span></label><input data-al class="inp mb-gutter-sm" placeholder="mis. hitung ulang, barang rusak">
    <p data-err class="text-body-sm text-error mb-gutter-sm" hidden></p>
    <button type="button" data-save class="w-full h-12 rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('clipboard-check')}<span>Simpan Penyesuaian</span></button>`);
  const q = (k) => s.el.querySelector(`[data-${k}]`);
  const upd = () => { const d = num(q('n').value) - p.stok; q('sel').textContent = 'Selisih: ' + (d > 0 ? '+' : '') + fmtN(d); };
  q('n').addEventListener('input', upd); upd();
  q('save').onclick = (ev) => busy(ev.currentTarget, async () => {
    const er = (m) => { q('err').textContent = m; q('err').hidden = !m; };
    if (!q('al').value.trim()) return er('Alasan wajib diisi.');
    const res = await api('opname', { id_produk: p.id, stok_baru: num(q('n').value), alasan: q('al').value.trim() });
    if (!res.success) return er(res.message);
    upsertProduct(res.data); s.close(); toast(res.message, 'success'); done && done();
  });
}

function importSheet(done) {
  let rows = [];
  const s = Layer.open(`${sheetHead('Impor Barang dari Excel', 'Barang dengan nama sama akan diperbarui, yang baru akan ditambahkan.')}
    <ol class="list-decimal pl-5 text-body-md text-on-surface flex flex-col gap-gutter-sm mb-gutter-md">
      <li><button type="button" data-tpl class="font-label text-label-md text-primary underline underline-offset-2">Unduh templat Excel</button>, isi daftar barang.</li>
      <li>Pilih berkas yang sudah diisi (.xlsx / .csv).</li></ol>
    <input data-file type="file" accept=".xlsx,.xls,.csv" class="block w-full text-body-sm mb-gutter-sm file:mr-3 file:h-10 file:px-4 file:rounded-md file:border-0 file:bg-primary file:text-on-primary file:font-label">
    <p data-info class="text-body-sm text-on-surface-variant mb-gutter-sm"></p>
    <button type="button" data-go disabled class="w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('file-up')}<span>Impor</span></button>`);
  const q = (k) => s.el.querySelector(`[data-${k}]`);
  q('tpl').onclick = (ev) => busy(ev.currentTarget, async () => {
    try {
      await loadScript(LIB.xlsx);
      const ws = XLSX.utils.aoa_to_sheet([['nama', 'kategori', 'satuan', 'harga_beli', 'harga_jual', 'stok', 'stok_min', 'barcode'], ['Pulpen Standard AE7', 'Alat Tulis', 'pcs', 2000, 3000, 50, 10, ''], ['Kertas HVS F4 70gr', 'Kertas', 'rim', 48000, 58000, 5, 2, '']]);
      ws['!cols'] = [28, 14, 8, 11, 11, 7, 9, 16].map((w) => ({ wch: w }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Barang'); XLSX.writeFile(wb, 'Templat-Barang-Visena.xlsx');
    } catch (e) { toast(e.message, 'error'); }
  }, 'Menyiapkan...');
  q('file').addEventListener('change', async () => {
    const f = q('file').files[0]; if (!f) return;
    try {
      await loadScript(LIB.xlsx);
      const wb = XLSX.read(await f.arrayBuffer());
      const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      rows = data.map((r) => { const o = {}; Object.keys(r).forEach((k) => { o[k.toLowerCase().trim().replace(/\s+/g, '_')] = r[k]; }); return o; }).filter((r) => String(r.nama || '').trim());
      q('info').textContent = rows.length ? `${rows.length} baris siap diimpor.` : 'Tidak ada baris berisi kolom "nama".';
      q('go').disabled = !rows.length;
    } catch (e) { q('info').textContent = 'Gagal membaca berkas: ' + e.message; }
  });
  q('go').onclick = (ev) => busy(ev.currentTarget, async () => {
    const res = await api('prodImport', { rows });
    if (!res.success) { q('info').textContent = res.message; return; }
    AppState.products = res.data.products; saveMaster(); s.close(); toast(res.message, 'success'); done && done();
  }, 'Mengimpor...');
}

/* =====================================================================
   LAYANAN FOTOCOPY
   ===================================================================== */
registerPage('layanan', {
  auth: 'owner', title: 'Layanan Fotocopy',
  template: () => `
  ${hdr('Layanan Fotocopy')}
  <div class="w-full max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
    <div class="flex items-center justify-between gap-gutter-sm"><p class="text-body-sm text-on-surface-variant">Harga & modal per lembar / per pcs. Urutan menentukan posisi tombol di Kasir.</p>
      <button type="button" data-add class="h-10 px-4 rounded-md bg-accent text-on-accent font-label text-label-md inline-flex items-center gap-1.5 shadow-sm shrink-0">${ic('plus')}<span>Layanan</span></button></div>
    <div data-list class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm"></div>
  </div>`,
  init(el) {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-add]')) { svcForm(null, () => this.show(el)); return; }
      const c = e.target.closest('[data-sid]'); if (c) svcForm(AppState.services.find((x) => x.id === c.dataset.sid), () => this.show(el));
    });
  },
  show(el) {
    const list = AppState.services.slice().sort((a, b) => a.urutan - b.urutan);
    $('[data-list]', el).innerHTML = list.length ? list.map((s) => `<button type="button" data-sid="${esc(s.id)}" class="card p-gutter-md flex flex-col gap-1.5 text-left hover:border-primary ${s.aktif ? '' : 'opacity-60'}">
      <div class="flex items-center justify-between gap-2"><span class="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-soft text-primary font-label text-label-sm">${esc(s.label || s.satuan)}</span><span class="text-body-sm text-on-surface-variant">#${s.urutan}${s.aktif ? '' : ' · nonaktif'}</span></div>
      <span class="font-title text-title-md text-primary">${esc(s.nama)}</span>
      <span class="text-body-sm text-on-surface-variant tabular-nums">Jual ${rp(s.harga)} · Modal ${rp(s.modal)} / ${s.satuan === 'Lembar' ? 'lembar' : 'pcs'}</span></button>`).join('')
      : `<div class="col-span-full">${emptyState('printer', 'Belum ada layanan.')}</div>`;
    icons(el);
  }
});

function svcForm(sv, done) {
  const edit = !!sv; sv = sv || { nama: '', label: '', ukuran: 'F4', warna: 'Hitam Putih', bolak_balik: 'Tidak', satuan: 'Lembar', harga: 0, modal: 0, urutan: AppState.services.length + 1, aktif: true };
  const opt = (arr, v) => arr.map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const s = Layer.open(`${sheetHead(edit ? 'Ubah Layanan' : 'Tambah Layanan')}
    <div class="grid grid-cols-[1fr_120px] gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Nama layanan<span class="req">*</span></label><input data-nama class="inp" value="${esc(sv.nama)}" placeholder="F4 · Hitam Putih" autofocus></div>
      <div><label class="lbl">Label</label><input data-label class="inp" value="${esc(sv.label)}" placeholder="Hemat"></div></div>
    <div class="grid grid-cols-2 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Ukuran</label><select data-uk class="inp">${opt(['A4', 'F4', 'A3', '-'], sv.ukuran)}</select></div>
      <div><label class="lbl">Warna</label><select data-wr class="inp">${opt(['Hitam Putih', 'Warna', '-'], sv.warna)}</select></div></div>
    <label class="lbl">Dihitung per</label><div class="seg grid-cols-2 mb-gutter-sm"><button type="button" data-sat="Lembar" class="${sv.satuan === 'Lembar' ? 'on' : ''}">Lembar (masuk hitungan lembar)</button><button type="button" data-sat="Pcs" class="${sv.satuan !== 'Lembar' ? 'on' : ''}">Pcs (scan, jilid, dll)</button></div>
    <div class="grid grid-cols-3 gap-gutter-sm mb-gutter-sm"><div><label class="lbl">Harga jual<span class="req">*</span></label><input data-h class="inp font-keypad" value="${sv.harga ? fmtN(sv.harga) : ''}"></div>
      <div><label class="lbl">Modal</label><input data-m class="inp font-keypad" value="${sv.modal ? fmtN(sv.modal) : ''}"></div>
      <div><label class="lbl">Urutan</label><input data-u class="inp font-keypad" inputmode="numeric" value="${sv.urutan}"></div></div>
    <div class="flex items-center justify-between py-1"><span class="text-body-md text-primary">Bolak-balik (2 sisi)</span><button type="button" data-bb role="switch" aria-checked="${sv.bolak_balik === 'Ya'}" class="switch"></button></div>
    <div class="flex items-center justify-between py-1 mb-gutter-sm"><span class="text-body-md text-primary">Aktif (tampil di kasir)</span><button type="button" data-ak role="switch" aria-checked="${sv.aktif}" class="switch"></button></div>
    <p data-err class="text-body-sm text-error mb-gutter-sm" hidden></p>
    <button type="button" data-save class="w-full h-12 rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('save')}<span>Simpan Layanan</span></button>`);
  const q = (k) => s.el.querySelector(`[data-${k}]`); ['h', 'm'].forEach((k) => moneyInput(q(k)));
  let sat = sv.satuan === 'Lembar' ? 'Lembar' : 'Pcs';
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sat]'); if (b) { sat = b.dataset.sat; $$('[data-sat]', s.el).forEach((x) => x.classList.toggle('on', x === b)); }
    const sw = e.target.closest('.switch'); if (sw) sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true');
  });
  q('save').onclick = (ev) => busy(ev.currentTarget, async () => {
    const er = (m) => { q('err').textContent = m; q('err').hidden = !m; };
    if (!q('nama').value.trim()) return er('Nama layanan wajib diisi.');
    if (num(q('h').value) <= 0) return er('Harga jual wajib diisi.');
    const res = await api('svcSave', { id: edit ? sv.id : '', nama: q('nama').value.trim(), label: q('label').value.trim(), ukuran: q('uk').value, warna: q('wr').value,
      bolak_balik: q('bb').getAttribute('aria-checked') === 'true' ? 'Ya' : 'Tidak', satuan: sat, harga: num(q('h').value), modal: num(q('m').value), urutan: num(q('u').value), aktif: q('ak').getAttribute('aria-checked') === 'true' });
    if (!res.success) return er(res.message);
    const i = AppState.services.findIndex((x) => x.id === res.data.id); if (i > -1) AppState.services[i] = res.data; else AppState.services.push(res.data);
    AppState.services.sort((a, b) => a.urutan - b.urutan); saveMaster(); s.close(); toast(res.message, 'success'); done && done();
  });
}

/* =====================================================================
   PENGATURAN — Profil Toko & Struk
   ===================================================================== */
const SAMPLE_TRX = () => {
  const s = AppState.settings, w = wita(nowMs());
  return { no_struk: `${(s.prefix_struk || 'VSN')}-${w.y}${p2(w.m)}${p2(w.d)}-001`, waktu: nowMs(), pengguna: (AppState.user || {}).nama || 'Pemilik', status: 'Selesai',
    items: [{ jenis: 'FC', nama: 'Fotocopy F4 HP', qty: 50, satuan: 'Lembar', harga: 300, subtotal: 15000 }, { jenis: 'ATK', nama: 'Pulpen Standard', qty: 2, satuan: 'pcs', harga: 3000, subtotal: 6000 }],
    subtotal: 21000, diskon: 0, total: 21000, bayar: 25000, kembali: 4000, metode: 'Tunai' };
};
registerPage('pengaturan', {
  auth: 'owner', title: 'Pengaturan', cls: 'has-actionbar',
  template: () => `
  ${hdr('Profil Toko & Struk')}
  <div class="w-full max-w-5xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-gutter-lg lg:items-start">
   <div class="flex flex-col gap-gutter-md">
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Logo Toko</h2>
      <div class="grid grid-cols-3 gap-gutter-sm items-stretch">
        <div class="col-span-2 rounded-md border-2 border-dashed border-outline bg-table-hover p-3 flex flex-col items-center justify-center text-center gap-gutter-xs">
          <div class="w-14 h-14 rounded-md bg-surface border border-outline p-1.5 flex items-center justify-center" data-logo="dark"></div>
          <label data-up class="h-9 px-3 rounded-md bg-surface text-primary border border-primary font-label text-label-sm inline-flex items-center gap-1.5 cursor-pointer hover:bg-primary-soft/30">
            ${ic('upload', 'w-3.5 h-3.5')}<span>Ganti Logo</span><input data-file type="file" accept="image/png,image/jpeg,image/webp" class="hidden"></label>
          <span class="text-body-sm text-on-surface-variant">PNG/JPG maks. 2 MB</span>
        </div>
        <div class="rounded-md border border-outline bg-background p-2.5 flex flex-col items-center justify-center text-center gap-gutter-xs">
          <div data-mono class="w-14 h-14 rounded bg-surface border border-outline flex items-center justify-center overflow-hidden"></div>
          <span class="text-body-sm text-on-surface-variant">Versi struk (hitam-putih)</span>
        </div>
      </div>
    </section>
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Data Toko</h2>
      <div><label class="lbl">Nama Toko<span class="req">*</span></label><input data-k="nama_toko" class="inp"></div>
      <div><label class="lbl">Alamat<span class="req">*</span></label><textarea data-k="alamat" rows="2" class="inp resize-none"></textarea></div>
      <div><label class="lbl">No. HP / WA<span class="req">*</span></label><input data-k="no_hp" type="tel" class="inp tabular-nums"></div>
      <div><label class="lbl">Catatan Kaki Struk</label><input data-k="footer_struk" class="inp"></div>
    </section>
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Pengaturan Struk</h2>
      <div><span class="lbl">Ukuran Kertas</span><div class="seg grid-cols-2" data-seg="ukuran_kertas"><button type="button" data-v="58">58 mm</button><button type="button" data-v="80">80 mm</button></div></div>
      <div class="flex items-center justify-between gap-gutter-sm py-1"><span class="text-body-md text-primary">Tampilkan logo di struk</span><button type="button" data-sw="tampil_logo" role="switch" class="switch" aria-label="Tampilkan logo"></button></div>
      <div><label class="lbl">Awalan No. Struk</label><input data-k="prefix_struk" maxlength="6" class="inp font-keypad uppercase"></div>
      <div><span class="lbl">Cara Cetak</span><div class="seg grid-cols-3" data-seg="metode_cetak"><button type="button" data-v="bluetooth">Bluetooth langsung</button><button type="button" data-v="browser">Dialog cetak</button><button type="button" data-v="rawbt">RawBT</button></div>
        <p data-cetak-hint class="text-body-sm text-on-surface-variant mt-1"></p></div>
      <div data-btbox class="rounded-md border border-outline bg-background p-3 flex flex-col gap-gutter-sm">
        <div class="flex items-center gap-gutter-sm"><span data-bt-ic class="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"></span>
          <div class="min-w-0 flex-1"><p class="font-label text-label-md text-primary">Printer Bluetooth</p><p data-bt-st class="text-body-sm text-on-surface-variant"></p></div></div>
        <div class="grid grid-cols-3 gap-gutter-xs">
          <button type="button" data-bt-pick class="h-10 rounded-md bg-primary text-on-primary font-label text-label-sm inline-flex items-center justify-center gap-1">${ic('bluetooth', 'w-3.5 h-3.5')}<span>Pilih Printer</span></button>
          <button type="button" data-bt-test class="h-10 rounded-md border border-primary text-primary font-label text-label-sm inline-flex items-center justify-center gap-1">${ic('printer', 'w-3.5 h-3.5')}<span>Tes Cetak</span></button>
          <button type="button" data-bt-forget class="h-10 rounded-md border border-outline text-error font-label text-label-sm inline-flex items-center justify-center gap-1">${ic('unplug', 'w-3.5 h-3.5')}<span>Lupakan</span></button>
        </div>
      </div>
    </section>
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Tanggal &amp; Waktu Struk</h2>
      <div class="flex flex-col gap-gutter-xs" role="radiogroup">
        <label data-rad="Otomatis" class="flex items-center gap-gutter-sm p-2.5 rounded-md border cursor-pointer"><input type="radio" name="tm" value="Otomatis" class="w-4 h-4 text-primary focus:ring-primary"><span class="text-body-md">Otomatis (ikut jam saat transaksi)</span></label>
        <label data-rad="Manual" class="flex items-center gap-gutter-sm p-2.5 rounded-md border cursor-pointer"><input type="radio" name="tm" value="Manual" class="w-4 h-4 text-primary focus:ring-primary"><span class="text-body-md">Boleh diubah manual saat transaksi</span></label>
      </div>
      <div><label class="lbl">Format Tanggal</label><select data-k="format_tanggal" class="inp"><option value="dd/MM/yyyy">01/12/2026</option><option value="d MMM yyyy">1 Des 2026</option><option value="yyyy-MM-dd">2026-12-01</option></select></div>
      <div><span class="lbl">Format Jam</span><div class="seg grid-cols-2" data-seg="format_jam"><button type="button" data-v="24">24 jam</button><button type="button" data-v="12">12 jam</button></div></div>
      <div class="flex items-center justify-between gap-gutter-sm py-1"><span class="text-body-md text-primary">Tampilkan detik</span><button type="button" data-sw="tampil_detik" role="switch" class="switch" aria-label="Tampilkan detik"></button></div>
      <div><label class="lbl">Zona Waktu</label><input value="WITA (Asia/Makassar)" readonly class="inp bg-background text-on-surface-variant"></div>
    </section>
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Keamanan &amp; Pengguna</h2>
      <button type="button" data-pin class="h-11 rounded-md border border-primary text-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('key-round')}Ganti PIN Pemilik</button>
      <div class="border-t border-outline pt-gutter-sm flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between gap-gutter-sm"><div><p class="font-label text-label-lg text-primary">Akun Kasir</p><p class="text-body-sm text-on-surface-variant">Kasir hanya bisa memakai Kasir & Riwayat hari ini.</p></div>
          <button type="button" data-ksw role="switch" class="switch" aria-label="Aktifkan kasir"></button></div>
        <div class="grid grid-cols-2 gap-gutter-sm"><div><label class="lbl">Nama kasir</label><input data-knama class="inp"></div>
          <div><label class="lbl">PIN kasir (6 digit)</label><input data-kpin type="password" inputmode="numeric" maxlength="6" class="inp font-keypad" placeholder="biarkan kosong = tetap"></div></div>
        <p data-kerr class="text-body-sm text-error" hidden></p>
        <button type="button" data-ksave class="h-11 rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('save')}Simpan Akun Kasir</button>
      </div>
    </section>
    <section class="card p-gutter-md flex flex-col gap-gutter-sm">
      <h2 class="font-title text-title-md text-primary">Data &amp; Aplikasi</h2>
      <button type="button" data-rebuild class="h-11 rounded-md border border-outline text-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('calculator')}Hitung ulang rekap laporan</button>
      <button type="button" data-action="sync" class="h-11 rounded-md border border-outline text-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('refresh-cw')}Kirim transaksi offline <span data-sync-n class="px-2 rounded-full bg-warning text-on-warning" hidden>0</span></button>
      <button type="button" data-pwa-install hidden class="h-11 rounded-md border border-outline text-primary font-label text-label-md inline-flex items-center justify-center gap-1.5">${ic('download')}Instal aplikasi di perangkat ini</button>
      <p class="text-body-sm text-on-surface-variant">Versi aplikasi ${APP_VER}</p>
    </section>
   </div>
   <aside class="mt-gutter-md lg:mt-0 lg:sticky lg:top-[72px]">
    <section class="card p-gutter-md flex flex-col items-center gap-gutter-sm">
      <div class="w-full flex items-center justify-between"><h2 class="font-title text-title-md text-primary">Pratinjau Struk</h2><span data-plbl class="font-label text-label-sm text-on-surface-variant"></span></div>
      <div data-preview class="w-full"></div>
    </section>
   </aside>
  </div>
  <footer class="fixed inset-x-0 z-20 bg-surface border-t border-outline p-gutter-md lg:left-[220px]" style="bottom:calc(var(--nav-h) + env(safe-area-inset-bottom))" data-savebar>
    <button type="button" data-save class="press w-full max-w-xl mx-auto h-12 rounded-md bg-accent text-on-accent font-label text-label-lg shadow-sm flex items-center justify-center gap-gutter-sm">${ic('save')}<span>Simpan Perubahan</span></button>
  </footer>`,
  init(el) {
    const mq = window.matchMedia('(min-width: 1024px)');
    const fixBar = () => { $('[data-savebar]', el).style.bottom = mq.matches ? '0px' : 'calc(var(--nav-h) + env(safe-area-inset-bottom))'; };
    mq.addEventListener ? mq.addEventListener('change', fixBar) : mq.addListener(fixBar); fixBar();
    el.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { this.draft[k] = k === 'prefix_struk' ? e.target.value.toUpperCase() : e.target.value; this.paint(el, true); } });
    el.addEventListener('change', (e) => {
      const k = e.target.dataset.k; if (k) { this.draft[k] = e.target.value; this.paint(el, true); }
      if (e.target.name === 'tm') { this.draft.mode_waktu_struk = e.target.value; this.paint(el); }
    });
    el.addEventListener('click', (e) => {
      const sg = e.target.closest('[data-seg] > [data-v]'); if (sg) { this.draft[sg.parentElement.dataset.seg] = sg.dataset.v; this.paint(el); return; }
      const sw = e.target.closest('[data-sw]'); if (sw) { const k = sw.dataset.sw; this.draft[k] = this.draft[k] === 'Ya' || (k === 'tampil_logo' && this.draft[k] !== 'Tidak') ? 'Tidak' : 'Ya'; this.paint(el); return; }
      if (e.target.closest('[data-pin]')) { pinSheet(); return; }
      const ks = e.target.closest('[data-ksw]'); if (ks) { ks.setAttribute('aria-checked', ks.getAttribute('aria-checked') !== 'true'); return; }
      const kb = e.target.closest('[data-ksave]'); if (kb) { this.saveKasir(el, kb); return; }
      const rb = e.target.closest('[data-rebuild]'); if (rb) { confirmDlg({ title: 'Hitung ulang rekap?', msg: 'Seluruh rekap harian dihitung ulang dari data transaksi & pengeluaran. Aman dilakukan, butuh beberapa detik.', ok: 'Hitung ulang' }).then((y) => y && busy(rb, async () => { const r = await api('rebuildRekap', {}); if (!r.success) return toast(r.message, 'error'); dropDataCache(); toast(r.message, 'success'); }, 'Menghitung...')); return; }
      const bp = e.target.closest('[data-bt-pick]'); if (bp) { busy(bp, async () => { try { await BT.pick(); toast('Tersambung ke ' + BT.name(), 'success'); } catch (x) { if (x.name !== 'NotFoundError') toast(x.message, 'error', 5000); } }, 'Mencari...'); return; }
      const bt = e.target.closest('[data-bt-test]'); if (bt) { busy(bt, () => Printer.printBT(SAMPLE_TRX(), {}), 'Mencetak...'); return; }
      if (e.target.closest('[data-bt-forget]')) { BT.forget(); toast('Printer dilupakan.', 'info'); return; }
      const sv = e.target.closest('[data-save]'); if (sv) this.save(el, sv);
    });
    $('[data-file]', el).addEventListener('change', (e) => this.uploadLogo(el, e.target));
    window.addEventListener('bt:change', () => { if (!el.hidden && this.draft) this.paintBT(el); });
  },
  paintBT(el) {
    const d = this.draft, m = d.metode_cetak || 'browser';
    const hints = { bluetooth: 'Cetak langsung ke printer thermal Bluetooth dari Chrome (Android/laptop), tanpa aplikasi tambahan. Pilih printer sekali, berikutnya tersambung otomatis.', browser: 'Membuka jendela cetak browser — untuk printer USB/laptop. Atur kertas 58/80 mm dan margin None.', rawbt: 'Lewat aplikasi RawBT (Play Store) — cadangan bila printer hanya mendukung Bluetooth Classic.' };
    $('[data-cetak-hint]', el).textContent = hints[m] || '';
    $('[data-btbox]', el).hidden = m !== 'bluetooth';
    const ok = BT.supported(), con = BT.connected(), nm = BT.name();
    $('[data-bt-st]', el).textContent = !ok ? 'Browser ini tidak mendukung Bluetooth langsung (iPhone/Firefox). Pakai Chrome di Android atau laptop.' : con ? 'Tersambung: ' + nm : nm ? 'Tersimpan: ' + nm + ' — tersambung otomatis saat mencetak' : 'Belum ada printer dipilih';
    const icb = $('[data-bt-ic]', el); icb.className = 'w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 ' + (con ? 'bg-success text-on-success' : 'bg-surface border border-outline text-on-surface-variant');
    icb.innerHTML = ic(con ? 'bluetooth-connected' : 'bluetooth', 'w-4 h-4'); icons(icb);
    $$('[data-bt-pick],[data-bt-test]', el).forEach((b) => { if (b.dataset.busy !== '1') b.disabled = !ok; });
    $('[data-bt-forget]', el).disabled = !nm;
  },
  paint(el, fromInput) {
    const d = this.draft;
    if (!fromInput) {
      $$('[data-k]', el).forEach((i) => { if (document.activeElement !== i) i.value = d[i.dataset.k] ?? ''; });
      $$('[data-seg]', el).forEach((g) => $$('[data-v]', g).forEach((b) => b.classList.toggle('on', String(d[g.dataset.seg]) === b.dataset.v)));
      $$('[data-sw]', el).forEach((s) => s.setAttribute('aria-checked', s.dataset.sw === 'tampil_logo' ? d.tampil_logo !== 'Tidak' : d[s.dataset.sw] === 'Ya'));
      $$('[data-rad]', el).forEach((l) => { const on = (d.mode_waktu_struk || 'Otomatis') === l.dataset.rad; l.className = 'flex items-center gap-gutter-sm p-2.5 rounded-md border cursor-pointer ' + (on ? 'bg-background border-primary text-primary' : 'bg-surface border-outline text-on-surface'); l.querySelector('input').checked = on; });
    }
    const req = ['nama_toko', 'alamat', 'no_hp'];
    $$('[data-k]', el).forEach((i) => i.classList.toggle('err', req.includes(i.dataset.k) && !String(d[i.dataset.k] || '').trim()));
    $('[data-mono]', el).innerHTML = d.logo_mono_b64 ? `<img src="${d.logo_mono_b64}" class="max-w-full max-h-full" alt="">` : '<svg class="w-7 h-7" viewBox="0 0 40 40" fill="none"><path d="M7 9L19.5 32L33 9" stroke="#1F2A33" stroke-width="6" stroke-linecap="square"/></svg>';
    $('[data-plbl]', el).textContent = (d.ukuran_kertas === '80' ? '80' : '58') + ' mm';
    const t = SAMPLE_TRX(); t.no_struk = `${(d.prefix_struk || 'VSN').toUpperCase()}-${t.no_struk.split('-').slice(1).join('-')}`;
    $('[data-preview]', el).innerHTML = Printer.html(t, d);
    this.paintBT(el);
  },
  async uploadLogo(el, input) {
    const f = input.files[0]; input.value = ''; if (!f) return;
    if (f.size > 2 * 1024 * 1024) { toast('Ukuran logo maksimal 2 MB.', 'error'); return; }
    const lbl = $('[data-up]', el);
    lbl.setAttribute('aria-busy', 'true'); const html = lbl.innerHTML; lbl.innerHTML = '<span class="spinner"></span><span>Mengunggah...</span>';
    try {
      const img = await readImage(f);
      let color = ''; for (const sz of [220, 180, 140, 100]) { color = resizeImage(img, sz, 'image/png'); if (color.length < 45000) break; }
      let mono = monoLogo(img, 192); if (mono.length > 45000) mono = monoLogo(img, 128);
      const original = resizeImage(img, 1024, 'image/png');
      const res = await api('logoSave', { logo_b64: color, mono_b64: mono, original_b64: original.length < 6e6 ? original : '' });
      if (!res.success) { toast(res.message, 'error'); return; }
      Object.assign(AppState.settings, res.data); Object.assign(this.draft, res.data); saveMaster();
      this.paint(el); fillLogos(); toast(res.message, 'success');
    } catch (e) { toast(e.message, 'error'); }
    finally { lbl.removeAttribute('aria-busy'); lbl.innerHTML = html; icons(lbl); $('[data-file]', el).addEventListener('change', (e) => this.uploadLogo(el, e.target)); }
  },
  save(el, btn) {
    return busy(btn, async () => {
      const d = this.draft;
      if (!String(d.nama_toko || '').trim() || !String(d.alamat || '').trim() || !String(d.no_hp || '').trim()) { this.paint(el, true); toast('Nama toko, alamat, dan No. HP wajib diisi.', 'error'); return; }
      const payload = {}; ['nama_toko', 'alamat', 'no_hp', 'footer_struk', 'ukuran_kertas', 'tampil_logo', 'prefix_struk', 'mode_waktu_struk', 'format_tanggal', 'format_jam', 'tampil_detik', 'metode_cetak'].forEach((k) => { payload[k] = d[k]; });
      const res = await api('settingsSave', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      AppState.settings = res.data; this.draft = Object.assign({}, res.data); saveMaster(); this.paint(el);
      toast(res.message || 'Profil toko berhasil disimpan', 'success');
    });
  },
  saveKasir(el, btn) {
    return busy(btn, async () => {
      const k = AppState.users.find((u) => u.peran === 'Kasir'); const er = $('[data-kerr]', el);
      if (!k) { er.textContent = 'Akun kasir tidak ditemukan.'; er.hidden = false; return; }
      const pin = $('[data-kpin]', el).value.trim();
      if (pin && !/^\d{6}$/.test(pin)) { er.textContent = 'PIN kasir harus 6 digit angka.'; er.hidden = false; return; }
      const res = await api('userSave', { id: k.id, nama: $('[data-knama]', el).value.trim(), pin, status: $('[data-ksw]', el).getAttribute('aria-checked') === 'true' ? 'Aktif' : 'Nonaktif' });
      if (!res.success) { er.textContent = res.message; er.hidden = false; return; }
      er.hidden = true; $('[data-kpin]', el).value = '';
      const i = AppState.users.findIndex((u) => u.id === res.data.id); AppState.users[i] = res.data; saveMaster(); toast(res.message, 'success');
    });
  },
  show(el) {
    this.draft = Object.assign({}, AppState.settings);
    const k = AppState.users.find((u) => u.peran === 'Kasir') || {};
    $('[data-knama]', el).value = k.nama || 'Kasir';
    $('[data-ksw]', el).setAttribute('aria-checked', k.status === 'Aktif');
    this.paint(el); fillLogos(el); Sync.badge();
    window.dispatchEvent(new Event('pwa:repaint'));
  }
});
