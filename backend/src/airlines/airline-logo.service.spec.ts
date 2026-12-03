// Added by Mohamed Hesham: GEN-08, FLT-01
import { beforeEach, describe, expect, it, vi } from 'vitest';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AirlineLogoService } from './airline-logo.service.js';
import { UpdateAirlineDto } from './dto/update-airline.dto.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { deleteStoredImage } from '../uploads/stored-image.js';

vi.mock('../uploads/stored-image.js', () => ({ deleteStoredImage: vi.fn() }));

const id = '507f1f77bcf86cd799439015';
const file = { filename: 'new.png' } as Express.Multer.File;
const lean = (value: unknown) => ({ lean: vi.fn().mockResolvedValue(value) });

describe('AirlineLogoService', () => {
  const airlineModel = { findOneAndUpdate: vi.fn() };
  const service = new AirlineLogoService(
    airlineModel as never,
    new UploadsService(),
  );

  beforeEach(() => vi.clearAllMocks());

  it('replaces the logo and deletes the previous file', async () => {
    airlineModel.findOneAndUpdate.mockReturnValue(
      lean({ _id: id, logo: '/uploads/old.png' }),
    );

    const airline = await service.set(id, file);

    expect(airline.logo).toBe('/uploads/new.png');
    expect(deleteStoredImage).toHaveBeenCalledWith('old.png');
  });

  it('deletes the uploaded file when the airline is not found', async () => {
    airlineModel.findOneAndUpdate.mockReturnValue(lean(null));

    await expect(service.set(id, file)).rejects.toThrow('Airline not found');
    expect(deleteStoredImage).toHaveBeenCalledWith('new.png');
  });

  it('removes the logo and its file', async () => {
    airlineModel.findOneAndUpdate.mockReturnValue(
      lean({ _id: id, logo: '/uploads/old.png' }),
    );

    const airline = await service.remove(id);

    expect(airline).not.toHaveProperty('logo');
    expect(deleteStoredImage).toHaveBeenCalledWith('old.png');
  });

  it('does not let a profile edit set the logo url', async () => {
    const errors = await validate(
      plainToInstance(UpdateAirlineDto, { logo: '/uploads/x.png' }),
      { whitelist: true, forbidNonWhitelisted: true },
    );

    expect(errors.map((e) => e.property)).toEqual(['logo']);
  });
});
