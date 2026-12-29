import { useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  AuthLayout,
  authErrorMessage,
  Field,
  FormError,
  FormNotice,
  GoogleSignIn,
} from "@/features/site/auth-layout";
import { SiteMessage } from "@/features/site/site-page";
import { authClient } from "@/lib/auth/auth-client";
import { safeRedirectPath } from "@/lib/auth/safe-redirect";
import { useAuthFeatures } from "@/lib/auth/session";

type SignUpSearch = { redirect?: string };

export const Route = createFileRoute("/sign-up")({
  staticData: { site: true },
  validateSearch: (search: Record<string, unknown>): SignUpSearch => ({
    redirect: safeRedirectPath(search.redirect),
  }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) throw redirect({ href: search.redirect ?? "/" });
  },
  head: () => ({ meta: [{ title: "Create account · Armin" }] }),
  component: SignUpPage,
});

function SignUpPage() {
  const search = Route.useSearch();
  const features = useAuthFeatures();
  const redirectTo = search.redirect ?? "/";
  const signUpClosed = features.data?.signUpOpen === false;
  const emailUnavailable = features.data?.email === false;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: name.trim() || email.split("@")[0],
      email,
      password,
      callbackURL: redirectTo,
    });
    if (error) {
      setBusy(false);
      setError(authErrorMessage(error));
      return;
    }
    setBusy(false);
    setSentTo(email);
  };

  const resend = async () => {
    if (!sentTo) return;
    setResent(false);
    const { error } = await authClient.sendVerificationEmail({
      email: sentTo,
      callbackURL: redirectTo,
    });
    if (error) setError(authErrorMessage(error));
    else setResent(true);
  };

  if (sentTo) {
    return (
      <SiteMessage
        title="Check your email."
        body={
          <>
            If this email can be used to create an account, we&apos;ve sent a verification link to{" "}
            <strong>{sentTo}</strong>. Open it to finish creating your account.
          </>
        }
        action={
          <>
            <Button className="site-button" onClick={resend}>
              Resend verification email
            </Button>
            <Link to="/sign-in" className="site-button site-button-quiet">
              Back to sign in
            </Link>
          </>
        }
      >
        {resent && (
          <FormNotice>If a verification email can be sent, we&apos;ve sent another one.</FormNotice>
        )}
        <FormError message={error} />
      </SiteMessage>
    );
  }

  if (signUpClosed) {
    return (
      <SiteMessage
        title="Sign-up is closed."
        body="This personal Armin instance has one account, created on its server. To use Armin yourself, self-host your own instance or sign up at armincards.app."
        action={
          <Link to="/sign-in" className="site-button">
            Back to sign in
          </Link>
        }
      />
    );
  }

  return (
    <AuthLayout
      title="Create your account."
      promise={["It's free."]}
      subtitle="Your library is private to you."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/sign-in" className="site-link">
            Sign in
          </Link>
        </>
      }
    >
      <div className="site-form">
        {features.data?.google && (
          <GoogleSignIn callbackURL={redirectTo} errorCallbackURL="/sign-up" onError={setError} />
        )}
        {emailUnavailable && (
          <FormNotice>
            Email isn&apos;t available right now, so new accounts can&apos;t be created. Contact
            support.
          </FormNotice>
        )}
        <form className="site-form" onSubmit={onSubmit}>
          <Field label="Name" htmlFor="name">
            <Input
              id="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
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
          <Field label="Password" htmlFor="password" hint="At least 10 characters.">
            <PasswordInput
              id="password"
              autoComplete="new-password"
              minLength={10}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <FormError message={error} />
          <Button type="submit" className="site-button w-full" busy={busy}>
            Create account
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
