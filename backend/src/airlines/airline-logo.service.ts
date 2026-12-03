// Added by Mohamed Hesham: GEN-08, FLT-01 - one JPG/PNG logo per airline, stored like
// hotel photos. The upload options already enforce the type and the 5 MB limit.
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { Airline, type AirlineDocument } from './schemas/airline.schema.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { deleteStoredImage } from '../uploads/stored-image.js';

@Injectable()
export class AirlineLogoService {
  constructor(
    @InjectModel(Airline.name)
    private readonly airlineModel: Model<AirlineDocument>,
    private readonly uploads: UploadsService,
  ) {}

  /** Sets or replaces the logo; the previous file is deleted. */
  async set(airlineId: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Image file is required');
    const logo = this.uploads.publicUrl(file.filename);
    // the file is already on disk, so a rejected upload must not leave it behind
    const previous = await this.swap(airlineId, { $set: { logo } }).catch(
      async (error: unknown) => {
        await deleteStoredImage(file.filename);
        throw error;
      },
    );
    await this.deleteUploaded(previous.logo);
    return { ...previous, logo };
  }

  async remove(airlineId: string) {
    const { logo, ...airline } = await this.swap(airlineId, {
      $unset: { logo: 1 },
    });
    await this.deleteUploaded(logo);
    return airline;
  }

  /** Applies the change in one step and returns the airline as it was before. */
  private async swap(airlineId: string, change: object) {
    if (!isValidObjectId(airlineId))
      throw new NotFoundException('Airline not found');
    const previous = await this.airlineModel
      .findOneAndUpdate({ _id: airlineId, isActive: true }, change, {
        new: false,
      })
      .lean();
    if (!previous) throw new NotFoundException('Airline not found');
    return previous;
  }

  /** Only files this server stored are deleted; external logo urls are left alone. */
  private async deleteUploaded(url?: string) {
    const prefix = this.uploads.publicUrl('');
    if (!url?.startsWith(prefix)) return;
    const filename = url.slice(prefix.length);
    if (/^[\w.-]+$/.test(filename)) await deleteStoredImage(filename);
  }
}
