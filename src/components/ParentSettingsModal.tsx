"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Paperclip,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import type { DeviceState, Episode, MaterialItem, SeriesType } from "@/types/episode";
import {
  DEFAULT_PIN,
  MAX_CHILD_NAME_LENGTH,
  isValidPin,
  normalizeChildName,
} from "@/lib/device-storage";
import {
  MATERIAL_ACCEPT_ATTR,
  MAX_MATERIAL_TITLE_LENGTH,
  validateMaterialFile,
} from "@/lib/materials-db";
import { formatBytes } from "./MaterialViewerModal";

export type SettingsTab = "general" | "hidden" | "materials";

interface ParentSettingsModalProps {
  initialTab: SettingsTab;
  episodes: Episode[];
  state: DeviceState;
  materialsByEpisode: Record<string, MaterialItem[]>;
  indexedDbSupported: boolean;
  materialsError: string | null;
  onUpdateChildName: (name: string) => void;
  onChangeDefaultLanguage: (lang: "ko" | "en") => void;
  onChangeDailyLimit: (limit: number | null) => void;
  onResetTodayCount: () => void;
  onChangePin: (
    currentPin: string,
    newPin: string
  ) => { ok: boolean; error?: string };
  onResetHistory: () => void;
  onResetAllDeviceData: () => void;
  onRestoreHidden: (episodeId: string) => void;
  onRestoreAllHidden: () => void;
  onPreviewMaterial: (m: MaterialItem) => void;
  onUploadMaterial: (
    episodeId: string,
    file: File,
    title?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMaterial: (
    material: MaterialItem
  ) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

export default function ParentSettingsModal({
  initialTab,
  episodes,
  state,
  materialsByEpisode,
  indexedDbSupported,
  materialsError,
  onUpdateChildName,
  onChangeDefaultLanguage,
  onChangeDailyLimit,
  onResetTodayCount,
  onChangePin,
  onResetHistory,
  onResetAllDeviceData,
  onRestoreHidden,
  onRestoreAllHidden,
  onPreviewMaterial,
  onUploadMaterial,
  onDeleteMaterial,
  onClose,
}: ParentSettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [childNameInput, setChildNameInput] = useState(state.childName);
  const [nameMessage, setNameMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinMessage, setPinMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [materialFilter, setMaterialFilter] = useState<"all" | "shared" | "local">("all");
  const [uploadSeries, setUploadSeries] = useState<SeriesType>("numberblocks");
  const [episodeSearch, setEpisodeSearch] = useState("");
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    episodes[0]?.id ?? ""
  );
  const [uploadTitle, setUploadTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDefaultPin = state.parentPin === DEFAULT_PIN;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const episodeMap = useMemo(() => {
    const m = new Map<string, Episode>();
    for (const ep of episodes) m.set(ep.id, ep);
    return m;
  }, [episodes]);

  const hiddenEpisodes = useMemo(
    () =>
      state.hiddenIds
        .map((id) => episodeMap.get(id))
        .filter((e): e is Episode => Boolean(e)),
    [state.hiddenIds, episodeMap]
  );

  const uploadEpisodeOptions = useMemo(() => {
    const q = episodeSearch.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (ep.series !== uploadSeries) return false;
      if (!q) return true;
      const haystack = `${ep.group} ${ep.episodeNum}화 ${ep.episodeCode} ${ep.titleKo || ""} ${ep.titleEn} ${ep.topic}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [episodes, uploadSeries, episodeSearch]);

  const effectiveEpisodeId = useMemo(() => {
    if (uploadEpisodeOptions.some((ep) => ep.id === selectedEpisodeId)) {
      return selectedEpisodeId;
    }
    return uploadEpisodeOptions[0]?.id ?? "";
  }, [uploadEpisodeOptions, selectedEpisodeId]);

  const materialCounts = useMemo(() => {
    let shared = 0;
    let local = 0;
    for (const list of Object.values(materialsByEpisode)) {
      for (const item of list) {
        if (item.source === "shared") shared += 1;
        else local += 1;
      }
    }
    return { shared, local, total: shared + local };
  }, [materialsByEpisode]);

  const episodesWithMaterials = useMemo(() => {
    return Object.entries(materialsByEpisode)
      .map(([epId, list]) => {
        const filtered =
          materialFilter === "all"
            ? list
            : list.filter((item) => item.source === materialFilter);
        return {
          episode: episodeMap.get(epId),
          epId,
          list: filtered,
        };
      })
      .filter(({ list }) => list.length > 0);
  }, [materialsByEpisode, materialFilter, episodeMap]);

  const totalMaterialsCount = materialCounts.total;

  const handleSaveChildName = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeChildName(childNameInput);
    if (!normalized) {
      setNameMessage({ type: "err", text: "아이 이름을 입력해 주세요." });
      return;
    }
    onUpdateChildName(normalized);
    setChildNameInput(normalized);
    setNameMessage({ type: "ok", text: `헤더 이름이 '${normalized}의 넘알 TV'로 변경되었어요.` });
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinMessage(null);
    if (!isValidPin(newPin)) {
      setPinMessage({ type: "err", text: "새 비밀번호는 숫자 4자리로 입력해 주세요." });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMessage({ type: "err", text: "새 비밀번호 확인이 일치하지 않습니다." });
      return;
    }
    const result = onChangePin(currentPin, newPin);
    if (!result.ok) {
      setPinMessage({ type: "err", text: result.error || "비밀번호 변경에 실패했습니다." });
      return;
    }
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPinMessage({ type: "ok", text: "부모 설정 비밀번호가 변경되었어요." });
  };

  const handleFullReset = () => {
    const confirmed = window.confirm(
      "이 기기의 모든 데이터(아이 이름, PIN, 가린 영상, 시청 기록, 즐겨찾기, 개인 학습자료)를 초기화하고 온보딩 화면으로 돌아갈까요?"
    );
    if (confirmed) {
      onResetAllDeviceData();
      onClose();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setUploadMessage(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validation = validateMaterialFile(file);
    if (!validation.ok) {
      setSelectedFile(null);
      setUploadMessage({ type: "err", text: validation.error });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveEpisodeId) {
      setUploadMessage({
        type: "err",
        text: "자료를 연결할 에피소드를 선택해 주세요.",
      });
      return;
    }
    if (!selectedFile) {
      setUploadMessage({
        type: "err",
        text: "업로드할 PDF 또는 이미지 파일을 선택해 주세요.",
      });
      return;
    }

    setUploading(true);
    setUploadMessage(null);
    const result = await onUploadMaterial(
      effectiveEpisodeId,
      selectedFile,
      uploadTitle
    );
    setUploading(false);
    if (!result.ok) {
      setUploadMessage({
        type: "err",
        text: result.error || "학습자료 업로드에 실패했어요.",
      });
      return;
    }
    setUploadTitle("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setUploadMessage({
      type: "ok",
      text: "이 기기에 학습자료가 추가되었어요. 아래 목록과 해당 에피소드 카드에서 바로 볼 수 있어요.",
    });
  };

  const handleDeleteClick = async (m: MaterialItem) => {
    if (m.source !== "local") return;
    const confirmed = window.confirm(
      `'${m.title}' 개인 학습자료를 이 기기에서 삭제할까요?`
    );
    if (!confirmed) return;
    setDeletingId(m.id);
    setUploadMessage(null);
    const result = await onDeleteMaterial(m);
    setDeletingId(null);
    if (!result.ok) {
      setUploadMessage({
        type: "err",
        text: result.error || "개인 학습자료 삭제에 실패했어요.",
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="부모 설정 관리"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#EFE4D2] bg-[#FFFBF2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE4D2] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#2D221A]">부모 설정 관리</h2>
              <p className="text-xs text-[#8C7766]">
                이 기기 전용 프로필·시청 설정, 가림 영상 복원, 학습자료 현황
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4EAD8] text-[#4A3B30] hover:bg-[#EBDCC3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#EFE4D2] bg-white/70 px-4 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={() => setTab("general")}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
              tab === "general"
                ? "bg-[#2D221A] text-white"
                : "text-[#6E5B4D] hover:bg-[#F4EAD8]"
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            기본 · 프로필
          </button>
          <button
            type="button"
            onClick={() => setTab("hidden")}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
              tab === "hidden"
                ? "bg-rose-600 text-white"
                : "text-[#6E5B4D] hover:bg-[#F4EAD8]"
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            가린 영상 관리
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                tab === "hidden" ? "bg-white/25 text-white" : "bg-[#EAE0CE] text-[#5C4B3E]"
              }`}
            >
              {hiddenEpisodes.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("materials")}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
              tab === "materials"
                ? "bg-sky-600 text-white"
                : "text-[#6E5B4D] hover:bg-[#F4EAD8]"
            }`}
          >
            <Paperclip className="h-3.5 w-3.5" />
            학습자료 관리
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                tab === "materials" ? "bg-white/25 text-white" : "bg-[#EAE0CE] text-[#5C4B3E]"
              }`}
            >
              {totalMaterialsCount}
            </span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "general" && (
            <div className="space-y-4">
              {/* Child Name Edit */}
              <form
                onSubmit={handleSaveChildName}
                className="rounded-2xl border border-[#EFE4D2] bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-orange-600" />
                  <h3 className="text-sm font-extrabold text-[#2D221A]">
                    아이 이름 (이 기기 헤더 표시)
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-[#8C7766]">
                  최대 {MAX_CHILD_NAME_LENGTH}자까지 입력할 수 있어요. 예: 지우, 서준, 지우·서준
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    maxLength={MAX_CHILD_NAME_LENGTH}
                    value={childNameInput}
                    onChange={(e) => {
                      setChildNameInput(e.target.value);
                      if (nameMessage) setNameMessage(null);
                    }}
                    placeholder="아이 이름 입력"
                    className="flex-1 rounded-xl border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-2 text-sm font-bold text-[#2D221A] outline-none focus:border-orange-400"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-600 sm:text-sm"
                  >
                    이름 저장
                  </button>
                </div>
                {nameMessage && (
                  <p
                    className={`mt-2 text-xs font-bold ${
                      nameMessage.type === "ok" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {nameMessage.text}
                  </p>
                )}
              </form>

              {/* Default Language */}
              <div className="rounded-2xl border border-[#EFE4D2] bg-white p-4">
                <h3 className="text-sm font-extrabold text-[#2D221A]">
                  넘버블럭스 기본 재생 언어
                </h3>
                <p className="mt-0.5 text-xs text-[#8C7766]">
                  한국어·영어 링크가 모두 있는 S1~S5 에피소드를 열 때 기본으로 재생할 언어예요. (플레이어에서 언제든 바꿀 수 있어요)
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDefaultLanguage("ko")}
                    className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all ${
                      state.defaultLanguage === "ko"
                        ? "border-orange-500 bg-orange-500 text-white shadow-xs"
                        : "border-[#E5D5BC] bg-[#FFFBF2] text-[#4A3B30] hover:border-orange-300"
                    }`}
                  >
                    🇰🇷 한국어 우선
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeDefaultLanguage("en")}
                    className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all ${
                      state.defaultLanguage === "en"
                        ? "border-orange-500 bg-orange-500 text-white shadow-xs"
                        : "border-[#E5D5BC] bg-[#FFFBF2] text-[#4A3B30] hover:border-orange-300"
                    }`}
                  >
                    🇬🇧 영어 우선
                  </button>
                </div>
              </div>

              {/* Daily Limit */}
              <div className="rounded-2xl border border-[#EFE4D2] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#2D221A]">
                      하루 시청 편수 제한
                    </h3>
                    <p className="mt-0.5 text-xs text-[#8C7766]">
                      오늘 시청: <strong>{state.todayWatchLog.count}편</strong>
                      {state.dailyLimit ? ` / ${state.dailyLimit}편 제한 중` : " (제한 없음)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onResetTodayCount}
                    className="flex items-center gap-1 rounded-full border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-1 text-xs font-bold text-[#5C4B3E] hover:bg-[#F4EAD8]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    오늘 횟수 초기화
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[null, 2, 3, 5, 7, 10].map((val) => {
                    const active = state.dailyLimit === val;
                    return (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => onChangeDailyLimit(val)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                          active
                            ? "border-[#2D221A] bg-[#2D221A] text-white"
                            : "border-[#E5D5BC] bg-[#FFFBF2] text-[#4A3B30] hover:border-[#CBB697]"
                        }`}
                      >
                        {val === null ? "제한 없음" : `${val}편`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PIN Change */}
              <form
                onSubmit={handleChangePin}
                className="rounded-2xl border border-[#EFE4D2] bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-orange-600" />
                  <h3 className="text-sm font-extrabold text-[#2D221A]">
                    부모 설정 PIN 비밀번호 변경
                  </h3>
                </div>
                {isDefaultPin && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">
                    현재 초기 비밀번호(0000)를 사용 중입니다. 아이가 쉽게 풀 수 없도록 변경해 보세요.
                  </p>
                )}
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="현재 PIN (4자리)"
                    className="rounded-xl border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="새 PIN (4자리)"
                    className="rounded-xl border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="새 PIN 확인"
                    className="rounded-xl border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      pinMessage?.type === "ok" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {pinMessage?.text || ""}
                  </span>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#2D221A] px-4 py-2 text-xs font-bold text-white hover:bg-[#433328]"
                  >
                    비밀번호 변경
                  </button>
                </div>
              </form>

              {/* Reset history */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFE4D2] bg-white p-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2D221A]">
                    전체 시청 완료 기록 초기화
                  </h3>
                  <p className="text-xs text-[#8C7766]">
                    현재 완료 표시된 영상 {state.watchedIds.length}편 (가림 처리와 아이 이름은 유지됩니다)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("모든 시청 완료 표시와 오늘 시청 횟수를 초기화할까요?")) {
                      onResetHistory();
                    }
                  }}
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  시청 기록 초기화
                </button>
              </div>

              {/* Reset entire device data */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-rose-900">
                    <Trash2 className="h-4 w-4" />
                    기기 전체 데이터 초기화
                  </h3>
                  <p className="text-xs text-rose-800/80">
                    이 기기의 아이 이름, PIN, 가린 영상, 즐겨찾기, 시청 기록, 개인 학습자료를 모두 삭제하고 첫 설정으로 돌아갑니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFullReset}
                  className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
                >
                  기기 데이터 초기화
                </button>
              </div>
            </div>
          )}

          {tab === "hidden" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#4A3B30]">
                  가림 처리된 에피소드{" "}
                  <span className="text-rose-600">{hiddenEpisodes.length}편</span>
                </p>
                {hiddenEpisodes.length > 0 && (
                  <button
                    type="button"
                    onClick={onRestoreAllHidden}
                    className="flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    모두 복원하기
                  </button>
                )}
              </div>

              {hiddenEpisodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD1B8] bg-white py-12 text-center">
                  <Eye className="mb-2 h-8 w-8 text-[#CBB79C]" />
                  <p className="text-sm font-bold text-[#5C4B3E]">
                    현재 가림 처리된 에피소드가 없어요.
                  </p>
                  <p className="mt-1 text-xs text-[#9B8777]">
                    카드나 플레이어에서 &lsquo;가리기&rsquo;를 누르면 이곳에서 다시 복원할 수 있습니다.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {hiddenEpisodes.map((ep) => {
                    const thumbId = ep.youtubeEnId || ep.youtubeKoId;
                    return (
                      <div
                        key={ep.id}
                        className="flex items-center gap-3 rounded-2xl border border-[#EFE4D2] bg-white p-2.5"
                      >
                        {thumbId ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`https://i.ytimg.com/vi/${thumbId}/mqdefault.jpg`}
                            alt={ep.titleKo || ep.titleEn}
                            className="h-14 w-24 shrink-0 rounded-xl object-cover grayscale opacity-70"
                          />
                        ) : (
                          <div className="flex h-14 w-24 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F5ECDE] text-amber-800">
                            <Clock className="h-4 w-4" />
                            <span className="mt-0.5 text-[10px] font-bold">준비 중</span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#F4EAD8] px-2 py-0.5 text-[10px] font-bold text-[#5C4B3E]">
                              {ep.series === "numberblocks" ? "넘버블럭스" : "알파블럭스"} · {ep.group} {ep.episodeNum}화
                            </span>
                            <span className="text-[10px] font-semibold text-[#8C7766]">
                              {ep.recommendLabel}
                            </span>
                            {!ep.hasVideo && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                영상 준비 중
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-sm font-extrabold text-[#2D221A]">
                            {ep.titleKo ? `${ep.titleKo} (${ep.titleEn})` : ep.titleEn}
                          </p>
                          <p className="truncate text-xs text-[#8C7766]">{ep.topic}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRestoreHidden(ep.id)}
                          className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          복원
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "materials" && (
            <div className="space-y-4">
              {materialsError && (
                <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{materialsError}</span>
                </div>
              )}

              {/* Local IndexedDB Upload Card */}
              {indexedDbSupported ? (
                <form
                  onSubmit={handleUploadSubmit}
                  className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/55 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-950">
                      <Upload className="h-4 w-4 text-emerald-700" />
                      기기별 개인 학습자료 업로드
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      PDF · PNG · JPG · WEBP · GIF / 최대 25MB
                    </span>
                  </div>

                  {/* Series + Search */}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex shrink-0 rounded-xl border border-emerald-200 bg-white p-0.5 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setUploadSeries("numberblocks")}
                        className={`rounded-lg px-3 py-1.5 transition-colors ${
                          uploadSeries === "numberblocks"
                            ? "bg-orange-500 text-white"
                            : "text-[#6E5B4D] hover:bg-[#FFF6E6]"
                        }`}
                      >
                        넘버블럭스
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadSeries("alphablocks")}
                        className={`rounded-lg px-3 py-1.5 transition-colors ${
                          uploadSeries === "alphablocks"
                            ? "bg-red-500 text-white"
                            : "text-[#6E5B4D] hover:bg-[#FFF6E6]"
                        }`}
                      >
                        알파블럭스
                      </button>
                    </div>
                    <input
                      type="text"
                      value={episodeSearch}
                      onChange={(e) => setEpisodeSearch(e.target.value)}
                      placeholder="에피소드 검색 (제목, S1, L2, 주제...)"
                      className="flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#2D221A] outline-none focus:border-emerald-500 sm:text-sm"
                    />
                  </div>

                  {/* Episode Select */}
                  <select
                    aria-label="자료 연결 에피소드 선택"
                    value={effectiveEpisodeId}
                    onChange={(e) => setSelectedEpisodeId(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-[#2D221A] outline-none focus:border-emerald-500 sm:text-sm"
                  >
                    {uploadEpisodeOptions.length === 0 ? (
                      <option value="">검색 조건에 맞는 에피소드가 없습니다</option>
                    ) : (
                      uploadEpisodeOptions.map((ep) => (
                        <option key={ep.id} value={ep.id}>
                          [{ep.group} {ep.episodeNum}화]{" "}
                          {ep.titleKo ? `${ep.titleKo} (${ep.titleEn})` : ep.titleEn}
                        </option>
                      ))
                    )}
                  </select>

                  {/* Title + File Picker */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                    <input
                      type="text"
                      maxLength={MAX_MATERIAL_TITLE_LENGTH}
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="자료 이름 (선택, 비워두면 파일명 사용)"
                      className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-[#2D221A] outline-none focus:border-emerald-500 sm:text-sm"
                    />
                    <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>{selectedFile ? "파일 변경" : "파일 선택"}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={MATERIAL_ACCEPT_ATTR}
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {selectedFile && (
                    <p className="truncate text-xs font-bold text-emerald-900">
                      선택된 파일: {selectedFile.name} ({formatBytes(selectedFile.size)})
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        uploadMessage?.type === "err"
                          ? "text-rose-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {uploadMessage?.text ||
                        "추가한 자료는 이 기기(IndexedDB)에만 저장되어 다른 기기와 섞이지 않아요."}
                    </span>
                    <button
                      type="submit"
                      disabled={uploading || !selectedFile || !effectiveEpisodeId}
                      className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-45"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? "업로드 중..." : "이 기기에 업로드"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
                  이 브라우저는 기기 내 학습자료 저장(IndexedDB)을 지원하지 않아 개인 학습자료를 업로드할 수 없어요. 공용 자료 열람·인쇄·다운로드는 계속 이용할 수 있어요.
                </div>
              )}

              {/* Combined Materials List */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#4A3B30]">
                    전체 {materialCounts.total}건 (공용 {materialCounts.shared} · 내 기기{" "}
                    {materialCounts.local})
                  </h3>
                  <div className="flex items-center gap-1 rounded-full border border-[#E5D5BC] bg-white p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setMaterialFilter("all")}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        materialFilter === "all"
                          ? "bg-[#2D221A] text-white"
                          : "text-[#6E5B4D] hover:bg-[#F4EAD8]"
                      }`}
                    >
                      전체 {materialCounts.total}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaterialFilter("shared")}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        materialFilter === "shared"
                          ? "bg-sky-600 text-white"
                          : "text-[#6E5B4D] hover:bg-sky-50"
                      }`}
                    >
                      공용 {materialCounts.shared}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaterialFilter("local")}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        materialFilter === "local"
                          ? "bg-emerald-600 text-white"
                          : "text-[#6E5B4D] hover:bg-emerald-50"
                      }`}
                    >
                      내 기기 {materialCounts.local}
                    </button>
                  </div>
                </div>

                {episodesWithMaterials.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DFD1B8] bg-white py-10 text-center">
                    <FileText className="mx-auto mb-2 h-8 w-8 text-[#CBB79C]" />
                    <p className="text-sm font-bold text-[#5C4B3E]">
                      {materialFilter === "local"
                        ? "아직 이 기기에 추가한 개인 학습자료가 없어요."
                        : materialFilter === "shared"
                        ? "아직 배포된 공용 학습자료가 없어요."
                        : "표시할 학습자료가 없어요."}
                    </p>
                    <p className="mt-1 text-xs text-[#9B8777]">
                      {materialFilter === "local"
                        ? "위 업로드 폼에서 PDF·이미지 활동지를 올려 보세요."
                        : "공용 자료는 삭제할 수 없고 모든 기기에서 열람·인쇄·다운로드할 수 있어요."}
                    </p>
                  </div>
                ) : (
                  episodesWithMaterials.map(({ episode, epId, list }) => (
                    <div
                      key={epId}
                      className="rounded-2xl border border-[#EFE4D2] bg-white p-3.5"
                    >
                      <div className="mb-2 text-xs font-extrabold text-[#5C4B3E]">
                        {episode
                          ? `[${episode.series === "numberblocks" ? "NB" : "AB"} · ${episode.group} ${episode.episodeNum}화] ${
                              episode.titleKo ? `${episode.titleKo} (${episode.titleEn})` : episode.titleEn
                            }`
                          : epId}
                      </div>
                      <div className="space-y-1.5">
                        {list.map((m) => {
                          const isShared = m.source === "shared";
                          return (
                            <div
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFFBF2] px-3 py-2"
                            >
                              <button
                                type="button"
                                onClick={() => onPreviewMaterial(m)}
                                className="flex min-w-[160px] flex-1 items-center gap-2 text-left"
                              >
                                <FileText
                                  className={`h-4 w-4 shrink-0 ${
                                    isShared ? "text-sky-600" : "text-emerald-600"
                                  }`}
                                />
                                <span className="truncate text-xs font-bold text-[#2D221A] hover:text-sky-700 sm:text-sm">
                                  {m.title}
                                </span>
                                <span
                                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                    isShared
                                      ? "bg-sky-100 text-sky-700"
                                      : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {isShared ? "공용" : "내 기기"}
                                </span>
                                <span className="shrink-0 text-[10px] text-[#8C7766]">
                                  ({formatBytes(m.size)})
                                </span>
                              </button>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onPreviewMaterial(m)}
                                  className="rounded-full bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
                                >
                                  보기
                                </button>
                                <a
                                  href={m.url}
                                  download={m.fileName}
                                  title="다운로드"
                                  aria-label={`${m.title} 다운로드`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E5D5BC] bg-white text-[#5C4B3E] hover:bg-[#F4EAD8]"
                                >
                                  <Download className="h-3 w-3" />
                                </a>
                                {!isShared && (
                                  <button
                                    type="button"
                                    disabled={deletingId === m.id}
                                    onClick={() => handleDeleteClick(m)}
                                    title="내 기기 자료 삭제"
                                    aria-label={`${m.title} 삭제`}
                                    className="flex h-6 w-6 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
