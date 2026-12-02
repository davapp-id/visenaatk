/* =====================================================================
   app.js — menyalakan aplikasi: pulihkan sesi dari perangkat (instan),
   segarkan data di latar, antrean offline, status online
   ===================================================================== */
'use strict';

(function boot() {
  // 1) Pulihkan sesi & data master dari perangkat → layar langsung tampil tanpa menunggu server
  const sess = Store.get('sess', null);
  if (sess && sess.token && sess.exp > Date.now() + 60000) {
    AppState.token = sess.token; AppState.exp = sess.exp; AppState.user = sess.user;
    const m = Store.get('master:' + sess.user.id, null);
    if (m) setMaster(m);
  } else if (sess) Store.del('sess');
  if (!AppState.user) {                            // logo & nama toko untuk layar login (dari pemakai terakhir)
    const last = Object.keys(localStorage).find((k) => k.indexOf(LS + 'master:') === 0);
    if (last) { try { AppState.settings = JSON.parse(localStorage.getItem(last)).settings || {}; } catch (e) {} }
  }
  Cart.load();
  icons(document); applyRoleUI(); applyBrand();

  // 2) Kejadian global
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-action]'); if (!a) return;
    if (a.dataset.action === 'logout') {
      e.preventDefault();
      const n = Sync.list().length;
      const ok = await confirmDlg({ title: 'Keluar dari aplikasi?', msg: n ? `Masih ada ${n} transaksi offline yang belum terkirim. Transaksi tetap tersimpan di perangkat ini dan dikirim setelah masuk lagi.` : 'Anda perlu memasukkan PIN lagi untuk masuk.', ok: 'Keluar', danger: true });
      if (ok) logout();
    }
    if (a.dataset.action === 'sync') { e.preventDefault(); busy(a, () => Sync.flush(true), 'Mengirim...'); }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('online', () => { updateOnlineUI(); warmUp(); Sync.flush(); });
  window.addEventListener('offline', () => { updateOnlineUI(); toast('Koneksi terputus — kasir tetap bisa dipakai.', 'warning'); });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if (AppState.exp && AppState.exp < Date.now()) { logout('Sesi berakhir. Silakan masuk lagi.'); return; }
    if (hiddenAt && Date.now() - hiddenAt > 120000) { warmUp(); refreshBoot(); }
  });
  setInterval(() => { if (Sync.list().length && navigator.onLine !== false) Sync.flush(); }, 60000);
  setInterval(() => { if (AppState.exp && AppState.exp < Date.now()) logout('Sesi berakhir. Silakan masuk lagi.'); }, 60000);

  // 3) Tampilkan halaman
  if (!location.hash) history.replaceState(null, '', '#/' + (AppState.token ? defaultPage() : 'login'));
  route();
  const sp = document.getElementById('splash'); if (sp) { sp.style.transition = 'opacity .18s'; sp.style.opacity = '0'; setTimeout(() => sp.remove(), 200); }

  // 4) Segarkan data master di latar & kirim antrean
  warmUp();
  if (AppState.token) { refreshBoot(); Sync.flush(); }
})();

/** Ambil data master terbaru; tampilan diperbarui hanya bila ada perubahan. */
async function refreshBoot() {
  if (!AppState.token) return;
  const before = hashStr(JSON.stringify([AppState.settings, AppState.products, AppState.services, AppState.kategori]));
  const res = await api('boot', {});
  if (!res.success) return;
  setMaster(res.data.boot);
  if (res.data.dash) Store.set(userKey('dash'), { t: Date.now(), h: hashStr(JSON.stringify(res.data.dash)), data: res.data.dash });
  const after = hashStr(JSON.stringify([AppState.settings, AppState.products, AppState.services, AppState.kategori]));
  if (before !== after && ['kasir', 'dashboard', 'lainnya'].includes(AppState._page)) route();
}
