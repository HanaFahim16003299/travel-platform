// Changed by Mohamed Hesham: ITN-18
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExchangeRatesScheduler } from './exchange-rates.scheduler.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import { ExchangeRate, ExchangeRateSchema } from './schemas/exchange-rate.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: ExchangeRate.name, schema: ExchangeRateSchema }])],
  providers: [ExchangeRatesService, ExchangeRatesScheduler],
  exports: [ExchangeRatesService],
})
export class ExchangeRatesModule {}
