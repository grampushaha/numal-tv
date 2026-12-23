import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import type { EncryptedSyncEnvelope, SyncUploadMode } from "@/types/sync";
import { buildMaterialPathname, buildStatePathname } from "./sync-crypto";

const DEV_SYNC_ROOT = path.join(process.cwd(), ".next", "cache", "numal-sync-dev");

export function hasVercelBlobConfig(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getSyncUploadMode(): SyncUploadMode {
  return hasVercelBlobConfig() ? "blob" : "local";
}

function resolveDevPath(relativePathname: string): string {
  const full = path.resolve(DEV_SYNC_ROOT, relativePathname);
  const root = path.resolve(DEV_SYNC_ROOT);
  if (!full.startsWith(root + path.sep)) {
    throw new Error("Invalid dev sync storage path");
  }
  return full;
}

async function streamToText(stream: ReadableStream<Uint8Array>): Promise<string> {
  const response = new Response(stream);
  return response.text();
}

export async function readEncryptedGroupState(
  groupKey: string
): Promise<EncryptedSyncEnvelope | null> {
  const pathname = buildStatePathname(groupKey);

  if (hasVercelBlobConfig()) {
    try {
      const result = await get(pathname, {
        access: "private",
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      const text = await streamToText(result.stream);
      return JSON.parse(text) as EncryptedSyncEnvelope;
    } catch {
      return null;
    }
  }

  try {
    const filePath = resolveDevPath(pathname);
    const text = await fs.readFile(filePath, "utf8");
    return JSON.parse(text) as EncryptedSyncEnvelope;
  } catch {
    return null;
  }
}

export async function groupStateExists(groupKey: string): Promise<boolean> {
  const existing = await readEncryptedGroupState(groupKey);
  return existing !== null;
}

export async function writeEncryptedGroupState(
  groupKey: string,
  envelope: EncryptedSyncEnvelope
): Promise<void> {
  const pathname = buildStatePathname(groupKey);
  const serialized = JSON.stringify(envelope);

  if (hasVercelBlobConfig()) {
    await put(pathname, serialized, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 0,
    });
    return;
  }

  const filePath = resolveDevPath(pathname);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, serialized, "utf8");
  await fs.rename(tmpPath, filePath);
}

export async function deleteSyncGroupData(groupKey: string): Promise<void> {
  const prefix = `sync/${groupKey}/`;

  if (hasVercelBlobConfig()) {
    let cursor: string | undefined;
    const urls: string[] = [];
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      for (const blob of page.blobs) {
        urls.push(blob.url);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    if (urls.length > 0) {
      await del(urls);
    }
    return;
  }

  const dirPath = resolveDevPath(`sync/${groupKey}`);
  await fs.rm(dirPath, { recursive: true, force: true });
}

export async function readMaterialFile(
  groupKey: string,
  materialId: string
): Promise<{
  stream: ReadableStream<Uint8Array> | Buffer;
  contentType: string;
} | null> {
  const pathname = buildMaterialPathname(groupKey, materialId);

  if (hasVercelBlobConfig()) {
    try {
      const result = await get(pathname, {
        access: "private",
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      return {
        stream: result.stream,
        contentType: result.blob.contentType || "application/octet-stream",
      };
    } catch {
      return null;
    }
  }

  try {
    const filePath = resolveDevPath(pathname);
    const metaPath = `${filePath}.meta.json`;
    const buffer = await fs.readFile(filePath);
    let contentType = "application/octet-stream";
    try {
      const meta = JSON.parse(await fs.readFile(metaPath, "utf8")) as {
        contentType?: string;
      };
      if (meta.contentType) contentType = meta.contentType;
    } catch {
      // ignore missing meta
    }
    return { stream: buffer, contentType };
  } catch {
    return null;
  }
}

export async function writeLocalDevMaterialFile(
  groupKey: string,
  materialId: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const pathname = buildMaterialPathname(groupKey, materialId);
  const filePath = resolveDevPath(pathname);
  const metaPath = `${filePath}.meta.json`;
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer);
  await fs.writeFile(metaPath, JSON.stringify({ contentType }), "utf8");
  return pathname;
}

export async function deleteMaterialFile(
  groupKey: string,
  materialId: string
): Promise<void> {
  const pathname = buildMaterialPathname(groupKey, materialId);

  if (hasVercelBlobConfig()) {
    try {
      await del(pathname);
    } catch {
      // Ignore if already deleted
    }
    return;
  }

  const filePath = resolveDevPath(pathname);
  await fs.rm(filePath, { force: true });
  await fs.rm(`${filePath}.meta.json`, { force: true });
}
