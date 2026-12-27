import { useEffect, useRef, type ReactNode } from "react";
import { Redirect } from "one";
import { useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { authClient, useSessionUserId } from "../lib/auth-client";
import { isBackendConfigured } from "../lib/env";
import { deviceTimeZone } from "../lib/format";
import { readCached, writeCached } from "../lib/local-cache";
import { tokens, uiStyles } from "../lib/theme";
import { ArminMark } from "./Brand";
import { Button } from "./Button";
import { LoadingSpinner } from "./LoadingSpinner";
import { EmptyState } from "./States";

type CachedViewer = {
  emailVerified: boolean;
  hasLibrary: boolean;
};

export function AuthGate({ children }: { children: ReactNode }) {
  const userId = useSessionUserId();

  if (!isBackendConfigured) {
    return (
      <GateScreen>
        <EmptyState title="Armin isn’t connected yet">
          Run <code style={{ fontFamily: tokens.fontMono, fontSize: 14 }}>pnpm dev:setup</code> from
          the repository root, then restart the app.
        </EmptyState>
      </GateScreen>
    );
  }

  if (userId === null) {
    return (
      <GateScreen>
        <OpeningState />
      </GateScreen>
    );
  }

  if (!userId) {
    return <Redirect href="/sign-in" />;
  }

  return <LibraryEnsurer userId={userId}>{children}</LibraryEnsurer>;
}

function LibraryEnsurer({ userId, children }: { userId: string; children: ReactNode }) {
  const viewer = useQuery(api.account.viewer);
  const ensureLibrary = useMutation(api.account.ensureLibrary);
  const attempted = useRef(false);
  const cached = readCached<CachedViewer>(userId, "viewer");

  useEffect(() => {
    if (!viewer) return;
    writeCached(userId, "viewer", {
      emailVerified: viewer.emailVerified,
      hasLibrary: Boolean(viewer.library),
    } satisfies CachedViewer);
  }, [userId, viewer]);

  useEffect(() => {
    if (!viewer || viewer.library || !viewer.emailVerified || attempted.current) return;
    attempted.current = true;
    void ensureLibrary({ timeZone: deviceTimeZone() }).catch(() => {
      attempted.current = false;
    });
  }, [viewer, ensureLibrary]);

  if (viewer === undefined) {
    if (cached?.emailVerified && cached.hasLibrary) {
      return <>{children}</>;
    }
    return (
      <GateScreen>
        <OpeningState />
      </GateScreen>
    );
  }

  if (viewer && !viewer.emailVerified) {
    return (
      <GateScreen>
        <EmptyState
          title="Check your email"
          action={
            <Button
              variant="outline"
              onClick={() => {
                void authClient.signOut();
              }}
            >
              Sign out
            </Button>
          }
        >
          Open the link we sent to{" "}
          <strong style={{ fontWeight: 500, color: tokens.ink, overflowWrap: "anywhere" }}>
            {viewer.email}
          </strong>
          , then come back here.
        </EmptyState>
      </GateScreen>
    );
  }

  return <>{children}</>;
}

function GateScreen({ children }: { children: ReactNode }) {
  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>{children}</div>
    </main>
  );
}

function OpeningState() {
  return (
    <div
      role="status"
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
      }}
    >
      <ArminMark size={48} />
      <LoadingSpinner />
      <p {...uiStyles.mutedText}>Opening your library…</p>
    </div>
  );
}
