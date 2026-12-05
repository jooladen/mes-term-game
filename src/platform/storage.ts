/** 저장 교체 지점 — v0.2 학습 기록, v1.x 서버 저장도 이 타입을 구현해 끼운다 */
export type StoragePort = {
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
};

export function createMemoryStorage(): StoragePort {
  const map = new Map<string, string>();
  return {
    get: (key) => map.get(key) ?? null,
    set: (key, value) => {
      map.set(key, value);
    },
  };
}

type WebStorageLike = Pick<Storage, "getItem" | "setItem">;

/**
 * localStorage를 감싼다. 접근이 막혀 있으면(시크릿 모드 등) 메모리 저장으로 대체해
 * 세션 동안만 유지한다 (Plan 실패 지도: 저장 차단).
 */
export function createBrowserStorage(getBackend: () => WebStorageLike): StoragePort {
  const fallback = createMemoryStorage();
  let backend: WebStorageLike | null = null;
  try {
    backend = getBackend();
    const probe = "mtg.__probe";
    backend.setItem(probe, probe);
  } catch {
    backend = null;
  }
  if (!backend) return fallback;

  const safeBackend = backend;
  return {
    get: (key) => {
      try {
        return safeBackend.getItem(key);
      } catch {
        return fallback.get(key);
      }
    },
    set: (key, value) => {
      try {
        safeBackend.setItem(key, value);
      } catch {
        fallback.set(key, value);
      }
    },
  };
}

export const STORAGE_KEYS = {
  theme: "mtg.theme",
  sfx: "mtg.sfx",
  bgm: "mtg.bgm",
  best: (packId: string, stage: number) => `mtg.best.${packId}.${stage}`,
  /** 판별 최고 등급, 마지막으로 고른 팩·판 (Design dev-core-pack 6.1) */
  grade: (packId: string, stage: number) => `mtg.grade.${packId}.${stage}`,
  pack: "mtg.pack",
  /** 화면 언어 ko/en (Design english-edition 1장) */
  lang: "mtg.lang",
  stage: (packId: string) => `mtg.stage.${packId}`,
  /** 지도 범례를 한 번 봤다 (Design map-legend 3장) */
  legendSeen: "mtg.legendSeen",
} as const;
