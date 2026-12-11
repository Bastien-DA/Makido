export class HttpError extends Error {
  readonly status: number;
  /** The `code` of the error body, when the gateway sends one */
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

interface GetOptions {
  params?: Record<string, string>;
  signal?: AbortSignal;
}

interface ListenOptions {
  /** One handler per event name, called with the decoded JSON */
  events: Record<string, (data: unknown) => void>;
  onConnectionChange?: (isConnected: boolean) => void;
  path: string;
}

const REQUEST_TIMEOUT_MS = 15_000;
const RECONNECT_DELAY_MS = 3000;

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

  /**
   * Listens to Server-Sent Events until the returned function is called. The
   * browser reconnects after a network cut, but gives up when the server answers
   * with an error (a gateway restarting): the stream is then opened again here.
   */
  listen({ events, onConnectionChange, path }: ListenOptions): () => void {
    let stream: EventSource;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const open = () => {
      stream = new EventSource(`${this.baseUrl}${path}`);
      stream.addEventListener('open', () => {
        onConnectionChange?.(true);
      });
      stream.addEventListener('error', () => {
        onConnectionChange?.(false);
        if (stream.readyState === EventSource.CLOSED) {
          timer = setTimeout(open, RECONNECT_DELAY_MS);
        }
      });
      for (const [name, handle] of Object.entries(events)) {
        stream.addEventListener(name, (message: MessageEvent<string>) => {
          handle(JSON.parse(message.data));
        });
      }
    };
    open();

    return () => {
      clearTimeout(timer);
      stream.close();
    };
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as null | {
        code?: unknown;
      };
      throw new HttpError(
        response.status,
        `${init.method ?? 'GET'} ${path} a répondu ${response.status}`,
        typeof body?.code === 'string' ? body.code : undefined,
      );
    }

    return (await response.json()) as T;
  }
}
