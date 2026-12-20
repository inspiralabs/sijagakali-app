import { useEffect, useState } from 'react';
import type { Device, StatusLevel } from './types';
import { formatTimeWIB, formatWIB } from './utils';

const MIN_STALE_MS = 10 * 60_000;
/** Heartbeat firmware tiap 2 menit, ditulis mqtt-collector ke last_seen_at paling lama tiap 5 menit. */
const HEARTBEAT_STALE_MS = 10 * 60_000;
const RECENT_DATA_MS = 10 * 60_000;

/** Data terakhir masuk dalam 3× interval baca (min. 10 menit) — sama dengan pengecekan di server. */
function dataWithinInterval(device: Pick<Device, 'lastSeen' | 'reportInterval'>, now: number): boolean {
  const last = Date.parse(device.lastSeen);
  if (!Number.isFinite(last)) return false;
  const staleMs = Math.max(3 * device.reportInterval * 1000, MIN_STALE_MS);
  return now - last <= staleMs;
}

/** Device online = heartbeat masih datang; perangkat tanpa heartbeat dinilai dari data terakhirnya. */
export function isDeviceOnline(
  device: Pick<Device, 'lastSeen' | 'reportInterval' | 'heartbeatAt'>,
  now = Date.now(),
): boolean {
  if (!device.heartbeatAt) return dataWithinInterval(device, now);
  return now - Date.parse(device.heartbeatAt) <= HEARTBEAT_STALE_MS;
}

/** Umur maksimum bacaan kamera per status; sama dengan jadwal baca kamera (normal tiap jam, lebih sering saat naik). */
export const CAMERA_MAX_AGE_MS: Record<StatusLevel, number> = {
  normal: 65 * 60_000,
  waspada: 15 * 60_000,
  siaga: 10 * 60_000,
  bahaya: 10 * 60_000,
};

// waterSource/status opsional: pemanggil yang hanya punya data sensor tetap dinilai dengan aturan sensor.
type FreshnessInput = Pick<Device, 'lastSeen' | 'reportInterval' | 'heartbeatAt' | 'sensorError'> &
  Partial<Pick<Device, 'waterSource' | 'status'>>;

function isCameraSource(device: FreshnessInput): device is FreshnessInput & { status: StatusLevel } {
  return device.waterSource === 'kamera' && device.status !== undefined;
}

/**
 * Apakah angka di dashboard masih menggambarkan kondisi sekarang. Firmware ≥ v1.2.0 hanya mengirim
 * data saat level berubah ≥ 10 cm (atau tiap reportInterval), jadi data lama belum tentu basi:
 * heartbeat membuktikan perangkat hidup, last_error kosong membuktikan sensor terbaca.
 */
export function isDataCurrent(device: FreshnessInput, now = Date.now()): boolean {
  // Angka dari kamera tidak bergantung pada sensor/heartbeat: cukup dinilai dari jadwal bacanya.
  if (isCameraSource(device)) {
    const last = Date.parse(device.lastSeen);
    return Number.isFinite(last) && now - last <= CAMERA_MAX_AGE_MS[device.status];
  }
  if (!dataWithinInterval(device, now)) return false;
  // "... -> blind_zone": sensor gagal saat air dekat sensor, firmware tetap mengirim level tertinggi.
  if (device.sensorError && !device.sensorError.endsWith('-> blind_zone')) return false;
  return isDeviceOnline(device, now);
}

/** Status kesegaran data + kalimat untuk warga (tanpa istilah teknis seperti "gangguan"). Publik tidak menyebut kamera. */
export function dataFreshness(device: FreshnessInput, now = Date.now(), publicView = false): { current: boolean; label: string } {
  const at = Date.parse(device.lastSeen);
  if (!Number.isFinite(at)) return { current: false, label: 'Belum ada data dari sensor' };
  if (!isDataCurrent(device, now)) {
    return { current: false, label: `Data belum diperbarui sejak ${formatWIB(device.lastSeen)} WIB` };
  }
  if (isCameraSource(device)) {
    const by = publicView ? 'Diperbarui' : 'Dibaca kamera';
    return { current: true, label: `${by} pukul ${formatTimeWIB(device.lastSeen)} WIB` };
  }
  return {
    current: true,
    label:
      now - at <= RECENT_DATA_MS
        ? `Data terbaru pukul ${formatTimeWIB(device.lastSeen)} WIB`
        : `Level stabil sejak pukul ${formatTimeWIB(device.lastSeen)} WIB`,
  };
}

/** dataFreshness yang dihitung ulang tiap menit, agar data yang berhenti datang ikut terlihat basi. */
export function useDataFreshness(device: FreshnessInput, publicView = false) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return dataFreshness(device, now, publicView);
}
