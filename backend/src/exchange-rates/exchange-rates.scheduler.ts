// Added by Mohamed Hesham: ITN-18 - fetched once per day by the backend.
import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ExchangeRatesService } from './exchange-rates.service.js';

@Injectable()
export class ExchangeRatesScheduler {
  constructor(private readonly exchangeRates: ExchangeRatesService) {}

  @Cron('5 0 * * *', { timeZone: 'UTC' })
  async refreshDaily() {
    await this.exchangeRates.refresh();
  }
}
