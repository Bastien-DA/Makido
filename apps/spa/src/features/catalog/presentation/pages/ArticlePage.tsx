import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { formatPrice } from '@/core/utils/format-price';
import { quantityOf } from '@/features/cart/domain/cart';
import { useCart } from '@/features/cart/presentation/CartContext';
import { paths } from '@/shared/paths';
import { AsyncView } from '@/shared/ui/AsyncView';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Sunrise } from '@/shared/ui/Decor';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';
import { Screen } from '@/shared/ui/Screen';

import type { Article } from '../../domain/article';

import {
  defaultSelections,
  findIncompleteGroup,
  unitPriceCents,
} from '../../domain/customization';
import { useAvailableStock } from '../AvailabilityContext';
import { categoryOf } from '../categories';
import { CustomizationGroupField } from '../components/CustomizationGroupField';
import { useArticle } from '../hooks/use-articles';

export function ArticlePage() {
  const { id = '' } = useParams();
  const { retry, state } = useArticle(id);

  if (state.status === 'success') {
    return <ArticleCustomization key={id} article={state.data} />;
  }

  return (
    <Screen
      footer={<BackLink to={paths.categories} />}
      subtitle="Choisissez vos options"
      title="Personnalisation"
    >
      <AsyncView state={state} onRetry={retry}>
        {() => null}
      </AsyncView>
    </Screen>
  );
}

interface ArticleCustomizationProps {
  article: Article;
}

function ArticleCustomization({
  article,
}: Readonly<ArticleCustomizationProps>) {
  const { add, cart } = useCart();
  const canAdd = quantityOf(cart, article.id) < useAvailableStock()(article);
  const navigate = useNavigate();
  const [selections, setSelections] = useState(() =>
    defaultSelections(article),
  );
  const category = categoryOf(article.category);
  const categoryPath = paths.category(category.slug);
  const incompleteGroup = findIncompleteGroup(article, selections);

  return (
    <Screen
      subtitle="Choisissez vos options"
      title={
        article.category === 'BURGER'
          ? 'Personnalisez votre burger'
          : 'Personnalisez votre choix'
      }
      footer={
        <>
          {!canAdd && (
            <p className="w-full text-right text-satsuma" role="alert">
              Attention, cet article n&apos;est plus disponible
            </p>
          )}
          {canAdd && incompleteGroup && (
            <p className="w-full text-right text-muted" role="status">
              À choisir : {incompleteGroup.name}
            </p>
          )}
          <BackLink to={categoryPath} />
          <button
            className={buttonStyles.primary}
            disabled={!canAdd || incompleteGroup !== null}
            type="button"
            onClick={() => {
              add(article, selections);
              void navigate(categoryPath);
            }}
          >
            Ajouter
            <span className="tabular-nums">
              {formatPrice(unitPriceCents(article, selections))}
            </span>
            <Icon name="cart" />
          </button>
        </>
      }
    >
      <div className="relative isolate mb-4 grid h-72 place-items-center">
        <Sunrise className="-z-10 size-72" />
        <Picture
          alt={article.name}
          className="h-44 w-72"
          icon={category.icon}
          src={article.imageUrl}
        />
      </div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-medium">{article.name}</h2>
        {article.description !== '' && (
          <p className="text-muted">{article.description}</p>
        )}
        {article.allergens.length > 0 && (
          <p className="text-sm text-muted">
            Allergènes : {article.allergens.join(', ').replaceAll('_', ' ')}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-4">
        {article.customizations.map((group) => (
          <CustomizationGroupField
            key={group.id}
            article={article}
            group={group}
            selections={selections}
            onChange={setSelections}
          />
        ))}
      </div>
    </Screen>
  );
}
