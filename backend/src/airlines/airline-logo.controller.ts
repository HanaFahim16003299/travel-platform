// Added by Mohamed Hesham: GEN-08, FLT-01. The admin (who creates the profile) and the
// airline's own moderator manage the logo.
import {
  Controller,
  Delete,
  Param,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, ProviderScope } from '../auth/decorators.js';
import { ProviderType, Role } from '../common/enums/index.js';
import { imageUploadOptions } from '../uploads/image-upload.options.js';
import { ImageUploadExceptionFilter } from '../uploads/image-upload-exception.filter.js';
import { AirlineLogoService } from './airline-logo.service.js';

@ApiTags('Airlines')
@Controller('airlines/:id/logo')
export class AirlineLogoController {
  constructor(private readonly logos: AirlineLogoService) {}

  @Post()
  @ProviderScope(ProviderType.Airline, 'id', true)
  @Auth(Role.AirlineModerator, Role.Admin)
  @UseInterceptors(FileInterceptor('image', imageUploadOptions()))
  @UseFilters(ImageUploadExceptionFilter)
  @ApiOperation({ summary: 'Set or replace the airline logo (JPG/PNG, 5 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  set(@Param('id') id: string, @UploadedFile() file?: Express.Multer.File) {
    return this.logos.set(id, file);
  }

  @Delete()
  @ProviderScope(ProviderType.Airline, 'id', true)
  @Auth(Role.AirlineModerator, Role.Admin)
  @ApiOperation({ summary: 'Remove the airline logo' })
  remove(@Param('id') id: string) {
    return this.logos.remove(id);
  }
}
