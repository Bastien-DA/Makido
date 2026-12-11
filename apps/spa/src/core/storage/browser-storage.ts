/**
 * Keeps a value for the life of the tab: the customer leaves the SPA for the
 * Stripe page and has to find their command when they come back.
 */
export interface BrowserStorage<T> {
  clear(): void;
  load(): null | T;
  save(value: T): void;
}

export class SessionBrowserStorage<T> implements BrowserStorage<T> {
  private readonly key: string;

  constructor(key: string) {
    this.key = key;
  }

  clear(): void {
    sessionStorage.removeItem(this.key);
  }

  load(): null | T {
    const raw = sessionStorage.getItem(this.key);
    if (raw === null) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      this.clear();

      return null;
    }
  }

  save(value: T): void {
    sessionStorage.setItem(this.key, JSON.stringify(value));
  }
}
