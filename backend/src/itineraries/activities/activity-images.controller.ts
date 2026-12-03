// Added by Mohamed Hesham: ITN-12, GEN-08
import { Controller, Delete, Param, Post, UploadedFile, UseFilters, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, CurrentUser } from '../../auth/decorators.js';
import type { AuthUser } from '../../auth/decorators.js';
import { Role } from '../../common/enums/index.js';
import { ImageUploadExceptionFilter } from '../../uploads/image-upload-exception.filter.js';
import { imageUploadOptions } from '../../uploads/image-upload.options.js';
import { ActivityImagesService } from './activity-images.service.js';

@ApiTags('Itinerary Activities')
@Controller('activities/:id/images')
@Auth(Role.User) // ownership is checked in ItineraryAccess
export class ActivityImagesController {
  constructor(private readonly images: ActivityImagesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image', imageUploadOptions()))
  @UseFilters(ImageUploadExceptionFilter)
  @ApiOperation({ summary: 'ITN-12 Attach a JPG or PNG image (5 MB, max 5 per activity)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', required: ['image'], properties: { image: { type: 'string', format: 'binary' } } },
  })
  add(@CurrentUser() user: AuthUser, @Param('id') id: string, @UploadedFile() file?: Express.Multer.File) {
    return this.images.add(user, id, file);
  }

  @Delete(':imageId')
  @ApiOperation({ summary: 'ITN-12 Remove an image (imageId = file name at the end of its url)' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('imageId') imageId: string) {
    return this.images.remove(user, id, imageId);
  }
}
