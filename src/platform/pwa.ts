/**
 * 홈 화면에 추가 + 오프라인 도우미 등록 (Design pwa 2장).
 * 배포 빌드에서만 — 개발 서버에서 켜면 고친 파일 대신 캐시를 보여 줘 헷갈린다.
 * 등록이 막히는 곳(사파리 사생활 모드, itch.io 틀 안 등)은 그냥 웹으로 돌아가므로 실패해도 게임에는 영향 없음
 */
export function registerOfflineHelper(production: boolean): void {
  if (!production || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // 등록 실패 = 오프라인·설치 기능만 없음. 게임은 그대로라 사용자에게 알리지 않는다
    });
  });
}
