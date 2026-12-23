import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "개인정보처리방침 — NUMAL TV",
  description:
    "NUMAL TV(넘알티비)의 개인정보 처리, 기기 로컬 저장, 선택적 암호화 기기 동기화 및 삭제 기준을 안내합니다.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1915]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-[#EFE4D2] bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png?v=2"
              alt="NUMAL TV 앱 아이콘"
              className="h-9 w-9 rounded-xl object-cover shadow-[0_2px_8px_rgba(249,87,43,0.16)] ring-1 ring-black/5"
            />
            <span className="font-display text-lg font-black tracking-tight text-[#1F1915]">
              NUMAL TV
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5D5BC] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#3B2E24] transition-colors hover:bg-[#F4EAD8] sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            NUMAL TV로 돌아가기
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="rounded-3xl border border-[#EFE4D2] bg-white p-6 shadow-[0_4px_20px_rgba(31,25,21,0.04)] sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#F9572B]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#F9572B]">
                PRIVACY POLICY · v1.1
              </p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#1F1915] sm:text-3xl">
                NUMAL TV 개인정보처리방침
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B5D52]">
                NUMAL TV(넘알티비)는 4세·6세 유아와 보호자가 함께 사용하는 넘버블럭스·알파블럭스 전용 영상 플레이어입니다. 본 방침은 앱의 현재(v1.1) 실제 동작 방식을 기준으로 데이터 저장·동기화·삭제 기준을 투명하게 안내합니다.
              </p>
              <p className="mt-2 inline-block rounded-full bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#6B5D52]">
                시행일: 2026-12-23
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#3B2E24]">
            {/* 1 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                1. 개인정보 미수집 및 무가입 원칙
              </h2>
              <p className="mt-2">
                NUMAL TV는 회원가입과 로그인 절차 없이 이용할 수 있으며, 사용자의 <strong>이메일, 전화번호, 실명, 계정 ID, 주소, 위치 정보, 광고 ID</strong> 등 개인을 식별할 수 있는 계정 정보를 수집하거나 요구하지 않습니다.
              </p>
            </section>

            {/* 2 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                2. 기본 로컬 저장 (기기 독립 동작)
              </h2>
              <p className="mt-2">
                사용자가 기기 간 동기화를 직접 연결하지 않은 기본 상태에서는 모든 이용 정보가 외부 서버로 전송되지 않고, 사용 중인 기기의 브라우저 내부 저장소에만 독립적으로 저장됩니다.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] text-[#4A3B30]">
                <li>
                  <strong>브라우저 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">localStorage</code></strong>{" "}
                  (<code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">numal_tv_device_state_v1</code>): 아이 이름(별명), 4자리 부모 설정 PIN, 가림 목록, 시청 완료 기록, 즐겨찾기 목록, 넘버블럭스 기본 재생 언어, 하루 시청 제한 편수 및 당일 시청 횟수
                </li>
                <li>
                  <strong>브라우저 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">IndexedDB</code></strong>{" "}
                  (<code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">numal_tv_materials_db</code>): 보호자가 기기에 직접 업로드한 개인 학습자료 파일(PDF·이미지, 최대 25MB)
                </li>
              </ul>
            </section>

            {/* 3 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                3. 선택적 무가입 기기 간 동기화
              </h2>
              <p className="mt-2">
                보호자가 <strong>부모 설정 → 기기 동기화</strong> 탭에서 8자리 동기화 코드(<code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">XXXX-XXXX</code>)를 직접 생성하거나 입력해 연결한 경우에 한해 기기 간 동기화 기능이 동작합니다.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] text-[#4A3B30]">
                <li>
                  <strong>코드 원문 및 계정 정보 미저장</strong>: 서버에는 8자리 동기화 코드 원문이나 계정 정보가 저장되지 않으며, 코드의 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">SHA-256</code> 해시값으로 생성된 경로에만 데이터가 격리 저장됩니다.
                </li>
                <li>
                  <strong>암호화 저장 및 전송</strong>: 동기화되는 설정·가림·시청 완료·즐겨찾기·아이 이름·부모 PIN 등 상태 데이터는 <strong>AES-256-GCM</strong> 방식으로 암호화되어 <strong>Vercel Blob Private Store</strong>(비공개 저장소)에 저장됩니다. 보호자가 추가한 개인 학습자료 파일도 동일한 비공개 해시 경로에 저장되며, 모든 통신은 <strong>HTTPS</strong>로 암호화되어 전송됩니다.
                </li>
                <li>
                  <strong>연결 해제 및 서버 데이터 영구 삭제</strong>: <strong>이 기기 연결 해제</strong>를 누르면 해당 기기의 로컬 데이터는 유지한 채 동기화만 즉시 중단됩니다. <strong>동기화 그룹 완전 삭제</strong>를 누르면 서버(Vercel Blob Private Store)에 저장된 암호화 상태 데이터와 개인 학습자료 파일이 즉시 영구 삭제됩니다.
                </li>
              </ul>
            </section>

            {/* 4 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                4. 제3자 서비스 이용
              </h2>
              <p className="mt-2">
                NUMAL TV는 자체 영상 파일을 재호스팅하지 않고 공식 유튜브 임베드를 통해 에피소드를 제공합니다. 또한 웹 호스팅 및 선택적 동기화 저장을 위해 아래 외부 인프라를 사용합니다.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] text-[#4A3B30]">
                <li>
                  <strong>YouTube / Google</strong>: 에피소드 영상 재생 시 개인정보 보호 강화 모드인{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">youtube-nocookie.com</code> 임베드를 사용하며, 에피소드 썸네일은{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">i.ytimg.com</code>에서 불러옵니다. 해당 요청 시 YouTube/Google의 개인정보처리방침 및 서비스 약관이 적용됩니다.
                </li>
                <li>
                  <strong>Vercel (호스팅 및 Private Blob 저장소)</strong>: 앱 서비스 호스팅 및 사용자가 동기화를 명시적으로 활성화한 경우의 비공개 저장소 운영에 사용됩니다.
                </li>
              </ul>
            </section>

            {/* 5 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                5. 광고 · 추적 · 외부 결제 미사용
              </h2>
              <p className="mt-2">
                현재 버전(v1.1)의 NUMAL TV는 <strong>광고 SDK, 제3자 행동 추적·분석 도구, 인앱 결제, 외부 상업·제휴 링크를 일절 사용하지 않습니다.</strong>
              </p>
              <p className="mt-2 text-[13px] text-[#6B5D52]">
                향후 교구 추천 등 외부 링크 기능이 추가될 경우에도 Google Play 아동·가족 정책을 준수하여 4자리 부모 설정 PIN 게이트 내부에만 배치하며, 변경 전 본 개인정보처리방침을 사전에 갱신하고 공지합니다.
              </p>
            </section>

            {/* 6 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                6. 보호자 통제 및 데이터 삭제 방법
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-[#4A3B30]">
                <li>
                  <strong>부모 게이트 보호</strong>: 아이 이름 변경, 가림 영상 복원, 학습자료 업로드·삭제, 기기 동기화, 데이터 초기화 등 모든 관리 기능은 <strong>4자리 부모 PIN</strong>을 통과해야만 접근할 수 있습니다(5회 연속 오입력 시 30초 일시 잠금).
                </li>
                <li>
                  <strong>기기 내 데이터 즉시 삭제</strong>: <strong>부모 설정 → 기본 · 프로필 → 기기 데이터 초기화</strong>를 실행하면 해당 기기의 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">localStorage</code> 설정·기록과 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">IndexedDB</code> 개인 학습자료가 즉시 모두 삭제됩니다.
                </li>
                <li>
                  <strong>서버 동기화 데이터 즉시 삭제</strong>: 동기화를 연결한 경우 <strong>부모 설정 → 기기 동기화 → 동기화 그룹 완전 삭제</strong>를 실행하면 서버의 암호화 상태 및 업로드된 학습자료 파일이 즉시 영구 삭제됩니다.
                </li>
              </ul>
            </section>

            {/* 7 */}
            <section className="rounded-2xl border border-[#EFE4D2] bg-[#FAF7F2]/60 p-5">
              <h2 className="text-base font-black text-[#1F1915]">
                7. 시행일 · 방침 변경 및 문의처
              </h2>
              <ul className="mt-2 space-y-1.5 text-[13px] text-[#3B2E24]">
                <li>
                  <strong>시행일</strong>: 2026년 12월 23일 (v1.1 기준)
                </li>
                <li>
                  <strong>변경 안내</strong>: 법령 변경이나 기능 추가에 따라 본 방침이 변경될 경우, 이 페이지의 시행일과 변경 내용을 갱신하여 공개합니다.
                </li>
                <li className="pt-1">
                  <strong>문의처</strong>:{" "}
                  <a
                    href="mailto:npng_diary@naver.com"
                    className="font-bold text-[#F9572B] underline decoration-[#F9572B]/40 underline-offset-2 transition-colors hover:text-[#D9431A]"
                  >
                    npng_diary@naver.com
                  </a>
                </li>
              </ul>
            </section>
          </div>

          {/* Bottom Back Link */}
          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#EFE4D2] pt-6 sm:flex-row">
            <p className="text-xs font-medium text-[#8C7766]">
              © 2026 NUMAL TV (넘알티비)
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F9572B] px-5 py-2.5 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-[#E14A20]"
            >
              <ArrowLeft className="h-4 w-4" />
              NUMAL TV로 돌아가기
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
