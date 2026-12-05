# share-about Gap Analysis (v0.8.0 묶음 1)

> **결과**: **일치율 100%** (8 / 8) · 분석일 2026-12-05 · 앨리

| ID | 검증 | 결과 |
|---|---|:---:|
| SA-01 | index.html·dist에 og:title·description·url·image(절대 주소)·1200×630·twitter 카드 (테스트 고정) | ✅ |
| SA-02 | `scripts/og-card.html` → `public/og.png` 1200×630, Pretendard 적용 확인, dist에 복사됨 | ✅ |
| SA-03 | 지도 아래 "만든 사람·문의 ›" → 상자 열림·닫힘, 한·영 문구, 넘침 0 (320·390 영문·PC), 낱말 단위 줄바꿈 | ✅ |
| SA-04 | 연락처는 GitHub·이슈만 버튼, 빈 칸(이메일·오픈채팅·전화) 숨김, 새 탭으로 GitHub 열림 (테스트 + 브라우저) | ✅ |
| Design 1장 | 정적 title + 앱이 켜지면 document.title 그대로 | ✅ |
| Design 2장 | `map-about.ts` · `content/about.json` · 상자 방식(앱 상태 없음) | ✅ |
| Design 2장 | 연락처 순서·mailto·tel 숫자만 (테스트) | ✅ |
| Design 3장 | 경력 연수 미기재 (준 확인 전) | ✅ |

**미확인**: 카톡·슬랙에서 실제 미리보기 카드가 뜨는지는 배포 뒤 링크를 붙여 봐야 함 (각 서비스가 미리보기를 캐시함)
