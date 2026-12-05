import { assemblePacks, type RegistryResult } from "./registry";

/**
 * 빌드에 포함된 모든 팩 (Vite가 content/packs/* 를 묶어 줌).
 * 새 팩 폴더를 만들면 코드 수정 없이 타이틀 선반에 나타난다.
 *
 * 주의: import.meta.glob의 옵션은 Vite가 빌드 때 코드를 읽어 처리하므로 반드시 객체 리터럴로 직접 써야 한다.
 * 변수로 빼면 "Invalid glob import syntax" 오류로 게임이 뜨지 않는다 (2026-12-05 브라우저 검증에서 발견).
 */
export function loadBundledPacks(): RegistryResult {
  return assemblePacks(
    import.meta.glob("/content/packs/*/pack.json", { eager: true, import: "default" }),
    import.meta.glob("/content/packs/*/terms.json", { eager: true, import: "default" }),
    import.meta.glob("/content/packs/*/questions.json", { eager: true, import: "default" }),
    import.meta.glob("/content/packs/*/map.json", { eager: true, import: "default" }),
  );
}
