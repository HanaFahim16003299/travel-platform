import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import bcrypt from 'bcrypt';
import { Auth, CurrentUser } from '../auth/decorators.js';
import type { AuthUser } from '../auth/decorators.js';
// Changed by Mohamed Hesham: ACC-19
import { clearSessionCookies } from '../auth/session.js';
import { User } from './schemas/user.schema.js';
import { DeactivateAccountDto, UpdateProfileDto } from './dto/users.dto.js';
import { AccountStatus } from '../common/enums/index.js';
import { FlightBookingsService } from '../flight-bookings/flight-bookings.service.js';
import { ReferenceDataService } from '../reference-data/reference-data.service.js';
// Added by Mohamed Hesham: ACC-12
import { HotelBookingsService } from '../hotel-bookings/hotel-bookings.service.js';

const HIDE = '-tokenVersion -failedLoginAttempts -lockUntil -__v';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    @InjectModel(User.name) private users: Model<User>,
    // ACC-12: added by Joumana Hozayen (review B1).
    private readonly flightBookings: FlightBookingsService,
    // Changed by Mohamed Hesham: ACC-09
    private readonly referenceData: ReferenceDataService,
    // Added by Mohamed Hesham: ACC-12
    private readonly hotelBookings: HotelBookingsService,
  ) {}

  @Get('me')
  @Auth()
  @ApiOperation({ summary: 'ACC-11 View my profile' })
  me(@CurrentUser() u: AuthUser) {
    return this.users.findById(u.id).select(HIDE).lean();
  }

  @Patch('me')
  @Auth()
  @ApiOperation({
    summary: 'ACC-09 Update my profile (email/role cannot change)',
  })
  async update(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfileDto) {
    const set: Record<string, unknown> = {};
    for (const k of ['firstName', 'lastName', 'phone'] as const)
      if (dto[k] !== undefined) set[k] = dto[k];
    if (dto.preferences?.currency) {
      // Changed by Mohamed Hesham: ACC-09 - save only if every field is valid.
      const currency = dto.preferences.currency.toUpperCase();
      if (!(await this.referenceData.isSupportedCurrency(currency)))
        throw new BadRequestException('Unsupported currency');
      set['preferences.currency'] = currency;
    }
    if (dto.preferences?.language)
      set['preferences.language'] = dto.preferences.language;
    return this.users
      .findByIdAndUpdate(u.id, { $set: set }, { new: true })
      .select(HIDE)
      .lean();
  }

  @Delete('me')
  @HttpCode(200)
  @Auth()
  @ApiOperation({
    summary:
      // Changed by Mohamed Hesham: ACC-12
      'ACC-12 Deactivate my account (password confirmation). Refused with 409 while you have upcoming confirmed flight or hotel bookings.',
  })
  async deactivate(
    @CurrentUser() u: AuthUser,
    @Body() dto: DeactivateAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.users.findById(u.id).select('+passwordHash');
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))
      throw new UnauthorizedException('Password is incorrect');
    // ACC-12: not allowed while upcoming confirmed flight bookings exist (review B1, Joumana Hozayen).
    if (await this.flightBookings.hasUpcomingConfirmedBookings(u.id))
      throw new ConflictException(
        'You cannot deactivate your account while you have upcoming confirmed flight bookings. Cancel them or wait until they are completed.',
      );
    // Added by Mohamed Hesham: ACC-12
    if (await this.hotelBookings.hasUpcomingConfirmedBookings(u.id))
      throw new ConflictException(
        'You cannot deactivate your account while you have upcoming confirmed hotel reservations. Cancel them or wait until the stay is over.',
      );
    // Added by Mohamed Hesham: ACC-12 - a payment in progress could confirm a booking.
    if (
      (await this.flightBookings.hasActiveHold(u.id)) ||
      (await this.hotelBookings.hasActiveHold(u.id))
    )
      throw new ConflictException(
        'You have a booking waiting for payment. Pay and cancel it, or wait for the hold to expire.',
      );
    user.status = AccountStatus.Deactivated;
    user.deactivatedAt = new Date();
    user.tokenVersion += 1;
    await user.save();
    // Changed by Mohamed Hesham: ACC-19
    clearSessionCookies(res);
    return { message: 'Account deactivated' };
  }
}
