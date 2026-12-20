export type StatusLevel = 'normal' | 'waspada' | 'siaga' | 'bahaya';

export interface DeviceThreshold {
  waspada: number;
  siaga: number;
  awas: number;
}

export interface Device {
  id: string;
  /** Tinggi sensor (cm) dari `device_configs.sensor_height_cm` saat data Supabase. */
  sensorHeightCm?: number;
  /** Slug wilayah di Postgres; diisi saat data dari Supabase. */
  deploymentSlug?: string;
  /**
   * Nama singkat dari `device_configs.display_name` (Supabase).
   * Null jika belum diisi; UI daftar memakai `name` yang sudah di-fallback ke lokasi.
   */
  displayName?: string | null;
  name: string;
  location: string;
  mac: string;
  lat: number;
  lng: number;
  waterLevel: number;
  /** 'kamera' = angka dibaca kamera (sensor mati / lebih lama). */
  waterSource?: 'sensor' | 'kamera';
  /** Teks siap tampil bila bukan angka biasa, mis. "< 100 cm". */
  waterLevelText?: string;
  maxCapacity: number;
  threshold: DeviceThreshold;
  battery: number;
  rssi: number;
  reportInterval: number;
  status: StatusLevel;
  /** Waktu data sensor terakhir (`sensor_readings.recorded_at`); kosong = belum ada data. */
  lastSeen: string;
  /** Heartbeat terakhir perangkat (`device_configs.last_seen_at`). */
  heartbeatAt?: string | null;
  /** Galat sensor dari heartbeat (`device_configs.last_error`); null = sensor terbaca. */
  sensorError?: string | null;
  /** IP kamera di LAN lapangan (referensi dokumentasi / node). */
  cctvLocalIp?: string;
  /** URL playback live (HLS/WebRTC/dummy); kolom `stream_playback_url`. */
  cctvUrl?: string;
  /** Path gambar snapshot terakhir di Supabase Storage. */
  cctvImagePath?: string | null;
  /** Waktu capture snapshot terakhir. */
  cctvCapturedAt?: string | null;
  /** Menit antar snapshot CCTV berkala; 0 = mati. */
  snapshotIntervalMin?: number;
  /** Signed URL terakhir yang di-resolve dari path; di-cache di client. */
  cctvSignedUrl?: string | null;
  /** Kode wilayah desa BMKG (ADM4) untuk prakiraan cuaca. */
  bmkgAdm4?: string | null;
}

export interface WaterReading {
  timestamp: string;
  waterLevel: number;
  source?: 'kamera';
  /** Keterangan bila angkanya bukan ukuran pasti, misalnya "< 100 cm". */
  text?: string;
  /** Status bacaan itu sendiri (bukan diturunkan dari angka: "< 100 cm" tercatat 100 tapi tetap Normal). */
  status?: StatusLevel;
}

export interface AlertEvent {
  id: string;
  deviceId: string;
  deviceName: string;
  status: StatusLevel;
  title: string;
  description: string;
  timestamp: string;
}

export const STATUS_CONFIG: Record<StatusLevel, { label: string; siagaLabel: string; color: string; hex: string }> = {
  normal: { label: 'Normal', siagaLabel: 'Siaga 4', color: 'status-normal', hex: '#1D9E75' },
  waspada: { label: 'Waspada', siagaLabel: 'Siaga 3', color: 'status-waspada', hex: '#BA7517' },
  siaga: { label: 'Siaga', siagaLabel: 'Siaga 2', color: 'status-siaga', hex: '#D85A30' },
  bahaya: { label: 'Bahaya', siagaLabel: 'Siaga 1', color: 'status-bahaya', hex: '#A32D2D' },
};

/** Warna status saat data belum diperbarui: warna status lama tidak boleh tampak seperti kondisi terkini. */
export const STALE_HEX = '#8A939B';

export function getStatusFromLevel(level: number, threshold: DeviceThreshold): StatusLevel {
  if (level >= threshold.awas) return 'bahaya';
  if (level >= threshold.siaga) return 'siaga';
  if (level >= threshold.waspada) return 'waspada';
  return 'normal';
}

/** Payload form pengaturan CCTV di dashboard admin. */
export type DeviceCctvFormPayload = {
  cctvLocalIp: string;
  streamPlaybackUrl: string;
};
