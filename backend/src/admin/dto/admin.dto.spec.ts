// ACC-14, GEN-05: default page size is 10.
// Changed by Mohamed Hesham: ACC-14-GEN-05
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { ListAccountsQuery, ListProvidersQuery } from './admin.dto.js';

describe('Admin list query defaults (ACC-14, GEN-05)', () => {
  it('ListAccountsQuery defaults limit to 10', () => {
    expect(plainToInstance(ListAccountsQuery, {}).limit).toBe(10);
  });

  it('ListProvidersQuery defaults limit to 10', () => {
    expect(plainToInstance(ListProvidersQuery, {}).limit).toBe(10);
  });
});
