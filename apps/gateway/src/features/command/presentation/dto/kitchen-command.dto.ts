import type {
  CommandStatus,
  KitchenCommand,
  ServiceMode,
} from '../../domain/kitchen-command.js';

export interface KitchenCommandLineDto {
  name: string;
  quantity: number;
  ingredients: string[];
  customizations: { optionName: string; quantity: number }[];
}

export interface KitchenCommandDto {
  reference: string;
  status: CommandStatus;
  serviceMode: null | ServiceMode;
  items: KitchenCommandLineDto[];
  createdAt: string;
  readyAt: null | string;
  collectedAt: null | string;
}

export function toKitchenCommand(dto: KitchenCommandDto): KitchenCommand {
  return {
    ...dto,
    items: dto.items.map((item) => ({
      ...item,
      customizations: item.customizations.map((customization) => ({
        ...customization,
      })),
    })),
  };
}

export function toKitchenCommandDto(
  command: KitchenCommand,
): KitchenCommandDto {
  return {
    ...command,
    items: command.items.map((item) => ({
      ...item,
      customizations: item.customizations.map((customization) => ({
        ...customization,
      })),
    })),
  };
}
