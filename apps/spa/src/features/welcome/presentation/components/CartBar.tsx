import { Link } from 'react-router';

import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';

function describeCart(articleCount: number): string {
  if (articleCount === 0) {
    return 'Vide';
  }

  return articleCount === 1 ? '1 article' : `${articleCount} articles`;
}

export function CartBar() {
  const { articleCount } = useCart();

  return (
    <footer className="mx-5 mb-6 flex items-center gap-4 rounded-2xl border border-line/60 bg-panel p-4 @xl:mx-8 @xl:mb-8 @xl:pl-6">
      <Icon name="cart" className="size-8" />
      <p className="flex-1 text-lg leading-tight font-medium">
        Mon panier
        <span className="block text-base font-normal text-muted">
          {describeCart(articleCount)}
        </span>
      </p>
      <Link
        className={articleCount > 0 ? buttonStyles.cream : buttonStyles.outline}
        to={paths.cart}
      >
        Voir mon panier
        <Icon name="arrow-right" />
      </Link>
    </footer>
  );
}
