import type { Language } from "../core/types";
import { STORAGE_KEYS, type StoragePort } from "./storage";

/** 반대 언어를 저장하고 새로 고침 — 지도·카드·HUD를 한 번에 새 언어로 그린다 (Design english-edition 1장) */
export function switchLanguage(storage: StoragePort, current: Language): void {
  storage.set(STORAGE_KEYS.lang, current === "ko" ? "en" : "ko");
  window.location.reload();
}
