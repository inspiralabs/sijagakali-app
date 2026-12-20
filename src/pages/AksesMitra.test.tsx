import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { Partner } from '@/lib/partners/api';

const mocks = vi.hoisted(() => ({
  listPartners: vi.fn(),
  createPartner: vi.fn(),
  updatePartner: vi.fn(),
  deletePartner: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/lib/partners/api', async (orig) => ({
  ...(await orig<typeof import('@/lib/partners/api')>()),
  listPartners: mocks.listPartners,
  createPartner: mocks.createPartner,
  updatePartner: mocks.updatePartner,
  deletePartner: mocks.deletePartner,
}));
vi.mock('@/lib/authContext', () => ({ useAuth: () => ({ accessToken: 'tok' }) }));
vi.mock('@/lib/liveDataContext', () => ({
  useLiveData: () => ({ devices: [{ id: 'node-001', name: 'Jembatan PT Wika' }] }),
}));
vi.mock('@/components/AppLayout', () => ({ AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

import AksesMitra from './AksesMitra';

const partner = (over: Partial<Partner> = {}): Partner => ({
  id: 'p1',
  name: 'Desa Pantau',
  domains: ['pantau-sungai.htw.my.id'],
  device_id: 'node-001',
  code: 'abc',
  max_watch_min: 15,
  expires_at: null,
  revoked_at: null,
  play_count: 3,
  last_used_at: null,
  created_at: '2026-12-21T00:00:00Z',
  embed_url: 'https://api.sijagakali.id/embed/node-001?mitra=abc',
  active: true,
  ...over,
});

beforeEach(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
  mocks.listPartners.mockResolvedValue({ partners: [partner()] });
  mocks.createPartner.mockResolvedValue({ partner: partner() });
  mocks.updatePartner.mockResolvedValue({ partner: partner() });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AksesMitra', () => {
  it('lists a partner with its status', async () => {
    mocks.listPartners.mockResolvedValue({
      partners: [
        partner(),
        partner({ id: 'p2', name: 'Mitra B', active: false, revoked_at: '2026-12-21T01:00:00Z' }),
        partner({ id: 'p3', name: 'Mitra C', active: false, expires_at: '2026-12-01T00:00:00Z' }),
      ],
    });
    render(<AksesMitra />);
    expect(await screen.findByText('Desa Pantau')).toBeInTheDocument();
    expect(screen.getAllByText('pantau-sungai.htw.my.id')[0]).toBeInTheDocument();
    expect(screen.getByText('Aktif')).toBeInTheDocument();
    expect(screen.getByText('Dicabut')).toBeInTheDocument();
    expect(screen.getByText('Kedaluwarsa')).toBeInTheDocument();
    expect(mocks.listPartners).toHaveBeenCalledWith('tok');
  });

  it('add form posts the body with 15 minutes by default', async () => {
    render(<AksesMitra />);
    await screen.findByText('Desa Pantau');
    fireEvent.click(screen.getByRole('button', { name: /Tambah Mitra/ }));
    fireEvent.change(await screen.findByLabelText('Nama instansi'), { target: { value: ' Mitra Baru ' } });
    fireEvent.change(screen.getByLabelText('Domain website'), { target: { value: 'a.example.com, b.example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tambahkan' }));
    await waitFor(() =>
      expect(mocks.createPartner).toHaveBeenCalledWith('tok', {
        name: 'Mitra Baru',
        domains: ['a.example.com', 'b.example.com'],
        device_id: 'node-001',
        max_watch_min: 15,
        expires_at: null,
      }),
    );
  });

  it('"Tanpa batas" posts max_watch_min null', async () => {
    render(<AksesMitra />);
    await screen.findByText('Desa Pantau');
    fireEvent.click(screen.getByRole('button', { name: /Tambah Mitra/ }));
    fireEvent.change(await screen.findByLabelText('Nama instansi'), { target: { value: 'X' } });
    fireEvent.change(screen.getByLabelText('Domain website'), { target: { value: 'x.example.com' } });
    const trigger = screen.getByRole('combobox', { name: 'Batas tonton per putar' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.click(await screen.findByRole('option', { name: 'Tanpa batas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tambahkan' }));
    await waitFor(() => expect(mocks.createPartner).toHaveBeenCalled());
    expect(mocks.createPartner.mock.calls[0][1].max_watch_min).toBeNull();
  });

  it('"Salin kode embed" copies the iframe with the embed_url', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<AksesMitra />);
    fireEvent.click(await screen.findByRole('button', { name: /Salin kode embed/ }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        '<iframe src="https://api.sijagakali.id/embed/node-001?mitra=abc" width="640" height="360" style="border:0" allow="autoplay; fullscreen" allowfullscreen></iframe>',
      ),
    );
  });

  it('Cabut sends PATCH revoked true', async () => {
    render(<AksesMitra />);
    fireEvent.click(await screen.findByRole('button', { name: /Cabut/ }));
    await waitFor(() => expect(mocks.updatePartner).toHaveBeenCalledWith('tok', 'p1', { revoked: true }));
  });
});
