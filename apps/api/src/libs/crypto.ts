import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';

/**
 * Encryption at rest for third-party tokens (AES-256-GCM).
 * The key is any long secret from the environment; it is hashed to 32 bytes.
 * Stored form: iv.tag.ciphertext (base64url), so a changed or wrong key fails loudly.
 */
const keyFrom = (secret: string): Buffer =>
  createHash('sha256').update(secret).digest();

export const encrypt = (plain: string, secret: string): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((part) => part.toString('base64url'))
    .join('.');
};

export const decrypt = (stored: string, secret: string): string => {
  const [iv, tag, data] = stored
    .split('.')
    .map((part) => Buffer.from(part, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    'utf8',
  );
};
