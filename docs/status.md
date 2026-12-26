# Project Status & Changelog

- 현재 버전: `v1.1 (무가입 기기 간 동기화 + 개인정보처리방침 /privacy 배포 완료)`
- 현재 루틴 단계: `v1.1 assetlinks.json SHA-256 3종 반영·배포 완료 → Play Console 앱 콘텐츠 설문·스토어 등록 정보 입력 및 내부 테스트 실기기 확인`
- 최종 업데이트 일자: `2026-12-26`

## 완료된 작업 (Done)

- [x] `2026-12-23` `[0단계]` 전용 로컬 폴더(`/Users/kyh/vibecodingproject/numal_tv`) 작업실 확인
- [x] `2026-12-23` `[프로토타입]` 초기 Next.js 16 + Tailwind CSS 4 UI 구축, 반응형 카드/목록·한/영 플레이어·4자리 PIN·가림 토스트(`되돌리기`) 1차 검증 완료
- [x] `2026-12-23` `[1~2단계]` 구글 시트 재확인(넘버블럭스 189편 + 알파블럭스 **91편** = **총 280편**, 공식 단일 링크 없음 9편 확인) 및 핵심 설계 의사결정 4종 합의 완료
- [x] `2026-12-23` `[3단계]` 기억 저장소 4종 파일 생성·고정 완료 (`AGENTS.md`, `docs/PRD.md`, `docs/architecture.md`, `docs/status.md`)
- [x] `2026-12-23` `[4단계 · Core]` `.env.example` 및 `src/data/shared-materials.json` 스캐폴드 생성, 구글 시트 재동기화(`episodes.json` 280편 + `hasVideo` 플래그) 및 링크 미제공 9편 아이 화면 기본 숨김·부모 모드 `'영상 준비 중'` 표시 구현
- [x] `2026-12-23` `[4단계 · Core]` 기기별 로컬 상태(`src/lib/device-storage.ts`, `localStorage: numal_tv_device_state_v1`)로 전환 및 기존 서버 파일 저장(`src/lib/storage.ts`, `src/app/api/*`, `data/`) 제거
- [x] `2026-12-23` `[4단계 · Core]` 최초 진입 온보딩 모달(아이 이름 + 4자리 부모 PIN 설정 / 나중에 설정하기), 헤더 `{아이 이름}의 넘알 TV` 개인화, 부모 PIN 5회 연속 오입력 30초 잠금 및 기기 초기화 안내, `기본 · 프로필` 탭(아이 이름 수정·기기 전체 초기화) 구현
- [x] `2026-12-23` `[5단계 · UI]` 학습자료 공용 배포(`public/materials/nb-S01E01/` + `src/data/shared-materials.json`) + 기기별 개인 업로드(`src/lib/materials-db.ts`, IndexedDB `numal_tv_materials_db`, store: `materials`, keyPath: `id`, index: `episodeId`, ObjectURL 생성·해제, PDF/PNG/JPG/WEBP/GIF·최대 25MB 검증 및 한국어 예외 안내) 구현
- [x] `2026-12-23` `[5단계 · UI]` `AppShell`, `VideoPlayerModal`, `ParentSettingsModal`, `EpisodeCard`, `EpisodeListRow`, `MaterialViewerModal` 공용/내 기기 통합 표시(`공용`/`내 기기` 배지 구분, 공용 자료 삭제 불가, 부모 모드 개인 자료 업로드·열람·인쇄·다운로드·삭제, 기기 초기화 시 IndexedDB 동시 정리) 구현 및 `tsc`, `lint`, `build`, 브라우저 E2E 검증(12/12 PASS, 새로고침 유지 확인) 완료
- [x] `2026-12-23` `[5단계 · UI Polish]` `NUMAL TV` 리브랜딩 + 넘버블럭스 1·알파블럭스 a 결합 아이콘(`public/icons/icon-192.png`, `numal-tv-icon.png`), 키즈 영상 스트리밍 톤 리디자인(중첩 필터 박스 제거·2줄 압축, 기존 유튜브 썸네일 유지, 카드 외곽선 제거·경량 아이콘 액션, `emil-design-eng` 모션/슬라이딩 탭/시청 체크 팝/reduced-motion) 적용 및 `tsc`, `lint`, `build`, 데스크톱·모바일(390px) 브라우저 검증 완료
- [x] `2026-12-23` `[5단계 · Ops]` PWA 세팅(`public/manifest.json`, `icon-192/512/maskable-512/apple-touch-icon.png`, `public/sw.js` 경량 앱 셸 캐시, `src/components/PwaRegistrar.tsx`), Android TWA 템플릿(`public/.well-known/assetlinks.json`), `next.config.ts` 헤더, `.env.example` 최신화 및 `docs/deploy-twa-guide.md` 작성·엔드포인트 검증 완료
- [x] `2026-12-23` `[5단계 · Ops]` GitHub 저장소 연결·푸시(`https://github.com/grampushaha/numal-tv`, `fe404bd`), `.gitignore` 키스토어·`.env` 보안 점검 보강, Vercel 프로덕션 배포(`https://numal-tv.vercel.app`) 및 4대 PWA 엔드포인트(`/`, `/manifest.json`, `/sw.js`, `/.well-known/assetlinks.json`) HTTP 200 · 헤더 검증 완료
- [x] `2026-12-23` `[5단계 · Ops]` 실기기 2대 독립 상태 검증 완료 (`https://numal-tv.vercel.app` 기준 기기 A/B 온보딩·가림·개인 학습자료 격리, `nb-S01E01` 공용 자료 열람·삭제 불가, PWA 홈 화면 설치 standalone 실행, 오프라인 앱 셸 전 항목 PASS)
- [x] `2026-12-23` `[5단계 · Gate]` v1.0 완료 판정 체크리스트 전 항목 PASS 및 **Feature Freeze** 선언
- [x] `2026-12-23` `[6단계]` 실제 소스 기반 완료보고서(`docs/Report_numal_tv_v1.0.md`) 및 실사용자용 앱 사용 매뉴얼(`docs/UserManual_numal_tv_v1.0.md`) 생성·검수 완료
- [x] `2026-12-23` `[7단계]` 로컬 아카이브 패키지(`archive/numal_tv/{01_PRD,02_Report,03_App}/`) 생성, 보안 제외 항목 점검 및 트래커 핸드오프 행 준비 완료
- [x] `2026-12-23` `[v1.1 · Core]` Vercel Blob Private Store(`numal-tv-sync`, 서울 `icn1`) 생성·연결 및 `@vercel/blob` 설치, 무가입 8자리 코드(`XXXX-XXXX`) + `SHA-256(code)` 경로 + AES-256-GCM 암호화 + `.next/cache/numal-sync-dev/` 로컬 폴백 + 25MB 클라이언트 직접 업로드(`handleUpload`)/스트리밍 다운로드 + LWW·tombstone·당일 시청 합산 병합 + 1.2초 디바운스 자동 Push/409 재병합/오프라인 재전송 + `sw.js` `/api/` 우회 가드 + 부모 설정 `기기 동기화` 탭 구현
- [x] `2026-12-23` `[v1.1 · UI]` 데이터 분리형 접속 시 안내 팝업(`src/data/notice-popup.json` + `src/components/NoticePopupModal.tsx`, 3단계 사용 매뉴얼, 온보딩 완료 후 노출, `오늘 하루 보지 않기`/`닫기`, 추후 수익화 대비 `cta`/`sponsored`/`disclosureText`/`requireParentMode` 지원) 구현 및 `tsc`/`lint`/`build`/E2E 검증 완료
- [x] `2026-12-23` `[v1.1 · Ops]` 실기기 기기 간 동기화(8자리 코드 생성·연결·병합·개인 학습자료 동기화·그룹 삭제) 검증 완료
- [x] `2026-12-23` `[v1.1 · Ops]` Google Play 출시 필수 개인정보처리방침(`src/app/privacy/page.tsx`, `https://numal-tv.vercel.app/privacy`) 추가, 부모 설정 `기본 · 프로필` 앱 내 링크 연결, `public/sw.js` `/privacy` 캐시 경로 분리(`v3`), `docs/deploy-twa-guide.md` 최신화 및 프로덕션 배포·HTTP 200 검증 완료
- [x] `2026-12-23` `[v1.1 · Ops]` 사용자 노출 설치 아이콘 앱 이름을 `넘알티비`로 변경(`public/manifest.json` `name`/`short_name`, `src/app/layout.tsx` `appleWebApp.title`, `/privacy` 한글 병기 일치; 내부 코드·패키지명·저장소·아카이브는 영문 `numal_tv`/`com.numaltv.app` 유지)
- [x] `2026-12-23` `[v1.1 · Content]` 구글 드라이브 `04_material`의 넘버블럭스 S1~S4 공용 학습자료 PDF **90편**(S1 15 · S2 15 · S3 30 · S4 30, 총 13.66 MB) 일괄 배치(`public/materials/<episodeId>/NB_S*E*.pdf`, 기존 테스트 샘플 제거), `src/data/shared-materials.json` 짧은 제목(`넘버블럭스 S1E01 활동지` 형식) 등록, 재사용 스크립트 `scripts/sync-materials.mjs` 추가, `public/sw.js` `v5` 갱신 및 `tsc`/`lint`/`build`/HTTP 전수 검증(90/90 PASS) 완료
- [x] `2026-12-23` `[v1.1 · Release Prep]` 프로덕션 6개 엔드포인트(`/`, `/privacy`, `/manifest.json`, `/sw.js`, `/.well-known/assetlinks.json`, `/icons/icon-512.png`) HTTP 200 점검, `src/app/privacy/page.tsx` 문의처 이메일(`npng_diary@naver.com`) 교체 및 스타일 통일, Play Console 등록 체크리스트·입력 초안(`docs/play-console-guide.md`) 작성 및 `docs/deploy-twa-guide.md` 갱신, 저장소 외부 `~/numal_tv_twa` 폴더 및 Adoptium Temurin JDK 17(`arm64`) 준비 완료
- [x] `2026-12-23` `[v1.1 · TWA Build]` Android SDK(`build-tools;36.1.0`, `platform-tools`) 설치 및 `bubblewrap doctor` 통과, 저장소 외부 `~/numal_tv_twa`에 `com.numaltv.app`(`넘알티비`, v1.1.0 / code 1) 초기화·외부 키스토어(`android.keystore`) 분리 생성, `app-release-bundle.aab`(3.4 MB, `jarsigner -verify` 통과) 및 `app-release-signed.apk`(3.3 MB, `apksigner verify` 통과) 빌드·서명 검증 완료 (비밀번호는 저장소·문서·로그 미기록, 로컬 업로드 키 공개 SHA-256 확인 완료)
- [x] `2026-12-23` `[v1.1 · TWA AssetLinks]` Play Console 내부 테스트 `.aab` 업로드 완료 및 앱 서명 키(기존 키 + 양자 내성 키) + 로컬 업로드 키 SHA-256 3종 `public/.well-known/assetlinks.json` 반영·프로덕션 배포 검증 완료
- [x] `2026-12-26` `[v1.1 · Content]` 구글 드라이브 `04_material` 하위 폴더(`number/`, `alpha/`) 재귀 동기화 지원으로 `scripts/sync-materials.mjs` 확장, 공용 학습자료 PDF **총 213편**(넘버블럭스 S1~S5 **120편** + 알파블럭스 L1~L5 **91편** + `ab-L1-01` 알파벳 따라쓰기 보너스 **2편**, 총 **23.38 MB**) 반영(`src/data/shared-materials.json`, `public/materials/`), `public/sw.js` `v7` 갱신 및 `213/213` 무결성·`%PDF-`·`tsc`/`lint`/`build` 검증 완료 (숫자 따라쓰기 보너스 PDF 2종은 미포함)

## 진행 중인 작업 (In Progress)

- [ ] `[스토어 출시]` Play Console 앱 콘텐츠 설문(3단계)·스토어 등록 정보(4단계) 입력 및 내부 테스트 실기기 TWA 주소창 숨김 확인

## 차기 예정 작업 (Next Up)

- [x] `[선택 · 스토어 출시]` Bubblewrap Android TWA 패키징(Play Console SHA-256 등록 → `assetlinks.json` 반영)

## v1.1 백로그 (Feature Freeze 이후 검토 항목)

- [x] 공용 학습자료 업로드·동기화 자동화 (`scripts/sync-materials.mjs` — 구글 드라이브 `04_material` 하위 폴더 재귀 연동 완료, 넘버블럭스 S1~S5 120편 + 알파블럭스 L1~L5 91편 + AB 보너스 2편 = 총 213편 반영)
- [ ] 쿠팡파트너스 추천 교구 팝업/탭 등 수익화 기능 (부모 게이트 PIN 내부 + 공정위 대가성 문구 + 설정 파일/원격 JSON 기반)
- [ ] 다중 자녀 프로필 전환 (첫째 6세 / 둘째 4세 모드별 자동 필터)
- [x] 기기 간 설정 백업·복원 코드(무가입 8자리 코드 기반 암호화 전체 동기화로 v1.1 구현 완료)
- [ ] 시청 시간·학습 주제별 주간 리포트
- [ ] 오프라인 숫자/파닉스 낱말 카드 미니 놀이

## 의사결정 기록 (Architecture Decision Records)

- `2026-12-23` **기기별 독립 상태 저장(`localStorage` + `IndexedDB`) 채택**: 다른 핸드폰/태블릿에 가림·시청 상태가 섞이지 않아야 하며, Play Store 배포 시 서버 DB 운영 부담 없이 즉시 무료 확장 가능.
- `2026-12-23` **PWA + Android TWA (Bubblewrap) 패키징 선택**: 웹 배포 후 Play Store에 출시하면 시트·공용 학습자료·쿠팡파트너스 링크 변경 시 스토어 재심사 없이 즉시 반영 가능.
- `2026-12-23` **학습자료 공용 배포 + 기기별 추가 병행**: 제작자가 만든 활동지 PDF/이미지는 정적 자산으로 전 기기에 배포하고, 각 가정에서 개별 추가한 자료는 해당 기기 `IndexedDB`에 독립 저장.
- `2026-12-23` **유튜브 단일 링크 미제공 알파블럭스 9편 아이 화면 기본 숨김**: 아이가 눌러도 영상이 안 나오는 혼란을 막기 위해 기본 숨김 처리하고, 부모 모드에서만 `'영상 준비 중'` 배지로 확인 가능하게 설계.
- `2026-12-23` **쿠팡파트너스 등 수익화 기능 `v1.1` 백로그 이관**: v1.0은 핵심 시청·가림·학습자료·TWA 출시 기반 완성에 집중하고, 수익화 팝업/링크는 백로그로 분리. 향후 도입 시 Google Play 아동·가족 정책 준수를 위해 `AGENTS.md`의 부모 게이트 내부 배치 및 공정위 대가성 문구 원칙을 그대로 유지.
