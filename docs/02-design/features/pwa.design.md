# pwa Design Document (v0.8.0 묶음 6)

> **Plan**: `pwa.plan.md` · Approved

## 1. 파일
- `public/manifest.webmanifest` (상대 경로 `./` — itch.io 등 하위 경로에서도 동작), `public/icons/*` ← `scripts/app-icon.html`을 512·192·180으로 찍음 (가장자리 20% 비움 = maskable)
- `index.html`: `link rel=manifest`, 아이콘, `apple-touch-icon`, `apple-mobile-web-app-*`

## 2. 오프라인 도우미 `public/sw.js`
- 같은 주소 GET만. 네트워크 먼저(성공하면 캐시에 복사) → 실패하면 캐시 → 페이지 이동이면 `./`
- 캐시 이름 `term-drop-v1`, 새 이름이 생기면 옛 캐시 삭제
- 등록 `platform/pwa.registerOfflineHelper(import.meta.env.PROD)` — 개발 서버에서는 안 켬
