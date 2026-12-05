# skill-cert Design Document (v0.8.0 묶음 4)

> **Plan**: `skill-cert.plan.md` · Approved

## 1. 계산 — `src/map-skill.ts` `skillStats(map, progress, cardIds)`
- buttons(별≥1 칸)·cards(도감 ∩ 실제 카드)·incidents(해결 ∩ 실제 사건)·stars(합/칸×3)·complete(모든 칸 별≥1)
- `MapView.skill` (MapMode가 채움)

## 2. 화면 — `src/ui/map-skill-bar.ts`
- `skillBar(stats, slot)`: 숫자 한 줄 + 토글(수료면 보라, 아니면 회색)
- 상자: 잠김 문장 또는 `certificateForm`(이름 칸 → 즉시 다시 그림, PNG 저장 `toDataURL` + `download`)

## 3. 그림 — `src/ui/certificate.ts`
- 1200×850, 두 겹 테두리, 제목·과정·이름·본문·숫자·날짜(`getLanguage`로 날짜 형식)·브랜드
- 날짜 줄에 "학습 기록용 (공식 자격 아님)"
