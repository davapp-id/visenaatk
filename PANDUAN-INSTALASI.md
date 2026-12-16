# Panduan Instalasi Kasir Visena

Ada tiga bagian yang perlu dikerjakan, berurutan:

1. **Server** (Google Apps Script): tempat data disimpan di Google Sheets milik Bapak.
2. **Tampilan** (GitHub Pages): alamat web yang dibuka di HP atau laptop.
3. **Pasang di HP**: aplikasi dipasang seperti aplikasi biasa dan bisa dipakai offline.

Berkas yang Bapak terima:

| Berkas | Dipakai untuk |
|---|---|
| `Kode.gs` | Kode server. Disalin ke editor Apps Script. |
| `appsscript.json` | Pengaturan server (opsional, lihat langkah A3). |
| `kasir-visena.zip` | Tampilan aplikasi. Diekstrak lalu diunggah ke GitHub. |
| `PANDUAN-INSTALASI.md` | Panduan ini. |

---

## A. Pasang server (Google Apps Script)

1. Buka **https://script.google.com** dan klik **Proyek baru**. Ganti nama proyek menjadi **Kasir Visena**.
2. Hapus semua isi `Code.gs`, lalu **tempel seluruh isi `Kode.gs`**. Klik ikon simpan 💾.
3. *(Opsional, disarankan)* Klik ⚙️ **Setelan proyek**, centang **Tampilkan file manifes "appsscript.json"**, buka berkas `appsscript.json` di editor, dan ganti isinya dengan isi berkas `appsscript.json` yang Bapak terima. Langkah ini mengatur zona waktu ke **WITA**.
4. Di daftar fungsi (sebelah tombol ▶ Jalankan), pilih **`setupAppEnvironment`** lalu klik **▶ Jalankan**.
   - Muncul permintaan izin: klik **Tinjau izin**, pilih akun Google Bapak, lalu **Lanjutan → Buka Kasir Visena (tidak aman) → Izinkan**. Kode ini milik Bapak sendiri, jadi aman.
   - Tunggu sampai log menampilkan **✅ Setup selesai!**
   - Di Google Drive Bapak sekarang ada folder **📁 Kasir Visena** berisi spreadsheet **🗃️ DB Kasir Visena**, folder logo, dan folder nota.
   - ⚠️ **Jalankan fungsi ini satu kali saja.** Kalau dijalankan lagi, server akan menolak supaya data tidak dobel.
5. Klik **Terapkan → Penerapan baru**, klik ⚙️ lalu pilih **Aplikasi web**, dan isi:
   - **Jalankan sebagai:** Saya
   - **Yang memiliki akses:** Siapa saja
   - Klik **Terapkan**, lalu **salin URL aplikasi web** (berakhiran `/exec`).

> **Saat memperbarui kode server nanti**, jangan buat penerapan baru, karena URL-nya akan berubah dan aplikasi berhenti tersambung. Pakai **Terapkan → Kelola penerapan → ✏️ Edit → Versi: Versi baru → Terapkan**. URL tetap sama.

---

## B. Pasang tampilan di GitHub Pages

1. **Ekstrak `kasir-visena.zip`.** Folder hasil ekstraksi langsung berisi `index.html`, `css/`, `js/`, `icons/`, dan lainnya. **Folder inilah yang nanti di-`git init`.** Jangan masuk lebih dalam dan jangan naik satu folder.
2. Buka `js/config.js` dengan Notepad, ganti teks `https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec` dengan **URL `/exec` dari langkah A5**, lalu simpan.
3. Buat repository **Public** baru di GitHub (misalnya `kasir-visena`), **tanpa** README.
4. Buka terminal (PowerShell) di folder hasil ekstraksi, lalu jalankan perintah berikut **satu per satu**:
   ```
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/kasir-visena.git
   git push -u origin main
   ```
   Saat diminta password, tempel **Personal Access Token** (bukan password akun). Layar memang tidak menampilkan apa pun saat token ditempel; itu normal.
5. Di repository, buka **Settings → Pages**, pilih **Deploy from a branch** dengan branch **main** dan folder **/(root)**, lalu klik **Save**. Centang juga **Enforce HTTPS**.
6. Tunggu 1–2 menit. Alamat aplikasinya: `https://USERNAME.github.io/kasir-visena/`

Kalau Bapak tersendat di salah satu langkah Git, kirim tangkapan layar terminalnya ke saya. Saya pandu langkah demi langkah.

---

## C. Pertama kali masuk

1. Buka alamat aplikasi dan masukkan **PIN awal `123456`**.
2. **Segera ganti PIN**: kartu merah di Dashboard punya tombol **Ganti PIN**.
3. Buka **Pengaturan (Profil Toko & Struk)**:
   - Unggah logo toko. Versi hitam-putih untuk struk dibuat otomatis.
   - Periksa nama toko, alamat, dan No. HP/WA.
   - Pilih ukuran kertas (58 atau 80 mm) dan cara cetak.
   - Di bagian **Tanggal & Waktu Struk**, pilih *Otomatis*, atau *Boleh diubah manual* kalau Bapak ingin bisa mencatat transaksi yang terlewat.
   - Klik **Simpan Perubahan**.
4. Buka **Layanan Fotocopy** untuk menyesuaikan harga dan modal per lembar.
5. Buka **Produk & Stok** untuk memasukkan barang. Bisa satu per satu, atau sekaligus lewat **Impor Excel** (unduh templatnya dulu).
6. Buka **Pengeluaran → Kategori** bila perlu. Kategori **Belanja Stok** (kertas, toner, kulakan) tidak mengurangi laba, karena modalnya sudah dihitung saat barang atau lembar terjual. Kategori **Operasional** (listrik, sewa, servis) mengurangi laba.

Data contoh (5 barang dan 8 layanan) boleh diubah atau dinonaktifkan.

---

## D. Pasang di HP & printer struk

**Pasang aplikasi**
- **Android (Chrome):** buka alamat aplikasi, ketuk menu ⋮, lalu **Instal aplikasi**. Bisa juga lewat tombol **Instal aplikasi** di menu *Lainnya*.
- **iPhone (Safari):** ketuk **Bagikan ⬆︎**, lalu **Tambahkan ke Layar Utama**.

**Printer thermal Bluetooth — langsung tanpa aplikasi tambahan (disarankan)**
1. Nyalakan printer. Kalau printer sudah dipasangkan (pairing) di Setelan Bluetooth HP, tidak masalah — tidak perlu di-unpair.
2. Buka Kasir Visena di **Chrome** (Android atau laptop), lalu **Pengaturan → Cara Cetak: Bluetooth langsung**, dan klik **Simpan Perubahan**.
3. Klik **Pilih Printer**, pilih nama printer dari daftar (mis. RPP02N, MTP-II, PT-210), lalu **Tes Cetak**.
4. Selesai. Tombol **Cetak Struk** sekarang langsung mencetak. Saat aplikasi dibuka lagi, printer tersambung otomatis; kalau Chrome meminta memilih ulang, cukup pilih printer yang sama.
- Fitur ini bekerja untuk printer yang mendukung **Bluetooth Low Energy (BLE)** — kebanyakan printer thermal 58/80 mm keluaran baru. Kalau printer tidak muncul di daftar atau muncul pesan "hanya Bluetooth Classic", pakai cara RawBT di bawah.
- Tidak tersedia di iPhone/iPad (Safari tidak mendukung Bluetooth dari web).

**Cadangan: lewat aplikasi RawBT (untuk printer Bluetooth Classic)**
1. Pasang aplikasi **RawBT** dari Play Store, lalu pasangkan printer Bluetooth di dalam RawBT.
2. Di Kasir Visena, buka **Pengaturan**, pilih **Cara Cetak: RawBT**, lalu Simpan.

**Printer USB / laptop:** pilih **Cara Cetak: Dialog cetak**. Saat jendela cetak muncul, pilih printer thermal, atur kertas ke 58/80 mm, dan margin ke **None**.

---

## E. Cara kerja yang perlu diketahui

- **Offline:** kalau internet putus, transaksi tetap bisa dibuat. Struk mendapat nomor sementara (`…-OFF1`) dan transaksi dikirim otomatis saat online, lalu mendapat nomor resmi. Transaksi tidak akan tercatat dobel.
- **Tombol simpan terkunci:** selama proses menyimpan, tombol berubah menjadi "Menyimpan..." dan tidak bisa diklik lagi sampai proses selesai.
- **Kasir (opsional):** aktifkan di **Pengaturan → Akun Kasir** dan beri PIN berbeda. Kasir hanya bisa memakai halaman Kasir dan Riwayat hari ini.
- **Lupa PIN Pemilik:** buka editor Apps Script, jalankan fungsi **`resetPinPemilik`**, dan PIN kembali ke `123456`.
- **Angka laporan terasa janggal** (misalnya setelah Bapak mengubah data langsung di Spreadsheet): buka **Pengaturan → Hitung ulang rekap laporan**.

---

## F. Memperbarui tampilan nanti

Setiap kali berkas di folder tampilan diubah, **naikkan versi** supaya HP pengguna mengambil versi baru:

1. Di `sw.js`, ubah `const VERSION = 'kasir-visena-v1.0.0';` menjadi `v1.0.1`.
2. Di `index.html` dan `sw.js`, ganti semua `?v=1.0.0` menjadi `?v=1.0.1`. Di `js/config.js`, ganti `VERSION: '1.0.0'` menjadi `VERSION: '1.0.1'`.
3. Kirim ke GitHub:
   ```
   git add .
   git commit -m "Update"
   git push
   ```

Saat dibuka berikutnya, aplikasi menampilkan **Versi baru tersedia → Muat ulang**.

---

## G. Masalah yang sering muncul

| Gejala | Penyebab & solusi |
|---|---|
| Tulisan "URL server belum diisi" saat login | `js/config.js` belum diisi URL `/exec`. Isi, lalu push ulang. |
| "Server membalas … bukan JSON" | Akses penerapan bukan **Siapa saja**, atau URL salah (pastikan berakhiran `/exec`, bukan `/dev`). |
| "Server belum di-setup" | `setupAppEnvironment` belum dijalankan (langkah A4). |
| Halaman 404 di GitHub Pages | `git init` dijalankan di folder yang salah. Di halaman repo harus terlihat `index.html` di paling atas. |
| Perubahan tidak muncul di HP | Versi belum dinaikkan (bagian F), atau tekan **Muat ulang** pada banner versi baru. |
| Kamera scan barcode tidak muncul | Fitur ini hanya ada di Chrome Android. Pakai scanner USB atau ketik barcode di kolom cari. |
