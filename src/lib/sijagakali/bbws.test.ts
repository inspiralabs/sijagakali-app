import { describe, expect, it } from 'vitest';
import { bbwsCard, bbwsHistory, BBWS_STALE_MS, type BbwsRow } from './fetchDashboard';

const T0 = Date.parse('2026-12-22T03:40:00Z'); // 10.40 WIB
const row = (min: number, level_cm: number): BbwsRow => ({
  device_id: 'node-001',
  reading_at: new Date(T0 + min * 60_000).toISOString(),
  level_cm,
});

describe('bbwsCard', () => {
  it('maps the newest row to value and time', () => {
    const c = bbwsCard([row(0, 99), row(-5, 97)], T0 + 60_000);
    expect(c).toEqual({ levelCm: 99, at: '2026-12-22T03:40:00.000Z', stale: false });
  });
  it('is null without rows', () => {
    expect(bbwsCard([])).toBeNull();
    expect(bbwsCard(undefined)).toBeNull();
  });
  it('shows negative levels as 0 cm', () => {
    expect(bbwsCard([row(0, -2)], T0)!.levelCm).toBe(0);
  });
  it('turns stale after 30 minutes', () => {
    expect(bbwsCard([row(0, 99)], T0 + BBWS_STALE_MS)!.stale).toBe(false);
    expect(bbwsCard([row(0, 99)], T0 + BBWS_STALE_MS + 1)!.stale).toBe(true);
  });
});

describe('bbwsHistory', () => {
  it('clamps negative levels to 0 cm', () => {
    expect(bbwsHistory([row(0, -2)])[0]!.level).toBe(0);
  });
  it('returns the 24h series in cm, oldest first', () => {
    const rows = [row(0, 99), row(-5, 97), row(-24 * 60 - 1, 50)];
    expect(bbwsHistory(rows)).toEqual([
      { timestamp: '2026-12-22T03:35:00.000Z', level: 97 },
      { timestamp: '2026-12-22T03:40:00.000Z', level: 99 },
    ]);
  });
});
