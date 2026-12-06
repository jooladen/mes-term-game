# share-about Design Document (v0.8.0 묶음 1)

> **Plan**: `docs/01-plan/features/share-about.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 링크가 안 퍼지고, 문의할 문이 없음
- **WHAT**: 링크 미리보기 + 만든 사람·문의

## 1. 링크 미리보기 — `index.html` `<head>`
- `<title>TERM DROP — MES 용어 학습 게임</title>` (앱이 켜지면 기존처럼 `document.title`을 바꿈)
- `description`, `og:type=website`, `og:site_name`, `og:title`, `og:description`, `og:url=https://mes-term-game.vercel.app/`, `og:image=https://mes-term-game.vercel.app/og.png`(절대 주소 — 카톡·슬랙은 상대 주소를 못 읽음), `og:image:width/height`, `og:locale=ko_KR`, `twitter:card=summary_large_image`, `theme-color`
- 그림: `scripts/og-card.html`(1200×630, 글꼴 Pretendard 내장 파일) → Playwright로 찍어 `public/og.png`

## 2. 만든 사람·문의 — `src/ui/map-about.ts` (새 파일)
- 지도 아래 줄 `[칸 하나 = …]  [만든 사람·문의 ›] [용어 연습장 ›]`
- 누르면 지도 아래쪽 자리(`aboutSlot`)에 상자 — 다시 누르면 닫힘 (범례와 같은 방식, 앱 상태 없음)
- 상자: 제목, 소개 2줄(`about.intro`, `about.basis`), 문의 환영 1줄(`about.invite`), 연락처 버튼 줄
- 연락처: `content/about.json` `{ github, issues, email, kakao, phone }` — 빈 문자열이면 버튼 없음
  - github·issues·kakao = 새 탭 링크, email = `mailto:`, phone = `tel:`
- 문구(한·영): `map.about`, `about.title`, `about.intro`, `about.basis`, `about.invite`, `about.github`, `about.issues`, `about.email`, `about.kakao`, `about.phone`

## 3. 소개 문구 (이 앱에서 쓰는 말)
- intro: "MES·SI 실무 개발자가 '회의에서 들리는 MES 말'을 알아듣게 직접 만든 학습 게임입니다."
- basis: "기준: ISO/IEC 62264(ISA-95) · SAP 공식 문서 · 실습장(MES 흐름 시뮬레이터) 대조"
- invite: "풀스택 개발자(Java/Spring · React/Vue)입니다. 이 게임처럼 현장이 쓰는 화면을 만드는 일, 함께하고 싶습니다." (2026-12-06 준 결정 — 강의·교육 문구 대신 "같이 일할 개발자"로. 이유: 강의할 MES 실력은 아직이라고 준 판단. 경력 연수는 넣지 않음)
  - 이전: "MES 입문 강의 · 기업 신입 교육 · 협업 문의 환영합니다."
- 값 검사 (2026-12-06, `tests/share-about`): 값 있는 칸 수 = 버튼 수 / `kakao`는 `https://open.kakao.com/<종류>/<코드>`만 / `email`은 주소 모양(mailto: 없이). 빈 값이면 검사 건너뜀
- 경력 연수(예: "29년")는 개인 정보라 준 확인 전에는 넣지 않음
