import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import Logs from './Logs';

const device = {
  id: 'node-001', name: 'Jembatan', waterLevel: 100, waterLevelText: '< 100 cm',
  threshold: { waspada: 100, siaga: 300, awas: 500 },
};
const histories = {
  'node-001': [
    { timestamp: '2026-12-20T12:00:00Z', waterLevel: 100, text: '< 100 cm', status: 'normal', source: 'kamera' },
    { timestamp: '2026-12-20T12:05:00Z', waterLevel: 470, text: '> 470 cm', status: 'bahaya', source: 'kamera' },
  ],
};

vi.mock('@/lib/liveDataContext', () => ({ useLiveData: () => ({ devices: [device], alerts: [], histories }) }));
vi.mock('@/components/AppLayout', () => ({ AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

describe('Logs (20 Des)', () => {
  it('uses the reading status and text, not a status derived from the board limit', () => {
    render(<Logs />);
    const rows = screen.getAllByRole('row').slice(1).map((r) => r.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/Bahaya.*> 470 cm/);
    expect(rows[1]).toMatch(/Normal.*< 100 cm/);
  });
});
