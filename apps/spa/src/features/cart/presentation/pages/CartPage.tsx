import { Link } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { useAvailableStock } from '@/features/catalog/presentation/AvailabilityContext';
import { paths } from '@/shared/paths';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import { unavailableArticleIds } from '../../domain/cart';
import { useCart } from '../CartContext';
import { CartLineItem } from '../components/CartLineItem';

export function CartPage() {
  const { cart, setQuantity, totalCents } = useCart();
  const isEmpty = cart.lines.length === 0;
  const unavailable = unavailableArticleIds(cart, useAvailableStock());
  const canValidate = !isEmpty && unavailable.size === 0;

  return (
    <Screen
      subtitle="Vérifiez votre commande"
      title="Mon panier"
      footer={
        <>
          {!isEmpty && (
            <p className="flex w-full items-baseline justify-between pb-3 text-3xl font-medium">
              Total
              <output className="tabular-nums">
                {formatPrice(totalCents)}
              </output>
            </p>
          )}
          <BackLink label="Continuer mes achats" to={paths.categories} />
          {canValidate && (
            <Link className={buttonStyles.primary} to={paths.serviceMode}>
              Valider mon panier
              <Icon name="arrow-right" />
            </Link>
          )}
          {!isEmpty && !canValidate && (
            <button className={buttonStyles.primary} disabled type="button">
              Valider mon panier
              <Icon name="arrow-right" />
            </button>
          )}
        </>
      }
    >
      {isEmpty ? (
        <div className="flex min-h-full flex-col items-center justify-center gap-4 text-muted">
          <Icon name="cart" className="size-20" />
          <p className="text-xl">Votre panier est vide</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {cart.lines.map((line) => (
            <CartLineItem
              key={line.id}
              isUnavailable={unavailable.has(line.article.id)}
              line={line}
              onQuantityChange={(quantity) => {
                setQuantity(line.id, quantity);
              }}
            />
          ))}
        </ul>
      )}
    </Screen>
  );
}
