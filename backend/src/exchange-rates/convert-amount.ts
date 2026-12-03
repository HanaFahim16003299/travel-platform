// Added by Mohamed Hesham: ITN-18
// PURE. `rates` = how many units of each currency one unit of the base buys.
export function convertAmount(amount: number, from: string, to: string, rates?: Record<string, number>): number | null {
  if (from === to) return amount;
  if (!rates || !Object.hasOwn(rates, from) || !Object.hasOwn(rates, to)) return null;
  return (amount / rates[from]) * rates[to];
}
