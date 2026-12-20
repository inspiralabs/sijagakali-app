import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, afterEach } from 'vitest';
import type { Device } from '@/lib/types';
import { DeviceCard } from './DeviceCard';
import { CctvPanel } from './CctvPanel';

vi.mock('@/lib/sijagakali/signedUrlCache', () => ({ getSignedUrl: vi.fn(async () => null) }));

const device: Device = {
  id: 'node-001', name: 'Jembatan', location: 'Jembatan', mac: 'x', lat: 0, lng: 0,
  waterLevel: 100, waterSource: 'kamera', waterLevelText: '< 100 cm', maxCapacity: 600,
  threshold: { waspada: 100, siaga: 300, awas: 500 }, battery: 0, rssi: 0, reportInterval: 60,
  status: 'normal', lastSeen: new Date().toISOString(),
};

function view(publicView: boolean) {
  return render(
    <MemoryRouter>
      <DeviceCard device={device} publicView={publicView} embedCctv={false} />
      <CctvPanel devices={[device]} publicView={publicView} />
    </MemoryRouter>
  ).container.textContent ?? '';
}

afterEach(cleanup);

describe('camera labels (20 Des)', () => {
  it('public views never name the camera or AI', () => {
    const text = view(true);
    expect(screen.getAllByText('< 100 cm').length).toBeGreaterThan(0);
    expect(text).toMatch(/Diperbarui pukul/);
    expect(text).toMatch(/Level air saat ini:/);
    expect(text).not.toMatch(/dibaca kamera|\bAI\b/i);
  });
  it('admin views keep the camera as source, without AI', () => {
    const text = view(false);
    expect(text).toMatch(/Dibaca kamera pukul/);
    expect(text).toMatch(/Level air saat ini \(dibaca kamera\):/);
    expect(text).not.toMatch(/\bAI\b/);
  });
});
