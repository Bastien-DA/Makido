import { formatPrice } from '@/core/utils/format-price';
import { Icon } from '@/shared/ui/Icon';
import { QuantityStepper } from '@/shared/ui/QuantityStepper';

import type { Article, CustomizationGroup } from '../../domain/article';

import {
  countInGroup,
  isIncompatible,
  quantityOf,
  type Selection,
  selectOption,
} from '../../domain/customization';

interface CustomizationGroupFieldProps {
  article: Article;
  group: CustomizationGroup;
  onChange: (selections: Selection[]) => void;
  selections: Selection[];
}

function groupHint(group: CustomizationGroup): string {
  if (group.minSelections > 0) {
    return group.options.length === 1
      ? `${group.maxSelections} max`
      : 'obligatoire';
  }

  return group.maxSelections < group.options.length ||
    group.options.length < group.maxSelections
    ? `${group.maxSelections} max`
    : '';
}

export function CustomizationGroupField({
  article,
  group,
  onChange,
  selections,
}: Readonly<CustomizationGroupFieldProps>) {
  const count = countInGroup(selections, group.id);
  const isFull = count >= group.maxSelections;
  const isSingleChoice = group.maxSelections === 1;
  // More selections than options: the same option can be taken several times
  const isCountable = group.maxSelections > group.options.length;

  return (
    <fieldset className="rounded-2xl border border-line/60 bg-panel px-6 pb-2">
      <legend className="float-left w-full pt-4 pb-2 text-xl font-medium">
        {group.name}
        <span className="ml-3 text-base font-normal text-muted">
          {groupHint(group)}
        </span>
      </legend>
      <ul className="clear-both divide-y divide-line/40">
        {group.options.map((option) => {
          const reference = { groupId: group.id, optionId: option.id };
          const quantity = quantityOf(selections, reference);
          const others = selections.filter(
            (selection) =>
              !isSingleChoice || selection.groupId !== reference.groupId,
          );
          const isBlocked =
            quantity === 0 &&
            (isIncompatible(article, others, reference) ||
              (isFull && !isSingleChoice));
          const select = (next: number) => {
            onChange(selectOption(group, selections, option.id, next));
          };
          const price = option.additionalPriceCents > 0 && (
            <span className="text-muted tabular-nums">
              +{formatPrice(option.additionalPriceCents)}
            </span>
          );

          if (isCountable) {
            return (
              <li
                key={option.id}
                className="flex min-h-16 items-center gap-4 py-2 text-lg"
              >
                <span className="flex-1">{option.name}</span>
                {price}
                <QuantityStepper
                  label={option.name}
                  max={isBlocked ? 0 : quantity + (group.maxSelections - count)}
                  min={Math.max(0, quantity - (count - group.minSelections))}
                  value={quantity}
                  onChange={select}
                />
              </li>
            );
          }

          return (
            <li key={option.id}>
              <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2 text-lg has-disabled:cursor-not-allowed has-disabled:opacity-40">
                <input
                  checked={quantity > 0}
                  className="peer sr-only"
                  disabled={isBlocked}
                  type="checkbox"
                  onChange={(event) => {
                    select(event.target.checked ? 1 : 0);
                  }}
                />
                <span className="flex-1">{option.name}</span>
                {price}
                {isSingleChoice ? (
                  <CheckMark checked={quantity > 0} />
                ) : (
                  <Switch checked={quantity > 0} />
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

interface MarkProps {
  checked: boolean;
}

function CheckMark({ checked }: Readonly<MarkProps>) {
  return (
    <span
      className={`grid size-8 place-items-center rounded-full ${checked ? 'bg-brand text-white' : 'border-2 border-muted/60'}`}
    >
      {checked && <Icon name="check" className="size-5" />}
    </span>
  );
}

function Switch({ checked }: Readonly<MarkProps>) {
  return (
    <span
      className={`flex h-8 w-14 items-center rounded-full p-1 ${checked ? 'justify-end bg-brand' : 'bg-line'}`}
    >
      <span className="size-6 rounded-full bg-cream" />
    </span>
  );
}
