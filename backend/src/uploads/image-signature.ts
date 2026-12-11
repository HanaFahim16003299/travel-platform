// Added by Mohamed Hesham (GEN-08, GEN-13): the content type in an upload is
// chosen by the client, so the backend also checks the file's first bytes
// ("magic numbers") before it keeps an image.
const SIGNATURES: Record<string, readonly number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

/** Number of leading bytes needed to recognise any accepted image type. */
export const IMAGE_SIGNATURE_LENGTH = Math.max(
  ...Object.values(SIGNATURES).map((s) => s.length),
);

/** True when `head` starts with the signature of the declared `mimetype`. */
export function matchesImageType(head: Buffer, mimetype: string): boolean {
  const signature = SIGNATURES[mimetype];
  if (!signature || head.length < signature.length) return false;
  return signature.every((byte, i) => head[i] === byte);
}
