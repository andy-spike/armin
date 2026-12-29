import { useState } from "react";
import { AuthSheet, authStyles } from "../components/AuthSheet";
import { BackButton } from "../components/BackButton";
import { Button } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { INVALID_EMAIL_MESSAGE, isEmailAddress, useAuthFeatures } from "../lib/auth-features";
import { tokens, uiStyles } from "../lib/theme";

export default function ForgotPasswordScreen() {
  const features = useAuthFeatures();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailUnavailable = features?.email === false;
  const selfHostedWithoutEmail = emailUnavailable && features?.selfHosted === true;

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!email.trim() || busy) return;
    if (!isEmailAddress(email)) {
      setError(INVALID_EMAIL_MESSAGE);
      return;
    }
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
    <AuthSheet back={<BackButton label="Sign in" fallback="/sign-in" />}>
      <h1 {...uiStyles.displayHeading}>{sent ? "Check your email" : "Reset password"}</h1>
      {selfHostedWithoutEmail ? (
        <p {...uiStyles.mutedText} style={{ marginTop: 8 }}>
          This self-hosted instance doesn’t send email. Run{" "}
          <code {...authStyles.code}>./selfhost/reset-password.sh</code> on the server.
        </p>
      ) : sent ? (
        <p {...uiStyles.mutedText} style={{ marginTop: 8 }}>
          If an account exists for{" "}
          <strong style={{ color: tokens.ink, fontWeight: 700 }}>{email.trim()}</strong>, a link to
          choose a new password is on its way.
        </p>
      ) : (
        <>
          <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
            {emailUnavailable
              ? "Email isn’t configured on this server yet, so reset links can’t be sent right now."
              : "We’ll email you a link to choose a new password."}
          </p>
          <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
            <div {...uiStyles.field}>
              <label htmlFor="reset-email" {...authStyles.label}>
                Email
              </label>
              <input
                id="reset-email"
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
            {error ? (
              <p role="alert" {...authStyles.error}>
                {error}
              </p>
            ) : null}
            <Button type="submit" large busy={busy} disabled={!email.trim() || emailUnavailable}>
              Send reset link
            </Button>
          </form>
        </>
      )}
    </AuthSheet>
  );
}
