import type { ReactNode } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { AppearanceSync } from "../components/AppearanceSync";
import { authClient, readInitialConvexToken } from "./auth-client";
import { convexUrl, isBackendConfigured } from "./env";

export const convex = isBackendConfigured
  ? new ConvexReactClient(convexUrl, { expectAuth: true })
  : null;

const initialConvexToken = isBackendConfigured ? readInitialConvexToken() : null;

export function AppProviders({ children }: { children: ReactNode }) {
  if (!convex) return <>{children}</>;

  return (
    <ConvexBetterAuthProvider
      client={convex}
      authClient={authClient as never}
      initialToken={initialConvexToken}
    >
      <AppearanceSync />
      {children}
    </ConvexBetterAuthProvider>
  );
}
