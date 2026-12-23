"use client";

import { useEffect } from "react";
import { ExternalLink, Sparkles, X } from "lucide-react";
import type { NoticePopupConfig } from "@/types/notice";
import { getTodayDateString } from "@/lib/device-storage";

export const NOTICE_DISMISSED_STORAGE_KEY = "numal_tv_notice_dismissed_v1";

interface DismissedNoticeRecord {
  id: string;
  date: string;
}

export function isNoticeDismissedToday(noticeId: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(NOTICE_DISMISSED_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<DismissedNoticeRecord>;
    return parsed.id === noticeId && parsed.date === getTodayDateString();
  } catch {
    return false;
  }
}

export function dismissNoticeForToday(noticeId: string): void {
  if (typeof window === "undefined") return;
  try {
    const record: DismissedNoticeRecord = {
      id: noticeId,
      date: getTodayDateString(),
    };
    window.localStorage.setItem(NOTICE_DISMISSED_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

interface NoticePopupModalProps {
  config: NoticePopupConfig;
  onDismissToday: () => void;
  onClose: () => void;
}

export default function NoticePopupModal({
  config,
  onDismissToday,
  onClose,
}: NoticePopupModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const hasCta = Boolean(config.cta?.label && config.cta?.url);
  const ctaRel = config.cta?.sponsored
    ? "noopener noreferrer sponsored"
    : "noopener noreferrer";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={config.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-3xl border border-[#EFE4D2] bg-[#FFFBF2] shadow-2xl">
        {/* Top Banner */}
        <div className="relative bg-gradient-to-br from-[#F9572B] to-orange-500 px-5 pb-5 pt-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="안내 팝업 닫기"
            className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
          >
            <X className="h-4 w-4" />
          </button>

          {config.badge && (
            <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold">
              <Sparkles className="h-3 w-3" />
              <span>{config.badge}</span>
            </div>
          )}

          <h2 className="pr-8 font-display text-xl font-black tracking-tight">
            {config.title}
          </h2>
          {config.subtitle && (
            <p className="mt-1 text-xs font-medium text-orange-50 sm:text-sm">
              {config.subtitle}
            </p>
          )}
        </div>

        {/* Body */}
        <div className="space-y-3.5 p-5">
          {config.imageUrl && (
            <div className="overflow-hidden rounded-2xl border border-[#EFE4D2] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.imageUrl}
                alt={config.title}
                className="h-auto w-full object-cover"
              />
            </div>
          )}

          {config.steps && config.steps.length > 0 && (
            <ol className="space-y-2.5">
              {config.steps.map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-3 rounded-2xl border border-[#EFE4D2] bg-white p-3.5"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 font-display text-xs font-black text-orange-700">
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-extrabold text-[#2D221A]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6E5B4D]">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {hasCta && config.cta && (
            <a
              href={config.cta.url}
              target="_blank"
              rel={ctaRel}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#2D221A] px-4 py-3 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-[#433328]"
            >
              <span>{config.cta.label}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}

          {config.disclosureText && (
            <p className="rounded-xl bg-[#F6ECDA] px-3 py-2 text-[11px] leading-relaxed text-[#6E5B4D]">
              {config.disclosureText}
            </p>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-2 border-t border-[#EFE4D2] pt-3">
            <button
              type="button"
              onClick={onDismissToday}
              className="rounded-xl px-3 py-2 text-xs font-bold text-[#786557] transition-colors hover:bg-[#F4EAD8] hover:text-[#2D221A]"
            >
              오늘 하루 보지 않기
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#F9572B] px-5 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#E4491F] sm:text-sm"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
