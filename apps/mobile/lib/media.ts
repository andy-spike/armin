import { One } from "one";
import { MEDIA_EXT_PATTERN, MEDIA_REF_PREFIX, parseMediaRef } from "@armin/core/media-ref";
import { convexSiteUrl } from "./env";
import { convexToken } from "./auth-client";

const MAX_CACHED_IMAGES = 30;
const MEDIA_REF_RE = new RegExp(
  `${MEDIA_REF_PREFIX}([a-f0-9]{64}\\.(?:${MEDIA_EXT_PATTERN}))`,
  "g",
);
const AUDIO_EXT_RE = /\.(?:mp3|ogg|m4a|wav|flac|aac)$/i;

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();
const audioUriCache = new Map<string, string>();
const audioInflight = new Map<string, Promise<string | null>>();

export function isAudioFileName(fileName: string) {
  return AUDIO_EXT_RE.test(fileName);
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function cacheSet(key: string, value: string) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  while (cache.size > MAX_CACHED_IMAGES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

async function fetchMediaBytes(fileName: string) {
  if (!convexSiteUrl) return null;
  const token = await convexToken();
  if (!token) return null;
  const response = await fetch(`${convexSiteUrl}/media/${fileName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const mime = response.headers.get("content-type") ?? "application/octet-stream";
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { mime, bytes };
}

export function fetchPrivateMediaDataUrl(fileOrRef: string) {
  const fileName = parseMediaRef(fileOrRef) ?? fileOrRef;
  const existing = cache.get(fileName);
  if (existing) {
    cache.delete(fileName);
    cache.set(fileName, existing);
    return Promise.resolve(existing);
  }
  const pending = inflight.get(fileName);
  if (pending) return pending;

  const task = (async () => {
    const media = await fetchMediaBytes(fileName);
    if (!media) return null;
    const dataUrl = `data:${media.mime};base64,${bytesToBase64(media.bytes)}`;
    cacheSet(fileName, dataUrl);
    return dataUrl;
  })().finally(() => {
    inflight.delete(fileName);
  });

  inflight.set(fileName, task);
  return task;
}

export function fetchPrivateAudioUri(fileOrRef: string) {
  const fileName = parseMediaRef(fileOrRef) ?? fileOrRef;
  const existing = audioUriCache.get(fileName);
  if (existing) return Promise.resolve(existing);
  const pending = audioInflight.get(fileName);
  if (pending) return pending;

  const task = (async () => {
    if (process.env.ONE_PLATFORM === "web") {
      const dataUrl = await fetchPrivateMediaDataUrl(fileName);
      if (dataUrl) audioUriCache.set(fileName, dataUrl);
      return dataUrl;
    }
    const { Directory, File, Paths } = One.FileSystem;
    const dir = new Directory(Paths.cache, "armin-audio");
    if (!dir.exists) dir.create();
    const file = new File(dir, fileName);
    if (file.exists) {
      audioUriCache.set(fileName, file.uri);
      return file.uri;
    }
    const media = await fetchMediaBytes(fileName);
    if (!media) return null;
    await file.write(media.bytes);
    audioUriCache.set(fileName, file.uri);
    return file.uri;
  })().finally(() => {
    audioInflight.delete(fileName);
  });

  audioInflight.set(fileName, task);
  return task;
}

export function prefetchCardMedia(source: string) {
  if (!source.includes(MEDIA_REF_PREFIX)) return;
  MEDIA_REF_RE.lastIndex = 0;
  let match = MEDIA_REF_RE.exec(source);
  while (match) {
    const fileName = match[1];
    if (isAudioFileName(fileName)) {
      void fetchPrivateAudioUri(fileName).catch(() => {});
    } else {
      void fetchPrivateMediaDataUrl(fileName).catch(() => {});
    }
    match = MEDIA_REF_RE.exec(source);
  }
}
