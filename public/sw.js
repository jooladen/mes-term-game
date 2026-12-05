/* TERM DROP 오프라인 도우미 (Design pwa 2장)
 * 인터넷이 되면 늘 새 파일(네트워크 먼저) — 배포하면 바로 새 버전. 받은 파일은 캐시에 두었다가 끊기면 그것으로 연다.
 * 같은 주소(우리 사이트) GET 요청만. 실습장의 sql.js(CDN)는 다른 주소라 끊기면 실습장은 안 열린다. */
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
      .catch(() =>
        caches.match(request).then((hit) => hit ?? (request.mode === "navigate" ? caches.match("./") : undefined) ?? Response.error()),
      ),
  );
});
