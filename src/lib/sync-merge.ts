import type { DeviceState, LocalMaterialRecord } from "@/types/episode";
import type {
  DeviceWatchCount,
  LwwField,
  SyncMeta,
  SyncPayload,
  SyncedMaterialMeta,
  SyncedWatchLog,
  ToggleEntry,
} from "@/types/sync";
import {
  DEFAULT_CHILD_NAME,
  DEFAULT_PIN,
  getTodayDateString,
  isValidPin,
  normalizeChildName,
} from "./device-storage";

export const DEVICE_SYNC_META_KEY = "numal_tv_sync_meta_v1";

// Unambiguous alphabet: excludes 0/O and 1/I/L
const CLIENT_SYNC_CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

export function normalizeClientSyncCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

export function formatClientSyncCode(raw: string): string {
  const clean = normalizeClientSyncCode(raw);
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}

export function isValidClientSyncCode(raw: string): boolean {
  return CLIENT_SYNC_CODE_RE.test(normalizeClientSyncCode(raw));
}

function generateDeviceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `dev-${crypto.randomUUID()}`;
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultSyncMeta(): SyncMeta {
  return {
    deviceId: generateDeviceId(),
    syncCode: null,
    revision: 0,
    lastSyncedAt: null,
    pendingPush: false,
    snapshot: null,
  };
}

export function loadSyncMeta(): SyncMeta {
  if (typeof window === "undefined") {
    return createDefaultSyncMeta();
  }
  try {
    const raw = window.localStorage.getItem(DEVICE_SYNC_META_KEY);
    if (!raw) {
      const fresh = createDefaultSyncMeta();
      window.localStorage.setItem(DEVICE_SYNC_META_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    const deviceId =
      typeof parsed.deviceId === "string" && parsed.deviceId.length > 0
        ? parsed.deviceId
        : generateDeviceId();
    const syncCode =
      typeof parsed.syncCode === "string" && isValidClientSyncCode(parsed.syncCode)
        ? formatClientSyncCode(parsed.syncCode)
        : null;
    return {
      deviceId,
      syncCode,
      revision: typeof parsed.revision === "number" ? parsed.revision : 0,
      lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null,
      pendingPush: Boolean(parsed.pendingPush),
      snapshot:
        parsed.snapshot && typeof parsed.snapshot === "object" && parsed.snapshot.version === 1
          ? parsed.snapshot
          : null,
    };
  } catch {
    return createDefaultSyncMeta();
  }
}

export function saveSyncMeta(meta: SyncMeta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEVICE_SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors for sync meta
  }
}

export function clearSyncLink(prev: SyncMeta): SyncMeta {
  const next: SyncMeta = {
    deviceId: prev.deviceId,
    syncCode: null,
    revision: 0,
    lastSyncedAt: null,
    pendingPush: false,
    snapshot: null,
  };
  saveSyncMeta(next);
  return next;
}

export function createSyncPayloadFromLocal(
  deviceId: string,
  state: DeviceState,
  localRecords: LocalMaterialRecord[],
  now = Date.now()
): SyncPayload {
  const hidden: Record<string, ToggleEntry> = {};
  for (const id of state.hiddenIds) {
    hidden[id] = { value: true, updatedAt: now };
  }
  const watched: Record<string, ToggleEntry> = {};
  for (const id of state.watchedIds) {
    watched[id] = { value: true, updatedAt: now };
  }
  const favorite: Record<string, ToggleEntry> = {};
  for (const id of state.favoriteIds) {
    favorite[id] = { value: true, updatedAt: now };
  }

  const today = getTodayDateString();
  const todayCount = state.todayWatchLog.date === today ? state.todayWatchLog.count : 0;
  const countsByDevice: Record<string, DeviceWatchCount> =
    todayCount > 0 ? { [deviceId]: { count: todayCount, updatedAt: now } } : {};

  const materials: Record<string, SyncedMaterialMeta> = {};
  for (const rec of localRecords) {
    materials[rec.id] = {
      id: rec.id,
      episodeId: rec.episodeId,
      title: rec.title,
      fileName: rec.fileName,
      mimeType: rec.mimeType,
      size: rec.size,
      ext: rec.ext,
      uploadedAt: rec.uploadedAt,
      status: "active",
      updatedAt: now,
    };
  }

  return {
    version: 1,
    childName: { value: state.childName || DEFAULT_CHILD_NAME, updatedAt: now },
    parentPin: {
      value: isValidPin(state.parentPin) ? state.parentPin : DEFAULT_PIN,
      updatedAt: now,
    },
    onboardingCompleted: { value: true, updatedAt: now },
    defaultLanguage: { value: state.defaultLanguage, updatedAt: now },
    dailyLimit: { value: state.dailyLimit, updatedAt: now },
    hidden,
    watched,
    favorite,
    todayWatchLog: {
      date: today,
      dailyResetAt: 0,
      countsByDevice,
    },
    materials,
  };
}

function diffToggleSet(
  existing: Record<string, ToggleEntry>,
  prevIds: string[],
  nextIds: string[],
  now: number
): Record<string, ToggleEntry> {
  const prevSet = new Set(prevIds);
  const nextSet = new Set(nextIds);
  const out: Record<string, ToggleEntry> = { ...existing };

  for (const id of nextSet) {
    if (!prevSet.has(id)) {
      out[id] = { value: true, updatedAt: now };
    } else if (!out[id]) {
      out[id] = { value: true, updatedAt: now };
    }
  }
  for (const id of prevSet) {
    if (!nextSet.has(id)) {
      out[id] = { value: false, updatedAt: now };
    }
  }
  return out;
}

export function applyLocalStateChangeToSnapshot(
  snapshot: SyncPayload,
  deviceId: string,
  prevState: DeviceState,
  nextState: DeviceState,
  now = Date.now(),
  options?: {
    didIncrementWatch?: boolean;
    didResetToday?: boolean;
    didResetHistory?: boolean;
  }
): SyncPayload {
  const today = getTodayDateString();
  let nextWatchLog: SyncedWatchLog =
    snapshot.todayWatchLog.date === today
      ? {
          date: today,
          dailyResetAt: snapshot.todayWatchLog.dailyResetAt,
          countsByDevice: { ...snapshot.todayWatchLog.countsByDevice },
        }
      : {
          date: today,
          dailyResetAt: 0,
          countsByDevice: {},
        };

  if (options?.didResetToday || options?.didResetHistory) {
    nextWatchLog = {
      date: today,
      dailyResetAt: now,
      countsByDevice: {},
    };
  } else if (options?.didIncrementWatch) {
    const prevMine = nextWatchLog.countsByDevice[deviceId]?.count ?? 0;
    nextWatchLog.countsByDevice[deviceId] = {
      count: prevMine + 1,
      updatedAt: now,
    };
  }

  return {
    ...snapshot,
    childName:
      prevState.childName !== nextState.childName
        ? { value: nextState.childName || DEFAULT_CHILD_NAME, updatedAt: now }
        : snapshot.childName,
    parentPin:
      prevState.parentPin !== nextState.parentPin
        ? { value: nextState.parentPin, updatedAt: now }
        : snapshot.parentPin,
    onboardingCompleted:
      prevState.onboardingCompleted !== nextState.onboardingCompleted
        ? { value: nextState.onboardingCompleted, updatedAt: now }
        : snapshot.onboardingCompleted,
    defaultLanguage:
      prevState.defaultLanguage !== nextState.defaultLanguage
        ? { value: nextState.defaultLanguage, updatedAt: now }
        : snapshot.defaultLanguage,
    dailyLimit:
      prevState.dailyLimit !== nextState.dailyLimit
        ? { value: nextState.dailyLimit, updatedAt: now }
        : snapshot.dailyLimit,
    hidden: diffToggleSet(snapshot.hidden, prevState.hiddenIds, nextState.hiddenIds, now),
    watched: diffToggleSet(snapshot.watched, prevState.watchedIds, nextState.watchedIds, now),
    favorite: diffToggleSet(snapshot.favorite, prevState.favoriteIds, nextState.favoriteIds, now),
    todayWatchLog: nextWatchLog,
  };
}

export function applyMaterialAddToSnapshot(
  snapshot: SyncPayload,
  record: LocalMaterialRecord,
  now = Date.now(),
  blobPathname?: string
): SyncPayload {
  return {
    ...snapshot,
    materials: {
      ...snapshot.materials,
      [record.id]: {
        id: record.id,
        episodeId: record.episodeId,
        title: record.title,
        fileName: record.fileName,
        mimeType: record.mimeType,
        size: record.size,
        ext: record.ext,
        uploadedAt: record.uploadedAt,
        status: "active",
        updatedAt: now,
        blobPathname,
      },
    },
  };
}

export function applyMaterialDeleteToSnapshot(
  snapshot: SyncPayload,
  materialId: string,
  now = Date.now()
): SyncPayload {
  const prev = snapshot.materials[materialId];
  if (!prev) {
    return {
      ...snapshot,
      materials: {
        ...snapshot.materials,
        [materialId]: {
          id: materialId,
          episodeId: "",
          title: "",
          fileName: "",
          mimeType: "application/octet-stream",
          size: 0,
          ext: "",
          uploadedAt: new Date(now).toISOString(),
          status: "deleted",
          updatedAt: now,
        },
      },
    };
  }
  return {
    ...snapshot,
    materials: {
      ...snapshot.materials,
      [materialId]: {
        ...prev,
        status: "deleted",
        updatedAt: now,
      },
    },
  };
}

export function markMaterialUploadedInSnapshot(
  snapshot: SyncPayload,
  materialId: string,
  blobPathname: string
): SyncPayload {
  const prev = snapshot.materials[materialId];
  if (!prev) return snapshot;
  return {
    ...snapshot,
    materials: {
      ...snapshot.materials,
      [materialId]: {
        ...prev,
        blobPathname,
      },
    },
  };
}

function mergeLww<T>(local: LwwField<T>, remote: LwwField<T>): LwwField<T> {
  return remote.updatedAt > local.updatedAt ? remote : local;
}

function mergeToggleMaps(
  local: Record<string, ToggleEntry>,
  remote: Record<string, ToggleEntry>
): Record<string, ToggleEntry> {
  const keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
  const merged: Record<string, ToggleEntry> = {};
  for (const key of keys) {
    const l = local[key];
    const r = remote[key];
    if (!l) {
      merged[key] = r;
    } else if (!r) {
      merged[key] = l;
    } else if (r.updatedAt > l.updatedAt) {
      merged[key] = r;
    } else if (l.updatedAt > r.updatedAt) {
      merged[key] = l;
    } else {
      // Deterministic tie-breaker: prefer false (restored/unchecked) or remote
      merged[key] = r;
    }
  }
  return merged;
}

function mergeWatchLogs(local: SyncedWatchLog, remote: SyncedWatchLog): SyncedWatchLog {
  const today = getTodayDateString();
  const latestDate =
    local.date >= remote.date
      ? local.date >= today
        ? local.date
        : today
      : remote.date >= today
      ? remote.date
      : today;

  const localMatches = local.date === latestDate;
  const remoteMatches = remote.date === latestDate;

  const dailyResetAt = Math.max(
    localMatches ? local.dailyResetAt : 0,
    remoteMatches ? remote.dailyResetAt : 0
  );

  const localCounts = localMatches ? local.countsByDevice : {};
  const remoteCounts = remoteMatches ? remote.countsByDevice : {};
  const deviceIds = new Set([...Object.keys(localCounts), ...Object.keys(remoteCounts)]);
  const countsByDevice: Record<string, DeviceWatchCount> = {};

  for (const devId of deviceIds) {
    const l = localCounts[devId];
    const r = remoteCounts[devId];
    let chosen: DeviceWatchCount | undefined;
    if (l && r) {
      if (r.updatedAt > l.updatedAt) chosen = r;
      else if (l.updatedAt > r.updatedAt) chosen = l;
      else chosen = r.count >= l.count ? r : l;
    } else {
      chosen = l ?? r;
    }

    if (chosen && chosen.updatedAt >= dailyResetAt && chosen.count > 0) {
      countsByDevice[devId] = chosen;
    }
  }

  return {
    date: latestDate,
    dailyResetAt,
    countsByDevice,
  };
}

function mergeMaterials(
  local: Record<string, SyncedMaterialMeta>,
  remote: Record<string, SyncedMaterialMeta>
): Record<string, SyncedMaterialMeta> {
  const keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
  const merged: Record<string, SyncedMaterialMeta> = {};

  for (const key of keys) {
    const l = local[key];
    const r = remote[key];
    if (!l) {
      merged[key] = r;
    } else if (!r) {
      merged[key] = l;
    } else if (r.updatedAt > l.updatedAt) {
      merged[key] = { ...r, blobPathname: r.blobPathname ?? l.blobPathname };
    } else if (l.updatedAt > r.updatedAt) {
      merged[key] = { ...l, blobPathname: l.blobPathname ?? r.blobPathname };
    } else {
      const winner = r.status === "deleted" || l.status === "deleted"
        ? (r.status === "deleted" ? r : l)
        : r;
      merged[key] = { ...winner, blobPathname: r.blobPathname ?? l.blobPathname };
    }
  }

  return merged;
}

export function mergeSyncPayloads(
  local: SyncPayload,
  remote: SyncPayload
): SyncPayload {
  return {
    version: 1,
    childName: mergeLww(local.childName, remote.childName),
    parentPin: mergeLww(local.parentPin, remote.parentPin),
    onboardingCompleted: mergeLww(local.onboardingCompleted, remote.onboardingCompleted),
    defaultLanguage: mergeLww(local.defaultLanguage, remote.defaultLanguage),
    dailyLimit: mergeLww(local.dailyLimit, remote.dailyLimit),
    hidden: mergeToggleMaps(local.hidden, remote.hidden),
    watched: mergeToggleMaps(local.watched, remote.watched),
    favorite: mergeToggleMaps(local.favorite, remote.favorite),
    todayWatchLog: mergeWatchLogs(local.todayWatchLog, remote.todayWatchLog),
    materials: mergeMaterials(local.materials, remote.materials),
  };
}

export function syncPayloadToDeviceState(payload: SyncPayload): DeviceState {
  const hiddenIds = Object.entries(payload.hidden)
    .filter(([, entry]) => entry.value)
    .map(([id]) => id);
  const watchedIds = Object.entries(payload.watched)
    .filter(([, entry]) => entry.value)
    .map(([id]) => id);
  const favoriteIds = Object.entries(payload.favorite)
    .filter(([, entry]) => entry.value)
    .map(([id]) => id);

  const today = getTodayDateString();
  let todayCount = 0;
  if (payload.todayWatchLog.date === today) {
    for (const entry of Object.values(payload.todayWatchLog.countsByDevice)) {
      if (entry.updatedAt >= payload.todayWatchLog.dailyResetAt && entry.count > 0) {
        todayCount += entry.count;
      }
    }
  }

  return {
    version: 1,
    onboardingCompleted: true,
    childName: normalizeChildName(payload.childName.value) || DEFAULT_CHILD_NAME,
    parentPin: isValidPin(payload.parentPin.value) ? payload.parentPin.value : DEFAULT_PIN,
    hiddenIds,
    watchedIds,
    favoriteIds,
    defaultLanguage: payload.defaultLanguage.value === "en" ? "en" : "ko",
    dailyLimit:
      typeof payload.dailyLimit.value === "number" && payload.dailyLimit.value > 0
        ? Math.floor(payload.dailyLimit.value)
        : null,
    todayWatchLog: {
      date: today,
      count: todayCount,
    },
  };
}
