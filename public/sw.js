/* TERM DROP 오프라인 도우미 (Design pwa 2장)
 * 인터넷이 되면 늘 새 파일(네트워크 먼저) — 배포하면 바로 새 버전. 받은 파일은 캐시에 두었다가 끊기면 그것으로 연다.
 * 같은 주소(우리 사이트) GET 요청만. 실습장의 sql.js(CDN)는 다른 주소라 끊기면 실습장은 안 열린다. */
// src/platform/pwa.ts OFFLINE_CACHE와 같아야 함 — 첫 방문 파일은 페이지가 이 캐시에 담아 준다 (Design gap-c 3장)
const CACHE = "term-drop-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      // ignoreVary: 페이지가 담아 둔 사본(Origin 없음)과 crossorigin 요청(Origin 있음)이 "Vary: Origin" 때문에 엇갈리지 않게 (Design gap-c 3장)
      .catch(() =>
        caches
          .match(request, { ignoreVary: true })
          .then((hit) => hit ?? (request.mode === "navigate" ? caches.match("./", { ignoreVary: true }) : undefined) ?? Response.error()),
      ),
  );
});
