// GEN-08 checked over real HTTP (the same request Swagger sends), written by
// Mohamed Hesham: a WebP photo, a photo over 5 MB and a 6th photo must all be
// rejected with 400. Login and ownership guards are not under test here, so
// they are replaced with guards that let every request through.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HotelImagesController } from './hotel-images.controller.js';
import { HotelImagesService } from './hotel-images.service.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { MustChangePasswordGuard } from '../../auth/guards/must-change-password.guard.js';
import { ProviderScopeGuard } from '../../auth/guards/provider-scope.guard.js';

// Vitest emits no decorator metadata, which the real schema needs; the service
// is replaced below, so its schema import only has to load.
vi.mock('../schemas/hotel.schema.js', () => ({ Hotel: { name: 'Hotel' }, HotelSchema: {} }));
vi.mock('../../users/schemas/user.schema.js', () => ({ User: { name: 'User' }, UserSchema: {} }));

const HOTEL_ID = '507f1f77bcf86cd799439011';
const allow = { canActivate: () => true };

// The first bytes ("magic numbers") that identify each format.
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0, 0, 0]),
  Buffer.from('WEBPVP8 '),
  Buffer.alloc(64),
]);

describe('POST /hotels/:id/images (GEN-08 over HTTP)', () => {
  let app: INestApplication;
  let uploadDir: string;
  const service = { add: vi.fn(), remove: vi.fn() };

  beforeAll(async () => {
    uploadDir = mkdtempSync(join(tmpdir(), 'hotel-images-'));
    process.env.UPLOAD_DIR = uploadDir;
    const moduleRef = await Test.createTestingModule({
      controllers: [HotelImagesController],
      providers: [{ provide: HotelImagesService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(allow)
      .overrideGuard(RolesGuard)
      .useValue(allow)
      .overrideGuard(MustChangePasswordGuard)
      .useValue(allow)
      .overrideGuard(ProviderScopeGuard)
      .useValue(allow)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    delete process.env.UPLOAD_DIR;
    rmSync(uploadDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    service.add.mockReset();
    service.add.mockImplementation(async (_id: string, file: Express.Multer.File) => ({
      images: [`/uploads/${file.filename}`],
    }));
  });

  const upload = (buffer: Buffer, filename: string, contentType: string) =>
    request(app.getHttpServer())
      .post(`/hotels/${HOTEL_ID}/images`)
      .attach('image', buffer, { filename, contentType });

  it('accepts a JPG', async () => {
    const res = await upload(JPG, 'room.jpg', 'image/jpeg');
    expect(res.status).toBe(201);
    expect(service.add).toHaveBeenCalledTimes(1);
  });

  it('accepts a PNG', async () => {
    const res = await upload(PNG, 'room.png', 'image/png');
    expect(res.status).toBe(201);
  });

  it('rejects a WebP photo with 400', async () => {
    const res = await upload(WEBP, 'room.webp', 'image/webp');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/JPEG and PNG/);
    expect(service.add).not.toHaveBeenCalled();
  });

  it('rejects a WebP photo renamed to .jpg with 400 and keeps no file', async () => {
    const before = readdirSync(uploadDir);
    const res = await upload(WEBP, 'room.jpg', 'image/jpeg');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/JPEG and PNG/);
    expect(service.add).not.toHaveBeenCalled();
    expect(readdirSync(uploadDir)).toEqual(before);
  });

  it('rejects a photo over 5 MB with 400', async () => {
    const big = Buffer.concat([JPG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await upload(big, 'big.jpg', 'image/jpeg');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Image must be 5 MB or smaller');
    expect(service.add).not.toHaveBeenCalled();
  });

  it('answers 400 when the hotel already has 5 photos (6th photo)', async () => {
    service.add.mockRejectedValue(new BadRequestException('A hotel can have at most 5 images'));
    const res = await upload(JPG, 'sixth.jpg', 'image/jpeg');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A hotel can have at most 5 images');
  });
});
