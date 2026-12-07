import { Link } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { paths } from '@/shared/paths';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import { useCart } from '../CartContext';
import { CartLineItem } from '../components/CartLineItem';

export function CartPage() {
  const { cart, setQuantity, totalCents } = useCart();
  const isEmpty = cart.lines.length === 0;

  return (
    <Screen
      backTo={paths.categories}
      subtitle="Vérifiez votre commande"
      title="Mon panier"
      footer={
        <>
          {!isEmpty && (
            <p className="flex w-full items-baseline justify-between pb-2 text-3xl font-semibold">
              Total
              <output className="text-[#ff3d48]">
                {formatPrice(totalCents)}
              </output>
            </p>
          )}
          <BackLink label="Continuer mes achats" to={paths.categories} />
          {!isEmpty && (
            <Link className={buttonStyles.primary} to={paths.serviceMode}>
              Valider mon panier
              <Icon name="arrow-right" />
            </Link>
          )}
        </>
      }
    >
      {isEmpty ? (
        <div className="flex flex-col items-center gap-4 py-20 text-muted">
          <Icon name="cart" className="size-20" />
          <p className="text-xl">Votre panier est vide.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {cart.lines.map((line) => (
            <CartLineItem
              key={line.id}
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
