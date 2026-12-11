import { Link, Navigate, useParams } from 'react-router';

import { quantityOf } from '@/features/cart/domain/cart';
import { useCart } from '@/features/cart/presentation/CartContext';
import { CartLink } from '@/features/cart/presentation/components/CartLink';
import { paths } from '@/shared/paths';
import { AsyncView } from '@/shared/ui/AsyncView';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import { useAvailableStock } from '../AvailabilityContext';
import { categories, type CategoryView } from '../categories';
import { ArticleCard } from '../components/ArticleCard';
import { useArticlesByCategory } from '../hooks/use-articles';

export function CategoryPage() {
  const { slug } = useParams();
  const category = categories.find((item) => item.slug === slug);

  return category ? (
    <CategoryArticles key={category.slug} category={category} />
  ) : (
    <Navigate to={paths.categories} replace />
  );
}

interface CategoryArticlesProps {
  category: CategoryView;
}

function CategoryArticles({ category }: Readonly<CategoryArticlesProps>) {
  const { add, cart } = useCart();
  const { retry, state } = useArticlesByCategory(category.category);

  const availableStock = useAvailableStock();

  return (
    <Screen
      subtitle={category.subtitle}
      title={category.title}
      footer={
        <>
          <BackLink to={paths.categories} />
          {category.nextPath === null ? (
            <CartLink />
          ) : (
            <Link className={buttonStyles.primary} to={category.nextPath}>
              Suivant
              <Icon name="arrow-right" />
            </Link>
          )}
        </>
      }
    >
      <AsyncView state={state} onRetry={retry}>
        {(articles) =>
          articles.length === 0 ? (
            <p className="py-20 text-center text-lg text-muted">
              Aucun article disponible pour le moment
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {articles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  availableStock={availableStock(article)}
                  quantityInCart={quantityOf(cart, article.id)}
                  onAdd={() => {
                    add(article);
                  }}
                />
              ))}
            </ul>
          )
        }
      </AsyncView>
    </Screen>
  );
}
