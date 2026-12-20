import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({ session: null as { access_token: string } | null }));

vi.mock('@/lib/supabase', () => ({
  getSupabase: () => ({ auth: { getSession: async () => ({ data: { session: mocks.session } }) } }),
}));

vi.stubEnv('VITE_SIJAGAKALIAPI_URL', 'https://api.test');

describe('getSignedUrl', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.resetModules();
    fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ signedUrl: 'https://s/x', expiresIn: 60 }) }));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends the session access token as bearer', async () => {
    mocks.session = { access_token: 'tok-1' };
    const { getSignedUrl } = await import('./signedUrlCache');
    expect(await getSignedUrl('a/b.jpg')).toBe('https://s/x');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/cctv/signed-url?path=a%2Fb.jpg');
    expect(init.headers.Authorization).toBe('Bearer tok-1');
  });

  it('omits Authorization without a session', async () => {
    mocks.session = null;
    const { getSignedUrl } = await import('./signedUrlCache');
    await getSignedUrl('c/d.jpg');
    expect(fetchMock.mock.calls[0][1]).toBeUndefined();
  });
});
