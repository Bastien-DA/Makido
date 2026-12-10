import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { config } from '../../config.js';
import { ArticleService } from '../../domain/article.service.js';

/** Gives back, on a timer, the stock of the commands not paid in time */
@Injectable()
export class ReservationExpiryJob implements OnModuleDestroy, OnModuleInit {
  private readonly logger = new Logger(ReservationExpiryJob.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(private readonly service: ArticleService) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.run();
    }, config.reservationSweepMs);
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  /** One sweep at a time: a slow database does not stack them */
  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const released = await this.service.releaseExpired();
      if (released > 0) {
        this.logger.log(`Released ${released} expired stock reservation(s)`);
      }
    } catch (error) {
      this.logger.error(
        `Releasing expired reservations failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.running = false;
    }
  }
}
