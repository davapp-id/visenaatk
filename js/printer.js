/* =====================================================================
   printer.js — susunan struk (satu sumber untuk pratinjau, cetak browser,
   printer Bluetooth via RawBT, dan teks WhatsApp)
   ===================================================================== */
'use strict';

const Printer = {
  cols(s) { return String((s || {}).ukuran_kertas) === '80' ? 48 : 32; },
  ascii(t) { return String(t ?? '').replace(/[·•]/g, '-').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, ''); },
  wrap(t, w) {
    const words = this.ascii(t).split(/\s+/).filter(Boolean), out = [];
    let line = '';
    words.forEach((wd) => {
      while (wd.length > w) { if (line) { out.push(line); line = ''; } out.push(wd.slice(0, w)); wd = wd.slice(w); }
      if (!line) line = wd; else if ((line + ' ' + wd).length <= w) line += ' ' + wd; else { out.push(line); line = wd; }
    });
    if (line) out.push(line);
    return out.length ? out : [''];
  },
  lr(l, r, w) { l = this.ascii(l); r = this.ascii(r); const space = w - r.length - 1; if (l.length > space) l = l.slice(0, Math.max(0, space)); return l + ' '.repeat(Math.max(1, w - l.length - r.length)) + r; },
  center(t, w) { t = this.ascii(t).slice(0, w); const p = Math.floor((w - t.length) / 2); return ' '.repeat(Math.max(0, p)) + t; },

  /** Baris struk: [{t: teks, c: tengah, b: tebal}] */
  lines(trx, s, opt = {}) {
    s = s || AppState.settings || {};
    const w = this.cols(s), sep = '-'.repeat(w), L = [];
    const push = (t, o = {}) => L.push(Object.assign({ t: t }, o));
    push(this.center(s.nama_toko || 'VISENA', w), { c: 1, b: 1 });
    this.wrap(s.alamat || '', w).forEach((x) => push(this.center(x, w), { c: 1 }));
    if (s.no_hp) push(this.center('HP/WA: ' + s.no_hp, w), { c: 1 });
    push(sep);
    if (opt.copy) push(this.center('*** SALINAN ***', w), { c: 1, b: 1 });
    if (trx.status === 'Batal') push(this.center('*** DIBATALKAN ***', w), { c: 1, b: 1 });
    push('No     : ' + this.ascii(trx.no_struk));
    push(('Tanggal: ' + this.ascii(fmtDT(trx.waktu, s))).slice(0, w));
    if (trx.pengguna) push(('Kasir  : ' + this.ascii(trx.pengguna)).slice(0, w));
    push(sep);
    (trx.items || []).forEach((it) => {
      this.wrap(it.nama, w).forEach((x) => push(x));
      const unit = it.jenis === 'FC' && /lembar/i.test(it.satuan || '') ? ' lbr' : '';
      push(this.lr('  ' + fmtN(it.qty) + unit + ' x ' + fmtN(it.harga), fmtN(it.subtotal ?? it.qty * it.harga), w));
    });
    push(sep);
    if (trx.diskon > 0) { push(this.lr('Subtotal', fmtN(trx.subtotal), w)); push(this.lr('Diskon', '-' + fmtN(trx.diskon), w)); }
    push(this.lr('TOTAL', fmtN(trx.total), w), { b: 1 });
    if (trx.metode === 'Tunai') { push(this.lr('Tunai', fmtN(trx.bayar), w)); push(this.lr('Kembali', fmtN(trx.kembali), w)); }
    else push(this.lr(trx.metode || 'Bayar', fmtN(trx.total), w));
    push(sep);
    if (s.footer_struk) this.wrap(s.footer_struk, w).forEach((x) => push(this.center(x, w), { c: 1 }));
    if (opt.copy) push(this.center('Dicetak ulang: ' + fmtDT(nowMs(), s, false), w), { c: 1 });
    if (opt.pending) push(this.center('(menunggu sinkron)', w), { c: 1 });
    return L;
  },

  /** HTML struk untuk pratinjau di layar & cetak browser. */
  html(trx, s, opt = {}) {
    s = s || AppState.settings || {};
    const w = this.cols(s);
    const logo = s.tampil_logo !== 'Tidak' ? (opt.forPrint ? (s.logo_mono_b64 || '') : (s.logo_mono_b64 || '')) : '';
    const logoHtml = s.tampil_logo === 'Tidak' ? '' : (logo ? `<img src="${logo}" alt="">`
      : `<svg viewBox="0 0 40 40" style="display:block;margin:0 auto 4px;width:28px;height:28px" fill="none"><path d="M7 9L19.5 32L33 9" stroke="#111" stroke-width="6" stroke-linecap="square"/></svg>`);
    const body = this.lines(trx, s, opt).map((l) => `<div class="ln${l.b ? ' b' : ''}">${esc(l.t)}</div>`).join('');
    const edge = opt.forPrint ? '' : `<svg class="rcpt-edge" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 L300 0 L300 2 L290 10 L280 2 L270 10 L260 2 L250 10 L240 2 L230 10 L220 2 L210 10 L200 2 L190 10 L180 2 L170 10 L160 2 L150 10 L140 2 L130 10 L120 2 L110 10 L100 2 L90 10 L80 2 L70 10 L60 2 L50 10 L40 2 L30 10 L20 2 L10 10 L0 2 Z" fill="currentColor"/></svg>`;
    const maxW = w === 48 ? 420 : 300;
    return `<div class="rcpt-wrap mx-auto w-full" style="max-width:${maxW}px"><div class="rcpt" style="font-size:${w === 48 ? 11 : 12}px">${logoHtml}${body}</div>${edge}</div>`;
  },

  /** Cetak via dialog print browser (printer USB/laptop, atau driver thermal). */
  printBrowser(trx, opt = {}) {
    const s = AppState.settings || {};
    document.documentElement.style.setProperty('--paper-w', (this.cols(s) === 48 ? 80 : 58) + 'mm');
    let st = document.getElementById('page-style');
    if (!st) { st = document.createElement('style'); st.id = 'page-style'; document.head.appendChild(st); }
    st.textContent = '@page { margin: 0; }';
    $('#print-area').innerHTML = this.html(trx, s, Object.assign({ forPrint: true }, opt));
    setTimeout(() => window.print(), 60);
  },

  /** ESC/POS untuk printer thermal Bluetooth lewat aplikasi RawBT (Android). */
  async escpos(trx, opt = {}) {
    const s = AppState.settings || {}, out = [];
    const push = (...b) => b.forEach((x) => (Array.isArray(x) ? out.push(...x) : out.push(x)));
    const text = (t) => { for (let i = 0; i < t.length; i++) out.push(t.charCodeAt(i) & 0x7f); out.push(0x0a); };
    push(0x1b, 0x40);                                                          // reset
    if (s.tampil_logo !== 'Tidak' && s.logo_mono_b64) {
      try {
        const r = await this.raster(s.logo_mono_b64, this.cols(s) === 48 ? 384 : 256);
        push(0x1b, 0x61, 1, 0x1d, 0x76, 0x30, 0, r.bw & 0xff, r.bw >> 8, r.h & 0xff, r.h >> 8, r.data, 0x0a);
      } catch (e) { /* tanpa logo */ }
    }
    this.lines(trx, s, opt).forEach((l) => {
      push(0x1b, 0x61, l.c ? 1 : 0, 0x1b, 0x45, l.b ? 1 : 0);
      text(l.c ? l.t.trim() : l.t);
    });
    push(0x1b, 0x45, 0, 0x1b, 0x61, 0, 0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00);   // umpan kertas & potong
    return new Uint8Array(out);
  },
  raster(src, maxW) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const w = Math.min(maxW, img.width - (img.width % 8)) || 8, h = Math.round(img.height * (w / img.width));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        const p = x.getImageData(0, 0, w, h).data, bw = w / 8, data = new Array(bw * h).fill(0);
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const i = (yy * w + xx) * 4;
          if (p[i] < 128) data[yy * bw + (xx >> 3)] |= 0x80 >> (xx & 7);
        }
        res({ bw, h, data });
      };
      img.onerror = rej; img.src = src;
    });
  },
  async printRawBT(trx, opt = {}) {
    const bytes = await this.escpos(trx, opt);
    let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const b64 = btoa(bin);
    location.href = 'intent:base64,' + b64 + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  },
  print(trx, opt = {}) {
    if ((AppState.settings || {}).metode_cetak === 'rawbt' && /Android/i.test(navigator.userAgent)) return this.printRawBT(trx, opt);
    return this.printBrowser(trx, opt);
  },

  /** Teks struk untuk WhatsApp (blok monospace). */
  waText(trx, opt = {}) {
    const L = this.lines(trx, AppState.settings, Object.assign({}, opt, { copy: false }));
    return '```\n' + L.map((l) => l.t.replace(/\s+$/, '')).join('\n') + '\n```';
  },
  shareWA(trx, phone) {
    let p = String(phone || '').replace(/\D/g, '');
    if (p.startsWith('0')) p = '62' + p.slice(1);
    const url = 'https://wa.me/' + (p || '') + '?text=' + encodeURIComponent(this.waText(trx));
    window.open(url, '_blank', 'noopener');
  }
};

/** Lembar kirim WA: nomor pelanggan opsional. */
function waSheet(trx) {
  const s = Layer.open(`${sheetHead('Kirim Struk ke WhatsApp', 'Nomor boleh dikosongkan — nanti pilih kontak di WhatsApp.')}
    <label class="lbl">Nomor WA pelanggan</label>
    <input data-wa class="inp mb-gutter-md" type="tel" inputmode="tel" placeholder="08xx-xxxx-xxxx" autofocus>
    <button type="button" data-send class="w-full h-12 rounded-md bg-success text-on-success font-label text-label-lg inline-flex items-center justify-center gap-2">${ic('message-circle')}<span>Kirim WA</span></button>`);
  const send = () => { Printer.shareWA(trx, s.el.querySelector('[data-wa]').value); s.close(); };
  s.el.querySelector('[data-send]').onclick = send;
  s.el.querySelector('[data-wa]').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
}
