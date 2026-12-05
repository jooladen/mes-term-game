# HANDOFF — TERM DROP (mes-term-game)

> 다음 세션이 이 문서 하나로 이어받을 수 있게 정리 · 최종 갱신 2026-12-05 · 작성 앨리

---

## 0. 준이 원하는 것 (가장 중요 — 모든 판단의 기준)

> **실무 회의에서 오가는 말을 바로 알아듣고, 이상하면 질문할 수 있는 MES 개발자가 되는 것.**

1. 버튼(프로세스)마다 사슬이 머리에 박혀야 한다:
   **손에 쥐는 것 → 그걸 만들려면 필요한 것 → 그건 누가 만들어 주나 → 내 결과는 다음에 누가 받나**
2. 외우는 과정이 재밌어서 "우와, 다 해봐야겠다"가 되어야 한다. **도망가고 싶으면 실패.**
3. 지킬 것
   - 모르는 블록 → 눌러서 카드 → 이해 → 맞히기 (준이 플레이로 발견한 핵심 흐름, Plan mes-term-game 1.6)
   - 카드에는 정답이 **정확히** 있어야 한다 (전수 검사 `docs/03-analysis/terms-audit.md`)
   - 준이 정한 구조는 앨리가 재설계하지 않는다 (필수1 → 2 → 3)
   - 정답 기준 = mes-plus2·3 앱. 회사마다 다른 것은 카드에 "회사마다 다름"
   - 나중에 판매: 팩(용어 파일)만 바꾸면 새 게임

## 1. 현재 상태

| 항목 | 값 |
|---|---|
| 플레이 | https://mes-term-game.vercel.app (**v0.6까지 배포됨**, 2026-12-05 Playwright로 PC·휴대폰·영어·`/lab/` 확인) |
| 저장소 | https://github.com/jooladen/mes-term-game (공개, `main` push = Vercel 자동 배포) |
| 로컬 | `pnpm dev --port 5193` → http://localhost:5193 (첫 화면 = 공장 지도, `/lab/` = 실습장) |
| 테스트 | 159개 통과 |
| 팩 | 한국어 `dev-core`(1판 19 · 2판 17 · 3판 17 문제 + 4판 용어 20 + 공장 지도 칸 11 · 사건 4) · `mes-basic`(용어 30) / 영어 `dev-core-en` · `mes-basic-en` (같은 구조) |
| 배포 상태 | v0.7.11까지 배포됨. **v0.7.12 ~ v0.8.0(기준정보 흐름 정정 + 묶음 1~7)은 로컬 커밋만** — 준이 "올려"·"푸시"라고 할 때만 push |

### 버전별 완료 (전부 Plan → Design → 분석 100%)
| 버전 | 기능 | 문서 (`docs/`) |
|---|---|---|
| v0.1 | MVP: 낙하 4칸, 분류·관계 문제 자동 생성, 인물 카드, 힌트 규칙 | `*/mes-term-game.*` |
| v0.2 | 소리(Web Audio 합성)·연출·결과 등급 | `*/game-polish.*` |
| v0.3-A | 타이틀·칸 아이콘·Pretendard 내장·팩 브랜드 | `*/first-impression.*` |
| v0.4 | 개발자 필수 팩, 직접 쓴 문제지, 팩 선반·판 버튼, ERP·IS·MES 칩·★·흐름 그림 | `*/dev-core-pack.*` |
| — | 용어 30개 전수 검사 | `03-analysis/terms-audit.md` |
| v0.5 | **공장 지도**: 첫 화면 = 지도 + "▶ 다음 칸", 칸 = 버튼 카드 4종 질문(손에 쥐는 것·필요한 것·누가·다음) + 연결 문제, 1·2바퀴 + 사건 파일, 🚚 AUFNR 토큰·✉️ 봉투, 용어 도감, 기존 화면 = "용어 연습장" | `*/factory-map.*` (Design 7-1장 = 구현 중 변경 10건) |
| v0.6 ① | S1 기준정보 칸 + S0 "SO 아님" 주의 줄 | `*/factory-map.*` (FM-09·10, Design 7-2, 분석 6-1) |
| v0.6 ② | 모바일 화면 맞추기 (PC 그대로, 휴대폰은 축소 + 터치 ⏸) | `*/mobile-fit.*` |
| v0.6 ③④ | 시뮬레이터 대조 검사 + 실습장 링크 (`/lab/`, `pnpm sync:lab`) | `*/simulator-link.*` |
| v0.6 ⑤ | 영문판 (ISA-95·SAP 용어, 착수 = Chaksu, EN/한 버튼, 글자 크기 자동 맞춤) | `*/english-edition.*` |
| v0.6.1 | 지도 논리 바로잡기: 기준정보 = 사슬 밖 "바탕"(토큰 안 지나감), 준비 3종 = "＋ 순서 없음", ★ 봉투 → 🏢 ERP 표지, 도감 팩 구분 버그 | `*/factory-map.*` (FM-11~14, Design 7-3, 분석 6-2) |
| v0.6.2 | 헷갈림 4곳: 도감 용어 카드 안내, "입고" 두 뜻(자재입고 ↔ 생산입고), 휴대폰 터치 문구, 플레이 중 언어 버튼 잠금 | `*/clarity-pass.*` |
| v0.7 | **복습 상자**: 틀린(힌트 본) 카드 → 1일 뒤 → 맞히면 3일 뒤 → 맞히면 졸업. 지도 "🔁 오늘 복습", 도감 "🎯 3일 뒤 재시험 정답률" (처음 Plan 성공 지표) | `*/review-deck.*` |
| v0.7.1 | 판 진행 표시: 게임판 "남은 n"(틀림·힌트면 빨강), 끝나면 1초 "🎉 ○○ 클리어!"/"💥 바닥이 찼어요", 결과 제목에 판 이름 | `*/round-feedback.*` |
| v0.7.2 | ERP 구역: 지도에서 S0 오더생성 둘레에 🏢 ERP 점선 구역(ERP에서 하는 일), ★ 봉투도 그 구역으로. 따로 떨어진 ERP 표지 제거 | `*/erp-zone.*` |
| v0.7.3 | 시스템 경계: S2 수신 둘레 🔗 IS 점선 구역, 지도 오른쪽 위 🏭 MES 이름표 (색 = 칸 윗줄 색). 미결: 봉투 IS 경유, S1 소속, 카드 "예: SAP CPI" | `*/system-zones.*` |
| v0.7.4 | **정정**: v0.7.3의 S2 수신 IS 구역은 틀림 → IS는 S0 ▶ S2 사이 🔗 관문, S2 수신 시스템 IS→MES(데이터), ★ 봉투 ★칸 → IS → ERP 두 번 비행. 근거 = 실습장 원본 | `*/is-gate.*` |
| v0.7.5 | 지도 범례: "?" 버튼 → 범례 상자(처음 한 번 자동, `mtg.legendSeen`), ERP로 보냄 표시 ★ → ✉️(지도·카드·블록), 버튼 "▶ 시작: ○○", 안내 "문제 5~6개 한 판"(실측, 테스트 고정) | `*/map-legend.*` |
| v0.7.6 | 실습장 입구: 지도 머리줄 🧪(새 탭), 영문 팩은 `lab/index.html?lang=en` → 실습장 위 영어 안내 띠(브라우저 번역 쓰라고) + 한글 없는 글 `translate="no"`. 휴대폰 `#S3` 스크롤 보정. **미확인: 실제 크롬 번역을 켠 화면** | `*/lab-entry.*` |
| v0.7.7 | 기준정보 규칙(준 결정): 실습장 기준정보(ITEM·BOM·ROUTING·EQUIPMENT·WORKER)는 **이 앱에서는 ERP에서 받아 온다고 봄(회사마다 다름), 소속은 MES**. "누가" 보기 `기준정보 (ERP에서 받음)`, `ERP`와 같이 안 냄, PBT·비가동·PRI는 `현장` | `*/master-data-source.*` |
| v0.7.8 | 범례 "바탕" 줄 + S1 카드 메모에 "어떻게": ERP에서 바뀐 것만 IS 거쳐 주기 배치(예: 하루 1번)로 MES 테이블에 (회사마다 다름) | `*/master-data-source.*` §6 |
| v0.7.9 | 지도 이름표 "바탕" → "기준정보", 범례 "MES 바탕에 깔린 기준정보 …" (준 지시) | `*/master-data-source.*` §7 |
| v0.7.10 | 기준정보 칸 위치(A안): S1을 위 줄 오른쪽 🏭 MES 아래로, 왼쪽에 "🏢 ERP → 🔗 IS 배치 →" | `*/master-data-source.*` §8 |
| v0.7.11 | 지도 진행 초기화: 머리줄 `🧪 ? ↺ 📖`, ↺ → 지도 안 확인 상자 → 별·해결한 사건만 비움 (도감·복습·최고 점수 유지) | `*/progress-reset.*` |
| v0.7.12 | 기준정보 흐름 정정(준): **MES 배치(스케줄러)가 IS에서 가져옴** — 흐름 글 "🏢 ERP → 🔗 IS → ⏰ MES 배치 →", 범례·S1 메모 같은 말 (회사마다 다름) | `*/master-data-source.*` §9 |
| v0.8.0-1 | 링크 미리보기(og·트위터 카드, `public/og.png` ← `scripts/og-card.html`) + 지도 "만든 사람·문의"(연락처 `content/about.json`, 지금은 GitHub·이슈만 — 이메일·오픈채팅·전화는 준 값 필요) | `*/share-about.*` |
| v0.8.0-2 | 처음 방문 30초 안내: 범례 맨 위 "👋 처음 오셨나요?" 3단계 + [▶ 바로 한 판] | `*/first-steps.*` |
| v0.8.0-3 | 회의 한 장면: 칸을 깨면 결과 화면에 말풍선 대화(11칸 한·영 **초안**, 검토 목록 `docs/meeting-lines-review.md`) | `*/meeting-scene.*` |
| v0.8.0-4 | 실력 한 줄(버튼·카드·사건·별) + 🎓 수료증(모든 칸 별 → 이름 입력 → PNG, 학습 기록용 표시) | `*/skill-cert.*` |
| v0.8.0-5 | 📅 오늘의 칸 + 🔥 연속(`mtg.daily.*`), 🏅 업적 10개(🎓 상자), 🚨 사건 판 보스 연출(속도 그대로) | `*/fun-pack.*` |
| v0.8.0-6 | 홈 화면에 추가(PWA): manifest·아이콘·오프라인 도우미(네트워크 먼저, 끊기면 캐시) | `*/pwa.*` |
| v0.8.0-7 | 마감 품질: 화면 문구 170개 한·영 전수 점검을 테스트로 고정 (영어 감수·실제 기기는 사람 확인 필요) | `*/polish.*` |

## 2. 다음 작업

1. **준이 직접 휴대폰으로 해 보기**: 배포 주소를 휴대폰 브라우저로 열어 한 판 (앨리는 Playwright 흉내로만 확인함)
2. **준 판정**: 첫 화면 "다 해봐야겠다"인지 (v0.5 기준), 휴대폰에서 실제로 할 만한지
3. 콘텐츠 확인: S1 카드·문제 3개, 영어 번역(특히 Chaksu 선택), 버튼 카드 "필요한 것" 오답
- 새 칸·사건 추가 = `map.json`만 수정 (한국어·영어 둘 다). `pnpm validate:content`가 칸 id·연결 문제·"누가" 이름·**시뮬레이터 이름**을 검사
- mes-plus2 시뮬레이터를 고치면 `pnpm sync:lab` → `public/lab/index.html` 다시 복사 (원본 `Desktop/mes-plus2/index.html`, git 아님)

## 3. 미결 사항 (준 확인 필요)

| # | 내용 |
|---|---|
| 1 | dev-core 문제 50개 · 용어 20개 내용 확정 (특히 오답이 실제로 맞는 경우) |
| 2 | ~~4판 `DELIVERED_YN` 소속~~ → **ERP로 확정** (2026-12-05, 준 "확정"). ERP 오더 테이블의 칸, 값은 수신 tx A가 N → Y |
| 3 | 문서 불일치: 작업지시 상태 3칸(mes-plus) vs 5칸(mes-plus2·3) / 재전송 E→Y vs E→P→Y / 생산입고가 SEND_HISTORY를 남기나 / PBT·비가동 입력 주체 → 앱 기준으로 가고 카드에 표시 |
| 4 | 게임 이름 (지금 가칭 TERM DROP — `pack.json` `brand.title`만 바꾸면 됨) |
| 5 | 배포: "올려"라고 하면 `git push` (Vercel 자동 배포 후 브라우저로 확인) |

## 4. 구조 한눈에

```
content/packs/{팩}/pack.json · terms.json · questions.json · map.json(선택)   ← 콘텐츠 (팩 폴더 추가 = 새 게임)
content/i18n/ko.json · en.json                                ← 화면 문구 (같은 키, 팩은 pack.json "lang")
public/lab/index.html                                         ← 실습장 = mes-plus2 시뮬레이터 사본 (pnpm sync:lab)
src/core/        게임 규칙 (순수 TS, 브라우저 모름): 문제 생성, 덱, 판정, 상태, 이벤트, 등급
src/content-loader/  Zod 검증 + 교차 검사 (해설에 정답 없으면 오류), 팩 묶음(glob)
src/audio/ src/render/ src/ui/ src/platform/   소리 · Canvas · HTML 화면 · 저장/입력
src/app.ts (흐름) · app-overlay.ts (오버레이 연결) · pack-session.ts (연습장 팩·판 선택·기록) · play-content.ts (고른 판의 내용·카드)
src/map-mode.ts (공장 지도: 칸·사건 문제, 결과 기록, 지도·도감 데이터) · map-progress.ts (별·바퀴·다음 칸 순수 계산)
```
의존 방향: ui·render·audio·platform·content-loader → core. core는 아무것도 import하지 않음.

## 5. 명령

| 명령 | 용도 |
|---|---|
| `pnpm dev --port 5193` | 개발 서버 |
| `pnpm typecheck` · `pnpm test` · `pnpm coverage` | 검사 (typecheck가 lint 겸용) |
| `pnpm validate:content` | 모든 팩 검증 (해설에 정답, 관계 문제, 빈 판, 지도, 실습장 대조, 글꼴 범위) |
| `pnpm sync:lab` | mes-plus2 시뮬레이터 → 실습장 사본 + 단계 이동 연결 코드 |
| `pnpm build` | 정적 빌드 → `dist/` |

## 6. 함정 (실제로 당한 것)

| 함정 | 교훈 |
|---|---|
| `import.meta.glob` 옵션을 변수로 빼면 게임이 안 뜸. **빌드는 성공**으로 나옴 | 옵션은 객체 리터럴로. 실제 glob 호출 테스트 있음 (`tests/dev-core.test.ts`) |
| 빌드·테스트 통과 ≠ 화면 정상 | **UI 변경 후 반드시 브라우저로 확인** (전역 규칙 5). 이번 세션 실제 버그 다수를 브라우저에서 잡음 |
| 합성 이모지(🧑‍💻)가 Windows에서 둘로 갈라짐 | 한 글자 이모지만 |
| 긴 테이블 이름이 글자 중간에서 끊김 | `render/text.ts`가 밑줄 뒤에서 끊음. 새 문구는 실제 글꼴로 측정 |
| `git filter-branch`가 이력에서 지운 파일을 **로컬 디스크에서도 지움** | 이력 재작성 전 대상 파일을 따로 복사. 백업 ref(`refs/original`)로 복구했음 |
| bkit 훅이 `reflog expire`·`gc`를 막음 | 필요 없으면 하지 말 것 (push는 도달 가능한 커밋만 보냄) |
| `vercel login`은 셸마다 다름 | `! vercel login`(이 세션)으로. 웹 로그인 ≠ CLI 로그인 |
| 문서끼리 다른 곳이 많음 (mes-plus/2/3) | 앱(mes-plus2·3) 기준, 다르면 준에게 묻기 |
| 개발 서버에서 코드 수정 후 HMR로 앱이 두 개 떠 키가 두 번 먹음 (Esc가 카드 닫기 + 일시정지) | 이상하면 먼저 새로 고침 후 재현. 배포본과 무관 |
| 지도 판에서 번호 키 = 그 칸으로 **바로 착지** | 번호 뒤에 스페이스를 또 누르면 다음 블록이 떨어짐 (테스트 조작 실수 주의) |
| **claude-in-chrome으로 창 크기를 바꾸면 준의 크롬 창이 그대로 작아짐** (2026-12-05 실제 발생) | 화면 크기·모바일 확인은 **Playwright**(별도 브라우저, `newContext({viewport, hasTouch, isMobile})`)로만. 준의 크롬은 건드리지 않음 |
| Zod `trim()`이 끝 공백이 의미 있는 값("Prev button: ")을 망가뜨림 | 그런 필드는 trim 없이 (`schema.ts` previousPrefix) |
| 영어는 같은 뜻이 한국어보다 넓음 | 새 문구는 실제 글꼴로 실측 (`render/text.fitText` 3줄 규칙, english-edition 분석 1장 방법) |

## 7. 참고 자료 위치

| 자료 | 경로 |
|---|---|
| 필수 1·2·3 | `Desktop/mes-plus2/docs/learning/07-1~3.필수*.md` |
| 버튼 14개 다섯 줄 해부 (공장 지도의 주 자료) | `Desktop/mes-plus2/docs/learning/07-fourteen-buttons-dissected.md`, `06-버튼 하나를 다섯 줄로*.md` |
| 등장인물표 (어느 편: SAP/IS/IF/MES) | `Desktop/mes-plus2/docs/learning/00-등장인물표-cast-of-characters.md`, `09.테이블 위치.md` |
| 실무 0~7단계 워크북 | `Desktop/mes-plus/learning/07-step-by-step-memorize.md` |
| Spring·Oracle 판 (다섯 줄 규칙) | `Desktop/mes-plus3/prompt/01.md`, `docs/HANDOFF.md` |
