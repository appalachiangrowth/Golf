import { randomBytes } from 'crypto';
import { DecryptionError, EncryptionKeyError, decryptSecret, encryptSecret, maskSecret, parseEncryptionKey } from './crypto.util';

const KEY = randomBytes(32);
const SECRET = 'sk_live_51AbCdEfGhIjKlMn9a2f';

describe('payment secret encryption', () => {
  it('round-trips and never repeats a ciphertext', () => {
    const a = encryptSecret(SECRET, KEY, 'stripe:secretKeyEnc');
    const b = encryptSecret(SECRET, KEY, 'stripe:secretKeyEnc');
    expect(a).not.toBe(b);
    expect(a).not.toContain('AbCdEf');
    expect(decryptSecret(a, KEY, 'stripe:secretKeyEnc')).toBe(SECRET);
  });

  it('rejects tampering, another key and another column', () => {
    const stored = encryptSecret(SECRET, KEY, 'stripe:secretKeyEnc');
    const [iv, tag, data] = stored.split(':');
    const flipped = Buffer.from(data, 'base64');
    flipped[0] ^= 1;
    expect(() => decryptSecret([iv, tag, flipped.toString('base64')].join(':'), KEY, 'stripe:secretKeyEnc')).toThrow(DecryptionError);
    expect(() => decryptSecret([iv, tag.slice(0, 8), data].join(':'), KEY, 'stripe:secretKeyEnc')).toThrow(DecryptionError);
    expect(() => decryptSecret(stored, randomBytes(32), 'stripe:secretKeyEnc')).toThrow(DecryptionError);
    expect(() => decryptSecret(stored, KEY, 'stripe:webhookSecretEnc')).toThrow(DecryptionError);
    expect(() => decryptSecret('garbage', KEY, 'stripe:secretKeyEnc')).toThrow(DecryptionError);
  });

  it('accepts only a real 32-byte key', () => {
    expect(parseEncryptionKey(KEY.toString('hex'))).toEqual(KEY);
    expect(parseEncryptionKey(KEY.toString('base64'))).toEqual(KEY);
    for (const bad of [undefined, '', 'changeme', '0'.repeat(64), KEY.toString('hex').slice(2)]) {
      expect(() => parseEncryptionKey(bad)).toThrow(EncryptionKeyError);
    }
  });

  it('masks secrets', () => {
    expect(maskSecret(SECRET)).toBe('sk_live_••••9a2f');
    expect(maskSecret('whsec_abcdefgh12344c1d')).toBe('whsec_••••4c1d');
    expect(maskSecret('short')).toBe('••••');
  });
});
