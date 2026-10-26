# Redesign Dashboard Publik SiJagaKali

Tanggal: 2026-10-26
Branch: `feat/iot-dashboard-redesign`
Mockup yang disetujui: [`assets/2026-10-26-public-dashboard-mockup.html`](assets/2026-10-26-public-dashboard-mockup.html) (buka langsung di browser; baris "Demo mockup" di kiri bawah hanya alat bantu, tidak ikut dibangun)

## Maksud dan alasan

Warga yang membuka `/public` harus langsung tahu **berapa tinggi muka air sekarang** dan apa artinya bagi mereka (status, seberapa dekat ke ambang berikutnya). Setelah itu mereka mencari tiga hal: snapshot atau live CCTV, grafik tinggi air 24 jam, dan log peringatan terbaru.

Tampilan sekarang menaruh angka itu di dalam kartu kecil di tengah halaman, di bawah empat kartu ringkasan dan banner WhatsApp. Redesign ini menjadikan tinggi muka air sebagai pusat halaman.

Referensi gaya dari pemilik produk: frame "TerraWatch, Dashboard UI: Global Warming & Climate Monitoring". Kata kunci gaya: IoT dashboard, early warning system, environmental data visualization, modern SaaS, immersive, gradient, data-driven. Referensi dipakai sebagai suasana, bukan untuk ditiru.

## Tujuan

- Tinggi muka air saat ini menjadi fokus utama layar.
- Di desktop (>= 1280x720) seluruh dashboard muat **satu layar tanpa scroll halaman**.
- Semua fitur yang sudah ada tetap ada: tombol mute sirine, toggle light/dark, snapshot/live CCTV yang bisa diperbesar, prakiraan cuaca BMKG, tren tinggi air, log peringatan, alarm bahaya, banner saluran WhatsApp, footer InspiraLabs.

## Bukan tujuan

- Dashboard admin (`/dashboard` dan halaman admin lain). Itu tahap 2, dirancang terpisah memakai bahasa visual dari dokumen ini.
- Perubahan backend, skema Supabase, atau API cuaca.
- Logo baru. Pakai `AppBrandLogo` yang sudah ada.

## Anti-tujuan (gagal walau "jalan")

- Angka lama tampil seolah kondisi sekarang. Kondisi data basi harus terlihat jelas berbeda.
- Angka, statistik, atau entri yang dikarang (mis. kecepatan naik tanpa data, interval snapshot karangan).
- Tampilan "AI slop": emoji di UI, efek kaca dan glow di semua kartu, kartu seragam, animasi berulang tanpa makna. Proyek ini memakai antislop dalam mode **during** (lihat bagian Pemeriksaan).

## Arah visual (diputuskan bersama pemilik)

Design Read: dashboard peringatan dini publik untuk warga Desa Bojong Kulur, suasana terang dan imersif ala referensi, identitas SiJagaKali sendiri. Dial ENERGY 2 / RHYTHM 2 / MOTION 2.

- **Latar:** gradient langit ke tepi kali (biru muda ke krem ke cokelat tanah) memenuhi layar. Versi gelap: biru malam ke abu tanah.
- **Bingkai utama:** satu-satunya elemen berefek kaca (blur), membungkus seluruh dashboard. Kartu di dalamnya solid.
- **Font:** Plus Jakarta Sans (sudah dipakai aplikasi).
- **Warna status:** tetap `STATUS_CONFIG` (Normal #1D9E75, Waspada #BA7517, Siaga #D85A30, Bahaya #A32D2D, data basi `STALE_HEX` #8A939B). Untuk teks kecil berwarna status pakai versi lebih gelap agar kontras >= 4.5:1 (mockup: Waspada #8A5410, Siaga #A8401B).
- **Motif identitas: gauge papan duga.** Cincin setengah lingkaran dari garis-garis skala (cm). Garis berwarna hanya sampai level saat ini, warnanya mengikuti zona ambang; sisanya abu. Ambang Waspada, Siaga, Awas ditandai garis putus-putus dan label di luar cincin. Penanda bulat di posisi level saat ini.
- **Mangkuk air** di tengah gauge: setengah lingkaran berisi air setinggi level saat ini, permukaan bergelombang pelan sebagai tanda data hidup. Gelombang berhenti pada `prefers-reduced-motion` dan saat data basi.
- **Ikon:** tidak ada emoji di UI. Ganti emoji cuaca `WEATHER_ICONS` di tampilan publik dengan ikon SVG sederhana.

## Tata letak (desktop, satu layar)

Bingkai utama mengisi tinggi viewport, dibagi tiga baris: header, hero (~55%), bawah (~45%).

**Header**
- Kiri: logo, "SiJagaKali", subjudul "Peringatan dini banjir, Desa Bojong Kulur".
- Kanan: "Data terakhir" + waktu relatif (berubah ke jam absolut berwarna abu saat basi), tombol mute sirine (perilaku `useSiren` yang ada, termasuk disabled saat sirine dinonaktifkan admin), tombol light/dark (`useTheme`).

**Hero, tiga kolom**
- Kiri: judul kalimat "{nama titik} sedang {Status}" (status berwarna). Di bawahnya satu kalimat keadaan: "{Siaga N}, {lokasi}. {X} cm lagi sebelum level {berikutnya}." atau "{X} cm di atas ambang Awas." Lalu dua info kecil:
  - Cuaca BMKG sekarang (suhu, kondisi, kelembapan, angin) dengan tautan "Lihat prakiraan per jam" yang membuka popup cuaca. Seluruh blok bisa diklik.
  - Perubahan 1 jam terakhir (cm), dihitung dari riwayat. Jika tidak bisa dihitung, tampilkan "Tidak diketahui".
- Tengah: gauge papan duga. Angka besar "{level} cm" di ruang antara cincin dan mangkuk; label "tinggi muka air saat ini" di bawah garis dasar.
- Kanan (atas ke bawah):
  - Banner WhatsApp dengan teks asli: judul "Ikuti Saluran WhatsApp SiJagaKali – Desa Bojongkulur", deskripsi "Dapatkan kabar ketinggian air dan peringatan banjir terbaru langsung di WhatsApp Anda.", tombol "Ikuti saluran ↗" (tab baru, URL dari `WaChannelBanner`). Tombol di baris sendiri, selebar kartu.
  - Kartu CCTV: judul "CCTV {nama}", pilihan Snapshot/Live, gambar mengisi sisa tinggi kolom (`object-fit: cover`), stempel waktu ambil di kiri bawah, tombol "Perbesar" di kanan bawah. Klik gambar atau "Perbesar" membuka popup CCTV.

**Baris bawah, dua kolom (~1.9 : 1)**
- Grafik "Tinggi air 24 jam terakhir": area + garis berwarna status saat ini, garis putus-putus untuk tiga ambang, titik di nilai terakhir, label sumbu waktu. Tautan "Buka grafik lengkap" membuka popup tren. Grafik mengisi tinggi kartunya dan digambar ulang saat ukuran berubah.
- "Peringatan terbaru": 5 entri (`alerts.slice(0, 5)`), tiap entri berisi kode level (S1 sampai S4) berwarna status, judul, keterangan singkat, waktu. Jika tidak muat, daftar menggulir di dalam kartu, bukan halaman.

**Footer** di luar bingkai: kiri "© {tahun} SiJagaKali", kanan "Powered by InspiraLabs" (tautan https://inspiralabs.id, tab baru). Tanpa "Desa Bojong Kulur".

**Yang dihapus dari halaman publik:** empat kartu ringkasan (`SummaryCards`), section "Titik pantau" berisi `DeviceCard`, section "Pantau CCTV" terpisah, banner WhatsApp besar di atas. Isinya pindah ke hero.

## Beberapa titik pantau

Saat ini hanya ada 1 titik (Sungai Cileungsi, Jembatan PT Wika, node-001).
- 1 titik: tidak ada pemilih titik.
- Lebih dari 1 titik: tampilkan pemilih titik berbentuk segmented control di tengah header. Tiap tombol punya titik warna status. Seluruh hero, grafik, dan CCTV mengikuti titik terpilih. Default: titik dengan status paling parah.
- Log peringatan tetap menampilkan semua titik.

## Kondisi tampilan

- **Normal / Waspada / Siaga / Bahaya:** warna gauge, judul, grafik mengikuti status.
- **Data basi** (`useDataFreshness(device).current === false`): gauge, air, dan grafik berwarna `STALE_HEX`, gelombang berhenti. Judul "{nama} belum ada data baru". Kalimat keadaan: "Perangkat belum mengirim data sejak {jam}. Angka di bawah adalah pembacaan terakhir, bukan kondisi sekarang." Label angka menjadi "pembacaan terakhir, belum diperbarui". Perubahan 1 jam: "Tidak diketahui".
- **Memuat:** kerangka bingkai dan header tampil, hero menunjukkan keterangan "Memuat data tinggi air…" (bukan skeleton yang meniru layout).
- **Belum ada titik aktif:** hero diganti pesan "Belum ada titik pantau aktif. Data akan tampil setelah perangkat dikonfigurasi."
- **Galat koneksi** (`supabaseError`): pita galat yang ada tetap di atas bingkai.
- **CCTV tanpa gambar / tanpa stream:** pesan di dalam kotak gambar ("Belum ada gambar CCTV", "Live stream belum dikonfigurasi").
- **Cuaca gagal / belum diatur:** blok cuaca menampilkan "Prakiraan cuaca belum tersedia" dan tidak bisa diklik.

## Popup (empat)

Semua popup: tertutup dengan Esc, tombol ×, atau klik di luar; fokus terkunci di dalam selama terbuka; fokus kembali ke pemicu setelah ditutup. Pakai `Dialog` (shadcn) yang sudah ada, kecuali alarm memakai `AlertDialog`.

1. **CCTV diperbesar** (dialog baru khusus publik; dialog `CctvPanel` lama tetap untuk admin): judul "CCTV {nama}", lokasi, pilihan Snapshot/Live. Kiri: gambar utuh (`object-fit: contain`, latar hitam), stempel "Diambil {tanggal jam}". Kanan: daftar fakta "Tinggi air saat foto diambil", "Status", "Tinggi air sekarang", "Snapshot berikutnya" (dari `snapshotIntervalMin` perangkat, bukan angka karangan). Catatan kecil bahwa snapshot adalah foto, pilih Live untuk siaran langsung.
2. **Prakiraan cuaca:** judul "Prakiraan cuaca, {desa}", lokasi kecamatan/kabupaten dan jam pembaruan. Tab hari dari `forecast.days` (label hari dari data). Baris kartu per jam: jam (yang pertama "Sekarang", diberi garis tepi tebal), ikon, suhu, kondisi, kelembapan, angin. Atribusi BMKG di bawah.
3. **Grafik tren lengkap:** judul "Tinggi air {nama}", keterangan garis ambang. Pilihan rentang 6 jam / 24 jam / 3 hari. Grafik besar, lalu ringkasan "Tertinggi", "Terendah" (dengan waktu), "Sekarang".
4. **Alarm bahaya** (menggantikan banner `DangerAlarm` di halaman publik saja): muncul otomatis saat sebuah titik masuk Bahaya. Garis merah tebal di atas, penanda titik merah berdenyut + "Bahaya (Siaga 1)", judul "{nama} melewati ambang Awas", lokasi dan waktu, angka besar cm, kalimat "{X} cm di atas ambang Awas {A} cm, naik {Y} cm dalam 1 jam." Tombol: "Matikan sirine" (aksi utama, set mute), "Lihat CCTV" (tutup alarm, buka popup CCTV), "Tutup". Perilaku notifikasi browser yang ada di `DangerAlarm` tetap.
   - **Muncul lagi (diputuskan pemilik):** menutup alarm hanya berlaku untuk satu kejadian. Bila titik keluar dari Bahaya lalu masuk Bahaya lagi, alarm muncul lagi. Catatan di popup: "Muncul lagi bila titik ini atau titik lain kembali masuk Bahaya."
   - **Data basi (diputuskan pemilik):** alarm tidak muncul otomatis bila data titik itu basi. Hero tetap memakai kondisi data basi, dengan kalimat keadaan yang menyebut bahwa pembacaan terakhirnya Bahaya.

## Tema

Light dan dark harus sama-sama lengkap (latar, bingkai, kartu, gauge, grafik, popup, banner WhatsApp). Pakai token CSS di `src/index.css`; tambah token baru di sana bila perlu, jangan warna tertanam di komponen kecuali warna status.

## Mobile dan layar kecil

Satu layar hanya berlaku untuk desktop. Di bawah ~1024 px, halaman menggulir biasa dengan urutan: header, judul + kalimat keadaan, gauge, banner WhatsApp, CCTV, cuaca + perubahan 1 jam, grafik, peringatan, footer. Tidak boleh ada overflow horizontal; target sentuh minimal 44 px. Popup di ponsel tampil hampir layar penuh.

## Temuan teknis yang harus ditangani

- **Orientasi EXIF snapshot:** file contoh `1793005479_node-001.jpg` (2560x1440) membawa tag orientasi EXIF yang membuat browser memutarnya 90°. Snapshot ditampilkan dengan `image-orientation: none` (atau setara) dan dicek dengan gambar asli dari bucket.
- **Rentang riwayat:** `fetchDashboard` mengambil 4000 pembacaan terakhir untuk seluruh deployment, bukan berdasar waktu. Pilihan "3 hari" mungkin tidak tercakup.

## Diputuskan oleh saya (asisten), bukan oleh pemilik

- Skala gauge = ambang Awas x 1.2, dibulatkan, agar level di atas Awas tetap terlihat.
- "Perubahan 1 jam terakhir" = level terbaru dikurangi level pembacaan terakhir **pada atau sebelum** 60 menit lalu. Firmware >= v1.2.0 hanya mengirim saat level berubah >= 10 cm atau tiap `read_interval_sec`, jadi pembacaan terakhir sebelum titik itu tetap mewakili level saat itu. Bila tidak ada pembacaan pada atau sebelum 60 menit lalu dalam riwayat yang dimuat, tampilkan "Tidak diketahui". Angka yang sama dipakai di popup alarm; bila tidak diketahui, bagian "naik {Y} cm dalam 1 jam" dihilangkan.
- "Snapshot berikutnya": mapping `snapshot_interval_min ?? 15` di `fetchDashboard.ts` diubah agar nilai kosong tetap kosong (perubahan mapping frontend, bukan backend). Bila kosong, baris itu disembunyikan.
- Popup CCTV dan alarm baru hanya dipakai halaman publik. Admin (`Dashboard.tsx`, `AppLayout.tsx`) tetap memakai `CctvPanel` dan `DangerAlarm` lama sampai tahap 2, supaya admin tidak berubah di tahap ini.
- Default titik terpilih saat >1 titik: status paling parah.
- Rentang pada popup tren yang tidak tercakup data riwayat ditampilkan nonaktif dengan keterangan, bukan menarik data baru.
- Teks state memuat/kosong/galat di atas.

## Diserahkan ke builder

- Struktur komponen dan nama file, selama komponen yang tidak lagi dipakai halaman publik tetap berfungsi untuk admin (`DeviceCard`, `SummaryCards`, `CctvPanel` masih dipakai `Dashboard.tsx`).
- Library grafik (Recharts yang ada atau SVG sendiri) selama tampilannya sesuai mockup.
- Cara mengimplementasi gelombang air (mis. `react-wavify` yang sudah terpasang atau SVG + CSS).

## Pemeriksaan sebelum selesai

Antislop mode during: jalankan Delivery Gate antislop (core + UI checklist) dan laporkan PASS/FAIL dengan bukti, termasuk klik semua kontrol (mute, tema, Snapshot/Live, Perbesar, cuaca, grafik lengkap, rentang, alarm, tautan WhatsApp dan InspiraLabs), kedua tema, 1440x900, 1366x768, dan lebar ponsel 375 px, serta tanpa galat konsol.
