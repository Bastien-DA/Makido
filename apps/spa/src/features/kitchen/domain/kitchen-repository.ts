import type { KitchenCommand } from './kitchen-command';

export interface KitchenListener {
  /** A new command, or a known one whose status changed on another screen */
  onCommand: (command: KitchenCommand) => void;
  onConnectionChange: (isConnected: boolean) => void;
}

export interface KitchenRepository {
  findToday(signal?: AbortSignal): Promise<KitchenCommand[]>;
  markReady(reference: string): Promise<KitchenCommand>;
  markCollected(reference: string): Promise<KitchenCommand>;
  /** Returns the function that stops listening */
  subscribe(listener: KitchenListener): () => void;
}
