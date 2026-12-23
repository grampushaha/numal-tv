export interface ToggleEntry {
  value: boolean;
  updatedAt: number;
}

export interface LwwField<T> {
  value: T;
  updatedAt: number;
}

export interface DeviceWatchCount {
  count: number;
  updatedAt: number;
}

export interface SyncedWatchLog {
  date: string;
  dailyResetAt: number;
  countsByDevice: Record<string, DeviceWatchCount>;
}

export interface SyncedMaterialMeta {
  id: string;
  episodeId: string;
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  ext: string;
  uploadedAt: string;
  status: "active" | "deleted";
  updatedAt: number;
  blobPathname?: string;
}

export interface SyncPayload {
  version: 1;
  childName: LwwField<string>;
  parentPin: LwwField<string>;
  onboardingCompleted: LwwField<boolean>;
  defaultLanguage: LwwField<"ko" | "en">;
  dailyLimit: LwwField<number | null>;
  hidden: Record<string, ToggleEntry>;
  watched: Record<string, ToggleEntry>;
  favorite: Record<string, ToggleEntry>;
  todayWatchLog: SyncedWatchLog;
  materials: Record<string, SyncedMaterialMeta>;
}

export type SyncUploadMode = "blob" | "local";

export type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";

export interface SyncMeta {
  deviceId: string;
  syncCode: string | null;
  revision: number;
  lastSyncedAt: string | null;
  pendingPush: boolean;
  snapshot: SyncPayload | null;
}

export interface EncryptedSyncEnvelope {
  v: 1;
  alg: "aes-256-gcm";
  revision: number;
  updatedAt: string;
  iv: string;
  tag: string;
  data: string;
}
