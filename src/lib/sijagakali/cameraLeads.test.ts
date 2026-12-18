import { describe, expect, it } from 'vitest';
import {
  cameraLeads,
  sensorSpeaks,
  chartShowsSensor,
  CAMERA_LEAD_MS,
  CAMERA_LEAD_NORMAL_MS,
  CAMERA_MEMORY_MS,
} from './fetchDashboard';

const NOW = Date.parse('2026-12-18T12:20:00Z'); // 19.20 WIB
const at = (min: number) => new Date(NOW + min * 60_000).toISOString();
const cam = (kind: 'level' | 'above' | 'below', water_status: string, min = 0) => ({ kind, water_status, read_at: at(min) });
const sensor = (min: number, water_level_cm: number, water_status: string) => ({ recorded_at: at(min), water_level_cm, water_status });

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
  it('18 Des 19.20: the sensor stuck at 535 does not replace the camera "above 470"', () => {
    expect(chartShowsSensor(sensor(5, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(false); // kamera memimpin
    expect(chartShowsSensor(sensor(40, 535, 'bahaya'), cam('above', 'bahaya'))).toBe(false); // kamera tak terbaca: tidak menaikkan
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
    expect(sensorSpeaks(sensor(30, 60, 'normal'), cam('below', 'normal'))).toBe(false); // kartu: "di bawah 100 cm"
    expect(chartShowsSensor(sensor(30, 300, 'siaga'), cam('below', 'normal'))).toBe(false); // bertentangan dengan kamera
    expect(chartShowsSensor(sensor(80, 300, 'siaga'), cam('below', 'normal'))).toBe(true); // kamera sudah 70+ mnt diam
  });
  it('a camera reading newer than the sensor leads; no camera at all lets the sensor show', () => {
    expect(sensorSpeaks(sensor(-30, 535, 'bahaya'), cam('level', 'siaga'))).toBe(false);
    expect(chartShowsSensor(sensor(0, 60, 'normal'), undefined)).toBe(true);
  });
  it('limits', () => {
    expect(CAMERA_LEAD_MS).toBe(15 * 60_000);
    expect(CAMERA_LEAD_NORMAL_MS).toBe(70 * 60_000);
    expect(CAMERA_MEMORY_MS).toBe(2 * 60 * 60_000);
  });
});
