import { formatDuration } from '@/core/utils/format-duration';

import { getUrgency, type Urgency } from '../../domain/kitchen-command';

const paces: Record<Urgency, { label: string; style: string }> = {
  late: { label: 'Trop lent', style: 'pace-late border-brand' },
  normal: { label: 'Bon rythme', style: 'pace-good border-[#22c55e]' },
  soon: { label: 'À surveiller', style: 'pace-soon border-satsuma' },
};

interface AveragePreparationProps {
  /** Null until a command is ready */
  averageMs: null | number;
}

/** Judged with the same limits as the timer of a command */
export function AveragePreparation({
  averageMs,
}: Readonly<AveragePreparationProps>) {
  const pace = averageMs === null ? null : paces[getUrgency(averageMs)];

  return (
    <div
      className={`relative flex flex-col-reverse rounded-2xl border bg-panel px-4 py-2 ${pace?.style ?? 'border-line/60'}`}
    >
      <dt className="text-sm text-muted">Préparation moyenne</dt>
      <dd className="flex flex-wrap items-baseline justify-between gap-x-2 text-2xl font-semibold tabular-nums">
        {averageMs === null ? '–' : formatDuration(averageMs)}
        {pace && <span className="text-sm font-medium">{pace.label}</span>}
      </dd>
    </div>
  );
}
