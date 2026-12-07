import type { KitchenStats } from '../../domain/kitchen-stats';

import { AveragePreparation } from './AveragePreparation';

interface StatsBarProps {
  stats: KitchenStats;
}

export function StatsBar({ stats }: Readonly<StatsBarProps>) {
  const counters = [
    { label: 'Reçues aujourd’hui', value: stats.received },
    { label: 'En préparation', value: stats.preparing },
    { label: 'Prêtes', value: stats.ready },
    { label: 'Récupérées', value: stats.collected },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {counters.map((counter) => (
        <div
          key={counter.label}
          className="flex flex-col-reverse rounded-2xl border border-line/60 bg-panel px-4 py-2"
        >
          <dt className="text-sm text-muted">{counter.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            {counter.value}
          </dd>
        </div>
      ))}
      <AveragePreparation averageMs={stats.averagePreparationMs} />
    </dl>
  );
}
