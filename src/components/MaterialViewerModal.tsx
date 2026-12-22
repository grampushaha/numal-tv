"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Printer, Trash2, X } from "lucide-react";
import type { MaterialItem } from "@/types/episode";

interface MaterialViewerModalProps {
  material: MaterialItem;
  canDelete?: boolean;
  onDelete?: (material: MaterialItem) => Promise<{ ok: boolean; error?: string }> | void;
  onClose: () => void;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialViewerModal({
  material,
  canDelete = false,
  onDelete,
  onClose,
}: MaterialViewerModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const url = material.url;
  const isPdf = material.mimeType === "application/pdf" || material.ext === "pdf";
  const isShared = material.source === "shared";
  const showDeleteButton = Boolean(canDelete && !isShared && onDelete);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handlePrint = () => {
    const w = window.open(url, "_blank");
    if (w) {
      w.addEventListener("load", () => {
        try {
          w.print();
        } catch {
          // User can print directly from opened tab
        }
      });
    }
  };

  const handleDelete = async () => {
    if (!onDelete || isShared) return;
    const confirmed = window.confirm(
      `'${material.title}' 개인 학습자료를 이 기기에서 삭제할까요?`
    );
    if (!confirmed) return;

    setDeleting(true);
    setDeleteError(null);
    const result = await onDelete(material);
    setDeleting(false);
    if (result && !result.ok) {
      setDeleteError(result.error || "삭제 중 오류가 발생했어요.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={material.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#FFFBF2] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4D2] bg-white px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isShared
                  ? "bg-sky-100 text-sky-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-sm font-extrabold text-[#2D221A] sm:text-base">
                  {material.title}
                </h3>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    isShared
                      ? "bg-sky-100 text-sky-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {isShared ? "공용" : "내 기기"}
                </span>
              </div>
              <p className="truncate text-xs text-[#8C7766]">
                {material.fileName} · {formatBytes(material.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrint}
              aria-label="인쇄"
              title="인쇄"
              className="flex items-center gap-1 rounded-full border border-[#E5D5BC] bg-white px-3 py-1.5 text-xs font-bold text-[#4A3B30] hover:bg-[#FFF6E6]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">인쇄</span>
            </button>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="새 창에서 열기"
              title="새 창에서 열기"
              className="flex items-center gap-1 rounded-full border border-[#E5D5BC] bg-white px-3 py-1.5 text-xs font-bold text-[#4A3B30] hover:bg-[#FFF6E6]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">새 창</span>
            </a>
            <a
              href={url}
              download={material.fileName}
              aria-label="다운로드"
              title="다운로드"
              className="flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>다운로드</span>
            </a>
            {showDeleteButton && (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                aria-label="내 기기 자료 삭제"
                title="내 기기 자료 삭제"
                className="flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{deleting ? "삭제 중" : "삭제"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4EAD8] text-[#4A3B30] hover:bg-[#EADBC2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {deleteError && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 sm:px-5">
            {deleteError}
          </div>
        )}

        {/* Viewer Body */}
        <div className="flex-1 overflow-auto bg-[#EDE6DA] p-2 sm:p-4">
          {isPdf ? (
            <iframe
              src={url}
              title={material.title}
              className="h-[75vh] w-full rounded-2xl border border-[#DFD2BE] bg-white"
            />
          ) : (
            <div className="flex min-h-[50vh] items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={material.title}
                className="max-h-[75vh] max-w-full rounded-2xl bg-white object-contain shadow-md"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
