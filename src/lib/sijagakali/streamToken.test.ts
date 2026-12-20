import { describe, it, expect, vi, afterEach } from 'vitest';

vi.stubEnv('VITE_SIJAGAKALIAPI_URL', 'https://api.test');
const { withStreamToken } = await import('./streamToken');
const SRC = 'https://cctv.sijagakali.id/cam-node-001/index.m3u8';

describe('withStreamToken', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('appends the token from the api to the HLS playlist', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ token: '123.abc', expiresIn: 600 })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await withStreamToken(SRC)).toBe(`${SRC}?token=123.abc`);
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/api/cctv/stream-token', { cache: 'no-store' });
  });

  it('keeps the URL when the api fails or the source is no HLS playlist', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('x', { status: 503 })));
    expect(await withStreamToken(SRC)).toBe(SRC);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect(await withStreamToken(SRC)).toBe(SRC);
    expect(await withStreamToken('https://x.test/clip.mp4')).toBe('https://x.test/clip.mp4');
  });
});
