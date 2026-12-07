import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  { data: T; status: 'success' } | { status: 'error' } | { status: 'loading' };

type Load<T> = (signal: AbortSignal) => Promise<T>;

interface Result<T> {
  attempt: number;
  load: Load<T>;
  state: AsyncState<T>;
}

/** `load` has to be stable (useCallback): a new function starts a new request */
export function useAsync<T>(load: Load<T>): {
  retry: () => void;
  state: AsyncState<T>;
} {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<null | Result<T>>(null);

  useEffect(() => {
    const controller = new AbortController();
    const settle = (state: AsyncState<T>) => {
      if (!controller.signal.aborted) {
        setResult({ attempt, load, state });
      }
    };
    load(controller.signal).then(
      (data) => {
        settle({ data, status: 'success' });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
        }
        settle({ status: 'error' });
      },
    );

    return () => {
      controller.abort();
    };
  }, [attempt, load]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  // The result of a previous request never shows up for the current one
  const isCurrent = result?.load === load && result.attempt === attempt;

  return { retry, state: isCurrent ? result.state : { status: 'loading' } };
}
