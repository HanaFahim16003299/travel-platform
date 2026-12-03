import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Airline, AirlineSchema } from './schemas/airline.schema.js';
import { AirlinesController } from './airlines.controller.js';
import { AirlinesService } from './airlines.service.js';
import { AirlineLogoController } from './airline-logo.controller.js';
import { AirlineLogoService } from './airline-logo.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Airline.name, schema: AirlineSchema }]),
  ],
  // Changed by Mohamed Hesham: GEN-08 - logo upload.
  controllers: [AirlinesController, AirlineLogoController],
  providers: [AirlinesService, AirlineLogoService],
  exports: [AirlinesService, MongooseModule],
})
export class AirlinesModule {}
