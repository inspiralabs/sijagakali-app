import type { SijagakaliClient as SupabaseClient } from '@/lib/supabase';
import type { Device, StatusLevel, WaterReading, AlertEvent } from '@/lib/types';
import { getStatusFromLevel } from '@/lib/types';

const HISTORY_CAP = 144;
const DEVICE_CONFIGS_SELECT_BASE =
  'deployment_slug, device_id, location_name, sensor_height_cm, read_interval_sec, threshold_waspada_cm, threshold_siaga_cm, threshold_bahaya_cm, last_seen_at, last_error, cctv_local_ip, stream_playback_url';
const DEVICE_CONFIGS_SELECT =
  `${DEVICE_CONFIGS_SELECT_BASE}, mac_address, latitude, longitude, display_name, bmkg_adm4, snapshot_interval_min, last_snapshot_path, last_snapshot_at, sensor_suspect_at`;

/** Koordinat peta per `device_id` (DB belum menyimpan lat/lng). */
const NODE_COORDS: Record<string, { lat: number; lng: number }> = {
  'node-001': { lat: -6.548, lng: 107.012 },
  'node-002': { lat: -6.532, lng: 107.045 },
  'node-003': { lat: -6.489, lng: 106.992 },
};

type DeviceConfigRow = {
  deployment_slug: string;
  device_id: string;
  location_name: string;
  sensor_height_cm: number;
  read_interval_sec: number;
  threshold_waspada_cm: number;
  threshold_siaga_cm: number;
  threshold_bahaya_cm: number;
  last_seen_at: string | null;
  last_error?: string | null;
  cctv_local_ip?: string | null;
  stream_playback_url?: string | null;
  mac_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  snapshot_interval_min?: number | null;
  last_snapshot_path?: string | null;
  last_snapshot_at?: string | null;
  display_name?: string | null;
  bmkg_adm4?: string | null;
  sensor_suspect_at?: string | null;
};

type SensorReadingLite = {
  device_id: string;
  recorded_at: string;
  water_level_cm: number;
  water_status: string | null;
  rssi: number | null;
  battery_pct: number | null;
  cctv_image_path: string | null;
  cctv_captured_at: string | null;
};

/** Baris `bbws_readings` (pos AWLR Cileungsi, BBWS Ciliwung Cisadane), sudah dalam cm lokal. */
export type BbwsRow = { device_id: string; reading_at: string; level_cm: number };

type CameraReadingLite = {
  device_id: string;
  read_at: string;
  kind: 'level' | 'above' | 'below';
  level_cm: number | null;
  water_status: string | null;
};

/** Papan ukur kamera node-001 terbaca 100..470 cm; di luar itu kamera hanya tahu "di bawah"/"di atas". */
const CAM_BOARD_TOP_CM = 470;
const CAM_BOARD_BOTTOM_CM = 100;

/** Kamera jadi wasit (Boss, 18 Des 2026), aturannya sama dengan data-processing/src/referee.ts. Bacaan kamera yang
 *  terbaca memimpin selama masih dalam jadwal bacanya: saat banjir kamera membaca tiap 5 menit (15 menit = dua bacaan
 *  terlewat), saat Normal tiap jam. */
export const CAMERA_LEAD_MS = 15 * 60_000;
export const CAMERA_LEAD_NORMAL_MS = 70 * 60_000;
/** Status kamera yang masih diingat saat sensor jadi cadangan. */
export const CAMERA_MEMORY_MS = 2 * 60 * 60_000;

type CamLead = Pick<CameraReadingLite, 'read_at' | 'water_status'>;
const RANK: Record<StatusLevel, number> = { normal: 0, waspada: 1, siaga: 2, bahaya: 3 };

export function cameraLeads(cam: CamLead | undefined, now = Date.now()): boolean {
  const t = cam ? Date.parse(cam.read_at) : NaN;
  return Number.isFinite(t) && now - t <= (cam?.water_status === 'normal' ? CAMERA_LEAD_NORMAL_MS : CAMERA_LEAD_MS);
}

/** Angka sensor dipakai (kartu, grafik) hanya bila wasit memakainya: kamera tidak memimpin, dan selama status kamera
 *  2 jam terakhir banjir, sensor hanya bila menaikkan status. Sensor yang macet di jarak buta (18 Des: 535 cm terus,
 *  jarak 64,7 cm) tidak menimpa bacaan kamera. cam: bacaan kamera terbaca terbaru pada atau sebelum bacaan sensor. */
export function sensorSpeaks(sensor: Pick<SensorReadingLite, 'recorded_at' | 'water_status'>, cam: CamLead | undefined): boolean {
  if (!cam) return true;
  const t = Date.parse(sensor.recorded_at);
  if (cameraLeads(cam, t)) return false;
  const camRank = isStatusLevel(cam.water_status) ? RANK[cam.water_status] : 0;
  if (camRank === 0 || t - Date.parse(cam.read_at) > CAMERA_MEMORY_MS) return true;
  return isStatusLevel(sensor.water_status) && RANK[sensor.water_status] > camRank;
}

/** Titik sensor di grafik: aturan wasit. Selama kamera masih memimpin tapi tidak punya angka (di luar papan), angka
 *  sensor yang sejalan tetap digambar: <= 100 cm saat "di bawah papan" (tren Normal), >= 470 cm saat "di atas papan"
 *  (Boss 18 Des: garis di 535, bukan turun ke 470 di bawah garis BAHAYA). Begitu kamera diam, ini tidak berlaku lagi:
 *  18 Des 19.21 papan tertutup sampah, air turun ke ±400, sensor tetap macet di 535. */
export function chartShowsSensor(
  sensor: Pick<SensorReadingLite, 'recorded_at' | 'water_status' | 'water_level_cm'>,
  cam: (CamLead & Pick<CameraReadingLite, 'kind'>) | undefined
): boolean {
  if (sensorSpeaks(sensor, cam)) return true;
  if (!cameraLeads(cam, Date.parse(sensor.recorded_at))) return false;
  return (
    (cam?.kind === 'below' && sensor.water_level_cm <= CAM_BOARD_BOTTOM_CM) ||
    (cam?.kind === 'above' && sensor.water_level_cm >= CAM_BOARD_TOP_CM)
  );
}

/** Sensor yang ditandai dicurigai (device_configs.sensor_suspect_at, oleh cek silang kamera atau manual) tidak dipakai
 *  untuk bacaan sejak waktu itu, sama seperti data-processing yang berhenti mengirim WA darinya. */
function distrusted(r: Pick<SensorReadingLite, 'recorded_at'>, suspectAt: string | null | undefined): boolean {
  return !!suspectAt && Date.parse(r.recorded_at) >= Date.parse(suspectAt);
}

/** Rentang grafik: 24 jam sampai bacaan terbaru (Boss 19 Des: "dari jam 00 sampai sekarang harus ada datanya"). */
export const CHART_WINDOW_MS = 24 * 60 * 60_000;
/** Sensor mengirim tiap menit; di grafik cukup satu titik per 5 menit, sejalan dengan jadwal baca kamera. */
const SENSOR_STEP_MS = 5 * 60_000;

/** Riwayat grafik satu perangkat (masukan: terbaru dulu), urut waktu, 24 jam terakhir. Bacaan kamera "di bawah papan"
 *  digambar di batas bawah papan (100 cm) dengan keterangan "< 100 cm": tanpa itu grafik kosong saat Normal
 *  bila sensornya dicurigai (19 Des). */
export function chartHistory(
  sensors: SensorReadingLite[],
  cams: CameraReadingLite[],
  suspectAt?: string | null
): WaterReading[] {
  const times = [sensors[0]?.recorded_at, cams[0]?.read_at].map((s) => Date.parse(s ?? '')).filter(Number.isFinite);
  const newest = times.length ? Math.max(...times) : 0;
  const from = newest - CHART_WINDOW_MS;
  const out: WaterReading[] = [];
  let lastKept = Infinity;
  for (const r of sensors) {
    const t = Date.parse(r.recorded_at);
    if (t < from) break;
    if (lastKept - t < SENSOR_STEP_MS) continue;
    if (distrusted(r, suspectAt) || !chartShowsSensor(r, cams.find((c) => Date.parse(c.read_at) <= t))) continue;
    out.push({ timestamp: r.recorded_at, waterLevel: Math.round(r.water_level_cm), status: readingStatus(r.water_status) });
    lastKept = t;
  }
  const sensorAt = out.map((p) => Date.parse(p.timestamp));
  for (const r of cams) {
    const t = Date.parse(r.read_at);
    if (t < from) continue;
    const near = sensorAt.some((s) => Math.abs(s - t) <= SENSOR_STEP_MS);
    // di atas papan: 470 hanya batas papan; di bawah papan: angkanya tak diketahui. Angka sensor yang sejalan didahulukan.
    if (r.kind !== 'level' && near) continue;
    const lv = cameraLevel(r);
    out.push({
      timestamp: r.read_at,
      waterLevel: lv.level,
      source: 'kamera',
      status: readingStatus(r.water_status, r.kind),
      ...(lv.text ? { text: lv.text } : {}),
    });
  }
  return out.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

/** BBWS lapor tiap 5 menit; lebih tua dari ini dianggap basi. */
export const BBWS_STALE_MS = 30 * 60_000;

/** Air di bawah angka 0 tiang tampil 0 cm: publik tidak melihat tanda minus. */
const bbwsCm = (cm: number) => Math.max(0, Math.round(cm));

/** Nilai kartu Data BBWS dari baris terbaru (masukan: terbaru dulu). null = belum ada data. */
export function bbwsCard(rows: BbwsRow[] | undefined, now = Date.now()): { levelCm: number; at: string; stale: boolean } | null {
  const r = rows?.[0];
  if (!r) return null;
  return { levelCm: bbwsCm(r.level_cm), at: r.reading_at, stale: now - Date.parse(r.reading_at) > BBWS_STALE_MS };
}

/** Deret BBWS untuk grafik (cm, urut waktu), 24 jam sampai bacaan BBWS terbaru. */
export function bbwsHistory(rows: BbwsRow[] | undefined): { timestamp: string; level: number }[] {
  if (!rows?.length) return [];
  const from = Date.parse(rows[0]!.reading_at) - CHART_WINDOW_MS;
  return rows
    .filter((r) => Date.parse(r.reading_at) >= from)
    .map((r) => ({ timestamp: r.reading_at, level: bbwsCm(r.level_cm) }))
    .reverse();
}

/** Di luar papan: angka batas papan (dipakai kartu dan "Rata-rata Level"), teks "< 100 cm" / "> 470 cm". */
export function cameraLevel(r: CameraReadingLite): { level: number; text?: string } {
  if (r.kind === 'above') return { level: CAM_BOARD_TOP_CM, text: `> ${CAM_BOARD_TOP_CM} cm` };
  if (r.kind === 'below') return { level: CAM_BOARD_BOTTOM_CM, text: `< ${CAM_BOARD_BOTTOM_CM} cm` };
  return { level: Math.round(r.level_cm ?? 0) };
}

type NotificationLogRow = {
  id: string;
  device_id: string;
  deployment_slug: string;
  water_status: string;
  sent_at: string;
};

function isStatusLevel(s: string | null): s is StatusLevel {
  return s === 'normal' || s === 'waspada' || s === 'siaga' || s === 'bahaya';
}

/** Status tercatat; bacaan "di bawah papan" tanpa status tetap Normal (angkanya 100 cm = garis waspada). */
function readingStatus(s: string | null, kind?: CameraReadingLite['kind']): StatusLevel | undefined {
  return isStatusLevel(s) ? s : kind === 'below' ? 'normal' : undefined;
}

const STATUS_TITLES: Record<StatusLevel, string> = {
  normal: 'Siaga 4 - Normal',
  waspada: 'Siaga 3 — Waspada',
  siaga: 'Siaga 2 — Siaga',
  bahaya: 'Siaga 1 — BAHAYA',
};

export function mapRowToDevice(
  c: DeviceConfigRow,
  latest: SensorReadingLite | undefined,
  cam?: CameraReadingLite
): Device {
  const threshold = {
    waspada: c.threshold_waspada_cm,
    siaga: c.threshold_siaga_cm,
    awas: c.threshold_bahaya_cm,
  };
  // Kartu = titik terakhir grafik: kamera jadi wasit, angka sensor yang sejalan mengisi di luar papan (Boss: bukan
  // "mentok di 470"). Kamera lebih baru dari sensor = kamera memimpin.
  const useCam = !!cam && (!latest || distrusted(latest, c.sensor_suspect_at) || !chartShowsSensor(latest, cam));
  const camLv = useCam ? cameraLevel(cam!) : null;
  const waterLevel = camLv ? camLv.level : latest ? Math.round(latest.water_level_cm) : 0;
  const srcStatus = useCam ? cam!.water_status : latest?.water_status ?? null;
  const status = readingStatus(srcStatus, useCam ? cam!.kind : undefined) ?? getStatusFromLevel(waterLevel, threshold);
  const fallbackCoords = NODE_COORDS[c.device_id] ?? { lat: -6.5, lng: 107.0 };
  const lat =
    c.latitude != null && Number.isFinite(c.latitude) ? Number(c.latitude) : fallbackCoords.lat;
  const lng =
    c.longitude != null && Number.isFinite(c.longitude) ? Number(c.longitude) : fallbackCoords.lng;
  const mac =
    typeof c.mac_address === 'string' && c.mac_address.trim().length > 0
      ? c.mac_address.trim()
      : `— ${c.device_id}`;

  const locationLabel = c.location_name;
  const display =
    typeof c.display_name === 'string' && c.display_name.trim().length > 0
      ? c.display_name.trim()
      : null;
  const nameForUi = display ?? locationLabel;

  return {
    id: c.device_id,
    deploymentSlug: c.deployment_slug,
    sensorHeightCm: c.sensor_height_cm,
    displayName: display,
    name: nameForUi,
    location: locationLabel,
    mac,
    lat,
    lng,
    waterLevel,
    waterSource: useCam ? 'kamera' : 'sensor',
    waterLevelText: camLv?.text,
    maxCapacity: Math.max(c.sensor_height_cm, threshold.awas + 50),
    threshold,
    battery: latest?.battery_pct ?? 0,
    rssi: latest?.rssi ?? 0,
    reportInterval: c.read_interval_sec,
    status,
    lastSeen: useCam ? cam!.read_at : latest?.recorded_at ?? '',
    heartbeatAt: c.last_seen_at,
    sensorError: c.last_error ?? null,
    cctvLocalIp: c.cctv_local_ip ?? undefined,
    cctvUrl: c.stream_playback_url ?? undefined,
    // Foto terbaru per device (kejadian/berkala/manual); fallback ke reading lama.
    cctvImagePath: c.last_snapshot_path ?? latest?.cctv_image_path ?? null,
    cctvCapturedAt: c.last_snapshot_at ?? latest?.cctv_captured_at ?? null,
    snapshotIntervalMin: c.snapshot_interval_min ?? 15,
    cctvSignedUrl: null,
    bmkgAdm4: c.bmkg_adm4 ?? null,
  };
}

export async function fetchDashboardSnapshot(
  supabase: SupabaseClient,
  deploymentSlug: string
): Promise<{
  devices: Device[];
  histories: Record<string, WaterReading[]>;
  bbws: Record<string, BbwsRow[]>;
}> {
  const { data: configs, error: errConfigs } = await supabase
    .from('device_configs')
    .select(DEVICE_CONFIGS_SELECT)
    .eq('deployment_slug', deploymentSlug)
    .eq('is_active', true)
    .order('device_id');

  if (errConfigs) throw errConfigs;

  const { data: readings, error: errReadings } = await supabase
    .from('sensor_readings')
    .select('device_id, recorded_at, water_level_cm, water_status, rssi, battery_pct, cctv_image_path, cctv_captured_at')
    .eq('deployment_slug', deploymentSlug)
    .order('recorded_at', { ascending: false })
    .limit(4000);

  if (errReadings) throw errReadings;

  const list = (readings ?? []) as SensorReadingLite[];
  const latestByDevice = new Map<string, SensorReadingLite>();
  for (const r of list) {
    if (!latestByDevice.has(r.device_id)) latestByDevice.set(r.device_id, r);
  }

  // Bacaan kamera (sijagakali-ai). Gagal dibaca (mis. izin belum ada) = abaikan, dashboard tetap jalan.
  const { data: camRows } = await supabase
    .from('camera_readings')
    .select('device_id, read_at, kind, level_cm, water_status')
    .eq('deployment_slug', deploymentSlug)
    .eq('read_status', 'done')
    .eq('confirmed', true) // Boss 21 Des: a camera rise still waiting for its confirming re-read is not shown
    .in('kind', ['level', 'above', 'below'])
    .order('read_at', { ascending: false })
    .limit(HISTORY_CAP * 3);
  const cams = (camRows ?? []) as CameraReadingLite[];
  const camsByDevice = new Map<string, CameraReadingLite[]>(); // terbaru dulu
  for (const r of cams) {
    const arr = camsByDevice.get(r.device_id);
    if (arr) arr.push(r);
    else camsByDevice.set(r.device_id, [r]);
  }

  // Data BBWS (publik, dari bbws_readings). Gagal dibaca = abaikan, seperti kamera.
  const { data: bbwsRows } = await supabase
    .from('bbws_readings')
    .select('device_id, reading_at, level_cm')
    .eq('deployment_slug', deploymentSlug)
    .order('reading_at', { ascending: false })
    .limit(HISTORY_CAP * 2);
  const bbws: Record<string, BbwsRow[]> = {}; // terbaru dulu
  for (const r of (bbwsRows ?? []) as BbwsRow[]) (bbws[r.device_id] ??= []).push(r);

  // Grafik ikut wasit yang sama dengan kartu dan WA: tidak ada gerigi kamera-sensor.
  const histories: Record<string, WaterReading[]> = {};
  for (const c of (configs ?? []) as DeviceConfigRow[]) {
    histories[c.device_id] = chartHistory(
      list.filter((r) => r.device_id === c.device_id),
      camsByDevice.get(c.device_id) ?? [],
      c.sensor_suspect_at
    );
  }

  const devices = ((configs ?? []) as DeviceConfigRow[]).map((c) =>
    mapRowToDevice(c, latestByDevice.get(c.device_id), camsByDevice.get(c.device_id)?.[0])
  );

  return { devices, histories, bbws };
}

/**
 * Ambil riwayat notifikasi dari `notification_logs` untuk ditampilkan
 * di halaman Alerts dan AlertLog sebagai AlertEvent[].
 */
export type DeviceNotificationLogRow = {
  id: string;
  device_id: string;
  deployment_slug: string | null;
  water_status: string | null;
  channel: string;
  status: string;
  error_message: string | null;
  sent_at: string;
};

/** Log kiriman channel (termasuk gagal) untuk satu perangkat — Halaman Peringatan. */
export async function fetchDeviceNotificationLogs(
  supabase: SupabaseClient,
  deploymentSlug: string,
  deviceId: string,
  limit = 80
): Promise<DeviceNotificationLogRow[]> {
  const { data, error } = await supabase
    .from('notification_logs')
    .select('id, device_id, deployment_slug, water_status, channel, status, error_message, sent_at')
    .eq('deployment_slug', deploymentSlug)
    .eq('device_id', deviceId)
    .order('sent_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as DeviceNotificationLogRow[];
}

export async function fetchAlertHistory(
  supabase: SupabaseClient,
  deploymentSlug: string,
  limit = 100
): Promise<AlertEvent[]> {
  const { data, error } = await supabase
    .from('notification_logs')
    .select('id, device_id, deployment_slug, water_status, sent_at')
    .eq('deployment_slug', deploymentSlug)
    .eq('status', 'sent')
    .order('sent_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return (data as NotificationLogRow[]).map((row) => {
    const status: StatusLevel = isStatusLevel(row.water_status)
      ? row.water_status
      : 'normal';
    const label = STATUS_TITLES[status];
    return {
      id: row.id,
      deviceId: row.device_id,
      deviceName: row.device_id,
      status,
      title: label,
      description: `Notifikasi WhatsApp dikirim — ${label} di ${row.device_id}.`,
      timestamp: row.sent_at,
    };
  });
}

export type { SensorReadingLite };
