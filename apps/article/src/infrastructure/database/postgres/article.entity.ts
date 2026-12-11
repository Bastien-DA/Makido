import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import {
  ARTICLE_CATEGORIES,
  type ArticleCategory,
  type CustomizationGroup,
} from '../../../domain/article.js';

@Entity('articles')
export class ArticleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 120 })
  name!: string;

  @Column({ nullable: true, type: 'text' })
  description!: null | string;

  @Column({ default: 'BURGER', enum: ARTICLE_CATEGORIES, type: 'enum' })
  category!: ArticleCategory;

  @Column({
    precision: 10,
    scale: 2,
    transformer: {
      from: (value: string) => Number.parseFloat(value),
      to: (value: number) => value,
    },
    type: 'decimal',
  })
  price!: number;

  @Column({ nullable: true, type: 'varchar' })
  imageUrl!: null | string;

  @Column({ default: 0, type: 'integer' })
  stock!: number;

  /** Held by unpaid commands, taken off the stock once paid */
  @Column({ default: 0, type: 'integer' })
  reserved!: number;

  @Column({ array: true, default: () => "'{}'", type: 'text' })
  allergens!: string[];

  @Column({ array: true, default: () => "'{}'", type: 'text' })
  ingredients!: string[];

  /** Validated by the domain, stored as is */
  @Column({ default: () => "'[]'::jsonb", type: 'jsonb' })
  customizations!: CustomizationGroup[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
