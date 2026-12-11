export interface ArticleAvailability {
  articleId: string;
  /** stock - reserved: 0 means unavailable */
  availableStock: number;
}

/** Tells the kiosks which articles they can still sell */
export abstract class AvailabilityNotifier {
  /** Never throws: a kiosk missing an update is refused at command time */
  abstract changed(articles: ArticleAvailability[]): Promise<void>;
}
