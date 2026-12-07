const formatter = new Intl.NumberFormat('fr-FR', {
  currency: 'EUR',
  style: 'currency',
});

export function formatPrice(cents: number): string {
  return formatter.format(cents / 100);
}
