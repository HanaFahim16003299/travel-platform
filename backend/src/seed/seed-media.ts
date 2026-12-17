// Row IMG: pictures used by the seeded records, and files for the upload tests.
import { randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { uploadDir } from '../uploads/image-upload.options.js';

const IMAGES = join(process.cwd(), 'data', 'seed', 'images');
const GENERATED = join(process.cwd(), 'data', 'seed', 'generated');
const SIX_MB = 6 * 1024 * 1024;

/** Copies a picture into the uploads folder. One copy per use, because deleting a post deletes its files. */
export function storeImage(source: string) {
  const filename = `seed-${randomUUID()}${extname(source)}`;
  const folder = resolve(uploadDir());
  mkdirSync(folder, { recursive: true });
  copyFileSync(join(IMAGES, source), join(folder, filename));
  return { filename, url: `/uploads/${filename}` };
}

/** doc.pdf (wrong type) and big.jpg (a real JPG over 5 MB) are made here, so Git does not carry them. */
export function writeUploadTestFiles(): string {
  mkdirSync(GENERATED, { recursive: true });
  const pdf = join(GENERATED, 'doc.pdf');
  if (!existsSync(pdf)) writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  const big = join(GENERATED, 'big.jpg');
  if (!existsSync(big))
    writeFileSync(big, Buffer.concat([readFileSync(join(IMAGES, 'valid.jpg')), Buffer.alloc(SIX_MB)]));
  return GENERATED;
}
