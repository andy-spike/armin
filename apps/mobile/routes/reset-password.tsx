import { useState } from "react";
import { style, useRouter, useSearchParams } from "one";
import { BackButton } from "../components/BackButton";
import { Button, ButtonLink } from "../components/Button";
import { authClient } from "../lib/auth-client";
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

export default function ResetPasswordScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const linkError = searchParams.get("error");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token || linkError) {
    return (
      <main {...uiStyles.screen}>
        <div {...uiStyles.content}>
          <BackButton label="Sign in" fallback="/sign-in" />
          <div {...panel}>
            <h1 {...uiStyles.displayHeading}>This link has expired</h1>
            <p {...uiStyles.mutedText} style={{ marginTop: 8, marginBottom: 24 }}>
              Reset links work once and expire after an hour. Request a new one.
            </p>
            <ButtonLink href="/forgot-password" variant="primary" large>
              Request a new link
            </ButtonLink>
          </div>
        </div>
      </main>
    );
  }

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (busy) return;
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) {
        setError(result.error.message || "Could not update password.");
        setBusy(false);
        return;
      }
      await router.replace("/sign-in?reset=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    }
    setBusy(false);
  };

  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>
        <BackButton label="Sign in" fallback="/sign-in" />
        <div {...panel}>
          <h1 {...uiStyles.displayHeading}>Choose a new password</h1>
          <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
            This signs out your other sessions.
          </p>
          <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
            <div {...uiStyles.field}>
              <label htmlFor="reset-password" {...uiStyles.labelText}>
                New password
              </label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                {...uiStyles.input}
                value={password}
                placeholder="At least 10 characters"
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div {...uiStyles.field}>
              <label htmlFor="reset-confirm" {...uiStyles.labelText}>
                Confirm password
              </label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                {...uiStyles.input}
                value={confirm}
                placeholder="Repeat new password"
                onChange={(event) => setConfirm(event.target.value)}
              />
            </div>
            {error ? (
              <p role="alert" {...uiStyles.errorText}>
                {error}
              </p>
            ) : null}
            <Button type="submit" large busy={busy} disabled={password.length < 10 || !confirm}>
              Save password
            </Button>
            <p {...uiStyles.metaText} style={{ color: tokens.muted }}>
              You’ll sign back in with your new password.
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
