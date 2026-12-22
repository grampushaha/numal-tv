"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  Paperclip,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AB_GROUP_META,
  AGE_TIER_META,
  NB_GROUP_META,
  type Episode,
  type MaterialItem,
} from "@/types/episode";
import {
  MATERIAL_ACCEPT_ATTR,
  MAX_MATERIAL_TITLE_LENGTH,
  validateMaterialFile,
} from "@/lib/materials-db";
import { formatBytes } from "./MaterialViewerModal";

interface VideoPlayerModalProps {
  episode: Episode;
  queue: Episode[];
  currentIndex: number;
  defaultLanguage: "ko" | "en";
  isHidden: boolean;
  isWatched: boolean;
  isFavorite: boolean;
  materials: MaterialItem[];
  parentMode: boolean;
  indexedDbSupported: boolean;
  dailyLimit: number | null;
  todayWatchCount: number;
  focusMaterialsOnOpen?: boolean;
  onSelectIndex: (index: number) => void;
  onToggleHide: (ep: Episode, advance?: boolean) => void;
  onToggleWatched: (ep: Episode) => void;
  onToggleFavorite: (ep: Episode) => void;
  onPreviewMaterial: (m: MaterialItem) => void;
  onUploadMaterial: (
    episodeId: string,
    file: File,
    title?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMaterial: (
    material: MaterialItem
  ) => Promise<{ ok: boolean; error?: string }>;
  onRequestParentMode: () => void;
  onResetTodayCount: () => void;
  onClose: () => void;
}

export default function VideoPlayerModal({
  episode,
  queue,
  currentIndex,
  defaultLanguage,
  isHidden,
  isWatched,
  isFavorite,
  materials,
  parentMode,
  indexedDbSupported,
  dailyLimit,
  todayWatchCount,
  focusMaterialsOnOpen,
  onSelectIndex,
  onToggleHide,
  onToggleWatched,
  onToggleFavorite,
  onPreviewMaterial,
  onUploadMaterial,
  onDeleteMaterial,
  onRequestParentMode,
  onResetTodayCount,
  onClose,
}: VideoPlayerModalProps) {
  const hasBothLangs = Boolean(episode.youtubeKoId && episode.youtubeEnId);
  const [lang, setLang] = useState<"ko" | "en">(() => {
    if (defaultLanguage === "ko" && episode.youtubeKoId) return "ko";
    if (episode.youtubeEnId) return "en";
    return "ko";
  });
  const [replaySeed, setReplaySeed] = useState(0);
  const [bypassLimit, setBypassLimit] = useState(false);

  const [uploadTitle, setUploadTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const materialsSectionRef = useRef<HTMLDivElement>(null);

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
    if (!selectedFile) {
      setUploadMessage({
        type: "err",
        text: "업로드할 PDF 또는 이미지 파일을 선택해 주세요.",
      });
      return;
    }
    setUploading(true);
    setUploadMessage(null);
    const result = await onUploadMaterial(episode.id, selectedFile, uploadTitle);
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
      text: "이 기기에 학습자료가 저장되었어요.",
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
        text: result.error || "학습자료 삭제에 실패했어요.",
      });
    }
  };

  useEffect(() => {
    if (focusMaterialsOnOpen && materialsSectionRef.current) {
      setTimeout(() => {
        materialsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  }, [focusMaterialsOnOpen, episode.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const videoId =
    lang === "ko"
      ? episode.youtubeKoId || episode.youtubeEnId
      : episode.youtubeEnId || episode.youtubeKoId;

  const isNb = episode.series === "numberblocks";
  const groupMeta = isNb ? NB_GROUP_META[episode.group] : AB_GROUP_META[episode.group];
  const ageMeta = AGE_TIER_META[episode.ageTiers[0]];

  const limitReached =
    !parentMode && !bypassLimit && dailyLimit !== null && todayWatchCount > dailyLimit;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < queue.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1711]/75 p-2 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={episode.titleKo || episode.titleEn}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#EFE4D2] bg-[#FFFBF2] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4D2] bg-white px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="플레이어 닫기"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4EAD8] text-[#3B2E24] transition-colors hover:bg-[#EBDCC3]"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#8C7766]">
                <span className={isNb ? "text-orange-600" : "text-red-600"}>NOW PLAYING</span>
                <span>·</span>
                <span>
                  {currentIndex + 1} / {queue.length}
                </span>
              </div>
              <div className="text-sm font-black text-[#2D221A]">
                {episode.titleKo ? `${episode.titleKo} (${episode.titleEn})` : episode.titleEn}
              </div>
            </div>
          </div>

          {/* Language Toggle Pill */}
          <div className="flex items-center gap-2">
            {hasBothLangs ? (
              <div className="flex items-center rounded-full border border-[#E5D5BC] bg-[#FFFBF2] p-0.5 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setLang("ko")}
                  className={`rounded-full px-3 py-1.5 transition-all ${
                    lang === "ko"
                      ? "bg-orange-500 text-white shadow-xs"
                      : "text-[#6E5B4D] hover:text-[#2D221A]"
                  }`}
                >
                  🇰🇷 한국어판
                </button>
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`rounded-full px-3 py-1.5 transition-all ${
                    lang === "en"
                      ? "bg-orange-500 text-white shadow-xs"
                      : "text-[#6E5B4D] hover:text-[#2D221A]"
                  }`}
                >
                  🇬🇧 영어판
                </button>
              </div>
            ) : episode.hasVideo ? (
              <span className="rounded-full bg-[#F4EAD8] px-3 py-1 text-xs font-bold text-[#6E5B4D]">
                {episode.youtubeKoId ? "🇰🇷 한국어 공식" : "🇬🇧 영어 공식"}
              </span>
            ) : (
              <span className="rounded-full bg-amber-600 px-3 py-1 text-xs font-extrabold text-white">
                영상 준비 중
              </span>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Video Stage */}
          <div className="bg-[#1C1612]">
            {limitReached ? (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-b from-amber-50 to-orange-100 p-6 text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm">
                  🌙
                </div>
                <h3 className="text-xl font-black text-[#2D221A] sm:text-2xl">
                  오늘은 여기까지!
                </h3>
                <p className="mt-2 max-w-sm text-sm font-medium text-[#6E5B4D]">
                  오늘 약속한 시청 편수({dailyLimit}편)를 모두 봤어요. 눈도 쉬어 주고, 활동지로 같이 놀아볼까요?
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-orange-600"
                  >
                    목록으로 돌아가기
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBypassLimit(true);
                      onResetTodayCount();
                    }}
                    className="flex items-center gap-1 rounded-full border border-orange-300 bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    한 편 더 보기
                  </button>
                </div>
              </div>
            ) : !episode.hasVideo || !videoId ? (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-b from-[#FFF8EB] to-[#F3E6D0] p-6 text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shadow-xs">
                  <Clock className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-black text-[#2D221A] sm:text-xl">
                  공식 채널 단일 영상 준비 중
                </h3>
                <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-[#6E5B4D] sm:text-sm">
                  아직 공식 유튜브 단일 영상 링크가 확인되지 않은 에피소드예요. 아이 화면에서는 자동으로 숨김 처리되며, 아래에서 학습 주제·요약과 학습자료를 미리 확인할 수 있어요.
                </p>
              </div>
            ) : (
              <div className="relative aspect-video w-full">
                <iframe
                  key={`${episode.id}-${lang}-${replaySeed}`}
                  src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1&playsinline=1`}
                  title={episode.titleKo || episode.titleEn}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            )}
          </div>

          {/* Controls & Info */}
          <div className="space-y-4 p-4 sm:p-5">
            {/* Large Kid-Friendly Playback Nav */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => onSelectIndex(currentIndex - 1)}
                className="flex items-center justify-center gap-1 rounded-2xl border border-[#E6D7C0] bg-white py-3 text-sm font-extrabold text-[#3B2E24] shadow-xs transition-all hover:bg-[#FFF6E6] active:scale-[0.98] disabled:opacity-35"
              >
                <ChevronLeft className="h-5 w-5" />
                <span>이전 편</span>
              </button>

              <button
                type="button"
                disabled={!episode.hasVideo}
                onClick={() => setReplaySeed((s) => s + 1)}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E6D7C0] bg-white py-3 text-sm font-extrabold text-[#3B2E24] shadow-xs transition-all hover:bg-[#FFF6E6] active:scale-[0.98] disabled:opacity-35"
              >
                <RotateCcw className="h-4 w-4" />
                <span>한 번 더</span>
              </button>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => onSelectIndex(currentIndex + 1)}
                className={`flex items-center justify-center gap-1 rounded-2xl py-3 text-sm font-extrabold text-white shadow-sm transition-all active:scale-[0.98] disabled:opacity-35 ${
                  isNb
                    ? "bg-orange-500 hover:bg-orange-600"
                    : "bg-red-500 hover:bg-red-600"
                }`}
              >
                <span>다음 편</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Episode Header & Quick Actions */}
            <div className="rounded-3xl border border-[#EFE4D2] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={groupMeta ? { backgroundColor: groupMeta.color } : undefined}
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white"
                    >
                      {episode.groupLabel} · {episode.episodeNum}화
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ageMeta.badgeClass}`}
                    >
                      {ageMeta.emoji} {episode.recommendLabel}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#A38F7F]">
                      {episode.episodeCode}
                    </span>
                    {isHidden && (
                      <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                        🙈 가림 처리됨
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-black text-[#2D221A]">
                    {episode.titleKo || episode.titleEn}
                  </h2>
                  {episode.titleKo && (
                    <p className="text-sm font-semibold text-[#8C7766]">{episode.titleEn}</p>
                  )}
                </div>

                {/* Quick action buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(episode)}
                    className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                      isFavorite
                        ? "border-amber-300 bg-amber-50 text-amber-700"
                        : "border-[#E5D5BC] bg-[#FFFBF2] text-[#5C4B3E] hover:border-amber-300"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${isFavorite ? "fill-amber-400 text-amber-500" : ""}`} />
                    <span>{isFavorite ? "즐겨찾기됨" : "즐겨찾기"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWatched(episode)}
                    className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                      isWatched
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-[#E5D5BC] bg-[#FFFBF2] text-[#5C4B3E] hover:border-emerald-400"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isWatched ? "시청 완료" : "봤어요"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleHide(episode, !isHidden)}
                    className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                      isHidden
                        ? "border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700"
                        : "border-[#E5D5BC] bg-[#FFFBF2] text-[#5C4B3E] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                    }`}
                  >
                    {isHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>다시 보이기</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>앞으로 가리기</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Learning summary box */}
              <div
                className={`mt-4 rounded-2xl border p-3.5 ${
                  isNb
                    ? "border-orange-100 bg-orange-50/70"
                    : "border-red-100 bg-red-50/60"
                }`}
              >
                <div
                  className={`mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white ${
                    isNb ? "bg-orange-500" : "bg-red-500"
                  }`}
                >
                  이번 편 학습
                </div>
                <p className="mt-1 text-sm font-extrabold text-[#2D221A]">{episode.topic}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#5C4B3E]">{episode.summary}</p>
                {episode.note && (
                  <p className="mt-2 rounded-xl bg-white/80 px-3 py-1.5 text-xs font-medium text-[#786557]">
                    💡 {episode.note}
                  </p>
                )}
              </div>
            </div>

            {/* Learning Materials Section */}
            <div
              ref={materialsSectionRef}
              className="rounded-3xl border border-[#EFE4D2] bg-white p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-base font-black text-[#2D221A]">
                  <Paperclip className="h-4 w-4 text-sky-600" />
                  <span>이 에피소드 학습자료</span>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-800">
                    {materials.length}
                  </span>
                </h3>
                {!parentMode && (
                  <button
                    type="button"
                    onClick={onRequestParentMode}
                    className="rounded-full border border-[#E5D5BC] bg-[#FFFBF2] px-3 py-1 text-xs font-bold text-[#6E5B4D] hover:border-sky-300 hover:text-sky-700"
                  >
                    🔒 부모 모드에서 업로드
                  </button>
                )}
              </div>

              {materials.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-[#FFFBF2] px-4 py-5 text-center text-xs font-medium text-[#8C7766]">
                  아직 이 에피소드에 등록된 학습자료가 없어요.{" "}
                  {parentMode
                    ? "아래 업로드 영역에서 PDF 또는 이미지를 이 기기에 추가할 수 있어요."
                    : "부모 모드에서 PDF·이미지 활동지를 이 기기에 추가할 수 있어요."}
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {materials.map((m) => {
                    const isShared = m.source === "shared";
                    return (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EFE4D2] bg-[#FFFBF2] px-3.5 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => onPreviewMaterial(m)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              isShared
                                ? "bg-sky-100 text-sky-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-extrabold text-[#2D221A] hover:text-sky-700">
                                {m.title}
                              </p>
                              <span
                                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  isShared
                                    ? "bg-sky-100 text-sky-700"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {isShared ? "공용" : "내 기기"}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-[#8C7766]">
                              {m.fileName} · {formatBytes(m.size)}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPreviewMaterial(m)}
                            className="rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                          >
                            보기
                          </button>
                          <a
                            href={m.url}
                            download={m.fileName}
                            aria-label={`${m.title} 다운로드`}
                            title="다운로드"
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E5D5BC] bg-white text-[#5C4B3E] hover:bg-[#F4EAD8]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          {parentMode && !isShared && (
                            <button
                              type="button"
                              disabled={deletingId === m.id}
                              onClick={() => handleDeleteClick(m)}
                              aria-label={`${m.title} 삭제`}
                              title="내 기기 자료 삭제"
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Parent mode IndexedDB personal material upload */}
              {parentMode &&
                (indexedDbSupported ? (
                  <form
                    onSubmit={handleUploadSubmit}
                    className="mt-3 space-y-2.5 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 sm:text-sm">
                        <Upload className="h-4 w-4 text-emerald-700" />
                        이 기기에 개인 학습자료 추가
                      </h4>
                      <span className="text-[11px] font-semibold text-emerald-800/80">
                        PDF/PNG/JPG/WEBP/GIF · 최대 25MB
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                      <input
                        type="text"
                        maxLength={MAX_MATERIAL_TITLE_LENGTH}
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="자료 이름 (선택, 비워두면 파일명 사용)"
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-[#2D221A] outline-none focus:border-emerald-500 sm:text-sm"
                      />
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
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
                      <p className="truncate text-xs font-semibold text-emerald-900">
                        선택됨: {selectedFile.name} ({formatBytes(selectedFile.size)})
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`text-xs font-bold ${
                          uploadMessage?.type === "err"
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {uploadMessage?.text ||
                          "저장한 파일은 이 기기(IndexedDB)에만 보관됩니다."}
                      </p>
                      <button
                        type="submit"
                        disabled={uploading || !selectedFile}
                        className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-45"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? "저장 중..." : "이 기기에 추가"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                    이 브라우저는 기기 내 학습자료 저장(IndexedDB)을 지원하지 않아 개인 자료를 추가할 수 없어요. 공용 자료 열람·인쇄·다운로드는 그대로 사용할 수 있어요.
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
