import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * AES-256-GCM for secrets at rest. Stored format: `iv:authTag:ciphertext` (base64).
 *
 * `context` is authenticated with the data (AAD), so a ciphertext copied into
 * another provider's row or another column fails to decrypt.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class EncryptionKeyError extends Error {
  constructor() {
    super('PAYMENT_ENCRYPTION_KEY is missing or invalid: it must be 32 random bytes written as 64 hex characters (or base64).');
    this.name = 'EncryptionKeyError';
  }
}

export class DecryptionError extends Error {
  constructor() {
    super('Saved payment credentials could not be decrypted: PAYMENT_ENCRYPTION_KEY has changed or the data was altered.');
    this.name = 'DecryptionError';
  }
}

/** Accepts 64 hex characters or the base64 form of 32 bytes; throws otherwise. */
export function parseEncryptionKey(raw: string | undefined): Buffer {
  const value = (raw ?? '').trim();
  let key: Buffer | null = null;
  if (/^[0-9a-f]{64}$/i.test(value)) key = Buffer.from(value, 'hex');
  else if (/^[A-Za-z0-9+/]{43}=$/.test(value)) key = Buffer.from(value, 'base64');
  // a repeated byte ("000…") is a placeholder, not a key
  if (!key || key.length !== 32 || new Set(key).size < 8) throw new EncryptionKeyError();
  return key;
}

export function encryptSecret(plain: string, key: Buffer, context: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(context, 'utf8'));
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join(':');
}

export function decryptSecret(stored: string, key: Buffer, context: string): string {
  try {
    const [iv, tag, data] = stored.split(':').map((p) => Buffer.from(p, 'base64'));
    if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error('bad format');
    const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(context, 'utf8'));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    throw new DecryptionError(); // never surface the underlying error or input
  }
}

/** "sk_live_51Ab…9a2f" → "sk_live_••••9a2f" */
export function maskSecret(secret: string): string {
  const prefix = /^(?:[a-z]+_(?:test|live)_|whsec_)/.exec(secret)?.[0] ?? '';
  const tail = secret.length - prefix.length >= 12 ? secret.slice(-4) : '';
  return `${prefix}••••${tail}`;
}
