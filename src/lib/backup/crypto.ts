/**
 * Passphrase-encrypted backup (AES-GCM 256, PBKDF2-SHA256). Runs entirely in the browser:
 * the file never leaves the device unless she moves it herself. No passphrase recovery exists.
 */
import { normalizeVault, type VaultDoc } from "@/lib/vault/model";
import { looksLikeVault, vaultFromJson, vaultToJson } from "./serialize";

export const BACKUP_FORMAT = "mmd-vault-backup";
export const PBKDF2_ITERATIONS = 310_000;
export const MIN_PASSPHRASE = 10;

export class BackupError extends Error {
  constructor(readonly code: "weak_passphrase" | "bad_file" | "wrong_passphrase" | "bad_content") {
    super(code);
    this.name = "BackupError";
  }
}

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(pass: string, salt: Uint8Array, iterations: number, c: Crypto) {
  const base = await c.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, [
    "deriveKey",
  ]);
  return c.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptBackup(
  doc: VaultDoc,
  pass: string,
  c: Crypto = globalThis.crypto,
): Promise<string> {
  if (pass.length < MIN_PASSPHRASE) throw new BackupError("weak_passphrase");
  const salt = c.getRandomValues(new Uint8Array(16));
  const iv = c.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(pass, salt, PBKDF2_ITERATIONS, c);
  const ct = new Uint8Array(
    await c.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(vaultToJson(doc)),
    ),
  );
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: 1,
    createdAt: new Date().toISOString(),
    kdf: { name: "PBKDF2-SHA256", iterations: PBKDF2_ITERATIONS, salt: b64(salt) },
    cipher: { name: "AES-GCM", iv: b64(iv) },
    data: b64(ct),
  });
}

export async function decryptBackup(
  text: string,
  pass: string,
  c: Crypto = globalThis.crypto,
): Promise<VaultDoc> {
  let env: {
    format?: string;
    version?: number;
    kdf?: { iterations?: number; salt?: string };
    cipher?: { iv?: string };
    data?: string;
  };
  try {
    env = JSON.parse(text);
  } catch {
    throw new BackupError("bad_file");
  }
  const it = env.kdf?.iterations;
  if (
    env.format !== BACKUP_FORMAT ||
    env.version !== 1 ||
    !env.kdf?.salt ||
    !env.cipher?.iv ||
    !env.data ||
    !it ||
    it < 100_000 ||
    it > 5_000_000
  )
    throw new BackupError("bad_file");
  let plain: ArrayBuffer;
  try {
    const key = await keyFrom(pass, unb64(env.kdf.salt), it, c);
    plain = await c.subtle.decrypt(
      { name: "AES-GCM", iv: unb64(env.cipher.iv) as BufferSource },
      key,
      unb64(env.data) as BufferSource,
    );
  } catch {
    throw new BackupError("wrong_passphrase");
  }
  let parsed: unknown;
  try {
    parsed = vaultFromJson(new TextDecoder().decode(plain));
  } catch {
    throw new BackupError("bad_content");
  }
  if (!looksLikeVault(parsed)) throw new BackupError("bad_content");
  return normalizeVault(parsed);
}
