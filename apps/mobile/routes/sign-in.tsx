import { useState } from "react";
import { Link, Redirect, style, useRouter, useSearchParams } from "one";
import { AuthSheet, authStyles, PasswordInput } from "../components/AuthSheet";
import { Button } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { INVALID_EMAIL_MESSAGE, isEmailAddress, useAuthFeatures } from "../lib/auth-features";
import { isBackendConfigured } from "../lib/env";
import { tokens, uiStyles } from "../lib/theme";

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
  backgroundColor: tokens.borderStrong,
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

export default function SignInScreen() {
  const session = authClient.useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordResetDone = searchParams.get("reset") === "1";
  const features = useAuthFeatures();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  if (session.data) {
    return <Redirect href="/" />;
  }

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!isBackendConfigured || busy || googleBusy) return;
    if (!isEmailAddress(email)) {
      setError(INVALID_EMAIL_MESSAGE);
      return;
    }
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
    <AuthSheet>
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
          <label htmlFor="signin-email" {...authStyles.label}>
            Email
          </label>
          <input
            id="signin-email"
            type="text"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            {...authStyles.input}
            value={email}
            placeholder="you@example.com"
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div {...uiStyles.field}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label htmlFor="signin-password" {...authStyles.label}>
              Password
            </label>
            {features?.email !== false ? (
              <Link href="/forgot-password" {...uiStyles.link} style={{ fontSize: 15 }}>
                Forgot password?
              </Link>
            ) : null}
          </div>
          <PasswordInput
            id="signin-password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
          />
        </div>

        {error ? (
          <p role="alert" {...authStyles.error}>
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
            <Link href="/sign-up" {...uiStyles.link}>
              Create account
            </Link>
          </p>
        </div>
      ) : null}

      {isBackendConfigured ? null : (
        <p {...uiStyles.metaText} style={{ marginTop: 16 }}>
          Armin isn’t connected yet. Run <code {...authStyles.code}>pnpm dev:setup</code> from the
          repository root, then restart the app.
        </p>
      )}
    </AuthSheet>
  );
}
