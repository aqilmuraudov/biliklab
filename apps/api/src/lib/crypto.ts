const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_HASH_BITS = 256;
const SALT_BYTES = 16;

export interface JwtPayloadInput {
  sub: string;
  studentUid: string;
  role: 'student' | 'editor' | 'admin';
}

export interface JwtClaims extends JwtPayloadInput {
  iat: number;
  exp: number;
}

function toBytes(value: string): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(value);
  const out = new Uint8Array(encoded.length);
  out.set(encoded);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const mod = input.length % 4;
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') + (mod === 0 ? '' : '='.repeat(4 - mod));
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

async function derivePbkdf2Bits(
  plain: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<Uint8Array<ArrayBuffer>> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toBytes(plain),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    PBKDF2_HASH_BITS
  );

  return new Uint8Array(derived);
}

/**
 * Hashes a secret (password, 4-digit parent PIN, or 6-digit OTP) using PBKDF2-SHA256.
 */
export async function hashSecret(plain: string): Promise<string> {
  const salt = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2Bits(plain, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

/**
 * Verifies a plaintext secret against a stored PBKDF2-SHA256 hash.
 */
export async function verifySecret(plain: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') {
    return false;
  }

  const iterations = Number.parseInt(parts[1] ?? '', 10);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  const salt = hexToBytes(parts[2] ?? '');
  const expectedHash = hexToBytes(parts[3] ?? '');
  if (!salt || !expectedHash) {
    return false;
  }

  const actualHash = await derivePbkdf2Bits(plain, salt, iterations);
  return constantTimeEqual(actualHash, expectedHash);
}

/**
 * Computes a hex-encoded SHA-256 digest (used for refresh token storage).
 */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', toBytes(value));
  return bytesToHex(new Uint8Array(digest));
}

async function importHmacKey(secret: string, usages: ('sign' | 'verify')[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    toBytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    usages
  );
}

/**
 * Signs an HS256 JWT using pure Web Crypto API.
 */
export async function signJwt(
  payload: JwtPayloadInput,
  secret: string,
  expiresInSeconds: number
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claims: JwtClaims = {
    sub: payload.sub,
    studentUid: payload.studentUid,
    role: payload.role,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const headerEncoded = bytesToBase64Url(toBytes(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadEncoded = bytesToBase64Url(toBytes(JSON.stringify(claims)));
  const signingInput = `${headerEncoded}.${payloadEncoded}`;

  const key = await importHmacKey(secret, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, toBytes(signingInput));
  const signatureEncoded = bytesToBase64Url(new Uint8Array(signature));

  return `${signingInput}.${signatureEncoded}`;
}

/**
 * Verifies an HS256 JWT signature and expiration timestamp.
 */
export async function verifyJwt(token: string, secret: string): Promise<JwtClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerEncoded, payloadEncoded, signatureEncoded] = parts;
  if (!headerEncoded || !payloadEncoded || !signatureEncoded) {
    return null;
  }

  try {
    const headerBytes = base64UrlToBytes(headerEncoded);
    const header = JSON.parse(new TextDecoder().decode(headerBytes)) as {
      alg?: unknown;
      typ?: unknown;
    };
    if (header.alg !== 'HS256') {
      return null;
    }

    const key = await importHmacKey(secret, ['verify']);
    const signatureBytes = base64UrlToBytes(signatureEncoded);
    const signingInput = `${headerEncoded}.${payloadEncoded}`;
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes,
      toBytes(signingInput)
    );
    if (!isValid) {
      return null;
    }

    const payloadBytes = base64UrlToBytes(payloadEncoded);
    const claims = JSON.parse(new TextDecoder().decode(payloadBytes)) as Partial<JwtClaims>;

    if (
      typeof claims.sub !== 'string' ||
      typeof claims.studentUid !== 'string' ||
      (claims.role !== 'student' && claims.role !== 'editor' && claims.role !== 'admin') ||
      typeof claims.iat !== 'number' ||
      typeof claims.exp !== 'number'
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (claims.exp <= now) {
      return null;
    }

    return {
      sub: claims.sub,
      studentUid: claims.studentUid,
      role: claims.role,
      iat: claims.iat,
      exp: claims.exp,
    };
  } catch {
    return null;
  }
}

/**
 * Generates an unbiased 5-digit student UID formatted as BL-XXXXX.
 */
export function generateStudentUid(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const num = 10_000 + ((arr[0] ?? 0) % 90_000);
  return `BL-${num}`;
}

/**
 * Generates a cryptographically secure URL-safe random token.
 */
export function generateSecureToken(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

/**
 * Generates a 6-digit numeric OTP string.
 */
export function generateOtp6(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const code = (arr[0] ?? 0) % 1_000_000;
  return code.toString().padStart(6, '0');
}

/**
 * Constant-time UTF-8 string comparison.
 */
export function constantTimeStringEqual(a: string, b: string): boolean {
  const bytesA = toBytes(a);
  const bytesB = toBytes(b);
  if (bytesA.length !== bytesB.length) {
    return false;
  }
  return constantTimeEqual(bytesA, bytesB);
}

/**
 * Verifies Meta WhatsApp Cloud API `X-Hub-Signature-256` (`sha256=<hex>`) over raw request body.
 */
export async function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  appSecret: string
): Promise<boolean> {
  if (!signatureHeader || !appSecret) {
    return false;
  }

  const prefix = 'sha256=';
  if (!signatureHeader.startsWith(prefix)) {
    return false;
  }

  const providedBytes = hexToBytes(signatureHeader.slice(prefix.length).trim());
  if (!providedBytes || providedBytes.length !== 32) {
    return false;
  }

  const key = await importHmacKey(appSecret, ['sign']);
  const expectedSig = new Uint8Array(await crypto.subtle.sign('HMAC', key, toBytes(rawBody)));
  return constantTimeEqual(expectedSig, providedBytes);
}
