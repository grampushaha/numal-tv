import type { DeviceState } from "@/types/episode";

export const DEVICE_STATE_STORAGE_KEY = "numal_tv_device_state_v1";
export const DEFAULT_CHILD_NAME = "우리 아이";
export const DEFAULT_PIN = "0000";
export const MAX_CHILD_NAME_LENGTH = 12;

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function normalizeChildName(raw: string): string {
  return raw.trim().slice(0, MAX_CHILD_NAME_LENGTH);
}

export function createDefaultDeviceState(): DeviceState {
  return {
    version: 1,
    onboardingCompleted: false,
    childName: "",
    parentPin: DEFAULT_PIN,
    hiddenIds: [],
    watchedIds: [],
    favoriteIds: [],
    defaultLanguage: "ko",
    dailyLimit: null,
    todayWatchLog: {
      date: getTodayDateString(),
      count: 0,
    },
  };
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

function normalizeLoadedState(raw: unknown): DeviceState {
  const defaults = createDefaultDeviceState();
  if (!raw || typeof raw !== "object") return defaults;

  const parsed = raw as Partial<DeviceState>;
  const today = getTodayDateString();
  const rawLog = parsed.todayWatchLog;
  const todayWatchLog =
    rawLog &&
    typeof rawLog === "object" &&
    rawLog.date === today &&
    typeof rawLog.count === "number" &&
    Number.isFinite(rawLog.count)
      ? { date: today, count: Math.max(0, Math.floor(rawLog.count)) }
      : { date: today, count: 0 };

  return {
    version: 1,
    onboardingCompleted: Boolean(parsed.onboardingCompleted),
    childName:
      typeof parsed.childName === "string" ? normalizeChildName(parsed.childName) : "",
    parentPin:
      typeof parsed.parentPin === "string" && isValidPin(parsed.parentPin)
        ? parsed.parentPin
        : DEFAULT_PIN,
    hiddenIds: sanitizeStringArray(parsed.hiddenIds),
    watchedIds: sanitizeStringArray(parsed.watchedIds),
    favoriteIds: sanitizeStringArray(parsed.favoriteIds),
    defaultLanguage: parsed.defaultLanguage === "en" ? "en" : "ko",
    dailyLimit:
      typeof parsed.dailyLimit === "number" &&
      Number.isFinite(parsed.dailyLimit) &&
      parsed.dailyLimit > 0
        ? Math.floor(parsed.dailyLimit)
        : null,
    todayWatchLog,
  };
}

export function loadDeviceState(): {
  state: DeviceState;
  storageError: string | null;
} {
  if (typeof window === "undefined") {
    return { state: createDefaultDeviceState(), storageError: null };
  }

  try {
    const raw = window.localStorage.getItem(DEVICE_STATE_STORAGE_KEY);
    if (!raw) {
      return { state: createDefaultDeviceState(), storageError: null };
    }
    const parsed: unknown = JSON.parse(raw);
    return { state: normalizeLoadedState(parsed), storageError: null };
  } catch {
    return {
      state: createDefaultDeviceState(),
      storageError:
        "이 기기의 저장공간(localStorage)에 접근할 수 없어 임시 모드로 실행 중이에요. 새로고침 시 변경 사항이 유지되지 않을 수 있어요.",
    };
  }
}

export function saveDeviceState(state: DeviceState): {
  ok: boolean;
  error: string | null;
} {
  if (typeof window === "undefined") {
    return { ok: false, error: null };
  }

  try {
    window.localStorage.setItem(DEVICE_STATE_STORAGE_KEY, JSON.stringify(state));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error:
        "기기 저장공간이 부족하거나 차단되어 설정을 저장하지 못했어요. 브라우저 저장공간 설정을 확인해 주세요.",
    };
  }
}

export function clearDeviceState(): {
  state: DeviceState;
  error: string | null;
} {
  const next = createDefaultDeviceState();
  if (typeof window === "undefined") {
    return { state: next, error: null };
  }

  try {
    window.localStorage.removeItem(DEVICE_STATE_STORAGE_KEY);
    return { state: next, error: null };
  } catch {
    return {
      state: next,
      error: "기기 저장공간 초기화 중 오류가 발생했어요.",
    };
  }
}

export function completeOnboarding(
  state: DeviceState,
  childName: string,
  parentPin: string
): DeviceState {
  const normalizedName = normalizeChildName(childName) || DEFAULT_CHILD_NAME;
  const normalizedPin = isValidPin(parentPin) ? parentPin : DEFAULT_PIN;
  return {
    ...state,
    onboardingCompleted: true,
    childName: normalizedName,
    parentPin: normalizedPin,
  };
}

export function skipOnboarding(state: DeviceState): DeviceState {
  return {
    ...state,
    onboardingCompleted: true,
    childName: DEFAULT_CHILD_NAME,
    parentPin: DEFAULT_PIN,
  };
}

export function toggleHiddenEpisode(
  state: DeviceState,
  episodeId: string,
  forceHidden?: boolean
): DeviceState {
  const set = new Set(state.hiddenIds);
  const shouldHide = forceHidden !== undefined ? forceHidden : !set.has(episodeId);
  if (shouldHide) set.add(episodeId);
  else set.delete(episodeId);
  return {
    ...state,
    hiddenIds: Array.from(set),
  };
}

export function restoreAllHiddenEpisodes(state: DeviceState): DeviceState {
  return {
    ...state,
    hiddenIds: [],
  };
}

export function toggleWatchedEpisode(
  state: DeviceState,
  episodeId: string
): DeviceState {
  const set = new Set(state.watchedIds);
  if (set.has(episodeId)) set.delete(episodeId);
  else set.add(episodeId);
  return {
    ...state,
    watchedIds: Array.from(set),
  };
}

export function toggleFavoriteEpisode(
  state: DeviceState,
  episodeId: string
): DeviceState {
  const set = new Set(state.favoriteIds);
  if (set.has(episodeId)) set.delete(episodeId);
  else set.add(episodeId);
  return {
    ...state,
    favoriteIds: Array.from(set),
  };
}

export function incrementTodayWatch(state: DeviceState): DeviceState {
  const today = getTodayDateString();
  const baseCount = state.todayWatchLog.date === today ? state.todayWatchLog.count : 0;
  return {
    ...state,
    todayWatchLog: {
      date: today,
      count: baseCount + 1,
    },
  };
}

export function resetTodayWatch(state: DeviceState): DeviceState {
  return {
    ...state,
    todayWatchLog: {
      date: getTodayDateString(),
      count: 0,
    },
  };
}

export function resetWatchedHistory(state: DeviceState): DeviceState {
  return {
    ...state,
    watchedIds: [],
    todayWatchLog: {
      date: getTodayDateString(),
      count: 0,
    },
  };
}

export function updateDeviceSettings(
  state: DeviceState,
  patch: Partial<Pick<DeviceState, "childName" | "defaultLanguage" | "dailyLimit">>
): DeviceState {
  const nextChildName =
    patch.childName !== undefined
      ? normalizeChildName(patch.childName) || DEFAULT_CHILD_NAME
      : state.childName;
  const nextDefaultLanguage =
    patch.defaultLanguage === "en" || patch.defaultLanguage === "ko"
      ? patch.defaultLanguage
      : state.defaultLanguage;
  const nextDailyLimit =
    patch.dailyLimit !== undefined
      ? patch.dailyLimit !== null && patch.dailyLimit > 0
        ? Math.floor(patch.dailyLimit)
        : null
      : state.dailyLimit;

  return {
    ...state,
    childName: nextChildName,
    defaultLanguage: nextDefaultLanguage,
    dailyLimit: nextDailyLimit,
  };
}

export function changeParentPin(
  state: DeviceState,
  currentPin: string,
  newPin: string
): { ok: boolean; state: DeviceState; error?: string } {
  if (!verifyParentPin(state, currentPin)) {
    return {
      ok: false,
      state,
      error: "현재 비밀번호가 일치하지 않아요.",
    };
  }
  if (!isValidPin(newPin)) {
    return {
      ok: false,
      state,
      error: "새 비밀번호는 숫자 4자리로 입력해 주세요.",
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      parentPin: newPin,
    },
  };
}

export function verifyParentPin(state: DeviceState, candidate: string): boolean {
  return isValidPin(candidate) && state.parentPin === candidate;
}
