import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { Recording } from '@/lib/recording/types';

const mocks = vi.hoisted(() => ({
  fetchRecordings: vi.fn(),
  getClipUrl: vi.fn(),
  deleteRecordings: vi.fn(),
  downloadRecordingsZip: vi.fn(),
  getSignedUrl: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  supabase: { current: {} as object | null },
  live: { devices: [{ id: 'dev1', name: 'Kali Bojong', deploymentSlug: 'bojong' }] as object[], devicesLoaded: true },
}));

vi.mock('@/lib/recording/api', () => ({
  fetchRecordings: mocks.fetchRecordings,
  getClipUrl: mocks.getClipUrl,
  deleteRecordings: mocks.deleteRecordings,
  downloadRecordingsZip: mocks.downloadRecordingsZip,
}));
vi.mock('@/lib/sijagakali/signedUrlCache', () => ({ getSignedUrl: mocks.getSignedUrl }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => mocks.supabase.current }));
vi.mock('@/lib/authContext', () => ({ useAuth: () => ({ accessToken: 'tok' }) }));
vi.mock('@/lib/liveDataContext', () => ({
  useLiveData: () => mocks.live,
}));
vi.mock('@/components/AppLayout', () => ({ AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

import Recordings, { failureLabel, formatDuration, formatSize, groupRows } from './Recordings';

const rec = (over: Partial<Recording>): Recording => ({
  id: 'r1',
  trigger: 'human',
  startedAt: '2026-11-29T07:32:00Z',
  endedAt: '2026-11-29T07:33:20Z',
  bytes: 5_200_000,
  status: 'uploaded',
  error: null,
  detectStatus: null,
  personCount: null,
  detectImagePath: null,
  ...over,
});

describe('format helpers', () => {
  it('formats duration', () => {
    expect(formatDuration('2026-11-29T07:32:00Z', '2026-11-29T07:33:20Z')).toBe('1 mnt 20 dtk');
    expect(formatDuration('2026-11-29T07:32:00Z', '2026-11-29T07:32:45Z')).toBe('45 dtk');
    expect(formatDuration('2026-11-29T07:32:00Z', '2026-11-29T07:34:00Z')).toBe('2 mnt');
  });
  it('formats size', () => {
    expect(formatSize(5_200_000)).toBe('5,2 MB');
  });
});

describe('failure labels', () => {
  it('maps backend error strings to plain words', () => {
    expect(failureLabel('ffmpeg berhenti')).toBe('kamera tidak tersambung');
    expect(failureLabel('klip kosong')).toBe('kamera tidak tersambung');
    expect(failureLabel('rtsp://cam: Connection timed out')).toBe('kamera tidak tersambung');
    expect(failureLabel('upload gagal: R2 503')).toBe('gagal diunggah');
    expect(failureLabel('recorder restart')).toBe('terputus saat server dimulai ulang');
    expect(failureLabel(null)).toBe('gagal');
    expect(failureLabel('  ')).toBe('gagal');
  });

  it('broken video from the site is not a disconnected camera', () => {
    const real = '[h264 @ 0x5a88795ae400] cabac decode of qscale diff failed at 25 22\n[h264 @ 0x5a88795ae400] error while decoding MB 25 22';
    expect(failureLabel(real)).toBe('video dari kamera terputus-putus');
    expect(failureLabel('rtsp://cam: Invalid data found when processing input')).toBe('video dari kamera terputus-putus');
    expect(failureLabel('[h264 @ 0x1] corrupt input packet')).toBe('video dari kamera terputus-putus');
  });

  it('groups consecutive failures with the same label only', () => {
    const f = (id: string, error: string) => rec({ id, status: 'failed', error });
    const g = groupRows([f('1', 'ffmpeg berhenti'), f('2', 'klip kosong'), rec({ id: '3' }), f('4', 'ffmpeg berhenti'), f('5', 'upload gagal: x')]);
    expect(g.map((x) => x.map((r) => r.id))).toEqual([['1', '2'], ['3'], ['4'], ['5']]);
  });
});

describe('Recordings page', () => {
  beforeEach(() => {
    mocks.fetchRecordings.mockReset();
    mocks.getClipUrl.mockReset();
    mocks.getSignedUrl.mockReset();
    mocks.toastError.mockReset();
    mocks.supabase.current = {};
    mocks.live.devices = [{ id: 'dev1', name: 'Kali Bojong', deploymentSlug: 'bojong' }];
    mocks.live.devicesLoaded = true;
  });
  afterEach(cleanup);

  it('lists recordings with trigger and status labels', async () => {
    mocks.fetchRecordings.mockResolvedValue([
      rec({ id: 'a' }),
      rec({ id: 'b', trigger: 'siaga', status: 'recording', endedAt: null, bytes: null }),
      rec({ id: 'c', status: 'failed', error: 'upload gagal: R2 down', endedAt: null, bytes: null }),
    ]);
    render(<Recordings />);
    expect(await screen.findAllByText('Orang')).toHaveLength(2);
    expect(screen.getByText('Siaga')).toBeInTheDocument();
    expect(screen.getByText('sedang merekam…')).toBeInTheDocument();
    expect(screen.getByText('gagal diunggah')).toHaveAttribute('title', 'upload gagal: R2 down');
    expect(screen.getAllByText('14.32')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /Putar/ })).toHaveLength(1);
    expect(mocks.fetchRecordings).toHaveBeenCalledWith(expect.anything(), 'bojong', 'dev1', expect.stringMatching(/^\d{4}-\d\d-\d\d$/));
  });

  it('collapses repeated camera failures into one line', async () => {
    const f = (id: string, startedAt: string, error: string) => rec({ id, startedAt, status: 'failed', error, endedAt: null, bytes: null });
    mocks.fetchRecordings.mockResolvedValue([
      f('x3', '2026-11-29T03:10:00Z', 'Connection refused'),
      f('x2', '2026-11-29T02:40:00Z', 'ffmpeg berhenti'),
      f('x1', '2026-11-29T02:05:00Z', 'ffmpeg berhenti'),
    ]);
    render(<Recordings />);
    const line = await screen.findByText('kamera tidak tersambung · 3 kali · 09.05–10.10');
    expect(line).toHaveAttribute('title', 'Connection refused\nffmpeg berhenti');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('plays a clip inline', async () => {
    mocks.fetchRecordings.mockResolvedValue([rec({ id: 'a' })]);
    mocks.getClipUrl.mockResolvedValue({ url: 'https://r2/x.mp4', expiresIn: 300 });
    const { container } = render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: /Putar rekaman 14\.32/ }));
    await waitFor(() => expect(container.querySelector('video')).toBeInTheDocument());
    expect(mocks.getClipUrl).toHaveBeenCalledWith('tok', 'a', false);
    expect(container.querySelector('video')).toHaveAttribute('src', 'https://r2/x.mp4');
  });

  it('shows the API error in a toast when play fails', async () => {
    mocks.fetchRecordings.mockResolvedValue([rec({ id: 'a' })]);
    mocks.getClipUrl.mockRejectedValue(new Error('R2 belum dikonfigurasi'));
    const { container } = render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: /Putar rekaman/ }));
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith('R2 belum dikonfigurasi'));
    expect(container.querySelector('video')).toBeNull();
  });

  it('fetches a download URL on click', async () => {
    mocks.fetchRecordings.mockResolvedValue([rec({ id: 'a' })]);
    mocks.getClipUrl.mockResolvedValue({ url: 'https://r2/x.mp4?dl=1', expiresIn: 300 });
    const original = window.location;
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true, configurable: true });
    render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: /Unduh rekaman 14\.32/ }));
    await waitFor(() => expect(window.location.href).toBe('https://r2/x.mp4?dl=1'));
    expect(mocks.getClipUrl).toHaveBeenCalledWith('tok', 'a', true);
    Object.defineProperty(window, 'location', { value: original, writable: true, configurable: true });
  });

  it('shows the person count and opens the detection photo', async () => {
    mocks.fetchRecordings.mockResolvedValue([
      rec({ id: 'a', detectStatus: 'person', personCount: 2, detectImagePath: 'detections/bojong/dev1/a.jpg' }),
      rec({ id: 'b', detectStatus: 'running' }),
      rec({ id: 'c', detectStatus: 'none' }),
    ]);
    mocks.getSignedUrl.mockResolvedValue('https://storage/a.jpg');
    render(<Recordings />);
    expect(await screen.findByText('2 orang')).toBeInTheDocument();
    expect(screen.getByText('Memeriksa…')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Foto/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Foto orang 14.32' }));
    expect(await screen.findByRole('img', { name: 'Foto orang · 14.32' })).toHaveAttribute('src', 'https://storage/a.jpg');
    expect(mocks.getSignedUrl).toHaveBeenCalledWith('detections/bojong/dev1/a.jpg');
  });

  it('toasts when the detection photo cannot be opened', async () => {
    mocks.fetchRecordings.mockResolvedValue([rec({ id: 'a', detectStatus: 'person', personCount: 1, detectImagePath: 'x.jpg' })]);
    mocks.getSignedUrl.mockResolvedValue(null);
    render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: /Foto orang/ }));
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith('Foto tidak bisa dibuka'));
  });

  it('shows empty text', async () => {
    mocks.fetchRecordings.mockResolvedValue([]);
    render(<Recordings />);
    expect(await screen.findByText('Belum ada rekaman pada tanggal ini.')).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    mocks.fetchRecordings.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce([]);
    render(<Recordings />);
    expect(await screen.findByText('Gagal memuat rekaman: boom')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Belum ada rekaman pada tanggal ini.')).toBeInTheDocument();
  });

  it('keeps loading while devices are still loading', () => {
    mocks.live.devices = [];
    mocks.live.devicesLoaded = false;
    render(<Recordings />);
    expect(screen.getByText('Memuat rekaman…')).toBeInTheDocument();
    expect(screen.queryByText(/Belum ada/)).toBeNull();
    expect(mocks.fetchRecordings).not.toHaveBeenCalled();
  });

  it('says there are no devices when the list is empty', async () => {
    mocks.live.devices = [];
    render(<Recordings />);
    expect(await screen.findByText('Belum ada perangkat.')).toBeInTheDocument();
    expect(screen.queryByText('Belum ada rekaman pada tanggal ini.')).toBeNull();
  });

  it('shows an error with retry when supabase is not configured', async () => {
    mocks.supabase.current = null;
    render(<Recordings />);
    expect(await screen.findByText('Gagal memuat rekaman.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument();
  });
});

describe('tanggal (kalender)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-20T05:00:00Z')); // 12.00 WIB, Minggu
    mocks.fetchRecordings.mockReset().mockResolvedValue([]);
    mocks.supabase.current = {};
    mocks.live.devices = [{ id: 'dev1', name: 'Kali Bojong', deploymentSlug: 'bojong' }];
    mocks.live.devicesLoaded = true;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows today in Indonesian on the trigger', async () => {
    render(<Recordings />);
    expect(await screen.findByRole('button', { name: 'Tanggal' })).toHaveTextContent('Min, 20 Des 2026');
    await waitFor(() => expect(mocks.fetchRecordings).toHaveBeenCalledWith(expect.anything(), 'bojong', 'dev1', '2026-12-20'));
  });

  it('picking a day loads that day and future days are disabled', async () => {
    render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: 'Tanggal' }));
    expect(await screen.findByRole('gridcell', { name: '21' })).toBeDisabled();
    fireEvent.click(screen.getByRole('gridcell', { name: '18' }));
    await waitFor(() => expect(mocks.fetchRecordings).toHaveBeenLastCalledWith(expect.anything(), 'bojong', 'dev1', '2026-12-18'));
    await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());
    expect(screen.getByRole('button', { name: 'Tanggal' })).toHaveTextContent('Jum, 18 Des 2026');
  });
});

describe('pilih, hapus, unduh ZIP (Boss 18 Des)', () => {
  const day = () => [
    rec({ id: 'a', trigger: 'bahaya', startedAt: '2026-12-18T15:40:00Z', endedAt: '2026-12-18T15:42:00Z', bytes: 7_000_000 }),
    rec({ id: 'b', trigger: 'waspada', startedAt: '2026-12-18T15:44:00Z', endedAt: '2026-12-18T15:46:00Z', bytes: 7_000_000 }),
    rec({ id: 'c', trigger: 'waspada', status: 'recording', startedAt: '2026-12-18T15:50:00Z', endedAt: null, bytes: null }),
  ];
  beforeEach(() => {
    mocks.fetchRecordings.mockReset().mockResolvedValue(day());
    mocks.deleteRecordings.mockReset().mockResolvedValue({ deleted: ['a', 'b'], skipped: [], failed: [] });
    mocks.downloadRecordingsZip.mockReset().mockResolvedValue(undefined);
    mocks.toastSuccess.mockReset();
    mocks.toastError.mockReset();
    mocks.supabase.current = {};
    mocks.live.devices = [{ id: 'dev1', name: 'Kali Bojong', deploymentSlug: 'bojong' }];
    mocks.live.devicesLoaded = true;
  });
  afterEach(cleanup);
  const pick = async (name: RegExp) => fireEvent.click(await screen.findByRole('checkbox', { name }));

  it('selecting two clips shows the count and total size', async () => {
    render(<Recordings />);
    await pick(/Pilih rekaman 22\.40/);
    await pick(/Pilih rekaman 22\.44/);
    expect(screen.getByText('2 dipilih · 14,0 MB')).toBeInTheDocument();
  });

  it('a clip still recording cannot be selected', async () => {
    render(<Recordings />);
    expect(await screen.findByRole('checkbox', { name: /22\.50 belum bisa dipilih/ })).toBeDisabled();
  });

  it('Pilih semua selects only finished clips', async () => {
    render(<Recordings />);
    await pick(/^Pilih semua/);
    expect(screen.getByText('2 dipilih · 14,0 MB')).toBeInTheDocument();
  });

  it('Hapus asks first, then deletes the selected ids and reloads', async () => {
    render(<Recordings />);
    await pick(/Pilih rekaman 22\.40/);
    await pick(/Pilih rekaman 22\.44/);
    fireEvent.click(screen.getByRole('button', { name: 'Hapus (2)' }));
    expect(await screen.findByText('Hapus 2 rekaman (14,0 MB)? Tidak bisa dibatalkan.')).toBeInTheDocument();
    expect(mocks.deleteRecordings).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Ya, hapus' }));
    await waitFor(() => expect(mocks.deleteRecordings).toHaveBeenCalledWith('tok', ['a', 'b']));
    await waitFor(() => expect(mocks.fetchRecordings).toHaveBeenCalledTimes(2));
    expect(mocks.toastSuccess).toHaveBeenCalledWith('2 rekaman dihapus');
  });

  it('the trash button deletes just that clip after confirming', async () => {
    mocks.deleteRecordings.mockResolvedValue({ deleted: ['a'], skipped: [], failed: [] });
    render(<Recordings />);
    fireEvent.click(await screen.findByRole('button', { name: /Hapus rekaman 22\.40/ }));
    expect(await screen.findByText('Hapus 1 rekaman (7,0 MB)? Tidak bisa dibatalkan.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ya, hapus' }));
    await waitFor(() => expect(mocks.deleteRecordings).toHaveBeenCalledWith('tok', ['a']));
  });

  it('Unduh ZIP sends the selected ids', async () => {
    render(<Recordings />);
    await pick(/Pilih rekaman 22\.40/);
    fireEvent.click(screen.getByRole('button', { name: 'Unduh ZIP (1)' }));
    await waitFor(() => expect(mocks.downloadRecordingsZip).toHaveBeenCalledWith('tok', ['a']));
  });
});
