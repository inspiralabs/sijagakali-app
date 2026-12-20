import { describe, it, expect } from 'vitest';
import { safeEmbedUrl } from './safeUrl';

describe('safeEmbedUrl', () => {
  it('keeps http and https', () => {
    expect(safeEmbedUrl('https://cctv.sijagakali.id/cam-node-001/index.m3u8')).toBe(
      'https://cctv.sijagakali.id/cam-node-001/index.m3u8',
    );
    expect(safeEmbedUrl('http://10.0.0.5/live')).toBe('http://10.0.0.5/live');
  });
  it.each(['javascript:alert(1)', 'data:text/html,<script>1</script>', 'rtsp://10.0.0.5/s', 'not a url', '', '  ', null, undefined])(
    'rejects %s',
    (u) => expect(safeEmbedUrl(u)).toBeNull(),
  );
});
