import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type { Article } from '@/features/catalog/domain/article';
import type { Selection } from '@/features/catalog/domain/customization';

import { useDependencies } from '@/core/dependencies/DependenciesContext';

import {
  addToCart,
  type Cart,
  cartTotalCents,
  countArticles,
  EMPTY_CART,
  type ServiceMode,
  setLineQuantity,
} from '../domain/cart';

interface CartContextValue {
  add: (article: Article, selections?: Selection[]) => void;
  articleCount: number;
  cart: Cart;
  chooseServiceMode: (mode: ServiceMode) => void;
  clear: () => void;
  setQuantity: (lineId: string, quantity: number) => void;
  totalCents: number;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  children: ReactNode;
}

/** Holds the cart of the current customer: the rules live in domain/cart.ts */
export function CartProvider({ children }: Readonly<CartProviderProps>) {
  const { savedCart } = useDependencies();
  const [cart, setCart] = useState<Cart>(() => savedCart.load() ?? EMPTY_CART);

  useEffect(() => {
    savedCart.save(cart);
  }, [cart, savedCart]);

  const add = useCallback((article: Article, selections?: Selection[]) => {
    setCart((current) => addToCart(current, article, selections));
  }, []);
  const setQuantity = useCallback((lineId: string, quantity: number) => {
    setCart((current) => setLineQuantity(current, lineId, quantity));
  }, []);
  const chooseServiceMode = useCallback((serviceMode: ServiceMode) => {
    setCart((current) => ({ ...current, serviceMode }));
  }, []);
  const clear = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const value = useMemo(
    () => ({
      add,
      articleCount: countArticles(cart),
      cart,
      chooseServiceMode,
      clear,
      setQuantity,
      totalCents: cartTotalCents(cart),
    }),
    [add, cart, chooseServiceMode, clear, setQuantity],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error('useCart doit être utilisé dans CartProvider.');
  }

  return value;
}
