# NUMAL TV — Vercel 배포 & Android TWA 출시 가이드

- 대상 버전: `v1.1 (PWA + Bubblewrap TWA + 무가입 선택 동기화 기반)`
- 최종 업데이트: `2026-12-23`

---

## 1. Vercel 프로덕션 배포

1. GitHub 저장소에 푸시한 뒤 Vercel 대시보드에서 Import 하거나, CLI로 직접 배포합니다.
   ```bash
   npx vercel --prod
   ```
2. 현재 필수 시크릿 환경변수는 없습니다. 공개 메타 정보만 필요 시 `.env.example` 기준으로 설정합니다.
   - `NEXT_PUBLIC_SITE_URL`: 배포된 HTTPS 도메인 (예: `https://numal-tv.vercel.app`)
   - `NEXT_PUBLIC_TWA_PACKAGE_NAME`: Android 패키지명 (예: `com.numaltv.app`)
3. 배포 완료 후 아래 5개 URL이 **HTTP 200**으로 정상 응답하는지 확인합니다.
   - `/` (앱 메인 화면, `<link rel="manifest" href="/manifest.json">` 포함)
   - `/privacy` (개인정보처리방침 공개 페이지, `https://numal-tv.vercel.app/privacy`, HTTP 200)
   - `/manifest.json` (`Content-Type: application/json`, 아이콘 경로 정상)
   - `/sw.js` (`Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /`)
   - `/.well-known/assetlinks.json` (`Content-Type: application/json; charset=utf-8`)

---

## 2. Bubblewrap CLI Android TWA 패키징

1. 사전 준비: Node.js 18+, JDK 17, Android SDK (Bubblewrap이 설치 안내 지원)
2. 프로젝트 외부의 별도 폴더(예: `~/numal_tv_twa`)에서 초기화합니다. (키스토어 파일이 앱 저장소에 커밋되지 않도록 분리!)
   ```bash
   mkdir -p ~/numal_tv_twa && cd ~/numal_tv_twa
   npx @bubblewrap/cli init --manifest https://<배포-도메인>/manifest.json
   ```
   - Package ID: `com.numaltv.app` (원하는 고유 ID로 변경 가능)
   - Display mode: `standalone`
   - 서명 키스토어(`android.keystore`)는 안전한 곳에 백업하고 비밀번호를 git에 절대 기록하지 않습니다.
3. Android App Bundle(`.aab`) 빌드:
   ```bash
   npx @bubblewrap/cli build
   ```
   - 생성된 `app-release-bundle.aab`를 Google Play Console 내부 테스트/프로덕션 트랙에 업로드합니다.
4. **Digital Asset Links (`assetlinks.json`) 연결 (주소창 숨김 필수)**
   - Google Play Console → **설정 → 앱 무결성(App integrity) → 앱 서명 키 인증서**의 **SHA-256 인증서 지문**을 복사합니다.
   - [public/.well-known/assetlinks.json](file:///Users/kyh/vibecodingproject/numal_tv/public/.well-known/assetlinks.json)의 `package_name`과 `sha256_cert_fingerprints`를 실제 값으로 교체합니다.
     ```json
     [
       {
         "relation": ["delegate_permission/common.handle_all_urls"],
         "target": {
           "namespace": "android_app",
           "package_name": "com.numaltv.app",
           "sha256_cert_fingerprints": [
             "AA:BB:CC:..."
           ]
         }
       }
     ]
     ```
   - 재배포 후 `https://<배포-도메인>/.well-known/assetlinks.json` 응답을 확인합니다.

---

## 3. Google Play 아동·가족(Families) 정책 체크리스트

- [x] **v1.1 무광고 · 무결제 · 무외부 상업 링크 확인**: 아이 화면에 외부 쇼핑몰·제휴 링크·광고 SDK가 전혀 없는지 확인
- [ ] **향후 수익화(v1.2+) 시 준수**: 쿠팡파트너스 등 외부 링크 도입 시 반드시 4자리 PIN 부모 게이트 내부 + 공정위 대가성 문구 표기 + 개인정보처리방침 사전 갱신
- [x] **개인정보처리방침(Privacy Policy) URL 등록 준비 완료**: `https://numal-tv.vercel.app/privacy` 공개 정적 페이지 배포(문의처 이메일 `npng_diary@naver.com` 반영 완료) 및 앱 내 `부모 설정 → 기본 · 프로필 → 개인정보처리방침 보기` 링크 연결 완료 (기본 로컬 `localStorage`/`IndexedDB` 저장 + 선택적 무가입 8자리 코드 `SHA-256`/`AES-256-GCM` 암호화 동기화 + YouTube nocookie 임베드 명시)
- [ ] **콘텐츠 등급 설문 & 타깃 연령 설정**: 만 4~6세 가족 앱 정책에 맞춰 답변 — 상세 입력 초안 및 데이터 보안 설문 답변안은 [play-console-guide.md](file:///Users/kyh/vibecodingproject/numal_tv/docs/play-console-guide.md) 참고
- [ ] **공식 단일 영상 미제공 9편 기본 숨김 확인**: 아이 모드에서 깨진 영상이 노출되지 않는지 재확인

---

## 4. 실기기 2대 독립 상태 검증 체크리스트

배포된 HTTPS URL(또는 설치형 PWA/TWA)을 서로 다른 모바일 기기 2대(또는 서로 다른 브라우저 프로필 2개)에서 열어 검증합니다.

- [ ] **기기 A**: 온보딩에서 이름 `지우` · PIN `1234` 설정 → `S1 · 1화` 가리기 → 개인 학습자료 1건 업로드(`IndexedDB`)
- [ ] **기기 B**: 최초 진입 시 온보딩 모달이 새로 표시되는지 확인 → 이름 `서준` · PIN `5678` 설정 → `S1 · 1화`가 정상 노출되고, 기기 A에서 올린 개인 학습자료가 보이지 않는지 확인
- [ ] **공용 학습자료**: 기기 A·B 모두에서 `nb-S01E01` `공용 1` 활동지 열람·인쇄·다운로드가 가능하고 삭제 버튼이 없는지 확인
- [ ] **홈 화면 설치(PWA)**: Android Chrome에서 '홈 화면에 추가/앱 설치' 시 `NUMAL TV` 아이콘(넘버블럭스 1 + 알파블럭스 a)과 standalone 창으로 실행되는지 확인
- [ ] **오프라인 앱 셸**: 네트워크 차단 후 재실행 시 캐시된 앱 셸이 열리고 에러로 멈추지 않는지 확인
