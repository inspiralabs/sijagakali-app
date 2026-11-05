# Halaman Admin (tahap 2 sampai 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rombak semua halaman admin selain dashboard (Perangkat, Pengaturan, Notifikasi WA, Peringatan, Logs, Manajemen admin, Kejadian banjir, Warga terdampak, Kelola wilayah, Masuk, Lupa sandi, Reset sandi) ke bahasa visual baru dengan satu set komponen bersama, responsif sampai 375 px.

**Architecture:** Komponen admin bersama (field, tabel-jadi-kartu, pagination, dialog, keadaan data) dibuat sekali di `src/components/admin/ui/`. Validasi dan perhitungan murni (form perangkat, jam laporan, isi template, jendela halaman) dipisah ke `src/lib/` dan diuji Vitest. Setiap halaman lalu ditulis ulang di atas komponen itu tanpa mengubah panggilan API/Supabase yang sudah ada, kecuali yang disebut.

**Tech Stack:** React 18 + TypeScript, Vite, Tailwind, shadcn/ui yang sudah ada (Button, Dialog, AlertDialog, Popover, Tabs, Switch, Slider, Select, DatePicker, Combobox), `sonner` untuk toast, Vitest + @testing-library/react. Tidak ada dependensi baru.

**Spec:** `docs/superpowers/specs/2026-11-05-admin-pages-design.md` (bergantung pada `2026-10-28-admin-shell-dashboard-design.md` dan `2026-10-26-public-dashboard-redesign-design.md`). Mockup: `docs/superpowers/specs/assets/2026-11-05-admin-pages-mockup.html`; halaman `#/ui` di mockup adalah acuan komponen.

**Prasyarat:** rencana `docs/superpowers/plans/2026-10-28-dashboard-redesign.md` sudah selesai dan lolos review. Rencana ini memakai darinya: token CSS dan screen `desk` (Task 4), `MonitorBackdrop`/`MonitorFrame`, `AppLayout` + `ADMIN_NAV` + `AdminTopBar` (Task 9), `buildAlertRows` dan pencarian pembacaan terdekat (Task 3), `AlertEvent.source`, `Device.snapshotIntervalMin: number | null` (Task 1).

## Global Constraints

- Semua batasan di bagian "Global Constraints" rencana 2026-10-28 tetap berlaku (tanpa em dash/en dash di teks baru, tanpa emoji, token warna, satu elemen kaca, target sentuh >= 44 px, pilihan segmen >= 40 px, light/dark lengkap, tanpa perubahan API/database/firmware).
- Satu-satunya validasi klien baru: ambang Awas harus lebih kecil dari tinggi sensor (teks galat persis di Task 3).
- Tabel menjadi kartu di bawah 700 px, bukan gulir horizontal.
- Setiap tabel punya keadaan memuat, kosong, gagal, dan tanpa hasil dengan teks dari spec.
- Tombol simpan menyebut aksinya (teks persis dari spec per halaman); setelah sukses tampil toast `sonner` di kanan bawah.
- Format tanggal Indonesia (`id-ID`, zona `Asia/Jakarta`), mis. `26 Okt 2026, 10.57`.
- Kode mati `isSupabaseConfigured()` di halaman yang disentuh dihapus.

## Review Focus

1. Mengubah perangkat yang sudah ada sehingga Awas >= tinggi sensor, atau ambang tidak naik (Siaga <= Waspada): simpan ditolak dengan galat di field yang salah, data tidak terkirim ke API. Uji di Task 3 dan Task 5.
2. Filter atau pencarian mengecilkan hasil saat sedang di halaman 3: halaman kembali ke 1 dan teks "Menampilkan" benar, tidak menampilkan tabel kosong tanpa pesan. Uji di Task 1.
3. ID perangkat di URL tidak dikenal atau nonaktif (`/devices/node-999/settings`, `/notifications`): keadaan "tidak ditemukan", bukan perangkat lain. Uji di Task 5 dan Task 6.
4. Isi template dikosongkan lalu disimpan: disimpan kosong dan pratinjau menampilkan template bawaan dengan keterangan "Kosong = memakai template bawaan" (sesuai `resolveWaTemplatesFromDeployment`). Uji di Task 6.
5. Semua chip jam laporan dimatikan: simpan ditolak dengan galat "Pilih minimal satu jam laporan." Uji di Task 3.

---

### Task 1: Komponen admin bersama

**Files:**
- Create: `src/components/admin/ui/Field.tsx`, `DataTable.tsx`, `TablePager.tsx`, `DataStates.tsx`, `FormDialog.tsx`, `ConfirmDialog.tsx`, `FilterPopover.tsx`, `ChipGroup.tsx`, `Notice.tsx`, `StatusLabel.tsx`
- Create: `src/lib/pagination.ts`
- Modify: `src/components/ui/button.tsx` (varian dan ukuran)
- Test: `src/lib/pagination.test.ts`, `src/components/admin/ui/ui.test.tsx`

**Interfaces:**
- Consumes: token Task 4 rencana 2026-10-28.
- Produces:
  - `pageWindow(total: number, perPage: number, page: number): { page: number; pages: number; from: number; to: number; items: (number | 'gap')[] }` (page di-clamp ke 1..pages; `items` maks. 7 dengan `'gap'`).
  - `Field({ label: string; optional?: boolean; hint?: string; error?: string; children: ReactElement })` yang meneruskan `id`, `aria-invalid`, `aria-describedby` ke input anak.
  - `UnitInput`, `SearchInput`, `PasswordInput` (tombol lihat/sembunyikan dengan `aria-label` "Tampilkan kata sandi"/"Sembunyikan kata sandi") sebagai ekspor `Field.tsx`.
  - `DataTable<T>({ columns: { key: string; header: string; cell(row: T): ReactNode; align?: 'right'; hideOnMobile?: boolean; primary?: boolean }[]; rows: T[]; rowKey(row: T): string; rowClassName?(row: T): string })` (di < 700 px baris jadi kartu: kolom `primary` jadi judul, sisanya pasangan label/nilai, kolom `key === 'actions'` di bawah).
  - `TablePager({ total, perPage, page, onPage(p: number) })` dengan teks `Menampilkan {from}-{to} dari {total}`.
  - `LoadingRows({ rows, cols })`, `EmptyState({ icon, title, text, action? })`, `ErrorState({ title, text, onRetry })`.
  - `FormDialog({ open, onOpenChange, title, description?, size: 'sm'|'md'|'lg', submitLabel: string, submitting: boolean, onSubmit(): void, children })` (fokus awal tombol tutup, `Batal` + tombol utama).
  - `ConfirmDialog({ open, onOpenChange, title, text, actionLabel, onConfirm, busy })` (AlertDialog, fokus awal `Batal`).
  - `FilterPopover({ activeCount: number; onReset(); onApply(); children })`, `ChipGroup({ options: {value,label}[]; value: string[] | string; multiple?: boolean; onChange })`, `Notice({ tone: 'info'|'warn'; children })`, `StatusLabel({ tone: StatusLevel | 'stale' | 'neutral' | 'info'; children })`.
  - `buttonVariants`: tinggi `default` 40 px, `sm` 34 px, radius 11 px, varian `default` (primer), `outline` (kedua), `ghost` (ringan), `destructive` (hapus); tambahan prop `loading?: boolean` di `Button` (ikon putar, `disabled`).

- [ ] **Step 1: Tulis tes gagal** `pagination.test.ts`: `pageWindow(6,10,1)` → `{pages:1, from:1, to:6, items:[1]}`; `pageWindow(75,25,2)` → `from 26, to 50, items [1,2,3]`; `pageWindow(20,10,3)` → `page 2` (clamp, Review Focus 2); `pageWindow(0,10,1)` → `from 0, to 0, pages 1`; `pageWindow(200,10,10)` → items berisi `'gap'` dan `1` dan `20`.
- [ ] **Step 2: Tulis tes gagal** `ui.test.tsx`: `Field` dengan `error` → input `aria-invalid="true"` dan teks galat terhubung lewat `aria-describedby`; `DataTable` merender `data-label` sesuai `header` di setiap sel; `TablePager` tombol sebelumnya `disabled` di halaman 1; `ConfirmDialog` terbuka dengan fokus di `Batal`.
- [ ] **Step 3: Jalankan** `npx vitest run src/lib/pagination.test.ts src/components/admin/ui`. Expected: FAIL.
- [ ] **Step 4: Implementasi** semua komponen; tampilan mengikuti halaman `#/ui` mockup (ukuran, radius, warna label status).
- [ ] **Step 5: Jalankan** tes yang sama, lalu `npm run build`. Expected: PASS, build sukses (halaman lama tetap terkompilasi dengan varian tombol baru).
- [ ] **Step 6: Commit** `feat: add shared admin ui components`.

### Task 2: Top bar halaman (judul, kembali, aksi)

**Files:**
- Modify: `src/components/AppLayout.tsx`, `src/components/admin/AdminTopBar.tsx`
- Delete: fungsi `topBarTitle` di `src/lib/adminNav.ts` dan tesnya (diganti prop)
- Test: `src/components/admin/AdminTopBar.test.tsx`

**Interfaces:**
- Produces: `AppLayout({ title?: string; subtitle?: ReactNode; back?: { label: string; to: string }; actions?: ReactNode; children })`. Dashboard mengirim `title="Dashboard"`. Aksi tampil di kiri tombol sirine dengan pemisah garis; < 900 px aksi pindah ke baris sendiri rata kanan; < 700 px selebar layar.

- [ ] **Step 1: Tulis tes gagal:** dengan `title="Perangkat"` dan `actions={<button>Tambah perangkat</button>}` keduanya tampil; dengan `back={{label:'Perangkat',to:'/devices'}}` ada tautan bernama `Perangkat` ke `/devices` di atas judul; tanpa `title` tidak ada `h1` di top bar.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi;** pindahkan pemakaian `topBarTitle` di Dashboard ke prop `title`.
- [ ] **Step 4: Jalankan** `npx vitest run`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: page title, back link and actions in admin top bar`.

### Task 3: Validasi dan helper form murni

**Files:**
- Create: `src/lib/deviceForm.ts`, `src/lib/notifyForm.ts`
- Test: `src/lib/deviceForm.test.ts`, `src/lib/notifyForm.test.ts`

**Interfaces:**
- Produces:
  - `type DeviceFormErrors = Partial<Record<'deviceId'|'location'|'sensorHeightCm'|'waspada'|'siaga'|'awas'|'reportInterval'|'lat'|'lng', string>>`
  - `validateDeviceForm(v: { deviceId?: string; location: string; sensorHeightCm: string; waspada: string; siaga: string; awas: string; reportInterval?: string; lat?: string; lng?: string }, mode: 'create' | 'edit'): DeviceFormErrors`
  - `validateDigestHours(hours: number[]): string | null`
  - `insertAtCursor(text: string, insert: string, selectionStart: number, selectionEnd: number): { text: string; caret: number }`
  - `fillWaTemplate(template: string, ctx: { namaPos: string; lokasi: string; wilayah: string; deviceId: string; levelCm: number; thresholds: DeviceThreshold; intervalMin: number; waktu: string; dashboardUrl: string; petugas: string; bpbd: string; posko: string; status: StatusLevel }): string`

Teks galat persis:
- ID: `ID perangkat wajib diisi.` / `ID hanya boleh huruf, angka, titik, minus, dan garis bawah.` (pola `^[a-zA-Z0-9._-]{1,120}$`, hanya `create`)
- Lokasi: `Lokasi wajib diisi.`
- Tinggi sensor: `Tinggi sensor wajib diisi.` / `Tinggi sensor harus angka lebih dari 0.`
- Urutan: di field `siaga` `Siaga harus lebih besar dari Waspada.`, di field `awas` `Awas harus lebih besar dari Siaga.`
- Keselamatan (field `awas`, diperiksa setelah urutan): `Ambang Awas ({a} cm) tidak boleh melebihi tinggi sensor ({h} cm). Air tidak akan pernah mencapainya, jadi peringatan Siaga dan Bahaya tidak akan terkirim.` saat `awas >= sensorHeightCm`.
- Interval: `Interval minimal 10 detik.` (bilangan bulat).
- Jam laporan: `Pilih minimal satu jam laporan.`

`fillWaTemplate` mengikuti aturan `sijagakali-api/shared/src/waMessageFormat.ts` (baca berkas itu): `{selisih}` = `max(0, round(level - waspada))`, `{level_m}` satu desimal, kontak kosong jadi `-`, `{status}` label status, `{interval}` menit dibulatkan minimal 1.

- [ ] **Step 1: Tulis tes gagal** untuk setiap teks galat di atas, termasuk: `create` dengan tinggi 250 dan ambang 100/300/500 → `awas` berisi teks keselamatan dengan `500` dan `250` (dan `siaga` tidak salah); `edit` dengan tinggi 600 dan 100/300/500 → `{}`; `edit` dengan awas 600 tinggi 600 → teks keselamatan (Review Focus 1); `validateDigestHours([])` → `Pilih minimal satu jam laporan.` (Review Focus 5); `insertAtCursor('ab','{x}',1,1)` → `{text:'a{x}b', caret:4}`; `fillWaTemplate('{level_cm} cm, {selisih} cm, {level_m} m, {kontak_petugas}', ...278, waspada 100, petugas '')` → `'278 cm, 178 cm, 2.8 m, -'`.
- [ ] **Step 2: Jalankan** `npx vitest run src/lib/deviceForm.test.ts src/lib/notifyForm.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes. Expected: PASS.
- [ ] **Step 5: Commit** `feat: device form validation with sensor-height safety rule`.

### Task 4: Halaman Perangkat

**Files:**
- Rewrite: `src/pages/Devices.tsx`
- Test: `src/pages/Devices.test.tsx`

**Interfaces:**
- Consumes: Task 1, 2, 3; `useLiveData`; panggilan API dan Supabase yang sudah ada di berkas (`POST /api/device`, `DELETE /api/device/:id`, `.../permanent`, `PATCH .../restore`, `device_configs is_active=false`).

Isi persis spec bagian "Perangkat": subjudul `{a} aktif, {n} nonaktif. Ubah nama, lokasi, ambang, dan CCTV lewat Pengaturan.`, aksi `Tambah perangkat`, cari `Cari nama, lokasi, atau ID`, filter `Semua status/Aktif/Nonaktif`, kolom Perangkat/Status air/MAC/Data terakhir/Aksi, baris nonaktif, dialog `Tambah perangkat` (tinggi sensor wajib tanpa bawaan, ambang bawaan 100/300/500, interval bawaan 3600, tombol `Simpan perangkat`), dua konfirmasi. Status air: label status + `{level} cm`, atau `Data basi` bila `useDataFreshness(...).current` false. Daftar nonaktif dimuat dengan keadaan memuat/gagal sendiri.

- [ ] **Step 1: Tulis tes gagal** (mock `useLiveData`, `supabase`, `fetch`): baris `Sungai Cileungsi` dengan `Waspada · 278 cm`; ketik `xyz` di pencarian → `EmptyState` tanpa hasil dengan tombol `Reset pencarian & filter`; dialog Tambah, simpan kosong → galat `Tinggi sensor wajib diisi.` dan `fetch` tidak dipanggil; isi tinggi 250 + ambang bawaan → galat keselamatan, `fetch` tidak dipanggil.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan `npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild devices page`.

### Task 5: Pengaturan perangkat

**Files:**
- Rewrite: `src/pages/DeviceSettings.tsx`
- Create: `src/components/admin/ThresholdRail.tsx`
- Test: `src/pages/DeviceSettings.test.tsx`

**Interfaces:**
- Consumes: Task 1 sampai 3, `gaugeScaleMax` (rencana 2026-10-28 Task 2), `useWeatherBatch`/`findWeatherItem`, API yang sudah ada (`POST /api/device/:id/settings`, `PATCH .../weather`, `POST .../interval`, `POST /api/cctv/:id/snapshot`, RPC `update_device_cctv_config`).
- Produces: `ThresholdRail({ threshold: DeviceThreshold; scaleMax: number })` (bar zona + tanda dan label `Waspada {w}`, `Siaga {s}`, `Awas {a}`).

Isi persis spec bagian "Pengaturan perangkat": daftar bagian kiri (lengket >= 1280 px, baris gulir di bawahnya), empat kartu dengan tombol `Simpan data perangkat`, `Simpan pengaturan cuaca`, `Simpan pengaturan CCTV`, `Simpan interval`; keterangan `Gauge di dashboard memakai skala Awas + 20% ({n} cm)`; kotak `Lokasi terbaca` (desa, kecamatan, kabupaten dari prakiraan perangkat; saat kode diubah belum disimpan: `Simpan untuk memeriksa kode ini`); pratinjau snapshot dengan `image-orientation: none`, `Ambil snapshot sekarang` nonaktif bila IP kosong; slider 60 sampai 86400 langkah 60 dan chip interval. Validasi data perangkat memakai `validateDeviceForm(..., 'edit')`. ID tak dikenal/nonaktif → `EmptyState` `Perangkat {id} tidak ditemukan atau sudah nonaktif` dengan tautan `Kembali ke Perangkat`.

- [ ] **Step 1: Tulis tes gagal:** rute `/devices/node-999/settings` dengan `devices=[node-001]` → teks `Perangkat node-999 tidak ditemukan atau sudah nonaktif` dan tidak ada teks `Sungai Cileungsi` (Review Focus 3); ubah Awas jadi 700 dengan tinggi 600 lalu `Simpan data perangkat` → galat keselamatan, `fetch` tidak dipanggil (Review Focus 1); ubah kode ADM4 → `Simpan untuk memeriksa kode ini`.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild device settings page`.

### Task 6: Notifikasi WhatsApp

**Files:**
- Rewrite: `src/pages/DeviceNotifications.tsx`
- Create: `src/components/admin/WaBubble.tsx`
- Test: `src/pages/DeviceNotifications.test.tsx`

**Interfaces:**
- Consumes: Task 1 sampai 3, `fetchDeviceNotificationLogs`, `resolveWaTemplatesFromDeployment`, `WA_DEFAULT_*`, `PLACEHOLDERS`, API yang sudah ada (`POST /api/device/:id/settings`, `POST /api/notification/test`, `PATCH /api/deployment/template`).
- Produces: `WaBubble({ text: string; time: string })` (format `*tebal*`, `_miring_`, ```mono```, pre-wrap, warna gelembung WhatsApp terang/gelap).

Isi persis spec bagian "Notifikasi WhatsApp": empat tab `Kebijakan kirim`, `Template & kontak`, `Uji kirim`, `Riwayat kiriman`. Jam laporan = 24 chip `00.00` sampai `23.00` yang membaca/menulis `notify_digest_hours_local` (number[]) langsung, divalidasi `validateDigestHours`. Template: pemberitahuan `Template dan kontak berlaku untuk semua titik pantau di Desa Bojong Kulur, bukan hanya {nama}.`, chip placeholder memakai `insertAtCursor`, pratinjau `WaBubble` dari `fillWaTemplate` dengan data titik yang dibuka; textarea kosong → keterangan `Kosong = memakai template bawaan` dan pratinjau memakai template bawaan status itu; satu tombol `Simpan template & kontak`. Uji kirim dengan pemberitahuan peringatan dan tombol `Kirim pesan uji` (keadaan memuat). Riwayat kiriman: tabel Waktu/Status air/Saluran/Hasil dari `fetchDeviceNotificationLogs`, 10 per halaman, galat gateway sebagai `title`. ID tak dikenal → keadaan seperti Task 5.

- [ ] **Step 1: Tulis tes gagal:** klik chip `{selisih}` saat kursor di posisi 0 → teks textarea diawali `{selisih}`; kosongkan textarea → teks `Kosong = memakai template bawaan` dan pratinjau memuat `PERINGATAN DINI` (Review Focus 4); matikan semua chip jam lalu `Simpan kebijakan` → `Pilih minimal satu jam laporan.`; tab `Riwayat kiriman` menampilkan baris dari mock `fetchDeviceNotificationLogs` dengan label `Gagal`; `/devices/node-999/notifications` → keadaan tidak ditemukan.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi;** hapus kartu kuning kosong dan cabang `isSupabaseConfigured()`.
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild whatsapp notification page with send history`.

### Task 7: Peringatan dan Logs

**Files:**
- Rewrite: `src/pages/Alerts.tsx`, `src/pages/Logs.tsx`
- Create: `src/lib/logRows.ts`
- Test: `src/lib/logRows.test.ts`, `src/pages/Alerts.test.tsx`

**Interfaces:**
- Consumes: `buildAlertRows` dan pencari pembacaan terdekat (rencana 2026-10-28 Task 3), Task 1.
- Produces: `type LogRow = { id: string; at: string; deviceId: string; deviceName: string; status: StatusLevel; levelCm: number | null; source: 'sensor' | 'peringatan'; note: string }` dan `buildLogRows(histories, alerts, devices): LogRow[]` (urut terbaru dulu; baris peringatan memakai level pembacaan terdekat dalam 15 menit, `null` bila tidak ada), `oldestLoadedAt(rows: LogRow[]): string | null`.

Peringatan: filter titik/status, kolom Waktu, Status (label + `Siaga N`), Perubahan, Titik, `Tinggi air saat itu` (`-` bila null), 20 per halaman. Logs: aksi `Reset filter`, cari `Cari titik atau keterangan`, filter titik/status/sumber, popover rentang tanggal (Dari, Sampai, chip `Hari ini`, `7 hari`, `30 hari`, `Terapkan`, format Indonesia), kolom Waktu/Titik/Status/Level/Sumber/Keterangan (Keterangan disembunyikan di ponsel), 25 per halaman, keterangan `Data sebelum {tanggal} belum dimuat.` bila awal rentang lebih tua dari `oldestLoadedAt`.

- [ ] **Step 1: Tulis tes gagal:** `buildLogRows` memberi baris peringatan level dari pembacaan 5 menit sebelumnya (bukan `device.waterLevel`), dan `null` bila pembacaan terdekat 20 menit; `Alerts` menampilkan teks `Waspada` di kolom Status (bukan hanya titik warna) dan `-` untuk tinggi air yang tidak diketahui.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild alerts and logs pages`.

### Task 8: Manajemen admin

**Files:**
- Rewrite: `src/pages/AdminUsers.tsx`
- Test: `src/pages/AdminUsers.test.tsx`

**Interfaces:**
- Consumes: Task 1 dan 2, API yang sudah ada (`GET/POST /api/admins`, `PATCH/DELETE /api/admins/:id`).

Isi persis spec: aksi `Tambah admin`, kolom Nama/Email/Peran/Dibuat/Aksi, peran `Admin utama` (ikon perisai) untuk `is_default`, ikon hapus admin utama nonaktif dengan `title` dan `aria-label` `Admin utama tidak bisa dihapus` di tabel dan kartu ponsel, dialog dengan `PasswordInput` (min. 6; saat ubah keterangan kosongkan bila tidak diganti), tombol `Tambah admin` / `Simpan perubahan`, konfirmasi `Hapus admin ini?` yang menyebut email.

- [ ] **Step 1: Tulis tes gagal:** baris admin `is_default` punya tombol hapus `disabled` bernama `Admin utama tidak bisa dihapus`; simpan dialog Tambah dengan kata sandi 5 karakter → galat `Kata sandi minimal 6 karakter.` dan `fetch` POST tidak dipanggil.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild admin users page`.

### Task 9: Kejadian banjir dan Kelola wilayah

**Files:**
- Rewrite: `src/pages/KejadianBanjir.tsx`, `src/pages/KelolaWilayah.tsx`
- Test: `src/pages/KejadianBanjir.test.tsx`, `src/pages/KelolaWilayah.test.tsx`

**Interfaces:**
- Consumes: Task 1 dan 2, `DatePicker`, Supabase `banjir_events`, `warga_terdampak`, `wilayah_dusun`, `wilayah_rw`, `wilayah_rt`, API yang sudah ada.

Kejadian: aksi `Catat kejadian`, kolom Kejadian/Mulai/Selesai (`Berlangsung`)/`Warga tercatat`/Aksi; jumlah warga lewat satu query baca baru ke `warga_terdampak` (`select('event_id')` lalu dihitung per kejadian di klien, atau `count` per kejadian, pilih yang satu kali panggil); tautan jumlah ke `/banjir/warga?event={id}`. Dialog `Simpan kejadian`, konfirmasi hapus. Kosong: `Belum ada kejadian banjir yang tercatat` + `Catat kejadian pertama`.
Wilayah: tab dengan jumlah, pilihan induk **state terpisah per tab**, tombol tambah nonaktif tanpa induk, kolom Nama/`Jumlah RW` atau `Jumlah RT`/Aksi (tanpa Warga tercatat), dialog satu field berlabel (`Nama dusun`, `Nama RW`, `Nama RT`), keadaan memuat saat daftar diambil.

- [ ] **Step 1: Tulis tes gagal:** Kejadian menampilkan `3 warga` untuk kejadian dengan 3 baris mock `warga_terdampak`; Wilayah: memilih dusun di tab RW tidak mengubah pilihan dusun di tab RT; saat Supabase belum menjawab tampil baris kerangka, bukan `Belum ada data dusun`.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild flood events and region pages`.

### Task 10: Warga terdampak

**Files:**
- Rewrite: `src/pages/WargaTerdampak.tsx`
- Test: `src/pages/WargaTerdampak.test.tsx`

**Interfaces:**
- Consumes: Task 1 dan 2, `Combobox` (dengan `onAddNew`), `DatePicker`, `hitungUmur`, `STATUS_SAAT_INI_LABEL`, `exportWargaToExcel`, `exportWargaToPdf`, Supabase dan API yang sudah ada.

Isi persis spec bagian "Warga terdampak": pilihan kejadian dan `Tambah warga` di top bar (baca `?event=` dari URL, bawaan kejadian berlangsung terbaru), 4 statistik (Total warga ditonjolkan), cari `Cari NIK atau nama`, `FilterPopover` Dusun/RW/RT bertingkat + Status dengan jumlah filter aktif, `Excel`, `PDF`, `Menampilkan {a}-{b} dari {n} warga`, kolom Nama/NIK/Umur/Alamat/Status/Aksi, 10 per halaman, dialog lebar `Simpan data warga` dengan galat field (`Nama lengkap wajib diisi.`, `NIK harus 16 digit angka.`, `Tanggal lahir wajib diisi.`, `Dusun, RW, dan RT wajib dipilih.`). Belum ada kejadian: `EmptyState` dengan tautan `Catat kejadian banjir` ke `/banjir/kejadian`; selama kejadian dimuat: `LoadingRows`.

- [ ] **Step 1: Tulis tes gagal:** NIK 15 digit → `NIK harus 16 digit angka.`; filter Status `Mengungsi` dari halaman 2 → halaman kembali ke 1 dan teks `Menampilkan 1-` (Review Focus 2); kejadian kosong → tautan `Catat kejadian banjir` ke `/banjir/kejadian`; saat kejadian belum selesai dimuat tidak ada teks `Belum ada kejadian`.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild affected residents page`.

### Task 11: Masuk, Lupa sandi, Reset sandi

**Files:**
- Create: `src/components/admin/AuthLayout.tsx`
- Rewrite: `src/pages/Login.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`
- Test: `src/pages/auth.test.tsx`

**Interfaces:**
- Consumes: `MonitorBackdrop`, `TurnstileField`, `useAuth().login`, `formatAuthError`, Supabase auth yang sudah ada.
- Produces: `AuthLayout({ children })` (latar penuh, teks pengantar kiri >= 1024 px, kartu kaca kanan).

Isi persis spec bagian "Masuk, Lupa sandi, Reset sandi". Galat masuk tampil di bawah field kata sandi (tetap boleh toast). Reset: setelah 8 detik tanpa event `PASSWORD_RECOVERY` atau sesi, tampil `Tautan reset tidak valid atau sudah kedaluwarsa.` dan tombol `Minta tautan baru` ke `/forgot-password`; galat `Kata sandi tidak sama.` di field kedua.

- [ ] **Step 1: Tulis tes gagal** (fake timers): Reset tanpa sesi setelah 8000 ms menampilkan `Tautan reset tidak valid atau sudah kedaluwarsa.` dan tautan ke `/forgot-password`; Login dengan `login` yang menolak → teks galat di bawah field kata sandi; tombol `Masuk` `disabled` sebelum Turnstile memberi token.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes dan build. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild login and password pages`.

### Task 12: Bersih-bersih dan verifikasi akhir

**Files:** hapus komponen yang tidak lagi dipakai (cek dengan `rg`), mis. `ui/status-pill.tsx` bila semua pemakainya pindah ke `StatusLabel`; tidak ada perubahan lain kecuali perbaikan temuan.

- [ ] **Step 1:** `rg "isSupabaseConfigured\(\)" src/pages` hanya tersisa di tempat yang memang perlu; `rg "—" src/pages src/components/admin` kosong untuk teks baru.
- [ ] **Step 2:** `npx vitest run`, `npm run lint`, `npm run build`. Expected: semua lulus.
- [ ] **Step 3:** `npm run dev`; untuk setiap halaman di Task 4 sampai 11 klik setiap kontrol (cari, filter, popover, pagination, tab, chip, slider, sakelar; setiap dialog: buka, simpan kosong, simpan valid, Batal, Esc, klik di luar) dan lihat keadaan memuat/kosong/gagal/tanpa hasil, di 1440x900, 1100, 900, 375 px, terang dan gelap. Catat tiap kontrol dan hasilnya.
- [ ] **Step 4:** di 375 px `document.documentElement.scrollWidth === clientWidth` untuk setiap halaman; konsol tanpa galat.
- [ ] **Step 5:** Tulis laporan PASS/FAIL Delivery Gate antislop (core + UI + layout mobile + copywriting) dengan bukti Step 1 sampai 4 ke deskripsi PR. Commit perbaikan bila ada: `fix: address delivery gate findings on admin pages`.
