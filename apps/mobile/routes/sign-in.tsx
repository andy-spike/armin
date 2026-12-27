import { useState } from "react";
import { Link, Redirect, style, useRouter, useSearchParams } from "one";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { ArminMark, ArminWordmark } from "../components/Brand";
import { Button } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { isBackendConfigured } from "../lib/env";
import { tokens, uiStyles } from "../lib/theme";

const panel = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  maxWidth: 380,
  marginInline: "auto",
  marginBlock: "auto",
  paddingBlock: 24,
});

const brand = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 40,
});

const passwordBox = style({ position: "relative" });

const revealButton = style({
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  display: "flex",
  alignItems: "center",
  minWidth: 44,
  paddingInline: 14,
  borderWidth: 0,
  borderRadius: 8,
  backgroundColor: "transparent",
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 500,
});

const divider = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBlock: 16,
  color: tokens.muted,
  fontSize: 13,
});

const dividerLine = style({
  flex: 1,
  height: 1,
  backgroundColor: tokens.ui2,
});

const footerLinks = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 12,
  marginTop: 24,
  fontSize: 14,
  color: tokens.muted,
});

const accentLink = style({
  color: tokens.accent,
  fontWeight: 500,
});

export default function SignInScreen() {
  const session = authClient.useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordResetDone = searchParams.get("reset") === "1";
  const features = useQuery(api.account.authFeatures, isBackendConfigured ? {} : "skip");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  if (session.data) {
    return <Redirect href="/" />;
  }

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!isBackendConfigured || busy || googleBusy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (result.error) {
        setError(
          result.error.status === 403
            ? "Verify your email first using the link we sent."
            : "Email or password is incorrect.",
        );
      } else {
        await session.refetch();
        await router.replace("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    }
    setBusy(false);
  };

  const handleGoogle = async () => {
    if (!isBackendConfigured || busy || googleBusy) return;
    setGoogleBusy(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/sign-in",
      });
      if (result.error) {
        setError(result.error.message || "Could not sign in with Google.");
      } else {
        await session.refetch();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in with Google.");
    }
    setGoogleBusy(false);
  };

  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>
        <div {...panel}>
          <div {...brand}>
            <ArminMark size={44} />
            <ArminWordmark height={27} />
          </div>

          <h1 {...uiStyles.displayHeading}>Sign in</h1>
          <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
            {passwordResetDone
              ? "Your password was updated. Sign in with your new password."
              : "Use the same account as on the web."}
          </p>

          {features?.google ? (
            <>
              <Button
                variant="outline"
                large
                busy={googleBusy}
                disabled={busy}
                onClick={() => void handleGoogle()}
              >
                Continue with Google
              </Button>
              <div {...divider} aria-hidden="true">
                <span {...dividerLine} />
                <span>or</span>
                <span {...dividerLine} />
              </div>
            </>
          ) : null}

          <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
            <div {...uiStyles.field}>
              <label htmlFor="signin-email" {...uiStyles.labelText}>
                Email
              </label>
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                {...uiStyles.input}
                value={email}
                placeholder="you@example.com"
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div {...uiStyles.field}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <label htmlFor="signin-password" {...uiStyles.labelText}>
                  Password
                </label>
                {features?.email !== false ? (
                  <Link href="/forgot-password" {...accentLink} style={{ fontSize: 13 }}>
                    Forgot password?
                  </Link>
                ) : null}
              </div>
              <div {...passwordBox}>
                <input
                  id="signin-password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  {...uiStyles.input}
                  style={{ paddingInlineEnd: 68 }}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  {...revealButton}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error ? (
              <p role="alert" {...uiStyles.errorText}>
                {error}
              </p>
            ) : null}

            <div style={{ marginTop: 8 }}>
              <Button
                type="submit"
                large
                busy={busy}
                disabled={!isBackendConfigured || !email.trim() || !password || googleBusy}
              >
                Sign in
              </Button>
            </div>
          </form>

          {features?.signUpOpen !== false ? (
            <div {...footerLinks}>
              <p style={{ margin: 0 }}>
                New to Armin?{" "}
                <Link href="/sign-up" {...accentLink}>
                  Create account
                </Link>
              </p>
            </div>
          ) : null}

          {isBackendConfigured ? null : (
            <p {...uiStyles.metaText} style={{ marginTop: 16 }}>
              Armin isn’t connected yet. Run{" "}
              <code style={{ fontFamily: tokens.fontMono }}>pnpm dev:setup</code> from the
              repository root, then restart the app.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
