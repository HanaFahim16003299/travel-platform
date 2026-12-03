// Added by Mohamed Hesham: ITN-18
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { fetchLatestRates, FX_BASE, type LatestRates } from './fx-rates.client.js';
import { ExchangeRate } from './schemas/exchange-rate.schema.js';

/** After a failed fetch, wait this long before a request may try the API again. */
const RETRY_AFTER_MS = 60 * 60 * 1000;
const utcDay = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class ExchangeRatesService {
  private readonly logger = new Logger(ExchangeRatesService.name);
  private lastFailureAt = 0;
  private pending?: Promise<LatestRates | null>;

  constructor(
    @InjectModel(ExchangeRate.name) private readonly model: Model<ExchangeRate>,
    private readonly config: ConfigService,
  ) {}

  /** Today's rates; the last cached ones if the API fails; null if there never were any. */
  async latest(): Promise<LatestRates | null> {
    const cached = await this.model.findOne({ base: FX_BASE }).lean<ExchangeRate>();
    if (cached && utcDay(cached.fetchedAt) === utcDay(new Date())) return cached;
    if (Date.now() - this.lastFailureAt < RETRY_AFTER_MS) return cached;
    return (await this.refresh()) ?? cached;
  }

  /** Fetch and cache; callers arriving while a fetch is running share it. */
  refresh(): Promise<LatestRates | null> {
    this.pending ??= this.fetchAndCache().finally(() => (this.pending = undefined));
    return this.pending;
  }

  /** Never throws on an API failure: returns null and keeps the old cache. */
  private async fetchAndCache(): Promise<LatestRates | null> {
    try {
      const latest = await fetchLatestRates(this.config.get<string>('FXRATES_API_KEY'));
      return await this.model
        .findOneAndUpdate({ base: FX_BASE }, { $set: { ...latest, fetchedAt: new Date() } }, { upsert: true, new: true })
        .lean<ExchangeRate>();
    } catch (error) {
      this.lastFailureAt = Date.now();
      this.logger.warn(`Exchange rates not refreshed: ${(error as Error).message}`);
      return null;
    }
  }
}
