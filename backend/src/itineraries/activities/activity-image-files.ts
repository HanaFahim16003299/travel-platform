// Added by Mohamed Hesham: ITN-12, ITN-21
import { basename } from 'node:path';
import { deleteStoredImage } from '../../uploads/stored-image.js';

/**
 * Call AFTER the database no longer holds the reference. A clone shows the same file as its
 * original, so a file is deleted only when no activity uses its url any more.
 */
export async function deleteUnreferencedImages(
  activities: { exists(filter: { images: string }): PromiseLike<unknown> },
  urls: readonly string[],
) {
  for (const url of urls) {
    if (!(await activities.exists({ images: url }))) await deleteStoredImage(basename(url));
  }
}
