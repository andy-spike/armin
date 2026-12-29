import { createIsomorphicFn, createServerFn } from "@tanstack/react-start";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import { getToken, hasSessionCookie } from "@/lib/auth/auth-server";

const loadToken = createServerFn({ method: "GET" }).handler(async () => (await getToken()) ?? null);

const readSessionCookie = createIsomorphicFn()
  .server(() => hasSessionCookie())
  .client(() => false);

async function refreshToken() {
  try {
    const response = await fetch("/api/auth/convex/token");
    if (!response.ok) return null;
    const body = (await response.json()) as { token?: string } | null;
    return body?.token ?? null;
  } catch {
    return null;
  }
}

export type DehydratedAuth = { token: Promise<string | null> | null; checked: boolean };

export function createAuthSession({ convexClient, serverHttpClient }: ConvexQueryClient) {
  let token: DehydratedAuth["token"] = null;
  let checked = false;

  const connect = (initial: Promise<string | null>) => {
    if (typeof window === "undefined") return;
    convexClient.setAuth(({ forceRefreshToken }) =>
      forceRefreshToken ? refreshToken() : initial.catch(refreshToken),
    );
  };

  return {
    assumeSignedIn: () => {
      checked = true;
      if (!readSessionCookie()) return false;
      token = loadToken();
      token.catch(() => {});
      return true;
    },
    confirmSignedIn: async () => {
      if (checked) return token !== null;
      const pending = loadToken();
      const signedIn = (await pending) !== null;
      if (!checked) {
        checked = true;
        if (signedIn) {
          token = pending;
          connect(pending);
        }
      }
      return signedIn;
    },
    isSignedIn: async () => (await token) !== null,
    authenticateServer: async () => {
      const value = await token;
      if (value) serverHttpClient?.setAuth(value);
    },
    dehydrate: (): DehydratedAuth => ({ token, checked }),
    hydrate: (auth: DehydratedAuth) => {
      ({ token, checked } = auth);
      if (token) connect(token);
    },
  };
}

export type AuthSession = ReturnType<typeof createAuthSession>;
