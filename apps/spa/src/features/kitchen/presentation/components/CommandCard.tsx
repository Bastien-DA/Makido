import { formatDuration } from '@/core/utils/format-duration';
import { formatCommandNumber } from '@/features/checkout/domain/command';
import { Icon } from '@/shared/ui/Icon';

import {
  elapsedMs,
  getUrgency,
  type KitchenCommand,
  type KitchenCommandLine,
  stepStartedAt,
  type Urgency,
} from '../../domain/kitchen-command';

const urgencyStyles: Record<Urgency, { badge: string; border: string }> = {
  late: { badge: 'bg-brand text-white', border: 'border-brand' },
  normal: { badge: 'bg-[#3a2c28] text-cream', border: 'border-line/60' },
  soon: { badge: 'bg-satsuma text-onyx', border: 'border-satsuma' },
};

/**
 * The button shows when the card is hovered or the button has the keyboard focus.
 * Its space is kept so that cards do not move, and it stays visible on touch
 * screens, which have no hover.
 */
const showOnHover =
  '[@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100';

interface CommandCardProps {
  command: KitchenCommand;
  hasFailed: boolean;
  isPending: boolean;
  now: number;
  onAdvance: () => void;
}

export function CommandCard({
  command,
  hasFailed,
  isPending,
  now,
  onAdvance,
}: Readonly<CommandCardProps>) {
  const isPreparing = command.status === 'PREPARING';
  const number = formatCommandNumber(command.reference);
  const elapsed = elapsedMs(stepStartedAt(command), now);
  const urgency = getUrgency(elapsed);
  const styles = urgencyStyles[urgency];

  return (
    <li
      className={`group flex flex-col rounded-2xl border-2 bg-panel ${styles.border}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line/60 px-4 py-3">
        <h3 className="text-3xl font-semibold tabular-nums">{number}</h3>
        <span
          className={`rounded-full px-3 py-1 text-lg font-semibold tabular-nums ${styles.badge}`}
        >
          <span className="sr-only">
            {isPreparing ? 'En préparation depuis ' : 'Prête depuis '}
          </span>
          {formatDuration(elapsed)}
          {urgency === 'late' && <span className="sr-only"> (en retard)</span>}
        </span>
      </div>

      <div className="flex-1 px-4 py-3">
        <ServiceModeLabel mode={command.serviceMode} />
        <ul className="mt-3 flex flex-col gap-3">
          {command.items.map((item, index) => (
            // The content of a command never changes: the position is stable
            <CommandLine key={`${index}-${item.name}`} item={item} />
          ))}
        </ul>
      </div>

      <div className="p-3">
        {hasFailed && (
          <p className="pb-2 text-center text-[#ff8a90]" role="alert">
            Non enregistré, réessayez.
          </p>
        )}
        <button
          aria-label={`${isPreparing ? 'Prête à récupérer' : 'Commande récupérée'} : ${number}`}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-50 ${isPreparing ? 'bg-[#15803d] text-white' : 'bg-cream text-onyx'} ${hasFailed ? '' : showOnHover}`}
          disabled={isPending}
          type="button"
          onClick={onAdvance}
        >
          <Icon name={isPreparing ? 'check' : 'bag'} />
          {isPreparing ? 'Prête à récupérer' : 'Commande récupérée'}
        </button>
      </div>
    </li>
  );
}

interface ServiceModeLabelProps {
  mode: KitchenCommand['serviceMode'];
}

function ServiceModeLabel({ mode }: Readonly<ServiceModeLabelProps>) {
  if (mode === null) {
    return null;
  }
  const isEatIn = mode === 'EAT_IN';

  return (
    <p className="flex items-center gap-2 text-muted">
      <Icon name={isEatIn ? 'table' : 'bag'} className="size-5" />
      {isEatIn ? 'Sur place' : 'À emporter'}
    </p>
  );
}

interface CommandLineProps {
  item: KitchenCommandLine;
}

function CommandLine({ item }: Readonly<CommandLineProps>) {
  return (
    <li className="flex gap-3">
      <span className="min-w-9 text-xl font-semibold text-satsuma tabular-nums">
        {item.quantity}×
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-medium">{item.name}</p>
        {item.ingredients.length > 0 && (
          <p className="text-sm text-muted">{item.ingredients.join(', ')}</p>
        )}
        {item.customizations.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {item.customizations.map((customization) => (
              <li
                key={customization.optionName}
                className="rounded-md bg-[#3a2c28] px-2 py-0.5 font-medium"
              >
                {customization.optionName}
                {customization.quantity > 1 && ` x${customization.quantity}`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
