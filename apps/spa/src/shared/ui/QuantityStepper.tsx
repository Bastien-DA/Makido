import { Icon } from './Icon';

interface QuantityStepperProps {
  /** Name of what is counted, for screen readers */
  label: string;
  max?: number;
  min?: number;
  onChange: (value: number) => void;
  value: number;
}

const button =
  'grid size-12 place-items-center rounded-xl border border-line bg-raised disabled:opacity-35';

export function QuantityStepper({
  label,
  max = Number.POSITIVE_INFINITY,
  min = 0,
  onChange,
  value,
}: Readonly<QuantityStepperProps>) {
  return (
    <div className="flex items-center gap-1">
      <button
        aria-label={`Diminuer : ${label}`}
        className={button}
        disabled={value <= min}
        type="button"
        onClick={() => {
          onChange(value - 1);
        }}
      >
        <Icon name="minus" className="size-5" />
      </button>
      <output className="w-9 text-center text-xl font-medium tabular-nums">
        {value}
      </output>
      <button
        aria-label={`Augmenter : ${label}`}
        className={button}
        disabled={value >= max}
        type="button"
        onClick={() => {
          onChange(value + 1);
        }}
      >
        <Icon name="plus" className="size-5" />
      </button>
    </div>
  );
}
