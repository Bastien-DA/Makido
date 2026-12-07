/**
 * Unique key sent with an order, so the server recognizes a retry instead of
 * creating a second order. crypto.randomUUID would do, but browsers only offer
 * it over HTTPS or on localhost, which a kiosk on the local network may not use.
 */
export function generateOrderKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}
