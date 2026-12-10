import { useCallback, useEffect, useState } from 'react';

import { useDependencies } from '@/core/dependencies/DependenciesContext';

import {
  type KitchenCommand,
  mergeCommand,
} from '../../domain/kitchen-command';

type LoadState = 'error' | 'loading' | 'success';

/** Commands of the day, kept up to date by the events of the gateway */
export function useKitchenCommands() {
  const { kitchen } = useDependencies();
  const [commands, setCommands] = useState<KitchenCommand[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [isConnected, setIsConnected] = useState(true);
  const [pending, setPending] = useState<string[]>([]);
  const [failedReference, setFailedReference] = useState<null | string>(null);

  const merge = useCallback((command: KitchenCommand) => {
    setCommands((current) => mergeCommand(current, command));
  }, []);

  const load = useCallback(
    (signal?: AbortSignal) => {
      kitchen.findToday(signal).then(
        (list) => {
          if (signal?.aborted) {
            return;
          }
          for (const command of list) {
            merge(command);
          }
          setLoadState('success');
        },
        (error: unknown) => {
          if (signal?.aborted) {
            return;
          }
          console.error(error);
          // Commands already on screen stay there
          setLoadState((current) =>
            current === 'success' ? current : 'error',
          );
        },
      );
    },
    [kitchen, merge],
  );

  useEffect(() => {
    const controller = new AbortController();
    let wasDisconnected = false;
    const unsubscribe = kitchen.subscribe({
      onCommand: merge,
      onConnectionChange: (connected) => {
        setIsConnected(connected);
        if (connected && wasDisconnected) {
          // Events sent during the cut are lost: read the list again
          load(controller.signal);
        }
        wasDisconnected = !connected;
      },
    });
    load(controller.signal);

    return () => {
      controller.abort();
      unsubscribe();
    };
  }, [kitchen, load, merge]);

  /** PREPARING -> READY in the kitchen, READY -> COLLECTED at the counter */
  const advance = async ({ reference, status }: KitchenCommand) => {
    setFailedReference(null);
    setPending((current) => [...current, reference]);
    try {
      merge(
        await (status === 'PREPARING'
          ? kitchen.markReady(reference)
          : kitchen.markCollected(reference)),
      );
    } catch (error) {
      console.error(error);
      setFailedReference(reference);
    } finally {
      setPending((current) => current.filter((item) => item !== reference));
    }
  };

  const retry = () => {
    setLoadState('loading');
    load();
  };

  return {
    advance,
    commands,
    failedReference,
    isConnected,
    loadState,
    pending,
    retry,
  };
}
