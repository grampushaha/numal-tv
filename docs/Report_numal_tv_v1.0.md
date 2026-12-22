# NUMAL TV (`numal_tv`) 프로젝트 완료보고서 (v1.0)

- **프로젝트명**: NUMAL TV (`numal_tv`)
- **최종 배포 버전 / 일자**: `v1.0` / `2026-12-23`
- **프로덕션 URL**: https://numal-tv.vercel.app
- **GitHub 저장소**: https://github.com/grampushaha/numal-tv
- **주 사용 대상**: 4세·6세 유아 및 보호자(부모)
- **기술 스택**: Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 5, Tailwind CSS 4.3.3, `lucide-react` 1.95.0, 브라우저 `localStorage` + `IndexedDB`, PWA + Android TWA (Bubblewrap 준비)

---

## 1. Product Overview

- **개발 배경 및 해결 목표**: 4세·6세 자녀가 넘버블럭스(한국어·영어)와 알파블럭스를 안전하게 시청할 수 있도록 유튜브 추천 알고리즘과 무관한 전용 에피소드 플레이어를 구축했다. 부모는 각 가정·기기별로 불필요한 에피소드를 가리고 복원할 수 있으며, 에피소드별 학습자료(활동지 PDF·이미지)를 함께 열람하거나 기기에 직접 추가할 수 있다.
- **핵심 설계 원칙**:
  - **계정·서버 DB 없는 기기별 완전 독립 상태**: 아이 이름, 4자리 부모 PIN, 가림 목록, 시청 완료, 즐겨찾기, 기본 언어, 하루 시청 제한은 모두 브라우저 `localStorage`에만 저장된다.
  - **Google Play 가족 정책 대응**: v1.0은 무광고·무결제·무외부 상업 링크로 구성되었으며, 추후 `v1.1+` 수익화(쿠팡파트너스 등) 도입 시 4자리 PIN 부모 게이트 내부 + 공정위 대가성 문구 표기 규칙을 `AGENTS.md`에 고정했다.
  - **단일 링크 미제공 에피소드 보호**: 공식 유튜브 단일 링크가 없는 알파블럭스 9편은 `hasVideo: false`로 구분하여 아이 화면·이어보기·섞기에서 자동 제외하고, 부모 모드에서만 `'영상 준비 중'` 배지로 표시한다.
- **콘텐츠 규모 (`src/data/episodes.json` 실측)**:
  - 전체 **280편**
  - 넘버블럭스: **189편** (한국어 공식 링크 보유 **119편**, 영어 공식 링크 보유 **189편**, 링크 누락 **0편**)
  - 알파블럭스: **91편** (재생 가능 **82편**, 공식 단일 링크 미제공 `'영상 준비 중'` **9편**)

---

## 2. Key Features

### 2.1 v1.0 구현 기능 명세

| 기능 영역 | 구현 모듈 | 상세 동작 |
|---|---|---|
| 구글 시트 동기화 | `scripts/sync-sheets.mjs` | Google Sheets 3종에서 에피소드 메타·YouTube 11자리 ID 추출, `hasVideo` 판정, 연령 태그 매핑, 중복/개수 검증 후 `src/data/episodes.json`(280편) 생성 |
| 기기별 첫 온보딩 | `src/components/OnboardingModal.tsx` | `onboardingCompleted === false`일 때 표시. 아이 이름(최대 12자) + 부모 4자리 PIN 2회 입력 검증. `나중에 설정하기` 선택 시 기본값(`우리 아이`, `0000`)으로 진입 |
| 기기별 독립 상태 | `src/lib/device-storage.ts` | `localStorage` 키 `numal_tv_device_state_v1`에 `DeviceState` 저장. 타 기기·다른 브라우저 프로필에 영향 없음. 접근 불가/용량 초과 시 메모리 fallback 및 상단 경고 배너 표시 |
| 반응형 스트리밍 UI | `src/components/Header.tsx`, `FilterBar.tsx`, `EpisodeCard.tsx`, `EpisodeListRow.tsx` | 모바일 2열·태블릿 3열·PC 4열 카드 그리드 및 목록형 전환. 슬라이딩 시리즈 탭(`넘버블럭스`/`알파블럭스`), 시즌/레벨 가로 레일, 연령 select(`전체 연령`, `4세 추천`, `6세 핵심`, `6세 심화`, `초1~2 권장`), `즐겨찾기`/`학습자료`/`가림만` 필터, 검색, `한`/`EN` 기본 언어 전환, `섞어 보기`/`이어보기` |
| 전용 비디오 플레이어 | `src/components/VideoPlayerModal.tsx` | `youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1&autoplay=1&playsinline=1` 임베드 재생. 한/영 동시 보유 편 상단 즉시 전환, `이전 편`/`한 번 더`/`다음 편`, `즐겨찾기`/`봤어요`/`앞으로 가리기`, 하루 시청 제한 도달 시 `'오늘은 여기까지!'` 화면, `hasVideo: false` 편 `'공식 채널 단일 영상 준비 중'` 안내 |
| 가림 처리 & 되돌리기 | `src/components/AppShell.tsx`, `EpisodeCard.tsx`, `EpisodeListRow.tsx` | 아이/부모 모드에서 즉시 `hiddenIds` 추가 및 하단 중앙 **6초 `되돌리기` 토스트**. 부모 모드에서 점선 테두리·회색 썸네일·`가림됨` 배지·`다시 보이기` 버튼 노출 |
| 4자리 PIN 부모 게이트 | `src/components/PinModal.tsx` | 온스크린 키패드 + 물리 키보드(숫자, `Backspace`, `Escape`) 지원. **5회 연속 오입력 시 30초 잠금**. `비밀번호를 잊으셨나요?` 토글에서 기기 데이터 초기화 안내 및 실행 |
| 부모 설정 관리(3탭) | `src/components/ParentSettingsModal.tsx` | `기본 · 프로필`(아이 이름 수정, 기본 언어, 하루 시청 제한/오늘 횟수 초기화, PIN 변경, 시청 기록 초기화, 기기 전체 데이터 초기화), `가린 영상 관리`(개별 복원/`모두 복원하기`), `학습자료 관리`(공용·내 기기 필터, 시리즈/에피소드 검색 기반 개인 자료 업로드, 삭제) |
| 공용 + 개인 학습자료 | `src/data/shared-materials.json`, `public/materials/`, `src/lib/materials-db.ts`, `MaterialViewerModal.tsx` | 공용 자료(`공용` 배지, 정적 파일 `/materials/...`, 전 기기 열람·인쇄·다운로드, 삭제 불가) + 개인 자료(`내 기기` 배지, IndexedDB `numal_tv_materials_db`, PDF/PNG/JPG/WEBP/GIF 최대 25MB, 부모 모드 추가·열람·인쇄·다운로드·삭제) |
| PWA & Android TWA 기반 | `public/manifest.json`, `public/sw.js`, `src/components/PwaRegistrar.tsx`, `public/.well-known/assetlinks.json`, `docs/deploy-twa-guide.md` | `display: standalone`, `theme_color: #F9572B`, `background_color: #FAF7F2`, 192/512/maskable/apple-touch 아이콘, 앱 셸 캐시 서비스워커(프로덕션 전용 등록), Digital Asset Links 템플릿 및 Bubblewrap 패키징 가이드 |

### 2.2 v1.1 백로그 (`docs/status.md` 기준, Feature Freeze 이후 검토)

- 공용 학습자료 업로드·동기화 자동화 (`public/materials/` 폴더 스캔 스크립트 `sync-materials.mjs` 또는 관리자 업로드 흐름)
- 쿠팡파트너스 추천 교구 팝업/탭 등 수익화 기능 (부모 게이트 PIN 내부 + 공정위 대가성 문구 + 설정 파일/원격 JSON 기반)
- 다중 자녀 프로필 전환 (첫째 6세 / 둘째 4세 모드별 자동 필터)
- 기기 간 설정 백업·복원 코드(JSON 내보내기/가져오기 또는 QR)
- 시청 시간·학습 주제별 주간 리포트
- 오프라인 숫자/파닉스 낱말 카드 미니 놀이

---

## 3. System Architecture

- **프론트엔드 / 호스팅**: Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 5, Tailwind CSS 4.3.3. Vercel(`https://numal-tv.vercel.app`)에 정적/클라이언트 중심 앱으로 배포.
- **런타임 백엔드 / API**: v1.0에서는 사용하지 않음. (초기 프로토타입의 서버 파일 저장 방식 `data/state.json`, `/api/*`는 기기별 독립 상태 요구사항과 충돌하여 4단계에서 제거 완료.)
- **정적 카탈로그 및 공용 자산**:
  - `src/data/episodes.json`: 280편 에피소드 메타데이터
  - `src/data/shared-materials.json` + `public/materials/<episodeId>/`: 제작자 공용 배포 학습자료
- **기기별 로컬 저장소**:
  - `localStorage` (`numal_tv_device_state_v1`): 프로필·PIN·가림·시청 완료·즐겨찾기·기본 언어·일일 제한
  - `IndexedDB` (`numal_tv_materials_db`, v1, objectStore `materials`): 기기별 개인 학습자료 `Blob` 및 메타데이터
- **Android 패키징 (선택 · 출시 시)**: Bubblewrap CLI 기반 TWA(`Trusted Web Activity`) + `public/.well-known/assetlinks.json` 도메인 검증.

### 디렉터리 구조

```text
numal_tv/
├── .env.example                           # 공개 환경변수 이름표 (필수 시크릿 없음)
├── AGENTS.md                              # 프로젝트 자동 규칙서
├── next.config.ts                         # unoptimized 이미지, /sw.js & assetlinks.json 헤더, Turbopack CSS 규칙
├── package.json                           # scripts (dev, build, start, lint) 및 의존성
├── docs/
│   ├── PRD.md                             # v1.0 제품 요구사항 정의서
│   ├── architecture.md                    # 시스템 구조 설계
│   ├── status.md                          # 진행 현황판, v1.1 백로그, ADR
│   ├── deploy-twa-guide.md                # Vercel 배포 · Bubblewrap TWA 출시 · 실기기 검증 가이드
│   ├── Report_numal_tv_v1.0.md            # 본 완료보고서
│   └── UserManual_numal_tv_v1.0.md        # 실사용자용 앱 사용 매뉴얼
├── scripts/
│   └── sync-sheets.mjs                    # Google Sheets 3종 -> src/data/episodes.json 동기화
├── public/
│   ├── manifest.json                      # PWA 매니페스트
│   ├── sw.js                              # 경량 앱 셸 서비스워커
│   ├── icons/                             # apple-touch-icon, icon-192, icon-512, icon-maskable-512, numal-tv-icon
│   ├── materials/
│   │   └── nb-S01E01/
│   │       └── nb-S01E01-one-activity.pdf # 공용 학습자료 샘플
│   └── .well-known/
│       └── assetlinks.json                # Android TWA Digital Asset Links 템플릿
└── src/
    ├── app/
    │   ├── layout.tsx                     # Nunito/Noto Sans KR, metadata/viewport, PwaRegistrar 마운트
    │   ├── page.tsx                       # 정적 JSON(episodes, sharedMaterials) 로드 후 AppShell 전달
    │   └── globals.css                    # Tailwind v4 테마 토큰 및 모션(pressable, series-pill, toast-in 등)
    ├── components/
    │   ├── AppShell.tsx                   # 전역 클라이언트 상태, 필터링, 저장소 연동, 모달/토스트 오케스트레이션
    │   ├── Header.tsx                     # 로고/아이 이름, 시리즈 슬라이딩 탭, 검색, 부모 모드 버튼/배너
    │   ├── FilterBar.tsx                  # 시즌/레벨 레일, 연령 select, 즐겨찾기/학습자료/가림만, 한/EN, 뷰/섞기/이어보기
    │   ├── EpisodeCard.tsx                # 16:9 썸네일 카드형 UI, 상태 배지, 경량 아이콘 액션
    │   ├── EpisodeListRow.tsx             # 목록형 행 UI, 요약/주제 표시, 상태 배지 및 아이콘 액션
    │   ├── OnboardingModal.tsx            # 최초 1회 아이 이름 + 4자리 PIN 설정 모달
    │   ├── PinModal.tsx                   # 4자리 PIN 검증(5회/30초 잠금) + 기기 초기화 안내
    │   ├── ParentSettingsModal.tsx        # 3탭(기본 · 프로필 / 가린 영상 관리 / 학습자료 관리)
    │   ├── VideoPlayerModal.tsx           # youtube-nocookie 임베드, 한/영 전환, 학습 가이드, 자료 목록/업로드
    │   ├── MaterialViewerModal.tsx        # PDF iframe / 이미지 미리보기, 인쇄/새 창/다운로드/삭제
    │   └── PwaRegistrar.tsx               # 프로덕션 환경 Service Worker 등록
    ├── data/
    │   ├── episodes.json                  # 통합 카탈로그 280편
    │   └── shared-materials.json          # 공용 학습자료 메타데이터
    ├── lib/
    │   ├── device-storage.ts              # localStorage 상태 입출력 및 순수 상태 전이 함수
    │   └── materials-db.ts                # IndexedDB 개인 학습자료 CRUD 및 파일 유효성 검사
    └── types/
        └── episode.ts                     # Episode, SharedMaterial, LocalMaterialRecord, MaterialItem, DeviceState 타입 및 메타
```

---

## 4. User Workflow

1. **최초 진입 (`OnboardingModal.tsx`)**: 브라우저에서 `https://numal-tv.vercel.app` 접속 → `state.onboardingCompleted === false`이면 온보딩 모달 자동 표시 → 아이 이름(1~12자)·4자리 PIN(2회 확인) 입력 후 `시작하기` 또는 `나중에 설정하기`(기본값 `우리 아이` · `0000`).
2. **아이 모드 탐색 및 시청**:
   - 상단 `NUMAL TV` 옆에 설정된 아이 이름 표시.
   - `넘버블럭스` / `알파블럭스` 전환 → 시즌/레벨 가로 레일 → 연령/즐겨찾기/학습자료 필터 및 검색.
   - 노출 기준: `!hiddenSet.has(ep.id) && ep.hasVideo` (가린 영상과 영상 준비 중 9편 제외).
   - 카드/목록 클릭 → `VideoPlayerModal` 오픈 → 한/영 동시 보유 시 `🇰🇷 한국어판` / `🇬🇧 영어판` 즉시 전환 → `이전 편` / `한 번 더` / `다음 편` 조작.
   - 카드 눈 가림 아이콘 또는 플레이어 `앞으로 가리기` 클릭 → 즉시 숨김 및 하단 **6초 `되돌리기` 토스트**.
3. **부모 설정 모드 (`PinModal.tsx` → `Header` 배너 / `ParentSettingsModal.tsx`)**:
   - 헤더 `부모 설정`(또는 플레이어 `부모 모드에서 업로드`, 필터 바 `가림 N`) 클릭 → 4자리 PIN 입력 → `parentMode = true`.
   - 상단 에메랄드 배너에 `가린 영상 N편 · 영상 준비 중 9편` 안내 표시, 그리드/목록에 숨겨진 영상 모두 노출.
   - `설정 관리` 클릭 → `기본 · 프로필` / `가린 영상 관리` / `학습자료 관리` 3탭 조작.
   - `종료` 또는 `아이 모드로 돌아가기` 클릭 시 즉시 아이 모드 복귀(`onlyHidden` 자동 해제).
4. **학습자료 열람·관리 (`MaterialViewerModal.tsx`)**:
   - 카드 클립 아이콘 또는 플레이어 하단 `이 에피소드 학습자료` 섹션에서 `공용` / `내 기기` 배지로 구분된 자료 클릭 → `보기`, `인쇄`, `새 창`, `다운로드`.
   - 부모 모드에서 `내 기기` 자료에 한해 삭제 및 신규 업로드(PDF/이미지, 최대 25MB) 가능.

---

## 5. Data Workflow

### 5.1 카탈로그 파이프라인 (`scripts/sync-sheets.mjs` → `src/data/episodes.json`)

- **소스 스프레드시트 ID (빌드 타임 동기화 전용)**:
  - 넘버블럭스 S1~S5 (`전체목록!A1:L200`): `1oLNcjqvqkQqRpHPOr7btXg4fHMXftzimw_UPRc5Ak2Q`
  - 넘버블럭스 S6~S9·SP (`심화_S6이상!A1:K100`): `1U7AijyeAp2cOAFC_w93CB0f2vbo9qNORqWbzSS-sTsA`
  - 알파블럭스 L1~L5 (`알파블럭스_L1-L5!A1:K120`): `1PXcwtiFMm4Js36WU-lcUCAV5bcuoem3YwuinhGQzKvo`
- **변환 규칙**: `/tmp/*.json` 캐시가 있으면 우선 사용하고, 없으면 `gsheets readonly read <id> <range> --json` 실행 → YouTube 11자리 ID 추출 → `hasVideo = Boolean(youtubeKoId || youtubeEnId)` 계산 → `mapAgeTiers()`로 `age4` / `age6_core` / `age6_deep` / `elem` 매핑 → 중복 ID 및 편수(`NB 189 + AB 91 = 280`, NB 누락 `0`, AB 누락 최대 `9`) 검증 후 `src/data/episodes.json` 저장.
- **`Episode` 스키마 (17개 필드)**: `id`, `series`, `group`, `groupLabel`, `episodeCode`, `episodeNum`, `order`, `titleKo`, `titleEn`, `topic`, `summary`, `recommendLabel`, `ageTiers`, `youtubeKoId`, `youtubeEnId`, `hasVideo`, `note`.

### 5.2 기기별 상태 영속화 (`src/lib/device-storage.ts`)

- **저장 키**: `DEVICE_STATE_STORAGE_KEY = "numal_tv_device_state_v1"` (`window.localStorage`)
- **`DeviceState` 스키마 (10개 필드)**:
  - `version`: `1`
  - `onboardingCompleted`: `boolean` (기본 `false`)
  - `childName`: `string` (기본 `""`, 최대 12자)
  - `parentPin`: `string` (기본 `"0000"`, `/^\d{4}$/`)
  - `hiddenIds`: `string[]` (기본 `[]`, 중복 제거 정규화)
  - `watchedIds`: `string[]` (기본 `[]`)
  - `favoriteIds`: `string[]` (기본 `[]`)
  - `defaultLanguage`: `"ko" | "en"` (기본 `"ko"`)
  - `dailyLimit`: `number | null` (기본 `null`)
  - `todayWatchLog`: `{ date: string; count: number }` (날짜가 오늘 `YYYY-MM-DD`와 다르면 `0`으로 자동 리셋)
- **주요 함수**: `loadDeviceState`, `saveDeviceState`, `clearDeviceState`, `completeOnboarding`, `skipOnboarding`, `toggleHiddenEpisode`, `restoreAllHiddenEpisodes`, `toggleWatchedEpisode`, `toggleFavoriteEpisode`, `incrementTodayWatch`, `resetTodayWatch`, `resetWatchedHistory`, `updateDeviceSettings`, `changeParentPin`, `verifyParentPin`.
- 모든 변경은 `AppShell.tsx`의 `commitState()`에서 `stateRef.current` + React `state` + `localStorage`를 동기적으로 갱신한다.

### 5.3 학습자료 병합 흐름 (`shared-materials.json` + `src/lib/materials-db.ts`)

- **공용 자료 (`SharedMaterial`)**: `src/data/shared-materials.json` 배열을 `src/app/page.tsx`에서 `AppShell`로 직전달. 현재 등록 1건: `shared-nb-S01E01-one-activity` (`nb-S01E01`, `url: "/materials/nb-S01E01/nb-S01E01-one-activity.pdf"`, `2452 bytes`, `source: "shared"`).
- **개인 자료 (`LocalMaterialRecord`)**:
  - IndexedDB DB명: `numal_tv_materials_db` (버전 `1`)
  - Object Store: `materials` (`keyPath: "id"`), 보조 인덱스: `episodeId` (`unique: false`)
  - 레코드 필드: `id` (`local-{timestamp}-{rand}`), `episodeId`, `title`, `fileName`, `mimeType`, `size`, `ext`, `blob: Blob`, `source: "local"`, `uploadedAt`
  - 주요 함수: `validateMaterialFile`, `openMaterialsDb`, `listAllLocalMaterials`, `listLocalMaterialsByEpisode`, `saveLocalMaterial`, `deleteLocalMaterial`, `clearAllLocalMaterials`, `createMaterialObjectUrl`, `revokeMaterialObjectUrl`, `localRecordToMaterialItem`.
- **병합 및 메모리 관리**: `AppShell.tsx`에서 `useEffect`로 IndexedDB 전체 레코드를 불러와 `blob:` ObjectURL을 생성하고 `localUrlsRef` 맵에 추적. 언마운트·개별 삭제·기기 전체 초기화 시 `revokeMaterialObjectUrl()`로 해제. `materialsByEpisode` `useMemo`에서 공용 자료 뒤에 개인 자료를 합쳐 `VideoPlayerModal` / `ParentSettingsModal` / `EpisodeCard` / `EpisodeListRow`에 전달한다.

---

## 6. Feature Guide

### 주요 상수·파라미터 제약

| 상수 / 설정 | 값 | 정의 위치 | 동작 설명 |
|---|---|---|---|
| `MAX_CHILD_NAME_LENGTH` | `12` | `src/lib/device-storage.ts` | 온보딩·프로필 아이 이름 최대 글자 수 |
| `DEFAULT_CHILD_NAME` | `"우리 아이"` | `src/lib/device-storage.ts` | 온보딩 건너뛰기/빈 이름 fallback |
| `DEFAULT_PIN` | `"0000"` | `src/lib/device-storage.ts` | 초기 4자리 PIN (변경 전까지 힌트 배지 표시) |
| `MAX_ATTEMPTS` / `LOCKOUT_SECONDS` | `5` / `30` | `src/components/PinModal.tsx` | 연속 오입력 5회 시 30초 입력 잠금 |
| `dailyLimit` 프리셋 | `null, 2, 3, 5, 7, 10` | `src/components/ParentSettingsModal.tsx` | 제한 없음 또는 하루 2~10편 제한. 아이 모드에서 `todayWatchCount > dailyLimit` 시 `'오늘은 여기까지!'` 화면 노출 |
| `MAX_MATERIAL_FILE_SIZE` | `25 * 1024 * 1024` (25MB) | `src/lib/materials-db.ts` | 개인 학습자료 업로드 최대 크기 |
| `MAX_MATERIAL_TITLE_LENGTH` | `80` | `src/lib/materials-db.ts` | 개인 학습자료 표시 제목 최대 글자 수 |
| 허용 파일 형식 | `PDF, PNG, JPG, JPEG, WEBP, GIF` | `src/lib/materials-db.ts` | MIME 타입(`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`) 및 확장자 이중 검증 |
| 토스트 표시 시간 | 일반 `3000ms` / 되돌리기 `6000ms` | `src/components/AppShell.tsx` | 가리기 시 `되돌리기` 버튼 포함 중앙 토스트 |
| `CACHE_NAME` | `"numal-tv-shell-v1"` | `public/sw.js` | 앱 셸 프리캐시(`/`, `/manifest.json`, 아이콘 3종). `/_next/static/`, `/icons/`, `/materials/`, `/manifest.json`은 stale-while-revalidate. cross-origin(YouTube 임베드/썸네일/폰트)은 가로채지 않음 |

### UI 특이사항 및 동작 규칙

- **`Header.tsx`**: 브랜드 타이틀은 `NUMAL TV`로 고정되고, `childName`이 있으면 오른쪽에 뱃지 형태로 노출된다(`max-w-[96px] truncate`).
- **`EpisodeCard.tsx` / `EpisodeListRow.tsx`**: 썸네일은 YouTube 공식 `hqdefault.jpg`(카드형) / `mqdefault.jpg`(목록형)을 사용하며 `youtubeEnId || youtubeKoId` 우선순위로 선택한다. `hasVideo === false`인 9편은 `영상 준비 중` 플레이스홀더로 표시된다.
- **`VideoPlayerModal.tsx`**: `limitReached` 조건은 `!parentMode && !bypassLimit && dailyLimit !== null && todayWatchCount > dailyLimit`이며, `한 편 더 보기` 클릭 시 현재 모달에서 `bypassLimit = true` 및 오늘 시청 횟수 초기화(`onResetTodayCount()`)를 수행한다.
- **`PwaRegistrar.tsx`**: `process.env.NODE_ENV === "production"`일 때만 `/sw.js`를 등록해 로컬 개발 환경 캐시 간섭을 방지한다.

---

## 7. Operation Guide

### 7.1 로컬 개발 및 검증 명령

```bash
npm run dev                  # 로컬 개발 서버 실행
npx tsc --noEmit             # TypeScript 타입 체크
npm run lint                 # ESLint 검사
npm run build                # 프로덕션 빌드 검증
node scripts/sync-sheets.mjs # 구글 시트 3종 -> src/data/episodes.json 재동기화 (280편)
```

### 7.2 환경변수 (`.env.example` 기준)

현재 필수 시크릿 키는 없다. 배포 도메인 및 Android TWA 패키징 시 아래 공개 변수만 필요에 따라 설정한다.

| 변수명 | 기본값 / 예시 | 용도 |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `(빈 값)` / `https://numal-tv.vercel.app` | 배포 HTTPS 도메인 메타 정보 |
| `NEXT_PUBLIC_TWA_PACKAGE_NAME` | `com.numaltv.app` | Android TWA 패키지명 |

### 7.3 Vercel 배포 및 헬스체크

- 프로덕션 URL: `https://numal-tv.vercel.app` (`main` 브랜치 푸시 연동 또는 `npx vercel --prod`)
- `next.config.ts` 응답 헤더:
  - `/sw.js`: `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /`
  - `/.well-known/assetlinks.json`: `Content-Type: application/json; charset=utf-8`
- 배포 후 HTTP 200 점검 대상 4개 경로: `/`, `/manifest.json`, `/sw.js`, `/.well-known/assetlinks.json`

### 7.4 공용 학습자료 추가 및 Android TWA 패키징

1. **공용 학습자료 추가**: PDF/이미지 파일을 `public/materials/<episodeId>/`에 배치 → `src/data/shared-materials.json` 배열에 `SharedMaterial` 항목 추가 → `npm run build` 확인 후 커밋·푸시(재배포 시 모든 기기에 자동 노출).
2. **Android TWA (Bubblewrap)**: 상세 절차는 `docs/deploy-twa-guide.md` 참조. 앱 저장소와 분리된 외부 폴더에서 `npx @bubblewrap/cli init --manifest https://numal-tv.vercel.app/manifest.json` 및 `build`를 실행하고, Play Console 앱 서명 키 **SHA-256 지문**을 `public/.well-known/assetlinks.json`의 `sha256_cert_fingerprints`에 반영 후 재배포한다. (현재 `assetlinks.json`에는 플레이스홀더 문자열이 들어 있다.)

---

## 8. Troubleshooting

### 8.1 개발·검증 중 해결된 주요 이슈

| 증상 | 원인 | 해결 조치 |
|---|---|---|
| 기기 A에서 가린 영상·설정이 기기 B에도 반영되는 구조 | 초기 프로토타입이 서버 파일 `data/state.json` 및 `/api/*` 라우트를 공유 사용 | 4단계에서 서버 저장 코드(`src/lib/storage.ts`, `src/app/api/*`, `data/`)를 제거하고 `localStorage` (`numal_tv_device_state_v1`) + `IndexedDB` (`numal_tv_materials_db`)로 전면 전환 |
| `TypeError: sharedMaterials is not iterable` | 리팩토링 전환 중 `AppShell`의 `sharedMaterials` prop 전달 불일치 | `src/app/page.tsx`에서 `sharedMaterialsData as SharedMaterial[]` 배열을 명시적으로 전달하고 `AppShell` `materialsByEpisode` 병합 안정화 |
| 모바일(390px) 카드 하단 버튼 세로 줄바꿈 · 토스트 오정렬 · 데스크톱 시즌 탭 잘림 | 좁은 카드 폭에 텍스트 버튼 다수 배치, Tailwind `-translate-x-1/2`와 keyframe `transform` 충돌 | 스트리밍 톤 경량 아이콘 액션 행 적용, 가로 스크롤 시즌 레일 정리, 토스트를 `inset-x-0 flex justify-center` 래퍼 기반 중앙 정렬로 변경 |

### 8.2 운영 중 발생 가능한 오류 대응 가이드

| 증상 | 원인 | 조치 방법 |
|---|---|---|
| 설정이 새로고침 후 유지되지 않고 상단 노란 경고 배너 표시 | 시크릿/개인정보 보호 모드, 브라우저 `localStorage` 차단 또는 용량 초과 | 일반 브라우저 창으로 전환하고 사이트 저장공간 권한·여유 공간을 확인 (`src/lib/device-storage.ts`가 메모리 fallback으로 앱 중단을 방지함) |
| 개인 학습자료 업로드 실패 (`QUOTA_EXCEEDED` / `UNSUPPORTED`) | 기기 저장공간 부족 또는 IndexedDB 미지원·차단 브라우저 | 불필요한 `내 기기` 자료 삭제, 최신 일반 브라우저 사용. 공용 자료 열람·인쇄·다운로드는 영향 없음 |
| `부모 설정` PIN 5회 오입력으로 30초 잠김 또는 PIN 분실 | 연속 오입력 보호 동작 / 로컬 전용 저장이라 원격 찾기 불가 | 30초 후 재시도. 분실 시 `PinModal` 하단 `비밀번호를 잊으셨나요?` → `기기 데이터 초기화하기` 실행 후 온보딩에서 재설정 (개인 자료·가림 기록 함께 삭제됨) |
| 업데이트 배포 후 구버전 정적 파일이 계속 보임 | `public/sw.js` 앱 셸 캐시(`numal-tv-shell-v1`) 유지 | `public/sw.js`의 `CACHE_NAME` 버전을 올려 재배포하거나 브라우저 사이트 데이터 캐시 삭제 후 새로고침 |
| 일부 에피소드(알파블럭스 9편)가 아이 화면에 안 보이거나 재생 불가 | 공식 유튜브 단일 링크 미제공(`hasVideo: false`) | 정상 동작. 부모 모드에서 `'영상 준비 중'` 배지로 확인 가능. 추후 구글 시트에 공식 링크가 추가되면 `node scripts/sync-sheets.mjs` 실행 후 재배포 |
| 영상 재생창이 검거나 재생 오류 | 인터넷 연결 끊김, YouTube 임베드 지역/네트워크 차단 | 오프라인에서는 앱 셸만 열리며 영상 스트리밍은 온라인 연결이 필요함. Wi-Fi/모바일 데이터 및 사내·학교 방화벽 차단 여부 확인 |
