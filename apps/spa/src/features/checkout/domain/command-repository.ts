import type { Command, CommandDraft, CommandEvent } from './command';

export interface CommandRepository {
  create(draft: CommandDraft): Promise<Command>;
  /** Payment and ticket updates. Returns the function that stops listening */
  subscribe(
    reference: string,
    onEvent: (event: CommandEvent) => void,
  ): () => void;
}
