import type { KitchenCommand } from '../../domain/kitchen-command';

import { CommandCard } from './CommandCard';

interface CommandSectionProps {
  commands: KitchenCommand[];
  emptyText: string;
  failedReference: null | string;
  now: number;
  onAdvance: (command: KitchenCommand) => void;
  pending: string[];
  title: string;
}

export function CommandSection({
  commands,
  emptyText,
  failedReference,
  now,
  onAdvance,
  pending,
  title,
}: Readonly<CommandSectionProps>) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 flex items-center gap-3 text-2xl font-semibold">
        {title}
        <span className="rounded-full bg-[#3a2c28] px-3 text-lg tabular-nums">
          {commands.length}
        </span>
      </h2>
      {commands.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-12 text-center text-lg text-muted">
          {emptyText}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] items-start gap-4">
          {commands.map((command) => (
            <CommandCard
              key={`${command.createdAt}-${command.reference}`}
              command={command}
              hasFailed={failedReference === command.reference}
              isPending={pending.includes(command.reference)}
              now={now}
              onAdvance={() => {
                onAdvance(command);
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
