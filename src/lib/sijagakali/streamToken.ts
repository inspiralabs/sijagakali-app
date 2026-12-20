/**
 * Live CCTV (cctv.sijagakali.id) is only served with a short token from sijagakali-api (Boss 21 Des): other sites
 * that embed the stream get a "tidak punya izin" message. A fresh token is fetched for every play.
 */
const API_BASE = (import.meta.env.VITE_SIJAGAKALIAPI_URL ?? '').replace(/\/$/, '');

/** `src` with `?token=` for an HLS playlist; unchanged when it is no .m3u8 or the token cannot be fetched. */
export async function withStreamToken(src: string): Promise<string> {
  if (!/\.m3u8(\?|$)/i.test(src) || !API_BASE) return src;
  try {
    const res = await fetch(`${API_BASE}/api/cctv/stream-token`, { cache: 'no-store' });
    if (!res.ok) return src;
    const { token } = (await res.json()) as { token?: string };
    if (!token) return src;
    const url = new URL(src);
    url.searchParams.set('token', token);
    return url.toString();
  } catch {
    return src;
  }
}
