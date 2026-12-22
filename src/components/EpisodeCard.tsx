"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Eye,
  EyeOff,
  Paperclip,
  Play,
  Star,
} from "lucide-react";
import type { Episode } from "@/types/episode";

interface EpisodeCardProps {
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

export default function EpisodeCard({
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
}: EpisodeCardProps) {
  const [checkPopKey, setCheckPopKey] = useState(0);

  const thumbId = episode.youtubeEnId || episode.youtubeKoId;
  const thumbUrl = thumbId
    ? `https://i.ytimg.com/vi/${thumbId}/hqdefault.jpg`
    : "";
  const hasBothLangs = Boolean(episode.youtubeKoId && episode.youtubeEnId);
  const langLabel = hasBothLangs
    ? "한·영"
    : episode.youtubeKoId
      ? "한국어"
      : "영어";

  return (
    <article
      className={`video-card group flex flex-col ${
        isHidden && parentMode ? "opacity-85" : ""
      }`}
    >
      {/* Thumbnail: Hero of the card, real YouTube thumbnail, borderless rounded-2xl */}
      <button
        type="button"
        onClick={() => onPlay(episode)}
        className={`pressable relative aspect-video w-full overflow-hidden rounded-2xl bg-[#EAE2D6] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9572B] ${
          isHidden && parentMode
            ? "ring-2 ring-dashed ring-rose-300"
            : "shadow-[0_2px_10px_rgba(31,25,21,0.08)]"
        }`}
      >
        {thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbUrl}
            alt={
              episode.titleKo
                ? `${episode.titleKo} (${episode.titleEn})`
                : episode.titleEn
            }
            loading="lazy"
            className={`thumb-img h-full w-full object-cover ${
              isHidden ? "grayscale opacity-50" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F4ECE0] to-[#E6DAC8] px-3 text-center">
            <Clock className="h-6 w-6 text-amber-800/70" />
            <span className="text-xs font-extrabold text-amber-900/80">
              영상 준비 중
            </span>
          </div>
        )}

        {/* Hover play affordance (fine pointer only) */}
        {episode.hasVideo && (
          <div className="play-badge pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#1F1915] shadow-lg">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </div>
          </div>
        )}

        {/* Top-right status badges only when exceptional (hidden / preparing) */}
        {(isHidden && parentMode) || !episode.hasVideo ? (
          <div className="absolute right-2 top-2 flex items-center gap-1">
            {isHidden && parentMode && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-600/95 px-2 py-0.5 text-[10px] font-extrabold text-white">
                <EyeOff className="h-3 w-3" />
                가림됨
              </span>
            )}
            {!episode.hasVideo && (
              <span className="rounded-md bg-amber-600/95 px-2 py-0.5 text-[10px] font-extrabold text-white">
                영상 준비 중
              </span>
            )}
          </div>
        ) : null}

        {/* Minimal bottom-left episode pill */}
        <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-xs">
          {episode.group} · {episode.episodeNum}화
        </span>

        {/* Minimal bottom-right material + language overlay */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          {sharedMaterialCount > 0 && (
            <span className="rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 backdrop-blur-xs">
              공용 {sharedMaterialCount}
            </span>
          )}
          {localMaterialCount > 0 && (
            <span className="rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-xs">
              내 기기 {localMaterialCount}
            </span>
          )}
          {episode.hasVideo && (
            <span className="rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-xs">
              {langLabel}
            </span>
          )}
        </div>

        {/* Slim watched indicator bar at very bottom edge of thumbnail */}
        {isWatched && (
          <div
            aria-label="시청 완료"
            className="absolute inset-x-0 bottom-0 h-1 bg-emerald-400"
          />
        )}
      </button>

      {/* Compact Streaming Metadata (Zero outer card border, zero horizontal divider) */}
      <button
        type="button"
        onClick={() => onPlay(episode)}
        className="mt-2.5 min-w-0 px-0.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9572B]/40 rounded-md"
      >
        <h3 className="truncate text-sm font-extrabold leading-snug text-[#1F1915] sm:text-[15px]">
          {episode.titleKo ? (
            <>
              {episode.titleKo}{" "}
              <span className="text-xs font-semibold text-[#8A7B6F]">
                {episode.titleEn}
              </span>
            </>
          ) : (
            <span className="font-display">{episode.titleEn}</span>
          )}
        </h3>
        <p className="mt-0.5 truncate text-xs text-[#6B5D52]">
          {episode.topic}{" "}
          <span className="text-[#9B8D82]">· {episode.recommendLabel}</span>
        </p>
      </button>

      {/* Whisper-quiet Action Row (Ghost icons, zero borders) */}
      <div className="card-actions mt-1 flex items-center justify-between px-0.5">
        {isHidden && parentMode ? (
          <button
            type="button"
            onClick={() => onToggleHide(episode)}
            className="pressable inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>다시 보이기</span>
          </button>
        ) : (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onToggleHide(episode)}
              title="이 영상 가리기"
              aria-label="이 영상 가리기"
              className="pressable flex h-7 w-7 items-center justify-center rounded-lg text-[#8A7B6F] hover:bg-[#EFE9E0] hover:text-rose-600"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onOpenMaterials(episode)}
              title="학습자료 보기/업로드"
              aria-label="학습자료 보기/업로드"
              className={`pressable flex h-7 items-center gap-1 rounded-lg px-1.5 text-[11px] font-bold ${
                materialCount > 0
                  ? "text-sky-700 hover:bg-sky-50"
                  : "text-[#8A7B6F] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
              }`}
            >
              <Paperclip className="h-3.5 w-3.5" />
              {materialCount > 0 && (
                <span className="tabular-nums">{materialCount}</span>
              )}
            </button>
          </div>
        )}

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(episode)}
            title={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
            aria-label={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
            className={`pressable flex h-7 w-7 items-center justify-center rounded-lg ${
              isFavorite
                ? "text-amber-500 hover:bg-amber-50"
                : "text-[#9B8D82] hover:bg-[#EFE9E0] hover:text-amber-500"
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${isFavorite ? "fill-amber-400" : ""}`}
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
            className={`pressable flex h-7 w-7 items-center justify-center rounded-lg ${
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
      </div>
    </article>
  );
}
