# HANDOFF — TERM DROP (mes-term-game)

> 다음 세션이 **이 문서 하나로** 이어받을 수 있게 정리 · 최종 갱신 2026-12-06 · 작성 앨리
> 읽는 순서: 0장(준이 원하는 것) → 1장(지금 상태) → 3장(확정된 결정) → 4장(다음 할 일) → 9장(함정)

---

## 0. 준이 원하는 것 (가장 중요 — 모든 판단의 기준)

> **실무 회의에서 오가는 말을 바로 알아듣고, 이상하면 질문할 수 있는 MES 개발자가 되는 것.**

1. 버튼(프로세스)마다 사슬이 머리에 박혀야 한다:
   **손에 쥐는 것 → 그걸 만들려면 필요한 것 → 그건 누가 만들어 주나 → 내 결과는 다음에 누가 받나**
2. 외우는 과정이 재밌어서 "우와, 다 해봐야겠다"가 되어야 한다. **도망가고 싶으면 실패.**
3. 지킬 것
   - 모르는 블록 → 눌러서 카드 → 이해 → 맞히기 (준이 플레이로 발견한 핵심 흐름)
   - 카드에는 정답이 **정확히** 있어야 한다 (전수 검사 `docs/03-analysis/terms-audit.md`)
   - 준이 정한 구조(필수1 → 2 → 3, 판 구성)는 앨리가 재설계하지 않는다. 정확성은 콘텐츠 안에서 해결
   - 정답 기준 = **실습장 원본(mes-plus2)**. 시스템 경계·흐름을 그리기 전에 실습장 IF 정의부터 확인 (3장 1번)
   - 회사마다 다른 것은 "회사마다 다름", 이 앱에서만 정한 약속은 "이 앱에서는"이라고 표시
   - 팩(용어 파일)만 바꾸면 새 게임 — 판매 대비 구조

### 0-1. 돈 (2026-12-05 대화 정리)
| 항목 | 정리 |
|---|---|
| 목표 | 무료로 풀고 반응 보기 → 돈이 되는 길로 연결 |
| 앨리 점수 | 무료 공개 기준 62/100 (재미는 실사용자 0명이라 불확실) — v0.8.0 이후 재평가 필요 |
| Vercel | 지금 무료(Hobby) = **개인·비상업만**. 광고·결제·후원을 붙이려면 Pro(유료) 또는 다른 호스팅. 지금처럼 광고 없이는 문제없음 |
| itch.io | 올리기 쉬움(우리 빌드 그대로: 상대 경로). 손님 = 인디 게이머라 판매처로는 약함 → **알리는 창구 + 후원**. 2026-12-06 **No payments**로 등록(결제 설정 전이라). 후원은 itch 결제 설정 뒤 `$0 or donate`로 |
| 추천 판매 경로 | ① SI·제조 회사 신입 교육(B2B) ② 인프런 "MES 입문" 강의 + 실습 도구 ③ 크몽 교육 상품. 게임은 데모·간판 |
| 문의 통로 | 지도 "만든 사람·문의" (`content/about.json`) — **💬 카카오 오픈채팅**(2026-12-06, 방 이름 "TERM DROP(제조MES게임 개발 협의)", 주소는 `about.json`) · GitHub · 이슈. 이메일·전화는 아직 빈 칸 |

## 1. 현재 상태

| 항목 | 값 |
|---|---|
| 플레이 | https://mes-term-game.vercel.app — **v0.8.2(묶음 A·B·C)까지 배포됨** (2026-12-08 `54cb2b3`, 배포 번들 `index-Cmig_DlB.js` = 로컬 빌드, "그만하고 나가기"·"세로로 돌려"·`ignoreVary`·높이 맞춤 클래스가 배포본에 있음). 다크 hover 고침은 아직 로컬 |
| 저장소 | https://github.com/jooladen/mes-term-game (공개, `main` push = Vercel 자동 배포) |
| itch.io | https://jooladen.itch.io/term-drop — **공개(Public, 검색 노출, 2026-12-06 준 전환)**. 로그인 없이 페이지·게임 index·JS·실습장 200 확인. 2026-12-06 v0.8.0 빌드(`assets/index-DL3bLMkS.js`) ZIP 업로드, 페이지 안에서 한 판 진행·답 클릭 확인. **같은 날 v0.8.1(`ed953cf`, `assets/index-OP0NK-3C.js`)로 교체** — 임베드 `html-classic.itch.zone/html/21136179/`가 새 번들 제공(200), 화면에 [건너뛰기] 보임, 번들 안 오픈채팅 주소 확인. itch iframe에 sandbox 없음 → 오픈채팅 새 탭이 막히는 설정은 없음(실제로 눌러 보기는 준 휴대폰). 설정: 제목 "TERM DROP — MES 용어 게임 / MES Terms Game" · HTML · In development · No payments · Educational · 태그 quiz·learning·korean·vocabulary·manufacturing · AI 공개 Yes(Code·Text & Dialog) · 960×720 · Mobile friendly·전체 화면·스크롤·자동 시작 · Comments. 표지 = `scripts/itch-cover.html`. **첫날 숫자(2026-12-06, 준 Analytics 화면)**: Views 4 · Browser Plays 4 · 7d Impressions 139 (= itch 목록·검색에 표지가 보인 횟수, 클릭 아님) — 준 본인 확인분 포함, 일주일 뒤 비교 기준 |
| 로컬 | `pnpm dev --port 5193 --strictPort --bypass-lock` → http://localhost:5193 (첫 화면 = 공장 지도, `/lab/` = 실습장) |
| 테스트 | **256개 통과** (파일 27개) · typecheck·validate·build 0 에러 |
| 커밋 | 이 문서 갱신 직전까지 72개 (`836bf71`). 최신은 `git log --oneline -5` |
| 팩 | 한국어 `dev-core`(연습장 1~4판 + **공장 지도: 칸 11 · 바퀴 2(7칸/10칸) · 사건 4**) · `mes-basic`(용어 30) / 영어 `dev-core-en` · `mes-basic-en` (같은 구조) |
| 도감 | 카드 84장 |
| 배포 규칙 | **준이 "푸시"·"올려"라고 할 때만** push. push 전 민감정보 검사(.env·info.md·prompt/·.bkit·키·이메일·전화) |

### 1-1. 버전별 완료 (전부 Plan → Design → 분석 100%, 문서는 `docs/0{1,2,3}-*/…/<이름>.*`)
| 버전 | 기능 | 문서 이름 |
|---|---|---|
| v0.1 | MVP: 낙하 4칸, 분류·관계 문제 자동 생성, 인물 카드, 힌트 규칙 | `mes-term-game` |
| v0.2 | 소리(Web Audio 합성)·연출·결과 등급 | `game-polish` |
| v0.3-A | 타이틀·칸 아이콘·Pretendard 내장·팩 브랜드 | `first-impression` |
| v0.4 | 개발자 필수 팩, 직접 쓴 문제지, 팩 선반·판 버튼, ERP·IS·MES 칩, 흐름 그림 | `dev-core-pack` |
| — | 용어 30개 전수 검사 | `03-analysis/terms-audit.md` |
| v0.5 | **공장 지도**: 첫 화면 = 지도 + "▶ 시작", 칸 = 버튼 카드 4종 질문 + 연결 문제, 1·2바퀴 + 사건 파일, 🚚 AUFNR 토큰·✉️ 봉투, 용어 도감, 기존 화면 = "용어 연습장" | `factory-map` |
| v0.6 | S1 기준정보 칸·S0 "SO 아님" / 모바일 / 시뮬레이터 대조 + 실습장 / 영문판 | `factory-map` · `mobile-fit` · `simulator-link` · `english-edition` |
| v0.6.1~2 | 지도 논리 바로잡기, 헷갈림 4곳 | `factory-map` · `clarity-pass` |
| v0.7 | **복습 상자** (틀린 카드 1일 → 3일 → 졸업, "3일 뒤 재시험 정답률") | `review-deck` |
| v0.7.1 | 판 진행 표시 "남은 n", 끝 한 박자 1초, 결과 제목에 판 이름 | `round-feedback` |
| v0.7.2 | 🏢 ERP 구역 (S0 둘레) | `erp-zone` |
| v0.7.3 | 🏭 MES 이름표 (IS 구역은 v0.7.4에서 정정) | `system-zones` |
| v0.7.4 | **정정**: IS는 버튼이 아니라 S0 ▶ S2 사이 🔗 관문, S2 수신 = MES, ✉️ 봉투 MES → IS → ERP | `is-gate` |
| v0.7.5 | 지도 범례 "?", ERP로 보냄 = ✉️, "▶ 시작", "문제 5~6개 한 판" | `map-legend` |
| v0.7.6 | 🧪 실습장 입구(새 탭), 영문판 실습장 번역 안내 띠, 휴대폰 단계 이동 보정 | `lab-entry` |
| v0.7.7~12 | 기준정보 규칙(3장 2번), "바탕" → "기준정보", 칸 위치 MES 쪽, 흐름 = MES 배치가 IS에서 가져옴 | `master-data-source` (§6~9) |
| v0.7.11 | ↺ 지도 진행 초기화 (별·사건만, 도감·복습 유지) | `progress-reset` |
| v0.8.0-1 | 링크 미리보기(og 카드) + 만든 사람·문의 | `share-about` |
| v0.8.0-2 | 처음 방문 30초 안내 + [▶ 바로 한 판] | `first-steps` |
| v0.8.0-3 | 회의 한 장면 (칸을 깨면 말풍선, 11칸 한·영 **초안**) | `meeting-scene` |
| v0.8.0-4 | 실력 한 줄 + 🎓 수료증 PNG | `skill-cert` |
| v0.8.0-5 | 📅 오늘의 칸 · 🔥 연속 · 🏅 업적 10 · 🚨 사건 보스 연출 | `fun-pack` |
| v0.8.0-6 | 홈 화면에 추가(PWA) + 오프라인 | `pwa` |
| v0.8.0-7 | 화면 문구 170개 품질 테스트 | `polish` |
| v0.8.1 | 처음 안내 [건너뛰기] + "?"로 다시 보기 (FS-04·05) / 연습장 [‹ 공장 지도로] + 지도 아래 링크 누르는 자리 32px + 만든 사람 상자가 보이게 굴림 (NT-01~03) | `first-steps` · `nav-touch` |
| v0.8.2 | **빠진 것 점검**(`gap-hunt`) → 묶음 A 9개: 입력칸 키 가로채기 · 화면 높이 맞춤 · 일시정지 [그만하고 나가기] · 한글 입력 상태 키 · 떠나면 음악 멈춤 · 답 표시 중 일시정지 · 가로 안내 · blur 일시정지 · 다시 할 때 3-2-1(숫자는 블록 반대쪽) | `gap-hunt` · `play-guard` |
| v0.8.2-C | 복습 "내일" = 내일 0시 · 날 바뀌면 지도 새로 · 답 칸 누르면 언제나 답(블록 판정 여유가 답 칸 침범하던 것) · 첫 방문 뒤 오프라인(페이지가 받은 파일을 캐시에 + `sw.js` `ignoreVary`) · 배율 변경 선명 · 키 꾹 = 한 번 · 움직임 줄이기 존중 · 최고 점수 기억 | `gap-c` |
| v0.8.2-B | 답 칸 글자 잘림 없앰: 14px 3줄 · 12px 4줄 · 11px 5줄(번호 밑으로) + 잘림 0 테스트(브라우저에서 잰 글꼴 폭 표 `tests/fixtures/pretendard-600-widths.json`). 한국어 9 → 0 · 영어 14 → 0 (영어 2개 문구는 준이 A안 선택: S4 holds "…WORK_ORDER·equip RUNNING", S1 next "S3 prep trio (BOM·ROUTING·WORKER) · S4 Chaksu (ROUTING)") | `label-fit` |
| v0.8.2+ | 다크 모드에서 마우스 올리면 배경이 흰색이 되던 곳 4개 (준 발견, 한 줄 고침이라 Plan 없이 9장 함정에 기록): **📅 오늘의 칸은 마우스를 올려도 아무 변화 없음**(준 결정 — "공장 지도·1바퀴 글처럼") · 🎓 수료증 · 카드 실습장 링크 · 도감 칸은 다크 hover 색 추가 + 지킴이 테스트 | `tests/dark-hover.test.ts` |

## 2. 지금 화면 (지도 기준, 위에서 아래로)

```
TERM DROP                         [🧪] [?] [↺] [📖 n/84]   ← 실습장(새 탭)·범례·초기화·도감
공장 지도 · 1바퀴 · 필수1 사슬
버튼 n/11 · 카드 n/84 · 사건 n/4 · ★ n/33     [🎓 수료증]  ← 실력 줄 (수료증·업적 상자)
[📅 오늘의 칸: S4 착수 — 깨면 🔥 n일 연속]
(범례 / 초기화 확인 / 수료증 상자가 여기에 끼워짐)
🏢 ERP → 🔗 IS → ⏰ MES 배치 →            🏭 MES
                                      [S1 기준정보]
┊S0 오더생성┊ 🔗IS▶ [S2 수신] ▶ [S2 확정] ▶ [S3 불출✉️]
└🏢 ERP┘                                         ▼
          [S7 입고✉️] ◀ [S5 실적✉️] ◀ [S4 착수]
(3바퀴: 🚨 사건 파일 목록)
[🔁 오늘 복습 n] [▶ 시작: ○○]                         ← 화면 아래에 붙음
칸 하나 = 문제 5~6개 한 판 · …      [만든 사람·문의 ›] [용어 연습장 ›]
```
- 처음 방문: 범례 자리에 "👋 처음 오셨나요?" 안내가 열린 채 시작, 제목 옆 [건너뛰기]. "?"로 열 때마다 안내 + 범례 (v0.8.1)
- 용어 연습장 화면: 맨 위 왼쪽 [‹ 공장 지도로] (PC는 Esc도 됨, v0.8.1)
- 판 중: P·Esc(휴대폰은 ⏸) → [계속하기] · [그만하고 나가기](기록 없이 나감). 탭·앱·창을 떠나도 자동 일시정지, 다시 하면 3-2-1 (v0.8.2)
- 게임판 크기: 폭 480 기준, 화면 높이가 낮으면 높이에 맞춰 줄어듦 (노트북 1366×768에서 답 칸까지 보임, v0.8.2)
- 결과 화면: 점수·정답률·받은 별·최대 연속 + (칸을 깼으면) 💬 회의 한 장면 + 틀린 용어
- 사건 판: 게임판 빨간 경고 테두리 맥박 + HUD 🚨 (속도는 그대로)

## 3. 확정된 결정 (되돌리지 말 것 — 근거와 날짜)

| # | 결정 | 근거 / 누가 |
|---|---|---|
| 1 | **시스템 경계**: ERP(S0 오더생성) → IS(중계, 버튼 아님) → MES. **MES는 IS하고만 통신**. S2 수신 = MES 버튼(MES가 IS에 GET → MES DB의 `IF_PROD_ORDER`). 송신 3개(불출 IF-MM-001·실적 IF-PP-002·입고 IF-PP-003)도 MES → IS(POST) → ERP | 실습장 원본 IF 정의·설명 문구. 준 지적 (v0.7.3 오류 → v0.7.4 정정) |
| 2 | **기준정보 규칙** (이 앱에서는): 실습장 기준정보 ITEM·BOM·ROUTING·EQUIPMENT·WORKER는 ERP에서 받아 온다고 봄(회사마다 다름), **소속은 MES**, **MES의 배치(스케줄러)가 주기적으로 IS에서 가져옴**. "누가" 보기 이름 `기준정보 (ERP에서 받음)` / en `Master data (from ERP)` | 준 결정 2026-12-05. SAP 공식 표준 예시(ERP가 밀어 보냄)와 다를 수 있어 "회사마다 다름" 유지 |
| 3 | "누가" 문제에서 **헷갈리는 보기를 함께 내지 않음** (`ERP` ↔ `기준정보 (ERP에서 받음)`, `앞 버튼: S1 기준정보`). 모자라면 다른 칸 `앞 버튼: ○○`로 채움 | 이전엔 BOM 문제에서 ERP가 오답 처리됨 → 공식과 반대 |
| 4 | PBT·비가동·PRI의 "누가" = `현장` (실습장: 착수 화면 입력) | 실습장 원본 "③ 착수 시 입력" |
| 5 | 시스템 표시(칸 윗줄 색) = **그 버튼을 누르는 시스템**. 문제 칩의 "IS"는 주제(연계)라는 뜻이라 그대로 | is-gate |
| 6 | ✉️ = **ERP로 보내는 버튼**(불출·실적·입고), ★ = **받은 별에만** | 같은 별이 두 뜻이던 문제 |
| 7 | 시간 숫자 금지: "1분" 대신 실측 "문제 5~6개" (칸 5~6, 사건 3~4). 테스트가 문구와 실제 문제 수를 함께 고정 | 잰 적 없는 숫자 금지 |
| 8 | `DELIVERED_YN` = ERP 오더 테이블의 칸 (값은 수신 tx A가 N → Y) | 준 "확정" |
| 9 | 초기화(↺) = 지도 별·해결 사건만. 도감·복습·최고 점수 유지. 브라우저 confirm 대신 지도 안 확인 상자 | 학습 기록 보호 |
| 10 | 영문 실습장 = 번역본 대신 **브라우저 번역 안내 띠**(`?lang=en`일 때만) + 한글 없는 글 번역 금지 | 준 "번역해서 보라고 표시해주면?". 번역본은 원본과 어긋남 |
| 11 | 연락처: 값이 빈 칸은 버튼 없음. **앨리가 이메일·전화를 짐작해 넣지 않음**. 전화 공개는 비추천(업무용·050 안심번호 권장) | 준 "연락 많이 오게" + 개인정보 |
| 12 | 회의 대사 = 앨리 초안 → 준 검토 | 준 선택 |
| 13 | 수료증에 "학습 기록용 (공식 자격 아님)" | 오해 방지 |
| 14 | 사건 보스 판은 **연출만**, 속도 그대로 | 학습 난도를 올리지 않음 |
| 15 | 화면 확인은 **Playwright만**. 준의 크롬(claude-in-chrome)은 크기·창 건드리지 않음 | 2026-12-05 준 크롬 창이 작아진 사고 |
| 16 | mes-plus2 시뮬레이터(실습장 사본) 공개 OK | 준 "공개해도 돼" |
| 17 | **itch.io = 지금은 무료(No payments)**. 유료는 안 함. 댓글·플레이 수 등 반응이 오면 결제 설정 후 `$0 or donate`(후원)로 전환. 돈 되는 길은 0-1장(B2B·인프런·크몽) | 준 결정 2026-12-06. 유료 비추천 근거: itch 손님 ≠ 대상(한국 SI 신입), 실사용자 0명, 브라우저 게임·공개 저장소라 지키기 어려움 |
| 18 | **"만든 사람" 문구 = 강의·교육이 아니라 "같이 일할 개발자"**: "풀스택 개발자(Java/Spring · React/Vue)입니다. 이 게임처럼 현장이 쓰는 화면을 만드는 일, 함께하고 싶습니다." **경력 연수(29년)는 넣지 않음** | 준 결정 2026-12-06: "강의 설명할 MES 실력이 안 돼서", 원하는 건 "데려가서 일 시키고 싶게". 연락 버튼이 GitHub·이슈뿐이라 이메일·오픈채팅 값이 있어야 효과 있음 (4-1 1번) |

## 4. 다음 할 일

### 4-1. 준이 해야 하는 것 (앨리가 못 함)
1. **연락처 값** → `content/about.json`의 `email`·`kakao`(오픈채팅 주소)·`phone` (빈 칸이면 버튼 안 나옴)
   - ✅ 카톡 오픈채팅 넣음 (2026-12-06): 준이 방을 만들고 주소를 줌 → `about.json` `kakao`. 주소 응답 200·방 제목 확인, 390 화면에서 버튼 줄 **맨 앞**·새 탭 확인. 방을 지우면 버튼이 죽은 링크가 되므로 그땐 빈 칸으로 되돌릴 것
   - `tests/share-about`이 주소 모양을 검사 — 카톡 ID·개인 프로필 링크를 잘못 넣으면 테스트 실패
   - 남은 칸: 이메일(업무용 권장)·전화(비추천, 결정 11)
2. **회의 대사 검토** → `docs/meeting-lines-review.md` 칸마다 체크, 현장 말투로 고칠 곳 적기
3. **실제 휴대폰 확인**: 한 판 플레이 · "홈 화면에 추가" 아이콘(TD) · 카톡에 링크 붙여 미리보기 카드(카톡이 옛 미리보기를 캐시할 수 있음) · 영문(EN) → 🧪 → 크롬 "영어로 번역" 후 S0·S2 눌러 화면 깨짐 여부
4. **영어 감수** (특히 Chaksu, 회의 대사 영문)
5. 판매 경로 결정 (0-1장)
6. **itch.io 휴대폰 확인** (공개는 2026-12-06 완료): https://jooladen.itch.io/term-drop 에서 한 판 끝까지. 높이 720이 화면보다 크면 편집 → Viewport 640으로
7. **itch Analytics 비교** (2026-12-13 무렵): 첫날 Views 4 · Plays 4 · 7d Impressions 139 (1장 itch 줄)와 비교. 늘지 않으면 itch는 알리는 창구로만 두고 손 떼기 (준 2026-12-06 "일주일 보고 없으면 땡")
8. ~~v0.8.1 itch ZIP 다시 올리기~~ → 2026-12-06 완료 (1장 itch 줄)
9. ~~오픈채팅 손님 테스트~~ → 2026-12-06 완료: 준 휴대폰에서 버튼 → 카카오톡 넘어감 확인, 지인(다른 카카오 계정)이 메시지를 보내 준에게 도착 확인

### 4-2. 앨리가 바로 할 수 있는 것 (준 "진행" 필요)
1. **정리(먼저 권장)**: `src/ui/map-screen.ts` 299 · `src/app.ts` 299 · `src/map-mode.ts` 295줄 (v0.8.1 기준) → 지도 머리줄(🧪 ? ↺ 📖 + 실력 줄)을 `src/ui/map-header.ts`로 분리. 다음 기능을 넣으면 300줄 기준을 넘음
2. 연락처 값 받으면 `about.json` 채우기 + 화면 확인
3. 대사 검토 결과 반영 (`map.json` 한·영 `meeting`)
4. 주요 화면(지도·결과·수료증) 사진 비교 테스트 — 배치가 깨지면 자동으로 잡게
5. ~~itch.io용 ZIP~~ → 2026-12-06 완료. 새 버전을 올릴 땐 8-2 "itch ZIP" 명령으로 다시 만들고, 업로드·Save는 준 (itch 편집 → Uploads에서 옛 파일 교체 + "played in the browser" 체크)

## 5. 미결 사항 (준 확인 필요)

| # | 내용 |
|---|---|
| 1 | dev-core 문제 50개 · 용어 20개 내용 확정 (특히 오답이 실제로 맞는 경우) |
| 2 | 문서 불일치: 작업지시 상태 3칸(mes-plus) vs 5칸(mes-plus2·3) / 재전송 E→Y vs E→P→Y / 생산입고가 SEND_HISTORY를 남기나 → 지금은 앱(mes-plus2) 기준 |
| 3 | 게임 이름 (가칭 TERM DROP — `pack.json` `brand.title`, `index.html` og 제목, `manifest.webmanifest`, `scripts/og-card.html`·`scripts/itch-cover.html`, itch.io 페이지 제목 함께 바꿔야 함) |
| 4 | 카드에 "IS DB"·"예: SAP CPI" 서술 여부 (회사마다 다름) |
| 5 | 무료/정식 나눔 (1~2바퀴 무료, 사건·수료증·영문 정식 등) — 판매처 정한 뒤 |

## 6. 구조 한눈에

```
content/
  packs/{팩}/pack.json · terms.json · questions.json · map.json(선택)   ← 콘텐츠 (팩 폴더 추가 = 새 게임)
     map.json: givers(누가 표준 이름 4) · previousPrefix · baseIds · groups · laps · nodes(meeting 포함) · incidents
  i18n/ko.json · en.json        ← 화면 문구 170키 (같은 키·같은 {자리표시} — tests/text-quality)
  about.json                    ← 만든 사람·문의 연락처 (빈 값 = 버튼 없음)
public/
  lab/index.html                ← 실습장 = mes-plus2 사본 + 연결 코드 (pnpm sync:lab, 직접 고치지 말 것)
  og.png · icons/ · manifest.webmanifest · sw.js   ← 링크 미리보기 그림 · 앱 아이콘 · 설치 정보 · 오프라인 도우미
scripts/
  validate-content.ts · sync-lab.ts(연결 코드 BRIDGE 포함)
  og-card.html · app-icon.html  ← 그림 원본 (dev 서버에서 열어 Playwright로 찍음)
  itch-cover.html               ← itch.io 표지 원본 630×500 (한·영, 8-2 명령으로 찍음. PNG는 저장소에 안 둠)
src/
  core/         게임 규칙 (순수 TS, 브라우저 모름): 문제 생성(node-questions·question-factory), 덱, 판정, 상태, 등급, lab-link, progress
  content-loader/  Zod 검증(schema) + 교차 검사(check-map, lab-schema) + 팩 묶음
  render/ audio/   Canvas(블록·✉️·글자 맞춤 text.fitText) · 소리
  platform/     storage · input · language · pwa(오프라인 도우미 등록, 배포 빌드만)
  ui/           HTML 화면: map-screen(지도) · map-legend(범례·🧪·↺·처음 안내) · map-about · map-skill-bar(실력·수료증·업적·오늘의 칸) · certificate(수료증 그림) · map-animate(🚚·✉️) · dom(결과·회의 한 장면) · hud · button-card · question-card · dex-screen · i18n
  app.ts (흐름·프레임) · app-config · app-input(키→할 일) · app-overlay(화면 연결) · end-beat · end-summary
  map-mode.ts (지도: 칸·사건 문제, 기록, 화면 데이터) · map-progress.ts (별·바퀴·다음 칸) · map-skill.ts (실력·업적) · daily.ts (오늘의 칸·연속)
  review.ts · review-mode.ts (복습 상자) · pack-session.ts · play-content.ts
tests/          23파일 229개 · real-packs.ts(실제 팩 읽기 도우미)
```
의존 방향: ui·render·audio·platform·content-loader → core. core는 아무것도 import하지 않음.

## 7. 저장 키 (localStorage, 브라우저마다 따로)

> 사이트(도메인)마다도 따로: Vercel · itch.io(itch의 게임 전용 CDN 도메인) · localhost 기록은 서로 공유되지 않음

| 키 | 내용 | 초기화 ↺ 대상? |
|---|---|:---:|
| `mtg.map.<팩>` | 지도 진행 `{stars, solved, dex}` | 별·사건만 ✅ (dex 유지) |
| `mtg.review.<팩>` | 복습 상자 + 3일 뒤 정답률 | ❌ |
| `mtg.daily.<팩>` | 오늘의 칸 `{last, streak, best}` | ❌ |
| `mtg.best.<팩>.<판>` · `mtg.grade.<팩>.<판>` · `mtg.stage.<팩>` · `mtg.pack` | 연습장 최고 점수·등급·마지막 선택 | ❌ |
| `mtg.legendSeen` | 범례(처음 안내) 본 적 있음 — 자동으로 열지 말지만 정함. "?"는 이 값과 상관없이 안내 포함 (v0.8.1) | ❌ |
| `mtg.lang` · `mtg.theme` · `mtg.sfx` · `mtg.bgm` | 언어·테마·소리 | ❌ |
| (실습장) `mes-plus2-db-v1` | 실습장 SQLite 전체 (sql.js, CDN) | ❌ |

## 8. 작업 방식 · 명령

### 8-1. "같은 조건" = 준이 쓰는 말
Plan 문서 → (Design) → 구현 → 테스트 → **Playwright로 화면 확인(PC 1280 · 390 · 320 · 라이트 · 영문)** → 분석 100% → 로컬 커밋(기능 / 문서 따로). **푸시는 준이 말할 때만.** 질문 없이 진행.

### 8-2. 명령
| 명령 | 용도 |
|---|---|
| `pnpm dev --port 5193 --strictPort --bypass-lock` | 개발 서버 (이미 떠 있으면 "포트 사용 중"으로 실패 — 그대로 쓰면 됨) |
| `pnpm typecheck` · `pnpm test` · `pnpm coverage` | 검사 (typecheck가 lint 겸용, tests 폴더 포함) |
| `pnpm validate:content` | 팩 검증 (해설에 정답, 관계 문제, 빈 판, 지도, 실습장 대조, 글꼴 범위) |
| `pnpm sync:lab` | mes-plus2 → 실습장 사본 + 연결 코드 (원본 `Desktop/mes-plus2/index.html`) |
| `pnpm build` → `pnpm exec vite preview --port 5194` | 배포 빌드 확인 (오프라인 도우미는 여기서만 동작) |
| itch ZIP (PowerShell) | `pnpm build` 뒤 `Push-Location dist; & "$env:SystemRoot\System32\tar.exe" -a -cf <zip경로> *; Pop-Location` → 목록이 `assets/…`(슬래시)인지 확인. `index.html`이 ZIP 맨 위 |
| itch 표지 | `"$LOCALAPPDATA/ms-playwright/chromium-1243/chrome-win64/chrome.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=630,500 --screenshot=<png경로> "file:///<프로젝트 절대경로>/scripts/itch-cover.html"` (Playwright MCP가 다른 세션에 잡혀 있을 때도 됨) |
| PDCA 상태 | `CLAUDE_PROJECT_DIR="$(pwd -W)" node -e "require('C:/Users/jooladen/.claude/plugins/cache/bkit-marketplace/bkit/2.1.41/lib/pdca/status-core.js').updatePdcaStatus('<기능>','check',{matchRate:100,analysisDoc:'docs/03-analysis/<기능>.analysis.md'})"` |

### 8-3. 확인 방법 (실제로 쓴 것)
| 확인 대상 | 방법 |
|---|---|
| 화면 배치·겹침 | Playwright `browser.newContext({viewport, hasTouch, isMobile, deviceScaleFactor:2})` + `getBoundingClientRect`로 겹침·넘침 측정 + 스크린샷을 직접 봄 |
| 처음 방문·저장 | `localStorage.clear()` 후 새로 고침, 진행은 `mtg.map.<팩>`에 값을 넣어 상태 재현 |
| 결과 화면·✉️ 비행 | 판을 실제로 깨기 어려움 → 페이지에서 `await import('/src/ui/dom.ts')` 등으로 화면을 직접 그려 측정 |
| 글자 넘침 | 실제 글꼴로 `fitText` 측정 (보기 칸 글 폭 96) |
| PWA·오프라인 | `vite preview` → 등록 확인 → `ctx.setOffline(true)` 새로 고침 |
| 배포 반영 | 배포 HTML의 `assets/index-*.js` 이름 = 로컬 `dist` 이름 |

## 9. 함정 (실제로 당한 것)

| 함정 | 교훈 |
|---|---|
| `import.meta.glob` 옵션을 변수로 빼면 게임이 안 뜸. **빌드는 성공** | 옵션은 객체 리터럴로 (`tests/dev-core.test.ts`) |
| 빌드·테스트 통과 ≠ 화면 정상 | UI 변경 후 반드시 브라우저 확인. 실제 버그 다수를 브라우저에서 잡음 |
| **게임 데이터의 표시만 믿고 시스템 경계를 그림** (S2 수신을 IS 구역에 넣음, v0.7.3) | 경계·흐름은 실습장 원본 IF 정의부터 확인 |
| 잰 적 없는 숫자("1분")를 다시 씀 (v0.8.0-2에서도 한 번) | 숫자는 실측만. `tests/text-quality`가 "1분"을 막음 |
| 합성 이모지(🧑‍💻)가 Windows에서 둘로 갈라짐 / 🔌는 다크에서 안 보임 | 한 글자 이모지, 다크에서 확인 |
| 한글이 낱말 중간("문 / 서", "배 / 치")에서 줄바꿈 | 설명 글에 `break-keep`, 붙어야 할 말은 붙임 공백(NBSP, 코드로는 `\u00A0` — 예: "⏰ MES 배치") |
| Git Bash `sed`가 이모지를 못 바꿈(0건) | 글 바꾸기는 node로 하고 개수 확인 |
| 파일 수정에 heredoc 금지(전역 규칙 7) | Write/Edit 또는 node 스크립트 |
| 이전 세션 Playwright 크롬이 남아 "Browser is already in use" | 그 프로필(`mcp-chrome-…`)을 쓰는 chrome.exe만 골라 종료 — 준의 크롬은 건드리지 않음 |
| 테스트 도우미만 먼저 커밋했다가 다른 변경이 섞여 "테스트 실패 커밋"이 생길 뻔 | 아직 안 올린 직후라 `reset --soft`로 다시 나눔. 커밋 전 `git show --stat` 확인 |
| `map-mode.ts`가 301줄이 됨 | 새 기능은 별도 파일(daily.ts·map-skill.ts 등)로, 300줄 기준 지키기 |
| `git filter-branch`가 로컬 파일도 지움 / bkit 훅이 `gc`를 막음 | 이력 재작성 전 백업, 필요 없으면 하지 말 것 |
| HMR로 앱이 두 개 떠 키가 두 번 먹음 | 이상하면 새로 고침 후 재현 |
| 지도 판에서 번호 키 = 바로 착지 | 자동 조작 시 주의 (아무 키나 누르면 게임 오버 → 봉투·결과는 화면 직접 그리기로 확인) |
| **claude-in-chrome으로 창 크기를 바꾸면 준의 크롬이 작아짐** | Playwright만 |
| Zod `trim()`이 "Prev button: " 끝 공백을 지움 | 그런 필드는 trim 없이 |
| 실습장은 load 뒤에도 그려서 휴대폰 `#S3` 스크롤이 덜 감 | 연결 코드가 0.7초 뒤 한 번 더 맞춤 |
| Vercel 무료 = 비상업 | 광고·후원 붙이기 전 요금제 확인 |
| PowerShell 5.1 `Compress-Archive`가 ZIP 안 경로를 `assets\…`(역슬래시)로 넣음 | 리눅스 서버(itch 등)에서 파일을 못 찾을 수 있음 → Windows `tar.exe -a -cf`로 압축 (8-2) |
| itch.io 파일 업로드가 "Please verify your email address"로 막힘 (표지는 됨) | 가입 메일(`postmaster@itch.io`) 인증 링크를 준이 누른 뒤 새로 고침·재업로드 |
| itch 저장 후 "No file provided to embed" | ZIP 업로드 + 파일 아래 "This file will be played in the browser" 체크가 둘 다 있어야 함 |
| itch 태그 칸에 "MES" 입력 → 자동완성이 `minigames`로 바꿈 / 목록 맨 위가 `no-ai` | 태그는 넣은 뒤 화면으로 확인, 목록 열린 채 Enter 금지 |
| itch "Mobile friendly" 체크 시 아래에 Orientation 줄이 생겨 좌표 클릭이 밀림 | 체크마다 화면 다시 보고 클릭 |
| 휴대폰에서 지도 아래 "▶ 시작" 띠(sticky)가 길쭉한 상자의 맨 아래 버튼을 가림 → [알겠어요]·처음 넣은 [건너뛰기]가 안 보여 "꼭 한 판 해야 하나"로 보임 (v0.8.1) | 꼭 눌러야 할 버튼은 상자 **위쪽**에. 390 폭 사진으로 확인 |
| 지도 맨 아래 상자("만든 사람·문의")가 패널 화면 밖에 열려 "눌러도 안 됨"처럼 보임 (v0.8.1) | 아래에 끼우는 상자는 열 때 `scrollIntoView({ block: "nearest" })` |
| 연습장 화면에 돌아가는 버튼이 없고 Esc만 있었음 → 휴대폰에선 갇힘 (v0.8.1) | 키보드 길만 있는 화면은 버튼도 함께 |
| 전역 keydown이 수료증 이름 칸의 스페이스·P·C·숫자를 먹음("Park Chan 1" → "arkhan") — 입력칸이 나중에 생겼는데 키 처리를 다시 안 봄 (v0.8.2) | 화면에 입력칸을 넣으면 `isTyping` 통과 확인. 게임 키는 `keyOf(key, code)`로 (한글 입력 상태 대비) |
| 게임판을 폭 기준으로만 키워 노트북(높이 ≈657)에서 답 칸이 잘림 — 큰 모니터에서만 봄 (v0.8.2) | 화면 확인에 **1366×657** 포함 |
| 일시정지 뒤 카운트다운 숫자가 가운데 블록 문구를 덮음 (v0.8.2, 화면에서 발견) | 숫자는 블록 반대쪽 절반에 |
| 첫 방문 파일을 캐시에 담았는데도 오프라인에서 JS·CSS가 안 열림 — 서버의 `Vary: Origin` + 게임의 `crossorigin` 요청 때문에 캐시 사본과 다른 요청으로 판정 (v0.8.2) | `sw.js` 캐시 찾기는 `ignoreVary: true`. 오프라인 확인은 **배포 빌드(`pnpm preview --bypass-lock`) + Playwright `context.setOffline(true)`** |
| Playwright `waitForFunction`에 async 함수를 주면 Promise가 바로 "참"이라 기다리지 않음 (v0.8.2, 확인 중) | 비동기 조건은 `page.evaluate` 안에서 직접 반복해 기다림 |
| 답 칸 문구는 잘림 검사가 없어 핵심 내용이 "…"로 잘려도 몰랐음 (블록 문구만 검사) — 테스트(node)엔 글자 폭을 잴 canvas가 없음 (v0.8.2) | 브라우저에서 글꼴 폭을 한 번 재서 표로 저장 → 가짜 ctx로 검사. 문구를 바꾸면 `tests/label-fit`이 잡음 |
| 다크 배경(`dark:bg-…`)은 줬는데 hover는 밝은 모드 것(`hover:bg-orange-100`)뿐 → 다크에서 마우스를 올리면 배경이 거의 흰색 + 글자는 밝은 색 그대로 = 역상처럼 보임. 4곳에 있었고 준이 PC에서 발견 (터치·밝은 모드에선 안 보임) | 다크 배경을 따로 주면 `dark:hover:bg-…`도 같이. `tests/dark-hover`가 문자열 단위로 잡음 |

## 10. 참고 자료 위치

| 자료 | 경로 |
|---|---|
| 필수 1·2·3 | `Desktop/mes-plus2/docs/learning/07-1~3.필수*.md` |
| 버튼 14개 다섯 줄 해부 (공장 지도의 주 자료) | `Desktop/mes-plus2/docs/learning/07-fourteen-buttons-dissected.md`, `06-버튼 하나를 다섯 줄로*.md` |
| 등장인물표 (SAP/IS/IF/MES) | `Desktop/mes-plus2/docs/learning/00-등장인물표-cast-of-characters.md`, `09.테이블 위치.md` |
| 실습장 원본 (IF 정의 `IF-PP-001` 등) | `Desktop/mes-plus2/index.html` |
| 실무 0~7단계 워크북 | `Desktop/mes-plus/learning/07-step-by-step-memorize.md` |
| 회의 대사 검토 목록 | `docs/meeting-lines-review.md` |
| SAP 기준정보 근거 | SAP Help — Change Pointer(BD21/RBDMIDOC), DMC Integration Guide(MATMAS·BOMMAT·LOIROU, system of record) |
| 로드맵 | `ROADMAP.md` (v0.8.0 섹션 + "다음") |
