import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AuthLayout,
  authErrorMessage,
  Field,
  FormError,
  FormNotice,
} from "@/features/site/auth-layout";
import { authClient } from "@/lib/auth/auth-client";
import { useAuthFeatures } from "@/lib/auth/session";

export const Route = createFileRoute("/forgot-password")({
  staticData: { site: true },
  head: () => ({ meta: [{ title: "Reset password · Armin" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const features = useAuthFeatures();
  const emailUnavailable = features.data?.email === false;
  const selfHostedWithoutEmail = emailUnavailable && features.data?.selfHosted === true;
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    setBusy(false);
    if (error) setError(authErrorMessage(error));
    else setSent(true);
  };

  if (selfHostedWithoutEmail) {
    return (
      <AuthLayout
        title="Forgot your password?"
        promise={["It happens."]}
        subtitle="This self-hosted instance doesn't send email."
        footer={
          <Link to="/sign-in" className="site-link">
            Back to sign in
          </Link>
        }
      >
        <FormNotice>
          On the server, run <code>./selfhost/reset-password.sh</code> from the Armin folder. It
          asks for the account email and a new password.
        </FormNotice>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      promise={["It happens."]}
      subtitle="We'll email you a link to choose a new password. If you signed up with Google, this also adds a password to your account."
      footer={
        <Link to="/sign-in" className="site-link">
          Back to sign in
        </Link>
      }
    >
      <form className="site-form" onSubmit={onSubmit}>
        {emailUnavailable && (
          <FormNotice>
            Email isn&apos;t available right now, so reset links can&apos;t be sent. Contact
            support.
          </FormNotice>
        )}
        {sent && (
          <FormNotice>If an account exists for {email}, a reset link is on its way.</FormNotice>
        )}
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <FormError message={error} />
        <Button type="submit" className="site-button w-full" busy={busy}>
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}
