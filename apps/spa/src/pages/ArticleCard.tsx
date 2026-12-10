import { useState } from 'react';

import type { Article, RequestedCustomization } from './cart';

import { formatPrice } from './cart';

interface ArticleCardProps {
  article: Article;
  disabled: boolean;
  onAdd: (
    article: Article,
    selections: RequestedCustomization[],
    unitCents: number,
    labels: string[],
  ) => void;
}

export function ArticleCard({
  article,
  disabled,
  onAdd,
}: Readonly<ArticleCardProps>) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState<null | string>(null);

  function addToCart() {
    const selections: RequestedCustomization[] = [];
    const labels: string[] = [];
    let unitCents = Math.round(article.price * 100);

    for (const group of article.customizations) {
      let total = 0;
      let remainingIncluded = group.includedSelections;
      for (const option of group.options) {
        const quantity = quantities[JSON.stringify([group.id, option.id])] ?? 0;
        if (quantity === 0) continue;
        total += quantity;
        const includedQuantity = Math.min(quantity, remainingIncluded);
        remainingIncluded -= includedQuantity;
        unitCents +=
          (quantity - includedQuantity) *
          Math.round(option.additionalPrice * 100);
        selections.push({
          groupId: group.id,
          optionId: option.id,
          quantity,
          includedQuantity,
        });
        labels.push(`${group.name} : ${option.name} × ${quantity}`);
      }
      if (total < group.minSelections || total > group.maxSelections) {
        setError(
          `Choisissez entre ${group.minSelections} et ${group.maxSelections} option(s) pour ${group.name}.`,
        );

        return;
      }
    }

    const chosen = new Set(
      selections.map(({ groupId, optionId }) =>
        JSON.stringify([groupId, optionId]),
      ),
    );
    const incompatible = article.customizations.some((group) =>
      group.options.some(
        (option) =>
          chosen.has(JSON.stringify([group.id, option.id])) &&
          option.incompatibleWith.some((other) =>
            chosen.has(JSON.stringify([other.groupId, other.optionId])),
          ),
      ),
    );
    if (incompatible) {
      setError('Certaines options sélectionnées sont incompatibles.');

      return;
    }

    setError(null);
    onAdd(article, selections, unitCents, labels);
  }

  return (
    <article className="article-card">
      {article.imageUrl && (
        <img src={article.imageUrl} alt="" className="article-image" />
      )}
      <div className="article-card-body">
        <h2>{article.name}</h2>
        {article.description && <p>{article.description}</p>}
        <strong>{formatPrice(Math.round(article.price * 100))}</strong>
        {article.customizations.map((group) => (
          <fieldset key={group.id} disabled={disabled}>
            <legend>
              {group.name} ({group.minSelections} à {group.maxSelections},{' '}
              {group.includedSelections} inclus)
            </legend>
            {group.options.map((option) => {
              const key = JSON.stringify([group.id, option.id]);

              return (
                <label className="option" key={option.id}>
                  <span>
                    {option.name} (
                    {formatPrice(Math.round(option.additionalPrice * 100))} hors
                    inclus)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={group.maxSelections}
                    step="1"
                    value={quantities[key] ?? 0}
                    onChange={(event) => {
                      const value = event.currentTarget.valueAsNumber;
                      setQuantities((current) => ({
                        ...current,
                        [key]: Number.isInteger(value)
                          ? Math.max(0, Math.min(value, group.maxSelections))
                          : 0,
                      }));
                    }}
                  />
                </label>
              );
            })}
          </fieldset>
        ))}
        {error && <p role="alert">{error}</p>}
        <button type="button" disabled={disabled} onClick={addToCart}>
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}
