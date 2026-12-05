# clarity-pass Gap Analysis (v0.6.2)

> **대상**: Plan `clarity-pass.plan.md` + Design `clarity-pass.design.md` ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: **일치율 100%** (10 / 10)

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 |
| test | 167개 통과 (새로 5개 `tests/clarity-pass.test.ts` + 도감 안내 1줄) |
| validate:content | 팩 4개 통과 |
| build | JS gzip 77.4KB |
| 브라우저 (Playwright) | 휴대폰 흉내(터치 390) · PC(1280) 둘 다 — 아래 2장 |

## 2. 요구사항 (Plan 3.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| CP-01 | 도감 용어 카드 안내 | `DexGroup.noteKey`, `dex.termsNote`(한·영) | 테스트 + 브라우저(도감에 "용어 연습장 › 4판에서 모입니다") | ✅ |
| CP-02 | "입고" 두 뜻 구분 | mes-basic `receiving` "자재입고"(별칭 "입고"), S7 `caution` 한·영 | 테스트(이름·별칭·주의 줄, 용어 이름 "입고" 단독 0) + validate | ✅ |
| CP-03 | 터치: 키 안내 빼기 + 터치 문구 | `setTouch`, `lookup`(`…Touch` 키 → 없으면 끝의 "(Esc)" 등 제거), `main.ts` pointer: coarse | 테스트(한·영) + 브라우저: 터치 "지도로"·"시작"·"블록 탭 = 카드…" / PC "지도로 (Esc)"·"시작 (Enter)"·키 안내 그대로 | ✅ |
| CP-04 | 플레이 중 언어 버튼 잠금 | `Hud.update` disabled + 흐리게 | 브라우저: 플레이 중 `disabled`, 눌러도 `mtg.lang` 저장 없음(새로 고침 없음) — PC·터치 | ✅ |

**4 / 4**

## 3. Design 항목

| Design | 항목 | 결과 |
|---|---|:---:|
| 1장 | `noteKey` + 한·영 문구 | ✅ |
| 2장 | mes-basic 이름·별칭 | ✅ |
| 2장 | S7 주의 줄 한국어 (원본 앱 S7 "⑥ 생산입고" 근거) | ✅ |
| 2장 | S7 주의 줄 영어, mes-basic-en은 변경 없음 | ✅ |
| 3장 | `setTouch` + `lookup` 규칙 2단계 · 터치 문구 4개(한·영) | ✅ |
| 4장 | 언어 버튼 잠금 (⏸와 반대 조건) | ✅ |

**6 / 6** · **계 10 / 10 = 100%**

## 4. 알려진 한계
| 항목 | 판단 |
|---|---|
| 터치 판정은 `pointer: coarse` — 터치 노트북(마우스+터치)은 기기 설정에 따라 PC 문구 | 키보드가 있는 기기라 PC 문구가 맞음 |
| C3(보기 …잘림)·C6(Chaksu)은 범위 밖 | Plan 3.2 |
