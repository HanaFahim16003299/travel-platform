import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { open } from 'node:fs/promises';
import type { Observable } from 'rxjs';
import { IMAGE_SIGNATURE_LENGTH, matchesImageType } from './image-signature.js';
import { deleteStoredImage } from './stored-image.js';

// Added by Mohamed Hesham (GEN-08, GEN-13). Runs after FileInterceptor has
// saved the upload: if the saved bytes are not the JPG or PNG the client
// declared, the file is deleted and the request is answered with 400.
@Injectable()
export class ImageContentInterceptor implements NestInterceptor {
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const file = context.switchToHttp().getRequest<{ file?: Express.Multer.File }>().file;
    if (file && !matchesImageType(await readHead(file.path), file.mimetype)) {
      await deleteStoredImage(file.filename);
      throw new BadRequestException('Only JPEG and PNG images are allowed');
    }
    return next.handle();
  }
}

async function readHead(path: string): Promise<Buffer> {
  const handle = await open(path, 'r');
  try {
    const buffer = Buffer.alloc(IMAGE_SIGNATURE_LENGTH);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}
