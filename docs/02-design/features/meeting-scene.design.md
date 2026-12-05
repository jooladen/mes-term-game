# meeting-scene Design Document (v0.8.0 묶음 3)

> **Plan**: `meeting-scene.plan.md` · Approved

## 1. 데이터
- `ButtonCard.meeting?: MeetingLine[]` (`{ who, line }`), 스키마 `meeting: z.array({who,line}).min(1).max(4).optional()`

## 2. 흐름
- `MapMode.meetingFor(spec, cleared)`: 칸(node)이고 깼을 때만 대화, 아니면 undefined
- `app.finishGame`: 기존 `Object.assign(summary, {…, note})` 줄에 `meeting` 추가 (app.ts 줄 수 그대로 296)
- `dom.endScreen`: `meetingScene(lines)` — 제목 `end.meeting`, 말풍선, 마지막 줄(나)은 오른쪽 파랑, `break-keep`

## 3. 대사 근거 (초안)
- 칸 카드의 holds·needs·can·next와 사건 파일(수신 누락·MES만 있음·두 번 들어감)만 사용 — 새 사실을 만들지 않음
