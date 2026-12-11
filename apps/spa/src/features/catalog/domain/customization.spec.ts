import { describe, expect, it } from 'vitest';

import type { Article, CustomizationGroup } from './article';

import {
  defaultSelections,
  findIncompleteGroup,
  isIncompatible,
  priceSelections,
  selectOption,
  unitPriceCents,
} from './customization';

const salmon: CustomizationGroup = {
  id: 'salmon',
  includedSelections: 1,
  maxSelections: 3,
  minSelections: 1,
  name: 'Saumon',
  options: [
    {
      additionalPriceCents: 220,
      id: 'piece',
      incompatibleWith: [],
      name: 'Morceau',
    },
  ],
};

const sauces: CustomizationGroup = {
  id: 'sauces',
  includedSelections: 1,
  maxSelections: 2,
  minSelections: 0,
  name: 'Sauces',
  options: [
    {
      additionalPriceCents: 30,
      id: 'ponzu',
      incompatibleWith: [],
      name: 'Ponzu',
    },
    {
      additionalPriceCents: 50,
      id: 'yuzu',
      incompatibleWith: [{ groupId: 'sauces', optionId: 'ponzu' }],
      name: 'Yuzu',
    },
  ],
};

const article: Article = {
  availableStock: 10,
  allergens: [],
  category: 'BURGER',
  createdAt: '2026-01-01T00:00:00.000Z',
  customizations: [salmon, sauces],
  description: '',
  id: 'tokyo',
  imageUrl: null,
  name: 'Tokyo',
  priceCents: 1190,
};

describe('customization', () => {
  it('does not charge the included selections', () => {
    const selections = [{ groupId: 'salmon', optionId: 'piece', quantity: 3 }];

    expect(unitPriceCents(article, selections)).toBe(1190 + 2 * 220);
  });

  it('includes the most expensive options first', () => {
    const selections = [
      { groupId: 'sauces', optionId: 'ponzu', quantity: 1 },
      { groupId: 'sauces', optionId: 'yuzu', quantity: 1 },
    ];

    expect(priceSelections(article, selections)).toEqual([
      { groupId: 'sauces', includedQuantity: 1, optionId: 'yuzu', quantity: 1 },
      {
        groupId: 'sauces',
        includedQuantity: 0,
        optionId: 'ponzu',
        quantity: 1,
      },
    ]);
    expect(unitPriceCents(article, selections)).toBe(1190 + 30);
  });

  it('preselects the mandatory groups with a single option', () => {
    expect(defaultSelections(article)).toEqual([
      { groupId: 'salmon', optionId: 'piece', quantity: 1 },
    ]);
  });

  it('refuses a quantity over the limit of the group', () => {
    const selections = [{ groupId: 'salmon', optionId: 'piece', quantity: 3 }];

    expect(selectOption(salmon, selections, 'piece', 4)).toBe(selections);
  });

  it('replaces the choice in a group limited to one selection', () => {
    const selections = [{ groupId: 'sauces', optionId: 'ponzu', quantity: 1 }];

    expect(
      selectOption({ ...sauces, maxSelections: 1 }, selections, 'yuzu', 1),
    ).toEqual([{ groupId: 'sauces', optionId: 'yuzu', quantity: 1 }]);
  });

  it('finds the mandatory group left empty', () => {
    expect(findIncompleteGroup(article, [])).toBe(salmon);
    expect(findIncompleteGroup(article, defaultSelections(article))).toBeNull();
  });

  it('checks the incompatibilities in both directions', () => {
    const ponzu = { groupId: 'sauces', optionId: 'ponzu' };
    const yuzu = { groupId: 'sauces', optionId: 'yuzu' };

    expect(isIncompatible(article, [{ ...ponzu, quantity: 1 }], yuzu)).toBe(
      true,
    );
    expect(isIncompatible(article, [{ ...yuzu, quantity: 1 }], ponzu)).toBe(
      true,
    );
  });
});
