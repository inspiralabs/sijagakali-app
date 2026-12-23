# Redesign Admin: Kerangka dan Dashboard (tahap 1 admin)

Tanggal: 2026-10-28
Branch: `feat/iot-dashboard-redesign`
Bergantung pada: [`2026-10-26-public-dashboard-redesign-design.md`](2026-10-26-public-dashboard-redesign-design.md) (bahasa visual, gauge, popup, kondisi tampilan, telemetri). Dokumen ini hanya mencatat yang berbeda atau tambahan untuk admin.
Mockup yang disetujui: [`assets/2026-10-28-admin-dashboard-mockup.html`](assets/2026-10-28-admin-dashboard-mockup.html) (kotak "Demo" hanya alat bantu)

## Maksud

Admin membuka `/dashboard` dan melihat tampilan yang mirip dashboard publik (keputusan pemilik), ditambah hal yang hanya admin perlukan: kontrol sirine dan suara, kondisi perangkat lengkap, dan jalan pintas ke pengaturan titik. Admin harus nyaman dipakai di ponsel dan desktop.

## Tahapan admin (disepakati pemilik)

1. **Kerangka + Dashboard admin** (dokumen ini).
2. Pola halaman daftar (tabel + filter + form popup) untuk Perangkat, Peringatan, Logs, Manajemen Admin, Kejadian Banjir, Warga Terdampak, Kelola Wilayah. Dirancang terpisah.
3. Pengaturan perangkat dan Notifikasi perangkat. Dirancang terpisah.
4. Login, Lupa sandi, Reset sandi. Dirancang terpisah.

Halaman tahap 2 sampai 4 **tidak** diubah tampilannya di tahap ini, tetapi harus tetap berjalan di dalam kerangka baru.

## Kerangka (shell) admin

Mengganti `AppLayout`, `AppSidebar`, `TopBar`, `MobileNav`.

**Satu sumber daftar menu** dipakai sidebar dan menu ponsel:

| Grup | Item | Rute |
|---|---|---|
| Pantau | Dashboard | /dashboard |
| | Peringatan | /alerts |
| | Logs | /logs |
| Perangkat | Perangkat | /devices |
| Data bencana | Kejadian banjir | /banjir/kejadian |
| | Warga terdampak | /banjir/warga |
| | Kelola wilayah | /banjir/wilayah |
| Akun | Manajemen admin | /admin/users |

Item aktif: `pathname.startsWith(rute)`. Halaman `/devices/:id/*` menandai "Perangkat".

**Desktop >= 1024 px:** sidebar kartu solid (bukan kaca) di kiri, lebar ~232 px, menempel (sticky). Isi: logo + "SiJagaKali" + "Admin, Desa Bojong Kulur", label grup, item menu (ikon + teks, tinggi minimal 40 px, item aktif berlatar warna primer), tombol "Keluar" di dasar sidebar. Tidak ada mode ciut ikon.

**< 1024 px:** sidebar tidak tampil. Nav bawah tetap (fixed) berisi Dashboard, Perangkat, Peringatan, Warga, dan **Menu**. "Menu" membuka dialog berisi seluruh daftar menu (grup yang sama) dan tombol "Keluar". Dengan ini Kejadian banjir dan Kelola wilayah bisa dicapai dari ponsel, dan sidebar tidak pernah tampil bersamaan dengan nav bawah. Konten diberi ruang bawah setinggi nav (+ safe area) agar tidak tertutup. Target sentuh nav >= 52 px.

**Top bar** (di dalam bingkai konten, bukan bar terpisah):
- Kiri: judul halaman (h1) dan subjudul kecil (mis. "1 titik pantau aktif"); subjudul disembunyikan di ponsel.
- Kanan: "Data terakhir" + waktu (perilaku basi sama dengan publik); tombol **Sirine dan suara**; tombol cepat bisukan sirine dan bunyi notifikasi (desktop/tablet saja, disembunyikan < 700 px); tombol tema.
- **Menu Sirine dan suara** (popover, tertutup dengan Esc / klik di luar, fokus kembali ke tombol): sakelar "Sirine di browser ini" (keterangan "Berbunyi saat titik masuk Siaga atau Bahaya"; diputuskan pemilik: pengaturan tetap per browser lewat localStorage seperti sekarang, sirine global menunggu v2; perilaku bunyi di Siaga dan Bahaya tidak diubah), slider "Durasi bunyi" dengan nilai detik (rentang `SIREN_DURATION_MIN`..`SIREN_DURATION_MAX` yang ada), sakelar "Bisukan sirine di perangkat ini", sakelar "Bunyi notifikasi". Semua memakai `useSiren` yang ada. Tombolnya berwarna primer saat sirine aktif. Di ponsel popover tampil selebar layar dikurangi 20 px.
- Tombol keluar di top bar dihapus (keluar hanya di sidebar / menu ponsel).

**Latar dan bingkai:** sama dengan publik (gradient langit ke kali, satu bingkai kaca untuk konten). Halaman admin lain memakai bingkai yang sama.

**Alarm bahaya:** admin memakai popup alarm yang sama dengan publik (lihat spec publik, termasuk aturan muncul lagi dan data basi), menggantikan banner `DangerAlarm` di `AppLayout`. Ini mengubah keputusan sebelumnya ("admin tetap pakai `DangerAlarm` lama sampai tahap 2"): sekarang tahap admin dimulai, jadi admin ikut memakai alarm baru.

## Dashboard admin (`/dashboard`)

Tata letak, gauge, judul status, cuaca, perubahan 1 jam, grafik, popup (CCTV, cuaca, tren), kondisi data basi, dan perilaku multi-titik **sama dengan publik**. Perbedaannya:

- **Tidak ada banner WhatsApp.** Tempatnya di kolom kanan diisi kartu **Kondisi perangkat**.
- **Tombol cepat** di bawah info kiri: "Pengaturan" (`/devices/:id/settings`) dan "Notifikasi WA" (`/devices/:id/notifications`) untuk titik yang sedang tampil.
- **Peringatan terbaru:** 8 entri, dengan tautan "Semua peringatan" ke `/alerts`. Format entri sama dengan publik (panah arah, "Siaga N · WA terkirim · X cm").
- **Kartu Kondisi perangkat:** judul "Kondisi perangkat" + `device_id` kecil di kanan. Tiga sel sejajar:
  - "Baterai": % + bar (hijau >= 50, kuning >= 20, merah < 20).
  - "Sinyal Wi-Fi": dBm + 4 batang + kata kualitas (ambang di spec publik).
  - "Suhu": °C + kata "Normal" (ambang suhu tinggi belum ditentukan; lihat "Diputuskan").
  - **Tanpa data: label tetap, nilai ditampilkan "-"** (keputusan pemilik). Tidak ada teks "Sensor belum terpasang".
  - Baris bawah: "Detak terakhir {waktu relatif}" (dari `heartbeatAt`) dan status sensor ("Sensor terbaca" atau isi `sensorError`).
- Ringkasan empat kartu lama (`SummaryCards`) dan panel CCTV terpisah tidak dipakai lagi di dashboard admin.

## Responsif

- **>= 1280 x 700:** satu layar tanpa scroll, sidebar + bingkai. Baris: top bar, hero (~55%), bawah.
- **1024 sampai 1279:** sidebar tetap; hero dua kolom (info kiri, gauge kanan), lalu kartu Kondisi perangkat dan CCTV berdampingan, lalu grafik dan peringatan masing-masing selebar penuh. Halaman menggulir.
- **700 sampai 1023:** tanpa sidebar, nav bawah; susunan sama dengan baris di atas.
- **< 700:** satu kolom: top bar, judul, kalimat keadaan, cuaca, perubahan 1 jam, tombol cepat, gauge (label angka + legenda seperti publik), Kondisi perangkat (tiga sel tetap sejajar), CCTV, grafik, peringatan. Tidak ada overflow horizontal di 375 px.

## Template WhatsApp (bisa dipakai sekarang di v1)

Pemilik memilih template **Kombinasi**: gaya template lama pemilik, dengan Siaga dan Bahaya dibedakan jelas dan daftar langkah. Teks final ada di [`assets/2026-10-28-wa-templates-preview.html`](assets/2026-10-28-wa-templates-preview.html), tab "Kombinasi" → "Template mentah". Pemilik bisa langsung menempelnya lewat halaman Notifikasi v1.

- Tidak perlu perubahan kode untuk memakainya. Mengganti default bawaan (`waTemplatesConstants.ts` di aplikasi, `waBuiltinTemplates.ts` di API) adalah pekerjaan terpisah bila pemilik menginginkannya.
- `{selisih}` di API berarti cm **di atas ambang waspada**, bukan kenaikan air. Template Kombinasi hanya memakainya di Waspada ("Terlampaui {selisih} cm").
- Isi daftar langkah perlu dicek BPBD atau perangkat desa.

## Bukan tujuan

- Mengubah skema database, firmware, atau API (telemetri suhu menunggu v2, keputusan pemilik).
- Merancang ulang halaman tahap 2 sampai 4.
- Peran admin baru (aplikasi hanya punya satu peran admin).

## Diputuskan oleh asisten

- Grup dan urutan menu, serta label ("Peringatan", bukan "Alert"; "Manajemen admin").
- Breakpoint sidebar 1024 px.
- Kontrol sirine digabung dalam satu popover, dengan tombol cepat bisukan/notifikasi di layar >= 700 px.
- Ambang warna baterai (50 / 20 %). Suhu belum punya ambang peringatan sampai sensornya ada; sementara selalu "Normal" bila ada nilai.
- Admin memakai alarm bahaya baru (lihat Kerangka).
- **Urutan kerja:** redesign publik belum dibangun. Satu rencana implementasi mencakup keduanya: komponen bersama + halaman publik lebih dulu (termasuk perbaikan `battery`/`rssi` null), lalu kerangka admin, lalu dashboard admin.
- **Judul di top bar:** top bar mengambil judul dari daftar menu berdasarkan rute. Halaman yang belum dirancang ulang (tahap 2 sampai 4) dan sudah punya h1 sendiri tetap memakai h1-nya; untuk rute itu top bar tidak menampilkan judul (hanya alat di kanan), sehingga tidak ada judul ganda. Judul top bar diaktifkan per halaman saat halaman itu dirancang ulang.

## Pemeriksaan sebelum selesai

Delivery Gate antislop (core + UI + layout mobile) dengan bukti: klik semua item menu (sidebar dan menu ponsel), popover sirine (setiap sakelar, slider, Esc), tombol cepat, tema terang/gelap, tombol Pengaturan / Notifikasi WA, tautan Semua peringatan, popup CCTV/cuaca/tren, di 1440x900, 1366x768, 1100 px, 900 px, 375 px; tanpa overflow horizontal dan tanpa galat konsol. Halaman admin lain dibuka satu per satu untuk memastikan tetap berjalan di kerangka baru.
