// Added by Mohamed Hesham: ITN-10, ITN-14, ITN-16
/** Only the fields that were actually sent, so "not sent" never erases a stored value. null is kept. */
export function definedOnly<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined)) as Partial<T>;
}
