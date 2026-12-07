import { formatPrice } from '@/core/utils/format-price';
import { describeSelections } from '@/features/catalog/domain/customization';
import { categoryOf } from '@/features/catalog/presentation/categories';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';
import { QuantityStepper } from '@/shared/ui/QuantityStepper';

import { type CartLine, lineTotalCents } from '../../domain/cart';

interface CartLineItemProps {
  line: CartLine;
  onQuantityChange: (quantity: number) => void;
}

export function CartLineItem({
  line,
  onQuantityChange,
}: Readonly<CartLineItemProps>) {
  const { article, quantity, selections } = line;
  const details = describeSelections(article, selections);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line/60 bg-panel/90 p-3">
      <Picture
        alt=""
        className="bg-linear-to-br from-[#33211d] to-[#171110] size-20 shrink-0 rounded-xl @xl:size-24"
        icon={categoryOf(article.category).icon}
        src={article.imageUrl}
      />
      <div className="min-w-32 flex-1">
        <h2 className="text-lg font-medium">{article.name}</h2>
        {details !== '' && <p className="text-sm text-muted">{details}</p>}
        <p className="text-lg font-medium">
          {formatPrice(lineTotalCents(line))}
        </p>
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
          className="grid size-12 place-items-center rounded-full bg-brand/20 text-[#ff6b73]"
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
