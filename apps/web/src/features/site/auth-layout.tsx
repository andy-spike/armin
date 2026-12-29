import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/auth-client";
import { Headline, SitePage } from "@/features/site/site-page";

export function AuthLayout({
  title,
  promise,
  subtitle,
  children,
  footer,
}: {
  title: string;
  promise?: string[];
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <SitePage>
      <div className="site-split site-auth">
        <div className="site-intro">
          <Headline promise={promise}>{title}</Headline>
          {subtitle && <p>{subtitle}</p>}
          {footer && <p className="site-small">{footer}</p>}
        </div>
        <div className="site-sheet">{children}</div>
      </div>
    </SitePage>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="site-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p>{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="site-error">
      {message}
    </p>
  );
}

export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="site-notice">
      {children}
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.1V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

const EMAIL_UNAVAILABLE_MESSAGE = "Email isn't available right now. Contact support.";

export function authErrorMessage(
  error: { message?: string; code?: string } | null | undefined,
  options?: { emailAvailable?: boolean },
) {
  if (!error) return "Something went wrong. Try again.";
  if (error.code === "EMAIL_NOT_VERIFIED") {
    return options?.emailAvailable === false
      ? `Verify your email first. ${EMAIL_UNAVAILABLE_MESSAGE}`
      : "Verify your email first. We just sent you a new link.";
  }
  if (error.code === "EMAIL_UNAVAILABLE") return EMAIL_UNAVAILABLE_MESSAGE;
  if (error.code === "INVALID_EMAIL_OR_PASSWORD") return "Email or password is incorrect.";
  if (error.code === "INVALID_EMAIL" || error.message?.startsWith("[body.email]")) {
    return "Enter a valid email address.";
  }
  return error.message || "Something went wrong. Try again.";
}

export function GoogleSignIn({
  callbackURL,
  errorCallbackURL,
  onError,
}: {
  callbackURL: string;
  errorCallbackURL: string;
  onError: (message: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    onError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL,
      errorCallbackURL,
    });
    if (error) {
      onError(authErrorMessage(error));
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        type="button"
        className="site-button site-button-quiet w-full"
        onClick={start}
        busy={busy}
      >
        <GoogleIcon />
        Continue with Google
      </Button>
      <p className="site-or">or</p>
    </>
  );
}
