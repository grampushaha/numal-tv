"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, Lock, RotateCcw, X } from "lucide-react";

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

interface PinModalProps {
  isDefaultPin: boolean;
  onVerifyPin: (pin: string) => boolean;
  onResetDevice: () => void;
  onSuccess: () => void;
  onClose: () => void;
}

export default function PinModal({
  isDefaultPin,
  onVerifyPin,
  onResetDevice,
  onSuccess,
  onClose,
}: PinModalProps) {
  const [digits, setDigits] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (!isLocked) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          setFailedAttempts(0);
          setError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLocked]);

  const verifyPin = useCallback(
    (candidate: string) => {
      if (onVerifyPin(candidate)) {
        setFailedAttempts(0);
        setLockSeconds(0);
        onSuccess();
        return;
      }

      const nextAttempts = failedAttempts + 1;
      setDigits("");
      setShake(true);
      setTimeout(() => setShake(false), 380);

      if (nextAttempts >= MAX_ATTEMPTS) {
        setFailedAttempts(nextAttempts);
        setLockSeconds(LOCKOUT_SECONDS);
        setError(`5회 연속 오입력으로 ${LOCKOUT_SECONDS}초간 잠깁니다.`);
      } else {
        setFailedAttempts(nextAttempts);
        setError(`비밀번호가 맞지 않아요. (${nextAttempts}/${MAX_ATTEMPTS})`);
      }
    },
    [failedAttempts, onSuccess, onVerifyPin]
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (isLocked || digits.length >= 4) return;
      const next = digits + d;
      setDigits(next);
      setError(null);
      if (next.length === 4) {
        verifyPin(next);
      }
    },
    [digits, isLocked, verifyPin]
  );

  const popDigit = useCallback(() => {
    if (isLocked) return;
    setDigits((prev) => prev.slice(0, -1));
    setError(null);
  }, [isLocked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (/^\d$/.test(e.key)) pushDigit(e.key);
      else if (e.key === "Backspace") popDigit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, popDigit, pushDigit]);

  const handleResetClick = () => {
    const confirmed = window.confirm(
      "이 기기에 저장된 아이 이름, 비밀번호, 가린 영상, 시청 기록을 모두 초기화하고 첫 설정으로 돌아갈까요?"
    );
    if (confirmed) {
      onResetDevice();
      onClose();
    }
  };

  const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="부모 설정 비밀번호 확인"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in relative w-full max-w-xs overflow-hidden rounded-3xl border border-[#EFE4D2] bg-[#FFFBF2] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4EAD8] text-[#5C4B3E] hover:bg-[#EBDCC3]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-black text-[#2D221A]">부모 설정 확인</h2>
          <p className="mt-1 text-xs font-medium text-[#786557]">
            4자리 비밀번호를 입력해 주세요
          </p>
          {isDefaultPin && (
            <p className="mt-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-bold text-amber-800">
              초기 비밀번호: 0000 (설정에서 변경 가능)
            </p>
          )}
        </div>

        {/* Dots */}
        <div
          className={`my-5 flex items-center justify-center gap-3.5 ${
            shake ? "animate-shake" : ""
          }`}
        >
          {[0, 1, 2, 3].map((i) => {
            const filled = i < digits.length;
            return (
              <div
                key={i}
                className={`h-4 w-4 rounded-full border-2 transition-all duration-150 ${
                  filled
                    ? "scale-110 border-orange-500 bg-orange-500"
                    : "border-[#D9C8B0] bg-white"
                }`}
              />
            );
          })}
        </div>

        <div className="mb-3 min-h-4 text-center text-xs font-bold text-rose-600">
          {isLocked
            ? `잠시 후 다시 시도해 주세요 (${lockSeconds}초 남음)`
            : error || ""}
        </div>

        {/* Tactile Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {keypad.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => pushDigit(d)}
              disabled={isLocked}
              className="flex h-13 items-center justify-center rounded-2xl border border-[#EAE0CE] bg-white font-display text-xl font-extrabold text-[#2D221A] shadow-xs transition-all hover:bg-orange-50 active:scale-95 disabled:opacity-45"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits("");
              setError(null);
            }}
            disabled={isLocked}
            className="flex h-13 items-center justify-center rounded-2xl text-xs font-bold text-[#8C7766] hover:bg-[#F4EAD8] disabled:opacity-45"
          >
            지움
          </button>
          <button
            type="button"
            onClick={() => pushDigit("0")}
            disabled={isLocked}
            className="flex h-13 items-center justify-center rounded-2xl border border-[#EAE0CE] bg-white font-display text-xl font-extrabold text-[#2D221A] shadow-xs transition-all hover:bg-orange-50 active:scale-95 disabled:opacity-45"
          >
            0
          </button>
          <button
            type="button"
            onClick={popDigit}
            disabled={isLocked}
            aria-label="한 자리 지우기"
            className="flex h-13 items-center justify-center rounded-2xl text-[#5C4B3E] hover:bg-[#F4EAD8] active:scale-95 disabled:opacity-45"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Forgot PIN Help */}
        <div className="mt-4 border-t border-[#EFE4D2] pt-3 text-center">
          <button
            type="button"
            onClick={() => setShowForgotHelp((v) => !v)}
            className="text-xs font-bold text-[#8C7766] underline-offset-2 hover:text-[#2D221A] hover:underline"
          >
            비밀번호를 잊으셨나요?
          </button>
          {showForgotHelp && (
            <div className="mt-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-left">
              <p className="text-[11px] leading-relaxed text-rose-900">
                모든 설정은 서버가 아닌 이 기기(localStorage)에만 저장됩니다. 비밀번호를 잊으셨다면 기기 데이터를 초기화하여 처음부터 다시 설정할 수 있어요.
              </p>
              <button
                type="button"
                onClick={handleResetClick}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                기기 데이터 초기화하기
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
