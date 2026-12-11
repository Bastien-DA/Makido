export interface RequestedCustomization {
  groupId: string;
  optionId: string;
  quantity: number;
  includedQuantity: number;
}

interface CustomizationOption {
  id: string;
  name: string;
  additionalPrice: number;
  incompatibleWith: { groupId: string; optionId: string }[];
}

interface CustomizationGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  includedSelections: number;
  options: CustomizationOption[];
}

export interface Article {
  id: string;
  name: string;
  description: null | string;
  price: number;
  imageUrl: null | string;
  customizations: CustomizationGroup[];
}

export interface CartLine {
  id: string;
  articleId: string;
  name: string;
  quantity: number;
  customizations: RequestedCustomization[];
  customizationLabels: string[];
  unitCents: number;
}

export interface FinalizeRequest {
  idempotencyKey: string;
  items: {
    articleId: string;
    quantity: number;
    customizations: RequestedCustomization[];
  }[];
  totalCents: string;
}

export interface PendingCommand {
  cart: CartLine[];
  request: FinalizeRequest;
}

export const pendingCommandKey = 'makido.pending-command';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSelection(value: unknown): value is RequestedCustomization {
  return (
    isRecord(value) &&
    typeof value.groupId === 'string' &&
    typeof value.optionId === 'string' &&
    typeof value.quantity === 'number' &&
    typeof value.includedQuantity === 'number'
  );
}

function isPendingCommand(value: unknown): value is PendingCommand {
  if (
    !isRecord(value) ||
    !isRecord(value.request) ||
    !Array.isArray(value.cart)
  )
    return false;
  const request = value.request;

  return (
    typeof request.idempotencyKey === 'string' &&
    typeof request.totalCents === 'string' &&
    Array.isArray(request.items) &&
    request.items.length > 0 &&
    request.items.every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item.articleId === 'string' &&
        typeof item.quantity === 'number' &&
        Array.isArray(item.customizations) &&
        item.customizations.every(isSelection),
    ) &&
    value.cart.length > 0 &&
    value.cart.every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.articleId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.quantity === 'number' &&
        typeof item.unitCents === 'number' &&
        Array.isArray(item.customizations) &&
        item.customizations.every(isSelection) &&
        Array.isArray(item.customizationLabels) &&
        item.customizationLabels.every(
          (label: unknown) => typeof label === 'string',
        ),
    )
  );
}

export function loadPendingCommand(): {
  error: null | string;
  command: null | PendingCommand;
} {
  try {
    const stored = sessionStorage.getItem(pendingCommandKey);
    if (stored === null) return { error: null, command: null };
    const command: unknown = JSON.parse(stored);
    if (isPendingCommand(command)) return { error: null, command };
  } catch {
    return {
      error:
        'Impossible de restaurer la commande en cours. Contactez un responsable.',
      command: null,
    };
  }

  return {
    error: 'La commande en cours est illisible. Contactez un responsable.',
    command: null,
  };
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}
