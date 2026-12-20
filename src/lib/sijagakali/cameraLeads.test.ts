import { describe, expect, it } from 'vitest';
import {
  cameraLeads,
  sensorSpeaks,
  chartShowsSensor,
  chartHistory,
  cameraLevel,
  mapRowToDevice,
  CAMERA_LEAD_MS,
  CAMERA_LEAD_NORMAL_MS,
  CAMERA_MEMORY_MS,
} from './fetchDashboard';

const NOW = Date.parse('2026-12-18T12:20:00Z'); // 19.20 WIB
const at = (min: number) => new Date(NOW + min * 60_000).toISOString();
const cam = (kind: 'level' | 'above' | 'below', water_status: string, min = 0) => ({ kind, water_status, read_at: at(min) });
const sensor = (min: number, water_level_cm: number, water_status: string) => ({ recorded_at: at(min), water_level_cm, water_status });
const row = (min: number, cm: number, st: string) => ({
  device_id: 'node-001', rssi: null, battery_pct: null, cctv_image_path: null, cctv_captured_at: null, ...sensor(min, cm, st),
});
const shot = (min: number, kind: 'level' | 'above', cm: number | null, st: string) => ({
  device_id: 'node-001', level_cm: cm, ...cam(kind, st, min),
});

describe('cameraLeads (kamera jadi wasit)', () => {
  it('in a flood a camera reading leads for 15 minutes', () => {
    expect(cameraLeads(cam('above', 'bahaya'), NOW + 15 * 60_000)).toBe(true);
    expect(cameraLeads(cam('above', 'bahaya'), NOW + 16 * 60_000)).toBe(false);
  });
  it('at Normal the camera reads hourly, so it leads for 70 minutes', () => {
    expect(cameraLeads(cam('below', 'normal'), NOW + 55 * 60_000)).toBe(true);
    expect(cameraLeads(cam('below', 'normal'), NOW + 71 * 60_000)).toBe(false);
  });
  it('missing or invalid time never leads', () => {
    expect(cameraLeads(undefined, NOW)).toBe(false);
    expect(cameraLeads({ read_at: 'bukan tanggal', water_status: 'bahaya' }, NOW)).toBe(false);
  });
});

describe('sensorSpeaks / chartShowsSensor (kartu dan grafik ikut wasit)', () => {
  it('above the board the chart draws the sensor number that agrees with the camera; the WA rule alone would not', () => {
    expect(chartShowsSensor(sensor(5, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(true);
    expect(sensorSpeaks(sensor(5, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(false); // aturan WA: sensor tidak menaikkan status
    expect(chartShowsSensor(sensor(5, 420, 'siaga'), cam('above', 'bahaya'))).toBe(false); // bertentangan dengan kamera
  });
  it('18 Des 19.21: once the camera is silent the stuck sensor is not drawn; a suspect sensor never is', () => {
    expect(chartShowsSensor(sensor(40, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(false); // papan tertutup sampah, air ±400
    const h = chartHistory([row(1, 535, 'bahaya'), row(-1, 535, 'bahaya')], [shot(0, 'above', null, 'bahaya')], at(0));
    expect(h.map((p) => p.timestamp)).toEqual([at(-1)]); // sejak ditandai dicurigai: tidak digambar
  });
  it('inside the board the camera number leads (the sensor reads ~60 cm low)', () => {
    expect(chartShowsSensor(sensor(1, 270, 'waspada'), cam('level', 'siaga'))).toBe(false);
  });
  it('the backup sensor shows once the camera is silent and the sensor raises the status', () => {
    expect(sensorSpeaks(sensor(20, 520, 'bahaya'), cam('level', 'siaga'))).toBe(true);
    expect(sensorSpeaks(sensor(10, 520, 'bahaya'), cam('level', 'siaga'))).toBe(false); // masih dalam 15 mnt
  });
  it('after 2 hours without a readable camera the sensor shows again', () => {
    expect(sensorSpeaks(sensor(130, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(true);
  });
  it('below the board the camera has no number: the sensor line under 100 cm stays in the chart', () => {
    expect(chartShowsSensor(sensor(30, 60, 'normal'), cam('below', 'normal'))).toBe(true);
    expect(sensorSpeaks(sensor(30, 60, 'normal'), cam('below', 'normal'))).toBe(false); // aturan WA: kamera memimpin
    expect(chartShowsSensor(sensor(30, 300, 'siaga'), cam('below', 'normal'))).toBe(false); // bertentangan dengan kamera
    expect(chartShowsSensor(sensor(80, 300, 'siaga'), cam('below', 'normal'))).toBe(true); // kamera sudah 70+ mnt diam
  });
  it('a camera reading newer than the sensor leads; no camera at all lets the sensor show', () => {
    expect(sensorSpeaks(sensor(-30, 535, 'bahaya'), cam('level', 'siaga'))).toBe(false);
    expect(chartShowsSensor(sensor(0, 60, 'normal'), undefined)).toBe(true);
  });
  it('18 Des: no 535 -> 470 sawtooth; the rise is drawn from the camera', () => {
    const sensors = [...Array(30).keys()].map((i) => row(-i, 535, 'bahaya')); // 18.51-19.20, terbaru dulu
    sensors.push(row(-80, 270, 'waspada')); // 18.00: sensor ±60 cm di bawah kamera
    const cams = [0, -5, -10, -15, -20, -25].map((m) => shot(m, 'above', null, 'bahaya'));
    cams.push(shot(-82, 'level', 330, 'siaga'));
    const h = chartHistory(sensors, cams);
    expect(h.some((p) => p.waterLevel === 470)).toBe(false);
    expect(h.filter((p) => p.waterLevel === 535)).toHaveLength(6); // satu titik per 5 menit
    expect(h[0]).toMatchObject({ waterLevel: 330, source: 'kamera' }); // 270 dari sensor tidak digambar
    expect(chartHistory([], cams.slice(0, 1))).toMatchObject([{ waterLevel: 470 }]); // tanpa sensor: batas papan
    // rentang waktu = 24 jam sampai bacaan terbaru: yang lebih lama tidak ikut
    const old = chartHistory([], [shot(0, 'level', 130, 'waspada'), shot(-25 * 60, 'level', 120, 'waspada')]);
    expect(old.map((p) => p.waterLevel)).toEqual([130]);
  });
  it('19 Des: sensor dicurigai dan air di bawah papan -> grafik tetap terisi dari kamera', () => {
    const below = (min: number) => ({ device_id: 'node-001', level_cm: null, ...cam('below', 'normal', min) });
    const sensors = [...Array(60).keys()].map((i) => row(-i, 535, 'bahaya'));
    const h = chartHistory(sensors, [below(0), shot(-5, 'level', 115, 'waspada'), below(-10)], at(-120));
    expect(h.map((p) => [p.waterLevel, p.text ?? null])).toEqual([
      [100, '< 100 cm'], [115, null], [100, '< 100 cm'],
    ]);
  });
  it('20 Des: below the board counts as 100 cm ("< 100 cm"), above as 470 cm ("> 470 cm")', () => {
    expect(cameraLevel({ device_id: 'node-001', level_cm: null, ...cam('below', 'normal') })).toEqual({ level: 100, text: '< 100 cm' });
    expect(cameraLevel(shot(0, 'above', null, 'bahaya'))).toEqual({ level: 470, text: '> 470 cm' });
    const config = {
      deployment_slug: 'bojong', device_id: 'node-001', location_name: 'Jembatan', sensor_height_cm: 600,
      read_interval_sec: 60, threshold_waspada_cm: 100, threshold_siaga_cm: 300, threshold_bahaya_cm: 500, last_seen_at: null,
    };
    const card = mapRowToDevice(config, undefined, { device_id: 'node-001', level_cm: null, ...cam('below', 'normal') });
    expect(card).toMatchObject({ waterLevel: 100, waterLevelText: '< 100 cm', waterSource: 'kamera' });
    // 100 cm is the waspada line: a below reading without a status is still Normal
    const noStatus = { device_id: 'node-001', level_cm: null, kind: 'below' as const, water_status: null, read_at: at(0) };
    expect(mapRowToDevice(config, undefined, noStatus).status).toBe('normal');
  });
  it('chart points carry the real status (logs and chart header use it, not the level)', () => {
    const noStatus = { device_id: 'node-001', level_cm: null, kind: 'below' as const, water_status: null, read_at: at(0) };
    const h = chartHistory([row(-30, 60, 'normal')], [noStatus, shot(-10, 'above', null, 'bahaya'), shot(-20, 'level', 330, 'siaga')]);
    expect(h.map((p) => [p.waterLevel, p.status])).toEqual([
      [60, 'normal'], [330, 'siaga'], [470, 'bahaya'], [100, 'normal'],
    ]);
  });
  it('limits', () => {
    expect(CAMERA_LEAD_MS).toBe(15 * 60_000);
    expect(CAMERA_LEAD_NORMAL_MS).toBe(70 * 60_000);
    expect(CAMERA_MEMORY_MS).toBe(2 * 60 * 60_000);
  });
});
