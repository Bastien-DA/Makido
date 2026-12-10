/** Routes of the kiosk, in the order of the customer journey, then the kitchen */
export const paths = {
  home: '/borne',
  categories: '/borne/categories',
  category: (slug: string) => `/borne/categories/${slug}`,
  article: (id: string) => `/borne/articles/${id}`,
  cart: '/borne/panier',
  serviceMode: '/borne/mode',
  payment: '/borne/paiement',
  order: '/borne/commande',
  kitchen: '/cuisine',
};
