# game-polish Design Document (v0.2)

> **Plan**: `docs/01-plan/features/game-polish.plan.md`
> **Base**: `docs/02-design/features/mes-term-game.design.md` (v0.1 구조 유지)
> **Date**: 2026-12-05 · **Status**: Approved

---

## 0. WHY / WHAT
- **WHY**: 보상 신호(소리·연출)를 강하게 만들어 반복 플레이 동기를 높이고, 처음 보는 사람의 눈길을 끈다.
- **WHAT**: 게임 규칙은 그대로 두고, "상태 변화 → 이벤트 → 소리·연출" 흐름을 추가한 v0.2.

## 1. 구조

```
core/events.ts        이전·다음 GameState 비교 → GameEvent[] (순수 함수)
core/grade.ts         정답률·클리어 여부 → 등급 S/A/B/C (순수 함수)
audio/sfx.ts          GameEvent → 음표 목록 (순수 데이터, 테스트 대상)
audio/bgm.ts          배경음악 악보 + 템포 계산 (순수)
audio/sound-engine.ts Web Audio로 음표 재생, 배경음악 스케줄러, 토글
render/effects.ts     파편·팝업·연속 글자·번쩍임·꽃가루 상태와 갱신 (순수 갱신 + 그리기)
render/canvas-renderer.ts  배경 격자, 광택 블록, 종류 배지, 네온 칸, 바닥 부드러운 상승, 찌그러짐
render/palette.ts     다크/라이트 색상표 (300줄 기준을 지키려고 렌더러에서 분리)
render/text.ts        띄어쓰기 단위 줄바꿈 (렌더러에서 분리)
end-summary.ts        끝난 판 상태 → 결과 화면 데이터: 등급, 정답률, 신기록, 틀린 용어 (순수 함수, app.ts에서 분리)
ui/dom.ts             결과 화면 등급 도장 + 점수 카운트업
ui/hud.ts             효과음·배경음악 토글 버튼
styles.css            오버레이 등장·도장 애니메이션 (CSS keyframes)
app.ts                매 프레임 이벤트를 뽑아 sound-engine·effects에 전달
```

**흐름**: `app.frame` → `tick` → `deriveEvents(이전 상태, 현재 상태)` → `sound.play(event)` + `effects.apply(event)` → 렌더

core는 여전히 브라우저를 모른다. 소리·연출은 core 결과를 받아 반응만 한다.

## 2. 게임 이벤트 (`core/events.ts`)

| 이벤트 | 감지 조건 (이전 → 현재) | 데이터 |
|---|---|---|
| `countdownTick` | countdown 진입(3), countdown 중 남은 초(올림)가 줄어듦(2·1), countdown → falling(0 = 시작 신호). 일시정지에서 돌아올 때는 제외 | seconds |
| `spawn` | 현재가 falling이고 이전이 countdown 또는 resolving | — |
| `move` | 둘 다 falling, 같은 문제, 칸이 바뀜 | lane |
| `land` | 이전 falling → 현재 resolving | correct, hinted, combo, scoreGained, chosenLane, answerIndex |
| `comboMilestone` | 연속 정답이 늘었고 5의 배수 | combo |
| `floorUp` / `floorDown` | 바닥 행 수 증가 / 감소 | floorRows |
| `cardOpen` | 현재 paused(card), 이전이 paused 아님 | — |
| `pause` / `resume` | paused(card 제외)로 진입 / paused에서 이탈 | — |
| `stageClear` / `gameOver` | 해당 상태로 진입 | — |

## 3. 등급 (`core/grade.ts`)
정답률 = 정답 수 ÷ 답한 수 (힌트 사용은 답한 수에만 포함)

| 등급 | 조건 |
|---|---|
| S | 판 클리어 + 정답률 ≥ 95% |
| A | 정답률 ≥ 85% |
| B | 정답률 ≥ 70% |
| C | 그 외 (답한 수 0 포함) |

## 4. 소리

### 4.1 효과음 (`audio/sfx.ts`) — 음표 = `{ freq, start, duration, wave, gain, slideTo? }`
| 이벤트 | 소리 |
|---|---|
| move | 짧은 고음 딸깍 (square, 30ms) |
| land 정답 | 밝은 2음 상승. 기준음이 연속 정답에 따라 5음계로 상승 (최대 2옥타브) |
| land 힌트 정답 | 정답음보다 작고 낮은 1음 |
| land 오답 | 낮은 톱니파 하강 + 노이즈성 둔탁음 |
| comboMilestone | 4음 아르페지오 팡파르 |
| countdownTick | 삑 (3·2·1 같은 음, 마지막 시작 신호는 한 옥타브 위) |
| spawn | 아주 작은 슉 (sine 하강) |
| cardOpen | 부드러운 2음 |
| floorUp | 낮은 쿵 |
| stageClear | 상승 팡파르 6음 |
| gameOver | 하강 4음 |

### 4.2 배경음악 (`audio/bgm.ts`)
- 진행: Am – F – C – G (각 1마디, 4/4), 베이스 + 8분음 아르페지오
- 템포: `BGM_BASE_BPM(100) × min(속도 배율, BGM_MAX_TEMPO_SCALE 1.5)`
- 재생 조건: 플레이 중(falling·resolving·countdown)만. 일시정지·카드·종료 시 멈춤
- 스케줄: 100ms 앞을 내다보는 예약 재생 (끊김 방지)

### 4.3 엔진 (`audio/sound-engine.ts`)
- 마스터 볼륨 0.5, 효과음 버스 / 배경음악 버스 분리
- `unlock()`: 첫 키 입력·클릭에서 AudioContext 시작 (브라우저 자동재생 제한)
- Web Audio가 없는 환경이면 조용히 무음 (게임은 정상)
- 설정 저장 키: `mtg.sfx`, `mtg.bgm` (기본 둘 다 켜짐)

## 5. 연출 (`render/effects.ts`)

| 연출 | 트리거 | 상한·시간 |
|---|---|---|
| 파편 | land 정답 | 정답 1회당 24개 (연속 5 이상이면 40개), 최대 동시 300개, 700ms |
| 점수 팝업 | land 정답 | "+점수", 위로 떠오르며 사라짐 900ms |
| 연속 글자 | comboMilestone | "N COMBO!" 크게 튀었다 줄어듦 1000ms |
| 붉은 번쩍임 | land 오답 | 화면 테두리 붉은 빛 350ms |
| 착지 찌그러짐 | land | 블록 가로 늘고 세로 줄었다 복원 180ms |
| 꽃가루 | stageClear 또는 신기록 | 120개, 2500ms |

- 갱신 함수 `updateEffects(state, dt)`는 순수 함수 (테스트 대상)
- `prefers-reduced-motion: reduce`이면 파편·꽃가루 수 30%, 화면 흔들림 끔

## 6. 화면

| 요소 | 디자인 |
|---|---|
| 배경 | 남색 그라데이션 + 천천히 아래로 흐르는 격자선 (저대비) |
| 블록 | 위→아래 그라데이션, 위쪽 광택 줄, 그림자, 종류 배지 (분류 / INPUT / OUTPUT) |
| 칸 | 둥근 카드 + 네온 테두리. 블록이 그 칸 위에 있으면 테두리 밝아짐 |
| 바닥 | 표시 높이가 실제 높이로 부드럽게 따라감 (easing) |
| 오버레이 | 등장 시 투명→불투명 + 살짝 커지며 등장 (200ms) |
| 결과 화면 | 등급 도장(크게 → 제자리, 회전), 점수 0 → 최종 카운트업(800ms) |
| HUD | 🔊 효과음, 🎵 배경음악 토글 (켜짐/꺼짐 표시) |

라이트 모드도 같은 연출을 쓰고 색만 바꾼다.

## 7. 테스트 계획

| 대상 | 케이스 |
|---|---|
| `events` | 각 이벤트 감지, 변화 없으면 빈 목록, 연속 5 단위 마일스톤 |
| `grade` | 등급 경계값, 답한 수 0, 미클리어는 S 불가 |
| `sfx` | 이벤트별 음표 존재, 연속 정답 시 음 높이 상승·상한 |
| `bgm` | 템포 계산·상한, 마디 음표 수 |
| `effects` | 파편 생성 수·상한, 시간 경과 후 소멸, 움직임 줄이기 배율 |

## 8. 검증
typecheck · test · coverage(core) · validate:content · build · 브라우저(연출 화면, AudioContext 상태와 재생 호출, 토글 저장, 60fps)
