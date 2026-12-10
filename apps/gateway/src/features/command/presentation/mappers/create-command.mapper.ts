import type { FinalizeCommandRequest } from '@makido/contracts';

import type { CreateCommandDto } from '../dto/create-command.dto.js';

export function toFinalizeCommandRequest(
  dto: CreateCommandDto,
): FinalizeCommandRequest {
  return {
    idempotencyKey: dto.idempotencyKey,
    totalCents: dto.totalCents.toString(),
    items: dto.items.map((item) => ({
      articleId: item.articleId,
      quantity: item.quantity,
      customizations: item.customizations.map((customization) => ({
        groupId: customization.groupId,
        optionId: customization.optionId,
        quantity: customization.quantity,
        includedQuantity: customization.includedQuantity,
      })),
    })),
  };
}
