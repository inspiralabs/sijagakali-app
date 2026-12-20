import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import type { Device, WaterReading } from '@/lib/types';
import { WaterChart } from './WaterChart';

describe('WaterChart header (20 Des)', () => {
  it('shows the last point text and its real status', () => {
    const d = { id: 'node-001', name: 'Jembatan', threshold: { waspada: 100, siaga: 300, awas: 500 } } as Device;
    const hist: WaterReading[] = [{ timestamp: '2026-12-20T12:00:00Z', waterLevel: 100, text: '< 100 cm', status: 'normal' }];
    const text = render(<WaterChart devices={[d]} histories={{ 'node-001': hist }} fixedDeviceId="node-001" />).container.textContent;
    expect(text).toMatch(/< 100 cmNormal/);
  });
});
