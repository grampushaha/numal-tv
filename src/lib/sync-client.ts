import { upload } from "@vercel/blob/client";
import type { LocalMaterialRecord } from "@/types/episode";
import type {
  SyncPayload,
  SyncUploadMode,
  SyncedMaterialMeta,
} from "@/types/sync";
import {
  markMaterialUploadedInSnapshot,
  mergeSyncPayloads,
  normalizeClientSyncCode,
} from "./sync-merge";

async function sha256HexBrowser(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function uploadSingleMaterial(
  code: string,
  record: LocalMaterialRecord,
  uploadMode: SyncUploadMode
): Promise<string> {
  if (uploadMode === "blob") {
    const groupKey = await sha256HexBrowser(normalizeClientSyncCode(code));
    const pathname = `sync/${groupKey}/materials/${record.id}`;
    const result = await upload(pathname, record.blob, {
      access: "private",
      handleUploadUrl: "/api/sync/materials/upload",
      contentType: record.mimeType,
      clientPayload: JSON.stringify({
        code,
        materialId: record.id,
      }),
    });
    return result.pathname;
  }

  const res = await fetch(
    `/api/sync/materials/file?materialId=${encodeURIComponent(record.id)}`,
    {
      method: "PUT",
      headers: {
        "x-sync-code": code,
        "Content-Type": record.mimeType,
      },
      body: record.blob,
    }
  );
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || "학습자료 파일 동기화 업로드에 실패했어요.");
  }
  const data = (await res.json()) as { pathname: string };
  return data.pathname;
}

export async function downloadSyncedMaterial(
  code: string,
  meta: SyncedMaterialMeta
): Promise<LocalMaterialRecord> {
  const res = await fetch(
    `/api/sync/materials/file?materialId=${encodeURIComponent(meta.id)}`,
    {
      method: "GET",
      headers: {
        "x-sync-code": code,
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`'${meta.title}' 학습자료를 내려받지 못했어요.`);
  }
  const blob = await res.blob();
  return {
    id: meta.id,
    episodeId: meta.episodeId,
    title: meta.title,
    fileName: meta.fileName,
    mimeType: meta.mimeType || blob.type || "application/octet-stream",
    size: meta.size || blob.size,
    ext: meta.ext,
    blob,
    source: "local",
    uploadedAt: meta.uploadedAt,
  };
}

export async function deleteRemoteMaterialFile(
  code: string,
  materialId: string
): Promise<void> {
  await fetch(
    `/api/sync/materials/file?materialId=${encodeURIComponent(materialId)}`,
    {
      method: "DELETE",
      headers: { "x-sync-code": code },
    }
  ).catch(() => {});
}

async function uploadMissingLocalMaterials(
  code: string,
  payload: SyncPayload,
  localRecords: LocalMaterialRecord[],
  uploadMode: SyncUploadMode
): Promise<{ payload: SyncPayload; uploadedAny: boolean }> {
  const recordMap = new Map<string, LocalMaterialRecord>();
  for (const r of localRecords) recordMap.set(r.id, r);

  let nextPayload = payload;
  let uploadedAny = false;

  for (const meta of Object.values(payload.materials)) {
    if (meta.status !== "active" || meta.blobPathname) continue;
    const record = recordMap.get(meta.id);
    if (!record) continue;
    const pathname = await uploadSingleMaterial(code, record, uploadMode);
    nextPayload = markMaterialUploadedInSnapshot(nextPayload, meta.id, pathname);
    uploadedAny = true;
  }

  return { payload: nextPayload, uploadedAny };
}

export async function createRemoteSyncGroup(
  initialPayload: SyncPayload,
  localRecords: LocalMaterialRecord[]
): Promise<{
  code: string;
  revision: number;
  payload: SyncPayload;
}> {
  const res = await fetch("/api/sync/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payload: initialPayload }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    code?: string;
    revision?: number;
    uploadMode?: SyncUploadMode;
    error?: string;
  };
  if (!res.ok || !data.code || typeof data.revision !== "number") {
    throw new Error(data.error || "동기화 코드를 만들지 못했어요.");
  }

  const uploadMode = data.uploadMode ?? "local";
  const { payload: afterUpload, uploadedAny } = await uploadMissingLocalMaterials(
    data.code,
    initialPayload,
    localRecords,
    uploadMode
  );

  if (!uploadedAny) {
    return { code: data.code, revision: data.revision, payload: afterUpload };
  }

  const putRes = await fetch("/api/sync/state", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "x-sync-code": data.code,
    },
    body: JSON.stringify({
      expectedRevision: data.revision,
      payload: afterUpload,
    }),
    cache: "no-store",
  });
  const putData = (await putRes.json().catch(() => ({}))) as {
    revision?: number;
    error?: string;
  };
  if (!putRes.ok || typeof putData.revision !== "number") {
    throw new Error(putData.error || "초기 학습자료 메타데이터 저장에 실패했어요.");
  }

  return {
    code: data.code,
    revision: putData.revision,
    payload: afterUpload,
  };
}

export async function fetchRemoteSyncGroupForInitialLink(code: string): Promise<{
  revision: number;
  payload: SyncPayload;
  downloadedRecords: LocalMaterialRecord[];
}> {
  const res = await fetch("/api/sync/state", {
    method: "GET",
    headers: { "x-sync-code": code },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    revision?: number;
    payload?: SyncPayload;
    error?: string;
  };
  if (!res.ok || !data.payload || typeof data.revision !== "number") {
    throw new Error(data.error || "동기화 코드를 찾지 못했어요.");
  }

  const downloadedRecords: LocalMaterialRecord[] = [];
  for (const meta of Object.values(data.payload.materials)) {
    if (meta.status !== "active") continue;
    try {
      const rec = await downloadSyncedMaterial(code, meta);
      downloadedRecords.push(rec);
    } catch {
      // Skip if file blob wasn't uploaded yet; next sync will retry
    }
  }

  return {
    revision: data.revision,
    payload: data.payload,
    downloadedRecords,
  };
}

export async function syncWithServer(params: {
  code: string;
  expectedRevision: number;
  localPayload: SyncPayload;
  localRecords: LocalMaterialRecord[];
  preferPush: boolean;
}): Promise<{
  revision: number;
  payload: SyncPayload;
  downloadedRecords: LocalMaterialRecord[];
  deletedMaterialIds: string[];
}> {
  const { code, localRecords, preferPush } = params;
  let expectedRevision = params.expectedRevision;
  let workingPayload = params.localPayload;
  let uploadMode: SyncUploadMode = "local";

  const localRecordIds = new Set(localRecords.map((r) => r.id));

  // First pull when not strictly pushing, or to discover uploadMode & remote changes
  const getRes = await fetch("/api/sync/state", {
    method: "GET",
    headers: { "x-sync-code": code },
    cache: "no-store",
  });
  const getData = (await getRes.json().catch(() => ({}))) as {
    revision?: number;
    payload?: SyncPayload;
    uploadMode?: SyncUploadMode;
    error?: string;
  };
  if (!getRes.ok || !getData.payload || typeof getData.revision !== "number") {
    throw new Error(getData.error || "서버 동기화 상태를 불러오지 못했어요.");
  }

  uploadMode = getData.uploadMode ?? "local";
  const remoteRevision = getData.revision;
  const remotePayload = getData.payload;

  // Merge local + remote
  workingPayload = mergeSyncPayloads(workingPayload, remotePayload);
  expectedRevision = remoteRevision;

  // Upload any local active materials not yet on server
  const { payload: afterUpload, uploadedAny } = await uploadMissingLocalMaterials(
    code,
    workingPayload,
    localRecords,
    uploadMode
  );
  workingPayload = afterUpload;

  // Determine files to download and files to delete locally
  const downloadedRecords: LocalMaterialRecord[] = [];
  const deletedMaterialIds: string[] = [];

  for (const meta of Object.values(workingPayload.materials)) {
    if (meta.status === "deleted") {
      if (localRecordIds.has(meta.id)) {
        deletedMaterialIds.push(meta.id);
      }
      if (meta.blobPathname) {
        await deleteRemoteMaterialFile(code, meta.id);
      }
    } else if (meta.status === "active" && !localRecordIds.has(meta.id)) {
      try {
        const rec = await downloadSyncedMaterial(code, meta);
        downloadedRecords.push(rec);
      } catch {
        // Retry on next sync if blob not available yet
      }
    }
  }

  const needsPush =
    preferPush ||
    uploadedAny ||
    JSON.stringify(workingPayload) !== JSON.stringify(remotePayload);

  if (!needsPush) {
    return {
      revision: remoteRevision,
      payload: workingPayload,
      downloadedRecords,
      deletedMaterialIds,
    };
  }

  // Push merged payload (with 1 conflict retry on 409)
  for (let attempt = 0; attempt < 2; attempt++) {
    const putRes = await fetch("/api/sync/state", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-sync-code": code,
      },
      body: JSON.stringify({
        expectedRevision,
        payload: workingPayload,
      }),
      cache: "no-store",
    });

    if (putRes.status === 409) {
      const conflictData = (await putRes.json().catch(() => ({}))) as {
        revision?: number;
        payload?: SyncPayload;
      };
      if (conflictData.payload && typeof conflictData.revision === "number") {
        workingPayload = mergeSyncPayloads(workingPayload, conflictData.payload);
        expectedRevision = conflictData.revision;
        continue;
      }
    }

    const putData = (await putRes.json().catch(() => ({}))) as {
      revision?: number;
      error?: string;
    };
    if (!putRes.ok || typeof putData.revision !== "number") {
      throw new Error(putData.error || "서버에 동기화 상태를 저장하지 못했어요.");
    }

    return {
      revision: putData.revision,
      payload: workingPayload,
      downloadedRecords,
      deletedMaterialIds,
    };
  }

  throw new Error("동시 수정 충돌로 동기화에 실패했어요. 다시 시도해 주세요.");
}

export async function deleteRemoteSyncGroup(code: string): Promise<void> {
  const res = await fetch("/api/sync/state", {
    method: "DELETE",
    headers: { "x-sync-code": code },
    cache: "no-store",
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "동기화 그룹 삭제에 실패했어요.");
  }
}
