/** Storage port: where the PDF files live, by key */
export abstract class TicketStorage {
  abstract read(key: string): Promise<Buffer>;

  /** Overwrites the file when the key already exists */
  abstract save(key: string, pdf: Buffer): Promise<void>;
}
