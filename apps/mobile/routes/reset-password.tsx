import { useState } from "react";
import { useRouter, useSearchParams } from "one";
import { AuthSheet, authStyles, PasswordInput } from "../components/AuthSheet";
import { BackButton } from "../components/BackButton";
import { Button, ButtonLink } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { tokens, uiStyles } from "../lib/theme";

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
      <AuthSheet back={<BackButton label="Sign in" fallback="/sign-in" />}>
        <h1 {...uiStyles.displayHeading}>This link has expired</h1>
        <p {...uiStyles.mutedText} style={{ marginTop: 8, marginBottom: 24 }}>
          Reset links work once and expire after an hour. Request a new one.
        </p>
        <ButtonLink href="/forgot-password" variant="primary" large>
          Request a new link
        </ButtonLink>
      </AuthSheet>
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
    <AuthSheet back={<BackButton label="Sign in" fallback="/sign-in" />}>
      <h1 {...uiStyles.displayHeading}>Choose a new password</h1>
      <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
        This signs out your other sessions.
      </p>
      <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
        <div {...uiStyles.field}>
          <label htmlFor="reset-password" {...authStyles.label}>
            New password
          </label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            value={password}
            placeholder="At least 10 characters"
            onChange={setPassword}
          />
        </div>
        <div {...uiStyles.field}>
          <label htmlFor="reset-confirm" {...authStyles.label}>
            Confirm password
          </label>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            value={confirm}
            placeholder="Repeat new password"
            onChange={setConfirm}
          />
        </div>
        {error ? (
          <p role="alert" {...authStyles.error}>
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
    </AuthSheet>
  );
}
