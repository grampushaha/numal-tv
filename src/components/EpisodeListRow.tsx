"use client";

import { useState } from "react";
import { Check, Clock, Eye, EyeOff, Paperclip, Play, Star } from "lucide-react";
import type { Episode } from "@/types/episode";

interface EpisodeListRowProps {
  episode: Episode;
  isHidden: boolean;
  isWatched: boolean;
  isFavorite: boolean;
  materialCount: number;
  sharedMaterialCount: number;
  localMaterialCount: number;
  parentMode: boolean;
  onPlay: (ep: Episode) => void;
  onToggleHide: (ep: Episode) => void;
  onToggleWatched: (ep: Episode) => void;
  onToggleFavorite: (ep: Episode) => void;
  onOpenMaterials: (ep: Episode) => void;
}

export default function EpisodeListRow({
  episode,
  isHidden,
  isWatched,
  isFavorite,
  materialCount,
  sharedMaterialCount,
  localMaterialCount,
  parentMode,
  onPlay,
  onToggleHide,
  onToggleWatched,
  onToggleFavorite,
  onOpenMaterials,
}: EpisodeListRowProps) {
  const [checkPopKey, setCheckPopKey] = useState(0);

  const thumbId = episode.youtubeEnId || episode.youtubeKoId;
  const thumbUrl = thumbId
    ? `https://i.ytimg.com/vi/${thumbId}/mqdefault.jpg`
    : "";
  const hasBothLangs = Boolean(episode.youtubeKoId && episode.youtubeEnId);
  const langLabel = hasBothLangs
    ? "한·영"
    : episode.youtubeKoId
      ? "한국어"
      : "영어";

  return (
    <article
      className={`video-card flex flex-col gap-3 rounded-2xl p-2.5 transition-[background-color] duration-150 sm:flex-row sm:items-center ${
        isHidden && parentMode
          ? "bg-rose-50/70 ring-1 ring-dashed ring-rose-300"
          : "bg-white/75 hover:bg-white"
      }`}
    >
      {/* Thumbnail (Real YouTube mqdefault thumbnail) */}
      <button
        type="button"
        onClick={() => onPlay(episode)}
        className="pressable relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-[#EAE2D6] sm:w-40"
      >
        {thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbUrl}
            alt={episode.titleKo || episode.titleEn}
            loading="lazy"
            className={`thumb-img h-full w-full object-cover ${
              isHidden ? "grayscale opacity-50" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#F4ECE0] to-[#E6DAC8] text-amber-900/80">
            <Clock className="h-5 w-5 text-amber-800/70" />
            <span className="text-[11px] font-extrabold">영상 준비 중</span>
          </div>
        )}
        {episode.hasVideo && (
          <div className="play-badge pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#1F1915] shadow-md">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </div>
          </div>
        )}
        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-xs">
          {episode.group} · {episode.episodeNum}화
        </span>
        {isWatched && (
          <div
            aria-label="시청 완료"
            className="absolute inset-x-0 bottom-0 h-1 bg-emerald-400"
          />
        )}
      </button>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="text-[#8A7B6F]">{episode.recommendLabel}</span>
          {episode.hasVideo ? (
            <span className="rounded-md bg-[#EFE9E0] px-1.5 py-0.5 text-[10px] text-[#5C4F45]">
              {langLabel}
            </span>
          ) : (
            <span className="rounded-md bg-amber-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              영상 준비 중
            </span>
          )}
          {isHidden && parentMode && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              <EyeOff className="h-3 w-3" />
              가림됨
            </span>
          )}
          {sharedMaterialCount > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
              <Paperclip className="h-3 w-3" />
              공용 {sharedMaterialCount}
            </span>
          )}
          {localMaterialCount > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
              <Paperclip className="h-3 w-3" />
              내 기기 {localMaterialCount}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onPlay(episode)}
          className="text-left focus:outline-none"
        >
          <h3 className="text-sm font-extrabold text-[#1F1915] hover:text-[#F9572B] sm:text-[15px]">
            {episode.titleKo ? `${episode.titleKo} ` : ""}
            <span
              className={
                episode.titleKo
                  ? "text-xs font-semibold text-[#8A7B6F]"
                  : "font-display"
              }
            >
              {episode.titleKo ? `(${episode.titleEn})` : episode.titleEn}
            </span>
          </h3>
        </button>

        <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[#5C4F45]">
          {episode.topic}
        </p>
        <p className="mt-0.5 line-clamp-1 text-xs text-[#8A7B6F]">
          {episode.summary}
        </p>
      </div>

      {/* Quiet Ghost Controls */}
      <div className="flex shrink-0 items-center justify-end gap-1 sm:pl-2">
        {isHidden && parentMode ? (
          <button
            type="button"
            onClick={() => onToggleHide(episode)}
            className="pressable inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>다시 보이기</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onToggleHide(episode)}
            title="이 영상 가리기"
            aria-label="이 영상 가리기"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg text-[#8A7B6F] hover:bg-[#EFE9E0] hover:text-rose-600"
          >
            <EyeOff className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenMaterials(episode)}
          title="학습자료 보기/업로드"
          aria-label="학습자료 보기/업로드"
          className={`pressable flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold ${
            materialCount > 0
              ? "text-sky-700 hover:bg-sky-50"
              : "text-[#8A7B6F] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
          }`}
        >
          <Paperclip className="h-4 w-4" />
          {materialCount > 0 && (
            <span className="tabular-nums">{materialCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(episode)}
          title={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
          aria-label={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
          className={`pressable flex h-8 w-8 items-center justify-center rounded-lg ${
            isFavorite
              ? "text-amber-500 hover:bg-amber-50"
              : "text-[#9B8D82] hover:bg-[#EFE9E0] hover:text-amber-500"
          }`}
        >
          <Star
            className={`h-4 w-4 ${isFavorite ? "fill-amber-400" : ""}`}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            onToggleWatched(episode);
            setCheckPopKey((k) => k + 1);
          }}
          title={isWatched ? "시청 완료 취소" : "시청 완료 표시"}
          aria-label={isWatched ? "시청 완료 취소" : "시청 완료 표시"}
          className={`pressable flex h-8 w-8 items-center justify-center rounded-lg ${
            isWatched
              ? "text-emerald-600 hover:bg-emerald-50"
              : "text-[#9B8D82] hover:bg-[#EFE9E0] hover:text-emerald-600"
          }`}
        >
          <Check
            key={checkPopKey}
            className={`h-4 w-4 stroke-[2.6] ${
              checkPopKey > 0 ? "animate-check-pop" : ""
            }`}
          />
        </button>
      </div>
    </article>
  );
}
