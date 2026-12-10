import { webcrypto as crypto } from 'node:crypto';

export const iterations = 600000;

export function normalizePassword(password) {
  return password.trim().toLowerCase().replace(/[\s_–—]+/g, '-').replace(/-+/g, '-');
}

async function deriveKey(password, salt, iter, operation) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    base, { name: 'AES-GCM', length: 256 }, false, [operation]
  );
}

export async function encryptPayload(contents, password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations, 'encrypt');
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, contents);
  return {
    salt: Buffer.from(salt).toString('base64'),
    iv: Buffer.from(iv).toString('base64'),
    iter: iterations,
    ct: Buffer.from(ct).toString('base64')
  };
}

export async function decryptPayload({ salt, iv, iter, ct }, password) {
  const key = await deriveKey(password, Buffer.from(salt, 'base64'), iter, 'decrypt');
  const contents = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: Buffer.from(iv, 'base64') }, key, Buffer.from(ct, 'base64')
  );
  return Buffer.from(contents);
}
