/** URL untuk iframe/video/HLS hanya boleh http(s); skema lain (javascript:, data:, rtsp:) ditolak. */
export function safeEmbedUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  try {
    const { protocol } = new URL(trimmed);
    return protocol === 'http:' || protocol === 'https:' ? trimmed : null;
  } catch {
    return null;
  }
}

/** Sandbox iframe live: tanpa allow-top-navigation, allow-forms, allow-popups. */
export const LIVE_IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';
