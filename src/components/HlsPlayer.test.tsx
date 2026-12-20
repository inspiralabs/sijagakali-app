import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

const hls = vi.hoisted(() => ({ instances: [] as Array<Record<string, ReturnType<typeof vi.fn>>> }));

vi.mock('hls.js', () => {
  class FakeHls {
    static isSupported = () => true;
    static Events = { ERROR: 'hlsError' };
    loadSource = vi.fn();
    attachMedia = vi.fn();
    on = vi.fn();
    destroy = vi.fn();
    constructor() {
      hls.instances.push(this as unknown as Record<string, ReturnType<typeof vi.fn>>);
    }
  }
  return { default: FakeHls };
});

vi.mock('@/lib/sijagakali/streamToken', () => ({ withStreamToken: async (src: string) => `${src}?token=T` }));

import { HlsPlayer, MAX_WATCH_MS } from './HlsPlayer';

/** Press play and let the token fetch (a resolved promise) finish. */
async function play() {
  fireEvent.click(screen.getByRole('button', { name: /putar live/i }));
  await act(async () => {});
}

const SRC = 'https://cctv-sijagakali.inspiralabs.id/cam-node-001/index.m3u8';

describe('HlsPlayer', () => {
  beforeEach(() => {
    hls.instances.length = 0;
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('does not load the stream until the user presses play', () => {
    render(<HlsPlayer src={SRC} />);
    expect(screen.getByRole('button', { name: /putar live/i })).toBeInTheDocument();
    expect(hls.instances).toHaveLength(0);
  });

  it('loads the stream on play, with the live token from the api', async () => {
    render(<HlsPlayer src={SRC} />);
    await play();
    expect(hls.instances).toHaveLength(1);
    expect(hls.instances[0].loadSource).toHaveBeenCalledWith(`${SRC}?token=T`);
  });

  it('auto-stops after MAX_WATCH_MS and offers to continue', async () => {
    render(<HlsPlayer src={SRC} />);
    await play();
    act(() => {
      vi.advanceTimersByTime(MAX_WATCH_MS);
    });
    expect(hls.instances[0].destroy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /lanjut menonton/i })).toBeInTheDocument();
  });

  it('destroys the stream on unmount', async () => {
    const { unmount } = render(<HlsPlayer src={SRC} />);
    await play();
    unmount();
    expect(hls.instances[0].destroy).toHaveBeenCalled();
  });

  it('shows "Kamera offline" on a fatal HLS error', async () => {
    render(<HlsPlayer src={SRC} />);
    await play();
    const onError = hls.instances[0].on.mock.calls[0][1] as (e: unknown, d: { fatal: boolean }) => void;
    act(() => onError('hlsError', { fatal: true }));
    expect(screen.getByText(/kamera offline/i)).toBeInTheDocument();
    expect(hls.instances[0].destroy).toHaveBeenCalled();
  });
});
