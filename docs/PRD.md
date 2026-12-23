# 넘알 TV (`numal_tv`) PRD — v1.1

- 문서 버전: `v1.1`
- 최종 업데이트: `2026-12-23`
- 기준 단계: `v1.1 기능 확장 (무가입 기기 간 전체 동기화 + 접속 시 안내 팝업)`

---

## 1. Product Overview

- **프로젝트 목표**: 4세·6세 아이가 안전하게 넘버블럭스(한/영)와 알파블럭스 에피소드를 시청할 수 있는 전용 플레이어를 제공한다. 부모는 기기별로 불필요한 에피소드를 가리고, 에피소드별 학습자료를 함께 활용하며, 추후 Google Play Store(TWA) 출시까지 확장한다.
- **대상 사용자**: 유아(4세·6세) 및 함께 시청·관리하는 보호자(부모)
- **환경 제약**:
  - 반응형 웹(모바일 2열 · 태블릿 3열 · PC 4열 카드 그리드) + PWA + Android TWA(Bubblewrap) 기반 Google Play Store 패키징
  - 계정/로그인/클라우드 DB 없이 정적 카탈로그 + 기기별 브라우저 저장소(`localStorage`, `IndexedDB`)만으로 동작
  - Google Play 아동·가족(Families) 정책 준수: 추후 외부 구매·제휴 링크 도입 시에도 반드시 4자리 PIN 부모 게이트 뒤에만 노출
- **성공 지표**:
  1. 구글 시트 기준 총 **280편**(넘버블럭스 189편 + 알파블럭스 91편) 누락 없이 반영
  2. 두 대 이상의 기기에서 아이 이름·PIN·가림 상태·시청 기록이 서로 영향을 주지 않고 100% 독립 동작
  3. 공식 유튜브 단일 링크 미제공 알파블럭스 9편이 아이 화면에서 노출되지 않고 부모 모드에서만 표시
  4. 학습자료 공용 배포 파일 열람 및 기기별 개인 파일(`IndexedDB`) 추가·미리보기·인쇄·삭제 정상 동작

---

## 2. User Flow

1. **최초 진입 온보딩 (기기별 1회)**
   - `localStorage`의 `onboardingCompleted`가 `false`이면 온보딩 모달이 열린다.
   - 입력 항목: **아이 이름**(예: `지우`, 최대 12자) + **부모 설정 4자리 PIN**(숫자 4자리 + 확인).
   - 완료 시 기기 로컬에 저장하고 헤더에 `{아이 이름}의 넘알 TV`를 표시한다.
   - `나중에 설정하기` 선택 시 기본 이름(`우리 아이`), 기본 PIN(`0000`)으로 진입하며 `부모 설정`에서 언제든 변경 가능하다.

2. **아이 모드 (기본 화면)**
   - 헤더: `{아이 이름}의 넘알 TV`, 시리즈 전환(`넘버블럭스` / `알파블럭스`), 검색, `부모 설정` 버튼
   - 필터 바: 시즌/레벨 탭, 권장 연령(`4세 추천`, `6세 핵심`, `6세 심화`, `초1~2`), `즐겨찾기`, `학습자료`, 넘버블럭스 기본 언어(`한국어`/`영어`), 카드/목록 보기 전환, 섞기, 이어보기
   - 노출 규칙: `hiddenIds`에 포함된 에피소드 **및** `hasVideo === false`인 에피소드(링크 없는 알파블럭스 9편)는 **숨김 처리**
   - 시청: 카드 클릭 시 `youtube-nocookie.com` 플레이어 모달 오픈. 한/영 링크 모두 보유 시 상단 토글로 즉시 전환. `이전 편` / `한 번 더` / `다음 편` 조작 가능
   - 가리기: 카드 또는 플레이어에서 `가리기` 클릭 시 즉시 현재 기기 `hiddenIds`에 추가되고 하단 중앙에 **6초간 `되돌리기` 토스트** 표시

3. **부모 설정 모드 (4자리 PIN 게이트)**
   - `부모 설정` 버튼 클릭 → 4자리 PIN 키패드/키보드 입력 → 현재 기기 `localStorage.parentPin`과 일치 시 활성화
   - 상단에 에메랄드 안내 배너(`부모 설정 모드 — 가린 영상 N편 · 영상 준비 중 M편이 함께 표시됩니다`) 표시
   - 그리드/목록에 가린 영상(회색 썸네일 · 점선 테두리 · `가림됨` 배지 · `다시 보이기` 버튼)과 영상 준비 중 9편(`영상 준비 중` 배지) 모두 표시
   - **설정 관리 모달 (3개 탭)**:
     - `기본 · 프로필`: 아이 이름 수정, 4자리 PIN 변경, 넘버블럭스 기본 언어, 하루 시청 제한 및 오늘 횟수 초기화, 기기 전체 데이터 초기화
     - `가린 영상 관리`: 현재 기기에서 가린 에피소드 목록 조회, 개별 복원 / 모두 복원
     - `학습자료 관리`: 제작자 공용 자료 현황 + 현재 기기 개인 자료 업로드(PDF/이미지, 최대 25MB)·미리보기·삭제

4. **학습자료 열람 · 추가**
   - 플레이어 하단 및 카드 `자료` 버튼에서 해당 에피소드의 **제작자 공용 자료(`공용` 배지)** 와 **기기별 추가 자료(`내 기기` 배지)** 를 함께 표시한다.
   - 공용 자료는 모든 기기에서 열람·인쇄·다운로드만 가능하며 삭제할 수 없다.
   - 기기별 추가 자료는 `IndexedDB`에 저장되어 해당 기기에서만 열람·인쇄·다운로드·삭제가 가능하다.

---

## 3. Functional Requirements - MVP

### F1. 구글 시트 기반 카탈로그 (총 280편)
- **Input**: 구글 시트 3종 (`넘버블럭스_시즌1~5_보관목록`, `넘버블럭스_심화_에피소드_가이드`, `알파블럭스_에피소드_가이드`)
- **Process**: `scripts/sync-sheets.mjs`가 YouTube 11자리 ID 추출, `hasVideo = Boolean(youtubeKoId || youtubeEnId)` 계산, 연령 태그(`age4`, `age6_core`, `age6_deep`, `elem`) 매핑, 중복 ID 검증을 수행
- **Output**: `src/data/episodes.json` (280편: 넘버블럭스 S1~S5 120편 + S6~S9·SP 69편 + 알파블럭스 L1~L5 91편)
- **규칙**: 알파블럭스 단일 링크 미제공 9편(`L3` Bee, Cha Cha Cha / `L4` Map / `L5` Note, Key, Alphalympics, UFO, Quiet, Zzzzz)은 `hasVideo: false`로 저장하며 아이 화면·이어보기·섞기에서 제외하고 부모 모드에서만 표시한다.

### F2. 기기별 로컬 상태 저장 (`localStorage`)
- **Input**: 사용자 조작(온보딩, 가리기/복원, 시청완료, 즐겨찾기, 언어, 시청 제한, PIN/아이 이름 변경)
- **Process**: `src/lib/device-storage.ts`가 브라우저 `localStorage` 키 `numal_tv_device_state_v1`에 JSON 직렬화하여 즉시 저장(서버 전송 없음)
- **Output**: 기기별 완전 독립 상태 유지 (A 핸드폰에서 가린 영상이 B 핸드폰에 반영되지 않음)

### F3. 온보딩 (아이 이름 & 부모 4자리 PIN 설정)
- **Input**: 아이 이름(문자열, 1~12자, 공백 제외) 및 4자리 숫자 PIN(`/^\d{4}$/`) 2회 입력
- **Process**: 유효성 검사 실패 시 필드별 한국어 에러 표시; 성공 시 `localStorage`에 저장 후 `onboardingCompleted: true` 설정
- **Output**: 헤더 타이틀 `{childName}의 넘알 TV` 반영, 이후 `부모 설정` 진입 시 설정한 PIN으로 검증

### F4. 전용 비디오 플레이어 & 가림 처리
- **Input**: 에피소드 클릭, `전체 보기`, `섞기`, 한/영 토글, `가리기`/`다시 보이기`
- **Process**: `https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1&autoplay=1&playsinline=1` 임베드 재생. `hasVideo: false` 에피소드는 부모 모드에서 클릭 시 플레이어 대신 `공식 단일 영상 준비 중` 안내 + 학습 내용/학습자료 영역을 표시한다.
- **Output**: 재생 모달, 한/영 즉시 전환, 6초 `되돌리기` 토스트, 부모 모드 점선/회색 가림 표시

### F5. 학습자료 공용 배포 + 기기별 추가 병행
- **Input**:
  - 공용 자료: 제작자가 `public/materials/<episodeId>/`에 파일 배치 후 `src/data/shared-materials.json`에 메타데이터 등록
  - 개인 자료: 사용자가 부모 모드에서 PDF/PNG/JPG/WEBP/GIF 파일(최대 25MB) 업로드
- **Process**: 공용 자료는 정적 경로(`/materials/...`)로 제공; 개인 자료는 브라우저 `IndexedDB`(`numal_tv_materials_db`, objectStore `materials`)에 `Blob`으로 저장 후 `URL.createObjectURL`로 미리보기·인쇄·다운로드 제공
- **Output**: 플레이어 및 카드에서 공용·개인 자료 통합 표시(`공용`/`내 기기` 배지 구분)

### F6. 플레이스토어 출시 기반 (PWA + Android TWA)
- **Input**: 앱 메타데이터, 아이콘 세트, 배포 도메인 및 Play Console 앱 서명 SHA-256 지문
- **Process**: `public/manifest.json`(standalone, theme `#F97316`, background `#FFFBF2`), 192px/512px/maskable PNG 아이콘, 경량 Service Worker(`public/sw.js` — 앱 셸 캐시, YouTube/외부 링크 및 `/api/` 제외), `public/.well-known/assetlinks.json` 템플릿 제공
- **Output**: HTTPS 배포 후 Bubblewrap CLI로 Android AAB(App Bundle) 생성 가능 상태

### F7. 무가입 기기 간 전체 동기화 (v1.1, 선택 기능)
- **기본 원칙**: 미연결 상태에서는 기존과 동일하게 로컬(`localStorage` + `IndexedDB`) 독립 저장. 회원가입/이메일 미수집.
- **대상**: `childName`, `parentPin`, `onboardingCompleted`, `hiddenIds`, `watchedIds`, `favoriteIds`, `defaultLanguage`, `dailyLimit`, `todayWatchLog`, 개인 학습자료(`IndexedDB` 최대 25MB).
- **보안·저장**: 혼동 문자(`0/O`, `1/I/L`) 제외 8자리 코드(`XXXX-XXXX`) 발급, 경로 키 `SHA-256(code)`, 본문 코드 기반 AES-256-GCM 암호화(코드 원문 미저장). Vercel Blob Private Store(`icn1`) + 로컬 개발 시 `.next/cache/numal-sync-dev/` 폴백. 대용량 개인 파일은 `@vercel/blob/client` 직접 업로드(`handleUpload`) 및 코드 검증 스트리밍 다운로드.
- **UX·병합**: `부모 설정 → 기기 동기화` 탭에서 첫 기기 `동기화 코드 만들기`·`코드 복사`, 다른 기기 `연결하고 기준 기기로 맞추기`(덮어쓰기 안내) 제공. 연결 후 에피소드 토글·단일 필드 LWW, `todayWatchLog` 기기별 합산 + `dailyResetAt`, 개인 학습자료 tombstone 동기화, 1.2초 디바운스 자동 Push(409 충돌 시 병합 후 재시도)·오프라인 대기/온라인 복귀 재전송·`visibilitychange` 자동 Pull·`지금 동기화`·`이 기기 연결 해제`·`동기화 그룹 완전 삭제` 지원.

### F8. 접속 시 안내 팝업 (v1.1, 추후 수익화 대비)
- **구조**: 데이터(`src/data/notice-popup.json`)와 UI(`src/components/NoticePopupModal.tsx`) 완전 분리.
- **내용·동작**: 기본 3단계 사용 매뉴얼(연령·언어 / 가리기·복원 / 활동지·기기 동기화) 노출, 첫 방문 시 `OnboardingModal` 완료 후 노출(겹침 방지), `오늘 하루 보지 않기`(당일 `YYYY-MM-DD` + 팝업 `id` 기준) 및 `닫기`(`ESC`/배경 클릭) 제공.
- **확장 필드**: `enabled`, `id`, `imageUrl`, `cta: { label, url, sponsored }`, `disclosureText`, `requireParentMode` 사전 지원 (`sponsored: true` 시 `rel="noopener noreferrer sponsored"` 자동 적용).

---

## 4. Out of Scope (v1.0 제외 범위)

- **쿠팡파트너스 추천 팝업·배너 등 수익화 기능** (`v1.1` 백로그로 이관 — 추후 도입 시 Google Play 가족 정책 준수를 위해 부모 게이트 내부 + 공정위 대가성 문구 필수 적용)
- 회원가입 / 로그인 / 소셜 인증
- 클라우드 DB 기반 기기 간 가림 상태·시청 기록 동기화
- 다중 자녀 프로필 전환 (v1.0은 기기당 아이 이름 1개 표기, 예: `지우·서준` 가능)
- 인앱 결제(월 구독 / 유료 콘텐츠 잠금)
- AdMob 배너 · 전면 · 보상형 광고 SDK 연동
- 유튜브 영상 다운로드·로컬 재호스팅 (공식 YouTube nocookie 임베드만 사용)

---

## 5. Data Schema & I/O

### 5.1 `Episode` (`src/data/episodes.json`)
| 필드 | 타입 | 설명 |
|---|---|---|
| `id` | `string` | `nb-S01E01` / `ab-L1-01` |
| `series` | `"numberblocks" \| "alphablocks"` | 시리즈 구분 |
| `group` | `string` | `S1`..`S9`, `SP`, `L1`..`L5` |
| `groupLabel` | `string` | 표시용 시즌/레벨명 |
| `episodeCode` | `string` | `S01E01`, `S1E1` 등 |
| `episodeNum` | `number` | 그룹 내 순번 |
| `order` | `number` | 시리즈 내 전역 순번 |
| `titleKo` | `string \| null` | 한국어 제목 (없으면 `null`) |
| `titleEn` | `string` | 영어 원제 |
| `topic` | `string` | 수학/파닉스 핵심 주제 |
| `summary` | `string` | 내용 요약 |
| `recommendLabel` | `string` | 시트 원본 추천 수준 |
| `ageTiers` | `Array<"age4" \| "age6_core" \| "age6_deep" \| "elem">` | 필터링용 연령 태그 |
| `youtubeKoId` | `string \| null` | 한국어 공식 11자 ID |
| `youtubeEnId` | `string \| null` | 영어 공식 11자 ID |
| `hasVideo` | `boolean` | `Boolean(youtubeKoId \|\| youtubeEnId)` (9편 `false`) |
| `note` | `string \| null` | 시트 비고 |

### 5.2 `DeviceState` (`localStorage` key: `numal_tv_device_state_v1`)
| 필드 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `version` | `1` | `1` | 스키마 마이그레이션 버전 |
| `onboardingCompleted` | `boolean` | `false` | 온보딩 완료 여부 |
| `childName` | `string` | `""` | 아이 이름 (최대 12자) |
| `parentPin` | `string` | `"0000"` | 기기별 4자리 부모 PIN |
| `hiddenIds` | `string[]` | `[]` | 기기별 가림 에피소드 ID 목록 |
| `watchedIds` | `string[]` | `[]` | 기기별 시청 완료 ID 목록 |
| `favoriteIds` | `string[]` | `[]` | 기기별 즐겨찾기 ID 목록 |
| `defaultLanguage` | `"ko" \| "en"` | `"ko"` | 넘버블럭스 기본 재생 언어 |
| `dailyLimit` | `number \| null` | `null` | 하루 시청 편수 제한 |
| `todayWatchLog` | `{ date: string; count: number }` | 오늘/0 | `YYYY-MM-DD` 기준 시청 횟수 |

### 5.3 `SharedMaterial` (`src/data/shared-materials.json`) & `LocalMaterialRecord` (`IndexedDB`)
- **공용 자료 (`SharedMaterial`)**: `{ id, episodeId, title, fileName, url, mimeType, size, ext, source: "shared", uploadedAt }`
- **기기별 개인 자료 (`IndexedDB`: `numal_tv_materials_db`, store: `materials`, keyPath: `id`, index: `episodeId`)**: `{ id, episodeId, title, fileName, mimeType, size, ext, blob: Blob, source: "local", uploadedAt }`

> 수익화(`AffiliateConfig`) 스키마는 v1.0 범위에서 제외하고 `v1.1` 백로그로 이관했습니다.

---

## 6. Tech Stack & Constraints

- **Framework**: Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5
- **Styling & Icons**: Tailwind CSS 4.3, `lucide-react`, `next/font/google` (`Nunito`, `Noto Sans KR`)
- **Storage**: Browser `localStorage` (설정·가림·시청 상태) + `IndexedDB` (기기별 학습자료 Blob) + 정적 JSON/파일(`src/data/`, `public/materials/`)
- **Android Packaging**: PWA + Bubblewrap TWA (`public/manifest.json`, `public/sw.js`, `public/.well-known/assetlinks.json`)
- **보안·정책 제약**:
  - 기존 서버 파일 저장(`data/state.json`, `/api/state`, `/api/parent/*`, `/api/materials/*`)은 기기별 격리 요구사항과 충돌하므로 4단계에서 제거·정리한다.
  - 서명 키스토어 및 추후 수익화 도입 시 제휴 URL/시크릿은 안전하게 분리 관리한다.
  - Google Play 가족 정책상 아이 화면에서 외부 쇼핑몰 직접 연결 금지 (v1.1+ 수익화 구현 시 반드시 부모 게이트 뒤에만 배치).

---

## 7. Edge Cases & Error Handling

- **`localStorage` 접근 불가/용량 초과**: try/catch로 방어하고 메모리 fallback + 상단 안내 메시지를 띄워 앱이 멈추지 않게 한다.
- **`IndexedDB` 용량 초과·미지원**: 업로드 실패 시 원인별 한국어 안내(25MB 제한, 브라우저 저장공간 확인) 표시.
- **부모 PIN 연속 오입력**: 5회 연속 실패 시 30초 일시 잠금 안내 표시.
- **부모 PIN 분실**: 기기 로컬 저장 구조이므로, PIN 모달 하단 `초기화 안내`를 통해 기기 데이터 초기화(`localStorage` 삭제) 시 초기 상태로 재설정 가능함을 명확히 안내한다.
- **유튜브 단일 링크 미제공 9편 (`hasVideo: false`)**: 아이 화면 및 이어보기/섞기 재생 큐에서 자동 제외. 부모 모드에서 클릭 시 깨진 iframe을 띄우지 않고 `'공식 채널 단일 영상 준비 중'` 안내 + 학습 주제·요약·학습자료 영역만 보여 준다.

---

## 8. Build Plan (세션 분리 기준)

1. **`[Core] v0.1 기준 재정렬` (4단계)**
   - 알파블럭스 91편 포함 구글 시트 재동기화 (`episodes.json` 280편, `hasVideo` 플래그 추가)
   - 기존 서버 파일 기반 `src/lib/storage.ts`, `/api/state`, `/api/parent/*`, `/api/materials/*` 제거
   - `localStorage` 기반 기기별 상태 모듈(`src/lib/device-storage.ts`) 전환
   - 온보딩 모달(아이 이름 + 부모 4자리 PIN 설정) 및 헤더 개인화
   - 알파블럭스 링크 미제공 9편 아이 화면 기본 숨김 + 부모 모드 `'영상 준비 중'` 표시
2. **`[UI] 학습자료 공용 + 개인 병행` (5단계)**
   - 공용 배포 학습자료(`shared-materials.json` + `public/materials/`) + 기기별 개인 자료(`IndexedDB`) 통합 뷰어/업로더 구현
3. **`[Ops] PWA · 배포 · Play Store TWA 준비` (5단계)**
   - `manifest.json`, 아이콘(192/512/maskable), `sw.js`, `assetlinks.json` 템플릿, `.env.example`, Play Store 출시 체크 가이드
   - 프로덕션 배포 및 실제 모바일 기기 2대 독립 상태 테스트
4. **v1.0 완료 판정 → 6단계(`Report`/`UserManual`) → 7단계(로컬 아카이빙 & 트래커 핸드오프)**
