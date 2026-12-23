# System Architecture

## 1. High-Level Structure

- **Frontend (화면 / PWA)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. 정적 배포(Vercel 권장) 가능한 반응형 웹앱이자 설치형 PWA
- **Static Catalog & Shared Assets (공용 읽기 전용 데이터)**:
  - `src/data/episodes.json`: 넘버블럭스 189편 + 알파블럭스 91편 = 총 280편 카탈로그
  - `src/data/shared-materials.json` + `public/materials/<episodeId>/`: 제작자가 배포하는 공용 학습자료(PDF/이미지)
- **Local Device Storage (기기별 완전 독립 저장소)**:
  - `localStorage` (`numal_tv_device_state_v1`): 아이 이름, 4자리 부모 PIN, 온보딩 완료 여부, 가림 목록, 시청 완료, 즐겨찾기, 기본 언어, 하루 시청 제한
  - `IndexedDB` (`numal_tv_materials_db`, objectStore `materials`): 각 기기에서 부모가 추가로 올린 학습자료 파일(`Blob`)과 메타데이터
- **Backend / API (선택적 무가입 동기화, v1.1)**:
  - 미연결 기본 상태에서는 서버 호출 없이 100% 로컬(`localStorage` + `IndexedDB`) 동작.
  - 사용자가 부모 설정의 `기기 동기화`에서 8자리 코드를 연결한 경우에만 `/api/sync/state`, `/api/sync/materials/upload`, `/api/sync/materials/file` 라우트를 통해 **Vercel Blob Private Store(서울 `icn1`)** 에 `SHA-256(code)` 경로 + AES-256-GCM 암호화 상태로 저장·동기화(로컬 개발 시 `.next/cache/numal-sync-dev/` 폴백).
  - `public/sw.js`는 `/api/` 경로를 캐시하지 않고 네트워크 직통 처리한다.
- **Automation / Sync (로컬 동기화 스크립트)**:
  - `scripts/sync-sheets.mjs`: `gsheets` CLI로 구글 시트 3종을 읽어 `src/data/episodes.json`으로 변환·검증
- **Android Wrapper (Google Play Store 출시)**:
  - Bubblewrap CLI 기반 **TWA (Trusted Web Activity)** 패키징 → 배포된 HTTPS PWA를 Android AAB로 감싸 Play Store에 등록. `public/.well-known/assetlinks.json`으로 도메인 소유권 검증

## 2. Directory Layout

```text
numal_tv/
├── AGENTS.md                        # 앱별 자동 규칙서 (파일명 고정)
├── docs/
│   ├── PRD.md                       # v1.0 제품 요구사항 정의서
│   ├── architecture.md              # 시스템 구조 및 데이터 흐름
│   └── status.md                    # 진행 현황판, v1.1 백로그, ADR
├── scripts/
│   └── sync-sheets.mjs              # 구글 시트 -> src/data/episodes.json 동기화
├── public/
│   ├── manifest.json                # PWA 웹 앱 매니페스트 (4~5단계 추가)
│   ├── sw.js                        # 앱 셸 캐싱 서비스워커 (4~5단계 추가)
│   ├── icons/                       # 192 / 512 / maskable 아이콘 (5단계 추가)
│   ├── materials/                   # 제작자 공용 배포 학습자료 원본 (<episodeId>/)
│   └── .well-known/
│       └── assetlinks.json          # Android TWA 디지털 자산 링크 템플릿
├── src/
│   ├── app/                         # Next.js App Router 레이아웃·페이지·전역 스타일
│   ├── components/                  # Header, FilterBar, EpisodeCard, VideoPlayerModal,
│   │                                # OnboardingModal, PinModal, ParentSettingsModal,
│   │                                # MaterialViewerModal 등
│   ├── data/
│   │   ├── episodes.json            # 통합 에피소드 카탈로그 (280편)
│   │   └── shared-materials.json    # 공용 학습자료 목록 메타데이터
│   ├── lib/
│   │   ├── device-storage.ts        # localStorage 기기별 상태 관리 (4단계 구현)
│   │   └── materials-db.ts          # IndexedDB 기기별 학습자료 저장소 (5단계 구현)
│   └── types/
│       └── episode.ts               # 공통 타입 및 시즌/레벨/연령 메타
└── .env.example                     # 환경변수 이름표 (필요 시 확장)
```

## 3. Data Flow

1. **카탈로그 수집·갱신 (제작자 빌드 타임)**
   - Google Sheets 3종 → `node scripts/sync-sheets.mjs` → YouTube ID 추출 및 `hasVideo` 판정 → `src/data/episodes.json`(280편) 생성 → 배포 반영
2. **기기별 시청·가림·프로필 (런타임 로컬)**
   - 사용자 입력(아이 이름, PIN, 가리기/복원, 시청 완료, 즐겨찾기, 언어, 일일 제한) → `src/lib/device-storage.ts` → `localStorage` 즉시 저장 → UI 리렌더링 (타 기기에 전혀 영향 없음)
3. **에피소드 필터링 및 재생**
   - `episodes.json` + `localStorage.hiddenIds` + `parentMode` → 아이 모드(`!hidden && hasVideo`) / 부모 모드(전체 + 상태 배지) 필터링 → `youtube-nocookie.com/embed/{videoId}` 재생
4. **학습자료 공용 + 기기별 병행**
   - 공용 자료(`shared-materials.json` → `/materials/...`)와 개인 자료(`IndexedDB` Blob → ObjectURL)를 `episodeId` 기준으로 병합해 `VideoPlayerModal` 및 `MaterialViewerModal`에서 열람·인쇄·다운로드

> 쿠팡파트너스 등 수익화 팝업·추천 교구 흐름은 `v1.1` 백로그로 이관되어 v1.0 아키텍처에서는 제외합니다.

## 4. External Services & Env Vars

- **Google Sheets (동기화 시점)**: `gsheets` CLI (런타임 앱에서는 호출하지 않음, 별도 API 키 불필요)
- **YouTube Embed / Thumbnails**: `https://www.youtube-nocookie.com/embed/...`, `https://i.ytimg.com/vi/...`
- **Hosting & Storage**: Vercel HTTPS 프로덕션(`https://numal-tv.vercel.app`) + Vercel Blob Private Store (`numal-tv-sync`, 서울 `icn1`)
- **Google Play Console (출시 예정)**: Android TWA Digital Asset Links (`public/.well-known/assetlinks.json`에 패키지명 + SHA-256 인증서 지문 설정)
- **Env Vars (`.env.example`)**: 공개 변수 `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TWA_PACKAGE_NAME` 및 선택적 서버 변수 `BLOB_READ_WRITE_TOKEN`(Vercel Store 연결 시 자동 주입, 로컬 미설정 시 `.next/cache/numal-sync-dev/` 폴백)
