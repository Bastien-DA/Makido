import { Link } from 'react-router';

import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';

import { useCart } from '../CartContext';

export function CartLink() {
  const { articleCount } = useCart();

  return (
    <Link
      className={articleCount > 0 ? buttonStyles.primary : buttonStyles.outline}
      to={paths.cart}
    >
      Voir mon panier
      {articleCount > 0 && ` (${articleCount})`}
      <Icon name="cart" />
    </Link>
  );
}
