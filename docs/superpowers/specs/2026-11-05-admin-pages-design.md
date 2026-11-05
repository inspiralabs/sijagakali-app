# Redesign Admin: Halaman Daftar, Pengaturan, Notifikasi, dan Masuk (tahap 2 sampai 4)

Tanggal: 2026-11-05
Branch: `feat/iot-dashboard-redesign`
Bergantung pada: [`2026-10-28-admin-shell-dashboard-design.md`](2026-10-28-admin-shell-dashboard-design.md) (kerangka, menu, top bar, sirine) dan [`2026-10-26-public-dashboard-redesign-design.md`](2026-10-26-public-dashboard-redesign-design.md) (warna, token, status). Dokumen ini hanya mencatat isi halaman.
Mockup yang disetujui pemilik: [`assets/2026-11-05-admin-pages-mockup.html`](assets/2026-11-05-admin-pages-mockup.html). Pindah halaman lewat baris "Mockup:" di bawah. Kotak bergaris putus-putus "Pratinjau keadaan (hanya mockup)" dan baris "Mockup:" tidak ikut dibangun.

## Maksud

Semua halaman admin memakai bahasa visual dashboard baru dan satu set komponen yang sama, sehingga tombol, input, tabel, dan dialog terasa sama di setiap halaman. Di ponsel setiap halaman tetap bisa dipakai penuh. Beberapa masalah lama yang terlihat saat merombak ikut diperbaiki (daftar di bawah).

## Bukan tujuan

- Mengubah API, database, atau aturan validasi server. (Satu validasi klien baru: lihat aturan keselamatan di Perangkat.)
- Fitur baru di luar yang disebut di sini (mis. impor data warga, peran admin baru).

## Komponen bersama

Halaman Komponen di mockup (`#/ui`) adalah acuan. Dibuat sekali, dipakai semua halaman:

- **Tombol:** utama (latar primer), kedua (putih bergaris), ringan (tanpa garis), hapus (latar Bahaya), nonaktif (opasitas 50%), memuat (ikon putar + kata kerja "Menyimpan"/"Mengirim"), kecil (tinggi 34 px untuk aksi baris). Tinggi normal 40 px, radius 11 px. Satu tombol utama per area. Panah ↗ hanya untuk tautan ke situs lain.
- **Tombol ikon** (ubah, hapus) 36 px dengan `aria-label` dan `title`; ikon hapus berubah merah saat disorot.
- **Field:** label tebal di atas, penanda "(opsional)" bila tidak wajib, keterangan abu di bawah, pesan galat merah di bawah dan garis input merah. Input 42 px, radius 11 px, fokus = garis primer + cincin lembut. Varian: dengan satuan di kanan (cm, detik, menit), pilihan (select), pencarian (ikon kaca pembesar), kata sandi (tombol lihat/sembunyikan), monospace untuk ID, MAC, IP, URL, NIK, kode ADM4.
- **Sakelar, kotak centang, chip pilihan** (satu pilihan atau banyak pilihan), dengan `aria-pressed`/`aria-checked`.
- **Label status:** selalu warna + teks (Normal, Waspada, Siaga, Bahaya, Data basi, Nonaktif, Berlangsung). Teks memakai varian warna gelap untuk kontras.
- **Tabel:** kepala abu muda (huruf 12 px tebal, tanpa huruf kapital semua), baris 52 px dengan garis pemisah, kolom angka rata kanan, aksi baris rata kanan. **Di bawah 700 px setiap baris menjadi kartu**: kolom pertama jadi judul kartu, kolom lain jadi pasangan "label: nilai", tombol aksi di bawah.
- **Kaki tabel / pagination:** "Menampilkan {a}-{b} dari {n}" di kiri, tombol sebelumnya/berikutnya + nomor halaman (dengan "…" bila > 5 halaman) di kanan. Di ponsel hanya tombol sebelumnya/berikutnya, di tengah.
- **Toolbar:** pencarian (lebar maks. 340 px, penuh di ponsel), filter, tombol tambahan, lalu jumlah hasil di ujung kanan.
- **Popover filter:** tombol "Filter" dengan angka filter aktif; isi berupa field, tombol "Reset" dan "Terapkan". Tertutup dengan Esc atau klik di luar.
- **Dialog form:** judul + satu kalimat akibat, isi menggulir bila panjang, kaki "Batal" + tombol utama yang menyebut aksinya ("Simpan perangkat", "Tambah admin"). Validasi saat simpan: field kosong ditandai, fokus pindah ke galat pertama; galat hilang saat isian diperbaiki. Lebar 440 / 560 / 720 px.
- **Dialog konfirmasi hapus:** ikon peringatan, judul pertanyaan, kalimat yang menjelaskan apa yang hilang dan apakah bisa dikembalikan, tombol "Batal" (fokus awal) dan tombol hapus berlabel aksinya.
- **Pemberitahuan:** info (latar primer lembut) dan peringatan (latar Waspada lembut).
- **Toast** di kanan bawah setelah aksi berhasil, hilang sendiri sekitar 2,5 detik, `role="status"`.
- **Keadaan data** untuk setiap tabel: **memuat** (baris kerangka berkedip lembut, berhenti pada reduced-motion), **kosong** (ikon, judul, kalimat penyebab, satu tombol aksi bila ada), **gagal** (penyebab + "Coba lagi"), **pencarian/filter tanpa hasil** (kalimat + "Reset pencarian & filter").
- Aksi halaman (mis. "Tambah perangkat") ada di top bar, di sebelah kiri tombol sirine, dipisah garis tipis. Di bawah 900 px pindah ke baris sendiri; di ponsel selebar layar.
- Halaman anak (Pengaturan, Notifikasi) memakai tautan kembali kecil "‹ Perangkat" di atas judul.

## Halaman

### Perangkat (`/devices`)
- Subjudul: "{a} aktif, {n} nonaktif. Ubah nama, lokasi, ambang, dan CCTV lewat Pengaturan."
- Toolbar: cari "Cari nama, lokasi, atau ID" (menyaring baris), filter "Semua status / Aktif / Nonaktif", jumlah.
- Kolom: **Perangkat** (nama tebal + "lokasi · id" kecil), **Status air** (label status + level, mis. "Waspada · 278 cm", atau "Data basi"), **MAC**, **Data terakhir** (relatif), **Aksi**: "Pengaturan", "Notifikasi WA", ikon "Nonaktifkan". Perangkat nonaktif tetap di tabel yang sama (teks abu, label "Nonaktif"), aksi "Aktifkan lagi" dan ikon "Hapus permanen".
- Dialog "Tambah perangkat": ID perangkat (monospace, pola `[a-zA-Z0-9._-]{1,120}`, keterangan tidak bisa diubah), Nama tampilan (opsional), Lokasi (wajib), Tinggi sensor (cm, **wajib, tanpa nilai bawaan**; diputuskan pemilik), MAC (opsional), Waspada/Siaga/Awas (cm, bawaan 100/300/500, keterangan urutan harus naik), Latitude/Longitude (opsional), Interval laporan (detik, bawaan 3600, minimal 10). Tombol "Simpan perangkat". Galat validasi lama dipertahankan sebagai galat field.
- **Aturan keselamatan (diputuskan pemilik), berlaku di Tambah perangkat dan Pengaturan perangkat:** bila ambang Awas >= tinggi sensor, simpan ditolak dengan galat di field Awas: "Ambang Awas ({a} cm) tidak boleh melebihi tinggi sensor ({h} cm). Air tidak akan pernah mencapainya, jadi peringatan Siaga dan Bahaya tidak akan terkirim." Alasan: tinggi air = tinggi sensor dikurangi jarak, jadi tidak bisa melebihi tinggi sensor. Ini satu-satunya validasi baru di sisi klien; aturan server tidak berubah.
- Konfirmasi: "Nonaktifkan {nama}?" (riwayat tetap, bisa diaktifkan lagi) dan "Hapus permanen {id}?" (ditolak bila ada riwayat).

### Pengaturan perangkat (`/devices/:id/settings`)
- Judul nama perangkat, subjudul label status + "id · lokasi"; aksi top bar "Notifikasi WA".
- Daftar bagian di kiri (lengket, desktop >= 1280 px; di bawahnya berupa baris gulir horizontal): Data & ambang, Cuaca BMKG, CCTV, Interval kirim data. Setiap bagian kartu sendiri dengan tombol simpan sendiri (seperti sekarang).
- **Data & ambang:** nama tampilan, lokasi, tinggi sensor, latitude, longitude, MAC; **papan duga mini** (bar warna zona dengan tanda 100/300/500 mengikuti nilai) di atas tiga field ambang; keterangan "Gauge di dashboard memakai skala Awas + 20% ({n} cm)". Tombol "Simpan data perangkat".
- **Cuaca BMKG:** kode ADM4 (monospace, pola `\d{2}.\d{2}.\d{2}.\d{4}`) + kotak baca-saja "Lokasi terbaca" (desa, kecamatan, kabupaten dari prakiraan bila kode valid; kosong bila belum). "Simpan pengaturan cuaca".
- **CCTV:** IP kamera, Snapshot berkala (menit, 0 = mati), URL siaran langsung (textarea monospace); pratinjau snapshot terakhir (16:9, `image-orientation: none`) + waktu + "Ambil snapshot sekarang" (nonaktif bila IP kosong). "Simpan pengaturan CCTV".
- **Interval kirim data:** angka besar ("1 jam") + detik, slider 60 sampai 86400 langkah 60, chip 5 mnt, 10 mnt, 15 mnt, 30 mnt, 1 jam, 2 jam, 6 jam, 12 jam. "Simpan interval".
- ID di URL yang tidak dikenal atau nonaktif: tampilkan keadaan kosong "Perangkat {id} tidak ditemukan atau sudah nonaktif" + tautan ke Perangkat, **bukan** diam-diam membuka perangkat pertama.

### Notifikasi WhatsApp (`/devices/:id/notifications`)
- Judul "Notifikasi WhatsApp", subjudul "nama · id"; aksi top bar "Pengaturan perangkat". Empat tab:
  1. **Kebijakan kirim** (berlaku untuk titik ini): Jeda Waspada / Siaga / Bahaya (detik), Lonjakan air (cm, langkah 0,1) + Jendela lonjakan (menit, min. 1), **Jam laporan rutin** berupa 24 chip 00.00 sampai 23.00 (banyak pilihan, minimal satu; disimpan ke format daftar jam yang sama seperti sekarang). "Simpan kebijakan".
  2. **Template & kontak**: pemberitahuan "Template dan kontak berlaku untuk semua titik pantau di Desa Bojong Kulur, bukan hanya {nama}." Tab status Normal/Waspada/Siaga/Bahaya, textarea monospace, chip placeholder yang **disisipkan di posisi kursor** (bukan di akhir), keterangan "{selisih} = cm di atas ambang waspada". Kontak Petugas, BPBD, Posko desa. Di kanan (di bawahnya pada < 1280 px) **pratinjau gelembung WhatsApp** yang diperbarui saat mengetik, memakai data titik ini. Tombol "Pakai template bawaan" (ringan) dan **satu** tombol "Simpan template & kontak".
  3. **Uji kirim**: chip status simulasi, tinggi air (cm), "Sertakan foto CCTV terakhir", pemberitahuan peringatan "Pesan uji benar-benar terkirim ke saluran dan terlihat oleh semua pengikut.", tombol "Lihat pratinjau" dan "Kirim pesan uji" (dengan keadaan "Mengirim").
  4. **Riwayat kiriman**: tabel 80 kiriman terakhir dari `fetchDeviceNotificationLogs` (sudah diambil, belum pernah ditampilkan): Waktu, Status air, Saluran, Hasil ("Terkirim"/"Gagal"; pesan galat sebagai `title`). Pagination 10 per halaman.

### Peringatan (`/alerts`)
- Filter titik dan status, jumlah. Kolom: Waktu, **Status** (label teks + "Siaga N", bukan hanya titik warna), Perubahan ("Naik ke …", "Turun ke …", "Kembali Normal", aturan sama dengan `buildAlertRows`), Titik, **Tinggi air saat itu** (pembacaan riwayat terdekat dalam 15 menit; "-" bila tidak ada). 20 per halaman.

### Logs (`/logs`)
- Aksi top bar "Reset filter". Toolbar: cari "Cari titik atau keterangan", filter titik, status, **sumber** (Sensor/Peringatan, baru), tombol rentang tanggal yang membuka popover (Dari, Sampai, chip Hari ini / 7 hari / 30 hari, "Terapkan"), jumlah entri. Tanggal berformat Indonesia.
- Kolom: Waktu, Titik, Status, Level (rata kanan), Sumber, Keterangan (disembunyikan di ponsel). 25 per halaman.
- Baris peringatan menampilkan level **saat peringatan** (pembacaan terdekat), bukan level sekarang. Data tetap terbatas pada riwayat yang dimuat; keterangan kecil di bawah tabel bila filter tanggal melewati data tertua: "Data sebelum {tanggal} belum dimuat."

### Manajemen admin (`/admin/users`)
- Aksi "Tambah admin". Kolom: Nama, Email, Peran ("Admin utama" dengan ikon perisai, atau "Admin"), Dibuat, Aksi (ubah, hapus). Hapus admin utama selalu nonaktif dengan keterangan "Admin utama tidak bisa dihapus", **di desktop dan ponsel**.
- Dialog: Nama tampilan (opsional), Email (wajib), Kata sandi (min. 6, tombol lihat; saat ubah, keterangan "kosongkan bila tidak diganti"). Tombol "Tambah admin" / "Simpan perubahan". Konfirmasi "Hapus admin ini?" menyebut email.

### Kejadian banjir (`/banjir/kejadian`)
- Aksi "Catat kejadian". Kolom: Kejadian (nama + keterangan singkat), Mulai, Selesai (atau label "Berlangsung"), **Warga tercatat** (jumlah, tautan ke Warga terdampak dengan kejadian itu terpilih), Aksi.
- Dialog: Nama kejadian (wajib), Tanggal mulai (wajib, tidak boleh setelah hari ini), Tanggal selesai (opsional, tidak sebelum mulai), Keterangan. "Simpan kejadian". Konfirmasi hapus menyebut bahwa data warga ikut terhapus.
- Kosong: "Belum ada kejadian banjir yang tercatat" + "Catat kejadian pertama".

### Warga terdampak (`/banjir/warga`)
- Top bar: pilihan kejadian (label "(berlangsung)") dan "Tambah warga". 4 statistik: Total warga (ditonjolkan), Kepala keluarga, Mengungsi, Di rumah (untuk seluruh kejadian, tidak ikut filter).
- Toolbar: cari "Cari NIK atau nama", popover Filter (Dusun/kampung → RW → RT bertingkat, Status; angka filter aktif), "Excel", "PDF", "Menampilkan {a}-{b} dari {n} warga".
- Kolom: Nama, NIK (monospace), Umur (rata kanan), Alamat ("Dusun / RW / RT"), Status ("Mengungsi" warna Waspada, "Di rumah" warna Normal, "Lainnya" netral), Aksi. 10 per halaman.
- Dialog lebar: Nama lengkap (wajib), NIK (opsional, 16 digit), Tanggal lahir, Jenis kelamin, Status saat ini, No. KK, Kontak HP, Dusun/RW/RT bertingkat dengan pilihan "+ Tambah … baru" di dalam daftar, Detail alamat, Catatan. "Simpan data warga".
- Belum ada kejadian: keadaan kosong dengan **tautan** "Catat kejadian banjir" ke `/banjir/kejadian`. Saat kejadian masih dimuat, tampilkan keadaan memuat (bukan pesan kosong).

### Kelola wilayah (`/banjir/wilayah`)
- Tab Dusun/kampung, RW, RT, masing-masing dengan jumlah. Pilihan induk (dusun; dusun + RW untuk RT) **terpisah per tab**. Tombol tambah di sebelah pilihan induk, nonaktif bila induk belum dipilih.
- Kolom: Nama, Jumlah RW/RT di bawahnya, Aksi. Dialog kecil satu field berlabel ("Nama RW"). Konfirmasi hapus menyebut tidak bisa dihapus bila masih dipakai.
- Keadaan memuat ditambahkan (sekarang langsung tampil "Belum ada data").

### Masuk, Lupa sandi, Reset sandi
- Latar langit-kali penuh; **kartu kaca** (satu-satunya elemen kaca) di kanan; di desktop >= 1024 px ada teks pengantar di kiri: logo, "SiJagaKali", "Panel admin peringatan dini banjir Desa Bojong Kulur. Kelola titik pantau, notifikasi WhatsApp, dan data warga terdampak." Di bawah 1024 px hanya kartu.
- Masuk: "Masuk admin", "Gunakan akun yang dibuat oleh admin utama.", Email, Kata sandi (tombol lihat), Turnstile, tombol "Masuk" (nonaktif sampai Turnstile selesai, seperti sekarang), tautan "Lupa kata sandi?" dan "Lihat dashboard publik". Galat masuk tampil di bawah field kata sandi, bukan hanya toast.
- Lupa sandi: "Kami kirim tautan untuk membuat kata sandi baru ke email Anda.", Email, Turnstile, "Kirim tautan reset", kotak sukses hijau di dalam kartu, "Kembali ke halaman masuk".
- Reset sandi: "Buat kata sandi baru", dua field kata sandi, galat "Kata sandi tidak sama." di field kedua, "Simpan kata sandi". **Tautan tidak valid/kedaluwarsa:** setelah batas waktu menunggu (keputusan asisten: 8 detik tanpa sesi pemulihan), tampilkan pesan "Tautan reset tidak valid atau sudah kedaluwarsa." + tombol "Minta tautan baru" ke `/forgot-password`, bukan memuat terus-menerus.

## Masalah lama yang diperbaiki di tahap ini

1. Riwayat kiriman WA kini tampil (tab Riwayat kiriman).
2. Template & kontak diberi pemberitahuan berlaku untuk semua titik; tombol simpan ganda jadi satu.
3. ID perangkat tak dikenal tidak lagi membuka perangkat pertama.
4. Kolom status Peringatan memakai teks.
5. Logs: level baris peringatan dari saat peringatan; tanggal berformat Indonesia; filter sumber.
6. Kelola wilayah: induk terpisah per tab; keadaan memuat.
7. Warga terdampak: keadaan memuat kejadian; tautan ke Kejadian banjir.
8. Admin utama: keterangan tidak bisa dihapus juga di ponsel.
9. Reset sandi: tidak lagi memuat tanpa akhir.
10. Kode mati `isSupabaseConfigured()` di halaman (kartu kuning kosong di Notifikasi, toast "hanya tersedia dalam mode Supabase") dihapus.
11. Penulisan konsisten: "Peringatan" (bukan "Alert"), "Awas" untuk ambang tertinggi di UI, "Dusun/kampung".

## Diputuskan oleh asisten

- Tabel menjadi kartu di bawah 700 px (bukan gulir horizontal).
- Chip 24 jam untuk jam laporan rutin, menggantikan input teks "8, 12, 17, 21".
- Filter sumber di Logs.
- Batas tunggu 8 detik untuk tautan reset.
- Pratinjau WA di tab Template memakai data titik yang sedang dibuka.
- **Urutan kerja:** tahap ini dibangun setelah rencana `2026-10-28-dashboard-redesign.md` selesai, dan memperluas antarmukanya (judul, subjudul, slot aksi, dan tautan kembali di top bar; `topBarTitle` untuk rute ini; `buildAlertRows` untuk kolom Perubahan; token dan bingkai).
- **Lokasi terbaca (Cuaca BMKG):** hanya untuk kode yang **sudah disimpan** (dari prakiraan perangkat setelah simpan dan muat ulang). Saat kode diubah dan belum disimpan, kotak menulis "Simpan untuk memeriksa kode ini". Tidak ada pengecekan saat mengetik (perlu API baru).
- **Kolom jumlah:** boleh menambah query baca Supabase untuk hitungan. "Warga tercatat" hanya di Kejadian banjir (jumlah baris `warga_terdampak` per kejadian). Di Kelola wilayah hanya "Jumlah RW" / "Jumlah RT" di bawahnya; kolom "Warga tercatat" di Kelola wilayah **tidak** dibuat (tidak ada cara menghitung orang unik lintas kejadian).

## Pemeriksaan sebelum selesai

Delivery Gate antislop (core + UI + layout mobile + copywriting): untuk setiap halaman, klik setiap kontrol (cari, filter, popover, pagination, tab, chip, slider, sakelar, setiap dialog: buka, simpan kosong untuk galat, simpan valid, Batal, Esc, klik di luar), lihat keadaan memuat/kosong/gagal/tanpa hasil, di 1440x900, 1100, 900, 375 px, terang dan gelap; tidak ada overflow horizontal, tidak ada galat konsol, tidak ada em dash di teks baru.
