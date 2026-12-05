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
| 플레이 | https://mes-term-game.vercel.app (**v0.5 공장 지도 배포됨**, 2026-12-05 브라우저 확인) |
| 저장소 | https://github.com/jooladen/mes-term-game (공개, `main` push = Vercel 자동 배포) |
| 로컬 | `pnpm dev --port 5193` → http://localhost:5193 (첫 화면 = 공장 지도) |
| 테스트 | 140개 통과, core 커버리지 98.6% |
| 팩 | `mes-basic`(MES 기본 용어 30) · `dev-core`(개발자 필수: 1판 16 · 2판 17 · 3판 17 문제 + 4판 용어 20 + **공장 지도 `map.json`** 칸 10 · 사건 4) |

### 버전별 완료 (전부 Plan → Design → 분석 100%)
| 버전 | 기능 | 문서 (`docs/`) |
|---|---|---|
| v0.1 | MVP: 낙하 4칸, 분류·관계 문제 자동 생성, 인물 카드, 힌트 규칙 | `*/mes-term-game.*` |
| v0.2 | 소리(Web Audio 합성)·연출·결과 등급 | `*/game-polish.*` |
| v0.3-A | 타이틀·칸 아이콘·Pretendard 내장·팩 브랜드 | `*/first-impression.*` |
| v0.4 | 개발자 필수 팩, 직접 쓴 문제지, 팩 선반·판 버튼, ERP·IS·MES 칩·★·흐름 그림 | `*/dev-core-pack.*` |
| — | 용어 30개 전수 검사 | `03-analysis/terms-audit.md` |
| v0.5 | **공장 지도**: 첫 화면 = 지도 + "▶ 다음 칸", 칸 = 버튼 카드 4종 질문(손에 쥐는 것·필요한 것·누가·다음) + 연결 문제, 1·2바퀴 + 사건 파일, 🚚 AUFNR 토큰·✉️ 봉투, 용어 도감, 기존 화면 = "용어 연습장" | `*/factory-map.*` (Design 7-1장 = 구현 중 변경 10건) |

## 2. 다음 작업

1. **준 판정 (v0.5 통과 기준)**: https://mes-term-game.vercel.app 첫 화면을 보고 "다 해봐야겠다"가 나오는가. 아니면 무엇이 걸리는가
2. 버튼 카드 10장 내용 확인 — 특히 "필요한 것" 오답이 실제로는 필요한 경우가 있는지 (`factory-map.analysis.md` 6장)
3. 다음 배포도 준이 "올려"라고 할 때만 push (Vercel 자동 배포 후 브라우저로 확인)
4. **v0.6 할 일 5개 — 준 확정 순서**: ① S1 기준정보 칸 → ② 모바일 화면 맞추기 → ③ 시뮬레이터 대조 검사 → ④ 실습장 링크 → ⑤ 영문판. 상세는 `ROADMAP.md` "v0.6 다음 할 일". mes-plus2 시뮬레이터(`Desktop/mes-plus2/index.html`, git 아님) 공개 배포 OK
   - 휴대폰에서 "창을 키워 주세요"가 뜨는 것은 고장이 아님: 최소 화면 560×640 설계 (모바일은 Plan에서 미뤘던 범위)
- 새 칸·사건 추가 = `content/packs/dev-core/map.json`만 수정. `pnpm validate:content`가 칸 id·연결 문제·"누가" 이름을 검사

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
content/i18n/ko.json                                          ← 화면 문구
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
| `pnpm validate:content` | 모든 팩 검증 (해설에 정답, 관계 문제, 빈 판, 글꼴 범위) |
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

## 7. 참고 자료 위치

| 자료 | 경로 |
|---|---|
| 필수 1·2·3 | `Desktop/mes-plus2/docs/learning/07-1~3.필수*.md` |
| 버튼 14개 다섯 줄 해부 (공장 지도의 주 자료) | `Desktop/mes-plus2/docs/learning/07-fourteen-buttons-dissected.md`, `06-버튼 하나를 다섯 줄로*.md` |
| 등장인물표 (어느 편: SAP/IS/IF/MES) | `Desktop/mes-plus2/docs/learning/00-등장인물표-cast-of-characters.md`, `09.테이블 위치.md` |
| 실무 0~7단계 워크북 | `Desktop/mes-plus/learning/07-step-by-step-memorize.md` |
| Spring·Oracle 판 (다섯 줄 규칙) | `Desktop/mes-plus3/prompt/01.md`, `docs/HANDOFF.md` |
