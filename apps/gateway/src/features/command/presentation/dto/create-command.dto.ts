import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

import { IsGreaterOrEqualTo } from '../../../../core/decorator/greaterIrEqualTo.decorator.js';

export class ArticleCustomizationDto {
  @IsUUID()
  @IsNotEmpty()
  groupId: string;

  @IsUUID()
  @IsNotEmpty()
  optionId: string;

  @IsInt()
  @Min(1)
  @IsGreaterOrEqualTo('includedQuantity')
  quantity: number;

  @IsInt()
  @Min(0)
  includedQuantity: number;
}

export class CommandArticleDto {
  @IsUUID()
  articleId: string;

  @IsArray({
    each: true,
  })
  customizations: ArticleCustomizationDto[];

  @IsInt()
  @IsPositive()
  quantity: number;
}

export class CreateCommandDto {
  @IsString()
  @IsNotEmpty()
  @Length(200)
  idempotencyKey: string;

  @IsInt()
  @IsPositive()
  totalCents: number;

  @IsArray({
    each: true,
  })
  @IsNotEmpty()
  items: CommandArticleDto[];
}
