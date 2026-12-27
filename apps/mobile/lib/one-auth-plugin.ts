import type { BetterAuthClientPlugin } from "better-auth/client";
import { One } from "one";
import { clearLocalCache } from "./local-cache";

const SECURE_COOKIE_PREFIX = "__Secure-";

type ParsedCookieEntry = {
  value: string;
  "max-age"?: string;
  expires?: string;
};

function stripSecureCookiePrefix(name: string) {
  return name.startsWith(SECURE_COOKIE_PREFIX) ? name.slice(SECURE_COOKIE_PREFIX.length) : name;
}

function splitSetCookieHeader(header: string) {
  const cookies: string[] = [];
  let start = 0;
  let inExpires = false;
  for (let i = 0; i < header.length; i++) {
    const ch = header[i];
    if (!inExpires && header.slice(i, i + 8).toLowerCase() === "expires=") {
      inExpires = true;
    } else if (inExpires && ch === ";") {
      inExpires = false;
    } else if (!inExpires && ch === ",") {
      const part = header.slice(start, i).trim();
      if (part) cookies.push(part);
      start = i + 1;
    }
  }
  const tail = header.slice(start).trim();
  if (tail) cookies.push(tail);
  return cookies;
}

function parseSetCookieHeader(header: string) {
  const result = new Map<string, ParsedCookieEntry>();
  for (const raw of splitSetCookieHeader(header)) {
    const parts = raw.split(";");
    const first = parts.shift();
    if (!first) continue;
    const eq = first.indexOf("=");
    if (eq <= 0) continue;
    const name = first.slice(0, eq).trim();
    const entry: ParsedCookieEntry = { value: first.slice(eq + 1).trim() };
    for (const attr of parts) {
      const idx = attr.indexOf("=");
      if (idx <= 0) continue;
      const key = attr.slice(0, idx).trim().toLowerCase();
      const val = attr.slice(idx + 1).trim();
      if (key === "max-age") entry["max-age"] = val;
      else if (key === "expires") entry.expires = val;
    }
    result.set(name, entry);
  }
  return result;
}

type StoredCookie = {
  value: string;
  expires: string | null;
};

type CookieMap = Record<string, StoredCookie>;

type OneAuthClientOptions = {
  scheme: string;
  storagePrefix?: string;
  cookiePrefix?: string;
  disableCache?: boolean;
};

type StoreHandle = Parameters<NonNullable<BetterAuthClientPlugin["getActions"]>>[1];

const STORAGE_VALUE_LIMIT = 1800;
const CHUNK_MARKER = "\x01one-ba-chunks:";

function safeParseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function createNativeStorage() {
  const memory = new Map<string, string>();
  const hasSecureStore =
    process.env.ONE_PLATFORM !== "web" &&
    process.env.ONE_PLATFORM !== "linux" &&
    typeof One.SecureStore?.getItemSync === "function";

  const readRaw = (key: string) => {
    const cached = memory.get(key);
    if (cached !== undefined) return cached;
    if (hasSecureStore) {
      try {
        const value = One.SecureStore.getItemSync(key);
        if (value != null) {
          memory.set(key, value);
          return value;
        }
      } catch {}
    }
    try {
      const fallback = One.Storage.getItem(key);
      if (fallback != null) {
        memory.set(key, fallback);
        return fallback;
      }
    } catch {}
    return null;
  };

  const writeRaw = async (key: string, value: string) => {
    memory.set(key, value);
    if (hasSecureStore) {
      try {
        await One.SecureStore.setItem(key, value);
        if (One.SecureStore.getItemSync(key) === value) {
          try {
            One.Storage.removeItem(key);
          } catch {}
          return;
        }
      } catch {}
    }
    try {
      One.Storage.setItem(key, value);
    } catch {}
  };

  const removeRaw = async (key: string) => {
    memory.delete(key);
    if (hasSecureStore) {
      try {
        await One.SecureStore.deleteItem(key);
      } catch {}
    }
    try {
      One.Storage.removeItem(key);
    } catch {}
  };

  const normalizeKey = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, "_");

  return {
    getItem(name: string) {
      const key = normalizeKey(name);
      const stored = readRaw(key);
      if (stored == null || !stored.startsWith(CHUNK_MARKER)) return stored;
      const count = Number(stored.slice(CHUNK_MARKER.length));
      if (!Number.isInteger(count) || count < 1) return null;
      let result = "";
      for (let i = 0; i < count; i++) {
        const chunk = readRaw(`${key}.${i}`);
        if (chunk == null) return null;
        result += chunk;
      }
      return result;
    },
    async setItem(name: string, value: string) {
      const key = normalizeKey(name);
      try {
        if (value.length <= STORAGE_VALUE_LIMIT) {
          await writeRaw(key, value);
          return;
        }
        await writeRaw(key, "");
        const count = Math.ceil(value.length / STORAGE_VALUE_LIMIT);
        for (let i = 0; i < count; i++) {
          const start = i * STORAGE_VALUE_LIMIT;
          await writeRaw(`${key}.${i}`, value.slice(start, start + STORAGE_VALUE_LIMIT));
        }
        await writeRaw(key, `${CHUNK_MARKER}${count}`);
      } catch (error) {
        console.error(`[one-auth] failed to persist "${key}"`, error);
      }
    },
    async removeItem(name: string) {
      const key = normalizeKey(name);
      const stored = readRaw(key);
      if (stored && stored.startsWith(CHUNK_MARKER)) {
        const count = Number(stored.slice(CHUNK_MARKER.length));
        if (Number.isInteger(count) && count > 0) {
          for (let i = 0; i < count; i++) {
            await removeRaw(`${key}.${i}`);
          }
        }
      }
      await removeRaw(key);
    },
  };
}

function mergeSetCookie(header: string, prevCookie: string | null) {
  const parsed = parseSetCookieHeader(header);
  const cookies: CookieMap = safeParseJson<CookieMap>(prevCookie) ?? {};
  parsed.forEach((entry, key) => {
    const maxAge = entry["max-age"];
    const expiresAt = entry["expires"];
    if (maxAge !== undefined && Number(maxAge) <= 0) {
      delete cookies[key];
      return;
    }
    const expires = maxAge
      ? new Date(Date.now() + Number(maxAge) * 1000)
      : expiresAt
        ? new Date(String(expiresAt))
        : null;
    if (expires && expires.getTime() <= Date.now()) {
      delete cookies[key];
      return;
    }
    cookies[key] = {
      value: entry.value,
      expires: expires ? expires.toISOString() : null,
    };
  });
  return JSON.stringify(cookies);
}

function serializeCookieHeader(cookieJson: string | null) {
  const cookies = safeParseJson<CookieMap>(cookieJson) ?? {};
  const now = new Date();
  return Object.entries(cookies).reduce((header, [key, entry]) => {
    if (entry.expires && new Date(entry.expires) < now) return header;
    return header ? `${header}; ${key}=${entry.value}` : `${key}=${entry.value}`;
  }, "");
}

function hasBetterAuthCookies(setCookieHeader: string, cookiePrefix: string) {
  const parsed = parseSetCookieHeader(setCookieHeader);
  for (const name of parsed.keys()) {
    if (stripSecureCookiePrefix(name).startsWith(cookiePrefix)) return true;
  }
  return false;
}

function hasSessionCookieChanged(prevJson: string | null, nextJson: string) {
  if (!prevJson) return true;
  const prev = safeParseJson<CookieMap>(prevJson);
  const next = safeParseJson<CookieMap>(nextJson);
  if (!prev || !next) return true;
  const keys = new Set<string>();
  for (const key of [...Object.keys(prev), ...Object.keys(next)]) {
    if (key.includes("session_token") || key.includes("session_data")) keys.add(key);
  }
  for (const key of keys) {
    if (prev[key]?.value !== next[key]?.value) return true;
  }
  return false;
}

function readOAuthState(cookieJson: string | null, cookiePrefix: string) {
  const parsed = safeParseJson<CookieMap>(cookieJson);
  if (!parsed) return null;
  for (const name of [
    `${SECURE_COOKIE_PREFIX}${cookiePrefix}.oauth_state`,
    `${cookiePrefix}.oauth_state`,
  ]) {
    const value = parsed[name]?.value;
    if (value) return value;
  }
  return null;
}

function toSchemeUrl(scheme: string, path: string) {
  const normalized = path.replace(/^\/+/, "");
  return `${scheme}://${normalized}`;
}

function readHeaderRecord(headers: unknown) {
  if (!headers) return {} as Record<string, string>;
  if (headers instanceof Headers) {
    const out: Record<string, string> = {};
    headers.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (typeof headers === "object") {
    return { ...(headers as Record<string, string>) };
  }
  return {} as Record<string, string>;
}

function hasAuthorizationHeader(headers: Record<string, string>) {
  return Object.keys(headers).some((key) => key.toLowerCase() === "authorization");
}

export function oneAuthClient(opts: OneAuthClientOptions) {
  const isWeb = process.env.ONE_PLATFORM === "web";
  const storagePrefix = opts.storagePrefix ?? "better-auth";
  const cookiePrefix = opts.cookiePrefix ?? "better-auth";
  const cookieKey = `${storagePrefix}_cookie`;
  const tokenKey = `${storagePrefix}_auth_token`;
  const sessionKey = `${storagePrefix}_session_data`;
  const convexJwtKey = `${storagePrefix}_convex_jwt`;
  const origin = `${opts.scheme}://`;
  const storage = isWeb ? null : createNativeStorage();
  let store: StoreHandle | null = null;
  let credentialEpoch = 0;

  const clearSessionCache = async () => {
    clearLocalCache();
    if (!storage) return;
    credentialEpoch++;
    await storage.removeItem(tokenKey);
    await storage.removeItem(convexJwtKey);
    await storage.setItem(cookieKey, "{}");
    await storage.setItem(sessionKey, "{}");
    const sessionAtom = store?.atoms.session;
    if (sessionAtom) {
      sessionAtom.set({
        ...sessionAtom.get(),
        data: null,
        error: null,
        isPending: false,
      });
    }
  };

  return {
    id: "one-native-auth",
    getActions(_, $store) {
      store = $store;
      const sessionAtom = $store.atoms.session;
      if (storage && !opts.disableCache && sessionAtom) {
        const cached = safeParseJson<{
          user?: { id?: string };
          session?: { id?: string; expiresAt?: string | number };
        }>(storage.getItem(sessionKey));
        const expMs = cached?.session?.expiresAt
          ? new Date(cached.session.expiresAt).getTime()
          : NaN;
        if (cached?.user?.id && cached.session?.id && expMs > Date.now()) {
          sessionAtom.set({
            ...sessionAtom.get(),
            data: cached,
            error: null,
            isPending: false,
          });
        }
      }
      return {
        getCookie: () => (storage ? serializeCookieHeader(storage.getItem(cookieKey)) : ""),
      };
    },
    fetchPlugins: [
      {
        id: "one-native-auth",
        name: "One Native Auth",
        hooks: {
          async onSuccess(context) {
            if (!storage) return;
            const requestUrl = String(context.request.url);
            const requestHeaders = readHeaderRecord(context.request.headers);
            let sessionChanged = false;

            const responseData = context.data as {
              token?: string;
              redirect?: boolean;
              url?: string;
              session?: { id?: string };
              user?: { id?: string };
            } | null;

            const headerToken = context.response.headers.get("set-auth-token");
            const bodyToken =
              typeof responseData?.token === "string" &&
              (requestUrl.includes("/sign-in") || requestUrl.includes("/sign-up"))
                ? responseData.token
                : null;
            const nextToken = headerToken || bodyToken;
            if (nextToken) {
              const prevToken = storage.getItem(tokenKey);
              if (prevToken !== nextToken) {
                credentialEpoch++;
                await storage.setItem(tokenKey, nextToken);
                sessionChanged = true;
              }
            }

            const setCookie = context.response.headers.get("set-cookie");
            if (setCookie && hasBetterAuthCookies(setCookie, cookiePrefix)) {
              const prevCookie = storage.getItem(cookieKey);
              const nextCookie = mergeSetCookie(setCookie, prevCookie);
              await storage.setItem(cookieKey, nextCookie);
              if (hasSessionCookieChanged(prevCookie, nextCookie)) {
                credentialEpoch++;
                sessionChanged = true;
              }
            }

            if (sessionChanged) {
              store?.notify("$sessionSignal");
            }

            if (requestUrl.includes("/get-session") && !opts.disableCache) {
              const sentAuth =
                hasAuthorizationHeader(requestHeaders) || Boolean(requestHeaders.cookie);
              if (responseData?.session?.id && responseData.user?.id) {
                await storage.setItem(sessionKey, JSON.stringify(responseData));
                const sessionAtom = store?.atoms.session;
                if (sessionAtom) {
                  sessionAtom.set({
                    ...sessionAtom.get(),
                    data: responseData,
                    error: null,
                    isPending: false,
                  });
                }
              } else if (context.data === null && sentAuth) {
                const startEpoch = Number(
                  (context.request as Record<string, unknown>).__oneAuthEpoch ?? -1,
                );
                if (startEpoch === credentialEpoch) {
                  await storage.removeItem(tokenKey);
                  await storage.setItem(cookieKey, "{}");
                  await storage.setItem(sessionKey, "{}");
                }
              }
            }
            if (requestUrl.includes("/convex/token") && typeof responseData?.token === "string") {
              await storage.setItem(convexJwtKey, responseData.token);
            }
            if (requestUrl.includes("/sign-out")) {
              await clearSessionCache();
            }

            const rawBody = typeof context.request.body === "string" ? context.request.body : "";
            if (
              responseData?.redirect &&
              responseData.url &&
              (requestUrl.includes("/sign-in") || requestUrl.includes("/link-social")) &&
              !rawBody.includes("idToken")
            ) {
              const body = safeParseJson<{ callbackURL?: string }>(rawBody);
              const redirectTarget = body?.callbackURL ?? origin;
              const oauthState = readOAuthState(storage.getItem(cookieKey), cookiePrefix);
              const params = new URLSearchParams({ authorizationURL: responseData.url });
              if (oauthState) params.set("oauthState", oauthState);
              const proxyUrl = `${context.request.baseURL}/expo-authorization-proxy?${params.toString()}`;
              const result = await One.Browser.openAuthSession(proxyUrl, redirectTarget);
              if (result.type !== "success") return;
              const callbackCookie = new URL(result.url).searchParams.get("cookie");
              if (!callbackCookie) return;
              credentialEpoch++;
              const merged = mergeSetCookie(callbackCookie, storage.getItem(cookieKey));
              await storage.setItem(cookieKey, merged);
              store?.notify("$sessionSignal");
            }
          },
        },
        async init(url, options) {
          if (!storage) return { url, options };
          const target = (options ?? {}) as NonNullable<typeof options> & {
            __oneAuthEpoch?: number;
          };
          target.__oneAuthEpoch = credentialEpoch;
          target.credentials = "omit";
          const cookie = serializeCookieHeader(storage.getItem(cookieKey));
          const token = storage.getItem(tokenKey);
          const baseHeaders = readHeaderRecord(target.headers);
          const authHeader =
            token && !hasAuthorizationHeader(baseHeaders)
              ? { Authorization: `Bearer ${token}` }
              : {};
          const body =
            target.body && typeof target.body === "object"
              ? (target.body as Record<string, unknown>)
              : null;

          if (body && body.idToken !== undefined) {
            target.headers = {
              ...baseHeaders,
              ...(url.includes("/link-social") ? authHeader : {}),
              ...(url.includes("/link-social") && cookie ? { cookie } : {}),
              "x-skip-oauth-proxy": "true",
            };
            return { url, options: target };
          }

          target.headers = {
            ...baseHeaders,
            ...authHeader,
            ...(cookie ? { cookie } : {}),
            "expo-origin": origin,
            "x-skip-oauth-proxy": "true",
          };

          if (body) {
            for (const field of ["callbackURL", "newUserCallbackURL", "errorCallbackURL"]) {
              const value = body[field];
              if (typeof value === "string" && value.startsWith("/")) {
                body[field] = toSchemeUrl(opts.scheme, value);
              }
            }
          }

          if (url.includes("/sign-out")) {
            await clearSessionCache();
          }

          return { url, options: target };
        },
      },
    ],
  } satisfies BetterAuthClientPlugin;
}
