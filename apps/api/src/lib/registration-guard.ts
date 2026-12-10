import { AppError } from './errors';

const FULL_NAME_MAX_LENGTH = 80;
const FULL_NAME_ALLOWED_REGEX = /^[A-Za-zƏəÖöÜüĞğİıŞşÇç\s'-]+$/;
const FULL_NAME_REPEAT_CHAR_REGEX = /(.)\1{3,}/i;
const VOWEL_REGEX = /[aeiouyəöüıAEIOUYƏÖÜİI]/;

const FAKE_NAME_WORDS = new Set([
  'test',
  'fake',
  'admin',
  'user',
  'demo',
  'qwerty',
  'asdf',
  'asdfg',
  'zxcv',
  'zxcvb',
  'null',
  'none',
  'aaa',
  'bbb',
]);

const STRICT_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const SIX_CONSECUTIVE_CONSONANTS_REGEX = /[bcdfghjklmnpqrstvwxz]{6,}/i;

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'fake.com',
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
  'throwawaymail.com',
  'mohmal.com',
  'burnermail.io',
  'mailnesia.com',
  'mintemail.com',
  'mytemp.email',
  'emailondeck.com',
  'tempail.com',
  'tmpmail.org',
  'dropmail.me',
  'inboxkitten.com',
  'anonbox.net',
  'nada.email',
  'guerrillamailblock.com',
]);

const MAJOR_EMAIL_PROVIDERS = new Set([
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'yahoo.com',
  'mail.ru',
  'box.az',
  'azeronline.com',
]);

const AZ_PHONE_REAL_REGEX = /^\+994(10|50|51|55|60|70|77|99)(\d{7})$/;
const REPEATED_SEVEN_DIGITS_REGEX = /^(\d)\1{6}$/;
const SEQUENTIAL_PHONE_BODIES = new Set(['1234567', '7654321', '0123456']);

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
const PASSWORD_DIGIT_REGEX = /\d/;
const TRIVIAL_PASSWORDS = new Set([
  '12345678',
  '123456789',
  'password1',
  'qwerty123',
  'abcd1234',
  '11111111a',
]);

interface DnsJsonResponse {
  Status: number;
  Answer?: Array<{ type: number; data: string }>;
}

function invalidFullNameError(): AppError {
  return new AppError(
    400,
    'INVALID_FULL_NAME',
    'Zəhmət olmasa real ad və soyadınızı daxil edin (məs. Aysel Məmmədova)'
  );
}

function invalidEmailDomainError(): AppError {
  return new AppError(
    400,
    'INVALID_EMAIL_DOMAIN',
    'Bu e-poçt domeni mövcud deyil və ya məktub qəbul etmir'
  );
}

function isBlockedDisposableDomain(domain: string): boolean {
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return true;
  }
  for (const blocked of DISPOSABLE_EMAIL_DOMAINS) {
    if (domain.endsWith(`.${blocked}`)) {
      return true;
    }
  }
  return false;
}

/**
 * Validates that a student's full name looks like a real first + last name
 * in Latin/Azerbaijani script, rejecting keyboard mashing and placeholders.
 */
export function assertValidFullName(fullName: string): string {
  const normalized = fullName.trim().replace(/\s+/g, ' ');
  if (!normalized || normalized.length > FULL_NAME_MAX_LENGTH) {
    throw invalidFullNameError();
  }

  if (!FULL_NAME_ALLOWED_REGEX.test(normalized)) {
    throw invalidFullNameError();
  }

  if (FULL_NAME_REPEAT_CHAR_REGEX.test(normalized)) {
    throw invalidFullNameError();
  }

  const words = normalized.split(' ');
  if (words.length < 2) {
    throw invalidFullNameError();
  }

  for (const word of words) {
    const lettersOnly = word.replace(/[-']/g, '');
    if (word.length < 2 || lettersOnly.length < 2) {
      throw invalidFullNameError();
    }
    if (!VOWEL_REGEX.test(word)) {
      throw invalidFullNameError();
    }
    const lower = lettersOnly.replace(/İ/g, 'i').toLowerCase();
    if (FAKE_NAME_WORDS.has(lower)) {
      throw invalidFullNameError();
    }
  }

  return normalized;
}

/**
 * Normalizes and validates an email address, rejecting disposable domains,
 * keyboard-mashed local parts, and domains without live DNS MX records.
 */
export async function assertRealEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 160 || normalized.includes('..')) {
    throw new AppError(400, 'INVALID_EMAIL', 'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin');
  }

  if (!STRICT_EMAIL_REGEX.test(normalized)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin');
  }

  const parts = normalized.split('@');
  if (parts.length !== 2) {
    throw new AppError(400, 'INVALID_EMAIL', 'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin');
  }

  const [localPart, domain] = parts;
  if (
    !localPart ||
    !domain ||
    localPart.length < 2 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.')
  ) {
    throw new AppError(400, 'INVALID_EMAIL', 'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin');
  }

  if (SIX_CONSECUTIVE_CONSONANTS_REGEX.test(localPart)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin');
  }

  if (isBlockedDisposableDomain(domain)) {
    throw invalidEmailDomainError();
  }

  let dnsPayload: DnsJsonResponse;
  try {
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!response.ok) {
      throw new Error(`DoH HTTP ${response.status}`);
    }

    dnsPayload = (await response.json()) as DnsJsonResponse;
  } catch (err) {
    console.warn(`DNS MX lookup failed for domain "${domain}":`, err);
    if (MAJOR_EMAIL_PROVIDERS.has(domain)) {
      return normalized;
    }
    throw invalidEmailDomainError();
  }

  const hasValidMx =
    dnsPayload.Status === 0 &&
    Boolean(
      dnsPayload.Answer?.some(
        (answer) => answer.type === 15 && Boolean(answer.data) && answer.data.trim() !== '0 .'
      )
    );

  if (!hasValidMx) {
    throw invalidEmailDomainError();
  }

  return normalized;
}

/**
 * Normalizes and validates an Azerbaijan mobile number, rejecting fake repeated
 * or sequential 7-digit subscriber bodies.
 */
export function assertRealAzPhone(phone: string): string {
  const stripped = phone.trim().replace(/[\s()-]/g, '');
  const normalized = stripped.startsWith('+')
    ? stripped
    : stripped.startsWith('994')
      ? `+${stripped}`
      : stripped;

  const match = AZ_PHONE_REAL_REGEX.exec(normalized);
  if (!match) {
    throw new AppError(
      400,
      'INVALID_PHONE_NUMBER',
      'Düzgün Azərbaycan mobil nömrəsi daxil edin (+99450XXXXXXX)'
    );
  }

  const body = match[2] ?? '';
  if (REPEATED_SEVEN_DIGITS_REGEX.test(body) || SEQUENTIAL_PHONE_BODIES.has(body)) {
    throw new AppError(
      400,
      'INVALID_PHONE_NUMBER',
      'Düzgün Azərbaycan mobil nömrəsi daxil edin (+99450XXXXXXX)'
    );
  }

  return normalized;
}

/**
 * Enforces password strength, rejects trivial passwords, and checks optional confirmation.
 */
export function assertStrongPassword(password: string, confirmPassword?: string): void {
  if (
    password.length < PASSWORD_MIN_LENGTH ||
    !PASSWORD_LETTER_REGEX.test(password) ||
    !PASSWORD_DIGIT_REGEX.test(password) ||
    TRIVIAL_PASSWORDS.has(password.toLowerCase())
  ) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      'Şifrə ən azı 8 simvol olmalı, hərf və rəqəm ehtiva etməli, sadə olmamalıdır'
    );
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError(400, 'PASSWORD_MISMATCH', 'Şifrələr uyğun gəlmir');
  }
}
