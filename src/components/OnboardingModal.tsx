"use client";

import { useState } from "react";
import { Lock, Sparkles, User } from "lucide-react";
import {
  DEFAULT_CHILD_NAME,
  DEFAULT_PIN,
  MAX_CHILD_NAME_LENGTH,
  isValidPin,
  normalizeChildName,
} from "@/lib/device-storage";

interface OnboardingModalProps {
  onComplete: (childName: string, parentPin: string) => void;
  onSkip: () => void;
}

export default function OnboardingModal({
  onComplete,
  onSkip,
}: OnboardingModalProps) {
  const [childName, setChildName] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [errors, setErrors] = useState<{
    childName?: string;
    pin?: string;
    confirmPin?: string;
  }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    const trimmedName = childName.trim();

    if (!trimmedName) {
      nextErrors.childName = "아이 이름을 입력해 주세요.";
    } else if (trimmedName.length > MAX_CHILD_NAME_LENGTH) {
      nextErrors.childName = `아이 이름은 최대 ${MAX_CHILD_NAME_LENGTH}자까지 입력할 수 있어요.`;
    }

    if (!isValidPin(pin)) {
      nextErrors.pin = "부모 설정 비밀번호는 숫자 4자리로 입력해 주세요.";
    }

    if (confirmPin !== pin) {
      nextErrors.confirmPin = "비밀번호 확인이 일치하지 않아요.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onComplete(normalizeChildName(trimmedName), pin);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1F1711]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="NUMAL TV 초기 설정"
    >
      <div className="animate-modal-in w-full max-w-md overflow-hidden rounded-3xl bg-[#FAF7F2] shadow-2xl">
        {/* Top banner */}
        <div className="bg-gradient-to-br from-[#FF6B3D] to-[#E8491F] px-6 py-6 text-white">
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png?v=2"
              alt="NUMAL TV 아이콘"
              className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-md ring-2 ring-white/30"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2 py-0.5 text-[11px] font-extrabold">
                <Sparkles className="h-3 w-3" />
                이 기기 전용 첫 설정
              </span>
              <h2 className="mt-1 font-display text-2xl font-black tracking-tight">
                NUMAL TV
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm font-medium text-orange-50">
            아이 이름과 부모 설정 비밀번호(4자리)를 정해 주세요. 모든 설정은 이 기기에만 안전하게 저장돼요.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Child Name */}
          <div>
            <label
              htmlFor="onboarding-child-name"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-[#2D221A]"
            >
              <User className="h-4 w-4 text-orange-500" />
              아이 이름 <span className="text-xs font-semibold text-[#8C7766]">(최대 {MAX_CHILD_NAME_LENGTH}자)</span>
            </label>
            <input
              id="onboarding-child-name"
              type="text"
              maxLength={MAX_CHILD_NAME_LENGTH}
              value={childName}
              onChange={(e) => {
                setChildName(e.target.value);
                if (errors.childName) setErrors((prev) => ({ ...prev, childName: undefined }));
              }}
              placeholder="예: 지우, 서준, 지우·서준"
              autoFocus
              className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm font-bold text-[#2D221A] placeholder-[#B3A191] outline-none transition-all focus:ring-2 ${
                errors.childName
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                  : "border-[#E5D5BC] focus:border-orange-400 focus:ring-orange-100"
              }`}
            />
            {errors.childName && (
              <p className="mt-1 text-xs font-bold text-rose-600">{errors.childName}</p>
            )}
          </div>

          {/* Parent PIN */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="onboarding-pin"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-[#2D221A]"
              >
                <Lock className="h-4 w-4 text-orange-500" />
                부모 PIN (4자리)
              </label>
              <input
                id="onboarding-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setPin(next);
                  if (errors.pin) setErrors((prev) => ({ ...prev, pin: undefined }));
                }}
                placeholder="숫자 4자리"
                className={`w-full rounded-2xl border bg-white px-4 py-3 text-center font-mono text-base font-bold tracking-[0.25em] text-[#2D221A] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder-[#B3A191] outline-none transition-all focus:ring-2 ${
                  errors.pin
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-[#E5D5BC] focus:border-orange-400 focus:ring-orange-100"
                }`}
              />
              {errors.pin && (
                <p className="mt-1 text-xs font-bold text-rose-600">{errors.pin}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="onboarding-pin-confirm"
                className="mb-1.5 block text-sm font-extrabold text-[#2D221A]"
              >
                PIN 확인
              </label>
              <input
                id="onboarding-pin-confirm"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setConfirmPin(next);
                  if (errors.confirmPin) {
                    setErrors((prev) => ({ ...prev, confirmPin: undefined }));
                  }
                }}
                placeholder="다시 한 번 입력"
                className={`w-full rounded-2xl border bg-white px-4 py-3 text-center font-mono text-base font-bold tracking-[0.25em] text-[#2D221A] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder-[#B3A191] outline-none transition-all focus:ring-2 ${
                  errors.confirmPin
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-[#E5D5BC] focus:border-orange-400 focus:ring-orange-100"
                }`}
              />
              {errors.confirmPin && (
                <p className="mt-1 text-xs font-bold text-rose-600">{errors.confirmPin}</p>
              )}
            </div>
          </div>

          <p className="rounded-2xl bg-[#F6ECDA] px-3.5 py-2.5 text-xs leading-relaxed text-[#6E5B4D]">
            설정한 이름과 비밀번호는 다른 핸드폰·태블릿과 공유되지 않으며, <strong>부모 설정</strong>에서 언제든 변경할 수 있어요.
          </p>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              className="w-full rounded-2xl bg-orange-500 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-orange-600 active:scale-[0.99]"
            >
              시작하기
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="w-full rounded-2xl py-2.5 text-xs font-bold text-[#786557] transition-colors hover:bg-[#F4EAD8] hover:text-[#2D221A]"
            >
              나중에 설정하기 (기본 이름: {DEFAULT_CHILD_NAME} · PIN: {DEFAULT_PIN})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
