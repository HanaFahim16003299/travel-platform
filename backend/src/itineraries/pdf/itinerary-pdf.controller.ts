// ITN-28
import { Controller, Get, Param, Res, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { ItineraryPdfService } from './itinerary-pdf.service.js';

@ApiTags('Itineraries')
@Controller('itineraries/:id/pdf')
@Auth(Role.User) // ownership is checked in the store (loadOwned)
export class ItineraryPdfController {
  constructor(private readonly pdf: ItineraryPdfService) {}

  @Get()
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: 'ITN-28 Download one of my itineraries as a PDF (owner only)',
  })
  async download(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { buffer, filename } = await this.pdf.build(user, id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return new StreamableFile(buffer);
  }
}
