import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SijagakaliClient } from '../supabase';
import { fetchRecordings, downloadRecordingsZip } from './api';

describe('fetchRecordings', () => {
  it('selects and maps the person-detection columns', async () => {
    const q: Record<string, ReturnType<typeof vi.fn>> = {};
    for (const k of ['from', 'select', 'eq', 'gte', 'lt', 'order']) q[k] = vi.fn(() => q);
    q.limit = vi.fn().mockResolvedValue({
      data: [
        { id: 1, trigger: 'human', started_at: 's', ended_at: null, bytes: '10', status: 'uploaded', error: null,
          detect_status: 'person', person_count: 3, detect_image_path: 'detections/b/d/1.jpg' },
        { id: 2, trigger: 'siaga', started_at: 's', ended_at: null, bytes: null, status: 'uploaded', error: null },
      ],
      error: null,
    });
    const rows = await fetchRecordings(q as unknown as SijagakaliClient, 'b', 'd', '2026-12-01');
    expect(q.select.mock.calls[0][0]).toContain('detect_status, person_count, detect_image_path');
    expect(rows[0]).toMatchObject({ detectStatus: 'person', personCount: 3, detectImagePath: 'detections/b/d/1.jpg' });
    expect(rows[1]).toMatchObject({ detectStatus: null, personCount: null, detectImagePath: null });
  });
});

describe('downloadRecordingsZip', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('posts the ids and saves the ZIP under the server file name', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('PK', {
      status: 200,
      headers: { 'content-disposition': 'attachment; filename="rekaman-sijagakali-2026-12-18.zip"' },
    }));
    vi.stubGlobal('fetch', fetchMock);
    let saved = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved = this.download;
    });
    URL.createObjectURL = vi.fn(() => 'blob:zip');
    URL.revokeObjectURL = vi.fn();
    await downloadRecordingsZip('tok', ['a', 'b']);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/cctv\/recordings\/zip$/);
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body)).toEqual({ ids: ['a', 'b'] });
    expect(saved).toBe('rekaman-sijagakali-2026-12-18.zip');
  });

  it('throws the server message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Pilihan terlalu besar' }), { status: 413 })));
    await expect(downloadRecordingsZip('tok', ['a'])).rejects.toThrow('Pilihan terlalu besar');
  });
});
