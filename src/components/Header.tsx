"use client";

import { Lock, Search, Settings, ShieldCheck, X } from "lucide-react";
import type { SeriesType } from "@/types/episode";

interface HeaderProps {
  childName: string;
  series: SeriesType;
  onSelectSeries: (s: SeriesType) => void;
  nbCount: number;
  abCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  parentMode: boolean;
  hiddenCount: number;
  preparingCount: number;
  onOpenPin: () => void;
  onOpenSettings: () => void;
  onExitParentMode: () => void;
}

export default function Header({
  childName,
  series,
  onSelectSeries,
  nbCount,
  abCount,
  searchQuery,
  onSearchChange,
  parentMode,
  hiddenCount,
  preparingCount,
  onOpenPin,
  onOpenSettings,
  onExitParentMode,
}: HeaderProps) {
  const isNb = series === "numberblocks";

  return (
    <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 sm:gap-3 sm:py-3">
          {/* Brand: NUMAL TV + Generated Numberblock 1 / Alphablock a Icon */}
          <div className="flex shrink-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png?v=2"
              alt="NUMAL TV 앱 아이콘 (넘버블럭스 1과 알파블럭스 a)"
              className="h-10 w-10 shrink-0 rounded-2xl object-cover shadow-[0_2px_10px_rgba(249,87,43,0.16)] ring-1 ring-black/5 sm:h-11 sm:w-11"
            />
            <div className="leading-none">
              <div className="flex items-baseline gap-1.5">
                <h1 className="font-display text-lg font-black tracking-tight text-[#1F1915] sm:text-xl">
                  NUMAL TV
                </h1>
                {childName && (
                  <span className="max-w-[96px] truncate text-xs font-bold text-[#8A7B6F]">
                    {childName}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Series Switcher (Segmented sliding pill, zero emojis) */}
          <nav
            aria-label="시리즈 선택"
            className="relative order-3 grid w-full grid-cols-2 items-center rounded-xl bg-[#EDE6DC] p-1 sm:order-2 sm:w-auto sm:min-w-[272px]"
          >
            <div
              aria-hidden="true"
              style={{ transform: isNb ? "translateX(0%)" : "translateX(100%)" }}
              className="series-pill pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-[0_1px_4px_rgba(31,25,21,0.1)]"
            />
            <button
              type="button"
              onClick={() => onSelectSeries("numberblocks")}
              aria-pressed={isNb}
              className={`pressable relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap sm:text-sm ${
                isNb ? "text-[#F9572B]" : "text-[#6B5D52] hover:text-[#1F1915]"
              }`}
            >
              <span>넘버블럭스</span>
              <span className="text-[11px] font-bold tabular-nums opacity-65">
                {nbCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSeries("alphablocks")}
              aria-pressed={!isNb}
              className={`pressable relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap sm:text-sm ${
                !isNb ? "text-[#E11D48]" : "text-[#6B5D52] hover:text-[#1F1915]"
              }`}
            >
              <span>알파블럭스</span>
              <span className="text-[11px] font-bold tabular-nums opacity-65">
                {abCount}
              </span>
            </button>
          </nav>

          {/* Search & Parent Mode Controls */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8D82]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="에피소드 검색"
                aria-label="에피소드 검색"
                className="w-44 rounded-xl bg-[#EFE9E0] py-1.5 pl-9 pr-7 text-xs font-medium text-[#1F1915] placeholder-[#9B8D82] outline-none transition-[background-color,box-shadow] duration-150 focus:bg-white focus:ring-2 focus:ring-[#F9572B]/25 lg:w-52"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="검색어 지우기"
                  className="pressable absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#9B8D82] hover:bg-[#E4DACB] hover:text-[#1F1915]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {parentMode ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="pressable flex items-center gap-1.5 rounded-xl bg-emerald-100/90 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-200/80 sm:text-sm"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>설정 관리</span>
                </button>
                <button
                  type="button"
                  onClick={onExitParentMode}
                  className="pressable flex items-center gap-1 rounded-xl bg-[#1F1915] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#362C25] sm:text-sm"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  <span>종료</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenPin}
                aria-label="부모 설정"
                className="pressable flex items-center gap-1.5 rounded-xl bg-[#EFE9E0] px-3 py-1.5 text-xs font-bold text-[#4A3E35] hover:bg-[#E6DDD1] sm:text-sm"
              >
                <Lock className="h-3.5 w-3.5 text-[#7A6B5E]" />
                <span className="hidden sm:inline">부모 설정</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search Input (compact borderless) */}
        <div className="pb-2.5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8D82]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="제목 · 학습 주제 검색"
              aria-label="에피소드 검색"
              className="w-full rounded-xl bg-[#EFE9E0] py-1.5 pl-9 pr-8 text-sm text-[#1F1915] placeholder-[#9B8D82] outline-none transition-[background-color,box-shadow] duration-150 focus:bg-white focus:ring-2 focus:ring-[#F9572B]/25"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="검색어 지우기"
                className="pressable absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#9B8D82] hover:bg-[#E4DACB]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Parent Mode Active Banner */}
      {parentMode && (
        <div className="bg-emerald-600 text-white">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs font-semibold sm:px-6 sm:text-sm lg:px-8">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-100" />
              <span>
                부모 설정 모드 — 가린 영상{" "}
                <strong className="underline decoration-emerald-200 underline-offset-2">
                  {hiddenCount}편
                </strong>{" "}
                · 영상 준비 중{" "}
                <strong className="underline decoration-emerald-200 underline-offset-2">
                  {preparingCount}편
                </strong>
                이 함께 표시됩니다
              </span>
            </div>
            <button
              type="button"
              onClick={onExitParentMode}
              className="pressable rounded-lg bg-white/20 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white/30"
            >
              아이 모드로 돌아가기
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
