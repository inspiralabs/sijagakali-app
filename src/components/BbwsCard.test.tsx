import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { BbwsCard } from './BbwsCard';
import { mergeBbws, type ChartPoint } from './WaterChart';

afterEach(cleanup);

const T0 = Date.parse('2026-12-22T03:40:00Z'); // 10.40 WIB
const rows = [{ device_id: 'node-001', reading_at: new Date(T0).toISOString(), level_cm: 99 }];

describe('BbwsCard', () => {
  it('shows value, time and source, in cm only', () => {
    const text = render(<BbwsCard rows={rows} now={T0 + 60_000} />).container.textContent ?? '';
    expect(text).toContain('Data BBWS Ciliwung Cisadane');
    expect(text).toContain('Sumber: BBWS Ciliwung Cisadane');
    expect(text).toMatch(/99\s*cm/);
    expect(text).toContain('pukul 10.40 WIB');
    expect(text).not.toMatch(/mdpl|belum diperbarui/);
  });
  it('shows level -2 as 0 cm, never a minus sign', () => {
    const text = render(<BbwsCard rows={[{ ...rows[0]!, level_cm: -2 }]} now={T0} />).container.textContent ?? '';
    expect(text).toMatch(/0\s*cm/);
    expect(text).not.toContain('-');
  });
  it('marks stale data', () => {
    const text = render(<BbwsCard rows={rows} now={T0 + 31 * 60_000} />).container.textContent ?? '';
    expect(text).toContain('Data belum diperbarui');
  });
  it('renders nothing without rows', () => {
    expect(render(<BbwsCard rows={[]} />).container.textContent).toBe('');
  });
});

describe('mergeBbws', () => {
  const pt = (sec: number, level: number): ChartPoint => ({
    time: 'x',
    timestamp: new Date(T0 + sec * 1000).toISOString(),
    level,
  });
  it('joins a BBWS point to the nearest chart point and adds the rest in time order', () => {
    const out = mergeBbws(
      [pt(-60, 100), pt(240, 110)],
      [
        { timestamp: new Date(T0).toISOString(), level: 99 },
        { timestamp: new Date(T0 + 600_000).toISOString(), level: 101 },
      ]
    );
    expect(out.map((p) => [p.level ?? null, p.bbws ?? null])).toEqual([
      [100, 99],
      [110, null],
      [null, 101],
    ]);
  });
  it('leaves points untouched without a BBWS series', () => {
    const pts = [pt(0, 100)];
    expect(mergeBbws(pts, [])).toBe(pts);
  });
});
