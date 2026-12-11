import { applyDecorators, UseFilters, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageContentInterceptor } from './image-content.interceptor.js';
import { ImageUploadExceptionFilter } from './image-upload-exception.filter.js';
import { imageUploadOptions } from './image-upload.options.js';

/**
 * Added by Mohamed Hesham (GEN-08): every image route (post, activity, hotel,
 * airline logo) applies the same rules, so they share one decorator:
 * JPG/PNG type, the file's real content, at most 5 MB, and 400 on a reject.
 * Usage: @Post() @ImageUpload() add(@UploadedFile() file?: Express.Multer.File)
 */
export const ImageUpload = (field = 'image') =>
  applyDecorators(
    UseInterceptors(FileInterceptor(field, imageUploadOptions()), ImageContentInterceptor),
    UseFilters(ImageUploadExceptionFilter),
  );
