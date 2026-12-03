// Added by Mohamed Hesham: ITN-18 - the HTTP call is mocked, no network.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { convertAmount } from './convert-amount.js';
import { ExchangeRatesService } from './exchange-rates.service.js';

const NOW = new Date('2026-12-03T10:00:00Z');
const apiBody = { success: true, base: 'USD', date: '2026-12-03T00:00:00.000Z', rates: { EUR: 0.9, EGP: 50 } };
const old = { rates: { USD: 1, EUR: 0.8 }, rateDate: new Date('2026-12-01T00:00:00Z'), fetchedAt: new Date('2026-12-01T00:05:00Z') };

function setup(cached: unknown = null, apiKey?: string) {
  const model = {
    findOne: vi.fn(() => ({ lean: vi.fn().mockResolvedValue(cached) })),
    findOneAndUpdate: vi.fn((_filter, update) => ({ lean: vi.fn().mockResolvedValue(update.$set) })),
  };
  const config = { get: vi.fn(() => apiKey) };
  return { model, service: new ExchangeRatesService(model as never, config as never) };
}

const fetchMock = vi.fn();
const respond = (body: unknown, ok = true) => fetchMock.mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => body });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ExchangeRatesService (ITN-18)', () => {
  it('fetches from FXRatesAPI and caches the rates with their date', async () => {
    respond(apiBody);
    const { service, model } = setup();
    const result = await service.latest();
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://api.fxratesapi.com/latest?base=USD');
    expect(result?.rates).toEqual({ EUR: 0.9, EGP: 50, USD: 1 });
    expect(result?.rateDate).toEqual(new Date('2026-12-03T00:00:00Z'));
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { base: 'USD' },
      { $set: expect.objectContaining({ fetchedAt: NOW }) },
      { upsert: true, new: true },
    );
  });

  it('sends the API key from the environment when there is one', async () => {
    respond(apiBody);
    await setup(null, 'k-123').service.latest();
    expect(String(fetchMock.mock.calls[0][0])).toContain('api_key=k-123');
  });

  it('does not call the API again when the cache is from today', async () => {
    const today = { ...old, fetchedAt: new Date('2026-12-03T00:05:00Z') };
    expect(await setup(today).service.latest()).toBe(today);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a network error', () => fetchMock.mockRejectedValue(new Error('down'))],
    ['an HTTP error', () => respond({}, false)],
    ['success: false', () => respond({ success: false })],
    ['no usable rates', () => respond({ rates: { EUR: 'x' } })],
  ])('keeps the last cached rates on %s, and waits before retrying', async (_name, arrange) => {
    arrange();
    const { service, model } = setup(old);
    expect(await service.latest()).toBe(old);
    expect(await service.latest()).toBe(old);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(model.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('calls the API once when several requests arrive together', async () => {
    respond(apiBody);
    const { service } = setup();
    await Promise.all([service.latest(), service.latest(), service.latest()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns null when there is nothing cached and the API is down', async () => {
    fetchMock.mockRejectedValue(new Error('down'));
    expect(await setup().service.latest()).toBeNull();
  });
});

describe('convertAmount', () => {
  const rates = { USD: 1, EUR: 0.9, EGP: 45 };
  it('converts through the base currency', () => {
    expect(convertAmount(90, 'EUR', 'EGP', rates)).toBeCloseTo(4500);
    expect(convertAmount(5, 'XYZ', 'XYZ')).toBe(5);
  });
  it('returns null for a code without a rate', () => {
    expect(convertAmount(1, 'XYZ', 'EUR', rates)).toBeNull();
    expect(convertAmount(1, 'EUR', 'constructor', rates)).toBeNull();
    expect(convertAmount(1, 'EUR', 'USD')).toBeNull();
  });
});
