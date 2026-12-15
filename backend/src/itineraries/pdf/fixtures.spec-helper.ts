// Shared sample data for the ITN-28 specs (not a spec itself).
import type { PdfInput } from './itinerary-pdf.model.js';

export const DAY1 = 'day-1';
export const DAY2 = 'day-2';

export function sampleInput(overrides: Partial<PdfInput> = {}): PdfInput {
  return {
    itinerary: {
      title: 'Cairo and Dubai',
      description: 'A short trip',
      visibility: 'private',
      startDate: new Date('2026-06-15T00:00:00.000Z'),
      countryIds: ['country-eg', 'country-ae'],
      days: [
        {
          _id: DAY1,
          cityId: 'city-cairo',
          dayNumber: 1,
          date: new Date('2026-06-15T00:00:00.000Z'),
          notes: 'Arrive late',
        },
        {
          _id: DAY2,
          cityId: 'city-dubai',
          dayNumber: 2,
          date: new Date('2026-06-16T00:00:00.000Z'),
          title: 'Skyline day',
        },
      ],
    },
    children: {
      activities: [
        {
          dayId: DAY1,
          name: 'Dinner',
          description: 'Nile view',
          cost: 30,
          currency: 'USD',
          images: [],
        },
        {
          dayId: DAY1,
          name: 'Pyramids',
          description: 'Giza',
          time: '09:30',
          images: ['/uploads/a.jpg', '/uploads/b.png'],
        },
      ],
      budgetEntries: [
        { dayId: DAY1, category: 'food', amount: 12.5, currency: 'USD' },
      ],
      transportCosts: [
        {
          dayId: DAY2,
          mode: 'Flight',
          fromCityId: 'city-cairo',
          toCityId: 'city-dubai',
          amount: 200,
          currency: 'USD',
        },
      ],
    },
    summary: {
      currency: 'USD',
      rateDate: null,
      total: 242.5,
      byCategory: {
        food: 12.5,
        accommodation: 0,
        inCityTransport: 0,
        activities: 30,
        intercityTransport: 200,
      },
      byDay: [
        { dayId: DAY1, dayNumber: 1, total: 42.5 },
        { dayId: DAY2, dayNumber: 2, total: 200 },
      ],
      cityGroups: [
        { cityId: 'city-cairo', fromDay: 1, toDay: 1, nights: 1, total: 42.5 },
        { cityId: 'city-dubai', fromDay: 2, toDay: 2, nights: 1, total: 200 },
      ],
      unconverted: [],
    },
    cityNames: new Map([
      ['city-cairo', 'Cairo'],
      ['city-dubai', 'Dubai'],
    ]),
    countryNames: new Map([
      ['country-eg', 'Egypt'],
      ['country-ae', 'United Arab Emirates'],
    ]),
    generatedAt: new Date('2026-12-15T10:00:00.000Z'),
    ...overrides,
  };
}
