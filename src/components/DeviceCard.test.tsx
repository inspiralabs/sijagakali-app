import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, afterEach } from 'vitest';
import type { Device } from '@/lib/types';
import { DeviceCard } from './DeviceCard';
import { CctvPanel } from './CctvPanel';
import deviceCardSource from './DeviceCard.tsx?raw';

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

vi.mock('@/components/HlsPlayer', () => ({ HlsPlayer: ({ src }: { src: string }) => <div data-testid="hls" data-src={src} /> }));

const HLS = 'https://cctv.sijagakali.id/cam-node-001/index.m3u8';
const YT = 'https://www.youtube.com/embed/abc';

function renderLive(kind: 'card' | 'panel', cctvUrl: string) {
  const d = { ...device, cctvUrl };
  const ui = kind === 'card' ? <DeviceCard device={d} publicView /> : <CctvPanel devices={[d]} publicView />;
  const r = render(<MemoryRouter>{ui}</MemoryRouter>);
  fireEvent.click(screen.getAllByRole('button', { name: /Live/ })[0]);
  return r;
}

describe.each(['card', 'panel'] as const)('live stream URL hardening, %s (20 Des audit)', (kind) => {
  it('javascript: URL renders no iframe or video and shows the no-stream state', () => {
    const { container } = renderLive(kind, 'javascript:alert(1)');
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getAllByText(/(Live )?[Ss]tream belum dikonfigurasi/).length).toBeGreaterThan(0);
  });
  it('https m3u8 goes to HlsPlayer', () => {
    renderLive(kind, HLS);
    expect(screen.getByTestId('hls').dataset.src).toBe(HLS);
  });
  it('YouTube iframe is sandboxed without referrer', () => {
    const { container } = renderLive(kind, YT);
    const f = container.querySelector('iframe')!;
    expect(f.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin allow-presentation');
    expect(f.getAttribute('referrerpolicy')).toBe('no-referrer');
  });
});

describe('DeviceCard source', () => {
  it('no longer has an empty regex alternative', () => {
    expect(deviceCardSource).not.toMatch(/\|\/i\.test/);
    expect(deviceCardSource).not.toContain('rtsp:|youtube');
  });
});
