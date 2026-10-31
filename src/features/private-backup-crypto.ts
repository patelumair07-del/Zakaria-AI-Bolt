/** Password-encrypted, local-only backup envelopes. Do not store passwords. */
export const ENCRYPTED_BACKUP_FORMAT = "zakaria-ai.encrypted-backup";
export const MAX_ENCRYPTED_BACKUP_CHARS = 8_100_000;
export const BACKUP_ITERATIONS = 310_000;
export const MAX_PAYLOAD_BYTES = 6_000_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export type BackupPurpose = "study-notebook" | "saved-conversations" | "salah-record" | "deen-activities";
type Envelope = {
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  version: 1;
  purpose: BackupPurpose;
  kdf: "PBKDF2-SHA256";
  iterations: typeof BACKUP_ITERATIONS;
  cipher: "AES-256-GCM";
  salt: string;
  nonce: string;
  ciphertext: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function toBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 4096) {
    text += String.fromCharCode(...bytes.subarray(i, i + 4096));
  }
  return btoa(text);
}
function fromBase64(input: unknown, expectedLength?: number): Uint8Array {
  if (typeof input !== "string" || input.length > MAX_ENCRYPTED_BACKUP_CHARS ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input)) {
    throw new Error("The encrypted backup is malformed.");
  }
  let decoded: string;
  try { decoded = atob(input); } catch { throw new Error("The encrypted backup is malformed."); }
  if (expectedLength !== undefined && decoded.length !== expectedLength) throw new Error("The encrypted backup is malformed.");
  const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
  if (toBase64(bytes) !== input) throw new Error("The encrypted backup is malformed.");
  return bytes;
}
function checkPassword(password: string): void {
  // UTF-8 byte limit avoids extremely costly or unusually large key inputs.
  if (typeof password !== "string" || password.length < 12 || password.length > 256 ||
      encoder.encode(password).byteLength > 512) {
    throw new Error("Use a backup password of 12–256 characters.");
  }
}
function associatedData(purpose: BackupPurpose): Uint8Array {
  return encoder.encode(`Zakaria AI private backup v1:${purpose}`);
}
/** Web Crypto BufferSource requires an ArrayBuffer, not possibly SharedArrayBuffer-backed bytes. */
function asCryptoBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
async function derive(password: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure local encryption is unavailable in this browser.");
  const base = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: asCryptoBuffer(salt), iterations: BACKUP_ITERATIONS, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Result is portable JSON, but the religious content is NOT scholar-verified. */
export async function encryptBackup(plaintext: string, password: string, purpose: BackupPurpose): Promise<string> {
  if (purpose !== "study-notebook" && purpose !== "saved-conversations" && purpose !== "salah-record" && purpose !== "deen-activities") throw new Error("Unsupported backup purpose.");
  checkPassword(password);
  if (typeof plaintext !== "string" || !plaintext.length) throw new Error("Cannot encrypt an empty backup.");
  const bytes = encoder.encode(plaintext);
  if (bytes.length > MAX_PAYLOAD_BYTES) throw new Error("The backup is too large to encrypt.");
  if (!crypto?.getRandomValues) throw new Error("Secure random generation is unavailable.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: asCryptoBuffer(nonce), additionalData: asCryptoBuffer(associatedData(purpose)) }, key, asCryptoBuffer(bytes)));
  const envelope: Envelope = {
    format: ENCRYPTED_BACKUP_FORMAT, version: 1, purpose, kdf: "PBKDF2-SHA256",
    iterations: BACKUP_ITERATIONS, cipher: "AES-256-GCM", salt: toBase64(salt),
    nonce: toBase64(nonce), ciphertext: toBase64(ciphertext),
  };
  const json = JSON.stringify(envelope);
  if (json.length > MAX_ENCRYPTED_BACKUP_CHARS) throw new Error("The encrypted backup exceeds the size limit.");
  return json;
}

/** Fail closed; the caller MUST validate decrypted application data before use. */
export async function decryptBackup(raw: string, password: string, purpose: BackupPurpose): Promise<string> {
  if (purpose !== "study-notebook" && purpose !== "saved-conversations" && purpose !== "salah-record" && purpose !== "deen-activities") throw new Error("Unsupported backup purpose.");
  checkPassword(password);
  if (typeof raw !== "string" || raw.length > MAX_ENCRYPTED_BACKUP_CHARS || !raw.length) throw new Error("The encrypted backup is too large or empty.");
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error("The encrypted backup is not valid JSON."); }
  if (!isRecord(value) || value.format !== ENCRYPTED_BACKUP_FORMAT || value.version !== 1 ||
      value.purpose !== purpose || value.kdf !== "PBKDF2-SHA256" || value.iterations !== BACKUP_ITERATIONS ||
      value.cipher !== "AES-256-GCM" || Object.keys(value).sort().join(",") !==
      ["format", "version", "purpose", "kdf", "iterations", "cipher", "salt", "nonce", "ciphertext"].sort().join(",")) {
    throw new Error("This file is not a supported backup for this section.");
  }
  const salt = fromBase64(value.salt, 16);
  const nonce = fromBase64(value.nonce, 12);
  const encrypted = fromBase64(value.ciphertext);
  if (encrypted.length < 17 || encrypted.length > MAX_PAYLOAD_BYTES + 16) throw new Error("The encrypted backup has an invalid size.");
  try {
    const key = await derive(password, salt);
    const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: asCryptoBuffer(nonce), additionalData: asCryptoBuffer(associatedData(purpose)) }, key, asCryptoBuffer(encrypted));
    return decoder.decode(bytes);
  } catch {
    throw new Error("Could not unlock this backup. Check the password and file integrity.");
  }
}

export function isEncryptedBackup(raw: string): boolean {
  if (typeof raw !== "string" || raw.length > MAX_ENCRYPTED_BACKUP_CHARS || raw.length === 0) return false;
  try {
    const decoded: unknown = JSON.parse(raw);
    return isRecord(decoded) && decoded.format === ENCRYPTED_BACKUP_FORMAT;
  } catch { return false; }
}
