import crypto from 'node:crypto';
import {
  bytesToBase64Url,
  derivePublicKeyFromPrivate,
  generateEd25519KeyPair,
  signLicenseKey,
  SignLicenseOptions,
} from './license-crypto';

interface ServerLicenseStore {
  fallbackPrivateKey: string;
  fallbackPublicKey: string;
  sessionSecret: Buffer;
  claimedAdminSalt: string | null;
  claimedAdminHash: string | null;
  failedAttempts: Map<string, { count: number; resetAt: number }>;
}

const globalForLicense = globalThis as unknown as {
  __dl1332LicenseStore?: ServerLicenseStore;
};

function getStore(): ServerLicenseStore {
  if (!globalForLicense.__dl1332LicenseStore) {
    const generated = generateEd25519KeyPair();
    globalForLicense.__dl1332LicenseStore = {
      fallbackPrivateKey: generated.privateKey,
      fallbackPublicKey: generated.publicKey,
      sessionSecret: crypto.randomBytes(32),
      claimedAdminSalt: null,
      claimedAdminHash: null,
      failedAttempts: new Map(),
    };
  }
  return globalForLicense.__dl1332LicenseStore;
}

export function getActiveSigningKeyPair(): {
  privateKey: string;
  publicKey: string;
  isConfiguredFromEnv: boolean;
} {
  const envPriv = (process.env.LICENSE_PRIVATE_KEY || '').trim();
  if (envPriv) {
    const derivedPub = derivePublicKeyFromPrivate(envPriv);
    if (derivedPub) {
      return {
        privateKey: envPriv,
        publicKey: derivedPub,
        isConfiguredFromEnv: true,
      };
    }
  }
  const store = getStore();
  return {
    privateKey: store.fallbackPrivateKey,
    publicKey: store.fallbackPublicKey,
    isConfiguredFromEnv: false,
  };
}

export function getPublicVerificationInfo(): {
  publicKey: string;
  isConfiguredFromEnv: boolean;
} {
  const envPub = (process.env.NEXT_PUBLIC_LICENSE_PUBLIC_KEY || '').trim();
  const active = getActiveSigningKeyPair();
  if (active.isConfiguredFromEnv) {
    return {
      publicKey: active.publicKey,
      isConfiguredFromEnv: true,
    };
  }
  if (envPub) {
    return {
      publicKey: envPub,
      isConfiguredFromEnv: true,
    };
  }
  return {
    publicKey: active.publicKey,
    isConfiguredFromEnv: false,
  };
}

export function getAdminAuthStatus(): {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
  hasEnvPrivateKey: boolean;
  publicKey: string;
} {
  const envPass = (process.env.ADMIN_MASTER_PASSWORD || '').trim();
  const store = getStore();
  const pubInfo = getPublicVerificationInfo();

  if (envPass) {
    return {
      configured: true,
      source: 'env',
      hasEnvPrivateKey: pubInfo.isConfiguredFromEnv,
      publicKey: pubInfo.publicKey,
    };
  }
  if (store.claimedAdminHash && store.claimedAdminSalt) {
    return {
      configured: true,
      source: 'claimed',
      hasEnvPrivateKey: pubInfo.isConfiguredFromEnv,
      publicKey: pubInfo.publicKey,
    };
  }
  return {
    configured: false,
    source: 'unclaimed',
    hasEnvPrivateKey: pubInfo.isConfiguredFromEnv,
    publicKey: pubInfo.publicKey,
  };
}

export function claimInitialAdminPassword(password: string): {
  ok: boolean;
  error?: string;
} {
  const envPass = (process.env.ADMIN_MASTER_PASSWORD || '').trim();
  if (envPass) {
    return {
      ok: false,
      error: 'La clave maestra ya está configurada en el servidor.',
    };
  }
  const store = getStore();
  if (store.claimedAdminHash) {
    return {
      ok: false,
      error: 'La clave de administrador ya fue configurada.',
    };
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return {
      ok: false,
      error: 'La clave maestra debe tener entre 8 y 128 caracteres.',
    };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  store.claimedAdminSalt = salt;
  store.claimedAdminHash = hash;
  return { ok: true };
}

function checkRateLimit(clientKey: string): boolean {
  const store = getStore();
  const now = Date.now();
  const entry = store.failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < 8;
}

function recordFailedAttempt(clientKey: string): void {
  const store = getStore();
  const now = Date.now();
  const entry = store.failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    store.failedAttempts.set(clientKey, {
      count: 1,
      resetAt: now + 5 * 60 * 1000,
    });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(clientKey: string): void {
  getStore().failedAttempts.delete(clientKey);
}

export function verifyAdminPassword(
  password: string,
  clientKey: string
): { ok: boolean; error?: string; status?: number } {
  if (!checkRateLimit(clientKey)) {
    return {
      ok: false,
      error: 'Demasiados intentos fallidos. Esperá unos minutos e intentá de nuevo.',
      status: 429,
    };
  }
  if (typeof password !== 'string' || !password) {
    return { ok: false, error: 'Ingresá la clave maestra.', status: 400 };
  }

  const envPass = (process.env.ADMIN_MASTER_PASSWORD || '').trim();
  if (envPass) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    if (crypto.timingSafeEqual(a, b)) {
      clearFailedAttempts(clientKey);
      return { ok: true };
    }
    recordFailedAttempt(clientKey);
    return { ok: false, error: 'Clave maestra incorrecta.', status: 401 };
  }

  const store = getStore();
  if (!store.claimedAdminHash || !store.claimedAdminSalt) {
    return {
      ok: false,
      error: 'Primero configurá la clave de administrador.',
      status: 409,
    };
  }

  const derived = crypto.scryptSync(password, store.claimedAdminSalt, 64);
  const stored = Buffer.from(store.claimedAdminHash, 'hex');
  if (
    derived.length === stored.length &&
    crypto.timingSafeEqual(derived, stored)
  ) {
    clearFailedAttempts(clientKey);
    return { ok: true };
  }

  recordFailedAttempt(clientKey);
  return { ok: false, error: 'Clave maestra incorrecta.', status: 401 };
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function issueAdminSessionToken(): string {
  const store = getStore();
  const payload = JSON.stringify({
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const body = bytesToBase64Url(new TextEncoder().encode(payload));
  const sig = crypto
    .createHmac('sha256', store.sessionSecret)
    .update(body)
    .digest();
  return `${body}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

export function verifyAdminBearerHeader(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [body, sigB64] = parts;
  const store = getStore();
  const expectedSig = bytesToBase64Url(
    new Uint8Array(
      crypto.createHmac('sha256', store.sessionSecret).update(body).digest()
    )
  );
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const padded = body
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(body.length / 4) * 4, '=');
    const data = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    return (
      data &&
      data.role === 'admin' &&
      typeof data.exp === 'number' &&
      Date.now() < data.exp
    );
  } catch {
    return false;
  }
}

export function serverSignLicense(options: SignLicenseOptions) {
  const { privateKey } = getActiveSigningKeyPair();
  return signLicenseKey(privateKey, options);
}
