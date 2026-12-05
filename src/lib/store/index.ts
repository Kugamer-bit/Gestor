import { createMemoryStore } from "./memory";
import { createSupabaseStore } from "./supabase";
import type { Store } from "./types";

const g = globalThis as unknown as { __gaoStore?: Store };

export function getStore(): Store {
  if (!g.__gaoStore) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    g.__gaoStore = url && key ? createSupabaseStore(url, key) : createMemoryStore();
  }
  return g.__gaoStore;
}

/** Sólo para tests. */
export function setStoreForTests(s: Store | undefined) {
  g.__gaoStore = s;
}

export type { Store };
