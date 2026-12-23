# 넘알티비(NUMAL TV) — Google Play Console 등록 체크리스트 & 입력 초안

- 대상 버전: `v1.1 (무가입 기기 간 동기화 + 개인정보처리방침 + 공용 활동지 90편)`
- 최종 업데이트: `2026-12-23`
- 관련 문서: [deploy-twa-guide.md](file:///Users/kyh/vibecodingproject/numal_tv/docs/deploy-twa-guide.md), [status.md](file:///Users/kyh/vibecodingproject/numal_tv/docs/status.md)

---

## 1. 앱 기본 정보 요약 & 프로덕션 검증 현황

| 항목 | 값 |
|---|---|
| **앱 이름 (스토어·설치 아이콘)** | `넘알티비` |
| **Android 패키지명 (Application ID)** | `com.numaltv.app` |
| **프로덕션 URL** | `https://numal-tv.vercel.app` |
| **개인정보처리방침 URL** | `https://numal-tv.vercel.app/privacy` |
| **개발자/운영자 문의 이메일** | `npng_diary@naver.com` |
| **기본 언어** | 한국어(대한민국) (`ko-KR`) |
| **카테고리** | 교육 (`Education`) |
| **콘텐츠 수량** | 총 280편 (넘버블럭스 189편 + 알파블럭스 91편 · 재생 가능 271편 · 미제공 9편 아이 화면 기본 숨김) / 공용 활동지 PDF 90편(S1~S4) |

### 프로덕션 6종 엔드포인트 확인 결과 (`2026-12-23`)

| 경로 | HTTP 상태 | Content-Type / 주요 헤더 | 비고 |
|---|---|---|---|
| `/` | `HTTP/2 200` | `text/html; charset=utf-8` | 정상 |
| `/privacy` | `HTTP/2 200` | `text/html; charset=utf-8` | 문의처 이메일 `npng_diary@naver.com` 반영 |
| `/manifest.json` | `HTTP/2 200` | `application/json; charset=utf-8` | `name`/`short_name`: `"넘알티비"`, `display: "standalone"` |
| `/sw.js` | `HTTP/2 200` | `application/javascript; charset=utf-8` | `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /` |
| `/.well-known/assetlinks.json` | `HTTP/2 200` | `application/json; charset=utf-8` | `package_name: "com.numaltv.app"`, SHA-256 지문 등록 대기 |
| `/icons/icon-512.png` | `HTTP/2 200` | `image/png` | 512×512 PNG (369 KB) |

---

## 2. 스토어 등록 정보 초안 (복사해서 사용)

- **앱 이름** *(최대 30자)*:
  `넘알티비`

- **짧은 설명** *(최대 80자, 52자)*:
  `아이와 부모가 함께 쓰는 숫자·파닉스 공식 영상 정리 & 활동지 플레이어 (무가입·광고 없음)`

- **자세한 설명** *(최대 4,000자)*:

```text
넘알티비(NUMAL TV)는 만 4~6세 아이와 보호자가 함께 사용하는 유아 숫자·파닉스 전용 영상 정리 및 활동지 플레이어입니다.

■ 주요 기능
1. 280편 에피소드 체계적 정리
- 숫자 놀이(넘버블럭스) 189편과 영어 파닉스(알파블럭스) 91편을 시즌·레벨·권장 연령(만 4세 입문 / 만 5~6세 확장)별로 한눈에 탐색할 수 있습니다.
- 한국어판·영어판 공식 영상을 플레이어 안에서 간편하게 전환해 시청할 수 있습니다.
- 공식 단일 영상이 아직 제공되지 않는 일부 에피소드는 아이 화면에서 자동 숨김 처리되어 끊김 없이 이용할 수 있습니다.

2. 보호자 중심의 안전한 시청 관리 (4자리 부모 PIN)
- 아이에게 보여주고 싶지 않은 에피소드는 한 번에 가리고, 부모 설정(4자리 PIN)에서 언제든 복원할 수 있습니다.
- 하루 시청 편수 제한을 설정해 아이와 시청 약속을 지킬 수 있습니다.
- 시청 완료 체크와 즐겨찾기로 반복 학습을 돕습니다.

3. 에피소드별 학습 활동지 (공용 90편 + 내 기기 자료 추가)
- 시즌 1~4 공용 활동지 PDF 90편을 앱 내에서 바로 열람·인쇄·다운로드할 수 있습니다.
- 보호자가 직접 준비한 PDF·이미지 활동지(최대 25MB)를 부모 모드에서 해당 에피소드에 추가할 수 있습니다.

4. 회원가입 없음 · 광고 없음 · 선택적 암호화 기기 동기화
- 로그인이나 회원가입 없이 설치 즉시 각 기기에 독립 저장되어 안전하게 사용할 수 있습니다.
- 광고, 추적 도구, 인앱 결제, 외부 상업 링크가 전혀 없습니다.
- 여러 폰·태블릿을 함께 쓰고 싶을 때만 부모 설정의 '기기 동기화'에서 무가입 8자리 코드로 암호화 동기화를 켤 수 있으며, 언제든 서버 데이터를 즉시 영구 삭제할 수 있습니다.

■ 안내 및 고지
- 본 앱은 보호자의 시청 관리를 돕기 위해 제작된 비공식 큐레이션 플레이어이며, 공식 제작사(Blue Zoo / Alphablocks Ltd. / BBC)와 제휴하거나 공식 승인된 앱이 아닙니다.
- 모든 영상은 공식 YouTube 채널에 공개된 영상을 YouTube 개인정보 보호 강화 모드(youtube-nocookie.com) 임베드로 재생합니다.
```

---

## 3. 그래픽 자산 규격 & 준비 체크리스트

| 자산 | Play Console 규격 | 현재 상태 및 주의사항 |
|---|---|---|
| **앱 아이콘** | `512×512 px`, PNG(32비트), 최대 1MB | `public/icons/icon-512.png` 보유 (512×512, 369 KB). **단, 공개 출시 시 아래 6절의 상표권/IP 주의사항 필수 확인** |
| **그래픽 이미지 (Feature Graphic)** | `1024×500 px`, PNG 또는 JPEG, 최대 15MB | **제작 필요** (주황 `#F9572B` + 크림 `#FAF7F2` 배경에 `넘알티비` 로고 및 핵심 문구) |
| **휴대전화 스크린샷** | 최소 2장(권장 4~6장), 16:9 또는 9:16, 각 변 `320~3840 px` | **캡처 필요** (홈 화면, 한/영 플레이어, 활동지 뷰어, 부모 설정 PIN·가림 관리 화면) |
| **7인치 / 10인치 태블릿 스크린샷** | 각 최소 1~2장 권장 (가족 앱 심사·태블릿 노출 권장) | **캡처 필요** (태블릿 가로/세로 반응형 그리드 화면) |

---

## 4. 데이터 보안 (Data Safety) 설문 답변안

실제 코드(`src/lib/device-storage.ts`, `src/lib/sync-crypto.ts`, `src/app/api/sync/state/route.ts`) 및 `/privacy` 방침 기준 답변안입니다.

> **핵심 판단**: 기본 동작은 100% 기기 로컬(`localStorage` + `IndexedDB`) 저장이지만, 보호자가 **선택적 기기 동기화**를 켜면 데이터가 서버(Vercel Blob Private Store)로 전송됩니다. Google Play Data Safety 정의상 사용자 기기를 벗어나 서버로 전송되는 데이터는 **'수집(Collected — 선택 사항)'** 으로 신고해야 정책 위반을 피할 수 있습니다.

| 설문 항목 | 권장 답변 | 근거 |
|---|---|---|
| 앱에서 필수 사용자 데이터 유형을 수집하거나 공유하나요? | **예 (Yes)** *(선택적 기기 동기화 기준)* | 동기화 사용 시 상태·개인 파일이 서버로 전송됨 |
| 수집된 모든 데이터가 **전송 중 암호화**되나요? | **예 (Yes)** | 전 구간 HTTPS(TLS) 통신 |
| 사용자가 **계정을 생성**할 수 있나요? | **아니요 (No)** | 무가입·무로그인 (8자리 임의 동기화 코드만 사용) |
| 사용자가 **데이터 삭제를 요청할 수 있는 방법**을 제공하나요? | **예 (Yes)** *(삭제 안내 URL: `https://numal-tv.vercel.app/privacy`)* | 앱 내 `부모 설정 → 기기 동기화 → 동기화 그룹 완전 삭제`로 서버 데이터 즉시 영구 삭제 |
| **제3자와 데이터 공유(Shared)** 여부 | **아니요 (No)** | 광고·브로커·분석사에 공유 없음 (Vercel은 인프라 서비스 제공자) |
| **종단간 암호화(E2EE)** 여부 | **미체크 (아니요)** | 서버 측 `src/lib/sync-crypto.ts`에서 AES-256-GCM 암호화를 수행하므로 사실과 일치하게 신고 |

### 수집 데이터 유형 선택 (선택적 수집)

아래 3종 모두 **수집: 예 / 공유: 아니요 / 선택적 수집(Optional) / 목적: 앱 기능(App functionality)** 으로 체크합니다.

1. **개인 정보 → 이름 (Name)**: 온보딩/프로필에 입력한 아이 이름(별명) — 동기화 활성화 시에만 암호화 저장.
2. **파일 및 문서 (Files and docs)** + **사진 및 동영상 → 사진 (Photos)**: 보호자가 개인 학습자료(PDF·이미지)를 업로드하고 동기화를 켠 경우에만 비공개 저장소에 저장.
3. **앱 활동 → 앱 상호작용 (App interactions)**: 가림 목록, 시청 완료, 즐겨찾기, 일일 시청 제한 설정 — 동기화 활성화 시에만 저장.

### 미수집 항목 (모두 미체크)

- 위치, 이메일/전화번호, 결제·금융, 건강·피트니스, 연락처, 광고 ID, 기기/기타 ID, 비정상 종료 로그·진단·분석 데이터.
- **개인정보처리방침 URL**: `https://numal-tv.vercel.app/privacy`

---

## 5. 아동·가족(Families) 정책 · 콘텐츠 등급 · 타깃 연령 설문 가이드

| Play Console 섹션 | 권장 입력 | 상세 안내 |
|---|---|---|
| **타깃 연령층 (Target Audience)** | **만 5세 이하, 만 6~8세** *(+ 보호자 공동 사용 시 **만 18세 이상** 함께 선택)* | 앱과 설명에 4세·6세 대상이 명시되어 있으므로 아동 연령 포함 필수 (제외 시 정책 위반 위험) |
| **가족 정책(Families Policy) 준수** | 체크리스트 동의 | 광고 SDK 없음, 인앱 결제 없음, 관리·동기화·삭제 기능 모두 4자리 부모 PIN 보호 |
| **광고 포함 여부** | **아니요, 앱에 광고가 포함되어 있지 않습니다** *(단, 6절 YouTube 리스크 필독)* | 앱 코드 자체 광고 SDK 0개 |
| **앱 액세스 권한** | **일부 기능이 제한됨** → 심사관 안내 기재 | 온보딩에서 4자리 부모 PIN 직접 설정 가능(건너뛰기 시 기본값 `0000`) |
| **콘텐츠 등급 (IARC)** | **전체이용가 (GRAC 전체이용가 / IARC 3+)** | 폭력·선정·도박·공포·채팅·위치 공유·결제 **모두 '아니요'** |
| **뉴스 / 코로나 / 금융 / 정부 앱** | 모두 **아니요** | 해당 없음 |

---

## 6. 공개 출시 전 핵심 리스크 4가지

1. **앱 아이콘(`public/icons/icon-512.png`) 상표권·저작권 리스크**
   - 현재 아이콘은 원작 캐릭터(넘버블럭스 1·알파블럭스 a)와 눈·얼굴·블록 형태가 유사합니다.
   - 가족·지인용 **내부 테스트(Internal Testing)** 및 PWA 홈 화면 설치에는 무방하지만, **Play Store 공개 출시(프로덕션)** 시 명의 도용·지적재산권(IP/Impersonation) 정책으로 거절될 가능성이 높습니다.
   - 공개 출시 시 Play Store 아이콘 및 피처 그래픽은 캐릭터 얼굴이 없는 **오리지널 기하학 숫자/알파벳 블록 + 재생 심볼** 디자인으로 별도 제작하는 것을 권장합니다.

2. **YouTube 임베드(`youtube-nocookie.com`)와 아동·가족 정책(Families Policy) 충돌 가능성**
   - 앱 코드에는 광고 SDK가 없으나, `youtube-nocookie.com` iframe 내부의 YouTube 로고/채널명 클릭으로 외부 이탈하거나 YouTube 측 문맥 광고가 송출될 수 있습니다.
   - 만 13세 미만 타깃 심사에서 **부모 게이트 없는 외부 링크 이탈**, **가족 인증 외 광고**, 또는 **타사 YouTube 콘텐츠 저작권 증빙 요구**로 보완 요청·거절이 발생할 수 있습니다.

3. **개인 개발자 계정 신규 출시 요건 (비공개 테스트 12명 × 14일)**
   - 2023년 11월 이후 생성된 개인 개발자 계정은 프로덕션 출시 전 **비공개 테스트(Closed Testing)에서 최소 12명의 테스터가 14일 연속 옵트인**해야 프로덕션 신청이 열립니다(조직/법인 계정 제외).
   - 먼저 **내부 테스트** 트랙에 `.aab`를 업로드해 실기기 TWA 동작과 `assetlinks.json` 주소창 숨김을 검증하는 순서가 안전합니다.

4. **추후 수익화(v1.2+ 쿠팡파트너스) 도입 시**
   - 현재 v1.1은 완전 무광고·무외부링크 상태입니다. 향후 제휴 링크를 추가할 경우 반드시 4자리 PIN 부모 게이트 내부 배치 + 공정위 대가성 문구 + `/privacy` 사전 갱신 + Data Safety/광고 설정 재검토가 필요합니다.

---

## 7. `~/numal_tv_twa` Bubblewrap `init` / `build` 및 `assetlinks.json` 연결 절차

키스토어(`android.keystore`)와 비밀번호가 앱 저장소에 절대 섞이지 않도록 프로젝트 외부 폴더(`~/numal_tv_twa`)에서 실행합니다.

### ① Bubblewrap 초기화 (Android SDK 자동 설치 + 키스토어 생성)

```bash
cd ~/numal_tv_twa
npx @bubblewrap/cli init --manifest https://numal-tv.vercel.app/manifest.json
```

권장 프롬프트 입력값:
- **Domain**: `numal-tv.vercel.app`
- **URL path**: `/`
- **Application name / Short name**: `넘알티비` / `넘알티비`
- **Application ID (Package name)**: `com.numaltv.app`
- **Display mode**: `standalone`
- **Orientation**: `any`
- **Status bar color / Splash screen background**: `#F9572B` / `#FAF7F2`
- **Icon / Maskable icon URL**: `?v=2` 쿼리 인식 오류 발생 시 쿼리를 제거한 `https://numal-tv.vercel.app/icons/icon-512.png`, `https://numal-tv.vercel.app/icons/icon-maskable-512.png` 입력
- **Keystore location**: `~/numal_tv_twa/android.keystore` (생성 직후 별도 안전한 위치에 백업, 비밀번호는 git·코드·채팅 기록에 남기지 않기)

### ② `.aab` 빌드 및 로컬 업로드 키 지문 확인

```bash
cd ~/numal_tv_twa
npx @bubblewrap/cli build
npx @bubblewrap/cli fingerprint list
```

- 산출물: `~/numal_tv_twa/app-release-bundle.aab` (Play Console 업로드용), `app-release-signed.apk` (로컬 실기기 검증용).

### ③ Digital Asset Links (`public/.well-known/assetlinks.json`) 반영

1. Play Console에 `app-release-bundle.aab` 업로드(내부 테스트 트랙 권장).
2. Play Console → **테스트 및 출시 → 설정 → 앱 무결성(App integrity) → Play 앱 서명 → 앱 서명 키 인증서**의 **SHA-256 인증서 지문** 복사.
3. `public/.well-known/assetlinks.json`의 `sha256_cert_fingerprints` 배열에 **Play Console 앱 서명 키 SHA-256**(+ 로컬 테스트 APK도 주소창 없이 열려면 로컬 업로드 키 SHA-256까지 총 2개)을 등록:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.numaltv.app",
      "sha256_cert_fingerprints": [
        "<PLAY_CONSOLE_APP_SIGNING_SHA256>",
        "<LOCAL_UPLOAD_KEY_SHA256>"
      ]
    }
  }
]
```

4. 저장소 커밋·푸시 → Vercel 자동 재배포 → `https://numal-tv.vercel.app/.well-known/assetlinks.json` HTTP 200 응답 확인.
