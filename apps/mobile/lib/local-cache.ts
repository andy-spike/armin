import type { DeckWithStats } from "@armin/backend/types";
import { One } from "one";
import { convexSiteUrl, storagePrefixFor } from "./env";

const CACHE_PREFIX = `${storagePrefixFor(convexSiteUrl)}_cache_`;
const INDEX_KEY = `${CACHE_PREFIX}keys`;
const FLUSH_DELAY_MS = 400;
const isNative = process.env.ONE_PLATFORM !== "web";
const memory = new Map<string, unknown>();
const written = new Map<string, string>();
const dirty = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function readKey(key: string) {
  if (memory.has(key)) return memory.get(key);
  let value: unknown = null;
  try {
    const raw = One.Storage.getItem(key);
    if (raw) value = JSON.parse(raw);
  } catch {}
  memory.set(key, value);
  return value;
}

function persist(key: string) {
  const serialized = JSON.stringify(memory.get(key));
  if (written.get(key) === serialized) return;
  One.Storage.setItem(key, serialized);
  written.set(key, serialized);
}

function flush() {
  flushTimer = null;
  const keys = (readKey(INDEX_KEY) as string[] | null) ?? [];
  const added: string[] = [];
  for (const key of dirty) {
    try {
      persist(key);
      if (!keys.includes(key)) added.push(key);
    } catch {}
  }
  dirty.clear();
  if (added.length === 0) return;
  memory.set(INDEX_KEY, [...keys, ...added]);
  try {
    persist(INDEX_KEY);
  } catch {}
}

export function readCached<T>(scope: string, key: string) {
  if (!isNative || !scope) return null;
  return readKey(`${CACHE_PREFIX}${scope}_${key}`) as T | null;
}

export function writeCached(scope: string, key: string, value: unknown) {
  if (!isNative || !scope) return;
  const fullKey = `${CACHE_PREFIX}${scope}_${key}`;
  if (memory.get(fullKey) === value) return;
  memory.set(fullKey, value);
  dirty.add(fullKey);
  flushTimer ??= setTimeout(flush, FLUSH_DELAY_MS);
}

export function readCachedDeck(scope: string, deckId: string | undefined) {
  const decks = readCached<DeckWithStats[]>(scope, "decks_list");
  return decks?.find((deck) => deck.id === deckId);
}

export function clearLocalCache() {
  if (!isNative) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
  const keys = new Set([...((readKey(INDEX_KEY) as string[] | null) ?? []), ...dirty, INDEX_KEY]);
  dirty.clear();
  memory.clear();
  written.clear();
  for (const key of keys) {
    try {
      One.Storage.removeItem(key);
    } catch {}
  }
}

export function queryNowBucket() {
  return Math.floor(Date.now() / 60_000) * 60_000;
}
