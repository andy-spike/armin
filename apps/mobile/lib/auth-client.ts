import { createAuthClient } from "better-auth/react";
import type { convexClient as ConvexClientFactory } from "@convex-dev/better-auth/client/plugins";
import { One } from "one";
import { useSyncExternalStore } from "react";
import { convexSiteUrl, storagePrefixFor } from "./env";
import { oneAuthClient } from "./one-auth-plugin";

type ConvexPlugin = ReturnType<typeof ConvexClientFactory>;

function lightweightConvexClient(): ConvexPlugin {
  return {
    id: "convex",
    $InferServerPlugin: {} as ConvexPlugin["$InferServerPlugin"],
  } as ConvexPlugin;
}

function toPlainHeaders(headers: unknown) {
  if (!headers) return undefined;
  const plain: Record<string, string> = {};
  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      plain[key] = value;
    });
    return plain;
  }
  if (Array.isArray(headers)) {
    for (const pair of headers) {
      if (Array.isArray(pair) && pair.length >= 2) {
        plain[String(pair[0])] = String(pair[1]);
      }
    }
    return plain;
  }
  if (typeof headers === "object") {
    for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
      if (typeof value === "string") plain[key] = value;
    }
    return plain;
  }
  return undefined;
}

const nativeFetch: typeof fetch = (input, init) => {
  if (!init || process.env.ONE_PLATFORM === "web") {
    return fetch(input, init);
  }
  const headers = toPlainHeaders(init.headers);
  return fetch(input, { ...init, ...(headers ? { headers } : {}) });
};

const STORAGE_PREFIX = storagePrefixFor(convexSiteUrl);

function decodeJwtExpMs(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return 0;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function readInitialConvexToken() {
  if (process.env.ONE_PLATFORM === "web") return null;
  const key = `${STORAGE_PREFIX}_convex_jwt`.replace(/[^a-zA-Z0-9._-]/g, "_");
  let token: string | null = null;
  if (process.env.ONE_PLATFORM !== "linux" && typeof One.SecureStore?.getItemSync === "function") {
    try {
      token = One.SecureStore.getItemSync(key);
    } catch {}
  }
  if (!token) {
    try {
      token = One.Storage.getItem(key);
    } catch {}
  }
  if (!token) return null;
  return decodeJwtExpMs(token) > Date.now() + 60_000 ? token : null;
}

export const authClient = createAuthClient({
  baseURL: convexSiteUrl || undefined,
  fetchOptions: {
    customFetchImpl: nativeFetch,
  },
  plugins: [
    oneAuthClient({
      scheme: "armin",
      storagePrefix: STORAGE_PREFIX,
    }),
    lightweightConvexClient(),
  ],
});

const sessionAtom = authClient.$store.atoms.session;

function subscribeToSession(onChange: () => void) {
  return sessionAtom.listen(onChange);
}

function readSessionUserId() {
  const { data, isPending } = sessionAtom.value as {
    data: { user?: { id?: string } } | null;
    isPending: boolean;
  };
  return data?.user?.id ?? (isPending ? null : "");
}

export function useSessionUserId() {
  return useSyncExternalStore(subscribeToSession, readSessionUserId, readSessionUserId);
}

export async function convexToken() {
  const { data } = await authClient.convex.token({
    fetchOptions: { throw: false },
  });
  return data?.token ?? null;
}
