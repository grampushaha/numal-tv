<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project Rules (AGENTS.md)

## 1. Project Overview

- 프로젝트명: 넘알 TV (`numal_tv`)
- 한 줄 목적: 4세·6세 아이와 부모가 넘버블럭스(한/영)·알파블럭스 총 280편을 기기별 독립 상태로 시청·가림 관리하고, 학습자료 열람/추가 및 플레이스토어(TWA)·쿠팡파트너스 수익화까지 확장 가능한 전용 영상 플레이어
- 기술 스택: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, `lucide-react`, `localStorage` + `IndexedDB`, PWA + Android TWA (Bubblewrap)

## 2. Core Reference Docs

- 제품 요구사항 및 범위: `docs/PRD.md`
- 시스템 구조 및 데이터 흐름: `docs/architecture.md`
- 현재 진행 상태 및 백로그: `docs/status.md`

## 3. Common Commands

- 로컬 개발 서버 실행: `npm run dev`
- 타입 체크: `npx tsc --noEmit`
- 프로덕션 빌드 검증: `npm run build`
- 린트 및 코드 스타일 검사: `npm run lint`
- 구글 시트 데이터 재동기화 (280편): `node scripts/sync-sheets.mjs`

## 4. Hard Constraints (절대 준수 지침)

- `.env` 및 실제 API Key·토큰·서명 키스토어 정보는 코드나 문서에 하드코딩하지 않으며 커밋 대상에서 제외한다.
- 사용자 개인 상태(아이 이름, 부모 4자리 PIN, 온보딩 완료 여부, 가림 목록, 시청 완료, 즐겨찾기, 기본 언어, 하루 시청 제한)와 개인 학습자료는 **기본적으로 각 로컬 기기(`localStorage` + `IndexedDB`)** 에만 독립 저장한다. 단, 사용자가 부모 설정의 **`기기 동기화`** 탭에서 무가입 8자리 동기화 코드를 명시적으로 생성·연결한 경우에 한해 `SHA-256(code)` 경로 및 AES-256-GCM 암호화 형태로 Vercel Blob Private Store에 저장·병합할 수 있다(코드 원문 및 계정 정보 서버 미저장).
- 쿠팡파트너스 등 외부 상업·제휴 링크는 Google Play 가족 정책 준수를 위해 반드시 **부모 게이트(4자리 PIN 통과 후)** 내부에서만 노출하며, 공정위 대가성 문구를 함께 표기한다.
- 공식 유튜브 단일 링크가 없는 에피소드(현재 알파블럭스 9편)는 아이 화면에서 기본 숨김 처리하고 부모 모드에서만 `'영상 준비 중'` 배지와 함께 표시한다.
- 명시적 요청 없이 기존에 정상 작동 중인 파일이나 디렉터리 구조를 임의로 리팩토링하지 않는다.

## 5. Done Definition (완료 정의)

- 작업 단위 완료 시 `npx tsc --noEmit`, `npm run build`, 실제 동작 검증(브라우저/기기 확인)을 통과하고 `docs/status.md`의 현황을 최신화해야 완료로 인정한다.
