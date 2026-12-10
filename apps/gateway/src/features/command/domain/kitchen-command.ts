export type CommandStatus = 'COLLECTED' | 'PREPARING' | 'READY';

export interface KitchenCommandLine {
  name: string;
  quantity: number;
  ingredients: string[];
  customizations: { optionName: string; quantity: number }[];
}

export interface KitchenCommand {
  reference: string;
  status: CommandStatus;
  serviceMode: null | ServiceMode;
  items: KitchenCommandLine[];
  createdAt: string;
  readyAt: null | string;
  collectedAt: null | string;
}

export type ServiceMode = 'EAT_IN' | 'TAKE_AWAY';
