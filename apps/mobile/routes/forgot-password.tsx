import { useState } from "react";
import { style } from "one";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { BackButton } from "../components/BackButton";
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
  paddingTop: 12,
  paddingBottom: 24,
});

export default function ForgotPasswordScreen() {
  const features = useQuery(api.account.authFeatures, isBackendConfigured ? {} : "skip");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailUnavailable = features?.email === false;
  const selfHostedWithoutEmail = emailUnavailable && features?.selfHosted === true;

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });
      if (result.error) {
        setError(result.error.message || "Could not send reset email.");
      } else {
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    }
    setBusy(false);
  };

  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>
        <BackButton label="Sign in" fallback="/sign-in" />
        <div {...panel}>
          <h1 {...uiStyles.displayHeading}>Reset password</h1>
          {selfHostedWithoutEmail ? (
            <p {...uiStyles.mutedText} style={{ marginTop: 8 }}>
              This self-hosted instance doesn’t send email. Run{" "}
              <code style={{ fontFamily: tokens.fontMono }}>./selfhost/reset-password.sh</code> on
              the server.
            </p>
          ) : (
            <>
              <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
                We’ll email you a link to choose a new password.
              </p>
              {sent ? (
                <p {...uiStyles.mutedText} style={{ color: tokens.ink }}>
                  If an account exists for <strong>{email.trim()}</strong>, a reset link is on its
                  way.
                </p>
              ) : (
                <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
                  <div {...uiStyles.field}>
                    <label htmlFor="reset-email" {...uiStyles.labelText}>
                      Email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      {...uiStyles.input}
                      value={email}
                      placeholder="you@example.com"
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                  {error ? (
                    <p role="alert" {...uiStyles.errorText}>
                      {error}
                    </p>
                  ) : null}
                  <Button
                    type="submit"
                    large
                    busy={busy}
                    disabled={!email.trim() || emailUnavailable}
                  >
                    Send reset link
                  </Button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
