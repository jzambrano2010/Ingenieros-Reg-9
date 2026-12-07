import { ed25519 } from '@noble/curves/ed25519.js';

export const LICENSE_PREFIX = 'DL1332';

export interface LicensePayload {
  v: 1;
  id: string;
  iat: string; // YYYY-MM-DD
  exp: string; // YYYY-MM-DD
  d: number; // duration in days
  h?: string; // optional holder name / MP
}

export type LicenseVerifyResult =
  | {
      valid: true;
      key: string;
      payload: LicensePayload;
      daysLeft: number;
      expTs: number;
      formattedExp: string;
      formattedIat: string;
    }
  | {
      valid: false;
      reason: 'empty' | 'format' | 'invalid_pubkey' | 'signature' | 'expired';
      message: string;
      payload?: LicensePayload;
      formattedExp?: string;
    };

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const clean = input.trim();
    if (!/^[A-Za-z0-9_-]+$/.test(clean)) return null;
    const padded = clean
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(clean.length / 4) * 4, '=');
    if (typeof atob === 'function') {
      const bin = atob(padded);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    }
    return new Uint8Array(Buffer.from(padded, 'base64'));
  } catch {
    return null;
  }
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateES(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function addDaysISO(baseDate: Date, days: number): string {
  const target = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + days
  );
  return formatDateISO(target);
}

function isValidISODate(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(year, month - 1, day);
  return (
    dt.getFullYear() === year &&
    dt.getMonth() === month - 1 &&
    dt.getDate() === day
  );
}

function generateLicenseId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < rand.length; i++) {
      rand[i] = Math.floor(Math.random() * 256);
    }
  }
  let id = '';
  for (let i = 0; i < rand.length; i++) {
    id += alphabet[rand[i] % alphabet.length];
  }
  return id;
}

export function generateEd25519KeyPair(): {
  privateKey: string;
  publicKey: string;
} {
  const { secretKey, publicKey } = ed25519.keygen();
  return {
    privateKey: bytesToBase64Url(secretKey),
    publicKey: bytesToBase64Url(publicKey),
  };
}

export function derivePublicKeyFromPrivate(privateKeyB64: string): string | null {
  const privBytes = base64UrlToBytes(privateKeyB64.replace(/\s+/g, ''));
  if (!privBytes || privBytes.length !== 32) return null;
  try {
    const pubBytes = ed25519.getPublicKey(privBytes);
    return bytesToBase64Url(pubBytes);
  } catch {
    return null;
  }
}

export interface SignLicenseOptions {
  days: number;
  holder?: string;
  issuedAt?: Date;
}

export function signLicenseKey(
  privateKeyB64: string,
  options: SignLicenseOptions
): {
  key: string;
  payload: LicensePayload;
  publicKey: string;
} {
  const privBytes = base64UrlToBytes(privateKeyB64.replace(/\s+/g, ''));
  if (!privBytes || privBytes.length !== 32) {
    throw new Error('La clave privada Ed25519 debe tener exactamente 32 bytes en base64url.');
  }

  const safeDays = Math.max(1, Math.min(3650, Math.round(options.days || 60)));
  const now = options.issuedAt ?? new Date();
  const cleanHolder = (options.holder || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 48);

  const payload: LicensePayload = {
    v: 1,
    id: generateLicenseId(),
    iat: formatDateISO(now),
    exp: addDaysISO(now, safeDays),
    d: safeDays,
    ...(cleanHolder ? { h: cleanHolder } : {}),
  };

  const payloadJson = JSON.stringify(payload);
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(payloadJson));
  const signingInput = `${LICENSE_PREFIX}.${payloadB64}`;
  const sigBytes = ed25519.sign(
    new TextEncoder().encode(signingInput),
    privBytes
  );
  const sigB64 = bytesToBase64Url(sigBytes);
  const pubBytes = ed25519.getPublicKey(privBytes);

  return {
    key: `${signingInput}.${sigB64}`,
    payload,
    publicKey: bytesToBase64Url(pubBytes),
  };
}

export function normalizeSignedKey(raw: string): string {
  return (raw || '').replace(/\s+/g, '').trim();
}

export function verifyLicenseKey(
  rawKey: string,
  publicKeyB64: string,
  nowMs: number = Date.now()
): LicenseVerifyResult {
  const cleaned = normalizeSignedKey(rawKey);
  if (!cleaned) {
    return {
      valid: false,
      reason: 'empty',
      message: 'Ingresá una clave firmada autocontenida.',
    };
  }

  const pubBytes = base64UrlToBytes((publicKeyB64 || '').replace(/\s+/g, ''));
  if (!pubBytes || pubBytes.length !== 32) {
    return {
      valid: false,
      reason: 'invalid_pubkey',
      message: 'Falta una clave pública de verificación válida.',
    };
  }

  const parts = cleaned.split('.');
  if (parts.length !== 3 || parts[0] !== LICENSE_PREFIX) {
    return {
      valid: false,
      reason: 'format',
      message:
        'Formato inválido. Debe ser una clave firmada que comience con DL1332.',
    };
  }

  const [, payloadB64, sigB64] = parts;
  if (
    payloadB64.length < 16 ||
    payloadB64.length > 512 ||
    sigB64.length < 80 ||
    sigB64.length > 92
  ) {
    return {
      valid: false,
      reason: 'format',
      message: 'La clave está incompleta o alterada.',
    };
  }

  const sigBytes = base64UrlToBytes(sigB64);
  if (!sigBytes || sigBytes.length !== 64) {
    return {
      valid: false,
      reason: 'format',
      message: 'La firma digital incluida en la clave tiene formato incorrecto.',
    };
  }

  const signingInput = `${LICENSE_PREFIX}.${payloadB64}`;
  let sigOk = false;
  try {
    sigOk = ed25519.verify(
      sigBytes,
      new TextEncoder().encode(signingInput),
      pubBytes
    );
  } catch {
    sigOk = false;
  }

  if (!sigOk) {
    return {
      valid: false,
      reason: 'signature',
      message:
        'Firma digital inválida. La clave no corresponde a este emisor o fue modificada.',
    };
  }

  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) {
    return {
      valid: false,
      reason: 'format',
      message: 'No se pudo decodificar el contenido de la licencia.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return {
      valid: false,
      reason: 'format',
      message: 'Contenido de licencia corrupto.',
    };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return {
      valid: false,
      reason: 'format',
      message: 'Estructura de licencia inválida.',
    };
  }

  const rec = parsed as Record<string, unknown>;
  if (
    rec.v !== 1 ||
    typeof rec.id !== 'string' ||
    !/^[A-Z0-9]{4,12}$/.test(rec.id) ||
    !isValidISODate(rec.iat) ||
    !isValidISODate(rec.exp) ||
    typeof rec.d !== 'number' ||
    !Number.isInteger(rec.d) ||
    rec.d < 1 ||
    rec.d > 3650 ||
    (rec.h !== undefined && typeof rec.h !== 'string')
  ) {
    return {
      valid: false,
      reason: 'format',
      message: 'Campos de la licencia inválidos.',
    };
  }

  const payload: LicensePayload = {
    v: 1,
    id: rec.id,
    iat: rec.iat,
    exp: rec.exp,
    d: rec.d,
    ...(rec.h ? { h: rec.h.slice(0, 48) } : {}),
  };

  // Expiration is inclusive until 23:59:59 local time of the exp date
  const [ey, em, ed] = payload.exp.split('-').map(Number);
  const expTs = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
  const formattedExp = formatDateES(payload.exp);
  const formattedIat = formatDateES(payload.iat);

  if (nowMs > expTs) {
    return {
      valid: false,
      reason: 'expired',
      message: `Esta licencia venció el ${formattedExp}. Solicitá una renovación.`,
      payload,
      formattedExp,
    };
  }

  const daysLeft = Math.max(1, Math.ceil((expTs - nowMs) / 86400000));

  return {
    valid: true,
    key: cleaned,
    payload,
    daysLeft,
    expTs,
    formattedExp,
    formattedIat,
  };
}
