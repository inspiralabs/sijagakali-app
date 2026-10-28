# Dashboard Redesign (Publik + Kerangka & Dashboard Admin) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bangun ulang `/public` dengan gauge papan duga, empat popup, strip kondisi alat, tata letak satu layar/responsif, lalu kerangka admin baru dan `/dashboard` admin yang memakai komponen yang sama.

**Architecture:** Logika murni (skala gauge, kalimat status, perubahan 1 jam, kualitas sinyal, baris peringatan, alarm) dipisah ke modul `.ts` yang diuji Vitest. Komponen tampilan bersama hidup di `src/components/monitor/`; halaman publik dan admin hanya menyusun komponen itu. Kerangka admin baru membaca satu daftar menu (`adminNav.ts`).

**Tech Stack:** React 18 + TypeScript, Vite, Tailwind, shadcn/ui (Radix Dialog/AlertDialog/Popover/Switch/Slider), Vitest + @testing-library/react (jsdom). Tidak ada dependensi baru.

**Spec:** `docs/superpowers/specs/2026-10-26-public-dashboard-redesign-design.md` dan `docs/superpowers/specs/2026-10-28-admin-shell-dashboard-design.md`. Mockup acuan: `docs/superpowers/specs/assets/2026-10-26-public-dashboard-mockup.html` dan `assets/2026-10-28-admin-dashboard-mockup.html` (buka di browser; angka di mockup contoh, bukan data).

## Global Constraints

- Tidak ada karakter em dash (`—`) maupun en dash di teks UI baru; pakai koma, titik, titik dua, atau kurung.
- Tidak ada emoji di UI. Ikon = SVG inline atau `lucide-react` yang sudah terpasang.
- Font tetap Plus Jakarta Sans (`tailwind.config.ts` `fontFamily.sans`).
- Warna status dari `STATUS_CONFIG` (`#1D9E75`, `#BA7517`, `#D85A30`, `#A32D2D`), basi `STALE_HEX` `#8A939B`. Teks kecil berwarna status pakai varian gelap: terang Waspada `#8A5410`, Siaga `#A8401B`, Bahaya `#A32D2D`, Normal `#157A5A`; gelap Normal `#4FD1A5`, Waspada `#E6A54A`, Siaga `#F08A62`, Bahaya `#F07A7A`.
- Satu-satunya efek kaca (backdrop blur) = bingkai utama. Kartu di dalamnya solid.
- Light dan dark lengkap di semua komponen baru; warna lewat token CSS di `src/index.css`, bukan hex tertanam (kecuali warna status di SVG).
- Satu layar tanpa scroll hanya bila `(min-width:1280px) and (min-height:700px)`; selain itu halaman menggulir. Tidak ada overflow horizontal di 375 px. Target sentuh >= 44 px (pilihan segmen >= 40 px tinggi).
- Animasi berulang hanya: gelombang air (berhenti saat basi dan pada `prefers-reduced-motion`) dan titik merah di popup alarm (berhenti pada `prefers-reduced-motion`).
- Semua popup: Esc, tombol ×, klik di luar menutup; fokus awal di tombol tutup; fokus kembali ke pemicu.
- Tidak ada perubahan database, firmware, atau API.
- Teks UI persis seperti di spec bila spec menuliskannya (dikutip di task).

## Review Focus

1. Perangkat belum pernah mengirim data (`lastSeen === ''`, riwayat kosong): hero menulis "Belum ada data dari sensor", gauge tanpa angka, grafik menampilkan keterangan kosong, tidak ada `NaN`. Uji di Task 8.
2. Level di atas skala gauge (mis. 700 cm, skala 600): penanda berhenti di ujung cincin, angka tetap 700, kalimat "200 cm di atas ambang Awas." Uji di Task 2 dan Task 5.
3. Ambang tidak masuk akal (Awas 0 atau kosong): skala tetap >= 100 cm, tidak membagi nol. Uji di Task 2.
4. Peringatan untuk `deviceId` yang tidak ada di `devices` (perangkat sudah dihapus): baris tampil dengan id perangkat sebagai nama, tanpa galat. Uji di Task 3.
5. Prakiraan cuaca gagal atau `forecast === null`: blok cuaca menulis "Prakiraan cuaca belum tersedia" dan tidak bisa diklik; popup cuaca tidak bisa dibuka. Uji di Task 8.

---

### Task 1: Data telemetri jujur (null, bukan 0) dan sumber peringatan

**Files:**
- Modify: `src/lib/types.ts` (Device, AlertEvent)
- Modify: `src/lib/sijagakali/fetchDashboard.ts:71-131` (`mapRowToDevice` jadi `export`), `:221-250` (`fetchAlertHistory`)
- Modify: `src/lib/liveDataContext.tsx:200-220` (merge realtime)
- Modify: `src/lib/alerts.ts` (`buildAlert` set `source`)
- Modify: `src/pages/DeviceSettings.tsx:64` (tetap tampil 15 sebagai nilai awal form bila null)
- Test: `src/lib/sijagakali/fetchDashboard.test.ts`

**Interfaces:**
- Produces: `Device.battery: number | null`, `Device.rssi: number | null`, `Device.snapshotIntervalMin: number | null`; `AlertEvent.source?: 'whatsapp' | 'live'`; `export function mapRowToDevice(...)` (signature lama, hanya diekspor).

- [ ] **Step 1: Tulis tes gagal** di `fetchDashboard.test.ts`: `mapRowToDevice` dengan reading tanpa `battery_pct`/`rssi` dan config tanpa `snapshot_interval_min` menghasilkan `battery === null`, `rssi === null`, `snapshotIntervalMin === null`; dengan `battery_pct: 86, rssi: -67, snapshot_interval_min: 30` menghasilkan nilai itu. Tes kedua: hasil `fetchAlertHistory` (mock client Supabase yang mengembalikan satu baris `water_status: 'waspada'`) memiliki `source === 'whatsapp'`.
- [ ] **Step 2: Jalankan** `npx vitest run src/lib/sijagakali/fetchDashboard.test.ts`. Expected: FAIL (`mapRowToDevice` tidak diekspor / nilai 0 / 15).
- [ ] **Step 3: Implementasi.** Ganti `?? 0` dan `?? 15` dengan `?? null`; ekspor `mapRowToDevice`; `fetchAlertHistory` set `source: 'whatsapp'`; `buildAlert` set `source: 'live'`. Di `liveDataContext` realtime merge: `battery: row.battery_pct ?? null`, `rssi: row.rssi ?? null` (baca terbaru menang, null tetap null). `DeviceSettings` memakai `device.snapshotIntervalMin ?? 15` hanya untuk nilai awal form.
- [ ] **Step 4: Jalankan** `npx vitest run` lalu `npx tsc --noEmit -p tsconfig.app.json`. Expected: semua PASS, tanpa galat tipe (perbaiki pemakai `battery`/`rssi` lain bila ada).
- [ ] **Step 5: Commit** `fix: keep missing battery, rssi and snapshot interval as null`.

### Task 2: Logika murni monitor

**Files:**
- Create: `src/lib/monitor.ts`
- Test: `src/lib/monitor.test.ts`

**Interfaces:**
- Consumes: `Device`, `DeviceThreshold`, `StatusLevel`, `WaterReading`, `getStatusFromLevel` dari `src/lib/types.ts`.
- Produces:
  - `gaugeScaleMax(t: DeviceThreshold): number` = `Math.ceil(t.awas * 1.2 / 10) * 10`, minimal 100.
  - `nextThreshold(level: number, t: DeviceThreshold): { label: 'Waspada' | 'Siaga' | 'Awas'; remainingCm: number } | { aboveAwasCm: number }`
  - `statusSentence(d: Pick<Device,'status'|'location'|'waterLevel'|'threshold'>): string`
  - `changeLastHour(history: WaterReading[], now: number): number | null`
  - `rssiQuality(dbm: number | null): { label: 'Sangat baik' | 'Baik' | 'Lemah' | 'Buruk'; bars: 1|2|3|4 } | null`
  - `batteryTone(pct: number | null): 'normal' | 'waspada' | 'bahaya' | null`
  - `severity(s: StatusLevel): number` (normal 0 … bahaya 3)
  - `pickDefaultDevice(devices: Device[]): Device | undefined` (paling parah, seri → urutan asli)

- [ ] **Step 1: Tulis tes gagal** dengan nilai spec:
  - `gaugeScaleMax({waspada:100,siaga:300,awas:500}) === 600`; `gaugeScaleMax({waspada:0,siaga:0,awas:0}) === 100`.
  - `nextThreshold(278, T)` → `{label:'Siaga', remainingCm:22}`; `nextThreshold(62,T)` → `{label:'Waspada', remainingCm:38}`; `nextThreshold(700,T)` → `{aboveAwasCm:200}`.
  - `statusSentence({status:'waspada',location:'Jembatan PT Wika',waterLevel:278,threshold:T}) === 'Siaga 3, Jembatan PT Wika. 22 cm lagi sebelum level Siaga.'`; untuk 520 bahaya `=== 'Siaga 1, Jembatan PT Wika. 20 cm di atas ambang Awas.'`
  - `changeLastHour`: riwayat `[{t-90m,250},{t-61m,266},{t-5m,278}]` → `12` (pembacaan terakhir pada atau sebelum 60 menit lalu = 266); riwayat hanya `[{t-30m,270},{t,278}]` → `null`; riwayat kosong → `null`.
  - `rssiQuality(-60)` → `{label:'Sangat baik',bars:4}`; `-67` → `Baik/3`; `-75` → `Lemah/2`; `-81` → `Buruk/1`; `null` → `null`.
  - `batteryTone(50)`→`'normal'`, `20`→`'waspada'`, `19`→`'bahaya'`, `null`→`null`.
  - `pickDefaultDevice` dengan status `[waspada, bahaya, bahaya]` → perangkat indeks 1.
- [ ] **Step 2: Jalankan** `npx vitest run src/lib/monitor.test.ts`. Expected: FAIL (modul belum ada).
- [ ] **Step 3: Implementasi** di `src/lib/monitor.ts`. `statusSentence` memakai `STATUS_CONFIG[status].siagaLabel`.
- [ ] **Step 4: Jalankan** tes yang sama. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add pure monitor helpers for gauge, status and telemetry`.

### Task 3: Baris peringatan dan aturan alarm

**Files:**
- Create: `src/lib/alertRows.ts`, `src/lib/dangerAlarm.ts`
- Test: `src/lib/alertRows.test.ts`, `src/lib/dangerAlarm.test.ts`

**Interfaces:**
- Consumes: `AlertEvent`, `Device`, `WaterReading`, `STATUS_CONFIG`; `severity` dari Task 2.
- Produces:
  - `type AlertRow = { id: string; status: StatusLevel; direction: 'up' | 'down'; title: string; subtitle: string; time: string }`
  - `buildAlertRows(alerts: AlertEvent[], histories: Record<string, WaterReading[]>, devices: Device[], limit: number): AlertRow[]`
  - `type AlarmState = { inBahaya: Set<string>; dismissed: Set<string> }`
  - `nextAlarmState(prev: AlarmState, devices: Device[], isCurrent: (d: Device) => boolean): { state: AlarmState; show: Device[] }`

- [ ] **Step 1: Tulis tes gagal `alertRows`:**
  - `direction`: bandingkan dengan peringatan lebih lama untuk perangkat yang sama; `severity` naik → `'up'`, turun → `'down'`; tanpa pembanding → `'down'` bila `normal`, selain itu `'up'`.
  - `title`: up → `Naik ke {Waspada|Siaga|Bahaya}`; down ke normal → `Kembali Normal`; down lain → `Turun ke {label}`.
  - `subtitle`: `` `${siagaLabel} · WA terkirim · ${cm} cm` `` bila `source==='whatsapp'`, tanpa bagian "WA terkirim" bila `'live'`; `cm` = pembacaan riwayat terdekat pada atau sebelum `timestamp` dalam 15 menit; bila tidak ada, bagian cm dihapus (mis. `'Siaga 3 · WA terkirim'`).
  - `time`: `HH.mm` bila hari ini (WIB), selain itu `d MMM` (mis. `24 Okt`).
  - Peringatan dengan `deviceId` yang tidak ada di `devices` tetap menghasilkan baris (Review Focus 4).
  - Tidak ada `—` di `title`/`subtitle`.
- [ ] **Step 2: Tulis tes gagal `dangerAlarm`:** perangkat masuk Bahaya → `show` berisi perangkat itu; setelah ditandai di `dismissed`, tetap Bahaya → tidak tampil; keluar dari Bahaya lalu masuk lagi → tampil lagi (dismissed dihapus saat keluar); Bahaya tetapi `isCurrent` false → tidak tampil.
- [ ] **Step 3: Jalankan** `npx vitest run src/lib/alertRows.test.ts src/lib/dangerAlarm.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implementasi** kedua modul.
- [ ] **Step 5: Jalankan** tes yang sama. Expected: PASS.
- [ ] **Step 6: Commit** `feat: derive alert rows and danger alarm rules`.

### Task 4: Fondasi visual (token, latar, bingkai, breakpoint)

**Files:**
- Modify: `src/index.css` (token baru di `:root` dan `.dark`)
- Modify: `tailwind.config.ts` (screen `desk`)
- Create: `src/components/monitor/MonitorFrame.tsx`

**Interfaces:**
- Produces: token CSS `--sky`, `--glass`, `--glass-line`, `--bowl`, `--bowl-line`, `--tick-off`, `--t-normal`, `--t-waspada`, `--t-siaga`, `--t-bahaya`, `--t-stale` (nilai terang/gelap dari mockup publik); Tailwind screen `desk: { raw: '(min-width: 1280px) and (min-height: 700px)' }`; komponen `MonitorBackdrop({children})` (latar gradient penuh) dan `MonitorFrame({className, children})` (bingkai kaca: radius 24/20 px di ponsel, blur 22 px, bayangan `0 30px 80px rgba(0,0,0,.14)`).

- [ ] **Step 1: Tambahkan token dan screen.** Nilai persis dari `<style>` mockup publik (`:root` dan `.dark`).
- [ ] **Step 2: Implementasi** `MonitorFrame.tsx`.
- [ ] **Step 3: Verifikasi** `npm run build`. Expected: build sukses, kelas `desk:` dikenali (cek dengan satu kelas `desk:h-screen` di `MonitorFrame`).
- [ ] **Step 4: Commit** `feat: add monitor theme tokens, backdrop and frame`.

### Task 5: Gauge papan duga dan grafik level

**Files:**
- Create: `src/components/monitor/StatusGauge.tsx`, `src/components/monitor/LevelChart.tsx`
- Test: `src/components/monitor/StatusGauge.test.tsx`, `src/components/monitor/LevelChart.test.tsx`

**Interfaces:**
- Consumes: `gaugeScaleMax`, `getStatusFromLevel` (Task 2), token Task 4.
- Produces:
  - `StatusGauge({ level: number | null; threshold: DeviceThreshold; stale: boolean; compact: boolean })`. `compact` = label angka saja + legenda `Ambang: Waspada {w}, Siaga {s}, Awas {a} cm`. Label bawah: `tinggi muka air saat ini` / `pembacaan terakhir, belum diperbarui`. `level === null` → tanpa angka dan tanpa air.
  - `LevelChart({ readings: WaterReading[]; threshold: DeviceThreshold; stale: boolean; className?: string; hours: number })`: SVG yang mengukur kotaknya dengan `ResizeObserver`, garis putus-putus 3 ambang, area + garis warna status terakhir (atau basi), titik di nilai terakhir, label sumbu waktu. Kosong → teks `Belum ada data tinggi air untuk rentang ini.`

Geometri gauge mengikuti fungsi `gauge()` di mockup publik (viewBox `-70 85 740 345`, R1 250, R2 222, mangkuk r 125, tick tiap skala/80, tick mayor tiap skala/10); salin geometrinya, jangan rancang ulang.

- [ ] **Step 1: Tulis tes gagal:**
  - `StatusGauge` level 278, T standar, `compact=false` → teks `278`, `Waspada 100`, `Siaga 300`, `Awas 500`, `tinggi muka air saat ini`; `role="img"` dengan `aria-label` `Tinggi air 278 cm`.
  - `compact=true` → legenda `Ambang: Waspada 100, Siaga 300, Awas 500 cm`.
  - Level 700 (> skala 600) → teks `700`, tanpa galat (Review Focus 2).
  - `stale=true` → `pembacaan terakhir, belum diperbarui`; elemen gelombang tidak punya kelas animasi.
  - `level=null` → tidak ada teks angka.
  - `LevelChart` readings kosong → `Belum ada data tinggi air untuk rentang ini.`
- [ ] **Step 2: Jalankan** `npx vitest run src/components/monitor`. Expected: FAIL.
- [ ] **Step 3: Implementasi** kedua komponen. Animasi gelombang: kelas `animate-[flow_6s_linear_infinite]` + `motion-reduce:animate-none` (keyframes `flow` di `tailwind.config.ts`).
- [ ] **Step 4: Jalankan** tes. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add staff-gauge status gauge and level chart`.

### Task 6: Popup CCTV, cuaca, tren

**Files:**
- Create: `src/components/monitor/CctvDialog.tsx`, `WeatherDialog.tsx`, `TrendDialog.tsx`
- Test: `src/components/monitor/dialogs.test.tsx`

**Interfaces:**
- Consumes: `Dialog` shadcn, `HlsPlayer`, `getSignedUrl`, `WeatherBatchItem`, `LevelChart`, `StatusGauge` tidak dipakai di sini.
- Produces:
  - `CctvDialog({ device: Device; open: boolean; onOpenChange(v:boolean): void; initialMode: 'snapshot' | 'live' })`
  - `WeatherDialog({ item: WeatherBatchItem; open; onOpenChange })`
  - `TrendDialog({ device: Device; readings: WaterReading[]; open; onOpenChange })`

Isi persis dari spec bagian "Popup (empat)" dan "Popup di ponsel":
- CCTV: judul `CCTV {nama}`, lokasi, segmen Snapshot/Live; gambar `object-contain` latar hitam dengan `image-orientation: none`, stempel `Diambil {tanggal jam} WIB`; fakta `Tinggi air saat foto diambil` (pembacaan terdekat ke waktu foto), `Status`, `Tinggi air sekarang`, `Snapshot berikutnya` (baris disembunyikan bila `snapshotIntervalMin` null atau 0); catatan `Gambar ini foto dari perangkat, bukan video. Pilih Live untuk siaran langsung bila jaringan memungkinkan.` Tema mengikuti halaman (bukan gelap tetap).
- Cuaca: judul `Prakiraan cuaca, {desa}`, `Kec. {kecamatan}, {kotkab}. Diperbarui {jam} WIB`; tab per `forecast.days[].label`; kartu per jam (pertama `Sekarang`, garis tepi 2 px primer), suhu, kondisi, `Lembap {n}%`, `Angin {n} km/j`; atribusi `Sumber: BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)`. Ikon cuaca SVG (bukan `WEATHER_ICONS` emoji).
- Tren: judul `Tinggi air {nama}`, `Garis putus-putus = ambang Waspada {w}, Siaga {s}, Awas {a} cm`; segmen `6 jam` / `24 jam` (awal) / `3 hari`; rentang yang tidak tercakup riwayat (pembacaan tertua lebih baru dari awal rentang) `disabled` dengan `title="Data belum mencakup rentang ini"`; grafik digambar saat dibuka; tiga kotak `Sekarang` (cm + status), `Tertinggi`, `Terendah` (cm + waktu).
- Ponsel (< 700 px): kartu di tengah, `mx-3`, `max-h-[calc(100dvh-24px)]`, tinggi mengikuti isi, isi menggulir; segmen berpindah ke baris sendiri selebar kartu; kartu cuaca per jam scroll horizontal dengan snap.

- [ ] **Step 1: Tulis tes gagal:** `CctvDialog` dengan `snapshotIntervalMin: null` tidak memuat teks `Snapshot berikutnya`; dengan 15 memuat `15 menit`. `TrendDialog` dengan riwayat 20 jam → tombol `3 hari` disabled, `24 jam` `aria-pressed="true"`. Fokus awal ada di tombol bernama `Tutup`.
- [ ] **Step 2: Jalankan** `npx vitest run src/components/monitor/dialogs.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implementasi** ketiga dialog.
- [ ] **Step 4: Jalankan** tes. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add cctv, weather and trend dialogs`.

### Task 7: Popup alarm bahaya

**Files:**
- Create: `src/components/monitor/DangerAlarmDialog.tsx`
- Test: `src/components/monitor/DangerAlarmDialog.test.tsx`

**Interfaces:**
- Consumes: `nextAlarmState` (Task 3), `isDataCurrent`, `changeLastHour`, `useSiren`, `useLiveData`, `AlertDialog` shadcn.
- Produces: `DangerAlarmDialog({ onShowCctv(device: Device): void })` dipasang sekali per halaman. Mempertahankan notifikasi browser dari `DangerAlarm` lama (judul dan isi tanpa emoji dan tanpa em dash: `BAHAYA, SiJagaKali` / `{nama} ({lokasi}): level air {n} cm melewati ambang Awas.`).

Isi: garis merah 8 px di atas; titik merah berdenyut + `Bahaya (Siaga 1)`; judul `{nama} melewati ambang Awas`; `{lokasi}, {tanggal jam} WIB`; angka besar `{n} cm`; `{X} cm di atas ambang Awas {A} cm, naik {Y} cm dalam 1 jam.` (bagian "naik …" dihapus bila `changeLastHour` null); tombol `Matikan sirine` (utama, `setMuted(true)`, berubah jadi `Sirine dimatikan`), `Lihat CCTV`, `Tutup` (fokus awal); catatan `Muncul lagi bila titik ini atau titik lain kembali masuk Bahaya.` Ponsel: kartu di tengah `mx-3`, tombol berbagi lebar tinggi >= 48 px.

- [ ] **Step 1: Tulis tes gagal** dengan `useLiveData` di-mock: satu perangkat Bahaya data terkini → dialog tampil dengan `520 cm` dan `20 cm di atas ambang Awas 500 cm`; klik `Matikan sirine` memanggil `setMuted(true)`; perangkat Bahaya tetapi basi → dialog tidak tampil.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan** tes. Expected: PASS.
- [ ] **Step 5: Commit** `feat: replace danger banner with danger alarm dialog`.

### Task 8: Halaman publik

**Files:**
- Create: `src/components/monitor/HeroSummary.tsx`, `CctvCard.tsx`, `AlertList.tsx`, `DeviceStrip.tsx`, `DevicePicker.tsx`
- Modify: `src/components/WaChannelBanner.tsx` (ekspor `WA_CHANNEL_URL`; varian `compact` untuk kolom kanan)
- Rewrite: `src/pages/PublicDashboard.tsx`
- Test: `src/pages/PublicDashboard.test.tsx`

**Interfaces:**
- Consumes: semua dari Task 2 sampai 7; `useLiveData`, `useWeatherBatch`, `findWeatherItem`, `useTheme`, `useSiren`, `useDataFreshness`, `AppBrandLogo`.
- Produces (dipakai Task 10):
  - `HeroSummary({ device; freshness: {current:boolean;label:string}; weather?: WeatherBatchItem | null; weatherLoading: boolean; onOpenWeather(): void; history: WaterReading[]; children?: ReactNode })` (`children` = slot tombol cepat admin)
  - `CctvCard({ device; onEnlarge(mode): void; className? })` (gambar `object-cover` dengan `image-orientation: none`, sama seperti `CctvDialog`, karena snapshot node-001 membawa tag EXIF yang memutar gambar 90°)
  - `AlertList({ rows: AlertRow[]; title: string; action?: ReactNode })`
  - `DeviceStrip({ device; variant: 'public' })`
  - `DevicePicker({ devices; value: string; onChange(id) })` (tampil hanya bila > 1 perangkat)

Isi dan aturan persis dari spec publik: header (logo, `SiJagaKali`, `Peringatan dini banjir, Desa Bojong Kulur`, strip kondisi alat, `Data terakhir` + waktu, mute sirine, tema), hero tiga kolom, banner WA kompak di atas CCTV (teks asli: `Ikuti Saluran WhatsApp SiJagaKali – Desa Bojongkulur` dipertahankan apa adanya karena teks pemilik, deskripsi `Dapatkan kabar ketinggian air dan peringatan banjir terbaru langsung di WhatsApp Anda.`, tombol `Ikuti saluran ↗`), baris bawah grafik 24 jam (`Tinggi air 24 jam terakhir`, tautan `Buka grafik lengkap`) + `Peringatan terbaru` 5 baris, footer `© {tahun} SiJagaKali` / `Powered by InspiraLabs` (tautan `https://inspiralabs.id`). Strip kondisi alat publik: item null tidak tampil, semua null → strip tidak dirender. Kondisi kosong/memuat/galat/basi/tanpa titik dengan teks dari spec bagian "Kondisi tampilan". Tata letak `desk:` satu layar, 700 sampai 1279 dua kolom, < 700 satu kolom dengan urutan dari spec.

- [ ] **Step 1: Tulis tes gagal** (mock `useLiveData`, `useWeatherBatch`):
  - Satu perangkat 278 cm Waspada → teks `Sungai Cileungsi sedang`, `Waspada`, `Siaga 3, Jembatan PT Wika. 22 cm lagi sebelum level Siaga.`
  - `battery: null, rssi: -67` → strip memuat `Sinyal baik`, tidak memuat `%`.
  - `battery: null, rssi: null` → strip tidak dirender.
  - `devices: []` → `Belum ada titik pantau aktif. Data akan tampil setelah perangkat dikonfigurasi.`
  - `lastSeen: ''` → `Belum ada data dari sensor`, tanpa teks `NaN` (Review Focus 1).
  - Cuaca `forecast: null` → `Prakiraan cuaca belum tersedia` dan tidak ada tombol `Lihat prakiraan per jam` (Review Focus 5).
  - Dua perangkat → pemilih titik tampil dengan perangkat Bahaya terpilih.
- [ ] **Step 2: Jalankan** `npx vitest run src/pages/PublicDashboard.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implementasi** komponen dan halaman. `SummaryCards`, `DeviceCard`, `CctvPanel`, `WaterChart`, `AlertLog` tidak lagi diimpor halaman publik (tetap ada untuk admin sampai Task 10).
- [ ] **Step 4: Jalankan** `npx vitest run` dan `npm run build`. Expected: PASS, build sukses.
- [ ] **Step 5: Cek visual** `npm run dev`, buka `/public` di 1440x900, 1366x768, 900 px, 375 px, terang dan gelap; bandingkan dengan mockup publik. Tidak ada scroll halaman di 1440x900; tidak ada overflow horizontal di 375 px.
- [ ] **Step 6: Commit** `feat: rebuild public dashboard around staff gauge`.

### Task 9: Kerangka admin

**Files:**
- Create: `src/lib/adminNav.ts`, `src/components/admin/AdminSidebar.tsx`, `AdminBottomNav.tsx`, `AdminTopBar.tsx`, `SirenPopover.tsx`
- Rewrite: `src/components/AppLayout.tsx`
- Delete: `src/components/AppSidebar.tsx`, `TopBar.tsx`, `MobileNav.tsx`, `DangerAlarm.tsx` (setelah tidak ada pemakai)
- Test: `src/lib/adminNav.test.ts`, `src/components/admin/SirenPopover.test.tsx`

**Interfaces:**
- Consumes: `MonitorBackdrop`, `MonitorFrame` (Task 4), `DangerAlarmDialog` (Task 7), `useSiren` (`SIREN_DURATION_MIN` 2, `SIREN_DURATION_MAX` 30), `useAuth().logout`, `useTheme`.
- Produces:
  - `ADMIN_NAV: { group: string; items: { label: string; to: string; icon: LucideIcon }[] }[]` (grup dan urutan persis tabel spec admin)
  - `activeNavItem(pathname: string): string | null` (`/devices/node-001/settings` → `/devices`)
  - `topBarTitle(pathname: string): string | null` (hanya `/dashboard` → `'Dashboard'`; rute lain `null` sampai dirancang ulang)
  - `AppLayout({ children, subtitle? })` (props lama tetap kompatibel)

Perilaku persis spec admin bagian "Kerangka": sidebar solid >= 1024 px (232 px, sticky, `Keluar` di dasar); < 1024 px nav bawah `Dashboard`, `Perangkat`, `Peringatan`, `Warga`, `Menu` (dialog berisi `ADMIN_NAV` lengkap + `Keluar`), ruang bawah konten setinggi nav + `env(safe-area-inset-bottom)`; top bar dalam bingkai: judul dari `topBarTitle`, `Data terakhir`, tombol `Sirine dan suara`, tombol cepat bisukan sirine dan bunyi notifikasi (disembunyikan < 700 px), tema. Popover: `Sirine di browser ini` (keterangan `Berbunyi saat titik masuk Siaga atau Bahaya`) → `setEnabled`; `Durasi bunyi` slider 2 sampai 30 detik → `setDuration`; `Bisukan sirine di perangkat ini` → `setMuted`; `Bunyi notifikasi` → `setNotifMuted(!v)`. Keluar: `logout()` lalu ke `/public`.

- [ ] **Step 1: Tulis tes gagal** `adminNav`: urutan label grup `['Pantau','Perangkat','Data bencana','Akun']`; `activeNavItem('/devices/node-001/settings') === '/devices'`; `activeNavItem('/banjir/warga') === '/banjir/warga'`; `topBarTitle('/dashboard') === 'Dashboard'`; `topBarTitle('/admin/users') === null`. `SirenPopover`: klik sakelar `Sirine di browser ini` memanggil `setEnabled(false)`; Esc menutup popover dan fokus kembali ke tombol `Sirine dan suara`.
- [ ] **Step 2: Jalankan** `npx vitest run src/lib/adminNav.test.ts src/components/admin`. Expected: FAIL.
- [ ] **Step 3: Implementasi** dan ganti `AppLayout`; hapus berkas lama yang tak terpakai.
- [ ] **Step 4: Jalankan** `npx vitest run`, `npm run lint`, `npm run build`. Expected: PASS.
- [ ] **Step 5: Cek visual** semua rute admin (`/dashboard`, `/devices`, `/devices/:id/settings`, `/devices/:id/notifications`, `/alerts`, `/logs`, `/admin/users`, `/banjir/kejadian`, `/banjir/warga`, `/banjir/wilayah`) di 1440, 1100, 900, 375 px: tidak ada judul ganda, sidebar dan nav bawah tidak tampil bersamaan, menu ponsel mencapai semua rute.
- [ ] **Step 6: Commit** `feat: new admin shell with grouped nav and siren popover`.

### Task 10: Dashboard admin

**Files:**
- Create: `src/components/monitor/DeviceHealthCard.tsx`
- Rewrite: `src/pages/Dashboard.tsx`
- Test: `src/components/monitor/DeviceHealthCard.test.tsx`, `src/pages/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `HeroSummary`, `StatusGauge`, `CctvCard`, `AlertList`, `LevelChart`, dialog Task 6, `buildAlertRows`, `rssiQuality`, `batteryTone`, `pickDefaultDevice`, `DevicePicker`.
- Produces: `DeviceHealthCard({ device: Device; stale: boolean })`.

Isi persis spec admin bagian "Dashboard admin": tanpa banner WA; kolom kanan `Kondisi perangkat` (judul + `device_id`), sel `Baterai` (% + bar warna `batteryTone`), `Sinyal Wi-Fi` (`{dBm} dBm` + 4 batang + kata kualitas), `Suhu` (v1 tanpa sumber data: selalu `-`); nilai null → `-` dengan label tetap; baris bawah `Detak terakhir {relatif}` dan `Sensor terbaca` atau isi `sensorError`. Tombol cepat `Pengaturan` → `/devices/{id}/settings`, `Notifikasi WA` → `/devices/{id}/notifications` (lewat slot `children` `HeroSummary`). `Peringatan terbaru` 8 baris dengan tautan `Semua peringatan` ke `/alerts`. Tata letak: `desk:` satu layar; 1024 sampai 1279 hero dua kolom, Kondisi perangkat + CCTV berdampingan, grafik dan peringatan selebar penuh; < 700 satu kolom urutan spec.

- [ ] **Step 1: Tulis tes gagal:** `DeviceHealthCard` dengan `battery:null, rssi:-67` → teks `Baterai`, `-`, `-67 dBm`, `Baik`, `Suhu`; dengan `battery: 86` → `86%`. `Dashboard` (mock `useLiveData`) memuat tautan `Pengaturan` ber-`href` `/devices/node-001/settings` dan tautan `Semua peringatan` ke `/alerts`, dan tidak memuat teks `Ikuti saluran`.
- [ ] **Step 2: Jalankan** tes. Expected: FAIL.
- [ ] **Step 3: Implementasi.** Hapus `SummaryCards.tsx`, `DeviceCard.tsx`, `CctvPanel.tsx`, `WaterChart.tsx`, `AlertLog.tsx`, `WeatherDeviceInline` (kecuali `findWeatherItem`, pindahkan ke `src/lib/sijagakali/useWeatherData.ts`) bila sudah tidak ada pemakai (`grep -r` dulu).
- [ ] **Step 4: Jalankan** `npx vitest run`, `npm run lint`, `npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rebuild admin dashboard on shared monitor components`.

### Task 11: Verifikasi akhir (Delivery Gate antislop)

**Files:** tidak ada perubahan kode kecuali perbaikan temuan.

- [ ] **Step 1:** `npx vitest run`, `npm run lint`, `npm run build`. Expected: semua lulus.
- [ ] **Step 2:** `npm run dev`, klik setiap kontrol di `/public` dan `/dashboard` (mute, tema, pemilih titik bila ada, Snapshot/Live, Perbesar, Lihat prakiraan per jam, tab hari, Buka grafik lengkap, rentang 6 jam/24 jam/3 hari, alarm: Matikan sirine/Lihat CCTV/Tutup, tautan WA dan InspiraLabs, semua item menu admin, popover sirine, Keluar) di 1440x900, 1366x768, 1100, 900, 375 px, terang dan gelap. Catat tiap kontrol dan hasilnya.
- [ ] **Step 3:** Konsol browser tanpa galat; `document.documentElement.scrollWidth === clientWidth` di 375 px; `scrollHeight === innerHeight` di 1440x900 untuk `/public` dan `/dashboard`.
- [ ] **Step 4:** Grep teks UI baru untuk `—` dan emoji: `rg "—" src/components/monitor src/components/admin src/pages/PublicDashboard.tsx src/pages/Dashboard.tsx` kosong.
- [ ] **Step 5:** Tulis laporan PASS/FAIL Delivery Gate (blok Hard Gate, Purpose-Gate, Liveliness, Craftsmanship) dengan bukti dari Step 2 sampai 4 ke deskripsi PR. Commit perbaikan bila ada: `fix: address delivery gate findings`.
