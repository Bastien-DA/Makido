import { Link } from 'react-router';

import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';

export function CartBar() {
  const { articleCount } = useCart();

  return (
    <footer className="mx-5 mb-5 flex items-center gap-4 rounded-3xl border border-line bg-panel p-4 @xl:mx-7 @xl:gap-7 @xl:px-6">
      <Icon name="cart" className="size-10 @xl:size-12" />
      <p className="flex-1 text-lg leading-tight font-medium">
        Mon panier
        <span className="block text-base font-normal text-muted">
          {articleCount} {articleCount > 1 ? 'articles' : 'article'}
        </span>
      </p>
      <Link className={buttonStyles.primary} to={paths.cart}>
        Voir mon panier
        <Icon name="arrow-right" />
      </Link>
    </footer>
  );
}
