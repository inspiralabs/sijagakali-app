import Wave from 'react-wavify';
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Device, STATUS_CONFIG, STALE_HEX } from '@/lib/types';
import { useDataFreshness } from '@/lib/deviceStatus';
import { StatusBadge } from './StatusBadge';
import { Card } from '@/components/ui/card';
import { Camera, Video, VideoOff, Settings } from 'lucide-react';
import { getSignedUrl } from '@/lib/sijagakali/signedUrlCache';
import { safeEmbedUrl, LIVE_IFRAME_SANDBOX } from '@/lib/sijagakali/safeUrl';
import { formatWIB, cn } from '@/lib/utils';
import { HlsPlayer } from '@/components/HlsPlayer';
import { WeatherDeviceInline } from '@/components/WeatherDeviceInline';
import type { WeatherBatchItem } from '@/lib/sijagakali/fetchWeather';

interface DeviceCardProps {
  device: Device;
  /** Dashboard publik: kartu setinggi, tanpa pintasan admin ke pengaturan perangkat. */
  publicView?: boolean;
  /** Jika false, blok snapshot/live CCTV disembunyikan (mis. admin punya section Pantau CCTV terpisah). */
  embedCctv?: boolean;
  /** Data cuaca BMKG untuk titik ini. */
  weatherItem?: WeatherBatchItem | null;
  weatherLoading?: boolean;
  weatherError?: Error | null;
  showAdminWeatherHints?: boolean;
  className?: string;
}

function CctvSnapshot({ device }: { device: Device }) {
  const [src, setSrc] = useState<string | null>(device.cctvSignedUrl ?? null);
  const [loading, setLoading] = useState(false);
  const prevPath = useRef<string | null | undefined>(null);

  useEffect(() => {
    if (device.cctvImagePath === prevPath.current) return;
    prevPath.current = device.cctvImagePath;
    if (!device.cctvImagePath) { setSrc(null); return; }
    setLoading(true);
    setSrc(null);
    getSignedUrl(device.cctvImagePath).then((url) => {
      setSrc(url);
      setLoading(false);
    });
  }, [device.cctvImagePath]);

  // Gunakan cctvSignedUrl dari context jika sudah direfresh
  useEffect(() => {
    if (device.cctvSignedUrl) setSrc(device.cctvSignedUrl);
  }, [device.cctvSignedUrl]);

  if (!device.cctvImagePath && !src) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-secondary flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <Camera className="mx-auto mb-1 h-8 w-8 opacity-40" />
          <p className="text-xs">Belum ada gambar CCTV</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary animate-pulse">
          <Camera className="h-8 w-8 text-muted-foreground opacity-50" />
        </div>
      )}
      {src && (
        <>
          <img
            src={src}
            alt={`Snapshot CCTV — ${device.name}`}
            className="h-full w-full object-cover"
            onError={() => setSrc(null)}
          />
          {device.cctvCapturedAt && (
            <span className="absolute bottom-1.5 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white/90 font-mono">
              {formatWIB(device.cctvCapturedAt)}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function CctvLiveStream({ device, publicView }: { device: Device; publicView?: boolean }) {
  const url = safeEmbedUrl(device.cctvUrl);

  if (!url) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-secondary flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <VideoOff className="mx-auto mb-1 h-8 w-8 opacity-40" />
          <p className="text-xs">Live stream belum dikonfigurasi</p>
          {publicView ? (
            <Link to="/login" className="mt-1 inline-block text-[10px] text-primary underline">
              Masuk admin untuk mengatur perangkat
            </Link>
          ) : (
            <Link
              to={`/devices/${device.id}/settings`}
              className="mt-1 inline-block text-[10px] text-primary underline"
            >
              Atur di Pengaturan Perangkat
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (/\.m3u8/i.test(url)) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        <HlsPlayer src={url} />
      </div>
    );
  }

  // Iframe untuk embed (mis. YouTube), video untuk MP4 langsung
  const isIframe = !/\.mp4|\.m3u8/i.test(url);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
      {isIframe ? (
        <iframe
          src={url}
          title={`Live CCTV — ${device.name}`}
          className="h-full w-full border-0"
          allow="autoplay; fullscreen"
          sandbox={LIVE_IFRAME_SANDBOX}
          referrerPolicy="no-referrer"
        />
      ) : (
        <video
          src={url}
          className="h-full w-full object-cover"
          autoPlay
          muted
          playsInline
          controls
          onError={(e) => {
            (e.target as HTMLVideoElement).style.display = 'none';
          }}
        />
      )}
      <span className="absolute top-1.5 right-2 inline-flex items-center gap-1 rounded bg-red-600/90 px-1.5 py-0.5 text-[9px] font-semibold text-white animate-pulse">
        <span className="h-1.5 w-1.5 rounded-full bg-white inline-block" />
        LIVE
      </span>
    </div>
  );
}

export function DeviceCard({
  device,
  publicView = false,
  embedCctv = true,
  weatherItem,
  weatherLoading,
  weatherError,
  showAdminWeatherHints = false,
  className,
}: DeviceCardProps) {
  const config = STATUS_CONFIG[device.status];
  const freshness = useDataFreshness(device, publicView);
  const hex = freshness.current ? config.hex : STALE_HEX;
  const levelPct = Math.min((device.waterLevel / device.maxCapacity) * 100, 100);
  const waveHeight = Math.max(10, levelPct * 0.6);
  const waveSpeed = device.status === 'bahaya' ? 0.15 : device.status === 'siaga' ? 0.2 : 0.3;

  const [cctvTab, setCctvTab] = useState<'snapshot' | 'live'>('snapshot');

  return (
    <Card
      className={cn(
        'relative overflow-hidden border-l-4 bg-card',
        publicView && 'flex h-full min-h-0 flex-col shadow-sm',
        className
      )}
      style={{ borderLeftColor: hex }}
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between p-4 pb-2">
        <div>
          <h3 className="font-semibold text-foreground">{device.name}</h3>
          <p className="text-xs text-muted-foreground">{device.location}</p>
          <p
            className={cn('mt-0.5 text-[11px]', freshness.current ? 'text-muted-foreground' : 'font-medium')}
            style={freshness.current ? undefined : { color: STALE_HEX }}
          >
            {freshness.label}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={device.status} stale={!freshness.current} />
          {!publicView && device.deploymentSlug && (
            <Link
              to={`/devices/${encodeURIComponent(device.id)}/settings`}
              className="text-muted-foreground hover:text-foreground"
              title="Pengaturan perangkat"
            >
              <Settings className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Wave visualization */}
      <div className="relative mx-4 h-32 shrink-0 overflow-hidden rounded-lg bg-secondary">
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-center">
            <span className="text-3xl font-extrabold text-foreground drop-shadow-lg">
              {device.waterLevelText ?? device.waterLevel}
            </span>
            {!device.waterLevelText && <span className="ml-1 text-sm font-medium text-muted-foreground">cm</span>}
            {!publicView && device.waterSource === 'kamera' && (
              <p className="text-[10px] font-medium text-muted-foreground">dibaca kamera</p>
            )}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0" style={{ height: `${levelPct}%` }}>
          <Wave
            fill={hex + 'AA'}
            paused={false}
            style={{ display: 'flex', height: '100%' }}
            options={{
              height: waveHeight,
              amplitude: 12,
              speed: waveSpeed,
              points: 4,
            }}
          />
        </div>
      </div>

      {import.meta.env.VITE_SIJAGAKALIAPI_URL && (
        <div className="shrink-0 border-t border-border/80 px-3 py-2.5 sm:px-4">
          <WeatherDeviceInline
            item={weatherItem}
            isLoading={weatherLoading}
            error={weatherError}
            variant="compact"
            showAdminHints={showAdminWeatherHints}
          />
        </div>
      )}

      {/* Thresholds */}
      <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-border/80 px-3 py-2.5 text-center text-[10px] text-muted-foreground sm:px-4">
        <span className="min-w-0">
          Waspada
          <br />
          <b className="text-status-waspada">{device.threshold.waspada} cm</b>
        </span>
        <span className="min-w-0 border-x border-border/60 px-1">
          Siaga
          <br />
          <b className="text-status-siaga">{device.threshold.siaga} cm</b>
        </span>
        <span className="min-w-0">
          Awas
          <br />
          <b className="text-status-bahaya">{device.threshold.awas} cm</b>
        </span>
      </div>

      {embedCctv && (
        <div
          className={cn(
            'border-t border-border px-4 pb-4 pt-3',
            publicView && 'mt-auto flex min-h-0 flex-1 flex-col'
          )}
        >
          {/* Tab bar */}
          <div className="mb-2 flex items-center gap-1">
            <button
              onClick={() => setCctvTab('snapshot')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cctvTab === 'snapshot'
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-secondary'
              }`}
            >
              <Camera className="h-3 w-3" />
              Snapshot
            </button>
            <button
              onClick={() => setCctvTab('live')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cctvTab === 'live'
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-secondary'
              }`}
            >
              <Video className="h-3 w-3" />
              Live Stream
            </button>
            <span className="ml-auto text-[9px] font-medium text-muted-foreground tracking-wide uppercase">
              CCTV
            </span>
          </div>

          {cctvTab === 'snapshot' ? (
            <CctvSnapshot device={device} />
          ) : (
            <CctvLiveStream device={device} publicView={publicView} />
          )}
        </div>
      )}
    </Card>
  );
}
