"use client";

import {
  Clock,
  EyeOff,
  LayoutGrid,
  List,
  Paperclip,
  Play,
  Shuffle,
  Star,
} from "lucide-react";
import {
  AB_GROUP_META,
  NB_GROUP_META,
  type AgeTier,
  type SeriesType,
} from "@/types/episode";

interface FilterBarProps {
  series: SeriesType;
  groups: string[];
  groupCounts: Record<string, number>;
  totalSeriesVisible: number;
  selectedGroup: string;
  onSelectGroup: (g: string) => void;
  selectedAgeTier: "all" | AgeTier;
  onSelectAgeTier: (t: "all" | AgeTier) => void;
  onlyMaterials: boolean;
  onToggleOnlyMaterials: () => void;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  onlyHidden: boolean;
  onToggleOnlyHidden: () => void;
  parentMode: boolean;
  hiddenCountInSeries: number;
  materialsCountInSeries: number;
  favoritesCountInSeries: number;
  defaultLanguage: "ko" | "en";
  onChangeDefaultLanguage: (lang: "ko" | "en") => void;
  viewMode: "grid" | "list";
  onChangeViewMode: (m: "grid" | "list") => void;
  filteredCount: number;
  watchedCount: number;
  dailyLimit: number | null;
  todayWatchCount: number;
  onPlayAll: () => void;
  onPlayShuffle: () => void;
  onOpenHiddenManager: () => void;
}

export default function FilterBar({
  series,
  groups,
  groupCounts,
  totalSeriesVisible,
  selectedGroup,
  onSelectGroup,
  selectedAgeTier,
  onSelectAgeTier,
  onlyMaterials,
  onToggleOnlyMaterials,
  onlyFavorites,
  onToggleOnlyFavorites,
  onlyHidden,
  onToggleOnlyHidden,
  parentMode,
  hiddenCountInSeries,
  materialsCountInSeries,
  favoritesCountInSeries,
  defaultLanguage,
  onChangeDefaultLanguage,
  viewMode,
  onChangeViewMode,
  filteredCount,
  watchedCount,
  dailyLimit,
  todayWatchCount,
  onPlayAll,
  onPlayShuffle,
  onOpenHiddenManager,
}: FilterBarProps) {
  const isNb = series === "numberblocks";
  const accentBg = isNb
    ? "bg-[#F9572B] hover:bg-[#E4491F] shadow-[0_2px_8px_rgba(249,87,43,0.26)]"
    : "bg-[#E11D48] hover:bg-[#C8173F] shadow-[0_2px_8px_rgba(225,29,72,0.24)]";

  return (
    <section className="space-y-2.5 pb-3 pt-1">
      {/* Row 1: Season / Level Horizontal Rail (No bordered pill-soup) */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-[#EAE2D6] pb-2">
        <button
          type="button"
          onClick={() => onSelectGroup("all")}
          className={`pressable flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap sm:text-[13px] ${
            selectedGroup === "all"
              ? "bg-[#1F1915] text-white"
              : "text-[#6B5D52] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
          }`}
        >
          <span>전체</span>
          <span
            className={`text-[11px] font-bold tabular-nums ${
              selectedGroup === "all" ? "opacity-70" : "opacity-55"
            }`}
          >
            {totalSeriesVisible}
          </span>
        </button>

        {groups.map((g) => {
          const active = selectedGroup === g;
          const count = groupCounts[g] || 0;
          const meta = isNb ? NB_GROUP_META[g] : AB_GROUP_META[g];
          const dotColor =
            !isNb && meta && "dot" in meta ? (meta.dot as string) : meta?.color;

          return (
            <button
              key={g}
              type="button"
              onClick={() => onSelectGroup(g)}
              className={`pressable flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap sm:text-[13px] ${
                active
                  ? "bg-[#1F1915] text-white"
                  : "text-[#6B5D52] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
              }`}
            >
              {dotColor && (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
              )}
              <span>{meta ? meta.label : g}</span>
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  active ? "opacity-70" : "opacity-55"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row 2: Single Quiet Utility Row (No nested SaaS white box) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <select
            aria-label="연령 수준"
            value={selectedAgeTier}
            onChange={(e) => onSelectAgeTier(e.target.value as "all" | AgeTier)}
            className="pressable shrink-0 rounded-lg bg-[#EFE9E0] px-2.5 py-1.5 text-xs font-bold text-[#3D332B] outline-none hover:bg-[#E7DFD3] focus-visible:ring-2 focus-visible:ring-[#F9572B]/30"
          >
            <option value="all">전체 연령</option>
            <option value="age4">4세 추천</option>
            <option value="age6_core">6세 핵심</option>
            <option value="age6_deep">6세 심화</option>
            {isNb && <option value="elem">초1~2 권장</option>}
          </select>

          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            aria-pressed={onlyFavorites}
            className={`pressable flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap ${
              onlyFavorites
                ? "bg-amber-100 text-amber-900"
                : "text-[#6B5D52] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                onlyFavorites ? "fill-amber-500 text-amber-500" : ""
              }`}
            />
            <span>즐겨찾기</span>
            {favoritesCountInSeries > 0 && (
              <span className="text-[11px] tabular-nums opacity-75">
                {favoritesCountInSeries}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleOnlyMaterials}
            aria-pressed={onlyMaterials}
            className={`pressable flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap ${
              onlyMaterials
                ? "bg-sky-100 text-sky-900"
                : "text-[#6B5D52] hover:bg-[#EFE9E0] hover:text-[#1F1915]"
            }`}
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>학습자료</span>
            {materialsCountInSeries > 0 && (
              <span className="rounded bg-sky-100 px-1 text-[10px] font-extrabold tabular-nums text-sky-800">
                {materialsCountInSeries}
              </span>
            )}
          </button>

          {parentMode && (
            <button
              type="button"
              onClick={onToggleOnlyHidden}
              aria-pressed={onlyHidden}
              className={`pressable flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                onlyHidden
                  ? "bg-rose-100 text-rose-800"
                  : "bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>가림만</span>
              <span className="text-[11px] font-extrabold tabular-nums">
                {hiddenCountInSeries}
              </span>
            </button>
          )}

          {isNb && (
            <>
              <span className="mx-0.5 hidden h-3.5 w-px bg-[#DFD6C9] sm:inline-block" />
              <div
                role="group"
                aria-label="기본 재생 언어"
                className="flex shrink-0 items-center rounded-lg bg-[#EFE9E0] p-0.5 text-[11px] font-extrabold"
              >
                <button
                  type="button"
                  onClick={() => onChangeDefaultLanguage("ko")}
                  aria-pressed={defaultLanguage === "ko"}
                  className={`pressable rounded-md px-2 py-1 ${
                    defaultLanguage === "ko"
                      ? "bg-white text-[#1F1915] shadow-xs"
                      : "text-[#7A6B5E] hover:text-[#1F1915]"
                  }`}
                >
                  한
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDefaultLanguage("en")}
                  aria-pressed={defaultLanguage === "en"}
                  className={`pressable rounded-md px-2 py-1 ${
                    defaultLanguage === "en"
                      ? "bg-white text-[#1F1915] shadow-xs"
                      : "text-[#7A6B5E] hover:text-[#1F1915]"
                  }`}
                >
                  EN
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right: Quiet Progress + View + Shuffle + Single Primary Play CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="hidden text-xs font-semibold tabular-nums text-[#8A7B6F] lg:inline">
            시청 <strong className="text-[#1F1915]">{watchedCount}</strong>/
            {totalSeriesVisible}편
          </span>

          {dailyLimit !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold tabular-nums ${
                todayWatchCount >= dailyLimit
                  ? "bg-rose-100 text-rose-700"
                  : "bg-[#EFE9E0] text-[#5C4B3E]"
              }`}
            >
              <Clock className="h-3 w-3" />
              {todayWatchCount}/{dailyLimit}
            </span>
          )}

          {hiddenCountInSeries > 0 && !parentMode && (
            <button
              type="button"
              onClick={onOpenHiddenManager}
              className="pressable inline-flex items-center gap-1 rounded-lg bg-[#EFE9E0] px-2 py-1.5 text-[11px] font-bold text-[#5C4F45] hover:bg-[#E5DCD0]"
            >
              <EyeOff className="h-3 w-3" />
              <span>가림 {hiddenCountInSeries}</span>
            </button>
          )}

          <div className="flex items-center rounded-lg bg-[#EFE9E0] p-0.5">
            <button
              type="button"
              onClick={() => onChangeViewMode("grid")}
              aria-label="카드형 보기"
              title="카드형 보기"
              className={`pressable rounded-md p-1.5 ${
                viewMode === "grid"
                  ? "bg-white text-[#1F1915] shadow-xs"
                  : "text-[#8A7B6F] hover:text-[#1F1915]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("list")}
              aria-label="목록형 보기"
              title="목록형 보기"
              className={`pressable rounded-md p-1.5 ${
                viewMode === "list"
                  ? "bg-white text-[#1F1915] shadow-xs"
                  : "text-[#8A7B6F] hover:text-[#1F1915]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onPlayShuffle}
            disabled={filteredCount === 0}
            title="섞어 보기"
            aria-label="섞어 보기"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFE9E0] text-[#4A3E35] hover:bg-[#E5DCD0] disabled:opacity-40"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onPlayAll}
            disabled={filteredCount === 0}
            className={`pressable flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white disabled:opacity-40 ${accentBg}`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>이어보기</span>
          </button>
        </div>
      </div>
    </section>
  );
}
