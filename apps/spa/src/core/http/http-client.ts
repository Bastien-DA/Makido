export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

interface GetOptions {
  params?: Record<string, string>;
  signal?: AbortSignal;
}

const REQUEST_TIMEOUT_MS = 15_000;

/** Thin wrapper around fetch, shared by every HTTP repository */
export class HttpClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  get<T>(path: string, { params, signal }: GetOptions = {}): Promise<T> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';

    return this.request<T>(`${path}${query}`, { method: 'GET', signal });
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, {
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
  }

  /** Server-Sent Events stream, the caller has to close it */
  openEventStream(path: string): EventSource {
    return new EventSource(`${this.baseUrl}${path}`);
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
    });
    if (!response.ok) {
      throw new HttpError(
        response.status,
        `${init.method ?? 'GET'} ${path} a répondu ${response.status}`,
      );
    }

    return (await response.json()) as T;
  }
}
