"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, RotateCcw, Tv } from "lucide-react";
import type {
  AgeTier,
  DeviceState,
  Episode,
  LocalMaterialRecord,
  MaterialItem,
  SeriesType,
  SharedMaterial,
} from "@/types/episode";
import type { NoticePopupConfig } from "@/types/notice";
import type { SyncMeta, SyncStatus } from "@/types/sync";
import {
  DEFAULT_PIN,
  changeParentPin,
  clearDeviceState,
  completeOnboarding,
  createDefaultDeviceState,
  incrementTodayWatch,
  loadDeviceState,
  resetTodayWatch,
  resetWatchedHistory,
  restoreAllHiddenEpisodes,
  saveDeviceState,
  skipOnboarding,
  toggleFavoriteEpisode,
  toggleHiddenEpisode,
  toggleWatchedEpisode,
  updateDeviceSettings,
  verifyParentPin,
} from "@/lib/device-storage";
import {
  clearAllLocalMaterials,
  deleteLocalMaterial,
  isIndexedDbSupported,
  listAllLocalMaterials,
  localRecordToMaterialItem,
  putLocalMaterialRecord,
  revokeMaterialObjectUrl,
  saveLocalMaterial,
} from "@/lib/materials-db";
import {
  applyLocalStateChangeToSnapshot,
  applyMaterialAddToSnapshot,
  applyMaterialDeleteToSnapshot,
  clearSyncLink,
  createDefaultSyncMeta,
  createSyncPayloadFromLocal,
  loadSyncMeta,
  saveSyncMeta,
  syncPayloadToDeviceState,
} from "@/lib/sync-merge";
import {
  createRemoteSyncGroup,
  deleteRemoteSyncGroup,
  fetchRemoteSyncGroupForInitialLink,
  syncWithServer,
} from "@/lib/sync-client";
import Header from "./Header";
import FilterBar from "./FilterBar";
import EpisodeCard from "./EpisodeCard";
import EpisodeListRow from "./EpisodeListRow";
import VideoPlayerModal from "./VideoPlayerModal";
import PinModal from "./PinModal";
import ParentSettingsModal, { type SettingsTab } from "./ParentSettingsModal";
import MaterialViewerModal from "./MaterialViewerModal";
import OnboardingModal from "./OnboardingModal";
import NoticePopupModal, {
  dismissNoticeForToday,
  isNoticeDismissedToday,
} from "./NoticePopupModal";

interface AppShellProps {
  episodes: Episode[];
  sharedMaterials: SharedMaterial[];
  noticePopup: NoticePopupConfig;
}

interface ToastState {
  id: number;
  message: string;
  undoEpisodeId?: string;
}

const NB_GROUP_ORDER = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "SP"];
const AB_GROUP_ORDER = ["L1", "L2", "L3", "L4", "L5"];

export default function AppShell({
  episodes,
  sharedMaterials,
  noticePopup,
}: AppShellProps) {
  const [state, setState] = useState<DeviceState>(() => createDefaultDeviceState());
  const [stateLoaded, setStateLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  const [syncCode, setSyncCode] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncMetaRef = useRef<SyncMeta>(createDefaultSyncMeta());
  const syncDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncInFlightRef = useRef(false);
  const lastAutoPullAtRef = useRef(0);
  const noticeEvaluatedRef = useRef(false);

  const [series, setSeries] = useState<SeriesType>("numberblocks");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [selectedAgeTier, setSelectedAgeTier] = useState<"all" | AgeTier>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [onlyMaterials, setOnlyMaterials] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyHidden, setOnlyHidden] = useState(false);

  const [parentMode, setParentMode] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinPurpose, setPinPurpose] = useState<"parent" | "hidden" | "upload">("parent");
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);

  const [activeQueue, setActiveQueue] = useState<Episode[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [focusMaterialsOnOpen, setFocusMaterialsOnOpen] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);

  const [localMaterials, setLocalMaterials] = useState<MaterialItem[]>([]);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  const [indexedDbSupported, setIndexedDbSupported] = useState(true);
  const localUrlsRef = useRef<Map<string, string>>(new Map());

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<DeviceState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const showToast = useCallback((message: string, undoEpisodeId?: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, undoEpisodeId });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, undoEpisodeId ? 6000 : 3000);
  }, []);

  const applyMaterialDiffsToLocal = useCallback(
    async (
      downloadedRecords: LocalMaterialRecord[],
      deletedIds: string[],
      replaceAll = false
    ) => {
      if (!isIndexedDbSupported()) return;

      if (replaceAll) {
        await clearAllLocalMaterials().catch(() => {});
        for (const url of localUrlsRef.current.values()) {
          revokeMaterialObjectUrl(url);
        }
        localUrlsRef.current.clear();
        const nextItems: MaterialItem[] = [];
        for (const rec of downloadedRecords) {
          await putLocalMaterialRecord(rec).catch(() => {});
          const item = localRecordToMaterialItem(rec);
          localUrlsRef.current.set(item.id, item.url);
          nextItems.push(item);
        }
        setLocalMaterials(nextItems);
        setPreviewMaterial((prev) => (prev?.source === "local" ? null : prev));
        return;
      }

      const deletedSet = new Set(deletedIds);
      for (const delId of deletedSet) {
        await deleteLocalMaterial(delId).catch(() => {});
        const existingUrl = localUrlsRef.current.get(delId);
        if (existingUrl) {
          revokeMaterialObjectUrl(existingUrl);
          localUrlsRef.current.delete(delId);
        }
      }

      const addedItems: MaterialItem[] = [];
      for (const rec of downloadedRecords) {
        await putLocalMaterialRecord(rec).catch(() => {});
        const existingUrl = localUrlsRef.current.get(rec.id);
        if (existingUrl) {
          revokeMaterialObjectUrl(existingUrl);
        }
        const item = localRecordToMaterialItem(rec);
        localUrlsRef.current.set(item.id, item.url);
        addedItems.push(item);
      }

      if (deletedSet.size > 0 || addedItems.length > 0) {
        const addedIds = new Set(addedItems.map((i) => i.id));
        setLocalMaterials((prev) => [
          ...addedItems,
          ...prev.filter((i) => !deletedSet.has(i.id) && !addedIds.has(i.id)),
        ]);
        setPreviewMaterial((prev) =>
          prev && deletedSet.has(prev.id) ? null : prev
        );
      }
    },
    []
  );

  const runSyncCycle = useCallback(
    async (preferPush: boolean): Promise<{ ok: boolean; error?: string }> => {
      const meta = syncMetaRef.current;
      if (!meta.syncCode) {
        return { ok: false, error: "동기화가 연결되어 있지 않아요." };
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return {
          ok: false,
          error: "오프라인 상태예요. 온라인 복귀 시 자동으로 동기화됩니다.",
        };
      }
      if (syncInFlightRef.current) {
        return { ok: true };
      }

      syncInFlightRef.current = true;
      setSyncStatus("syncing");
      setSyncError(null);

      try {
        const localRecords = isIndexedDbSupported()
          ? await listAllLocalMaterials().catch(() => [])
          : [];
        const localPayload =
          meta.snapshot ??
          createSyncPayloadFromLocal(meta.deviceId, stateRef.current, localRecords);

        const result = await syncWithServer({
          code: meta.syncCode,
          expectedRevision: meta.revision,
          localPayload,
          localRecords,
          preferPush,
        });

        const nextDeviceState = syncPayloadToDeviceState(result.payload);
        stateRef.current = nextDeviceState;
        setState(nextDeviceState);
        saveDeviceState(nextDeviceState);

        await applyMaterialDiffsToLocal(
          result.downloadedRecords,
          result.deletedMaterialIds,
          false
        );

        const nowIso = new Date().toISOString();
        const nextMeta: SyncMeta = {
          ...syncMetaRef.current,
          revision: result.revision,
          lastSyncedAt: nowIso,
          pendingPush: false,
          snapshot: result.payload,
        };
        syncMetaRef.current = nextMeta;
        saveSyncMeta(nextMeta);
        setLastSyncedAt(nowIso);
        setSyncStatus("synced");
        setSyncError(null);
        lastAutoPullAtRef.current = Date.now();
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "동기화 중 오류가 발생했어요.";
        const offline = typeof navigator !== "undefined" && !navigator.onLine;
        setSyncStatus(offline ? "offline" : "error");
        setSyncError(message);
        return { ok: false, error: message };
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [applyMaterialDiffsToLocal]
  );

  const scheduleDebouncedPush = useCallback(() => {
    if (!syncMetaRef.current.syncCode) return;
    if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
    syncDebounceRef.current = setTimeout(() => {
      void runSyncCycle(true);
    }, 1200);
  }, [runSyncCycle]);

  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (!alive) return;
      const loaded = loadDeviceState();
      setState(loaded.state);
      stateRef.current = loaded.state;
      if (loaded.storageError) {
        setStorageWarning(loaded.storageError);
      }

      const loadedSync = loadSyncMeta();
      syncMetaRef.current = loadedSync;
      setSyncCode(loadedSync.syncCode);
      setLastSyncedAt(loadedSync.lastSyncedAt);
      if (loadedSync.syncCode) {
        setSyncStatus(loadedSync.pendingPush ? "offline" : "synced");
      }

      if (
        loaded.state.onboardingCompleted &&
        noticePopup.enabled &&
        !noticePopup.requireParentMode &&
        !isNoticeDismissedToday(noticePopup.id)
      ) {
        noticeEvaluatedRef.current = true;
        setShowNoticeModal(true);
      }

      setStateLoaded(true);

      if (loadedSync.syncCode) {
        void runSyncCycle(loadedSync.pendingPush);
      }
    });
    return () => {
      alive = false;
    };
  }, [noticePopup, runSyncCycle]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (!syncMetaRef.current.syncCode) return;
      if (Date.now() - lastAutoPullAtRef.current < 5000) return;
      void runSyncCycle(syncMetaRef.current.pendingPush);
    };
    const handleOnline = () => {
      if (!syncMetaRef.current.syncCode) return;
      if (syncMetaRef.current.pendingPush) {
        void runSyncCycle(true);
      } else {
        void runSyncCycle(false);
      }
    };
    const handleOffline = () => {
      if (syncMetaRef.current.syncCode) {
        setSyncStatus("offline");
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
    };
  }, [runSyncCycle]);

  useEffect(() => {
    let alive = true;
    const urlsMap = localUrlsRef.current;

    if (!isIndexedDbSupported()) {
      queueMicrotask(() => {
        if (!alive) return;
        setIndexedDbSupported(false);
        setMaterialsError(
          "이 브라우저는 기기 내 학습자료 저장(IndexedDB)을 지원하지 않아요. 공용 자료 열람만 사용할 수 있어요."
        );
      });
      return () => {
        alive = false;
      };
    }

    (async () => {
      try {
        const records = await listAllLocalMaterials();
        const items = records.map(localRecordToMaterialItem);
        if (!alive) {
          for (const item of items) {
            revokeMaterialObjectUrl(item.url);
          }
          return;
        }
        urlsMap.clear();
        for (const item of items) {
          urlsMap.set(item.id, item.url);
        }
        setLocalMaterials(items);
        setMaterialsError(null);
      } catch (err) {
        if (!alive) return;
        setMaterialsError(
          err instanceof Error
            ? err.message
            : "기기에 저장된 학습자료를 불러오지 못했어요."
        );
      }
    })();

    return () => {
      alive = false;
      for (const url of urlsMap.values()) {
        revokeMaterialObjectUrl(url);
      }
      urlsMap.clear();
    };
  }, []);

  const commitState = useCallback(
    (
      updater: (prev: DeviceState) => DeviceState,
      syncOpts?: {
        didIncrementWatch?: boolean;
        didResetToday?: boolean;
        didResetHistory?: boolean;
      }
    ) => {
      const prev = stateRef.current;
      const next = updater(prev);
      stateRef.current = next;
      setState(next);
      const saved = saveDeviceState(next);
      if (!saved.ok && saved.error) {
        setStorageWarning(saved.error);
      } else if (saved.ok) {
        setStorageWarning(null);
      }

      if (syncMetaRef.current.syncCode) {
        const baseSnapshot =
          syncMetaRef.current.snapshot ??
          createSyncPayloadFromLocal(syncMetaRef.current.deviceId, prev, []);
        const nextSnapshot = applyLocalStateChangeToSnapshot(
          baseSnapshot,
          syncMetaRef.current.deviceId,
          prev,
          next,
          Date.now(),
          syncOpts
        );
        const nextMeta: SyncMeta = {
          ...syncMetaRef.current,
          pendingPush: true,
          snapshot: nextSnapshot,
        };
        syncMetaRef.current = nextMeta;
        saveSyncMeta(nextMeta);
        scheduleDebouncedPush();
      }

      return next;
    },
    [scheduleDebouncedPush]
  );

  const materialsByEpisode = useMemo(() => {
    const map: Record<string, MaterialItem[]> = {};
    for (const item of sharedMaterials) {
      if (!map[item.episodeId]) map[item.episodeId] = [];
      map[item.episodeId].push(item);
    }
    for (const item of localMaterials) {
      if (!map[item.episodeId]) map[item.episodeId] = [];
      map[item.episodeId].push(item);
    }
    return map;
  }, [sharedMaterials, localMaterials]);

  const materialCountsByEpisode = useMemo(() => {
    const map: Record<string, { shared: number; local: number; total: number }> = {};
    for (const item of sharedMaterials) {
      if (!map[item.episodeId]) {
        map[item.episodeId] = { shared: 0, local: 0, total: 0 };
      }
      map[item.episodeId].shared += 1;
      map[item.episodeId].total += 1;
    }
    for (const item of localMaterials) {
      if (!map[item.episodeId]) {
        map[item.episodeId] = { shared: 0, local: 0, total: 0 };
      }
      map[item.episodeId].local += 1;
      map[item.episodeId].total += 1;
    }
    return map;
  }, [sharedMaterials, localMaterials]);

  const hiddenSet = useMemo(() => new Set(state.hiddenIds), [state.hiddenIds]);
  const watchedSet = useMemo(() => new Set(state.watchedIds), [state.watchedIds]);
  const favoriteSet = useMemo(() => new Set(state.favoriteIds), [state.favoriteIds]);

  const preparingCount = useMemo(
    () => episodes.filter((e) => !e.hasVideo).length,
    [episodes]
  );

  const nbTotal = useMemo(
    () =>
      episodes.filter(
        (e) =>
          e.series === "numberblocks" && (parentMode || (!hiddenSet.has(e.id) && e.hasVideo))
      ).length,
    [episodes, parentMode, hiddenSet]
  );

  const abTotal = useMemo(
    () =>
      episodes.filter(
        (e) =>
          e.series === "alphablocks" && (parentMode || (!hiddenSet.has(e.id) && e.hasVideo))
      ).length,
    [episodes, parentMode, hiddenSet]
  );

  const seriesEpisodes = useMemo(
    () => episodes.filter((e) => e.series === series),
    [episodes, series]
  );

  const visibleInSeries = useMemo(
    () => seriesEpisodes.filter((e) => parentMode || (!hiddenSet.has(e.id) && e.hasVideo)),
    [seriesEpisodes, parentMode, hiddenSet]
  );

  const groups = series === "numberblocks" ? NB_GROUP_ORDER : AB_GROUP_ORDER;

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of groups) counts[g] = 0;
    for (const ep of visibleInSeries) {
      counts[ep.group] = (counts[ep.group] || 0) + 1;
    }
    return counts;
  }, [groups, visibleInSeries]);

  const hiddenCountInSeries = useMemo(
    () => seriesEpisodes.filter((e) => hiddenSet.has(e.id)).length,
    [seriesEpisodes, hiddenSet]
  );

  const watchedCountInSeries = useMemo(
    () => visibleInSeries.filter((e) => watchedSet.has(e.id)).length,
    [visibleInSeries, watchedSet]
  );

  const materialsCountInSeries = useMemo(
    () =>
      visibleInSeries.filter((e) => (materialsByEpisode[e.id]?.length || 0) > 0).length,
    [visibleInSeries, materialsByEpisode]
  );

  const favoritesCountInSeries = useMemo(
    () => visibleInSeries.filter((e) => favoriteSet.has(e.id)).length,
    [visibleInSeries, favoriteSet]
  );

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleInSeries.filter((ep) => {
      if (selectedGroup !== "all" && ep.group !== selectedGroup) return false;
      if (selectedAgeTier !== "all" && !ep.ageTiers.includes(selectedAgeTier)) return false;
      if (onlyMaterials && (materialsByEpisode[ep.id]?.length || 0) === 0) return false;
      if (onlyFavorites && !favoriteSet.has(ep.id)) return false;
      if (parentMode && onlyHidden && !hiddenSet.has(ep.id)) return false;
      if (q) {
        const haystack = [
          ep.titleKo || "",
          ep.titleEn,
          ep.topic,
          ep.summary,
          ep.episodeCode,
          ep.recommendLabel,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    visibleInSeries,
    selectedGroup,
    selectedAgeTier,
    onlyMaterials,
    onlyFavorites,
    parentMode,
    onlyHidden,
    searchQuery,
    materialsByEpisode,
    favoriteSet,
    hiddenSet,
  ]);

  const playableFilteredEpisodes = useMemo(
    () => filteredEpisodes.filter((e) => e.hasVideo),
    [filteredEpisodes]
  );

  const handleSelectSeries = (next: SeriesType) => {
    setSeries(next);
    setSelectedGroup("all");
    setSelectedAgeTier("all");
    setOnlyHidden(false);
  };

  const maybeOpenNoticeAfterOnboarding = useCallback(() => {
    if (noticeEvaluatedRef.current) return;
    if (
      noticePopup.enabled &&
      !noticePopup.requireParentMode &&
      !isNoticeDismissedToday(noticePopup.id)
    ) {
      noticeEvaluatedRef.current = true;
      setShowNoticeModal(true);
    }
  }, [noticePopup]);

  const handleCompleteOnboarding = useCallback(
    (childName: string, parentPin: string) => {
      const next = commitState((prev) => completeOnboarding(prev, childName, parentPin));
      showToast(`${next.childName}의 NUMAL TV 설정이 완료됐어요!`);
      maybeOpenNoticeAfterOnboarding();
    },
    [commitState, showToast, maybeOpenNoticeAfterOnboarding]
  );

  const handleSkipOnboarding = useCallback(() => {
    commitState((prev) => skipOnboarding(prev));
    showToast("기본 설정(우리 아이 · PIN 0000)으로 시작했어요.");
    maybeOpenNoticeAfterOnboarding();
  }, [commitState, showToast, maybeOpenNoticeAfterOnboarding]);

  const handleToggleHide = useCallback(
    (ep: Episode, advanceInPlayer = false) => {
      const currentlyHidden = hiddenSet.has(ep.id);
      const nextHidden = !currentlyHidden;
      commitState((prev) => toggleHiddenEpisode(prev, ep.id, nextHidden));

      const label = ep.titleKo || ep.titleEn;
      if (nextHidden) {
        showToast(`'${label}' 영상을 가렸어요.`, ep.id);
        if (advanceInPlayer && activeIndex >= 0) {
          const nextQueue = activeQueue.filter((q) => q.id !== ep.id);
          if (nextQueue.length === 0) {
            setActiveQueue([]);
            setActiveIndex(-1);
          } else {
            const nextIdx = Math.min(activeIndex, nextQueue.length - 1);
            setActiveQueue(nextQueue);
            setActiveIndex(nextIdx);
          }
        }
      } else {
        showToast(`'${label}' 영상을 다시 보이게 했어요.`);
      }
    },
    [hiddenSet, commitState, showToast, activeIndex, activeQueue]
  );

  const handleUndoHide = useCallback(
    (episodeId: string) => {
      commitState((prev) => toggleHiddenEpisode(prev, episodeId, false));
      showToast("가림 처리를 되돌렸어요.");
    },
    [commitState, showToast]
  );

  const handleToggleWatched = useCallback(
    (ep: Episode) => {
      commitState((prev) => toggleWatchedEpisode(prev, ep.id));
    },
    [commitState]
  );

  const handleToggleFavorite = useCallback(
    (ep: Episode) => {
      commitState((prev) => toggleFavoriteEpisode(prev, ep.id));
    },
    [commitState]
  );

  const handleChangeDefaultLanguage = useCallback(
    (lang: "ko" | "en") => {
      commitState((prev) => updateDeviceSettings(prev, { defaultLanguage: lang }));
      showToast(lang === "ko" ? "기본 언어를 한국어로 바꿨어요." : "기본 언어를 영어로 바꿨어요.");
    },
    [commitState, showToast]
  );

  const handleUpdateChildName = useCallback(
    (name: string) => {
      commitState((prev) => updateDeviceSettings(prev, { childName: name }));
      showToast(`아이 이름을 '${name}'(으)로 바꿨어요.`);
    },
    [commitState, showToast]
  );

  const handleChangeDailyLimit = useCallback(
    (limit: number | null) => {
      commitState((prev) => updateDeviceSettings(prev, { dailyLimit: limit }));
      showToast(limit ? `하루 ${limit}편 제한을 설정했어요.` : "시청 제한을 해제했어요.");
    },
    [commitState, showToast]
  );

  const handleResetTodayCount = useCallback(() => {
    commitState((prev) => resetTodayWatch(prev), { didResetToday: true });
    showToast("오늘 시청 횟수를 0편으로 초기화했어요.");
  }, [commitState, showToast]);

  const handleChangePin = useCallback(
    (currentPin: string, newPin: string): { ok: boolean; error?: string } => {
      const result = changeParentPin(stateRef.current, currentPin, newPin);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      commitState(() => result.state);
      showToast("부모 설정 비밀번호가 변경되었어요.");
      return { ok: true };
    },
    [commitState, showToast]
  );

  const handleResetHistory = useCallback(() => {
    commitState((prev) => resetWatchedHistory(prev), { didResetHistory: true });
    showToast("시청 기록을 초기화했어요.");
  }, [commitState, showToast]);

  const handleRestoreHidden = useCallback(
    (episodeId: string) => {
      const ep = episodes.find((item) => item.id === episodeId);
      commitState((prev) => toggleHiddenEpisode(prev, episodeId, false));
      const label = ep ? ep.titleKo || ep.titleEn : "에피소드";
      showToast(`'${label}' 영상을 다시 보이게 했어요.`);
    },
    [commitState, episodes, showToast]
  );

  const handleRestoreAllHidden = useCallback(() => {
    commitState((prev) => restoreAllHiddenEpisodes(prev));
    showToast("가림 처리된 모든 영상을 다시 보이게 했어요.");
  }, [commitState, showToast]);

  const handleUploadMaterial = useCallback(
    async (
      episodeId: string,
      file: File,
      title?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const record = await saveLocalMaterial({ episodeId, file, title });
        const item = localRecordToMaterialItem(record);
        localUrlsRef.current.set(item.id, item.url);
        setLocalMaterials((prev) => [item, ...prev]);
        setMaterialsError(null);
        showToast(`'${item.title}' 학습자료를 이 기기에 추가했어요.`);

        if (syncMetaRef.current.syncCode) {
          const baseSnapshot =
            syncMetaRef.current.snapshot ??
            createSyncPayloadFromLocal(syncMetaRef.current.deviceId, stateRef.current, []);
          const nextSnapshot = applyMaterialAddToSnapshot(baseSnapshot, record);
          const nextMeta: SyncMeta = {
            ...syncMetaRef.current,
            pendingPush: true,
            snapshot: nextSnapshot,
          };
          syncMetaRef.current = nextMeta;
          saveSyncMeta(nextMeta);
          scheduleDebouncedPush();
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "학습자료 업로드 중 오류가 발생했어요.",
        };
      }
    },
    [showToast, scheduleDebouncedPush]
  );

  const handleDeleteMaterial = useCallback(
    async (material: MaterialItem): Promise<{ ok: boolean; error?: string }> => {
      if (material.source !== "local") {
        return { ok: false, error: "공용 학습자료는 삭제할 수 없어요." };
      }
      try {
        await deleteLocalMaterial(material.id);
        const existingUrl = localUrlsRef.current.get(material.id);
        if (existingUrl) {
          revokeMaterialObjectUrl(existingUrl);
          localUrlsRef.current.delete(material.id);
        }
        setLocalMaterials((prev) => prev.filter((item) => item.id !== material.id));
        setPreviewMaterial((prev) => (prev?.id === material.id ? null : prev));
        showToast(`'${material.title}' 개인 학습자료를 삭제했어요.`);

        if (syncMetaRef.current.syncCode) {
          const baseSnapshot =
            syncMetaRef.current.snapshot ??
            createSyncPayloadFromLocal(syncMetaRef.current.deviceId, stateRef.current, []);
          const nextSnapshot = applyMaterialDeleteToSnapshot(baseSnapshot, material.id);
          const nextMeta: SyncMeta = {
            ...syncMetaRef.current,
            pendingPush: true,
            snapshot: nextSnapshot,
          };
          syncMetaRef.current = nextMeta;
          saveSyncMeta(nextMeta);
          scheduleDebouncedPush();
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "개인 학습자료 삭제 중 오류가 발생했어요.",
        };
      }
    },
    [showToast, scheduleDebouncedPush]
  );

  const handleCreateSyncCode = useCallback(async (): Promise<{
    ok: boolean;
    code?: string;
    error?: string;
  }> => {
    setSyncStatus("syncing");
    setSyncError(null);
    try {
      const localRecords = isIndexedDbSupported()
        ? await listAllLocalMaterials().catch(() => [])
        : [];
      const initialPayload = createSyncPayloadFromLocal(
        syncMetaRef.current.deviceId,
        stateRef.current,
        localRecords
      );
      const created = await createRemoteSyncGroup(initialPayload, localRecords);
      const nowIso = new Date().toISOString();
      const nextMeta: SyncMeta = {
        ...syncMetaRef.current,
        syncCode: created.code,
        revision: created.revision,
        lastSyncedAt: nowIso,
        pendingPush: false,
        snapshot: created.payload,
      };
      syncMetaRef.current = nextMeta;
      saveSyncMeta(nextMeta);
      setSyncCode(created.code);
      setLastSyncedAt(nowIso);
      setSyncStatus("synced");
      showToast(`동기화 코드 ${created.code}가 발급되었어요!`);
      return { ok: true, code: created.code };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "동기화 코드를 만들지 못했어요.";
      setSyncStatus("error");
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  }, [showToast]);

  const handleLinkSyncCode = useCallback(
    async (code: string): Promise<{ ok: boolean; error?: string }> => {
      setSyncStatus("syncing");
      setSyncError(null);
      try {
        const fetched = await fetchRemoteSyncGroupForInitialLink(code);
        const nextDeviceState = syncPayloadToDeviceState(fetched.payload);
        stateRef.current = nextDeviceState;
        setState(nextDeviceState);
        saveDeviceState(nextDeviceState);

        await applyMaterialDiffsToLocal(fetched.downloadedRecords, [], true);

        const nowIso = new Date().toISOString();
        const nextMeta: SyncMeta = {
          ...syncMetaRef.current,
          syncCode: code,
          revision: fetched.revision,
          lastSyncedAt: nowIso,
          pendingPush: false,
          snapshot: fetched.payload,
        };
        syncMetaRef.current = nextMeta;
        saveSyncMeta(nextMeta);
        setSyncCode(code);
        setLastSyncedAt(nowIso);
        setSyncStatus("synced");
        showToast("기준 기기의 설정과 학습자료로 동기화했어요!");
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "동기화 연결에 실패했어요.";
        setSyncStatus("error");
        setSyncError(msg);
        return { ok: false, error: msg };
      }
    },
    [applyMaterialDiffsToLocal, showToast]
  );

  const handleDisconnectSync = useCallback(() => {
    if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
    const cleared = clearSyncLink(syncMetaRef.current);
    syncMetaRef.current = cleared;
    setSyncCode(null);
    setLastSyncedAt(null);
    setSyncStatus("idle");
    setSyncError(null);
    showToast("이 기기의 동기화 연결을 해제했어요.");
  }, [showToast]);

  const handleDeleteSyncGroup = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const activeCode = syncMetaRef.current.syncCode;
    if (!activeCode) return { ok: false, error: "연결된 동기화 코드가 없어요." };
    setSyncStatus("syncing");
    try {
      await deleteRemoteSyncGroup(activeCode);
      if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
      const cleared = clearSyncLink(syncMetaRef.current);
      syncMetaRef.current = cleared;
      setSyncCode(null);
      setLastSyncedAt(null);
      setSyncStatus("idle");
      setSyncError(null);
      showToast("동기화 그룹 데이터를 서버에서 완전히 삭제했어요.");
      return { ok: true };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "동기화 그룹 삭제에 실패했어요.";
      setSyncStatus("error");
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  }, [showToast]);

  const handleResetAllDeviceData = useCallback(() => {
    if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
    const clearedSync = clearSyncLink(syncMetaRef.current);
    syncMetaRef.current = clearedSync;
    setSyncCode(null);
    setLastSyncedAt(null);
    setSyncStatus("idle");
    setSyncError(null);
    const cleared = clearDeviceState();
    clearAllLocalMaterials().catch(() => {});
    for (const url of localUrlsRef.current.values()) {
      revokeMaterialObjectUrl(url);
    }
    localUrlsRef.current.clear();
    setLocalMaterials([]);
    setPreviewMaterial(null);
    stateRef.current = cleared.state;
    setState(cleared.state);
    setParentMode(false);
    setOnlyHidden(false);
    setSettingsTab(null);
    setActiveQueue([]);
    setActiveIndex(-1);
    setShowPinModal(false);
    if (cleared.error) {
      setStorageWarning(cleared.error);
    } else {
      setStorageWarning(null);
    }
    showToast("이 기기의 모든 설정과 개인 학습자료를 초기화했어요.");
  }, [showToast]);

  const openPlayerWithQueue = useCallback(
    (queue: Episode[], startIndex: number, focusMaterials = false, countWatch = true) => {
      if (queue.length === 0 || startIndex < 0) return;
      setActiveQueue(queue);
      setActiveIndex(startIndex);
      setFocusMaterialsOnOpen(focusMaterials);
      if (countWatch && queue[startIndex]?.hasVideo) {
        commitState((prev) => incrementTodayWatch(prev), { didIncrementWatch: true });
      }
    },
    [commitState]
  );

  const handlePlayEpisode = useCallback(
    (ep: Episode) => {
      if (!ep.hasVideo) {
        openPlayerWithQueue([ep], 0, false, false);
        return;
      }
      const idx = playableFilteredEpisodes.findIndex((e) => e.id === ep.id);
      if (idx >= 0) {
        openPlayerWithQueue(playableFilteredEpisodes, idx, false, true);
      } else {
        openPlayerWithQueue([ep], 0, false, true);
      }
    },
    [playableFilteredEpisodes, openPlayerWithQueue]
  );

  const handleOpenMaterials = useCallback(
    (ep: Episode) => {
      if (!ep.hasVideo) {
        openPlayerWithQueue([ep], 0, true, false);
        return;
      }
      const idx = playableFilteredEpisodes.findIndex((e) => e.id === ep.id);
      setActiveQueue(idx >= 0 ? playableFilteredEpisodes : [ep]);
      setActiveIndex(idx >= 0 ? idx : 0);
      setFocusMaterialsOnOpen(true);
    },
    [playableFilteredEpisodes, openPlayerWithQueue]
  );

  const handlePlayAll = () => {
    if (playableFilteredEpisodes.length === 0) return;
    openPlayerWithQueue(playableFilteredEpisodes, 0, false, true);
  };

  const handlePlayShuffle = () => {
    if (playableFilteredEpisodes.length === 0) return;
    const shuffled = [...playableFilteredEpisodes];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    openPlayerWithQueue(shuffled, 0, false, true);
  };

  const handleResetFilters = () => {
    setSelectedGroup("all");
    setSelectedAgeTier("all");
    setSearchQuery("");
    setOnlyMaterials(false);
    setOnlyFavorites(false);
    setOnlyHidden(false);
  };

  const handlePinSuccess = () => {
    setParentMode(true);
    setShowPinModal(false);
    if (pinPurpose === "hidden") {
      setSettingsTab("hidden");
    } else if (pinPurpose === "upload") {
      showToast("부모 설정 모드가 열렸어요.");
    } else {
      showToast("부모 설정 모드가 켜졌어요. 가린 영상과 준비 중 영상이 함께 표시됩니다.");
    }
  };

  const activeEpisode =
    activeIndex >= 0 && activeIndex < activeQueue.length
      ? activeQueue[activeIndex]
      : null;

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-20">
      <Header
        childName={state.childName}
        series={series}
        onSelectSeries={handleSelectSeries}
        nbCount={nbTotal}
        abCount={abTotal}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        parentMode={parentMode}
        hiddenCount={state.hiddenIds.length}
        preparingCount={preparingCount}
        onOpenPin={() => {
          setPinPurpose("parent");
          setShowPinModal(true);
        }}
        onOpenSettings={() => setSettingsTab("general")}
        onExitParentMode={() => {
          setParentMode(false);
          setOnlyHidden(false);
          showToast("아이 모드로 전환했어요.");
        }}
      />

      {storageWarning && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-2 text-xs font-bold text-amber-900 sm:px-6 lg:px-8">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{storageWarning}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <FilterBar
          series={series}
          groups={groups}
          groupCounts={groupCounts}
          totalSeriesVisible={visibleInSeries.length}
          selectedGroup={selectedGroup}
          onSelectGroup={setSelectedGroup}
          selectedAgeTier={selectedAgeTier}
          onSelectAgeTier={setSelectedAgeTier}
          onlyMaterials={onlyMaterials}
          onToggleOnlyMaterials={() => setOnlyMaterials((v) => !v)}
          onlyFavorites={onlyFavorites}
          onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
          onlyHidden={onlyHidden}
          onToggleOnlyHidden={() => setOnlyHidden((v) => !v)}
          parentMode={parentMode}
          hiddenCountInSeries={hiddenCountInSeries}
          materialsCountInSeries={materialsCountInSeries}
          favoritesCountInSeries={favoritesCountInSeries}
          defaultLanguage={state.defaultLanguage}
          onChangeDefaultLanguage={handleChangeDefaultLanguage}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          filteredCount={playableFilteredEpisodes.length}
          watchedCount={watchedCountInSeries}
          dailyLimit={state.dailyLimit}
          todayWatchCount={state.todayWatchLog.count}
          onPlayAll={handlePlayAll}
          onPlayShuffle={handlePlayShuffle}
          onOpenHiddenManager={() => {
            if (parentMode) {
              setSettingsTab("hidden");
            } else {
              setPinPurpose("hidden");
              setShowPinModal(true);
            }
          }}
        />

        {/* Result summary line */}
        <div className="mb-3 mt-1 flex items-center justify-between text-xs font-semibold text-[#8A7B6F]">
          <span>
            표시 중: <strong className="text-[#1F1915]">{filteredEpisodes.length}편</strong>
            {!stateLoaded && " · 이 기기 설정 불러오는 중..."}
          </span>
          {(selectedGroup !== "all" ||
            selectedAgeTier !== "all" ||
            searchQuery ||
            onlyMaterials ||
            onlyFavorites ||
            onlyHidden) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="pressable flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#F9572B] hover:bg-[#EFE9E0]"
            >
              <RotateCcw className="h-3 w-3" />
              필터 초기화
            </button>
          )}
        </div>

        {/* Episode Grid / List */}
        {filteredEpisodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD6C9] bg-white/70 px-6 py-16 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE9E0] text-[#F9572B]">
              <Tv className="h-7 w-7" />
            </div>
            <h2 className="text-base font-extrabold text-[#1F1915]">
              조건에 맞는 에피소드가 없어요
            </h2>
            <p className="mt-1 text-sm text-[#8A7B6F]">
              검색어나 연령·필터 조건을 바꾸거나 초기화해 보세요.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="pressable mt-4 rounded-xl bg-[#F9572B] px-5 py-2 text-sm font-extrabold text-white shadow-xs hover:bg-[#E4491F]"
            >
              전체 에피소드 보기
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
            {filteredEpisodes.map((ep) => {
              const counts = materialCountsByEpisode[ep.id] || {
                shared: 0,
                local: 0,
                total: 0,
              };
              return (
                <EpisodeCard
                  key={ep.id}
                  episode={ep}
                  isHidden={hiddenSet.has(ep.id)}
                  isWatched={watchedSet.has(ep.id)}
                  isFavorite={favoriteSet.has(ep.id)}
                  materialCount={counts.total}
                  sharedMaterialCount={counts.shared}
                  localMaterialCount={counts.local}
                  parentMode={parentMode}
                  onPlay={handlePlayEpisode}
                  onToggleHide={(target) => handleToggleHide(target)}
                  onToggleWatched={handleToggleWatched}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenMaterials={handleOpenMaterials}
                />
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredEpisodes.map((ep) => {
              const counts = materialCountsByEpisode[ep.id] || {
                shared: 0,
                local: 0,
                total: 0,
              };
              return (
                <EpisodeListRow
                  key={ep.id}
                  episode={ep}
                  isHidden={hiddenSet.has(ep.id)}
                  isWatched={watchedSet.has(ep.id)}
                  isFavorite={favoriteSet.has(ep.id)}
                  materialCount={counts.total}
                  sharedMaterialCount={counts.shared}
                  localMaterialCount={counts.local}
                  parentMode={parentMode}
                  onPlay={handlePlayEpisode}
                  onToggleHide={(target) => handleToggleHide(target)}
                  onToggleWatched={handleToggleWatched}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenMaterials={handleOpenMaterials}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* First-run Onboarding Modal */}
      {stateLoaded && !state.onboardingCompleted && (
        <OnboardingModal
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
        />
      )}

      {/* Welcome / Notice Popup Modal (only after onboarding is completed) */}
      {stateLoaded &&
        state.onboardingCompleted &&
        showNoticeModal &&
        noticePopup.enabled &&
        (!noticePopup.requireParentMode || parentMode) && (
          <NoticePopupModal
            config={noticePopup}
            onDismissToday={() => {
              dismissNoticeForToday(noticePopup.id);
              setShowNoticeModal(false);
            }}
            onClose={() => setShowNoticeModal(false)}
          />
        )}

      {/* Video Player Modal */}
      {activeEpisode && (
        <VideoPlayerModal
          key={activeEpisode.id}
          episode={activeEpisode}
          queue={activeQueue}
          currentIndex={activeIndex}
          defaultLanguage={state.defaultLanguage}
          isHidden={hiddenSet.has(activeEpisode.id)}
          isWatched={watchedSet.has(activeEpisode.id)}
          isFavorite={favoriteSet.has(activeEpisode.id)}
          materials={materialsByEpisode[activeEpisode.id] || []}
          parentMode={parentMode}
          indexedDbSupported={indexedDbSupported}
          dailyLimit={state.dailyLimit}
          todayWatchCount={state.todayWatchLog.count}
          focusMaterialsOnOpen={focusMaterialsOnOpen}
          onSelectIndex={(idx) => {
            setFocusMaterialsOnOpen(false);
            setActiveIndex(idx);
            if (activeQueue[idx]?.hasVideo) {
              commitState((prev) => incrementTodayWatch(prev), {
                didIncrementWatch: true,
              });
            }
          }}
          onToggleHide={handleToggleHide}
          onToggleWatched={handleToggleWatched}
          onToggleFavorite={handleToggleFavorite}
          onPreviewMaterial={setPreviewMaterial}
          onUploadMaterial={handleUploadMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onRequestParentMode={() => {
            setPinPurpose("upload");
            setShowPinModal(true);
          }}
          onResetTodayCount={handleResetTodayCount}
          onClose={() => {
            setActiveQueue([]);
            setActiveIndex(-1);
            setFocusMaterialsOnOpen(false);
          }}
        />
      )}

      {/* PIN Modal */}
      {showPinModal && (
        <PinModal
          isDefaultPin={state.parentPin === DEFAULT_PIN}
          onVerifyPin={(candidate) => verifyParentPin(stateRef.current, candidate)}
          onResetDevice={handleResetAllDeviceData}
          onSuccess={handlePinSuccess}
          onClose={() => setShowPinModal(false)}
        />
      )}

      {/* Parent Settings Modal */}
      {settingsTab && parentMode && (
        <ParentSettingsModal
          initialTab={settingsTab}
          episodes={episodes}
          state={state}
          materialsByEpisode={materialsByEpisode}
          indexedDbSupported={indexedDbSupported}
          materialsError={materialsError}
          syncCode={syncCode}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          syncError={syncError}
          onUpdateChildName={handleUpdateChildName}
          onChangeDefaultLanguage={handleChangeDefaultLanguage}
          onChangeDailyLimit={handleChangeDailyLimit}
          onResetTodayCount={handleResetTodayCount}
          onChangePin={handleChangePin}
          onResetHistory={handleResetHistory}
          onResetAllDeviceData={handleResetAllDeviceData}
          onRestoreHidden={handleRestoreHidden}
          onRestoreAllHidden={handleRestoreAllHidden}
          onPreviewMaterial={setPreviewMaterial}
          onUploadMaterial={handleUploadMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onCreateSyncCode={handleCreateSyncCode}
          onLinkSyncCode={handleLinkSyncCode}
          onSyncNow={() => runSyncCycle(false)}
          onDisconnectSync={handleDisconnectSync}
          onDeleteSyncGroup={handleDeleteSyncGroup}
          onClose={() => setSettingsTab(null)}
        />
      )}

      {/* Material Viewer Modal */}
      {previewMaterial && (
        <MaterialViewerModal
          material={previewMaterial}
          canDelete={parentMode && previewMaterial.source === "local"}
          onDelete={handleDeleteMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}

      {/* Toast Notification with Undo */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-none fixed inset-x-0 bottom-6 z-[80] flex justify-center px-4"
        >
          <div className="animate-toast-in pointer-events-auto flex max-w-full items-center gap-3 rounded-full bg-[#2D221A] px-4 py-2.5 text-sm font-bold text-white shadow-xl">
            <span className="truncate">{toast.message}</span>
            {toast.undoEpisodeId && (
              <button
                type="button"
                onClick={() => handleUndoHide(toast.undoEpisodeId!)}
                className="shrink-0 whitespace-nowrap rounded-full bg-orange-400 px-3 py-1 text-xs font-extrabold text-[#2D221A] hover:bg-orange-300"
              >
                되돌리기
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
