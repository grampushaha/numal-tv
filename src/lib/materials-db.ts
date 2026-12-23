import type { LocalMaterialRecord, MaterialItem } from "@/types/episode";

export const MATERIALS_DB_NAME = "numal_tv_materials_db";
export const MATERIALS_DB_VERSION = 1;
export const MATERIALS_STORE_NAME = "materials";
export const MATERIALS_EPISODE_INDEX = "episodeId";
export const MAX_MATERIAL_FILE_SIZE = 25 * 1024 * 1024; // 25MB
export const MAX_MATERIAL_TITLE_LENGTH = 80;
export const MATERIAL_ACCEPT_ATTR =
  "application/pdf,image/png,image/jpeg,image/webp,image/gif,.pdf,.png,.jpg,.jpeg,.webp,.gif";

export type MaterialStorageErrorCode =
  | "UNSUPPORTED"
  | "QUOTA_EXCEEDED"
  | "INVALID_TYPE"
  | "FILE_TOO_LARGE"
  | "EMPTY_FILE"
  | "DB_ERROR";

export class MaterialStorageError extends Error {
  code: MaterialStorageErrorCode;

  constructor(code: MaterialStorageErrorCode, message: string) {
    super(message);
    this.name = "MaterialStorageError";
    this.code = code;
  }
}

const MIME_TO_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const EXT_TO_INFO: Record<string, { mimeType: string; ext: string }> = {
  pdf: { mimeType: "application/pdf", ext: "pdf" },
  png: { mimeType: "image/png", ext: "png" },
  jpg: { mimeType: "image/jpeg", ext: "jpg" },
  jpeg: { mimeType: "image/jpeg", ext: "jpg" },
  webp: { mimeType: "image/webp", ext: "webp" },
  gif: { mimeType: "image/gif", ext: "gif" },
};

function mapIndexedDbError(err: unknown, fallbackMessage: string): MaterialStorageError {
  if (err instanceof MaterialStorageError) return err;

  const domErr = err as { name?: string; message?: string } | null;
  const name = domErr?.name ?? "";
  const message = domErr?.message?.toLowerCase() ?? "";

  if (name === "QuotaExceededError" || message.includes("quota")) {
    return new MaterialStorageError(
      "QUOTA_EXCEEDED",
      "기기 저장공간이 부족해 학습자료를 저장하지 못했어요. 불필요한 자료를 삭제하거나 브라우저 저장공간을 확보해 주세요."
    );
  }

  if (name === "SecurityError" || name === "InvalidStateError") {
    return new MaterialStorageError(
      "UNSUPPORTED",
      "이 기기의 저장공간(IndexedDB)에 접근할 수 없어요. 시크릿 모드이거나 브라우저 저장공간이 차단되어 있는지 확인해 주세요."
    );
  }

  return new MaterialStorageError("DB_ERROR", fallbackMessage);
}

export function isIndexedDbSupported(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

export function validateMaterialFile(
  file: File
):
  | { ok: true; mimeType: string; ext: string }
  | { ok: false; error: string; code: MaterialStorageErrorCode } {
  if (file.size <= 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      error: "빈 파일은 업로드할 수 없어요.",
    };
  }

  if (file.size > MAX_MATERIAL_FILE_SIZE) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      error:
        "파일 크기가 25MB를 초과했어요. 25MB 이하의 PDF 또는 이미지 파일만 올릴 수 있어요.",
    };
  }

  const normalizedMime = file.type.trim().toLowerCase();
  if (normalizedMime && normalizedMime !== "application/octet-stream") {
    const ext = MIME_TO_EXT[normalizedMime];
    if (ext) {
      return { ok: true, mimeType: normalizedMime, ext };
    }
    return {
      ok: false,
      code: "INVALID_TYPE",
      error:
        "지원하지 않는 파일 형식이에요. PDF, PNG, JPG, WEBP, GIF 파일만 올릴 수 있어요.",
    };
  }

  const lastDot = file.name.lastIndexOf(".");
  const rawExt = lastDot >= 0 ? file.name.slice(lastDot + 1).toLowerCase() : "";
  const info = EXT_TO_INFO[rawExt];
  if (info) {
    return { ok: true, mimeType: info.mimeType, ext: info.ext };
  }

  return {
    ok: false,
    code: "INVALID_TYPE",
    error:
      "지원하지 않는 파일 형식이에요. PDF, PNG, JPG, WEBP, GIF 파일만 올릴 수 있어요.",
  };
}

export function openMaterialsDb(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(
      new MaterialStorageError(
        "UNSUPPORTED",
        "이 브라우저는 기기 내 학습자료 저장(IndexedDB)을 지원하지 않아요. 최신 브라우저를 사용해 주세요."
      )
    );
  }

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open(MATERIALS_DB_NAME, MATERIALS_DB_VERSION);
    } catch (err) {
      reject(
        mapIndexedDbError(
          err,
          "기기 내 학습자료 저장소(IndexedDB)를 열지 못했어요."
        )
      );
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MATERIALS_STORE_NAME)) {
        const store = db.createObjectStore(MATERIALS_STORE_NAME, {
          keyPath: "id",
        });
        store.createIndex(MATERIALS_EPISODE_INDEX, "episodeId", {
          unique: false,
        });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        mapIndexedDbError(
          request.error,
          "기기 내 학습자료 저장소(IndexedDB)를 열지 못했어요."
        )
      );
    };

    request.onblocked = () => {
      reject(
        new MaterialStorageError(
          "DB_ERROR",
          "다른 탭에서 학습자료 저장소를 사용 중이에요. 다른 탭을 닫고 다시 시도해 주세요."
        )
      );
    };
  });
}

function sortRecordsNewestFirst(
  records: LocalMaterialRecord[]
): LocalMaterialRecord[] {
  return [...records].sort((a, b) =>
    b.uploadedAt.localeCompare(a.uploadedAt)
  );
}

function stripFileExtension(fileName: string): string {
  const trimmed = fileName.trim();
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot <= 0) return trimmed;
  return trimmed.slice(0, lastDot);
}

export async function listAllLocalMaterials(): Promise<LocalMaterialRecord[]> {
  const db = await openMaterialsDb();
  try {
    return await new Promise<LocalMaterialRecord[]>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readonly");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const rows = Array.isArray(req.result)
          ? (req.result as LocalMaterialRecord[])
          : [];
        resolve(sortRecordsNewestFirst(rows));
      };

      req.onerror = () => {
        reject(
          mapIndexedDbError(
            req.error,
            "기기에 저장된 학습자료 목록을 불러오지 못했어요."
          )
        );
      };

      tx.onerror = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "기기에 저장된 학습자료 목록을 불러오지 못했어요."
          )
        );
      };
    });
  } finally {
    db.close();
  }
}

export async function listLocalMaterialsByEpisode(
  episodeId: string
): Promise<LocalMaterialRecord[]> {
  const db = await openMaterialsDb();
  try {
    return await new Promise<LocalMaterialRecord[]>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readonly");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const index = store.index(MATERIALS_EPISODE_INDEX);
      const req = index.getAll(episodeId);

      req.onsuccess = () => {
        const rows = Array.isArray(req.result)
          ? (req.result as LocalMaterialRecord[])
          : [];
        resolve(sortRecordsNewestFirst(rows));
      };

      req.onerror = () => {
        reject(
          mapIndexedDbError(
            req.error,
            "에피소드 학습자료를 불러오지 못했어요."
          )
        );
      };

      tx.onerror = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "에피소드 학습자료를 불러오지 못했어요."
          )
        );
      };
    });
  } finally {
    db.close();
  }
}

export async function saveLocalMaterial(params: {
  episodeId: string;
  file: File;
  title?: string;
}): Promise<LocalMaterialRecord> {
  const validation = validateMaterialFile(params.file);
  if (!validation.ok) {
    throw new MaterialStorageError(validation.code, validation.error);
  }

  const rawTitle = (params.title ?? "").trim();
  const baseTitle = rawTitle || stripFileExtension(params.file.name) || params.file.name;
  const title = baseTitle.slice(0, MAX_MATERIAL_TITLE_LENGTH);

  const record: LocalMaterialRecord = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    episodeId: params.episodeId,
    title,
    fileName: params.file.name,
    mimeType: validation.mimeType,
    size: params.file.size,
    ext: validation.ext,
    blob: params.file,
    source: "local",
    uploadedAt: new Date().toISOString(),
  };

  const db = await openMaterialsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readwrite");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.put(record);

      req.onerror = () => {
        reject(
          mapIndexedDbError(
            req.error,
            "학습자료를 이 기기에 저장하지 못했어요."
          )
        );
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "학습자료를 이 기기에 저장하지 못했어요."
          )
        );
      };
      tx.onabort = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "학습자료 저장이 중단되었어요. 저장공간을 확인해 주세요."
          )
        );
      };
    });
    return record;
  } finally {
    db.close();
  }
}

export async function getLocalMaterialRecord(
  id: string
): Promise<LocalMaterialRecord | null> {
  const db = await openMaterialsDb();
  try {
    return await new Promise<LocalMaterialRecord | null>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readonly");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => {
        resolve((req.result as LocalMaterialRecord | undefined) ?? null);
      };

      req.onerror = () => {
        reject(
          mapIndexedDbError(req.error, "개인 학습자료를 불러오지 못했어요.")
        );
      };
    });
  } finally {
    db.close();
  }
}

export async function putLocalMaterialRecord(
  record: LocalMaterialRecord
): Promise<LocalMaterialRecord> {
  const db = await openMaterialsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readwrite");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.put(record);

      req.onerror = () => {
        reject(
          mapIndexedDbError(
            req.error,
            "동기화된 학습자료를 이 기기에 저장하지 못했어요."
          )
        );
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "동기화된 학습자료를 이 기기에 저장하지 못했어요."
          )
        );
      };
    });
    return record;
  } finally {
    db.close();
  }
}

export async function deleteLocalMaterial(id: string): Promise<void> {
  const db = await openMaterialsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readwrite");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.delete(id);

      req.onerror = () => {
        reject(
          mapIndexedDbError(req.error, "개인 학습자료를 삭제하지 못했어요.")
        );
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        reject(
          mapIndexedDbError(tx.error, "개인 학습자료를 삭제하지 못했어요.")
        );
      };
    });
  } finally {
    db.close();
  }
}

export async function clearAllLocalMaterials(): Promise<void> {
  const db = await openMaterialsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MATERIALS_STORE_NAME, "readwrite");
      const store = tx.objectStore(MATERIALS_STORE_NAME);
      const req = store.clear();

      req.onerror = () => {
        reject(
          mapIndexedDbError(
            req.error,
            "기기 내 개인 학습자료를 모두 초기화하지 못했어요."
          )
        );
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        reject(
          mapIndexedDbError(
            tx.error,
            "기기 내 개인 학습자료를 모두 초기화하지 못했어요."
          )
        );
      };
    });
  } finally {
    db.close();
  }
}

export function createMaterialObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

export function revokeMaterialObjectUrl(url: string): void {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

export function localRecordToMaterialItem(
  record: LocalMaterialRecord
): MaterialItem {
  return {
    id: record.id,
    episodeId: record.episodeId,
    title: record.title,
    fileName: record.fileName,
    url: createMaterialObjectUrl(record.blob),
    mimeType: record.mimeType,
    size: record.size,
    ext: record.ext,
    source: "local",
    uploadedAt: record.uploadedAt,
  };
}
