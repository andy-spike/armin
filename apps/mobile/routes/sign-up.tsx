import { useState } from "react";
import { Link, Redirect } from "one";
import { AuthSheet, authStyles, PasswordInput } from "../components/AuthSheet";
import { BackButton } from "../components/BackButton";
import { Button } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { INVALID_EMAIL_MESSAGE, isEmailAddress, useAuthFeatures } from "../lib/auth-features";
import { isBackendConfigured } from "../lib/env";
import { tokens, uiStyles } from "../lib/theme";

export default function SignUpScreen() {
  const session = authClient.useSession();
  const features = useAuthFeatures();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  if (session.data) {
    return <Redirect href="/" />;
  }

  const signUpClosed = features?.signUpOpen === false;
  const emailUnavailable = features?.email === false;

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!isBackendConfigured || busy) return;
    if (!isEmailAddress(email)) {
      setError(INVALID_EMAIL_MESSAGE);
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const trimmedEmail = email.trim();
      const result = await authClient.signUp.email({
        name: name.trim() || trimmedEmail.split("@")[0] || "Learner",
        email: trimmedEmail,
        password,
        callbackURL: "/",
      });
      if (result.error) {
        setError(result.error.message || "Could not create account.");
      } else {
        setSentTo(trimmedEmail);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    }
    setBusy(false);
  };

  const handleResend = async () => {
    if (!sentTo || busy) return;
    setBusy(true);
    setResent(false);
    setError(null);
    try {
      const result = await authClient.sendVerificationEmail({
        email: sentTo,
        callbackURL: "/",
      });
      if (result.error) setError(result.error.message || "Could not resend email.");
      else setResent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend email.");
    }
    setBusy(false);
  };

  return (
    <AuthSheet back={<BackButton label="Sign in" fallback="/sign-in" />}>
      {sentTo ? (
        <>
          <h1 {...uiStyles.displayHeading}>Check your email</h1>
          <p {...uiStyles.mutedText} style={{ marginTop: 8, marginBottom: 24 }}>
            We sent a verification link to{" "}
            <strong style={{ color: tokens.ink, fontWeight: 700 }}>{sentTo}</strong>. Open it to
            finish creating your account, then sign in.
          </p>
          {resent ? (
            <p {...uiStyles.metaText} style={{ marginBottom: 12 }}>
              Another verification email is on its way.
            </p>
          ) : null}
          {error ? (
            <p role="alert" {...authStyles.error} style={{ marginBottom: 12 }}>
              {error}
            </p>
          ) : null}
          <Button variant="outline" large busy={busy} onClick={() => void handleResend()}>
            Resend verification email
          </Button>
        </>
      ) : signUpClosed ? (
        <>
          <h1 {...uiStyles.displayHeading}>Sign-up is closed</h1>
          <p {...uiStyles.mutedText} style={{ marginTop: 8 }}>
            This personal Armin instance only uses its owner account, created on its server.
          </p>
        </>
      ) : (
        <>
          <h1 {...uiStyles.displayHeading}>Create account</h1>
          <p {...uiStyles.mutedText} style={{ marginTop: 6, marginBottom: 24 }}>
            Your library syncs privately between mobile and web.
          </p>
          {emailUnavailable ? (
            <p {...uiStyles.metaText} style={{ marginBottom: 16 }}>
              Email isn’t configured on this server yet, so new accounts can’t be created right now.
            </p>
          ) : null}
          <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
            <div {...uiStyles.field}>
              <label htmlFor="signup-name" {...authStyles.label}>
                Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                {...authStyles.input}
                value={name}
                placeholder="Your name"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div {...uiStyles.field}>
              <label htmlFor="signup-email" {...authStyles.label}>
                Email
              </label>
              <input
                id="signup-email"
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
              <label htmlFor="signup-password" {...authStyles.label}>
                Password
              </label>
              <PasswordInput
                id="signup-password"
                autoComplete="new-password"
                value={password}
                placeholder="At least 10 characters"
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
                disabled={!email.trim() || password.length < 10 || emailUnavailable}
              >
                Create account
              </Button>
            </div>
          </form>
          <p {...uiStyles.mutedText} style={{ marginTop: 24, textAlign: "center", fontSize: 14 }}>
            Already have an account?{" "}
            <Link href="/sign-in" {...uiStyles.link}>
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthSheet>
  );
}
