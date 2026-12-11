/**
 * Unique key sent with an command, so the server recognizes a retry instead of
 * creating a second command. crypto.randomUUID would do, but browsers only offer
 * it over HTTPS or on localhost, which a kiosk on the local network may not use.
 */
export function generateCommandKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}
