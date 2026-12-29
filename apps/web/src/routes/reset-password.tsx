import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthLayout, authErrorMessage, Field, FormError } from "@/features/site/auth-layout";
import { SiteMessage } from "@/features/site/site-page";
import { authClient } from "@/lib/auth/auth-client";

export const Route = createFileRoute("/reset-password")({
  staticData: { site: true },
  validateSearch: (search: Record<string, unknown>): { token?: string; error?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
    error: typeof search.error === "string" ? search.error : undefined,
  }),
  head: () => ({ meta: [{ title: "Choose a new password · Armin" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token, error: linkError } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);

  if (!token || linkError || expired) {
    return (
      <SiteMessage
        title="This link has expired."
        body="Reset links work once and expire after an hour."
        action={
          <Link to="/forgot-password" className="site-button">
            Request a new link
          </Link>
        }
      />
    );
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) {
      if (error.code === "INVALID_TOKEN") setExpired(true);
      else setError(authErrorMessage(error));
      setBusy(false);
      return;
    }
    window.location.assign("/sign-in?reset=1");
  };

  return (
    <AuthLayout title="Choose a new password." subtitle="This signs out your other sessions.">
      <form className="site-form" onSubmit={onSubmit}>
        <Field label="New password" htmlFor="password" hint="At least 10 characters.">
          <PasswordInput
            id="password"
            autoComplete="new-password"
            minLength={10}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Confirm password" htmlFor="confirm">
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            minLength={10}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <FormError message={error} />
        <Button type="submit" className="site-button w-full" busy={busy}>
          Save password
        </Button>
      </form>
    </AuthLayout>
  );
}
