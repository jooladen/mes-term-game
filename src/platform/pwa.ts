/** 오프라인 캐시 이름 — public/sw.js의 CACHE와 같아야 한다 (tests/gap-c가 둘을 대조) */
export const OFFLINE_CACHE = "term-drop-v1";

/**
 * 첫 방문에 받은 파일은 도우미(서비스 워커)가 생기기 전이라 캐시에 안 들어간다 →
 * 도우미가 준비되면 지금 페이지가 쓰는 같은 주소 파일을 직접 담아 둔다. 하나 실패해도 나머지는 담음 (Design gap-c 3장)
 */
export async function cacheLoadedFiles(): Promise<void> {
  if (!("caches" in window)) return;
  const loaded = performance.getEntriesByType("resource").map((entry) => entry.name);
  const urls = new Set([location.href, new URL("./", location.href).href, ...loaded].filter((url) => url.startsWith(location.origin)));
  const cache = await caches.open(OFFLINE_CACHE);
  await Promise.all([...urls].map((url) => cache.add(url).catch(() => undefined)));
}

/**
 * 홈 화면에 추가 + 오프라인 도우미 등록 (Design pwa 2장).
 * 배포 빌드에서만 — 개발 서버에서 켜면 고친 파일 대신 캐시를 보여 줘 헷갈린다.
 * 등록이 막히는 곳(사파리 사생활 모드, itch.io 틀 안 등)은 그냥 웹으로 돌아가므로 실패해도 게임에는 영향 없음
 */
export function registerOfflineHelper(production: boolean): void {
  if (!production || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(cacheLoadedFiles)
      .catch(() => {
        // 등록·캐시 실패 = 오프라인·설치 기능만 없음. 게임은 그대로라 사용자에게 알리지 않는다
      });
  });
}
