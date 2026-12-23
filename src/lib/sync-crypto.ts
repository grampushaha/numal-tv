import crypto from "node:crypto";
import type { EncryptedSyncEnvelope, SyncPayload } from "@/types/sync";

// Unambiguous alphabet: excludes 0/O and 1/I/L
export const SYNC_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const SYNC_CODE_LENGTH = 8;
const SYNC_CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;
const SAFE_MATERIAL_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;

const HKDF_SALT = Buffer.from("numal-tv-sync-v1-salt", "utf8");
const HKDF_INFO = Buffer.from("numal-tv-sync-aes-256-gcm", "utf8");

export function normalizeSyncCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatSyncCode(raw: string): string {
  const normalized = normalizeSyncCode(raw);
  if (normalized.length <= 4) return normalized;
  return `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}`;
}

export function isValidSyncCode(raw: string): boolean {
  return SYNC_CODE_RE.test(normalizeSyncCode(raw));
}

export function generateSyncCode(): string {
  const bytes = crypto.randomBytes(SYNC_CODE_LENGTH * 2);
  let chars = "";
  for (let i = 0; i < bytes.length && chars.length < SYNC_CODE_LENGTH; i++) {
    const idx = bytes[i] % SYNC_CODE_ALPHABET.length;
    chars += SYNC_CODE_ALPHABET[idx];
  }
  return formatSyncCode(chars);
}

export function hashSyncCode(rawCode: string): string {
  const normalized = normalizeSyncCode(rawCode);
  return crypto.createHash("sha256").update(normalized, "utf8").digest("hex");
}

export function isSafeMaterialId(id: string): boolean {
  return SAFE_MATERIAL_ID_RE.test(id);
}

export function buildStatePathname(groupKey: string): string {
  return `sync/${groupKey}/state.enc`;
}

export function buildMaterialPathname(groupKey: string, materialId: string): string {
  return `sync/${groupKey}/materials/${materialId}`;
}

function deriveEncryptionKey(rawCode: string): Buffer {
  const normalized = normalizeSyncCode(rawCode);
  const derived = crypto.hkdfSync(
    "sha256",
    Buffer.from(normalized, "utf8"),
    HKDF_SALT,
    HKDF_INFO,
    32
  );
  return Buffer.from(derived);
}

export function encryptSyncPayload(
  rawCode: string,
  payload: SyncPayload,
  revision: number
): EncryptedSyncEnvelope {
  const key = deriveEncryptionKey(rawCode);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    v: 1,
    alg: "aes-256-gcm",
    revision,
    updatedAt: new Date().toISOString(),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

export function decryptSyncPayload(
  rawCode: string,
  envelope: EncryptedSyncEnvelope
): { revision: number; payload: SyncPayload } {
  if (
    !envelope ||
    envelope.v !== 1 ||
    envelope.alg !== "aes-256-gcm" ||
    typeof envelope.iv !== "string" ||
    typeof envelope.tag !== "string" ||
    typeof envelope.data !== "string"
  ) {
    throw new Error("Invalid encrypted sync envelope");
  }

  const key = deriveEncryptionKey(rawCode);
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const ciphertext = Buffer.from(envelope.data, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const payload = JSON.parse(decrypted.toString("utf8")) as SyncPayload;

  return {
    revision: typeof envelope.revision === "number" ? envelope.revision : 1,
    payload,
  };
}
