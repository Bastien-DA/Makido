import { formatPrice } from '@/core/utils/format-price';
import { describeSelections } from '@/features/catalog/domain/customization';
import { categoryOf } from '@/features/catalog/presentation/categories';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';
import { QuantityStepper } from '@/shared/ui/QuantityStepper';

import { type CartLine, lineTotalCents } from '../../domain/cart';

interface CartLineItemProps {
  line: CartLine;
  /** More asked than the units left: the cart cannot be validated */
  isUnavailable: boolean;
  onQuantityChange: (quantity: number) => void;
}

export function CartLineItem({
  isUnavailable,
  line,
  onQuantityChange,
}: Readonly<CartLineItemProps>) {
  const { article, quantity, selections } = line;
  const details = describeSelections(article, selections);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line/60 bg-panel p-4">
      <Picture
        alt=""
        className={`size-20 shrink-0 rounded-xl @xl:size-24 ${isUnavailable ? 'opacity-50 grayscale' : ''}`}
        icon={categoryOf(article.category).icon}
        src={article.imageUrl}
      />
      <div className="min-w-32 flex-1">
        <h2 className="text-lg font-medium">{article.name}</h2>
        {details !== '' && <p className="text-sm text-muted">{details}</p>}
        <p className="mt-1 text-lg font-medium tabular-nums">
          {formatPrice(lineTotalCents(line))}
        </p>
        {isUnavailable && (
          <p className="mt-1 text-base font-medium text-satsuma" role="alert">
            Attention, cet article n&apos;est plus disponible
          </p>
        )}
      </div>
      <div className="ml-auto flex items-center gap-3">
        <QuantityStepper
          label={article.name}
          min={1}
          value={quantity}
          onChange={onQuantityChange}
        />
        <button
          aria-label={`Supprimer : ${article.name}`}
          className="grid size-12 place-items-center rounded-xl text-muted active:bg-raised"
          type="button"
          onClick={() => {
            onQuantityChange(0);
          }}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}
