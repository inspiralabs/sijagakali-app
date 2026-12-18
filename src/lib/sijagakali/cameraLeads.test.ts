import { describe, expect, it } from 'vitest';
import { cameraLeads, CAMERA_LEAD_MS } from './fetchDashboard';

const NOW = Date.parse('2026-12-18T11:30:00Z');
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();

describe('cameraLeads (kamera jadi wasit)', () => {
  it('a camera reading up to 15 minutes old leads, even if the sensor is newer', () => {
    expect(cameraLeads(ago(4), NOW)).toBe(true);
    expect(cameraLeads(ago(15), NOW)).toBe(true);
  });
  it('an older camera reading lets the sensor show', () => {
    expect(cameraLeads(ago(16), NOW)).toBe(false);
  });
  it('missing or invalid time never leads', () => {
    expect(cameraLeads(undefined, NOW)).toBe(false);
    expect(cameraLeads('', NOW)).toBe(false);
    expect(cameraLeads('bukan tanggal', NOW)).toBe(false);
  });
  it('limit', () => {
    expect(CAMERA_LEAD_MS).toBe(15 * 60_000);
  });
});
