import { describe, it, expect } from 'vitest';
import raw from '../vercel.json?raw';

describe('vercel.json', () => {
  it('is valid JSON with the SPA rewrite and security headers', () => {
    const cfg = JSON.parse(raw);
    expect(cfg.rewrites[0].destination).toBe('/index.html');
    expect(cfg.rewrites[0].source).toContain('favicon\\.ico');
    const keys = cfg.headers[0].headers.map((h: { key: string }) => h.key);
    expect(keys).toContain('X-Frame-Options');
  });
});
