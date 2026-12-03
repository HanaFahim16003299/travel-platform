// Added by Mohamed Hesham: ITN-18 - the only place that talks to FXRatesAPI (the project's required source).
export const FX_BASE = 'USD';
const FX_URL = 'https://api.fxratesapi.com/latest';
const TIMEOUT_MS = 5000;

export interface LatestRates {
  rates: Record<string, number>;
  rateDate: Date;
}

/** Throws on any failure: no response, bad status, or a body without usable rates. */
export async function fetchLatestRates(apiKey?: string): Promise<LatestRates> {
  const url = new URL(FX_URL);
  url.searchParams.set('base', FX_BASE);
  if (apiKey) url.searchParams.set('api_key', apiKey);

  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`FXRatesAPI answered ${response.status}`);
  const body = (await response.json()) as { success?: boolean; date?: string; timestamp?: number; rates?: object };

  const usable = Object.entries(body.rates ?? {}).filter(([, rate]) => typeof rate === 'number' && rate > 0);
  if (body.success === false || usable.length === 0) throw new Error('FXRatesAPI returned no rates');

  const rateDate = new Date(body.date ?? (body.timestamp ? body.timestamp * 1000 : Date.now()));
  return {
    rates: { ...(Object.fromEntries(usable) as Record<string, number>), [FX_BASE]: 1 },
    rateDate: Number.isNaN(rateDate.getTime()) ? new Date() : rateDate,
  };
}
