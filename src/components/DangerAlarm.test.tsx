import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { Device } from '@/lib/types';
import { DangerAlarm } from './DangerAlarm';

describe('DangerAlarm (20 Des)', () => {
  it('shows "> 470 cm" above the board, in the banner and the browser notification', () => {
    const notify = vi.fn();
    vi.stubGlobal('Notification', Object.assign(notify, { permission: 'granted', requestPermission: vi.fn() }));
    const d = {
      id: 'node-001', name: 'Jembatan', location: 'Bojong', status: 'bahaya', waterLevel: 470, waterLevelText: '> 470 cm',
    } as Device;
    render(<DangerAlarm devices={[d]} />);
    expect(screen.getByText('Jembatan (> 470 cm)')).toBeTruthy();
    expect(notify.mock.calls[0][1].body).toContain('Level air > 470 cm');
    vi.unstubAllGlobals();
  });
});
