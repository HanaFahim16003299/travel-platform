import { describe, expect, it } from 'vitest';
import { matchesImageType } from './image-signature.js';

// Tests written by Mohamed Hesham for GEN-08: the file's first bytes must match
// the type the client declared, so a renamed WebP or GIF cannot pass as a JPG.
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'latin1');
const GIF = Buffer.from('GIF89a\x00\x00', 'latin1');

describe('matchesImageType', () => {
  it('accepts JPG bytes declared as image/jpeg', () => {
    expect(matchesImageType(JPG, 'image/jpeg')).toBe(true);
  });

  it('accepts PNG bytes declared as image/png', () => {
    expect(matchesImageType(PNG, 'image/png')).toBe(true);
  });

  it('rejects WebP and GIF bytes declared as image/jpeg', () => {
    expect(matchesImageType(WEBP, 'image/jpeg')).toBe(false);
    expect(matchesImageType(GIF, 'image/jpeg')).toBe(false);
  });

  it('rejects PNG bytes declared as image/jpeg', () => {
    expect(matchesImageType(PNG, 'image/jpeg')).toBe(false);
  });

  it('rejects a file too short to hold a signature', () => {
    expect(matchesImageType(Buffer.from([0xff, 0xd8]), 'image/jpeg')).toBe(false);
  });

  it('rejects any other declared type', () => {
    expect(matchesImageType(JPG, 'image/webp')).toBe(false);
  });
});
