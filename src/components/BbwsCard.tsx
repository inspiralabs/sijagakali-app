import { Waves } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { bbwsCard, type BbwsRow } from '@/lib/sijagakali/fetchDashboard';
import { formatTimeWIB } from '@/lib/utils';

/** Data BBWS Ciliwung Cisadane untuk satu perangkat: angka terbaru dalam cm, ditandai belum diperbarui bila lebih dari 30 menit. */
export function BbwsCard({ rows, now }: { rows: BbwsRow[] | undefined; now?: number }) {
  const v = bbwsCard(rows, now);
  if (!v) return null;
  return (
    <Card className="flex flex-wrap items-center gap-x-4 gap-y-1 border-border/80 px-4 py-3 shadow-sm sm:px-5">
      <Waves className="h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" aria-hidden />
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-foreground">Data BBWS Ciliwung Cisadane</h3>
        <p className="text-[11px] text-muted-foreground">Sumber: BBWS Ciliwung Cisadane</p>
      </div>
      <div className="text-right">
        <span className="text-2xl font-bold tabular-nums tracking-tight text-orange-700 dark:text-orange-300">
          {v.levelCm}
          <span className="ml-0.5 text-sm font-medium text-muted-foreground">cm</span>
        </span>
        <p className="text-[11px] text-muted-foreground">
          pukul {formatTimeWIB(v.at).replace(':', '.')} WIB
          {v.stale && <span className="ml-1.5 font-semibold text-amber-600 dark:text-amber-400">Data belum diperbarui</span>}
        </p>
      </div>
    </Card>
  );
}
