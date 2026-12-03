// Added by Mohamed Hesham: GEN-09, GEN-10
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { ModerationTarget } from '../blog/moderation-target.js';
import { ReviewsService } from './reviews.service.js';
import { Review } from './schemas/review.schema.js';
import type { ReviewDocument } from './schemas/review.schema.js';

@Injectable()
export class ReviewModerationService implements ModerationTarget {
  constructor(
    @InjectModel(Review.name)
    private readonly reviewModel: Model<ReviewDocument>,
    private readonly reviews: ReviewsService,
  ) {}

  async assertReportable(id: string) {
    const visible = await this.reviewModel.exists({ _id: id, hidden: { $ne: true } });
    if (!visible) throw new NotFoundException('Review not found');
  }

  async describe(id: string) {
    const review = await this.reviewModel.findById(id).lean();
    if (!review) return null;
    return {
      id: String(review._id),
      type: 'review',
      rating: review.rating,
      comment: review.comment,
      hotelId: String(review.hotelId),
      authorId: String(review.userId),
      hidden: review.hidden ?? false,
      createdAt: review.createdAt,
    };
  }

  async setHidden(id: string) {
    const review = await this.reviewModel
      .findByIdAndUpdate(id, { $set: { hidden: true } }, { new: true })
      .select('userId');
    if (!review) throw new NotFoundException('Review not found');
    return String(review.userId);
  }

  /** Deleting also recalculates the hotel's rating. */
  remove(id: string) {
    return this.reviews.removeAsAdmin(id);
  }
}
