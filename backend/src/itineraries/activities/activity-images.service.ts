// Added by Mohamed Hesham: ITN-12, GEN-08. The upload options already rejected anything
// that is not a JPG/PNG of at most 5 MB.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuthUser } from '../../auth/decorators.js';
import { deleteStoredImage } from '../../uploads/stored-image.js';
import { UploadsService } from '../../uploads/uploads.service.js';
import { MAX_IMAGES_PER_ACTIVITY } from '../itinerary.constants.js';
import { Activity } from '../schemas/activity.schema.js';
import { ItineraryAccess } from '../shared/itinerary-access.service.js';
import { deleteUnreferencedImages } from './activity-image-files.js';

@Injectable()
export class ActivityImagesService {
  constructor(
    @InjectModel(Activity.name) private readonly model: Model<Activity>,
    private readonly access: ItineraryAccess,
    private readonly uploads: UploadsService,
  ) {}

  async add(user: AuthUser, activityId: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Image file is required');
    try {
      await this.access.loadEntry(this.model, activityId, user, 'Activity');
      // matches only while the last slot is free, so parallel uploads cannot pass the limit
      const activity = await this.model
        .findOneAndUpdate(
          { _id: activityId, [`images.${MAX_IMAGES_PER_ACTIVITY - 1}`]: { $exists: false } },
          { $push: { images: this.uploads.publicUrl(file.filename) } },
          { new: true },
        )
        .lean();
      if (!activity) throw new BadRequestException(`An activity can have at most ${MAX_IMAGES_PER_ACTIVITY} images`);
      return activity;
    } catch (error) {
      // the file is already on disk, so a rejected upload must not leave it behind
      await deleteStoredImage(file.filename);
      throw error;
    }
  }

  /** `imageId` is the file name, the last part of the image url. */
  async remove(user: AuthUser, activityId: string, imageId: string) {
    const current = await this.access.loadEntry(this.model, activityId, user, 'Activity');
    const url = this.uploads.publicUrl(imageId);
    if (!current.images.includes(url)) throw new NotFoundException('Image not found');

    const activity = await this.model
      .findOneAndUpdate({ _id: activityId }, { $pull: { images: url } }, { new: true })
      .lean();
    await deleteUnreferencedImages(this.model, [url]);
    return activity;
  }
}
