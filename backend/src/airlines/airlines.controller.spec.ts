// FLT-01, FLT-08, FLT-09: the moderator routes must run the login guard
// before the provider-ownership guard. With the guards in the wrong order,
// ProviderScopeGuard reads req.user before JwtAuthGuard has set it, which
// throws and surfaces as 500 for every caller, including a legitimate
// moderator.
// Changed by Mohamed Hesham: FLT-01-FLT-08-FLT-09
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { Types } from 'mongoose';
import { AirlinesController } from './airlines.controller.js';
import { AirlinesService } from './airlines.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ProviderScopeGuard } from '../auth/guards/provider-scope.guard.js';
import { User } from '../users/schemas/user.schema.js';
import { AccountStatus, ProviderType, Role } from '../common/enums/index.js';

// Vitest does not emit the decorator metadata the real schema needs; the
// guards under test only need the model token and findById(...).lean(), both
// supplied directly below. Same workaround as users.controller.spec.ts.
vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

const ownAirlineId = new Types.ObjectId().toString();
const otherAirlineId = new Types.ObjectId().toString();
const moderatorId = new Types.ObjectId().toString();
const otherModeratorId = new Types.ObjectId().toString();

const usersByToken: Record<string, Record<string, unknown>> = {
  [moderatorId]: {
    _id: moderatorId,
    role: Role.AirlineModerator,
    status: AccountStatus.Active,
    tokenVersion: 0,
    assignedProvider: { type: ProviderType.Airline, providerId: ownAirlineId },
  },
  [otherModeratorId]: {
    _id: otherModeratorId,
    role: Role.AirlineModerator,
    status: AccountStatus.Active,
    tokenVersion: 0,
    assignedProvider: { type: ProviderType.Airline, providerId: otherAirlineId },
  },
};

describe('AirlinesController moderator routes (FLT-01, FLT-08, FLT-09)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const airlinesService = {
    update: vi.fn().mockResolvedValue({ id: ownAirlineId }),
    updateBaggagePolicy: vi.fn().mockResolvedValue({ id: ownAirlineId }),
    updateCancellationPolicy: vi.fn().mockResolvedValue({ id: ownAirlineId }),
    findOne: vi.fn(),
    create: vi.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'test-secret' })],
      controllers: [AirlinesController],
      providers: [
        { provide: AirlinesService, useValue: airlinesService },
        {
          provide: getModelToken(User.name),
          useValue: {
            findById: (id: string) => ({
              lean: () => Promise.resolve(usersByToken[id] ?? null),
            }),
          },
        },
        JwtAuthGuard,
        RolesGuard,
        ProviderScopeGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    jwt = moduleRef.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  const cookieFor = async (userId: string) =>
    `access_token=${await jwt.signAsync({ sub: userId, tv: 0 })}`;

  const routes: Array<{ name: string; method: 'patch' | 'put'; path: string; body: object }> = [
    { name: 'PATCH :id', method: 'patch', path: `/airlines/${ownAirlineId}`, body: { name: 'Updated' } },
    {
      name: 'PUT :id/baggage-policy',
      method: 'put',
      path: `/airlines/${ownAirlineId}/baggage-policy`,
      body: { maxExtraBags: 2 },
    },
    {
      name: 'PUT :id/cancellation-policy',
      method: 'put',
      path: `/airlines/${ownAirlineId}/cancellation-policy`,
      body: { refundable: true },
    },
  ];

  for (const route of routes) {
    describe(route.name, () => {
      it('returns 200 for the assigned moderator', async () => {
        const cookie = await cookieFor(moderatorId);
        const res = await request(app.getHttpServer())
          [route.method](route.path)
          .set('Cookie', cookie)
          .send(route.body);
        expect(res.status).toBe(200);
      });

      it("returns 403 for another airline's moderator", async () => {
        const cookie = await cookieFor(otherModeratorId);
        const res = await request(app.getHttpServer())
          [route.method](route.path)
          .set('Cookie', cookie)
          .send(route.body);
        expect(res.status).toBe(403);
      });

      it('returns 401 with no cookie', async () => {
        const res = await request(app.getHttpServer())[route.method](route.path).send(route.body);
        expect(res.status).toBe(401);
      });
    });
  }

  it('rejects isActive in the PATCH :id body with 400 (ACC-15: admin-only)', async () => {
    const cookie = await cookieFor(moderatorId);
    const res = await request(app.getHttpServer())
      .patch(`/airlines/${ownAirlineId}`)
      .set('Cookie', cookie)
      .send({ name: 'Updated', isActive: true });
    expect(res.status).toBe(400);
  });
});
